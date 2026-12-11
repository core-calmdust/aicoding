#!/usr/bin/env node
/* にょろろんアナゴン — how loud the sound is (2026-12-07 ユーザー「そもそもの音量がめちゃデカい（RMSでみたら-7くらいまである）」).
   Renders the burst of every sound theme (tools/soundpeak.js) and prints the peak and the loudest 300 ms RMS in dBFS.
   The loudest window must stay at or under −14 dBFS (and the peak under −3).   node nobiru/tools/soundrms.js */
'use strict';
const W = require('./pw.js');
(async () => { const b = await W.browser(); let bad = 0;
  try { const ctx = await W.context(b, Object.assign({}, W.devices['iPhone 13'])); const pg = await ctx.newPage();
    await pg.goto(W.BASE + 'nobiru/?mock=1', { timeout: 180000 }); await pg.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 180000 }); await pg.waitForTimeout(800);
    const r = await pg.evaluate(async () => { const S = window.NobiSound, out = [];
      for (let k = 0; k < S.themes.length; k++) { const R = await S.render(k, 'burst', 3), a = R.data, sr = R.rate || 44100, win = Math.round(sr * .3); let pk = 0, best = 0, acc = 0;
        for (let i = 0; i < a.length; i++) { const v = a[i] * a[i]; if (Math.abs(a[i]) > pk) pk = Math.abs(a[i]); acc += v; if (i >= win) acc -= a[i - win] * a[i - win]; if (i >= win - 1 && acc > best) best = acc; }
        out.push({ theme: S.themes[k].k, peak: +(20 * Math.log10(pk || 1e-9)).toFixed(1), rms: +(10 * Math.log10(best / win || 1e-12)).toFixed(1) }); }
      return out; });
    console.table(r); const w = Math.max(...r.map(x => x.rms)), p = Math.max(...r.map(x => x.peak)); console.log('soundrms: loudest window', w, 'dBFS, peak', p, 'dBFS'); if (w > -14 || p > -3) bad++;
  } finally { await b.close(); } process.exit(bad ? 1 : 0); })();
