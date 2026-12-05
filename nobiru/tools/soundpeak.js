#!/usr/bin/env node
/* にょろろんアナゴン — the sound never clips (2026-12-06 ユーザー「連続してクイックに動かすと効果音が重なりすぎて音割れする」).
   Renders, for every sound theme, a burst like a held arrow key / a fast swipe (40 steps 25 ms apart, 20 steps back 30 ms apart,
   30 steps 12 ms apart, then the clear) with OfflineAudioContext: 'raw' = the old way (no voice limit, no limiter) and the new way.
   Peak in dBFS; the new way must stay at or under −1 dBFS. Then, on an iPhone 13 (touch), taps the room quickly and checks no error.
   node nobiru/tools/soundpeak.js */
'use strict';
const W = require('./pw.js');
(async () => { const b = await W.browser(); let bad = 0;
  try { const ctx = await W.context(b, Object.assign({}, W.devices['iPhone 13'])); const pg = await ctx.newPage(); pg.on('pageerror', e => { bad++; console.log('JS', e.message); });
    await pg.addInitScript(() => localStorage.setItem('aicoding-nobiru', JSON.stringify({ name: 'x', gift: 1, migSeen: 1, auto: 0, seenRule: { w: 1, o: 1, s: 1, z: 1, f: 1 }, login: { last: ((d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date()), n: 1 } })));
    await pg.goto(W.BASE + 'nobiru/?mock=1&stage=3-5', { timeout: 180000 }); await pg.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 180000 }); await pg.waitForTimeout(1000);
    const r = await pg.evaluate(async () => { const S = window.NobiSound, out = []; const db = a => { let m = 0; for (let i = 0; i < a.length; i++) { const v = Math.abs(a[i]); if (v > m) m = v; } return 20 * Math.log10(m || 1e-9); };
      const clipN = a => { let n = 0; for (let i = 0; i < a.length; i++) if (Math.abs(a[i]) >= 1) n++; return n; };
      for (let k = 0; k < S.themes.length; k++) { const raw = (await S.render(k, 'burst', 'raw')).data, nw = (await S.render(k, 'burst', 3)).data; out.push({ theme: S.themes[k].k, raw: +db(raw).toFixed(2), rawClip: clipN(raw), now: +db(nw).toFixed(2), nowClip: clipN(nw) }); }
      return out; });
    console.table(r); const worst = Math.max(...r.map(x => x.now)); console.log('worst new peak', worst.toFixed(2), 'dBFS', '(old worst', Math.max(...r.map(x => x.raw)).toFixed(2), 'dBFS)'); if (worst > -1) bad++;
    // touch: quick taps / a fast swipe on the room (the real input path)
    const g = await pg.evaluate(() => { const B = NobiApp.board, m = B.metrics, r = document.getElementById('pBoardWrap').getBoundingClientRect(); return { x: r.left + m.x0, y: r.top + m.y0, cs: m.cs, P: B.puzzle.sol, w: B.puzzle.w }; });
    const cdp = await ctx.newCDPSession(pg); const pts = g.P.slice(0, 20).map(c => [g.x + (c % g.w + .5) * g.cs, g.y + (Math.floor(c / g.w) + .5) * g.cs]);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pts[0][0], y: pts[0][1], id: 1 }] });
    for (const p of pts.slice(1)) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: p[0], y: p[1], id: 1 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await pg.waitForTimeout(500);
    for (let i = 0; i < 12; i++) await pg.tap('#cUndo'); await pg.waitForTimeout(400);
    console.log('touch burst: path', await pg.evaluate(() => NobiApp.board.state.path.length), 'errors', bad);
  } finally { await b.close(); } process.exit(bad ? 1 : 0); })();
