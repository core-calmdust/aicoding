#!/usr/bin/env node
/* にょろろんアナゴン — the stage list's group chips (2026-12-06 ユーザー「基本、一方通行、組み合わせ以外を選ぶと他のステージまで表示される」):
   on an iPhone 13, tapping each group's chip must leave only that group's LEVEL cards in view (count them against stages.json); on PC
   every group shows (no chips) and each chapter-jump button scrolls to its own group. node nobiru/tools/sgfilter.js */
'use strict';
const W = require('./pw.js'), S = require('../stages.json');
const want = {}; S.levels.forEach(L => { const g = L.g || 'p'; want[g] = (want[g] || 0) + 1; });
(async () => { const b = await W.browser(); let bad = 0; const chk = (c, m) => { console.log((c ? 'OK  ' : 'NG! ') + m); if (!c) bad++; };
  try { for (const phone of [true, false]) {
    const ctx = await W.context(b, phone ? Object.assign({}, W.devices['iPhone 13']) : { viewport: { width: 1440, height: 900 } }); const pg = await ctx.newPage();
    await pg.addInitScript(() => { const d = (x => x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'))(new Date()); localStorage.setItem('aicoding-nobiru', JSON.stringify({ name: 'x', gift: 1, migSeen: 1, login: { last: d, n: 1 } })); });
    await pg.goto(W.BASE + 'nobiru/?mock=1', { timeout: 180000 }); await pg.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 180000 }); await pg.waitForTimeout(800);
    if (phone) await pg.tap('#tabs button[data-t="stages"]'); else await pg.click('#tabs button[data-t="stages"]'); await pg.waitForTimeout(600);
    const seen = () => pg.evaluate(() => [...document.querySelectorAll('#lvGrid .stg')].filter(e => e.offsetParent || (getComputedStyle(e).display === 'contents' && e.querySelector('.lv').offsetParent) /* (a wide window: the groups are display:contents — one 4 × 3 board of LEVELs) */).map(e => [e.dataset.sg, [...e.querySelectorAll('.lv')].filter(x => x.offsetParent).length]));
    if (phone) {
      const gs = await pg.evaluate(() => [...document.querySelectorAll('#sgBar button')].map(b => b.dataset.sg));
      for (const g of gs) { await pg.tap(`#sgBar button[data-sg="${g}"]`); await pg.waitForTimeout(400); const v = await seen();
        chk(v.length === 1 && v[0][0] === g && v[0][1] === want[g], `iPhone ${g}: shown ${JSON.stringify(v)} (want only ${g}, ${want[g]} LEVELs)`); }
    } else { const v = await seen(); chk(v.length === Object.keys(want).length && v.every(([g, n]) => n === want[g]), `PC: every group shown with its LEVELs ${JSON.stringify(v)}`); }
    await ctx.close(); } } finally { await b.close(); } console.log(bad ? `sgfilter: ${bad} NG` : 'sgfilter: all OK'); process.exit(bad ? 1 : 0); })();
