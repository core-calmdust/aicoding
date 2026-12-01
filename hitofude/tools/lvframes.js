#!/usr/bin/env node
/* ひとふでライン — frames of the LEVEL change: the clear card of the stage that completes a level (the twenty figures lighting up,
   the ★ total) and the intermission into the next level (LEVEL n, its name, the colour ribbon, a new rule), on a phone and a PC.
   node hitofude/tools/lvframes.js out-dir [baseURL] [level 1-based, default 8 → into 9 = one-way arrives]
   Also: frame times while both run (rAF in the page), and the tap fast-forward (time from tap to the board). */
const path = require('path'), fs = require('fs');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const out = process.argv[2] || '/tmp/hitolv', base = (process.argv[3] || 'http://localhost:8766/').replace(/\/?$/, '/'), LV = +(process.argv[4] || 8);
const THEMES = (process.env.THEMES || 'leaf,night').split(',');
fs.mkdirSync(out, { recursive: true });
const DEV = { phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, pc: { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 } };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const res = {};
  for (const theme of THEMES) for (const dv of Object.keys(DEV)) {
    const ctx = await b.newContext(DEV[dv]); const p = await ctx.newPage();
    await p.addInitScript(([t, lv]) => { const st = {}; for (let s = 1; s < 20; s++) st[lv + '-' + s] = { s: 3, t: 9000 }; for (let l = 1; l < lv; l++) for (let s = 1; s <= 20; s++) st[l + '-' + s] = { s: 3, t: 9000 };
      if (!sessionStorage.getItem('lvinit')) { sessionStorage.setItem('lvinit', 1); localStorage.setItem('aicoding-hitofude', JSON.stringify({ theme: t, seenRule: { o: 1, d: 1, c: 1 }, auto: false, st, tot: Object.keys(st).length })); } }, [theme, LV]);
    await p.goto(base + `hitofude/?stage=${LV}-20`, { waitUntil: 'networkidle' }); await p.waitForTimeout(1000);
    // frame times from here on
    await p.evaluate(() => { window.__ft = []; let l = 0; const f = t => { if (l) window.__ft.push(t - l); l = t; requestAnimationFrame(f); }; requestAnimationFrame(f); });
    await p.evaluate(() => { const B = HitoApp.board, P = B.puzzle, r = HitofudeEngine.solve(P); const pts = [B.localXY(r.start)].concat(r.path.map(m => B.localXY(m.to)));
      B.synth('down', pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) for (let k = 1; k <= 4; k++) B.synth('move', pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k / 4, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k / 4); B.synth('up'); });
    const tag = `${theme}-${dv}`; let n = 0; const shot = async nm => process.env.NOSHOT ? null : p.screenshot({ path: path.join(out, `${tag}-${String(n++).padStart(2, '0')}-${nm}.png`) });
    await p.waitForSelector('#clearOv.on'); await p.evaluate(() => { window.__ft = []; }); const tc = Date.now();
    for (const ms of [200, 700, 1100, 1600, 2300]) { await p.waitForTimeout(ms - (Date.now() - tc)); await shot('lvdone' + ms); }
    const ftDone = await p.evaluate(() => { const d = window.__ft.slice().sort((a, b) => a - b); return { n: d.length, p50: +d[d.length >> 1].toFixed(1), p95: +d[Math.floor(d.length * .95)].toFixed(1) }; });
    await p.evaluate(() => { window.__ft = []; }); await p.click('#cNext'); const ti = Date.now();
    for (const ms of [80, 250, 450, 700, 1000, 1400, 2000, 2700]) { await p.waitForTimeout(Math.max(0, ms - (Date.now() - ti))); await shot('intro' + ms); }
    await p.waitForTimeout(900); await shot('board');
    const ft = await p.evaluate(() => { const d = window.__ft.slice().sort((a, b) => a - b); return { n: d.length, p50: +d[d.length >> 1].toFixed(1), p95: +d[Math.floor(d.length * .95)].toFixed(1) }; });
    // fast-forward: back to the same intermission and tap at once
    const ffms = await p.evaluate(() => new Promise(r => { const t0 = performance.now(); window.__hitoLevelIntro(8, () => r(Math.round(performance.now() - t0))); setTimeout(() => { document.getElementById('lvx').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }, 120); }));
    res[tag] = { levelComplete: ftDone, intro: ft, fastForwardMs: ffms };
    await ctx.close();
  }
  await b.close();
  fs.writeFileSync(path.join(out, 'frames.json'), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res));
})();
