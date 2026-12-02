#!/usr/bin/env node
/* ひとふでライン — the home tabs line up with the profile band and the cards (PC), and sit as a bottom bar on phones.
   node hitofude/tools/tabs.js [baseURL] [--shots dir] — 4 sizes × 6 themes × 4 tabs (今日の問題・ステージ・変わり種・記録), landscape too. */
const path = require('path'), fs = require('fs');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const args = process.argv.slice(2), base = (args.find(a => /^https?:/.test(a)) || 'http://localhost:8766/').replace(/\/?$/, '/'), shots = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;
if (shots) fs.mkdirSync(shots, { recursive: true });
const SIZES = [['pc1920', 1920, 1080, false], ['pc1366', 1366, 768, false], ['ph390', 390, 844, true], ['ph360', 360, 740, true], ['ph844l', 844, 390, true], ['ph740l', 740, 360, true]];
const THEMES = ['leaf', 'sakura', 'ocean', 'sumi', 'citrus', 'night'];
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); let n = 0; const bad = [];
  for (const [nm, w, h, mob] of SIZES) for (const th of THEMES) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: mob ? 2 : 1, isMobile: mob, hasTouch: mob }), p = await ctx.newPage();
    await p.addInitScript(th => { if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i', 1); localStorage.setItem('aicoding-hitofude', JSON.stringify({ theme: th })); } }, th);
    await p.goto(base + 'hitofude/', { waitUntil: 'networkidle' }); await p.addStyleTag({ content: '.tabpill{transition:none!important}' }); await p.waitForTimeout(500);
    for (const tab of ['daily', 'stages', 'var', 'rec']) {
      await p.evaluate(k => document.querySelector(`#tabs button[data-t="${k}"]`).click(), tab); await p.waitForTimeout(800);
      const r = await p.evaluate(() => { const R = e => { const b = e.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom), w: Math.round(b.width) }; };
        const tabs = R(document.getElementById('tabs')), prof = R(document.getElementById('prof')), pane = [...document.querySelectorAll('.tabp')].find(x => !x.hidden);
        const cards = [...pane.querySelectorAll('.card,.lv,.dsec')].filter(e => e.getBoundingClientRect().width > 0).map(R);
        const btns = [...document.querySelectorAll('#tabs button')].filter(e => getComputedStyle(e).display !== 'none').map(R),   // (マイページ is a phone-only tab)
        on = document.querySelector('#tabs button.on'), pill = document.querySelector('#tabs .tabpill');
        return { tabs, prof, cards, btns, vw: innerWidth, vh: innerHeight, pill: pill && getComputedStyle(pill).display !== 'none' ? R(pill) : null, on: R(on), cardL: Math.min(...cards.map(c => c.l)), cardR: Math.max(...cards.map(c => c.r)), lastBottom: document.querySelector('.hwrap').scrollHeight }; });
      n++;
      const ws = r.btns.map(x => x.w), even = Math.max(...ws) - Math.min(...ws) <= 2;
      if (!mob || r.vw > 760) {
        if (Math.abs(r.tabs.l - r.prof.l) > 1 || Math.abs(r.tabs.r - r.prof.r) > 1) bad.push(`${nm} ${th} ${tab}: tabs ${r.tabs.l}-${r.tabs.r} vs profile ${r.prof.l}-${r.prof.r}`);
        if (Math.abs(r.tabs.l - r.cardL) > 1 || Math.abs(r.tabs.r - r.cardR) > 1) bad.push(`${nm} ${th} ${tab}: tabs ${r.tabs.l}-${r.tabs.r} vs cards ${r.cardL}-${r.cardR}`);
        if (r.pill && (Math.abs(r.pill.l - r.on.l) > 1 || Math.abs(r.pill.w - r.on.w) > 1)) bad.push(`${nm} ${th} ${tab}: pill not under the chosen tab ${JSON.stringify(r.pill)} ${JSON.stringify(r.on)}`);
      } else {
        if (r.tabs.l !== 0 || r.tabs.r !== r.vw || r.tabs.b !== r.vh) bad.push(`${nm} ${th} ${tab}: bottom bar ${JSON.stringify(r.tabs)} (vw ${r.vw}, vh ${r.vh})`);
      }
      if (!even) bad.push(`${nm} ${th} ${tab}: tabs not even ${ws}`);
      if (shots && th === 'leaf' || shots && th === 'night' && tab === 'daily') await p.screenshot({ path: path.join(shots, `${nm}-${th}-${tab}.png`) });
    }
    await ctx.close();
  }
  await b.close();
  bad.forEach(x => console.log('  ✗ ' + x)); console.log(`tabs: ${n} screens, ${bad.length} problems`);
})();
