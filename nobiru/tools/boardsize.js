#!/usr/bin/env node
/* にょろろんアナゴン — the board keeps its size and place (2026-12-05 ユーザー「次のステージに移動するとちっちゃくなる」).
   node nobiru/tools/boardsize.js   (BS_W=1920,390 to pick sizes)
   PC 1920×1080 and 1366×768, phones (iPhone 13 emulation: touch, DPR 3, real taps on 次へ) 390×844 and held sideways 667×375・844×390. For each way into a stage — clear → 次へ ten times in a row,
   today's puzzle → 次へ → 次へ, a tile of the stage list, after the window changes size (and turns sideways and back) — the board's
   canvas must fill its frame with no transform left on it, and the room's cell size and place must be exactly those of the same stage
   opened fresh (a new page, play(l, s)). Exit 1 on a difference. */
'use strict';
const W = require('./pw.js');
const SIZES = [[1920, 1080, 1], [1366, 768, 1], [390, 844, 3], [667, 375, 3], [844, 390, 3]].filter(([w]) => !process.env.BS_W || process.env.BS_W.split(',').includes(String(w)));
const INIT = () => localStorage.setItem('aicoding-nobiru', JSON.stringify({ name: 'x', gift: 1, migSeen: 1, auto: 0, seenRule: { w: 1, o: 1, s: 1, z: 1, f: 1 }, login: { last: ((d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date()), n: 1 } }));
const probe = () => { const B = NobiApp.board, m = B.metrics, cv = document.getElementById('board'), r = cv.getBoundingClientRect(), wr = document.getElementById('pBoardWrap').getBoundingClientRect(), G = NobiApp.G;
  return { id: G.mode === 'daily' ? 'd' + G.tier : (G.l + 1) + '-' + (G.s + 1), l: G.l, s: G.s, tier: G.tier, cs: +m.cs.toFixed(2), x0: +m.x0.toFixed(1), y0: +m.y0.toFixed(1), tf: getComputedStyle(cv).transform,
    fill: Math.abs(r.left - wr.left) < 1.5 && Math.abs(r.top - wr.top) < 1.5 && Math.abs(r.width - wr.width) < 1.5 && Math.abs(r.height - wr.height) < 1.5, w: Math.round(wr.width), h: Math.round(wr.height) }; };
(async () => {
  const b = await W.browser(); const bad = []; let n = 0;
  try {
    for (const [w, h, dpr] of SIZES) {
      const ctx = await W.context(b, dpr > 1 ? Object.assign({}, W.devices['iPhone 13'], { viewport: { width: w, height: h }, screen: { width: w, height: h } }) : { viewport: { width: w, height: h }, deviceScaleFactor: dpr });
      const phone = dpr > 1;
      const pg = await ctx.newPage(); pg.on('pageerror', e => bad.push(`${w}×${h}: JS ${e.message}`));
      await pg.addInitScript(INIT);
      const open = async q => { await pg.goto(W.BASE + 'nobiru/?mock=1' + (q || ''), { timeout: 180000 }); await pg.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 180000 }); await pg.waitForTimeout(500); };
      const settle = async () => { for (let i = 0; i < 20; i++) { const lx = await pg.evaluate(() => { const e = document.getElementById('lvx'); return !!(e && !e.hidden); }); if (!lx) break; if (phone) { await pg.tap('#lvx', { force: true, timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(150); await pg.tap('#lvx', { force: true, timeout: 3000 }).catch(() => {}); } else await pg.evaluate(() => { const e = document.getElementById('lvx'); e.onpointerdown && e.onpointerdown(); e.onpointerdown && e.onpointerdown(); }); await pg.waitForTimeout(500); } await pg.waitForTimeout(800); };
      const solve = async () => { await pg.evaluate(() => { const B = NobiApp.board, P = B.puzzle, E = NobiApp.E; for (let i = 1; i < P.sol.length; i++) { if (B.state.path.length > i) continue; B.go(E.dirOf(P, B.state.path[B.state.path.length - 1], P.sol[i])); } });
        await pg.waitForFunction(() => !document.getElementById('clearOv').hidden, null, { timeout: 20000 }); await pg.waitForTimeout(700); };
      const next = async () => { if (phone) await pg.tap('#cNext', { timeout: 10000 }); else await pg.click('#cNext', { timeout: 10000 }); await settle(); };
      const seen = [];
      const take = async tag => { const r = await pg.evaluate(probe); r.tag = tag; seen.push(r); n++; if (!r.fill) bad.push(`${w}×${h} ${tag} ${r.id}: the canvas does not fill its frame`); if (r.tf && r.tf !== 'none') bad.push(`${w}×${h} ${tag} ${r.id}: the canvas is still transformed (${r.tf})`); };
      // 1. clear → 次へ ten times
      await open('&stage=2-1'); await settle(); await take('start');
      for (let i = 0; i < 10; i++) { await solve(); await next(); await take('次へ×' + (i + 1)); }
      // 2. today's puzzles: easy → 次へ (normal) → 次へ (hard)
      await open('&daily=e'); await settle(); await take('today e');
      for (let i = 0; i < 2; i++) { await solve(); await next(); await take('today 次へ×' + (i + 1)); }
      // 3. from the stage list
      await open(); await pg.evaluate(() => { NobiApp.show('home'); document.querySelector('#tabs button[data-t="stages"]') && document.querySelector('#tabs button[data-t="stages"]').click(); }); await pg.waitForTimeout(400);
      await pg.evaluate(() => { const lv = document.querySelectorAll('#lvGrid .lv')[0]; lv && lv.click(); }); await pg.waitForTimeout(700);
      await pg.evaluate(() => { const t = document.querySelector('#stGrid .stt[data-s="0"]'); t && t.click(); }); await settle(); await take('list');
      // 4. the window changes size: sideways and back (phones) or narrower and back (PC)
      const other = w > h ? [h < 500 ? h : Math.round(w * .6), h < 500 ? w : h] : [h, w];
      await pg.setViewportSize({ width: other[0], height: other[1] }); await pg.waitForTimeout(900); await pg.setViewportSize({ width: w, height: h }); await settle(); await take('resized back');
      // the reference: each stage opened fresh at this size
      for (const r of seen) {
        await open(r.id[0] === 'd' ? '&daily=' + r.id[1] : '&stage=' + r.id); await settle(); const f = await pg.evaluate(probe);
        for (const k of ['cs', 'x0', 'y0', 'w', 'h']) if (Math.abs(f[k] - r[k]) > .6) { bad.push(`${w}×${h} ${r.tag} ${r.id}: ${k} ${r[k]} ≠ ${f[k]} (opened fresh)`); break; }
      }
      await ctx.close();
    }
  } finally { await b.close(); }
  console.log(`boardsize: ${n} boards, ${bad.length} problems`); bad.slice(0, 40).forEach(x => console.log('  ' + x)); process.exit(bad.length ? 1 : 0);
})();
