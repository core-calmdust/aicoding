#!/usr/bin/env node
/* ひとふでライン — frames of the ink's colour (2026-12-02: the whole line is one colour that glides with the progress).
   node hitofude/tools/inkjourney.js out-dir [baseURL] [stages, comma-separated l-s] [extra query]
   For each stage (and each board theme in THEMES, default leaf): a phone-sized page, the figure drawn by touch; frames at 0 / 25 /
   50 / 75 / 100 % of the lines, a frame of each turn (the whole line flashing), one 120 ms into a glide, the clear (the run round
   the theme). Checks, from the board itself: every drawn line has the one colour of the progress (after the glide), Undo, Hint
   and a reload of a half-drawn stage give the colour of their progress at once (the reload) or after the glide. Also the frame
   times of the whole stroke. → out-dir/<stage>-<theme>-<tag>.png, out-dir/result.json; the sheet: python3 hitofude/tools/sheet.py out-dir */
const path = require('path'), fs = require('fs');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const out = process.argv[2] || '/tmp/hitoink', base = (process.argv[3] || 'http://localhost:8766/').replace(/\/?$/, '/');
const STAGES = (process.argv[4] || '1-5,4-12,8-20,13-7,21-3').split(','), q = process.argv[5] || '';
const THEMES = (process.env.THEMES || 'leaf').split(',');
fs.mkdirSync(out, { recursive: true });
const near = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i]))) <= 2;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const res = {}; let fails = 0; const bad = m => { fails++; console.log('  ✗ ' + m); };
  for (const stage of STAGES) for (const theme of THEMES) {
    const id = stage + '-' + theme, ctx = await b.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    await p.addInitScript(t => { if (!sessionStorage.getItem('ij')) { sessionStorage.setItem('ij', 1); localStorage.setItem('aicoding-hitofude', JSON.stringify({ theme: t, seenRule: { o: 1, d: 1, c: 1 }, auto: false })); } }, theme);
    await p.goto(base + 'hitofude/?stage=' + stage + q, { waitUntil: 'networkidle' }); await p.waitForTimeout(1200);
    const shot = async tag => { await p.screenshot({ path: path.join(out, id + '-' + tag + '.png'), clip: { x: 0, y: 60, width: 390, height: 600 } }); };
    const plan = await p.evaluate(() => { const B = HitoApp.board, P = B.puzzle, r = HitofudeEngine.solve(P); return { n: r.path.length, start: B.nodeXY(r.start), segs: r.path.map(m => [B.nodeXY(m.from), B.nodeXY(m.to)]) }; });
    const go = async (a, c, f0, f1, k = 6) => { for (let i = 1; i <= k; i++) { const f = f0 + (f1 - f0) * i / k; await touch('touchMove', a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f); await p.waitForTimeout(16); } };
    // the colour shown, and the colour the progress asks for
    const col = () => p.evaluate(() => { const B = HitoApp.board, s = B.state; return { shown: B.inkColor.map(Math.round), want: B.progCol(s.path.length / B.puzzle.total).map(Math.round), k: s.path.length }; });
    const check = async tag => { const c = await col(); if (!near(c.shown, c.want)) bad(`${id} ${tag}: colour ${c.shown} ≠ progress colour ${c.want}`); return c; };
    const rec = { marks: {} };
    await p.evaluate(() => HitoApp.board.clearStats());
    await touch('touchStart', plan.start[0], plan.start[1]); await p.waitForTimeout(400); await shot('p000'); rec.marks[0] = (await check('0%')).shown;
    const marks = { 25: Math.round(plan.n * .25), 50: Math.round(plan.n * .5), 75: Math.round(plan.n * .75) };
    const turnAt = new Set([Math.ceil(plan.n / 3), Math.ceil(plan.n * 2 / 3)].filter(k => k > 0 && k < plan.n));
    let glideShot = false;
    for (let i = 0; i < plan.n - 1; i++) {
      await go(plan.segs[i][0], plan.segs[i][1], 0, 1);
      if (turnAt.has(i + 1)) { await p.waitForTimeout(200); await shot('turn' + (i + 1 === Math.ceil(plan.n / 3) ? 1 : 2)); }
      else if (!glideShot && i >= 1) { glideShot = true; await p.waitForTimeout(60); const c = await col(); rec.glide = c; await shot('glide'); }
      for (const k in marks) if (marks[k] === i + 1) { await p.waitForTimeout(700); await shot('p' + String(k).padStart(3, '0')); rec.marks[k] = (await check(k + '%')).shown; }
      if (i + 1 === marks[50]) {
        // Undo twice (the colour goes back with it), the Hint (the same), then drawn again
        await touch('touchEnd', 0, 0); await p.waitForTimeout(100);
        await p.evaluate(() => { HitoApp.board.undo(); HitoApp.board.undo(); }); await p.waitForTimeout(600); await shot('p050-undo2'); await check('undo');
        await p.evaluate(() => document.getElementById('cHint').click()); await p.waitForTimeout(600); await check('hint');
        // the reload of a half-drawn stage: the colour of its progress at once
        await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(900);
        const r = await col(); if (r.k && !near(r.shown, r.want)) bad(`${id} restore: colour ${r.shown} ≠ ${r.want}`); rec.restored = r.k;
        await shot('p050-restored');
        // carry on: reset, then the first lines of the plan again
        await p.evaluate(() => HitoApp.board.reset(true)); await p.waitForTimeout(300);
        await touch('touchStart', plan.start[0], plan.start[1]); await p.waitForTimeout(100);
        for (let j = 0; j <= i; j++) await go(plan.segs[j][0], plan.segs[j][1], 0, 1, 3);
        await p.waitForTimeout(500); await check('redrawn');
      }
    }
    const last = plan.segs[plan.n - 1]; await go(last[0], last[1], 0, 1);
    for (const [ms, tag] of [[200, 'clear200'], [450, 'clear450'], [800, 'clear800'], [1700, 'p100']]) { await p.waitForTimeout(ms - (tag === 'clear200' ? 0 : { clear450: 200, clear800: 450, p100: 800 }[tag])); await shot(tag); }
    rec.marks[100] = (await check('100%')).shown;
    await touch('touchEnd', 0, 0);
    rec.frames = await p.evaluate(() => { const d = HitoApp.board.frames().sort((a, b) => a - b); return { n: d.length, p50: d[d.length >> 1], p95: d[Math.floor(d.length * .95)] }; });
    rec.n = plan.n; res[id] = rec; console.log(id, JSON.stringify(rec.frames), 'lines', plan.n);
    await ctx.close();
  }
  await b.close();
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify(res, null, 1));
  console.log(fails ? `FAIL ${fails}` : 'OK: the whole line has the colour of its progress (draw, undo, hint, reload, clear)');
  process.exit(fails ? 1 : 0);
})();
