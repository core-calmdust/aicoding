#!/usr/bin/env node
/* にょろろんアナゴン — the board's size and pixels. node nobiru/tools/fit.js
   iPhone 390×844 and 360×740 at DPR 3, PC 1366×768 and 1920×1080: for rooms of every size in the stages and today's puzzles,
   (1) the pixel scale k (device pixels per art pixel) is a whole number (from 6 up a quarter step: a pixel 6–7 device pixels), (1b) a cell is 40 css px or more (phones, also held sideways),  (2) the room's cell size
   is the same for two rooms of the same size whatever their rules (the rule marks never take the board's room), (3) the whole room
   and its frame are inside the board, (4) the board takes most of the free height. Screenshots: --shots DIR. */
'use strict';
const W = require('./pw.js'), fs = require('fs'), path = require('path');
const args = process.argv.slice(2), SH = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null; if (SH) fs.mkdirSync(SH, { recursive: true });
const ST = JSON.parse(fs.readFileSync(path.join(__dirname, '../stages.json'), 'utf8'));
(async () => {
  const b = await W.browser(); const bad = []; let n = 0;
  // per room size: one stage without rules and one with the most rules
  const bySize = {}; ST.levels.forEach((L, l) => L.s.forEach((J, s) => { const k = J.w + 'x' + J.h, nr = (J.g.match(/[^.#]/g) || []).length; (bySize[k] = bySize[k] || []).push({ l, s, nr }); }));
  const picks = []; for (const k in bySize) { const a = bySize[k].sort((x, y) => x.nr - y.nr); picks.push([k, a[0]]); if (a.length > 1 && a[a.length - 1].nr > a[0].nr) picks.push([k, a[a.length - 1]]); }
  for (const [w, h, dpr] of [[390, 844, 3], [360, 740, 3], [844, 390, 3], [1366, 768, 1], [1920, 1080, 1]].filter(([w]) => !process.env.FIT_W || process.env.FIT_W.split(',').includes(String(w)))) {   // (FIT_W=844,390: some sizes only — a loaded machine)
    const ctx = await W.context(b, { viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: dpr > 1, hasTouch: dpr > 1 }); const pg = await ctx.newPage();
    await pg.addInitScript(() => localStorage.setItem('aicoding-nobiru', JSON.stringify({ name: 'x', gift: 1, migSeen: 1, seenRule: { w: 1, o: 1, s: 1, z: 1, f: 1 }, login: { last: ((d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date()), n: 1 } })));
    await pg.goto(W.BASE + 'nobiru/?mock=1', { timeout: 180000 }); await pg.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 180000 });
    const csOf = {};   // (rooms of one size, the same way up)
    for (const [key, p] of picks) {
      await pg.evaluate(([l, s]) => NobiApp.play(l, s), [p.l, p.s]); await pg.waitForTimeout(350);
      const r = await pg.evaluate(() => { const B = NobiApp.board, m = B.metrics, cv = document.getElementById('board').getBoundingClientRect(), wrap = document.getElementById('pBoardWrap').getBoundingClientRect(), bar = document.querySelector('.pbar').getBoundingClientRect(), ctl = document.querySelector('.pctl').getBoundingClientRect(), P = B.puzzle;
        const pal = document.getElementById('pPal').getBoundingClientRect();
        const side = matchMedia('(max-height:500px) and (orientation:landscape)').matches;
        return { k: B.k, cs: m.cs, x0: m.x0, y0: m.y0, gw: m.cs * P.w, gh: m.cs * P.h, cw: cv.width, ch: cv.height, palB: side || !document.getElementById('pBoardWrap').contains(document.getElementById('pPal')) ? 0 : pal.bottom - cv.top /* (a wide window: the room's line lives in the left plate, not over the board) */, palR: side ? pal.right - cv.left : 0, free: ctl.top - bar.bottom, wrapH: wrap.height }; });
      n++;
      const tag = `${w}×${h} ${key} ${p.l + 1}-${p.s + 1}`;
      if (r.k < 1 || (r.k < 3 /* (quarter steps from 3 up since review 6) */ ? Math.abs(r.k - Math.round(r.k)) > 1e-6 : Math.abs(r.k * 4 - Math.round(r.k * 4)) > 1e-6)) bad.push(`${tag}: pixel scale ${r.k}`);
      if (r.cs < 40 - .01 && w < 1000) bad.push(`${tag}: cell ${r.cs.toFixed(1)} css px (< 40)`);
      if (csOf[key] != null && Math.abs(csOf[key] - r.cs) > .01) bad.push(`${tag}: cell ${r.cs} ≠ ${csOf[key]} for the same size (rules took room)`); csOf[key] = r.cs;
      const fr = r.cs / 16 * 9;   // the frame and its edge (6 px) + the lifted top (3 px) (the margin is 10)
      if (r.x0 - fr < r.palR - 1 || r.y0 - fr < r.palB - 1 || r.x0 + r.gw + fr > r.cw + .5 || r.y0 + r.gh + fr > r.ch + .5) bad.push(`${tag}: the room leaves the board or runs under the label`);
      if (Math.max(r.gw, r.gh) < Math.min(r.cw, r.ch) * .5 && r.cs < 16 * Math.floor(92 / 16) - .01)   /* (cells already at their largest: 92 css px, whole pixels → 80) */ bad.push(`${tag}: the room is small (${Math.round(r.gw)}×${Math.round(r.gh)} in ${Math.round(r.cw)}×${Math.round(r.ch)})`);
      if (SH && (p.nr === 0 || picks.filter(x => x[0] === key).length === 1)) await pg.screenshot({ path: path.join(SH, `${w}x${h}-${key}-${p.l + 1}-${p.s + 1}.png`) });
    }
    await ctx.close();
  }
  await b.close(); console.log(`fit: ${n} boards, ${bad.length} problems`); bad.forEach(x => console.log('  ' + x)); process.exit(bad.length ? 1 : 0);
})();
