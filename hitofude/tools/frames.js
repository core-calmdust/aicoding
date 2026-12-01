#!/usr/bin/env node
/* ひとふでライン — frame strips of the effects (for checking the feel by eye). node hitofude/tools/frames.js out-dir [baseURL] [theme]
   Draws the hexagram slowly on a phone-sized page and saves numbered frames: the ink following the finger part-way along a
   line, the moment a point is reached (ripple + drops), the rewind, a dead end, the hint, the clear sweep and the bloom. */
const path = require('path'), fs = require('fs');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const out = process.argv[2] || '/tmp/hitoframes', base = (process.argv[3] || 'http://localhost:8765/').replace(/\/?$/, '/'), theme = process.argv[4] || 'leaf';
fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  await p.addInitScript(t => { localStorage.setItem('aicoding-hitofude', JSON.stringify({ theme: t, seenRule: { o: 1, d: 1, c: 1 } })); }, theme);
  await p.goto(base + 'hitofude/?stage=6-' + (process.env.STAGE || '20'), { waitUntil: 'networkidle' }); await p.waitForTimeout(1200);
  let n = 0; const shot = async tag => { await p.screenshot({ path: path.join(out, String(n++).padStart(2, '0') + '-' + tag + '.png'), clip: { x: 0, y: 70, width: 390, height: 560 } }); };
  const plan = await p.evaluate(() => { const B = HitoApp.board, P = B.puzzle, r = HitofudeEngine.solve(P); return { start: B.nodeXY(r.start), segs: r.path.map(m => [B.nodeXY(m.from), B.nodeXY(m.to)]) }; });
  const go = async (a, c, f0, f1, k = 8) => { for (let q = 1; q <= k; q++) { const f = f0 + (f1 - f0) * q / k; await touch('touchMove', a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f); } };
  await touch('touchStart', plan.start[0], plan.start[1]); await p.waitForTimeout(60); await shot('start');
  const [a0, c0] = plan.segs[0]; await go(a0, c0, 0, .55); await shot('following'); await go(a0, c0, .55, 1, 4); await p.waitForTimeout(40); await shot('reach'); await p.waitForTimeout(140); await shot('ripple');
  for (let i = 1; i < 5; i++) await go(plan.segs[i][0], plan.segs[i][1], 0, 1);
  await p.waitForTimeout(400); await shot('five');
  const [a4, c4] = plan.segs[4]; await go(c4, a4, 0, .5, 5); await shot('rewinding'); await go(c4, a4, .5, 1, 5); await p.waitForTimeout(220); await shot('rewound');
  await touch('touchEnd', 0, 0); await p.waitForTimeout(300);
  await p.evaluate(() => HitoApp.board.reset()); await p.waitForTimeout(500); await shot('reset');
  await p.evaluate(() => document.getElementById('cHint').click()); await p.waitForTimeout(500); await shot('hint');
  await touch('touchStart', plan.start[0], plan.start[1]);
  for (let i = 0; i < plan.segs.length; i++) await go(plan.segs[i][0], plan.segs[i][1], 0, 1, 5);
  for (let k = 0; k < 8; k++) { await p.waitForTimeout(110); await shot('clear' + k); }
  await touch('touchEnd', 0, 0);
  await b.close();
  console.log('frames:', n, out);
})();
