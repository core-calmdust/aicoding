#!/usr/bin/env node
/* Tab rows fill their card (2026-12-07 ユーザー「ランキングのかんたん〜などのタブを左右いっぱいに。直近作った同じレイアウトのパズルゲームすべて」).
   node tools/tab-rows.js [baseURL] [--only g1,g2] [--shots dir] [--langs]
   すうじループ・ひとふでライン・橋をかけろ・はちみつスイーパー・にょろろんアナゴン・さんすうクロス, PC 1440×900 and iPhone 390×844: every screen
   (each home tab, the ranking dialog) — every segmented tab row (.segs, .seg, .rtabs, [role=tablist] but the bottom tabs) that is shown:
   its left and right edges against the inner edges of the card it sits in (±2 px), its buttons the same width (±2 px), and with
   --langs: in all 14 languages no label cut off (scrollWidth ≤ clientWidth) and none wrapped to a second line (also at 360 px). */
const path = require('path'), fs = require('fs');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const args = process.argv.slice(2), base = (args.find(a => /^https?:/.test(a)) || 'http://127.0.0.1:8814/').replace(/\/?$/, '/');
const shots = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null; if (shots) fs.mkdirSync(shots, { recursive: true });
const only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null, LANGS = args.includes('--langs') ? ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'] : ['ja', 'en'];
const today = (d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date());
const tabG = seed => ({ seed: k => ({ [k]: Object.assign({ gift: 1, migSeen: 1, login: { last: today, n: 1 }, auto: false, name: 't' }, seed) }), tabs: ['home', 'stages', 'var', 'rec', 'me', 'daily', 'ta', 'les'], rank: '#pRk, #meP [data-me="rk"]' });
const GAMES = {
  slither: tabG({ seenRule: { c: 1, t: 1 } }), hitofude: tabG({ seenRule: { o: 1, d: 1, c: 1 } }), hashi: tabG({ seenRule: { f: 1, l: 1, i: 1, c: 1, t: 1 } }),
  mines: tabG({ st: {}, seenTech: { 2: 1, 3: 1, 4: 1 } }), nobiru: tabG({ seenRule: { w: 1, o: 1, s: 1, z: 1, f: 1 } }),
  mathcross: { seed: () => ({ 'aicoding-mathcross': { set: { skin: 'paper' }, login: { last: today, n: 1 }, gift: 1, name: 't' }, 'aicoding-mathcross-rules-seen': '1' }), url: 'puzzle/mathcross/', tabs: ['daily', 'book', 'var', 'rec', 'me', 'free'], rank: '#dmRank' },
};
const SEL = '.segs, .seg, .rtabs, [role=tablist]';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };
(async () => {
  const b = await chromium.launch(); const rows = [];
  for (const [g, G] of Object.entries(GAMES)) {
    if (only && !only.includes(g)) continue;
    for (const [sz, w, h, phone] of [['PC', 1440, 900, false], ['iPhone', 390, 844, true], ['phone360', 360, 740, true]]) for (const lang of LANGS) {
      const ctx = await b.newContext(phone ? { viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: w, height: h } });
      const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
      await p.addInitScript(([seed, lang]) => { if (sessionStorage.getItem('i')) return; sessionStorage.setItem('i', 1); localStorage.setItem('aicoding-lang', lang); for (const k in seed) localStorage.setItem(k, typeof seed[k] === 'string' ? seed[k] : JSON.stringify(seed[k])); }, [G.seed('aicoding-' + g), lang]);
      await p.goto(base + (G.url || g + '/?nofreeze&mock=1') + (G.url ? '?lang=' + lang : '&lang=' + lang), { waitUntil: 'networkidle' }); await p.waitForTimeout(900);
      const seen = new Set();
      const measure = async where => {
        const r = await p.evaluate(([SEL]) => { const out = []; document.querySelectorAll(SEL).forEach((e, i) => { if (e.closest('#tabs, nav.tabs, .tabs:not(.segs)') && !e.matches('.segs, .seg, .rtabs')) return; const q = e.getBoundingClientRect(); if (!q.width || !q.height || !e.offsetParent) return;
            if (/^(fDiff|fSize|stPg|vPg)$/.test(e.id)) return;   /* (pickers of a setting or a page, not tabs) */
            const bs = [...e.children].filter(c => c.tagName === 'BUTTON' && c.offsetParent); if (bs.length < 2) return;
            // the card: the nearest ancestor with its own background or border (a card, a dialog), its inner box
            let c = e.parentElement; while (c && c !== document.body) { const cs = getComputedStyle(c); if ((cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') || cs.backgroundImage !== 'none' || parseFloat(cs.borderLeftWidth) > 0 || /(^| )(card|modal|dlg|sheet|panel|dsec|dmrk)( |$)/.test(c.className)) break; c = c.parentElement; }
            const cr = c.getBoundingClientRect(), cs = getComputedStyle(c), L = cr.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft), R = cr.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight);
            const ws = bs.map(x => Math.round(x.getBoundingClientRect().width)), cut = bs.filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent.trim())
              .concat(bs.filter(x => { const rg = document.createRange(); rg.selectNodeContents(x); const tops = new Set([...rg.getClientRects()].filter(q => q.width > 0.5).map(q => Math.round(q.top / 4))); return tops.size > 1; }).map(x => 'wrapped:' + x.textContent.trim()));   // (2026-12-08 ユーザー「むずかしい→折り返さないように」) a label never wraps either
            out.push({ id: e.id || e.className, card: (c.id || c.className).slice(0, 30), dl: Math.round(q.left - L), dr: Math.round(R - q.right), ws, cut, n: bs.length }); }); return out; }, [SEL]);
        for (const x of r) { const key = x.id + '|' + x.card; if (seen.has(key)) continue; seen.add(key);
          const full = Math.abs(x.dl) <= 2 && Math.abs(x.dr) <= 2, eq = Math.max(...x.ws) - Math.min(...x.ws) <= 2;
          rows.push([g, sz, lang, where, x.id, x.card, x.dl, x.dr, x.ws.join('/'), x.cut.join('|') || '—', full && eq && !x.cut.length ? 'OK' : 'NG']);
          ok(full && eq && !x.cut.length, `${g} ${sz} ${lang} ${where} ${x.id} in ${x.card}: edges ${x.dl}/${x.dr}, widths ${x.ws}, cut ${x.cut}`); }
      };
            if (phone) { await p.evaluate(() => { const m = document.querySelector('#tabs button[data-t="me"]'); if (m && m.offsetParent) m.click(); }); await p.waitForTimeout(700); }
      const rk = await p.locator(G.rank).filter({ visible: true }).first().click({ timeout: 3000 }).then(() => true).catch(() => false);   // (a real click)
      if (!rk) console.log("    (no ranking dialog: " + g + " " + sz + ")");
      if (rk) { await p.waitForTimeout(2200); await measure('ranking'); if (shots && lang === 'ja') await p.screenshot({ path: path.join(shots, `${g}-${sz}-ranking.png`) }); }
      await p.evaluate(() => { const x = document.querySelector('#mX, #ov:not([hidden]) .dx'); if (x && x.offsetParent) x.click(); }); await p.waitForTimeout(400);
      for (const tb of G.tabs) {
        const has = await p.evaluate(tb => { const e = document.querySelector(`#tabs button[data-t="${tb}"], .tabs button[data-t="${tb}"], [data-tab="${tb}"], .htabs button[data-v="${tb}"], button[data-p="${tb}"]`); if (!e || !e.offsetParent) return false; e.click(); return true; }, tb);
        if (!has) continue; await p.waitForTimeout(700); await measure(tb);
        if (shots && lang === 'ja') await p.screenshot({ path: path.join(shots, `${g}-${sz}-${tb}.png`), fullPage: true });
      }
      await ctx.close();
    }
  }
  await b.close();
  rows.filter(r => r[2] === 'ja').forEach(r => console.log(r.join('\t')));
  console.log(`tab-rows: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
