#!/usr/bin/env node
/* SCRAWL — the tutorial can be finished by doing exactly what the notes say, on a phone (tap, 390×844 DPR3) and on PC (click),
   in Japanese and English. Also: a step that asks for one thing refuses another (the note shakes), and the coach note never covers
   the element it points at. node scrawl/tools/tutorial.js */
const path = require('path');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const base = (process.argv.find(a => /^https?:/.test(a)) || 'http://localhost:8808/').replace(/\/?$/, '/');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const problems = [];
  for (const [w, h, mob, dpr, lang] of [[390, 844, 1, 3, 'ja'], [1366, 768, 0, 1, 'en'], [360, 740, 1, 2, 'de'], [1920, 1080, 0, 1, 'ar']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: !!mob, hasTouch: !!mob });
    await ctx.route(/fonts\.(gstatic|googleapis)\.com/, r => r.abort()); const p = await ctx.newPage(); p.setDefaultNavigationTimeout(90000); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(l => { localStorage.clear(); localStorage.setItem('aicoding-lang', l); localStorage.setItem('scrawl-pref-v1', JSON.stringify({ speed: 'fast', sfx: 0 })); }, lang);
    await p.goto(base + 'scrawl/', { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => document.body.classList.contains('ready'));
    await p.click('[data-m=tutorial]'); await p.waitForTimeout(1200);
    const step = () => p.evaluate(() => ScrawlApp.tut ? ScrawlApp.tut.i : -1);
    const check = async () => { await p.waitForTimeout(400); const r = await p.evaluate(() => { const c = document.getElementById('coachB').getBoundingClientRect(), hl = document.querySelector('.hl'); if (!hl || document.getElementById('coach').hidden) return null; const r = hl.getBoundingClientRect(); const ov = Math.max(0, Math.min(c.right, r.right) - Math.max(c.left, r.left)) * Math.max(0, Math.min(c.bottom, r.bottom) - Math.max(c.top, r.top)); return { ov, area: r.width * r.height, out: c.bottom > innerHeight + 1 || c.top < 0 || c.right > innerWidth + 1 || c.left < -1 }; }); if (r && r.area && r.ov / r.area > .25) problems.push(`${w}×${h} ${lang} step ${await step()}: the note covers ${Math.round(100 * r.ov / r.area)}% of what it points at`); if (r && r.out) problems.push(`${w}×${h} ${lang} step ${await step()}: note off screen`); };
    const next = async () => { await check(); await p.click('#coNext'); await p.waitForTimeout(350); };
    const clickDie = async i => { await check(); await p.click(`#dice .die[data-i="${i}"]`); await p.waitForTimeout(200); };
    const clickAct = async a => { await p.evaluate(a => { const n = ScrawlI18n.t(document.documentElement.lang, 'act.' + a); const btn = Array.from(document.querySelectorAll('#acts .act')).find(x => x.querySelector('b').textContent.trim() === n); btn.click(); }, a); await p.waitForTimeout(900); };
    const room = async i => { await check(); await p.evaluate(i => document.querySelector(`#map .room[data-i="${i}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true })), i); await p.waitForTimeout(200); await p.click('#pathGo'); await p.waitForTimeout(1800); };
    const roll = async () => { await check(); await p.click('#tfRoll'); await p.waitForTimeout(1500); };
    const end = async () => { await check(); await p.click('#tfEnd'); await p.waitForTimeout(2200); };
    try {
      await next();                       // 1 welcome
      await roll();                       // 2
      await next();                       // 3 dice
      // a wrong action is refused while a step asks for something else
      const before = await step(); await p.evaluate(() => { const s = document.querySelector('#dice .die[data-i="2"]'); s.click(); }); await p.waitForTimeout(200); if (await step() !== before || await p.evaluate(() => document.querySelector('#dice .die[data-i="2"]').classList.contains('sel'))) problems.push(`${w}×${h} ${lang}: a die the step did not ask for was taken`);
      await clickDie(1); await clickAct('move'); // 4
      await room(8);                      // 5 → fight
      await next();                       // 6 fight explained
      await clickDie(2); await clickAct('strike'); // 7
      await next();                       // 8 dread
      await end();                        // 9
      await next();                       // 10 torch
      await roll();                       // 11
      await clickDie(3); await clickAct('move'); await room(2); // 12 → shrine
      await p.waitForTimeout(500); await p.click('#mbox .opt[data-k="0"]'); await p.waitForTimeout(900); // 13 shrine
      await end();                        // 14
      await roll();                       // 15
      await clickDie(3); await clickAct('move'); await room(1); // 16 → boss
      await next();                       // 17
      await clickDie(0); await clickDie(1); await clickAct('cleave'); // 18
      for (let k = 0; k < 6; k++) { const over = await p.evaluate(() => ScrawlApp.S && ScrawlApp.S.over); if (over) break; await p.evaluate(() => ScrawlApp.autoStep('smart')); await p.waitForTimeout(600); } // 19 finish
      await p.waitForTimeout(800);
      const res = await p.evaluate(() => ({ over: ScrawlApp.S && ScrawlApp.S.over, done: JSON.parse(localStorage.getItem('scrawl-meta-v1') || '{}').tutorial }));
      if (res.over !== 'win' || !res.done) problems.push(`${w}×${h} ${lang}: tutorial not finished (${JSON.stringify(res)}, step ${await step()})`);
    } catch (e) { await p.screenshot({ path: `/tmp/tut-fail-${w}.png` }).catch(() => {}); problems.push(`${w}×${h} ${lang}: stuck at step ${await step()}: ${e.message.split('\n')[0]}`); }
    if (errs.length) problems.push(`${w}×${h} ${lang}: JS ${errs[0]}`);
    await ctx.close();
  }
  await b.close();
  console.log(problems.length ? problems.join('\n') : 'tutorial OK in 4 setups'); process.exit(problems.length ? 1 : 0);
})();
