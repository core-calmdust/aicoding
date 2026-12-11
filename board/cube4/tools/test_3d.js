// 立体四目並べ on the 3D table — browser flow and layout test (playwright + Chrome).
//   cd <repo> && python3 -m http.server 8790 &   node cube4/tools/test_3d.js [shots-dir] [--only=pc|phone]
// Every mode through the real input (mouse clicks on PCs; on phones the two-tap placing: the first tap shows the piece, the
// second places it): AI戦 to the end, 二人で対戦, レート戦 (resign → recorded), a puzzle solved, a lesson passed, the rules course
// to its last page. Layout on 1920×1080 · 1366×768 · 390×844 · 360×740: the cube inside the free band (under the HUD, above the
// bar / panels), the side buttons on screen and clear of the cube's bar, no button text wrapped, no horizontal scroll.
'use strict';
const { chromium } = require('playwright');
const OUT = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '/tmp/c4t', BASE = process.env.BASE || 'http://localhost:8790';
const only = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7);
require('fs').mkdirSync(OUT, { recursive: true });
let fail = 0; const ok = (c, m) => { if (!c) fail++; console.log((c ? 'ok  ' : 'NG  ') + m); };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errs = [];
  async function page(name, vp, touch, init) {
    const ctx = await b.newContext({ viewport: vp, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1, locale: 'ja-JP' });
    await ctx.route(/fonts\.(googleapis|gstatic)|firebase|gstatic|googletagmanager/, r => r.abort());
    await ctx.addInitScript(init => { try { localStorage.setItem('atlas-sfx', '0'); localStorage.setItem('atlas-npc', '0'); for (const k in init || {}) localStorage.setItem(k, init[k]); } catch (e) {} }, init || {});
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(name + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource|net::|404/.test(m.text())) errs.push(name + ' console: ' + m.text()); });
    await p.goto(BASE + '/atlas/#games/cube4', { waitUntil: 'load', timeout: 120000 });
    await p.waitForFunction(() => document.querySelector('#bvMode button') && window.Atlas3D && Atlas3D.cube4, null, { timeout: 60000 });
    await p.waitForTimeout(1500);
    for (let i = 0; i < 6; i++) { const btn = await p.$('button:has-text("受け取る"), button:has-text("ありがとう")'); if (!btn) break; await btn.click().catch(() => {}); await p.waitForTimeout(500); }
    return { p, ctx, shot: n => p.screenshot({ path: OUT + '/' + name + '-' + n + '.png' }) };
  }
  // the portal's own pop-ups (achievements, missions) are closed first: they sit over the table
  const dismiss = async p => { for (let i = 0; i < 4; i++) { const n = await p.evaluate(() => { const nt = document.querySelector('.npc-toast.on'); if (nt) { nt.click(); return 1; } const b = [...document.querySelectorAll('button')].find(x => x.offsetParent && /^(受け取る|ありがとう！?)$/.test(x.textContent.trim())); if (b) { b.click(); return 1; } return 0; }); if (!n) break; await p.waitForTimeout(500); } };
  // wait until the camera has settled (the cube's framing measures itself a few times)
  const settle = async p => { for (let i = 0; i < 40; i++) { const f = await p.evaluate(() => { const K = [window.Atlas3D && Atlas3D.cube4._dbg && Atlas3D.cube4._dbg.kit, window.__c4pzKit, window.__c4ls && window.__c4ls.kit, window.__c4Rules && window.__c4Rules.kit()]; return K.some(k => k && k.fitting && k.fitting()); }).catch(() => false); if (!f) break; await p.waitForTimeout(300); } let last = null; for (let i = 0; i < 30; i++) { const r = await p.evaluate(() => { const m = Table3D.modelRect(); return m ? Math.round(m.top) + ',' + Math.round(m.bottom) + ',' + Math.round(m.left) : ''; }); if (r && r === last) return; last = r; await p.waitForTimeout(400); } };
  const tapCell = async (p, c, touch, kitExpr) => {
    await dismiss(p);
    const pt = await p.evaluate(([c, e]) => { const k = eval(e); return k.scr(c); }, [c, kitExpr || 'Atlas3D.cube4._dbg.kit']);
    if (touch) { await p.touchscreen.tap(pt.x, pt.y); await p.waitForTimeout(250); await p.touchscreen.tap(pt.x, pt.y); } else await p.mouse.click(pt.x, pt.y);
  };
  const mode = (p, m, lv) => p.evaluate(([m, lv]) => { document.querySelector(`#bvMode button[data-m="${m}"]`).click(); const L = document.querySelector('#bvLv'); if (L && lv != null) { L.value = String(lv); L.dispatchEvent(new Event('change', { bubbles: true })); } }, [m, lv]);
  const go = p => p.evaluate(() => document.querySelector('#bvFull').click());
  // the free band and where things are (client px)
  const layout = async p => { await dismiss(p); await settle(p); return p.evaluate(() => {
    const R = e => { const r = e && e.getBoundingClientRect(); return r && r.width ? { t: r.top, b: r.bottom, l: r.left, r: r.right } : null; };
    const m = Table3D.modelRect(), hud = R(document.getElementById('hud')), bar = R(document.querySelector('#tbar')), ctl = R(document.querySelector('.c4ctl')), pz = R(document.querySelector('.c4pzb')), rgd = R(document.querySelector('.rgd .bub'));
    const wrapped = [...document.querySelectorAll('.c4ctl button, .c4pzb button, .rgd button, #tbar button')].filter(x => x.offsetParent && x.getClientRects().length > 1 || (x.offsetParent && x.scrollWidth > x.clientWidth + 2)).map(x => x.textContent.trim().slice(0, 20));
    return { m: m && { t: m.top, b: m.bottom, l: m.left, r: m.right }, hud, bar, ctl, pz, rgd, vw: innerWidth, vh: innerHeight, hs: document.documentElement.scrollWidth > innerWidth + 1, wrapped };
  }); };
  const checkLayout = (L, name, bottomEl) => {
    const bot = Math.min(...[bottomEl, L.bar, L.pz, L.rgd].filter(Boolean).map(r => r.t), L.vh);
    ok(L.m && L.m.t >= (L.hud ? L.hud.b - 12 : -4) && L.m.b <= bot + 12 && L.m.l >= -4 && L.m.r <= L.vw + 4, `${name}: the cube in the free band (cube ${L.m && Math.round(L.m.t)}–${L.m && Math.round(L.m.b)}, band ${L.hud ? Math.round(L.hud.b) : 0}–${Math.round(bot)})`);
    const bandH = bot - (L.hud ? L.hud.b : 0), bandW = L.vw <= 600 ? L.vw - 16 : L.vw - 160;
    ok(L.m && ((L.m.b - L.m.t) >= bandH * .6 || (L.m.r - L.m.l) >= bandW * .8), `${name}: the cube fills the band (${L.m && Math.round(L.m.b - L.m.t)} of ${Math.round(bandH)} px high, ${L.m && Math.round(L.m.r - L.m.l)} of ${Math.round(bandW)} wide)`);
    ok(!L.ctl || (L.ctl.t >= 0 && L.ctl.b <= L.vh && L.ctl.r <= L.vw && (!L.bar || L.ctl.b <= L.bar.t + 2 || L.ctl.r < L.bar.l || L.ctl.l > L.bar.r)), `${name}: the turn / layout buttons on screen, clear of the bar`);
    ok(!L.hs && !L.wrapped.length, `${name}: no horizontal scroll, no wrapped button text${L.wrapped.length ? ' — ' + L.wrapped.join(', ') : ''}`);
  };
  const sizes = [['pc1920', { width: 1920, height: 1080 }, false], ['pc1366', { width: 1366, height: 768 }, false], ['ph390', { width: 390, height: 844 }, true], ['ph360', { width: 360, height: 740 }, true]].filter(s => !only || (only === 'pc') === !s[2]);
  for (const [name, vp, touch] of sizes) {
    const { p, ctx, shot } = await page(name, vp, touch);
    // the card: four tabs
    const tabs = await p.evaluate(() => [...document.querySelectorAll('#bvMode button')].map(b => b.dataset.m));
    ok(['ai', 'rated', 'puzzle', 'lesson'].every(m => tabs.includes(m)), `${name}: card tabs ${tabs.join(' · ')}`);
    await shot('card');
    /* AI戦 (Lv.1) to the end: the human plays the strong engine's moves through real taps */
    await mode(p, 'ai', 1); await go(p);
    await p.waitForFunction(() => Atlas3D.cube4._dbg && !Atlas3D.cube4._dbg.busy(), null, { timeout: 30000 }); await p.waitForTimeout(2600);
    checkLayout(await layout(p), name + ' AI戦 tower');
    await shot('ai0');
    let moves = 0;
    for (let k = 0; k < 40; k++) {
      const st = await p.evaluate(() => { const d = Atlas3D.cube4._dbg, pos = d.pos(); return { over: d.over(), busy: d.busy(), mine: pos.side() === d.human, ply: pos.ply }; });
      if (st.over) break;
      if (st.busy || !st.mine) { await p.waitForTimeout(300); continue; }
      const c = await p.evaluate(() => Cube4Engine.think(Atlas3D.cube4._dbg.pos(), { level: 14 }).move);
      const before = st.ply; await settle(p); await tapCell(p, c, touch);
      await p.waitForFunction(b => !Atlas3D.cube4._dbg || Atlas3D.cube4._dbg.pos().ply > b || Atlas3D.cube4._dbg.over(), before, { timeout: 8000 }).catch(() => {});
      moves++;
    }
    for (let i = 0; i < 20; i++) { await dismiss(p); if (await p.evaluate(() => document.getElementById('endc').classList.contains('on'))) break; await p.waitForTimeout(500); }
    const end = await p.evaluate(() => ({ on: document.getElementById('endc').classList.contains('on'), txt: document.getElementById('endc').textContent }));
    ok(end.on && /勝ち/.test(end.txt), `${name}: AI戦 Lv.1 played to the end through ${touch ? 'two-tap' : 'click'} input (${moves} moves) — ${end.txt.slice(0, 20)}`);
    await shot('ai-end');
    await p.evaluate(() => document.getElementById('eBack').click()); await p.waitForTimeout(1200);
    /* 段ごと (the flat layout) in a game: the layout and the taps still land */
    await mode(p, 'ai', 0); await go(p); await p.waitForTimeout(2500);
    await p.evaluate(() => document.querySelector('.c4ctl [data-c="v"]').click()); await p.waitForTimeout(1500); await settle(p);
    checkLayout(await layout(p), name + ' 二人で対戦 段ごと');
    await shot('pvp-flat');
    const pv = await p.evaluate(() => Atlas3D.cube4._dbg.pos().ply);
    await tapCell(p, 5, touch); await p.waitForTimeout(900); await settle(p); await tapCell(p, 6, touch); await p.waitForTimeout(900);
    const pv2 = await p.evaluate(() => { const pos = Atlas3D.cube4._dbg.pos(); return { ply: pos.ply, b5: pos.b[5], b6: pos.b[6] }; });
    ok(pv2.ply === pv + 2 && pv2.b5 === 1 && pv2.b6 === 2, `${name}: 二人で対戦 in the flat layout — taps place red then blue (${JSON.stringify(pv2)})`);
    await p.evaluate(() => document.querySelector('.c4ctl [data-c="v"]').click()); await p.waitForTimeout(800);
    await p.evaluate(() => document.getElementById('bvQuit').click()); await p.waitForTimeout(1200);
    /* レート戦: starts (sides at random), resign → recorded */
    if (!touch) {
      await mode(p, 'rated'); await go(p); await p.waitForTimeout(3000);
      const pl = await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /予備選|レートで続ける/.test(x.textContent)); if (b) b.click(); return !!b; }); if (pl) await p.waitForTimeout(2500);
      const live = await p.evaluate(() => !!Atlas3D.cube4._dbg && document.getElementById('bv').classList.contains('playing'));
      ok(live, `${name}: レート戦 starts on the table`);
      await p.evaluate(() => { const r = document.querySelector('#tbar [data-act="resign"], #tbar .tb-resign, #tbar button[aria-label*="投了"]'); if (r) r.click(); });
      await p.waitForTimeout(600); await p.evaluate(() => { const y = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'はい'); if (y) y.click(); }); await p.waitForTimeout(3000);
      const rec = await p.evaluate(() => { try { return JSON.parse(localStorage.getItem('atlas-rated-cube4') || 'null'); } catch (e) { return null; } });
      ok(rec && rec.n >= 1, `${name}: レート戦 resign recorded (${rec && JSON.stringify({ n: rec.n, r: rec.r })})`);
      await p.evaluate(() => { const e = document.getElementById('eBack'); if (e) e.click(); }); await p.waitForTimeout(1200);
    }
    /* パズル: the book → 3手で勝ち 1 → solved by taps (the engine's chain) */
    await mode(p, 'puzzle'); await p.waitForTimeout(600);
    await p.evaluate(() => document.querySelector('[data-hbbook]').click()); await p.waitForTimeout(1500);
    await shot('book');
    await p.evaluate(() => document.querySelector('#c4Book [data-go="l2:0"]').click()); await p.waitForTimeout(4500);
    checkLayout(await layout(p), name + ' パズル');
    await shot('pz');
    for (let k = 0; k < 4; k++) {
      const done = await p.evaluate(() => /クリア/.test((document.querySelector('.c4pzb') || {}).textContent || '')); if (done) break;
      const c = await p.evaluate(() => { const D = window.__c4pz, pos = D.pos(), v = Cube4Engine.vcfMove(pos, pos.side(), 8, 60000); return v ? v.m : -1; });
      if (c < 0) break; await settle(p); await tapCell(p, c, touch, 'window.__c4pzKit'); await p.waitForTimeout(2600);
    }
    const pz = await p.evaluate(() => ({ txt: (document.querySelector('.c4pzb') || {}).textContent || '', st: JSON.parse(localStorage.getItem('aicoding-cube4-pz') || '{}') }));
    ok(/クリア/.test(pz.txt) && pz.st.l2 && pz.st.l2[0] >= 1, `${name}: puzzle 3手で勝ち 1 solved and recorded (${JSON.stringify(pz.st.l2 || {})})`);
    await shot('pz-done');
    await p.evaluate(() => document.getElementById('bvQuit').click()); await p.waitForTimeout(1200);
    /* レッスン: 4つの並べ方 — every question answered by tapping a right cell → passed */
    await mode(p, 'lesson'); await p.waitForTimeout(600);
    await p.evaluate(() => document.querySelector('[data-c4ls]').click()); await p.waitForTimeout(1500);
    await shot('lslist');
    await p.evaluate(() => document.querySelector('#c4Ls [data-ls="lines"]').click()); await p.waitForTimeout(4000);
    checkLayout(await layout(p), name + ' レッスン');
    await shot('ls');
    for (let k = 0; k < 14; k++) {
      const st = await p.evaluate(() => { const D = window.__c4ls; return D ? D.state() : null; }); if (!st) break;
      if (st.done) break;
      if (st.q && !st.played) { await settle(p); await tapCell(p, st.ok[0], touch, 'window.__c4ls.kit'); await p.waitForTimeout(1500); }
      else { await p.evaluate(() => document.querySelector('.rgd [data-a=next]').click()); await p.waitForTimeout(1300); }
    }
    await p.waitForTimeout(2800);
    const ls = await p.evaluate(() => JSON.parse(localStorage.getItem('aicoding-cube4-lessons') || '{}'));
    ok(ls.lines >= 75, `${name}: lesson 4つの並べ方 passed (${ls.lines})`);
    await p.evaluate(() => { const e = document.getElementById('eBack'); if (e) e.click(); }); await p.waitForTimeout(1200);
    /* ルール: the course to its last page through real taps */
    await p.evaluate(() => document.getElementById('bvRules').click()); await p.waitForTimeout(4500);
    checkLayout(await layout(p), name + ' ルール');
    await shot('rules');
    let played = 0;
    for (let s = 1; s < 10; s++) {
      await dismiss(p); await p.evaluate(s => window.__c4Rules.go(s), s); await p.waitForTimeout(1200); await settle(p);
      const st = await p.evaluate(() => { const S = window.AtlasRules.cube4.STEPS[window.__c4Rules.step()]; return { act: S.act, ok: S.ok }; });
      if (st.act === 'view') { await p.evaluate(() => document.querySelector('.c4ctl [data-c="v"]').click()); await p.waitForTimeout(1500); }
      else if (st.act) { await tapCell(p, st.ok ? st.ok[0] : 21, touch, 'window.__c4Rules.kit()'); await p.waitForTimeout(1300); }
      if (st.act && await p.evaluate(() => window.__c4Rules.played())) played++;
    }
    ok(played === 8, `${name}: rules course — all 8 tasks done by taps (${played}/8), last page reached`);
    await shot('rules-end');
    await ctx.close();
  }
  console.log(errs.length ? 'page errors:\n' + errs.join('\n') : 'no page errors');
  ok(!errs.length, 'no page errors');
  console.log(fail ? `${fail} NG` : 'all ok');
  await b.close(); process.exit(fail ? 1 : 0);
})();
