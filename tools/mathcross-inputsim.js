/* さんすうクロス — compare ways of entering numbers (v7 2026-12-01).
   The game's own screen (390×844 phone, real DOM), real daily puzzles, solved in the order a player meets them (the hint chain).
   For every cell we count taps and estimate mistaps and time with a touch model:
     · taps: what the player has to press (select the cell when the cursor is not already there, the digits, any confirm key)
     · mistaps: each tap point is drawn around the target centre with σ = 9 css px (≈1.5 mm, published touch-offset spread);
       a mistap is a point that lands on another control (elementFromPoint), 600 draws per target
     · time: Fitts (0.15 s + 0.12 s·log2(D/W+1)) for each tap + choosing what to press (Hick–Hyman: 0.05 s·log2(n+1) on a fixed
       0–9 pad that is learnt, 0.20 s·log2(n+1) on a tile list whose values and places change every puzzle)
   Methods: A typed digits with the digit guide (the cell shows its number of digits; the last digit commits and moves on) ·
            B typed digits without the guide (→ / tapping the next cell commits) · C number tiles · D flick on the cell
            (まいにち数独's 3×3 flick plus 0 below; one gesture a digit; direction error σ 15° on 45° sectors — modelled, not on the DOM)
   node tools/mathcross-inputsim.js [days=4] */
const fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const ROOT = path.join(__dirname, '..'), HOST = 'http://local.test';
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png' };
const DAYS = +process.argv[2] || 4;
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await ctx.route('**/*', route => { const u = new URL(route.request().url()); if (u.host !== 'local.test') return route.abort(); let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: '' }); route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' } }); });
  await ctx.addInitScript(() => { localStorage.setItem('aicoding-mathcross', JSON.stringify({ set: { skin: 'paper' }, login: { last: new Date().toLocaleDateString('sv'), n: 1 } })); localStorage.setItem('aicoding-mathcross-rules-seen', '1'); });
  const page = await ctx.newPage(); await page.goto(HOST + '/puzzle/mathcross/?lang=ja'); await page.waitForTimeout(800);
  const res = {};
  for (let k = 0; k < DAYS; k++) for (const lv of ['e', 'm', 'h']) {
    const ds = new Date(Date.UTC(2026, 11, 2 + k)).toISOString().slice(0, 10);
    for (const M of ['A', 'B', 'C']) {
      const r = await page.evaluate(async ({ ds, lv, M }) => {
        const S = MathCross.S; S.set.input = M === 'C' ? 'tile' : 'key'; S.set.slots = M === 'A';
        delete S.cur['d:' + ds + ':' + lv]; document.querySelector('#ov').hidden = true; await MathCross.startDaily(ds, lv); await new Promise(z => setTimeout(z, 250));
        document.querySelectorAll('.toasts > *, .flycoin, .confetti').forEach(e => e.remove()); document.querySelector('#ov').hidden = true;
        const G = MathCross.G, E = MathCrossEngine, d = () => G.debug();
        const rect = e => e.getBoundingClientRect(), C = e => { const q = rect(e); return [q.left + q.width / 2, q.top + q.height / 2, Math.min(q.width, q.height)]; };
        let gx = 0, gy = 0; const SIG = 9;
        const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
        const missP = el => { document.querySelectorAll('.toasts > *, .flycoin').forEach(e => e.remove()); const [x, y] = C(el); let bad = 0; const N = 600; for (let i = 0; i < N; i++) { const px = x + gauss() * SIG, py = y + gauss() * SIG; const h = document.elementFromPoint(px, py); const hit = h && (h === el || el.contains(h) || h.contains(el) && h.closest('.c,.tile') === el); if (!hit) bad++; } return bad / N; };
        let last = null, taps = 0, miss = 0, time = 0;
        const tap = (el, nChoice, learnt) => { const [x, y, w] = C(el); const D = last ? Math.hypot(x - last[0], y - last[1]) : 200; time += .15 + .12 * Math.log2(D / w + 1) + (nChoice ? (learnt ? .05 : .2) * Math.log2(nChoice + 1) : 0); miss += missP(el); taps++; last = [x, y]; el.click(); };
        const cells = [];
        for (let guard = 0; guard < 200; guard++) {
          const st = d(); if (st.done) break;
          const h = E.hint(st.P, st.cur.map((x, v) => st.P.given[v] == null ? x : null)); if (!h || h.wrong != null) break;
          const v = h.v, x = st.P.ans[v], t0 = taps, m0 = miss, s0 = time;
          if (d().sel !== v) tap(document.querySelector(`.c.num[data-v="${v}"]`), 0);
          if (M === 'C') { const tiles = [...document.querySelectorAll('#pad .tile')], tl = tiles.find(b => +b.dataset.x === x && !b.classList.contains('used')) || tiles.find(b => +b.dataset.x === x); tap(tl, new Set(tiles.map(b => b.dataset.x)).size, false); }
          else { for (const ch of String(x)) tap(document.querySelector(`#pad .tile[data-k="${ch}"]`), 10, true); if (M === 'B' && d().cur[v] !== x) break; }
          if (d().cur[v] !== x) break;
          cells.push({ v, digits: String(x).length, taps: taps - t0, miss: miss - m0, time: time - s0 });
        }
        return { blanks: d().blanks.length, cells };
      }, { ds, lv, M });
      (res[M] = res[M] || []).push(...r.cells.map(c => Object.assign(c, { lv })));
    }
  }
  // D: flick, on the same cells as A: one gesture per digit starting on the cell (selecting it), no pad
  const dir = (sig, half) => { let bad = 0; for (let i = 0; i < 20000; i++) { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); const a = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) * sig; if (Math.abs(a) > half) bad++; } return bad / 20000; };
  const pDir = dir(15, 22.5);
  res.D = res.A.map(c => ({ lv: c.lv, digits: c.digits, taps: c.digits, miss: c.digits * pDir + .02 /* the 5 (long press) and 0 (down-long) timing slips */, time: c.digits * (.45 + .05 * Math.log2(11)) }));
  const sum = L => { const n = L.length, s = k => L.reduce((a, c) => a + c[k], 0); return { cells: n, tapsPerCell: +(s('taps') / n).toFixed(2), digitsPerCell: +(s('digits') / n).toFixed(2), mistapPct: +(s('miss') / s('taps') * 100).toFixed(2), mistapsPerCell: +(s('miss') / n).toFixed(3), secPerCell: +(s('time') / n).toFixed(2) }; };
  const out = {}; for (const M of ['A', 'B', 'C', 'D']) { out[M] = sum(res[M]); for (const lv of ['e', 'm', 'h']) out[M][lv] = sum(res[M].filter(c => c.lv === lv)).tapsPerCell; }
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})();
