/* nobiru — do the level names fit? (2026-12-06 review「ステージの文字がはみ出る」)
   For each of the 14 languages and phone 390×844 / 375×667 / 430×932 and PC 1440×900: every level card's name on the stage list
   (at most 2 lines, nothing cut by the line clamp, nothing past its card), the level screen's title (inside the bar), every LEVEL card on one
   grid (same height, each part at the same place, the rule marks on one row), the pause word whole, the clear's buttons on one row uncut.
   node nobiru/tools/namefit.js   → prints the misses; exit code 1 when there is any */
const W = require('./pw.js');
const LANGS = (process.env.NF_L || 'ja,en,zh,zh-TW,ko,es,fr,pt,de,ru,tr,id,hi,ar').split(',');
const SIZES = [[390, 844, 1], [375, 667, 1], [430, 932, 1], [1440, 900, 0]];
(async () => {
  const b = await W.browser(); const bad = []; let n = 0;
  try {
    for (const [w, h, ph] of SIZES) {
      const ctx = await W.context(b, ph ? Object.assign({}, W.devices['iPhone 13'], { viewport: { width: w, height: h } }) : { viewport: { width: w, height: h } });
      for (const lang of LANGS) {
        const pg = await ctx.newPage(); pg.on('pageerror', e => bad.push(`${w}x${h} ${lang} JS ${e.message}`));
        await pg.addInitScript(l => { localStorage.setItem('aicoding-lang', l); const d = (x => x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'))(new Date()); localStorage.setItem('aicoding-nobiru', JSON.stringify({ name: 'T', gift: 1, migSeen: 1, sg: 'x', login: { last: d, n: 1 }, st: Object.fromEntries(Array.from({ length: 12 * 40 }, (_, i) => [((i / 40 | 0) + 1) + '-' + (i % 40 + 1), { s: 3, t: 9000 }])) })); }, lang);
        await pg.goto(W.BASE + 'nobiru/?mock=1', { timeout: 180000 }); await pg.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 180000 }); await pg.waitForTimeout(1200); await pg.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 180000 });   /* (a first visit can reload once) */
        await pg.evaluate(() => { const m = document.getElementById('mw'); if (m && !m.hidden) { const c = m.querySelector('.mact .btn, .mclose'); c && c.click(); } document.querySelector('#tabs button[data-t="stages"]').click(); });
        await pg.waitForTimeout(700);
        const L = await pg.evaluate(() => document.querySelectorAll('#lvGrid .lv').length);
        const r = await pg.evaluate(() => [...document.querySelectorAll('#lvGrid .lv')].map((card, i) => { const e = card.querySelector('.lvnm'), q = e.getBoundingClientRect(), c = card.getBoundingClientRect(), lh = parseFloat(getComputedStyle(e).lineHeight) || q.height;
          const lines = Math.round(e.scrollHeight / lh), cut = e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1, out = q.right > c.right + .5 || q.left < c.left - .5;
          return (cut || out || lines > 2) ? `LEVEL ${i + 1}「${e.textContent}」 lines ${lines}${cut ? ' cut' : ''}${out ? ' out' : ''}` : null; }).filter(Boolean));
        r.forEach(x => bad.push(`${w}x${h} ${lang} list ${x}`)); n += L;
        /* (2026-12-06 ユーザー「中身次第でボックス内のレイアウトが変わりすぎ」) every card on one grid: the same height, and the room, LEVEL n, the name,
           the rule row and the progress bar each start at the same place in every card; the rule row stays one row */
        await pg.evaluate(() => { document.querySelectorAll('#lvGrid .sgoff').forEach(e => e.classList.remove('sgoff')); dispatchEvent(new Event('resize')); }); await pg.waitForTimeout(400);
        const gq = await pg.evaluate(() => { const parts = ['.lvart', '.lvno', '.lvnm', '.lvr', '.lvpg'], rows = [...document.querySelectorAll('#lvGrid .lv')].filter(c => c.getClientRects().length).map(c => { const q = c.getBoundingClientRect(); return { h: Math.round(q.height), t: parts.map(p => c.querySelector(p).getBoundingClientRect().top - q.top), one: (r => r.scrollWidth <= r.clientWidth + 1 && r.getBoundingClientRect().height <= 24)(c.querySelector('.lvr')) }; });
          const odd = []; const f = rows[0]; rows.forEach((r, i) => { if (r.h !== f.h) odd.push(`LEVEL card ${i + 1} height ${r.h}≠${f.h}`); r.t.forEach((v, j) => { if (Math.abs(v - f.t[j]) > .5) odd.push(`LEVEL card ${i + 1} ${parts[j]} top ${v.toFixed(1)}≠${f.t[j].toFixed(1)}`); });   /* (half a pixel: the cards' own fractional places) */ if (!r.one) odd.push(`LEVEL card ${i + 1} rule row not one row`); });
          return { odd, h: f && f.h, t: f && f.t }; });
        gq.odd.forEach(x => bad.push(`${w}x${h} ${lang} grid ${x}`)); if (lang === 'ja') console.log(`${w}x${h} card height ${gq.h}px, tops ${gq.t.map(v => Math.round(v)).join('/')}`);
        await pg.evaluate(() => document.querySelectorAll('#lvGrid .lv')[0].click()); await pg.waitForTimeout(500);
        /* the level screen's title: one level opened, each level's name put in its place in turn (no page moves) */
        const tt = await pg.evaluate(L => { const e = document.querySelector('#lvTitle b'); if (!e || !e.getClientRects().length) return ['no level screen']; const out = [];
          for (let l = 0; l < L; l++) { e.textContent = NobiApp.t('lv.' + (l + 1)); const q = e.getBoundingClientRect(), c = e.closest('.screen').getBoundingClientRect();
            if (e.scrollWidth > e.clientWidth + 1 || q.right > Math.min(innerWidth, c.right) + .5 || q.left < -.5) out.push(`level ${l + 1} title「${e.textContent}」 ${Math.round(e.scrollWidth)}>${Math.round(e.clientWidth)}`); }
          return out; }, L);
        tt.forEach(x => bad.push(`${w}x${h} ${lang} ${x}`)); n += L;
        /* (2026-12-06) the clear's buttons on one row, none cut; the pause's word whole */
        await pg.goto(W.BASE + 'nobiru/?mock=1&stage=2-1', { timeout: 180000 }); await pg.waitForFunction(() => document.body.classList.contains('ready') && window.NobiApp && NobiApp.board && NobiApp.board.puzzle, null, { timeout: 180000 }); await pg.waitForTimeout(900);
        await pg.evaluate(() => { const m = document.getElementById('mw'); if (m && !m.hidden) { const c = m.querySelector('.mact .btn, .mclose'); c && c.click(); } const x = document.getElementById('lvx'); if (x && !x.hidden && x.onpointerdown) { x.onpointerdown(); x.onpointerdown(); } });
        await pg.waitForTimeout(700);
        await pg.evaluate(() => { const pb = document.querySelector('#pPause, .pb.pause, [data-act=pause]'); if (pb) pb.click(); });
        await pg.waitForTimeout(300);
        const pz = await pg.evaluate(() => { const e = document.getElementById('pauseT'); if (!e || !e.getClientRects().length) return null; const q = e.getBoundingClientRect(); return (e.scrollWidth > e.clientWidth + 1 || q.left < 0 || q.right > innerWidth) ? `pause「${e.textContent}」 cut` : 'ok'; });
        if (pz && pz !== 'ok') bad.push(`${w}x${h} ${lang} ${pz}`);
        await pg.evaluate(() => { const g = document.getElementById('pauseGo'); if (g && g.getClientRects().length) g.click(); });
        await pg.evaluate(() => { const B = NobiApp.board, P = B.puzzle, E = NobiApp.E; for (let i = 1; i < P.sol.length; i++) { if (B.state.path.length > i) continue; B.go(E.dirOf(P, B.state.path[B.state.path.length - 1], P.sol[i])); } });
        await pg.waitForFunction(() => !document.getElementById('clearOv').hidden, null, { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(1500);
        const cb = await pg.evaluate(() => { const bs = [...document.querySelectorAll('#clearOv .cact .btn')]; if (!bs.length) return ['no clear card']; const t0 = Math.round(bs[0].getBoundingClientRect().top), out = [];
          bs.forEach(b => { const q = b.getBoundingClientRect(); if (Math.round(q.top) !== t0) out.push(`clear button「${b.textContent.trim()}」 not on the row`); const sp = b.querySelector('span') || b; if (b.scrollWidth > b.clientWidth + 1 || sp.scrollWidth > sp.clientWidth + 1) out.push(`clear button「${b.textContent.trim()}」 cut`); });
          const lg = document.querySelector('#clearOv .ctitle canvas.pxlogo'); if (!lg) out.push('clear logo missing'); else { const q = lg.getBoundingClientRect(), c = document.querySelector('#clearOv .cbox').getBoundingClientRect(); if (q.left < c.left || q.right > c.right) out.push('clear logo past its card'); if (Math.abs(lg.offsetWidth / (lg.width / Math.min(devicePixelRatio || 1, 3)) - 1) > .01) out.push('clear logo not at whole dots'); }
          return out; });
        cb.forEach(x => bad.push(`${w}x${h} ${lang} ${x}`));
        await pg.close();
      }
      await ctx.close();
    }
  } finally { await b.close(); }
  bad.forEach(x => console.log('MISS', x));
  console.log(`namefit: ${n} names checked, ${bad.length} miss`);
  process.exit(bad.length ? 1 : 0);
})();
