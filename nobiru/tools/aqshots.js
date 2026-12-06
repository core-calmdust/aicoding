#!/usr/bin/env node
/* にょろろんアナゴン — screenshots of the pixel aquarium (2026-12-05): both looks (ひる / よる) × window sizes × screens, and the letter sizes
   of the play screen. node nobiru/tools/aqshots.js [out dir]   AQ_W=390,1440 to pick sizes, AQ_T=day,night, AQ_S=home,level,play,big,clear,set */
'use strict';
const W = require('./pw.js');
const OUT = process.argv[2] || '/tmp/nobiru-aq';
require('fs').mkdirSync(OUT, { recursive: true });
const SIZES = [[390, 844, 3], [667, 375, 3], [1024, 768, 2], [1280, 720, 1], [1440, 900, 1], [1920, 1080, 1], [1456, 1533, 2], [1820, 2020, 2]].filter(([w]) => !process.env.AQ_W || process.env.AQ_W.split(',').includes(String(w)));
const TONES = (process.env.AQ_T || 'day,night').split(',');
const SCR = (process.env.AQ_S || 'home,level,play,big,clear,set').split(',');
const fontProbe = () => { const out = {}; const sel = { label: '#play .pinfo small', num: '#play .pinfo b', time: '#play .ptime', room: '#play .ppal', note: '#play .pnote p', btn: '#play .cbl', hintN: '#play .cb sup' };
  for (const k in sel) { const e = document.querySelector(sel[k]); if (e && e.offsetParent) out[k] = parseFloat(getComputedStyle(e).fontSize); }
  const B = NobiApp.board; if (B) { const m = B.metrics, r = document.getElementById('pBoardWrap').getBoundingClientRect(); out.cell = +m.cs.toFixed(1); out.area = Math.round(r.width) + '×' + Math.round(r.height); out.roomH = Math.round(m.cs * B.puzzle.h); const cx = r.left + m.x0 + m.cs * B.puzzle.w / 2, cy = r.top + m.y0 + m.cs * B.puzzle.h / 2, tp = document.querySelector('header.top'), hb = tp && tp.offsetParent ? tp.getBoundingClientRect().bottom : 0; out.dx = +(cx - innerWidth / 2).toFixed(1); out.dy = +(cy - (hb + innerHeight) / 2).toFixed(1);
    const ct = document.querySelector('#play .pctl').getBoundingClientRect(); out.ctlDy = +((ct.top + ct.bottom) / 2 - cy).toFixed(1); }
  return out; };
(async () => {
  const b = await W.browser(); const log = [];
  try {
    for (const [w, h, dpr] of SIZES) for (const tn of TONES) {
      const phone = w < 900 && dpr > 1;
      const ctx = await W.context(b, Object.assign(phone ? Object.assign({}, W.devices['iPhone 13'], { viewport: { width: w, height: h }, screen: { width: w, height: h } }) : { viewport: { width: w, height: h }, deviceScaleFactor: dpr }, { locale: process.env.AQ_L || 'ja-JP' }));
      const pg = await ctx.newPage(); pg.on('pageerror', e => log.push(`${w}×${h} ${tn}: JS ${e.message}`));
      await pg.addInitScript(t => { localStorage.setItem('aicoding-nobiru-aq', t); localStorage.setItem('aicoding-nobiru', JSON.stringify({ name: 'x', gift: 1, migSeen: 1, auto: 0, seenRule: { w: 1, o: 1, s: 1, z: 1, f: 1 }, login: { last: ((d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date()), n: 1 } })); }, tn);
      const open = async q => { await pg.goto(W.BASE + 'nobiru/?mock=1' + (q || ''), { timeout: 180000 }); await pg.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 180000 }); await pg.waitForTimeout(1200); };
      const shot = async n => { await pg.screenshot({ path: `${OUT}/${w}x${h}-${tn}-${n}.png` }); };
      const skip = async () => { for (let i = 0; i < 10; i++) { const on = await pg.evaluate(() => { const e = document.getElementById('lvx'); return !!(e && !e.hidden); }); if (!on) break; await pg.evaluate(() => { const e = document.getElementById('lvx'); e.onpointerdown && e.onpointerdown(); e.onpointerdown && e.onpointerdown(); }); await pg.waitForTimeout(500); } };
      if (SCR.includes('home')) { await open(); await shot('home'); }
      if (SCR.includes('set')) { await open(); await pg.click('#btnSet'); await pg.waitForTimeout(500); await shot('settings'); }
      if (SCR.includes('level')) { await open(); await pg.evaluate(() => { const t = document.querySelector('#tabs button[data-t="stages"]'); t && t.click(); }); await pg.waitForTimeout(500); await shot('stages'); await pg.evaluate(() => { const lv = document.querySelectorAll('#lvGrid .lv')[0]; lv && lv.click(); }); await pg.waitForTimeout(900); await shot('level'); }
      if (SCR.includes('play')) { await open('&stage=1-2'); await skip(); await pg.waitForTimeout(600); await shot('play-small'); log.push(`${w}×${h} ${tn} play-small ${JSON.stringify(await pg.evaluate(fontProbe))}`); }
      if (SCR.includes('big')) { await open('&stage=12-30'); await skip(); await pg.waitForTimeout(600); await shot('play-big'); log.push(`${w}×${h} ${tn} play-big ${JSON.stringify(await pg.evaluate(fontProbe))}`); }
      if (SCR.includes('clear')) { await open('&stage=2-3'); await skip();
        await pg.evaluate(() => { const B = NobiApp.board, P = B.puzzle, E = NobiApp.E; for (let i = 1; i < P.sol.length; i++) B.go(E.dirOf(P, B.state.path[B.state.path.length - 1], P.sol[i])); });
        await pg.waitForFunction(() => !document.getElementById('clearOv').hidden, null, { timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(1600); await shot('clear'); }
      await ctx.close();
    }
  } finally { await b.close(); }
  console.log(log.join('\n'));
})();
