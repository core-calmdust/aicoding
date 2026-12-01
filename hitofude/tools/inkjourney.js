#!/usr/bin/env node
/* ひとふでライン — frames of the ink's journey (the colour changing as the figure fills).
   node hitofude/tools/inkjourney.js out-dir [baseURL] [stage l-s] [extra query]
   For each theme: a phone-sized page, the figure drawn by touch; frames at 0 / 25 / 50 / 75 / 95 % of the lines, one with the
   finger half way along a line, one after two lines rewound (the colour goes back), then the clear (the dye and the glow).
   Also records the frame times of the whole stroke. Contact sheets: python3 hitofude/tools/sheet.py out-dir */
const path = require('path'), fs = require('fs');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const out = process.argv[2] || '/tmp/hitoink', base = (process.argv[3] || 'http://localhost:8766/').replace(/\/?$/, '/'), stage = process.argv[4] || '8-20', q = process.argv[5] || '';
const THEMES = (process.env.THEMES || 'leaf,sakura,ocean,sumi,citrus,night').split(',');
fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const res = {};
  for (const theme of THEMES) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    await p.addInitScript(t => { localStorage.setItem('aicoding-hitofude', JSON.stringify({ theme: t, seenRule: { o: 1, d: 1, c: 1 }, auto: false })); }, theme);
    await p.goto(base + 'hitofude/?stage=' + stage + q, { waitUntil: 'networkidle' }); await p.waitForTimeout(1200);
    const shot = async tag => { await p.screenshot({ path: path.join(out, theme + '-' + tag + '.png'), clip: { x: 0, y: 60, width: 390, height: 600 } }); };
    const plan = await p.evaluate(() => { const B = HitoApp.board, P = B.puzzle, r = HitofudeEngine.solve(P); return { n: r.path.length, start: B.nodeXY(r.start), segs: r.path.map(m => [B.nodeXY(m.from), B.nodeXY(m.to)]) }; });
    const go = async (a, c, f0, f1, k = 6) => { for (let i = 1; i <= k; i++) { const f = f0 + (f1 - f0) * i / k; await touch('touchMove', a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f); await p.waitForTimeout(16); } };
    await p.evaluate(() => HitoApp.board.clearStats());
    await touch('touchStart', plan.start[0], plan.start[1]); await p.waitForTimeout(400); await shot('p00');
    const marks = { 25: Math.round(plan.n * .25), 50: Math.round(plan.n * .5), 75: Math.round(plan.n * .75), 95: plan.n - 1 };
    for (let i = 0; i < plan.n - 1; i++) {
      await go(plan.segs[i][0], plan.segs[i][1], 0, 1);
      // the ink turned to the theme's next colour: a frame of the flash
      if (Math.floor((i + 1) / plan.n * 4 - 1e-9) > Math.floor(i / plan.n * 4 - 1e-9) && i + 1 < plan.n) { await p.waitForTimeout(90); await shot('turn' + Math.floor((i + 1) / plan.n * 4 - 1e-9)); }
      for (const k in marks) if (marks[k] === i + 1) { await p.waitForTimeout(700); await shot('p' + k); }
      if (i + 1 === marks[50]) {   // the finger half way along the next line, then two lines rewound and drawn again
        await go(plan.segs[i + 1][0], plan.segs[i + 1][1], 0, .5); await p.waitForTimeout(80); await shot('p50-half');
        await go(plan.segs[i + 1][0], plan.segs[i + 1][1], .5, 0);
        await go(plan.segs[i][1], plan.segs[i][0], 0, 1); await go(plan.segs[i - 1][1], plan.segs[i - 1][0], 0, 1); await p.waitForTimeout(700); await shot('p50-rewound');
        await go(plan.segs[i - 1][0], plan.segs[i - 1][1], 0, 1); await go(plan.segs[i][0], plan.segs[i][1], 0, 1);
      }
    }
    const last = plan.segs[plan.n - 1]; await go(last[0], last[1], 0, 1);
    for (const ms of [150, 300, 500, 800, 1300]) { await p.waitForTimeout(ms - (ms > 150 ? [150, 300, 500, 800, 1300][[150, 300, 500, 800, 1300].indexOf(ms) - 1] : 0)); await shot('clear' + ms); }
    await touch('touchEnd', 0, 0);
    res[theme] = await p.evaluate(() => { const d = HitoApp.board.frames().sort((a, b) => a - b); return { n: d.length, p50: d[d.length >> 1], p95: d[Math.floor(d.length * .95)] }; });
    await ctx.close();
  }
  await b.close();
  fs.writeFileSync(path.join(out, 'frames.json'), JSON.stringify(res, null, 1));
  console.log(JSON.stringify(res));
})();
