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
    const step = () => p.evaluate(() => ScrawlApp.tut ? ScrawlApp.tut.i : -1);
    const check = async () => { await p.waitForTimeout(400); const r = await p.evaluate(() => { const c = document.getElementById('coachB').getBoundingClientRect(), hl = document.querySelector('.hl'); if (!hl || document.getElementById('coach').hidden || document.getElementById('paper').classList.contains('moving')) return null; const r = hl.getBoundingClientRect(); const ov = Math.max(0, Math.min(c.right, r.right) - Math.max(c.left, r.left)) * Math.max(0, Math.min(c.bottom, r.bottom) - Math.max(c.top, r.top)); return { ov, area: r.width * r.height, out: c.bottom > innerHeight + 1 || c.top < 0 || c.right > innerWidth + 1 || c.left < -1 }; }); if (r && r.area && r.ov / r.area > .25 && r.area < w * h * .3) problems.push(`${w}×${h} ${lang} step ${await step()}: the note covers ${Math.round(100 * r.ov / r.area)}% of what it points at`); if (r && r.out) problems.push(`${w}×${h} ${lang} step ${await step()}: note off screen`); };
    // a real tap (touch) or mouse click at the centre of what the player sees; first check nothing else sits on that spot
    const tapAt = async (sel, label) => {
      await p.waitForSelector(sel, { state: 'visible', timeout: 15000 });
      const pt = await p.evaluate(sel => { const e = document.querySelector(sel); e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, top = document.elementFromPoint(x, y); return { x, y, ok: !!top && (top === e || e.contains(top) || top.closest(sel) === e), on: top ? (top.id || top.className && String(top.className.baseVal != null ? top.className.baseVal : top.className) || top.tagName) : 'nothing' }; }, sel);
      if (!pt.ok) problems.push(`${w}×${h} ${lang} step ${await step()}: ${label} is covered by "${pt.on}"`);
      if (mob) await p.touchscreen.tap(pt.x, pt.y); else await p.mouse.click(pt.x, pt.y);
    };
    const next = async () => { await check(); await tapAt('#coNext', 'next'); await p.waitForTimeout(350); };
    const clickDie = async i => { await check(); await tapAt(`#dice .die[data-i="${i}"]`, 'die ' + i); await p.waitForTimeout(250); };
    const clickAct = async a => { const idx = await p.evaluate(a => { const n = ScrawlI18n.t(document.documentElement.lang, 'act.' + a); return Array.from(document.querySelectorAll('#acts .act')).findIndex(x => x.querySelector('b').textContent.trim() === n); }, a); await tapAt(`#acts .act:nth-of-type(${idx + 1})`, 'action ' + a); await p.waitForTimeout(900); };
    const room = async i => { await check(); await tapAt(`#map .room[data-i="${i}"]`, 'room ' + i); await p.waitForTimeout(300); await tapAt('#pathGo', 'go'); await p.waitForTimeout(1800); };
    const roll = async () => { await check(); await tapAt('#tfRoll', 'roll'); await p.waitForTimeout(1500); };
    const end = async () => { await check(); await tapAt('#tfEnd', 'end round'); await p.waitForTimeout(2200); };
    try {
      await tapAt('[data-m=tutorial]', 'tutorial button'); await p.waitForTimeout(1200);
      await next();                       // 1 welcome
      await roll();                       // 2
      await next();                       // 3 dice
      // a wrong action is refused while a step asks for something else
      const before = await step(); await tapAt('#dice .die[data-i="2"]', 'wrong die'); await p.waitForTimeout(200); if (await step() !== before || await p.evaluate(() => document.querySelector('#dice .die[data-i="2"]').classList.contains('sel'))) problems.push(`${w}×${h} ${lang}: a die the step did not ask for was taken`);
      await clickDie(1); await clickAct('move'); // 4
      await room(8);                      // 5 → fight
      await next();                       // 6 fight explained
      await clickDie(2); await clickAct('strike'); // 7
      await next();                       // 8 dread
      await end();                        // 9
      await next();                       // 10 torch
      await roll();                       // 11
      await clickDie(1); await clickAct('move'); await room(3); // 12 → event card
      await p.waitForTimeout(600); await tapAt('#mbox .opt[data-k="0"]', 'event option'); await p.waitForTimeout(900); // 13 event
      await end();                        // 14
      await roll();                       // 15
      await clickDie(2); await clickAct('move'); await room(1); // 16 → boss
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
