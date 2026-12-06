#!/usr/bin/env node
/* にょろろんアナゴン — frames inside frames, frames touching (2026-12-06 ユーザー「アイコンボックスが二重になってる＆スペースが全くないくっついた
   状態じゃなくしてください」「先ほども同じ依頼をしたはずですが」).
   A "frame" is anything that draws an edge: a pixel box (border-image), a visible border on all four sides, a hard box-shadow ring (no blur), and the
   pictures that paint their own frame (room thumbnails, the aquarium scenes). On every screen — home, stage list, records, my page, a
   LEVEL, play, pause (おやすみちゅう), clear, settings, rules, achievements — at 390×844, 375×667, 430×932 (iPhone 13 emulation) and
   1440×900, ひる and よる:
     · nested: a frame inside another frame closer than 6 px to its edge (reads as a double frame);
     · touching: two frames, neither inside the other, closer than 6 px side by side (or overlapping).
   Only what is really on top counts (the room behind a dialog is skipped); dots under 14 px, one box drawn by two elements, and the page
   scrolling under a fixed bar are not findings. node nobiru/tools/boxaudit.js [out dir]   (BA_W=390,1440)
   → prints each finding; exit 1 when there is any. Screenshots of every screen go to the out dir. */
'use strict';
const W = require('./pw.js'), fs = require('fs');
const OUT = process.argv[2] || '/tmp/nb-boxaudit'; fs.mkdirSync(OUT, { recursive: true });
const SZ = [[390, 844], [375, 667], [430, 932], [1440, 900]].filter(([w]) => !process.env.BA_W || process.env.BA_W.split(',').includes(String(w)));
const day = (d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date());
const GAP = 6;

function audit(GAP) {
  const ovs = ['#clearOv', '#pauseOv', '#mw', '#rulesWrap', '.ssk-ov', '[data-hmodal]'].map(q => document.querySelector(q)).filter(e => e && !e.hidden && e.getClientRects().length);
  const scope = ovs.length ? ovs[ovs.length - 1] : document.body;
  const PIC = 'canvas.lvcv, .stt canvas, .dcard canvas, canvas.cscene, .hero canvas, .hcard canvas';
  const hard = s => { if (!s || s === 'none') return false; const sides = new Set(); let ring = false;   /* a ring: a hard shadow spread all round, or hard offsets on three sides or more (one offset alone is a rule under a bar, not a frame) */
    s.split(/,(?![^(]*\))/).forEach(x => { const n = (x.replace(/rgba?\([^)]*\)|#[0-9a-f]+|[a-z-]+\([^)]*\)/gi, '').match(/-?[\d.]+px/g) || []).map(parseFloat); const a = (x.match(/rgba\([^)]*,\s*([\d.]+)\)/) || [0, 1])[1]; if (+a <= .2 || (n[2] || 0) >= 1) return;
      if ((n[3] || 0) >= 1) ring = true; if ((n[0] || 0) >= 1) sides.add('r'); if ((n[0] || 0) <= -1) sides.add('l'); if ((n[1] || 0) >= 1) sides.add('b'); if ((n[1] || 0) <= -1) sides.add('t'); });
    return ring || sides.size >= 3; };
  const vis = e => { const r = e.getBoundingClientRect(); if (r.width < 6 || r.height < 6 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return null; for (let p = e; p && p !== document.documentElement; p = p.parentElement) { const s = getComputedStyle(p); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < .3) return null; } return r; };
  const top = (e, r) => { const pts = [[.5, .5], [.15, .15], [.85, .85], [.15, .85], [.85, .15]]; return pts.some(([fx, fy]) => { const x = Math.min(innerWidth - 1, Math.max(0, r.left + r.width * fx)), y = Math.min(innerHeight - 1, Math.max(0, r.top + r.height * fy)); const h = document.elementFromPoint(x, y); return h && (e === h || e.contains(h) || h.contains(e) || (h.closest && h.closest('[aria-hidden="true"]') && e.contains(h.closest('[aria-hidden="true"]')))); }); };
  const frames = [];
  for (const e of scope.querySelectorAll('*')) {
    if (e.closest('svg') && e.tagName.toLowerCase() !== 'svg') continue;
    const s = getComputedStyle(e); let kind = null;
    if (s.borderImageSource && s.borderImageSource !== 'none') kind = 'pixel box';
    else if (['Top', 'Right', 'Bottom', 'Left'].every(k => parseFloat(s['border' + k + 'Width']) >= 1 && s['border' + k + 'Style'] !== 'none' && !/rgba\([^)]*,\s*0(\.0*)?\)|transparent/.test(s['border' + k + 'Color']))) kind = 'border';
    else if (hard(s.boxShadow)) kind = 'ring';
    else if (e.matches(PIC)) kind = 'picture';
    if (!kind) continue;
    const r = vis(e); if (!r || r.width < 14 || r.height < 14 || !top(e, r)) continue;   /* (a dot or a tiny badge is not a frame) */
    let fx = false; for (let p = e; p && p !== document.body; p = p.parentElement) { const ps = getComputedStyle(p).position; if (ps === 'fixed' || ps === 'sticky') { fx = true; break; } }
    frames.push({ e, r, kind, fx, name: (e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '')) + (e.textContent.trim() ? `「${e.textContent.trim().replace(/\s+/g, ' ').slice(0, 10)}」` : '') });
  }
  const out = [];
  for (let i = 0; i < frames.length; i++) for (let j = 0; j < frames.length; j++) {
    if (i === j) continue; const A = frames[i], B = frames[j], a = A.r, b = B.r;
    if (Math.abs(a.left - b.left) < 1.5 && Math.abs(a.right - b.right) < 1.5 && Math.abs(a.top - b.top) < 1.5 && Math.abs(a.bottom - b.bottom) < 1.5) continue;   /* (one box drawn by two elements: one frame) */
    if (A.e.contains(B.e) || (b.left >= a.left - .5 && b.right <= a.right + .5 && b.top >= a.top - .5 && b.bottom <= a.bottom + .5)) {   // B inside A
      if (!(b.left >= a.left - .5 && b.right <= a.right + .5 && b.top >= a.top - .5 && b.bottom <= a.bottom + .5)) continue;
      const m = Math.min(b.left - a.left, a.right - b.right, b.top - a.top, a.bottom - b.bottom);
      if (m < GAP) out.push(`nested ${m.toFixed(1)}px: ${B.name} (${B.kind}) in ${A.name} (${A.kind})`);
    } else if (i < j && !B.e.contains(A.e) && !(a.left >= b.left - .5 && a.right <= b.right + .5 && a.top >= b.top - .5 && a.bottom <= b.bottom + .5)) {
      const gx = Math.max(b.left - a.right, a.left - b.right), gy = Math.max(b.top - a.bottom, a.top - b.bottom);
      const g = gx < 0 && gy < 0 ? Math.max(gx, gy) : (gx < 0 ? gy : gy < 0 ? gx : 99);
      if (g < 0 && A.fx !== B.fx) continue;   /* (the page scrolling under a fixed bar) */
      if (g < GAP) out.push(`touching ${g.toFixed(1)}px: ${A.name} (${A.kind}) · ${B.name} (${B.kind})`);
    }
  }
  return { n: frames.length, out };
}

(async () => {
  const b = await W.browser(); const all = []; let screens = 0;
  try {
    for (const [w, h] of SZ) for (const tn of (process.env.BA_T || 'day,night').split(',')) {
      const pc = w > 999; const ctx = await W.context(b, pc ? { viewport: { width: w, height: h } } : Object.assign({}, W.devices['iPhone 13'], { viewport: { width: w, height: h } }));
      const pg = await ctx.newPage(); pg.on('pageerror', e => all.push(`${w}x${h} ${tn} JS ${e.message}`));
      await pg.addInitScript(([t, d]) => { localStorage.setItem('aicoding-lang', 'ja'); localStorage.setItem('aicoding-nobiru-aq', t); localStorage.setItem('aicoding-nobiru', JSON.stringify({ name: 'テスト', gift: 1, migSeen: 1, auto: 0, sg: 'x', seenRule: { w: 1, o: 1, s: 1, z: 1, f: 1 }, login: { last: d, n: 1 }, st: Object.fromEntries(Array.from({ length: 76 }, (_, i) => [((i / 30 | 0) + 1) + '-' + (i % 30 + 1), { s: 3, t: 9000 }])) })); }, [tn, day]);
      const open = async q => { await pg.goto(W.BASE + 'nobiru/?mock=1' + (q || ''), { timeout: 180000 }); await pg.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 180000 }); await pg.waitForTimeout(1200);
        for (let k = 0; k < 4; k++) { if (await pg.evaluate(() => document.getElementById('mw').hidden)) break; await pg.evaluate(() => { const c = document.querySelector('#mw .mact .btn, #mw .mclose'); c && c.click(); }); await pg.waitForTimeout(500); }
        await pg.evaluate(() => { const x = document.getElementById('lvx'); if (x && !x.hidden && x.onpointerdown) { x.onpointerdown(); x.onpointerdown(); } }); await pg.waitForTimeout(500); };
      const take = async scr => { await pg.waitForTimeout(600); const r = await pg.evaluate(audit, GAP); screens++; await pg.screenshot({ path: `${OUT}/${w}x${h}-${tn}-${scr}.png` }); r.out.forEach(x => all.push(`${w}x${h} ${tn} ${scr}: ${x}`)); };
      const tab = async t => { const ok = await pg.evaluate(t => { const b = document.querySelector(`#tabs button[data-t="${t}"]`); if (!b || !b.getClientRects().length) return false; b.click(); return true; }, t); if (ok) await pg.waitForTimeout(700); return ok; };
      const dlg = async (id, scr) => { if (!(await pg.evaluate(id => { const b = document.getElementById(id); if (!b || !b.getClientRects().length) return false; b.click(); return true; }, id))) return; await pg.waitForTimeout(900); await take(scr); await pg.keyboard.press('Escape'); await pg.waitForTimeout(500); await pg.evaluate(() => { for (const q of ['#mw .mclose', '#rulesWrap .mclose', '#rulesWrap .hfr-x', '#rulesWrap [data-close]']) { const c = document.querySelector(q); if (c && c.getClientRects().length) c.click(); } }); await pg.waitForTimeout(400); };
      await open(); await take('home');
      for (const t of ['stages', 'rec', 'me']) if (await tab(t)) await take(t);
      await tab('daily'); await dlg('btnSet', 'settings'); await open(); await dlg('btnHelp', 'rules'); await open(); await dlg('btnAch', 'achievements');
      await open(); await tab('stages'); await pg.evaluate(() => { const c = document.querySelector('#lvGrid .lv[data-l="1"]'); c && c.click(); }); await pg.waitForTimeout(900); await take('level');
      await open('&stage=3-17'); await take('play');
      await pg.evaluate(() => document.getElementById('pPause').click()); await take('pause');
      await pg.evaluate(() => { const g = document.getElementById('pauseGo'); g && g.click(); });
      await pg.evaluate(() => { const B = NobiApp.board, P = B.puzzle, E = NobiApp.E; for (let i = 1; i < P.sol.length; i++) { if (B.state.path.length > i) continue; B.go(E.dirOf(P, B.state.path[B.state.path.length - 1], P.sol[i])); } });
      await pg.waitForFunction(() => !document.getElementById('clearOv').hidden, null, { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(2200); await take('clear');
      await ctx.close();
    }
  } finally { await b.close(); }
  all.forEach(x => console.log('FIND', x));
  console.log(`boxaudit: ${screens} screens, ${all.length} findings`);
  process.exit(all.length ? 1 : 0);
})();
