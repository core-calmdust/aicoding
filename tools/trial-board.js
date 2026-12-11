#!/usr/bin/env node
/* The trial board of a variant's first look is big enough (2026-12-07 ユーザー「お試し盤面が小さいです」).
   node tools/trial-board.js [baseURL] [--only g1,g2] [--shots dir]
   すうじループ・ひとふでライン・橋をかけろ, every variant's explanation (vTutor), at 1440×900 · 1920×1080 · 1024×768 and iPhone 375 · 390 · 430:
   the dialog's width, the trial board's cell (すうじループ: the cell; 橋をかけろ: the grid step; ひとふでライン: the drawing unit) next to the
   same game's main board at that size (a stage opened first), the whole dialog inside the screen, and a real tap / drag on the trial
   board changes it (it can be played). Pass: the dialog inside; PC: the dialog at least 720 px (or the screen − 48 px) and the cell at least 75 % of
   the main board's (ひとふでライン: the board at least 300 px tall); phone: the dialog at least the screen width − 24 px; OK 44 px or more;
   the board answers the tap. */
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const { fixUrl } = require('./gamedirs.js');   // (games moved into category folders: open them where they are now)
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const args = process.argv.slice(2), base = (args.find(a => /^https?:/.test(a)) || 'http://127.0.0.1:8813/').replace(/\/?$/, '/');
const shots = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null; if (shots) fs.mkdirSync(shots, { recursive: true });
const only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null;
const today = (d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date());
const SIZES = [['PC 1440×900', 1440, 900, false], ['PC 1920×1080', 1920, 1080, false], ['PC 1024×768', 1024, 768, false], ['iPhone 375', 375, 667, true], ['iPhone 390', 390, 844, true], ['iPhone 430', 430, 932, true]];
const GAMES = {
  slither: { app: 'SlitherApp', seed: { seenRule: { c: 1, t: 1 } }, kinds: ['shape', 'time', 'few'], stage: 'SlitherApp.play(1, 0)',
    cell: B => B.unit, main: () => SlitherApp.board.unit,
    poke: () => { const B = SlitherApp.vtB, P = B.puzzle, sol = SlitherEngine.solution(P); const e = sol.findIndex(v => v === 1); return { taps: [B.edgeXY(e)] }; } },
  hitofude: { app: 'HitoApp', seed: { seenRule: { o: 1, d: 1, c: 1 } }, kinds: ['ord', 'two', 'mir', 'warp', 'gate', 'str', 'hid', 'time'], stage: 'HitoApp.play(0, 2)',
    cell: B => B.metrics.unit, main: () => HitoApp.board.metrics.unit,
    poke: () => { const B = HitoApp.vtB, P = B.puzzle, r = HitofudeEngine.solve(P), cv = document.querySelector('.vtb canvas').getBoundingClientRect(), q = xy => { const [x, y] = B.localXY(xy); return [cv.left + x, cv.top + y]; }; return { drag: [q(r.start), q(r.path[0].to)] }; } },
  hashi: { app: 'HashiApp', seed: { seenRule: { f: 1, l: 1, i: 1, c: 1, t: 1 } }, kinds: ['mb3', 'nl', 'q', 'time', 'mix'], stage: 'HashiApp.play(1, 0)',
    cell: B => B.metrics.cell, main: () => HashiApp.board.metrics.cell,
    poke: () => { const B = HashiApp.vtB, P = B.puzzle, sol = P.sol || HashiApp.E.solve(P); const e = sol ? sol.findIndex(v => v > 0) : 0; return { taps: [B.nodeXY(P.edges[e].a), B.nodeXY(P.edges[e].b)] }; } },
};
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };
(async () => {
  const b = await chromium.launch(); const rows = [];
  for (const [g, G] of Object.entries(GAMES)) {
    if (only && !only.includes(g)) continue;
    for (const [sz, w, h, phone] of SIZES) {
      const ctx = await b.newContext(phone ? { viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: w, height: h } });
      const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
      await p.addInitScript(([g, seed, td]) => { if (sessionStorage.getItem('i')) return; sessionStorage.setItem('i', 1); localStorage.setItem('aicoding-lang', 'ja'); localStorage.setItem('aicoding-' + g, JSON.stringify(Object.assign({ gift: 1, migSeen: 1, login: { last: td, n: 1 }, auto: false, name: 't' }, seed))); }, [g, G.seed, today]);
      await p.goto(fixUrl(base + g + '/?nofreeze&mock=1'), { waitUntil: 'networkidle' }); await p.waitForTimeout(900);
      await p.evaluate(G.stage); await p.waitForTimeout(1500);
      const mainCell = await p.evaluate(G.main);
      await p.evaluate(() => { const e = document.querySelector('#mw #mX'); if (e && e.offsetParent) e.click(); });
      const kinds = G.kinds;
      for (const k of kinds) {
        await p.evaluate(([A, k]) => window[A].vTutor(k), [G.app, k]); await p.waitForTimeout(700);
        const m = await p.evaluate(([cellF]) => { const md = document.querySelector('#modal').getBoundingClientRect(), bd = document.querySelector('.vtb').getBoundingClientRect(), okb = document.querySelector('#vtOk').getBoundingClientRect(), tl = getComputedStyle(document.querySelector('.vtl')).fontSize;
          const B = window.SlitherApp ? SlitherApp.vtB : window.HitoApp ? HitoApp.vtB : HashiApp.vtB; return { mw: Math.round(md.width), mt: Math.round(md.top), mb: Math.round(md.bottom), ml: Math.round(md.left), mr: Math.round(md.right), bw: Math.round(bd.width), bh: Math.round(bd.height), ok: Math.round(okb.height), font: tl, cell: Math.round(new Function('B', 'return (' + cellF + ')(B)')(B)), W: innerWidth, H: innerHeight }; }, [G.cell.toString()]);
        const inside = m.mt >= 0 && m.ml >= 0 && m.mr <= m.W && m.mb <= m.H;
        // a real tap / drag on the trial board changes its picture
        const before = crypto.createHash('md5').update(await p.locator('.vtb').screenshot()).digest('hex');
        const act = await p.evaluate(new Function('return (' + G.poke.toString() + ')()'));
        if (act.taps) for (const [x, y] of act.taps) { if (phone) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y); await p.waitForTimeout(120); }
        if (act.drag) { const [[x0, y0], [x1, y1]] = act.drag; await p.mouse.move(x0, y0); await p.mouse.down(); for (let i = 1; i <= 8; i++) await p.mouse.move(x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8); await p.mouse.up(); }
        await p.waitForTimeout(500);
        const after = crypto.createHash('md5').update(await p.locator('.vtb').screenshot()).digest('hex');
        const big = phone ? m.mw >= m.W - 24 : m.mw >= Math.min(720, m.W - 48) && (g === 'hitofude' ? m.bh >= 300 : m.cell >= mainCell * .75);   // (ひとふでライン: its unit is the drawing's scale, not a cell — the board's size instead; .75: a 5×5 trial board on a 768 px tall screen is height-bound)
        rows.push([g, sz, k, m.mw + 'px', `${m.bw}×${m.bh}`, m.cell + 'px', Math.round(mainCell) + 'px', m.font, m.ok + 'px', inside ? 'inside' : 'OUT', before !== after ? 'plays' : 'NO']);
        ok(inside && big && before !== after && m.ok >= 44, `${g} ${sz} ${k}: ${JSON.stringify(m)} main ${Math.round(mainCell)} plays ${before !== after}`);
        if (shots && (k === kinds[0] || g === 'slither')) await p.screenshot({ path: path.join(shots, `${g}-${k}-${sz.replace(/[ ×]/g, '_')}.png`) });
        await p.evaluate(() => { const x = document.querySelector('#vtOk'); if (x) x.click(); }); await p.waitForTimeout(300);
      }
      ok(!errs.length, `${g} ${sz}: no page errors (${errs.slice(0, 2)})`);
      await ctx.close();
    }
  }
  await b.close();
  console.log(['game', 'size', 'kind', 'dialog', 'board', 'cell', 'main cell', 'text', 'OK', 'fit', 'tap'].join('\t')); rows.forEach(r => console.log(r.join('\t')));
  console.log(`trial-board: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
