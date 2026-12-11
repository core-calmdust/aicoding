/* The shared gacha economy — behaviour + layout test (2026-12-01, claude/gacha-econ-quality.md)
   node tools/gacha-econ-test.js [--shots DIR]
   Serves the repo from disk through Playwright request routing (no server). Checks:
     ledger : さんすうクロス's ledger (append-only entries; the old single key too) folded into まいにち数独's save — on load, across tabs (storage event), after reloads,
              with the new prices (spend 1,000 / 9,000, refunds); no double add, nothing lost; wallet = save + ledger
     sync   : two まいにち数独 tabs (sudoku + speed-sudoku) on one save don't overwrite each other's coins
     prices : buttons show 1,000 / 9,000 in both games; the free first ten-pull costs nothing, is used once, shows a red dot
     stamp  : the stamp card appears once a day, pays STAMP[k], never twice
     claim  : achievements reached before the change are claimable once (coins = GE table), never twice; tab dots
     streak : today's daily coins × (1 + bonus) in まいにち数独
     save   : the shared-collection save (ch, mig2) is kept through ledger folds, claims, reloads
     layout : home / gacha / achievements / stamp card in まいにち数独・すぴーど数独・さんすうクロス on 4 screens
              (1920×1080, 1366×768, 390×844, 360×740) × (ja, de, ar) + night: no sideways scroll, nothing outside the sheet,
              no clipped one-line labels
   Exit 1 if anything fails. */
const fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const ROOT = path.resolve(__dirname, '..'), HOST = 'http://local.test';
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/json' };
const SHOTS = (() => { const i = process.argv.indexOf('--shots'); return i > 0 ? process.argv[i + 1] : null; })();
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const fails = [], oks = []; const VERBOSE = process.env.V;
const check = (cond, what) => { (cond ? oks : fails).push(what); if (VERBOSE && cond) console.log("  ok " + what); if (!cond) console.log('  FAIL ' + what); };
const today = () => new Date().toLocaleDateString('sv');
const yday = () => new Date(Date.now() - 864e5).toLocaleDateString('sv');
async function newCtx(browser, w = 1366, h = 768, mob = false) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: mob, hasTouch: mob, serviceWorkers: 'block' });
  await ctx.route('**/*', route => { const u = new URL(route.request().url()); if (u.host !== 'local.test') return route.abort(); let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: '' }); route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' } }); });
  return ctx;
}
const seed = (ctx, kv) => ctx.addInitScript(kv => { if (localStorage.getItem('__seeded')) return; localStorage.setItem('__seeded', '1'); for (const k in kv) { if (kv[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(kv[k])); } localStorage.setItem('atlas-profile-asked', '1'); }, kv);
const SUD = 'mainichi-sudoku-v1', LED = 'atlas-sudoku-ledger', MX = 'aicoding-mathcross';
// a returning player: name, a few dailies (some achievements reached), today's stamp not taken yet
function player(o = {}) {
  const daily = {}; for (let k = 1; k <= 4; k++) { const d = new Date(Date.now() - k * 864e5).toLocaleDateString('sv'); daily[d] = { e: { t: 200000, m: 0, h: 0, lv: 1, at: 1, hr: 10, sc: 150 }, m: { t: 400000, m: 1, h: 0, lv: 2, at: 1, hr: 10, sc: 300 }, h: { t: 900000, m: 0, h: 0, lv: 3, at: 1, hr: 10, sc: 480 } }; }
  return Object.assign({ prof: { name: 'Tester', icon: -1, ch: 3 }, pts: 5000, ptsAll: 9000, icons: {}, ch: { 3: 1 }, mig2: { at: 1, coins: 0, n: 0, rows: [], gift: -1, seen: 1 }, daily, seenTut: 1, seenHelp: 1, gm: 'su', homeTab: 'daily', mt: 1, spd: undefined }, o);
}
// the save, and the pending ledger (old single key + the append-only entries 'atlas-sudoku-ledger:…'; null if none)
const state = page => page.evaluate(k => { const ks = []; for (let i = 0; i < localStorage.length; i++) { const x = localStorage.key(i); if (x === k[1] || x.startsWith(k[1] + ':')) ks.push(x); } return { s: JSON.parse(localStorage.getItem(k[0]) || 'null'), l: ks.length ? ks.map(x => JSON.parse(localStorage.getItem(x))) : null }; }, [SUD, LED]);

(async () => {
  const browser = await chromium.launch();
  /* ---------- 1. ledger: load, reload ---------- */
  {
    console.log('ledger');
    const ctx = await newCtx(browser); await seed(ctx, { [SUD]: player({ login: { last: today(), n: 3 } }), [LED]: { earn: 1000, refund: 80, spend: 0 } });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(HOST + '/puzzle/sudoku/'); await p.waitForTimeout(1200);
    let st = await state(p);
    check(st.s.pts === 6080 && !st.l, `ledger folded on load (pts ${st.s.pts}, ledger ${JSON.stringify(st.l)})`);
    await p.reload(); await p.waitForTimeout(900); st = await state(p);
    check(st.s.pts === 6080, `no double add after reload (${st.s.pts})`);
    /* ---------- 2. across tabs, with the new prices (さんすうクロス pulls) ---------- */
    console.log('cross-tab');
    const m = await ctx.newPage(); m.on('pageerror', e => errs.push('mx: ' + e.message));
    await m.addInitScript(() => { try { const S = JSON.parse(localStorage.getItem('aicoding-mathcross') || '{}'); S.login = { last: new Date().toLocaleDateString('sv'), n: 1 }; S.gift = 1; localStorage.setItem('aicoding-mathcross', JSON.stringify(S)); } catch (e) {} });
    await m.goto(HOST + '/puzzle/mathcross/'); await m.waitForTimeout(1200);
    const w0 = await m.evaluate(() => MathCross.M.wallet().pts);
    check(w0 === 6080, `さんすうクロス wallet = sudoku save + ledger (${w0})`);
    // earn 700 (as after a solve), then one paid pull and the free ten-pull
    await m.evaluate(() => { MathCross.M.earn(700); });
    await p.waitForTimeout(400); st = await state(p);
    check(st.s.pts === 6780 && !st.l, `storage event folds the ledger into the open sudoku tab (${st.s.pts})`);
    const sudShown = await p.evaluate(() => document.querySelector('#profCard .pts b').textContent.replace(/\D/g, ''));
    check(+sudShown === 6780, `sudoku purse shows the new total (${sudShown})`);
    await m.evaluate(() => MathCross.M.openGacha()); await m.waitForTimeout(300);
    const mxBtn = await m.evaluate(() => ({ one: document.querySelector('#ga1 small').textContent.replace(/\D/g, ''), free: document.querySelector('#ga10').classList.contains('free'), dot: !!document.querySelector('#pfGacha .gdot, [data-me=gacha] .gdot') }));
    check(mxBtn.one === '1000' && mxBtn.free, `さんすうクロス: 1 pull 1,000, free ten-pull offered (${JSON.stringify(mxBtn)})`);
    if (SHOTS) await m.screenshot({ path: path.join(SHOTS, 'mx-gacha-free.png') });
    const mxc0 = await m.evaluate(() => Object.values(MathCross.M.wallet().ch || {}).reduce((a, b) => a + b, 0));
    await m.evaluate(() => document.querySelector('#ga10').click()); await m.waitForTimeout(2300); await m.mouse.click(10, 10); await m.waitForTimeout(800);
    const after10 = await m.evaluate(() => ({ n: Object.values(MathCross.M.wallet().ch || {}).reduce((a, b) => a + b, 0), sk: document.querySelectorAll('#greveal .gcard.skin').length, cards: document.querySelectorAll('#greveal .gcard').length, f10: MathCross.S.f10, w: MathCross.M.wallet().pts }));   // (2026-12-02: one gacha — characters and skins)
    await m.evaluate(() => document.querySelector('#grOk') && document.querySelector('#grOk').click()); await m.waitForTimeout(300);
    st = await state(p);
    const refund10 = 0;
    void refund10;
    check(after10.cards === 10 && after10.n - mxc0 + after10.sk === 10 && after10.f10 && after10.w >= 6780 && (after10.w - 6780) % 20 === 0 && st.s.pts === after10.w, `free ten-pull: 10 prizes (characters + skins), no coins spent (only refunds +${after10.w - 6780}), recorded (${JSON.stringify(after10)}, save ${st.s.pts})`);
    const ten2 = await m.evaluate(() => { const b = document.querySelector('#ga10'); return b ? { free: b.classList.contains('free'), price: (b.querySelector('small') || {}).textContent } : null; });
    check(ten2 && !ten2.free && /9,000|9000/.test(ten2.price), `after it, the ten-pull costs 9,000 (${JSON.stringify(ten2)})`);
    const before1 = await m.evaluate(() => MathCross.M.wallet().pts);
    await m.click('#ga1'); await m.waitForTimeout(2300); await m.mouse.click(10, 10); await m.waitForTimeout(800);
    await m.evaluate(() => document.querySelector('#grOk') && document.querySelector('#grOk').click()); await m.waitForTimeout(400);
    const after1 = await m.evaluate(() => MathCross.M.wallet().pts);
    const dupR = [0, 80, 140, 280, 480, 1000];
    check(dupR.includes(after1 - (before1 - 1000)), `one pull costs 1,000 (refund ${after1 - (before1 - 1000)}) — ${before1} → ${after1}`);
    await p.waitForTimeout(400); st = await state(p);
    check(!st.l && st.s.pts === after1, `sudoku tab took the spend + refund at once (save ${st.s.pts}, wallet ${after1})`);
    // the stale ledger race: a sudoku tab reloads while mathcross writes — totals must match
    await m.evaluate(() => { MathCross.M.earn(123); }); await p.reload(); await p.waitForTimeout(900); st = await state(p);
    check(st.s.pts === after1 + 123 && !st.l, `reload after an earn: ${st.s.pts} = ${after1 + 123}`);
    /* ---------- 3. two まいにち数独 tabs on one save ---------- */
    console.log('two sudoku tabs');
    const sp = await ctx.newPage(); sp.on('pageerror', e => errs.push('spd: ' + e.message));
    await sp.goto(HOST + '/puzzle/speed-sudoku/'); await sp.waitForTimeout(1500);
    await p.evaluate(() => { const D = JSON.parse(localStorage.getItem('mainichi-sudoku-v1')); return D.pts; });
    // a claim in the sudoku tab, then the speed tab persists something: the coins must survive
    const pts0 = (await state(p)).s.pts;
    await p.evaluate(() => { document.querySelector('#pAch').click(); }); await p.waitForTimeout(500);
    const claimable = await p.evaluate(() => { const b = document.querySelector('#achAll'); return b ? +b.querySelector('small').textContent.replace(/\D/g, '') : 0; });
    check(claimable > 0, `achievements reached before the change are claimable (${claimable})`);
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'sud-ach-claim.png') });
    await p.evaluate(() => document.querySelector('#achAll').click()); await p.waitForTimeout(1600);
    let s2 = await state(p);
    check(s2.s.pts === pts0 + claimable, `claim all pays the shown amount (${pts0} + ${claimable} = ${s2.s.pts})`);
    const again = await p.evaluate(() => !!document.querySelector('#achAll'));
    check(!again, 'nothing left to claim after claiming all');
    await sp.evaluate(() => { location.hash = ''; }); await sp.waitForTimeout(300);
    await sp.evaluate(() => { const b = document.querySelector('#pEdit'); if (b) b; });
    // make the speed tab write its save (e.g. a setting) — it must carry the claimed coins
    await sp.evaluate(() => { dispatchEvent(new Event('pagehide')); }); await sp.waitForTimeout(400);
    s2 = await state(p);
    check(s2.s.pts === pts0 + claimable, `the other tab (すぴーど数独) did not overwrite the coins (${s2.s.pts})`);
    await p.reload(); await p.waitForTimeout(900); await p.evaluate(() => document.querySelector('#pAch').click()); await p.waitForTimeout(400);
    check(!(await p.evaluate(() => !!document.querySelector('#achAll'))), 'claims stay claimed after reload');
    check((await state(p)).s.ch[3] >= 1 && !!(await state(p)).s.mig2, 'the shared-collection save (ch, mig2) is kept');
    check(!errs.length, 'no page errors: ' + errs.join(' | '));
    await ctx.close();
  }
  /* ---------- 4. stamp card + free ten-pull + streak in まいにち数独 ---------- */
  {
    console.log('stamp / free ten / streak');
    const ctx = await newCtx(browser); await seed(ctx, { [SUD]: player({ login: { last: yday(), n: 6 }, claim: {} }), [LED]: null });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(HOST + '/puzzle/sudoku/'); await p.waitForTimeout(1600);
    const on = await p.evaluate(() => document.querySelector('#mStamp').classList.contains('on'));
    let st = await state(p);
    check(on && st.s.pts === 5000 + 1000 && st.s.login.n === 7 && st.s.login.last === new Date().toLocaleDateString('sv'), `stamp card on, day 7 pays 1,000 (${st.s.pts}, ${JSON.stringify(st.s.login)})`);
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'sud-stamp-1366.png') });
    await p.evaluate(() => document.querySelector('#stampOk').click()); await p.waitForTimeout(1800);
    await p.reload(); await p.waitForTimeout(1500);
    st = await state(p);
    check(!(await p.evaluate(() => document.querySelector('#mStamp').classList.contains('on'))) && st.s.pts === 6000, `no second stamp the same day (${st.s.pts})`);
    const dot = await p.evaluate(() => { const d = document.querySelector('#pGacha .gdot'); return d && !d.hidden; });
    check(dot, 'red dot on the gacha button while the free ten-pull is unused');
    await p.click('#pGacha'); await p.waitForTimeout(300);
    const g = await p.evaluate(() => ({ one: document.querySelector('#ga1 small').textContent.replace(/\D/g, ''), free: document.querySelector('#ga10').classList.contains('free10'), dis: document.querySelector('#ga10').disabled }));
    check(g.one === '1000' && g.free && !g.dis, `まいにち数独: 1 pull 1,000, free ten-pull (${JSON.stringify(g)})`);
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'sud-gacha-free.png') });
    const n0 = (await state(p)).s; const cnt0 = Object.values(n0.ch).reduce((a, v) => a + v, 0);
    await p.evaluate(() => { const b = document.querySelector('#ga10'); b.click(); b.click(); }); await p.waitForTimeout(2600); await p.mouse.click(10, 10); await p.waitForTimeout(900);
    st = await state(p); const cnt1 = Object.values(st.s.ch).reduce((a, v) => a + v, 0);
    // one gacha for characters and skins: the ten prizes are characters plus skin cards (a skin owned already is not counted again in sk)
    const sudCards = await p.evaluate(() => ({ n: document.querySelectorAll('#greveal .gcard').length, sk: document.querySelectorAll('#greveal .gcard.skin').length }));
    check(sudCards.n === 10 && cnt1 - cnt0 + sudCards.sk === 10 && st.s.f10 && st.s.pts >= 6000, `free ten-pull: 10 prizes (+${cnt1 - cnt0} characters, ${sudCards.sk} skins), no spend (pts ${st.s.pts}), double tap pulls once`);
    await p.evaluate(() => { const b = document.querySelector('#grOk'); if (b) b.click(); }); await p.waitForTimeout(400);
    const ten = await p.evaluate(() => ({ free: document.querySelector('#ga10').classList.contains('free10'), txt: document.querySelector('#ga10 small').textContent }));
    check(!ten.free && /9,000|9000/.test(ten.txt), `then 9,000 (${JSON.stringify(ten)})`);
    // cloud merge keeps a used free pull / claims / stamp
    // streak: today's easy daily with a 4-day streak → +20%
    await p.goto(HOST + '/puzzle/sudoku/?debug=1#d/' + today() + '/e'); await p.waitForTimeout(1500);
    const sc = await p.evaluate(async () => { const S = window.__sudoku, G = S.G; const before = S.DB().pts; for (let i = 0; i < 81; i++) if (!G.grid[i]) S.setValue(i, G.sol[i]); await new Promise(r => setTimeout(r, 3000)); const r = S.DB().daily[new Date().toLocaleDateString('sv')].e; return { bn: r.bn, sc: r.sc, gain: S.DB().pts - before, txt: (document.querySelector('.rbonus') || {}).textContent || '' }; });
    // 4 earlier days + today = 5-day streak → +20%
    check(sc.bn === 20 && sc.gain === sc.sc && /20/.test(sc.txt), `streak bonus on today's daily: +${sc.bn}% → ${sc.sc} coins, shown "${sc.txt}"`);
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'sud-result-streak.png') });
    // cloud merge: a free ten-pull / claims / stamp used on either device stay used, whichever side is newer
    const mg = await p.evaluate(() => { const S = window.__sudoku, A = JSON.parse(JSON.stringify(S.DB())); const B = JSON.parse(JSON.stringify(A)); delete B.f10; B.claim = {}; B.login = { last: '2026-01-01', n: 1 }; B.mt = A.mt + 10; const o1 = S.mergeDB(A, B), o2 = S.mergeDB(B, A); return [o1, o2].map(o => !!o.f10 && Object.keys(o.claim).length === Object.keys(A.claim).length && o.login.n === A.login.n); });
    check(mg[0] && mg[1], `cloud merge keeps f10 / claims / stamp (${mg})`);
    check(!errs.length, 'no page errors: ' + errs.join(' | '));
    await ctx.close();
  }
  /* ---------- 5. layout ---------- */
  if (!process.env.NOLAYOUT) {
    console.log('layout');
    const SCREENS = [['pc1920', 1920, 1080, false], ['pc1366', 1366, 768, false], ['sp390', 390, 844, true], ['sp360', 360, 740, true]];
    const measure = (p, sel) => p.evaluate(sel => {
      const vw = document.documentElement.clientWidth, out = { sw: document.documentElement.scrollWidth, vw, clipped: [], outside: [] };
      const root = sel ? document.querySelector(sel) : document.body; if (!root) return out;
      const box = sel ? root.getBoundingClientRect() : { left: 0, right: vw };
      root.querySelectorAll('button, .claimbar *, .ach b, .arw, .sc small, .sv, .pts, h3').forEach(el => { if (!el.offsetParent) return; const cs = getComputedStyle(el), r = el.getBoundingClientRect(); if (cs.whiteSpace === 'nowrap' && el.scrollWidth > el.clientWidth + 1 && cs.overflow !== 'visible') out.clipped.push(el.className + ':' + el.textContent.trim().slice(0, 18)); if (r.width && (r.left < box.left - 1 || r.right > box.right + 1)) out.outside.push(el.className + ':' + el.textContent.trim().slice(0, 18)); });
      return out;
    }, sel);
    for (const [tag, w, h, mob] of SCREENS) for (const lang of ['ja', 'de', 'ar']) for (const night of lang === 'ja' ? [false, true] : [false]) {
      const where = `${tag}/${lang}${night ? '/night' : ''}`;
      const ctx = await newCtx(browser, w, h, mob);
      const set = { check: true, clean: true, hl: true, timer: true, flick: true, sound: false, vib: true, motion: true, tod: night ? 'night' : 'day' };
      await seed(ctx, { [SUD]: player({ set, login: { last: yday(), n: 6 } }), [LED]: null, [MX]: { set: { skin: night ? 'night' : 'paper' }, login: { last: yday(), n: 6 }, gift: 1 } });
      const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
      // まいにち数独: stamp card → home → achievements → gacha
      await p.goto(HOST + '/puzzle/sudoku/?lang=' + lang); await p.waitForTimeout(1500);
      let r = await measure(p, '#mStamp .sheet');
      check(r.sw <= r.vw && !r.clipped.length && !r.outside.length, `${where} sudoku stamp card ${JSON.stringify(r.clipped.concat(r.outside))}`);
      if (SHOTS && lang !== 'de') await p.screenshot({ path: path.join(SHOTS, `sud-stamp-${where.replace(/\//g, '-')}.png`) });
      await p.evaluate(() => document.querySelector('#stampOk').click()); await p.waitForTimeout(1800);
      r = await measure(p, '#profCard');
      check(r.sw <= r.vw && !r.clipped.length, `${where} sudoku home ${JSON.stringify(r.clipped)}`);
      if (SHOTS && lang !== 'de') await p.screenshot({ path: path.join(SHOTS, `sud-home-${where.replace(/\//g, '-')}.png`) });
      await p.evaluate(() => (document.querySelector('#pAch') && document.querySelector('#pAch').offsetParent ? document.querySelector('#pAch') : document.querySelector('[data-me=ach]')).click()); await p.waitForTimeout(500);
      r = await measure(p, '#mAch .sheet');
      check(!r.clipped.length && !r.outside.length, `${where} sudoku achievements ${JSON.stringify(r.clipped.concat(r.outside))}`);
      if (SHOTS && lang !== 'de') await p.screenshot({ path: path.join(SHOTS, `sud-ach-${where.replace(/\//g, '-')}.png`) });
      await p.evaluate(() => { document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); }); await p.waitForTimeout(200);
      await p.evaluate(() => (document.querySelector('#pGacha') && document.querySelector('#pGacha').offsetParent ? document.querySelector('#pGacha') : document.querySelector('[data-me=gacha]')).click()); await p.waitForTimeout(400);
      r = await measure(p, '#mGacha .sheet');
      check(!r.clipped.length && !r.outside.length, `${where} sudoku gacha ${JSON.stringify(r.clipped.concat(r.outside))}`);
      if (SHOTS && lang !== 'de') await p.screenshot({ path: path.join(SHOTS, `sud-gacha-${where.replace(/\//g, '-')}.png`) });
      // すぴーど数独 (same save: stamp already taken today)
      await p.goto(HOST + '/puzzle/speed-sudoku/?lang=' + lang); await p.waitForTimeout(1500);
      r = await measure(p, '#profCard');
      const stampAgain = await p.evaluate(() => document.querySelector('#mStamp').classList.contains('on'));
      check(r.sw <= r.vw && !r.clipped.length && !stampAgain, `${where} speed-sudoku home (no 2nd stamp) ${JSON.stringify(r.clipped)}`);
      await p.evaluate(() => (document.querySelector('#pGacha') && document.querySelector('#pGacha').offsetParent ? document.querySelector('#pGacha') : document.querySelector('[data-me=gacha]')).click()); await p.waitForTimeout(400);
      r = await measure(p, '#mGacha .sheet');
      check(!r.clipped.length && !r.outside.length, `${where} speed-sudoku gacha ${JSON.stringify(r.clipped.concat(r.outside))}`);
      if (SHOTS && lang !== 'de') await p.screenshot({ path: path.join(SHOTS, `spd-gacha-${where.replace(/\//g, '-')}.png`) });
      // さんすうクロス: stamp, gacha (free ten), achievements
      await p.goto(HOST + '/puzzle/mathcross/?lang=' + lang); await p.waitForTimeout(1500);
      r = await measure(p, '#dlg');
      check(r.sw <= r.vw && !r.outside.length, `${where} mathcross stamp ${JSON.stringify(r.outside)}`);
      if (SHOTS && lang !== 'de') await p.screenshot({ path: path.join(SHOTS, `mx-stamp-${where.replace(/\//g, '-')}.png`) });
      await p.evaluate(() => { const b = document.querySelector('#lgOk'); if (b) b.click(); }); await p.waitForTimeout(1500);
      await p.evaluate(() => MathCross.M.openGacha()); await p.waitForTimeout(400);
      r = await measure(p, '#dlg');
      check(!r.clipped.length && !r.outside.length, `${where} mathcross gacha ${JSON.stringify(r.clipped.concat(r.outside))}`);
      if (SHOTS && lang !== 'de') await p.screenshot({ path: path.join(SHOTS, `mx-gacha-${where.replace(/\//g, '-')}.png`) });
      await p.evaluate(() => MathCross.M.openAch()); await p.waitForTimeout(400);
      r = await measure(p, '#dlg');
      check(!r.outside.length, `${where} mathcross achievements ${JSON.stringify(r.outside)}`);
      check(!errs.length, `${where} no page errors ${errs.join(' | ')}`);
      await ctx.close();
    }
  }
  await browser.close();
  console.log(`\n${oks.length} ok, ${fails.length} failed`);
  fails.forEach(f => console.log('FAIL ' + f));
  process.exit(fails.length ? 1 : 0);
})();
