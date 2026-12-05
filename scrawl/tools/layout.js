#!/usr/bin/env node
/* SCRAWL — layout check (playwright + Chrome). node scrawl/tools/layout.js [baseURL] [--langs all] [--shots dir]
   Screens: title, setup (solo / party), chapters, records (4 tabs), play (exploring / fight / party fight / move mode), event card, shop,
   shrine, perk, reward, omen, results, rules (3 pages), settings, tutorial coach.  Sizes: PC 1920×1080, 1366×768, phone 390×844, 360×740,
   phone sideways 844×390.  Skins: paper, night.
   Finds: page wider than the window, text cut by its box, button labels on two lines, text under 12 px (body under 14 px phone / 15 px PC),
   visible buttons/controls outside the window, the map smaller than 150 px, yellow button backgrounds. */
const path = require('path'), fs = require('fs');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const args = process.argv.slice(2), base = (args.find(a => /^https?:/.test(a)) || 'http://localhost:8808/').replace(/\/?$/, '/');
const SHOTS = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const ALL = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const LANGS = args.includes('--langs') ? (args[args.indexOf('--langs') + 1] === 'all' ? ALL : args[args.indexOf('--langs') + 1].split(',')) : ['ja', 'en', 'de', 'ru', 'ar'];
const SIZES = args.includes('--sizes') ? args[args.indexOf('--sizes') + 1].split(',').map(s => { const [w, h, m] = s.split('x'); return [+w, +h, +(m || 0)]; }) : [[1920, 1080, 0], [1366, 768, 0], [390, 844, 1], [360, 740, 1], [844, 390, 1]];
const SKINS = ['paper', 'night'];
const probe = () => {
  const out = [], vw = innerWidth, vh = innerHeight, phone = !matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1040px) and (min-aspect-ratio: 3/4)').matches;
  const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); if (!(r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && +cs.opacity > 0.05)) return false; for (let p = e; p; p = p.parentElement) if (getComputedStyle(p).display === 'none') return false; return true; };
  const nm = e => (e.id ? '#' + e.id : '.' + String(e.className && e.className.baseVal == null ? e.className : '').split(' ')[0]) + ' “' + (e.textContent || '').trim().slice(0, 22) + '”';
  if (document.documentElement.scrollWidth > vw + 1) out.push(`page wider than window (${document.documentElement.scrollWidth} > ${vw})`);
  const inScroller = e => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const cs = getComputedStyle(p); if (/(auto|scroll)/.test(cs.overflowY + cs.overflowX) && p.scrollHeight > p.clientHeight + 2) return true; } return false; };
  document.querySelectorAll('button, .btn, a.ib, .act b, .act small, .res, .trait, .mi b, .mi small, .cc b, .dc b, h2, h3, .chip, .seg button, .tabs button, .htabs button, .opt b, .shopi b, .hn, .lbl').forEach(e => {
    if (!vis(e)) return;
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e), fs = parseFloat(cs.fontSize), txt = (e.textContent || '').trim();
    if ((r.right > vw + 1 || r.left < -1 || r.bottom > vh + 1) && !inScroller(e) && e.matches('button, .btn, a.ib')) out.push(`off screen: ${nm(e)} (${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}×${Math.round(r.height)})`);
    if (e.scrollWidth > e.clientWidth + 2 && cs.overflow !== 'visible' && !(cs.textOverflow === 'ellipsis' && e.title)) out.push(`cut: ${nm(e)} (${e.scrollWidth}>${e.clientWidth})`);
    if (fs < 12 && txt.length > 1 && !e.closest('.lg-t') && !e.matches('.ver')) out.push(`small text ${fs}px: ${nm(e)}`);
    if (e.matches('.btn, .seg button, .tabs button, .htabs button') && txt) { const lh = parseFloat(cs.lineHeight) || fs * 1.3; const kids = Array.from(e.childNodes).filter(n => n.nodeType === 3 && n.textContent.trim() || n.nodeType === 1 && n.tagName === 'SPAN'); let tall = 0; kids.forEach(k => { const rg = document.createRange(); rg.selectNodeContents(k); const rs = rg.getClientRects(); const tops = new Set(Array.from(rs).map(x => Math.round(x.top))); if (tops.size > 1) tall = 1; }); if (tall) out.push(`label wraps: ${nm(e)}`); }
    if (e.matches('button, .btn') && vis(e)) { const bg = cs.backgroundColor.match(/\d+(\.\d+)?/g); if (bg && (bg[3] == null || +bg[3] > .5)) { const [R, G, B] = bg.map(Number), mx = Math.max(R, G, B), mn = Math.min(R, G, B), s = mx ? (mx - mn) / mx : 0; let hh = 0; if (mx !== mn) { if (mx === R) hh = 60 * ((G - B) / (mx - mn)); else if (mx === G) hh = 60 * (2 + (B - R) / (mx - mn)); else hh = 60 * (4 + (R - G) / (mx - mn)); } if (hh < 0) hh += 360; if (hh >= 33 && hh <= 62 && s > .45 && mx > 120) out.push(`yellow button: ${nm(e)}`); } }
  });
  document.querySelectorAll('.mbd p, .cover-p, .note, .rules-pg li, .coach-b div').forEach(e => { if (!vis(e)) return; const f = parseFloat(getComputedStyle(e).fontSize); if (f < (phone ? 14 : 15) - .01 && !e.closest('.coach-b')) out.push(`body text ${f}px: ${nm(e)}`); if (e.closest('.coach-b') && f < 14) out.push(`coach text ${f}px`); });
  if (document.body.dataset.screen === 'play') {
    const m = document.getElementById('map').getBoundingClientRect(); if (Math.min(m.width, m.height) < (vh < 760 ? 120 : 150)) out.push(`map small ${Math.round(m.width)}×${Math.round(m.height)}`);
    const t = document.getElementById('tray').getBoundingClientRect(); if (t.bottom > vh + 1 || t.right > vw + 1) out.push(`tray off screen (${Math.round(t.right)},${Math.round(t.bottom)})`);
    const end = document.querySelector('#tfEnd, #tfRoll'); if (end && vis(end)) { const r = end.getBoundingClientRect(); if (r.bottom > vh + 1) out.push('end/roll button below the screen'); }
    document.querySelectorAll('#dice .die').forEach(d => { const r = d.getBoundingClientRect(), p = document.getElementById('dice').getBoundingClientRect(); if (r.top > p.top + r.height) out.push('dice wrap to two rows'); });
  }
  // review findings: the title menu must fit without scrolling; the setup sheet on phones must not be a long scroll;
  // the path bar stays inside the window; the boss/relic box and boss chip are not hidden under something else
  const scr = document.body.dataset.screen;
  if (scr === 'title' && document.getElementById('modal').hidden) { const c = document.querySelector('.cover'); if (c && c.scrollHeight > c.clientHeight + 2) out.push(`title needs scrolling (${c.scrollHeight}>${c.clientHeight})`); const a = document.getElementById('coverArt'), st = document.querySelector('.ct-sub'); if (a && st && vis(a)) { const r1 = a.getBoundingClientRect(), r2 = st.getBoundingClientRect(); if (Math.min(r1.right, r2.right) - Math.max(r1.left, r2.left) > 4 && Math.min(r1.bottom, r2.bottom) - Math.max(r1.top, r2.top) > 4) out.push('cover art overlaps the subtitle'); } }
  if (scr === 'setup' && phone) { const sb = document.getElementById('suBody'); if (sb.scrollHeight > sb.clientHeight * 2) out.push(`setup sheet long scroll (${sb.scrollHeight} in ${sb.clientHeight})`); }
  const pb = document.getElementById('pathBar'); if (pb && vis(pb)) { const r = pb.getBoundingClientRect(); if (r.left < -1 || r.right > vw + 1) out.push(`path bar outside the window (${Math.round(r.left)}..${Math.round(r.right)})`); const t = document.getElementById('pathTxt'); if (t.scrollHeight > t.clientHeight + 2) out.push('path bar text cut'); }
  if (document.getElementById('modal').hidden) document.querySelectorAll('.kit, #pgBoss').forEach(k => { if (!vis(k)) return; const r = k.getBoundingClientRect(); if (r.bottom > vh || r.top < 0) return; for (const [fx, fy] of [[.5, .5], [.5, .9], [.1, .9]]) { const x = r.left + r.width * fx, y = r.top + r.height * fy, e = document.elementFromPoint(x, y); if (e && !k.contains(e) && !e.closest('#coach, #dice, #fly')) { const sc = k.closest('.side-scroll'); if (sc && sc.scrollHeight > sc.clientHeight + 2) break; out.push(`${k.id ? '#' + k.id : '.kit'} covered by ${e.id || e.className && String(e.className.baseVal != null ? e.className.baseVal : e.className).split(' ')[0] || e.tagName}`); break; } } });
  return [...new Set(out)];
};
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const problems = []; let checks = 0;
  for (const [w, h, mob] of SIZES) for (const lang of LANGS) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: !!mob, hasTouch: !!mob });
    const p = await ctx.newPage(); p.setDefaultTimeout(90000); p.on('pageerror', e => problems.push(`${w}×${h} ${lang}: JS ${e.message}`));
    await p.addInitScript(l => { if (sessionStorage.getItem('lay')) return; sessionStorage.setItem('lay', 1); localStorage.clear(); localStorage.setItem('aicoding-lang', l); localStorage.setItem('scrawl-pref-v1', JSON.stringify({ speed: 'fast', sfx: 0, skin: 'paper' })); localStorage.setItem('scrawl-meta-v1', JSON.stringify({ tutorial: 1, runs: 3, wins: 1, ach: ['win1', 'ranger', 'alchemist'], seenMon: ['rat', 'orc', 'ratking'], seenRelic: ['clover'], best: { novice: 120 }, bestWin: { novice: 1 }, daily: { '2026-12-01': { g: 90, w: 0 } }, chapters: { cellar: { rank: 'A', g: 140 } } })); }, lang);
    await p.goto(base + 'scrawl/', { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => document.body.classList.contains('ready')); await p.waitForTimeout(500);
    const shot = async n => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${w}x${h}-${lang}-${n}.png`) }); };
    const run = async (tag, fn) => { if (fn) await p.evaluate(fn); await p.waitForTimeout(750); await p.waitForFunction(() => document.getAnimations().every(a => a.playState !== 'running' || a.effect && a.effect.getTiming().iterations === Infinity), null, { timeout: 8000 }).catch(() => {}); const r = await p.evaluate(probe); checks++; r.forEach(x => problems.push(`${w}×${h} ${lang} ${tag}: ${x}`)); await shot(tag); };
    const skins = lang === 'ja' || lang === 'en' ? SKINS : ['paper'];
    for (const sk of skins) {
      await p.evaluate(s => { document.body.dataset.skin = s; }, sk);
      const t = s => s + (sk === 'paper' ? '' : '-' + sk);
      await run(t('title'), () => ScrawlApp.showTitle());
      await run(t('setup'), () => ScrawlApp.openSetup('quick'));
      await run(t('setup-party'), () => { document.querySelectorAll('#suPm button')[1].click(); document.querySelectorAll('.cc')[2].click(); document.querySelector('#suCust').click(); });
      await run(t('chapters'), () => ScrawlApp.openList('chapters'));
      if (sk === 'paper') for (const tb of ['stats', 'ach', 'bestiary', 'relics']) await run('records-' + tb, `ScrawlApp.openList('records');document.querySelector('#lsTabs [data-t=${tb}]').click()`);
      // play: solo
      await p.evaluate(() => { ScrawlApp.openSetup('quick'); document.querySelectorAll('#suPm button')[0].click(); document.querySelectorAll('.cc')[0].click(); document.querySelector('#suGo').click(); }); await p.waitForTimeout(1400);
      await run(t('play-roll'));
      await p.evaluate(() => ScrawlApp.onRoll()); await p.waitForTimeout(700);
      await run(t('play-act'));
      for (let i = 0; i < 200; i++) { const ok = await p.evaluate(() => { const S = ScrawlApp.S; return S.combat && S.phase === 'act' && !S.pending && document.getElementById('modal').hidden; }); if (ok) break; await p.evaluate(() => ScrawlApp.autoStep('smart')); }
      await run(t('play-fight'));
      if (sk === 'paper') {
        await run('event', () => { const S = ScrawlApp.S; S.pending = { type: 'event', id: 'altar' }; ScrawlApp.showPending(); });
        await run('event2', () => { const S = ScrawlApp.S; S.pending = { type: 'event', id: 'forge' }; ScrawlApp.showPending(); });
        await run('shop', () => { const S = ScrawlApp.S; S.gold = 9; S.pending = { type: 'shop', stock: ScrawlEngine.D.SHOP.map(x => Object.assign({}, x)), bought: [] }; ScrawlApp.showPending(); });
        await run('shrine', () => { const S = ScrawlApp.S; S.pending = { type: 'shrine' }; ScrawlApp.showPending(); });
        await run('perk', () => { const S = ScrawlApp.S; S.pending = { type: 'perk', h: 0, offer: ['heavycleave', 'shieldwall'] }; ScrawlApp.showPending(); });
        await run('reward', () => { const S = ScrawlApp.S; S.pending = { type: 'reward', offer: ['bonedice', 'wardstone', 'starchart'] }; ScrawlApp.showPending(); });
        await p.evaluate(() => { const S = ScrawlApp.S; S.pending = null; document.getElementById('modal').hidden = true; });
        await run('settings', () => ScrawlApp.openSettings());
        for (const k of [1, 3, 5]) await run('rules' + k, `ScrawlApp.openRules(${k})`);
        await run('results', () => { const S = ScrawlApp.S; S.over = 'win'; S.recorded = true; ScrawlApp.showResults(); });
        // party fight
        await p.evaluate(() => { document.getElementById('modal').hidden = true; ScrawlApp.openSetup('quick'); document.querySelectorAll('#suPm button')[1].click(); document.querySelectorAll('.cc')[1].click(); document.querySelectorAll('.cc')[3].click(); document.querySelector('#suGo').click(); }); await p.waitForTimeout(1400);
        for (let i = 0; i < 200; i++) { const ok = await p.evaluate(() => { const S = ScrawlApp.S; return S.combat && S.phase === 'act' && !S.pending && document.getElementById('modal').hidden; }); if (ok) break; await p.evaluate(() => ScrawlApp.autoStep('smart')); }
        await run('party-fight');
        // tutorial: first step and the move step
        await run('tutorial', () => ScrawlApp.startTutorial());
      }
    }
    await ctx.close();
  }
  await b.close();
  console.log(`${checks} screens checked, ${problems.length} problems`);
  problems.forEach(x => console.log(' - ' + x));
  process.exit(problems.length ? 1 : 0);
})();
