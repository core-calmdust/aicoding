#!/usr/bin/env node
/* にょろろんアナゴン — the header (logo + title) on phones and PC in all 14 languages: the title is not cut, does not wrap, and
   does not run under the icons. node nobiru/tools/header.js */
'use strict';
const W = require('./pw.js');
const L = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
(async () => {
  const b = await W.browser(); const bad = []; let n = 0;
  for (const [w, h, m] of [[360, 740, 1], [390, 844, 1], [430, 932, 1], [844, 390, 1], [1366, 768, 0]]) {
    const ctx = await W.context(b, { viewport: { width: w, height: h }, deviceScaleFactor: m ? 3 : 1, isMobile: !!m, hasTouch: !!m }); const pg = await ctx.newPage();
    await pg.addInitScript(() => localStorage.setItem('aicoding-nobiru', JSON.stringify({ name: 'x', gift: 1, migSeen: 1, login: { last: ((d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date()), n: 1 } })));
    await pg.goto(W.BASE + 'nobiru/?mock=1'); await pg.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 180000 });
    for (const l of L) {
      await pg.evaluate(x => NobiApp.setLang(x), l); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(250);
      const r = await pg.evaluate(() => { const lg = document.querySelector('#logo span'), logo = document.getElementById('logo'), ic = document.querySelector('.top .icons'), br = document.querySelector('.top .brand');
        const a = lg.getBoundingClientRect(), i = ic.getBoundingClientRect(), bb = br.getBoundingClientRect(), rtl = document.documentElement.dir === 'rtl', lh = parseFloat(getComputedStyle(lg).lineHeight) || parseFloat(getComputedStyle(lg).fontSize) * 1.3;
        const out = []; if (lg.scrollWidth > lg.clientWidth + 1) out.push('title cut ' + lg.scrollWidth + '>' + lg.clientWidth);
        if (a.height > lh * 1.6) out.push('title wraps (' + Math.round(a.height) + 'px)');
        if (!rtl && bb.right > i.left + 1) out.push('title under the icons'); if (rtl && bb.left < i.right - 1) out.push('title under the icons (rtl)');
        if (a.left < -1 || a.right > innerWidth + 1) out.push('title off screen');
        if (parseFloat(getComputedStyle(lg).fontSize) < 12) out.push('title font ' + getComputedStyle(lg).fontSize);
        return out.concat([lg.textContent]); });
      n++; const name = r.pop(); r.forEach(x => bad.push(`${w} ${l} “${name}”: ${x}`));
    }
    await ctx.close();
  }
  await b.close(); console.log(`header: ${n} screens, ${bad.length} problems`); bad.forEach(x => console.log('  ' + x)); process.exit(bad.length ? 1 : 0);
})();
