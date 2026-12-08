#!/usr/bin/env node
/* にょろろんアナゴン — one screen at a time (2026-12-05 ユーザー「画面の切り分けもできていない」: after a clear, 一覧 showed the stage list with
   the play screen still under it). Every way between screens — the clear card's 一覧 / 次へ / もう一度, the play bar's ‹, the browser's back,
   today's puzzle, the rules opened and closed, the header's ⚙ — on PC 1440×900 and an iPhone 13, in both looks: afterwards exactly one
   screen shows, and the play screen never makes the page taller than the window. node nobiru/tools/screens.js — exit 1 on a failure. */
'use strict';
const W = require('./pw.js');
const probe = () => { const vis = [...document.querySelectorAll('.screen')].filter(e => getComputedStyle(e).display !== 'none' && e.getClientRects().length).map(e => e.id);
  return { vis, scr: document.body.dataset.screen, tall: document.documentElement.scrollHeight - innerHeight }; };
(async () => {
  const b = await W.browser(); const bad = [], ok = [];
  try {
    for (const phone of [false, true]) for (const tn of ['day', 'night']) {
      const tag = `${phone ? 'iPhone' : 'PC'} ${tn}`;
      const ctx = await W.context(b, phone ? Object.assign({}, W.devices['iPhone 13']) : { viewport: { width: 1440, height: 900 } });
      const pg = await ctx.newPage(); pg.on('pageerror', e => bad.push(`${tag}: JS ${e.message}`));
      await pg.addInitScript(t => { localStorage.setItem('aicoding-nobiru-aq', t); localStorage.setItem('aicoding-nobiru', JSON.stringify({ name: 'x', gift: 1, migSeen: 1, auto: 0, seenRule: { w: 1, o: 1, s: 1, z: 1, f: 1 }, login: { last: ((d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date()), n: 1 } })); }, tn);
      const tap = async sel => { if (phone) await pg.tap(sel, { timeout: 8000 }); else await pg.click(sel, { timeout: 8000 }); await pg.waitForTimeout(900); };
      const open = async q => { await pg.goto(W.BASE + 'nobiru/?mock=1' + (q || ''), { timeout: 180000 }); await pg.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 180000 }); await pg.waitForTimeout(900); };
      const skip = async () => { for (let i = 0; i < 8; i++) { const on = await pg.evaluate(() => { const e = document.getElementById('lvx'); return !!(e && !e.hidden); }); if (!on) break; await pg.evaluate(() => { const e = document.getElementById('lvx'); e.onpointerdown && e.onpointerdown(); e.onpointerdown && e.onpointerdown(); }); await pg.waitForTimeout(500); } };
      const solve = async () => { await pg.evaluate(() => { const B = NobiApp.board, P = B.puzzle, E = NobiApp.E; for (let i = 1; i < P.sol.length; i++) { if (B.state.path.length > i) continue; B.go(E.dirOf(P, B.state.path[B.state.path.length - 1], P.sol[i])); } });
        await pg.waitForFunction(() => !document.getElementById('clearOv').hidden, null, { timeout: 15000 }); await pg.waitForTimeout(1300); };
      const check = async (what, want) => { await skip(); const r = await pg.evaluate(probe); const good = r.vis.length === 1 && (!want || r.scr === want) && (r.scr !== 'play' || r.tall <= 2);
        (good ? ok : bad).push(`${tag} ${what}: ${JSON.stringify(r)}`); };
      await open('&stage=2-3'); await check('a stage', 'play');
      await solve(); await tap('#cList'); await check('clear → 一覧', 'level');
      await open('&stage=2-3'); await solve(); await tap('#cNext'); await check('clear → 次へ', 'play');
      await solve(); await tap('#cHomeL'); await check('clear → ホーム', 'home'); await open('&stage=2-3');   // (2026-12-09: 「もう一度」は「次へ」があるとき「ホーム」に)
      await tap('#pBack'); await check('‹ from play');
      await open('&stage=2-3'); await pg.goBack().catch(() => {}); await pg.waitForTimeout(900); await check('browser back from play');
      await open(); await tap('#dailyP .dcard[data-k="e"]'); await check("today's puzzle", 'play');
      await tap('#pBack'); await check('‹ from today', 'home');
      await tap('#btnHelp'); await pg.waitForTimeout(500); await pg.evaluate(() => { const x = document.querySelector('.hfr-x'); x && x.click(); }); await pg.waitForTimeout(600); await check('rules open and closed', 'home');
      if (!phone) { await open('&stage=2-3'); await tap('#btnSet'); await tap('#sClose'); await check('⚙ during play', 'play'); }
      await ctx.close();
    }
  } finally { await b.close(); }
  console.log(`screens: ${ok.length} ok, ${bad.length} failed`); bad.forEach(x => console.log('  ✗ ' + x)); process.exit(bad.length ? 1 : 0);
})();
