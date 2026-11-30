/* A small playwright driver for checking the pages (local server at 127.0.0.1:8123, external requests blocked):
   node domino/tools/pw/run.js <scenario.js> — the scenario module exports async (page, util) => {} */
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const scen = require(path.resolve(process.argv[2]));
  const o = scen.opts || {};
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const mk = async (w, h, mobile) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, ...(mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
    await ctx.route(u => !/^http:\/\/127\.0\.0\.1/.test(String(u)) && !/^data:/.test(String(u)), r => r.abort());
    // a returning player: no first-visit presents / tours
    await ctx.addInitScript(() => { try { if (!localStorage.getItem('__pw')) { localStorage.setItem('__pw', '1'); const W = JSON.parse(localStorage.getItem('atlas-v1') || '{}'); W.giftSkin = 1; localStorage.setItem('atlas-v1', JSON.stringify(W)); } } catch (e) {} });
    const p = await ctx.newPage(); p.setDefaultTimeout(90000);
    const errs = []; p.on('pageerror', e => errs.push('ERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('console', m => { if ((m.type() === 'error' || (process.env.PWWARN && m.type() === 'warning')) && !/Failed to load resource|net::ERR/.test(m.text())) errs.push('console ' + m.text().slice(0, 300)); });
    p.errs = errs; return p;
  };
  const util = { mk, shot: (p, f) => p.screenshot({ path: f }), wait: ms => new Promise(r => setTimeout(r, ms)) };
  try { await scen(util); } catch (e) { console.log('SCENARIO ERROR', e.message); }
  await b.close();
})();
