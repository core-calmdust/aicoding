#!/usr/bin/env node
/* The lock message is never cut off (2026-12-07 ユーザー「Level X を何問クリアすると〜みたいなポップアップが最下部に表示されるせいで見切れます」).
   node tools/lock-toast.js [baseURL] [--only g1,g2] [--shots dir]
   Each puzzle's stage list (すうじループ・ひとふでライン・はちみつスイーパー・にょろろんアナゴン・橋をかけろ), PC 1440×900 · 1920×1080 · 1024×768
   and iPhone 375 · 390 · 430: a real tap on the first locked LEVEL (the page at the top) and on the last one (scrolled to the
   bottom) → the message's box is wholly inside the screen (0 px cut), not under the bottom tabs, and beside the tapped card. */
const path = require('path'), fs = require('fs');
const { fixUrl } = require('./gamedirs.js');   // (a page opened by the game's old folder → its folder now, board/chess/…)
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const args = process.argv.slice(2), base = (args.find(a => /^https?:/.test(a)) || 'http://127.0.0.1:8812/').replace(/\/?$/, '/');
const shots = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null; if (shots) fs.mkdirSync(shots, { recursive: true });
const only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null;
const today = (d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date());
const SIZES = [['PC 1440×900', 1440, 900, false], ['PC 1920×1080', 1920, 1080, false], ['PC 1024×768', 1024, 768, false], ['iPhone 375', 375, 667, true], ['iPhone 390', 390, 844, true], ['iPhone 430', 430, 932, true]];
const GAMES = { slither: { seenRule: { c: 1, t: 1 } }, hitofude: { seenRule: { o: 1, d: 1, c: 1 } }, mines: { st: {}, seenTech: { 2: 1, 3: 1, 4: 1 } }, nobiru: { seenRule: { w: 1, o: 1, s: 1, z: 1, f: 1 } }, hashi: { seenRule: { f: 1, l: 1, i: 1, c: 1, t: 1 } } };
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };
(async () => {
  const b = await chromium.launch(); const rows = [];
  for (const [g, seed] of Object.entries(GAMES)) {
    if (only && !only.includes(g)) continue;
    for (const [sz, w, h, phone] of SIZES) {
      const ctx = await b.newContext(phone ? { viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: w, height: h } });
      const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
      await p.addInitScript(([g, seed, td]) => { if (sessionStorage.getItem('i')) return; sessionStorage.setItem('i', 1); localStorage.setItem('aicoding-lang', 'ja'); localStorage.setItem('aicoding-' + g, JSON.stringify(Object.assign({ gift: 1, migSeen: 1, login: { last: td, n: 1 }, auto: false, name: 't' }, seed))); }, [g, seed, today]);
      await p.goto(fixUrl(base + g + '/?nofreeze&mock=1'), { waitUntil: 'networkidle' }); await p.waitForTimeout(900);
      await p.evaluate(() => { for (const q of ['#mw #mX', '.hfr-x']) { const e = document.querySelector(q); if (e && e.offsetParent) e.click(); } });
      const tapSel = async (s, idx) => { const r = await p.evaluate(([s, idx]) => { const L = [...document.querySelectorAll(s)].filter(e => e.offsetParent && e.getBoundingClientRect().height > 0); /* (phones: one group of LEVELs shown) */ const e = idx < 0 ? L[L.length + idx] : L[idx]; if (!e) return null; if (idx < 0) window.scrollTo(0, document.documentElement.scrollHeight); const tb = document.querySelector('.tabs'), tr = tb && getComputedStyle(tb).position === 'fixed' ? tb.getBoundingClientRect() : null, q = e.getBoundingClientRect(); if (idx >= 0 || (tr && q.bottom > tr.top - 4)) e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.top, b.bottom]; }, [s, idx]); if (!r) return null; if (phone) await p.touchscreen.tap(r[0], r[1]); else await p.mouse.click(r[0], r[1]); return r; };
      await tapSel('#tabs button[data-t="stages"]', 0); await p.waitForTimeout(700);
      const locked = await p.evaluate(() => [...document.querySelectorAll('#lvGrid .lv')].filter(e => e.offsetParent && e.getBoundingClientRect().height > 0).map((e, i) => e.className.includes('lock') || e.querySelector('.lk, .lock, svg.lock') ? i : -1).filter(i => i >= 0));
      for (const [tag, which] of [['first', 'first'], ['last', 'last']]) {
        const idx = which === 'first' ? (locked.length ? locked[0] : 1) : -1;
        const card = await tapSel('#lvGrid .lv', idx); await p.waitForTimeout(450);
        const m = await p.evaluate(() => { const e = document.getElementById('homeToast'), r = e.getBoundingClientRect(), tb = document.querySelector('.tabs'), tr = tb && getComputedStyle(tb).position === 'fixed' ? tb.getBoundingClientRect() : null;
          return { on: e.classList.contains('on') && !!e.textContent, txt: e.textContent, t: Math.round(r.top), b: Math.round(r.bottom), l: Math.round(r.left), r: Math.round(r.right), H: innerHeight, W: innerWidth, tabTop: tr && tr.top > innerHeight / 2 ? Math.round(tr.top) : null }; });
        const cut = Math.max(0, -m.t) + Math.max(0, m.b - m.H) + Math.max(0, -m.l) + Math.max(0, m.r - m.W), underTabs = m.tabTop != null && m.b > m.tabTop;
        const near = card && Math.min(Math.abs(m.t - card[3]), Math.abs(m.b - card[2])) < 60;
        rows.push([g, sz, tag, m.on ? 'shown' : 'not shown', `${m.t}–${m.b} / ${m.H}`, cut + 'px', underTabs ? 'under tabs' : 'clear', near ? 'beside card' : '—']);
        ok(m.on && cut === 0 && !underTabs && near, `${g} ${sz} ${tag}: ${JSON.stringify(m)}`);
        if (shots) await p.screenshot({ path: path.join(shots, `${g}-${sz.replace(/[ ×]/g, '_')}-${tag}.png`) });
        await p.waitForTimeout(2400);
      }
      ok(!errs.length, `${g} ${sz}: no page errors (${errs.slice(0, 2)})`);
      await ctx.close();
    }
  }
  await b.close();
  rows.forEach(r => console.log(r.join('\t')));
  console.log(`lock-toast: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
