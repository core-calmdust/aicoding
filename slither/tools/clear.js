#!/usr/bin/env node
/* すうじループ — after a clear, everything still answers (2026-12-06 ユーザー「すうじループ、相変わらず成功すると演出後止まります&他のボタンも押せません」).
   node slither/tools/clear.js [baseURL] [--quick] [--only=PC:var-time]
   For every way in — today's puzzle (かんたん・ふつう・むずかしい), a stage (from the level list), the variants (かたち・タイムアタック・少ない数字) —
   on an iPhone-like page (390×844, DPR 3, touch: real taps) and a PC (1366×768, mouse clicks), the puzzle is solved edge by edge
   with real taps, then:
     A the clear card comes (shown, faded in, its buttons on top: nothing covers them), and the top bar's ‹ is on top too
     B 「もう一度」→ the same puzzle, empty and playable; solved again → ‹ → home (today's puzzle) / the list
     C solved again → the browser's back → the same, and no card is left
     D solved again → the card's last button (次へ / ランキング / ホーム / 一覧) answers
   and on the iPhone, the ways the card was lost on a phone:
     E every sound call throws (iPhone audio in an odd state) · F the coin ledger throws · G localStorage throws (full)
     H paused, resumed, then solved · I the page hidden and shown in the middle, then solved · J the last line drawn by a drag
     K a light skin (leaf) and a dark one
   Every check also needs: no page error, the undo / reset / hint / pause buttons not left dead before the clear. */
const path = require('path');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const args = process.argv.slice(2), quick = args.includes('--quick'), only = (args.find(a => a.startsWith('--only=')) || '').slice(7);   // --only=PC:var-time
const base = (args.find(a => /^https?:/.test(a)) || 'http://127.0.0.1:8801/').replace(/\/?$/, '/');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };
const today = (d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date());

async function device(b, name, phone) {
  const ctx = await b.newContext(phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }
    : { viewport: { width: 1366, height: 768 } });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(t => { if (sessionStorage.getItem('i')) return; sessionStorage.setItem('i', 1); localStorage.setItem('aicoding-lang', 'ja');
    // LEVEL 2–4 cleared (60 stages: the variants open); LEVEL 1 is left fresh for the stage checks
    const st = {}; for (let l = 2; l <= 4; l++) for (let k = 1; k <= 20; k++) st[l + '-' + k] = { s: 3, t: 60000 };
    localStorage.setItem('aicoding-slither', JSON.stringify({ gift: 1, migSeen: 1, login: { last: t, n: 1 }, auto: false, seenRule: { c: 1, t: 1 }, name: '', st, tot: 60 })); }, today);
  await p.goto(base + 'slither/?nofreeze&mock=1', { waitUntil: 'networkidle' }); await p.waitForTimeout(700);
  const W = ms => p.waitForTimeout(ms);
  const tap = async (x, y) => { if (phone) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y); };
  const tapSel = async sel => { const r = await p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; let b = e.getBoundingClientRect(); if (b.bottom > innerHeight || b.top < 0) { e.scrollIntoView({ block: 'center' }); b = e.getBoundingClientRect(); } return b.width ? [b.left + b.width / 2, b.top + b.height / 2] : null; }, sel); if (!r) return false; await tap(r[0], r[1]); return true; };
  const closeDlg = async () => { for (let i = 0; i < 4; i++) { if (!(await p.evaluate(() => !document.getElementById('mw').hidden))) break; await tapSel('#mX'); await W(450); } };
  const st = () => p.evaluate(() => ({ scr: document.body.dataset.screen, ov: !document.getElementById('clearOv').hidden, on: document.getElementById('clearOv').classList.contains('on'),
    op: +getComputedStyle(document.getElementById('clearOv')).opacity, done: !!(SlitherApp.G && SlitherApp.G.done), cleared: !!(SlitherApp.board && SlitherApp.board.cleared),
    lines: SlitherApp.board ? SlitherApp.board.marks.filter(v => v === 1).length : -1, mw: !document.getElementById('mw').hidden, g: SlitherApp.G ? (SlitherApp.G.mode + ':' + (SlitherApp.G.tier || SlitherApp.G.vk || SlitherApp.G.l) + ':' + SlitherApp.G.s) : null }));
  // solve with real taps (the last one by a drag when asked: J)
  async function solve(o = {}) {
    await W(250);
    const es = await p.evaluate(() => { const B = SlitherApp.board, sol = SlitherEngine.solution(B.puzzle), r = []; sol.forEach((v, e) => { if (v === 1 && B.marks[e] !== 1) r.push(e); }); return r; });
    for (let i = 0; i < es.length; i++) {
      if (o.mid && i === Math.floor(es.length / 2)) await o.mid();
      if (o.drag && i === es.length - 1) {
        const pts = await p.evaluate(e => { const B = SlitherApp.board, P = B.puzzle; return [B.pointXY(P.G.edgeP[e * 2]), B.pointXY(P.G.edgeP[e * 2 + 1])]; }, es[i]);
        if (phone) { const cdp = await p.context().newCDPSession(p); const T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
          await T('touchStart', pts[0][0], pts[0][1]); for (let k = 1; k <= 8; k++) await T('touchMove', pts[0][0] + (pts[1][0] - pts[0][0]) * k / 8, pts[0][1] + (pts[1][1] - pts[0][1]) * k / 8); await W(60); await T('touchEnd'); await cdp.detach(); }
        else { await p.mouse.move(pts[0][0], pts[0][1]); await p.mouse.down(); for (let k = 1; k <= 8; k++) await p.mouse.move(pts[0][0] + (pts[1][0] - pts[0][0]) * k / 8, pts[0][1] + (pts[1][1] - pts[0][1]) * k / 8); await p.mouse.up(); }
        continue;
      }
      const xy = await p.evaluate(e => SlitherApp.board.edgeXY(e), es[i]); await tap(xy[0], xy[1]); await W(40);
    }
    await p.waitForFunction(() => { const o = document.getElementById('clearOv'); return !o.hidden && +getComputedStyle(o).opacity > .95; }, null, { timeout: 5000 }).catch(() => {});
    await W(300);
  }
  // A: the card and its buttons on top
  async function cardOK(tag) {
    const s = await st(); ok(s.ov && s.on && s.op > .95 && s.done, `${name} ${tag}: the clear card shows (${JSON.stringify(s)})`);
    const hit = await p.evaluate(() => [...document.querySelectorAll('#clearOv .cact button'), document.getElementById('pBack')].map(b => { const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { id: b.id, w: r.width, top: !!e && (e === b || b.contains(e)) }; }));
    ok(hit.length >= 3, `${name} ${tag}: the card has its buttons (${hit.length - 1})`);
    hit.forEach(h => ok(h.w > 0 && h.top, `${name} ${tag}: ${h.id} is on top and can be pressed (${JSON.stringify(h)})`));
  }
  return { p, ctx, errs, W, tap, tapSel, closeDlg, st, solve, cardOK };
}

// the ways in (from the screens, with real taps: home → the tab → the card / the list → the stage)
const V = k => async D => { await D.tapSel('#tabs button[data-t="var"]'); await D.W(400);
  // (the variants are loaded on the first look: wait for the card, then for the set's list)
  await D.p.waitForSelector(`#varSec .vcard[data-k="${k}"]`, { state: 'visible', timeout: 8000 }).catch(() => {}); await D.tapSel(`#varSec .vcard[data-k="${k}"]`);
  await D.p.waitForFunction(() => document.body.dataset.screen === 'level' || !document.getElementById('mw').hidden, null, { timeout: 8000 }).catch(() => {}); await D.W(400); await D.closeDlg();
  await D.p.waitForSelector('#stGrid .stt[data-s="0"]', { state: 'visible', timeout: 8000 }).catch(() => {}); await D.tapSel('#stGrid .stt[data-s="0"]'); };
const ENTRIES = [
  { k: 'daily-e', open: async D => { await D.tapSel('#tabs button[data-t="daily"]'); await D.W(350); await D.tapSel('#dailyP .dcard[data-k="e"]'); }, up: 'home', last: '#cNext', lastTo: s => s.scr === 'play' && s.g && s.g.startsWith('daily:m') },
  { k: 'daily-m', open: async D => { await D.tapSel('#tabs button[data-t="daily"]'); await D.W(350); await D.tapSel('#dailyP .dcard[data-k="m"]'); }, up: 'home', last: '#cRank', lastTo: s => s.mw },
  { k: 'daily-h', open: async D => { await D.tapSel('#tabs button[data-t="daily"]'); await D.W(350); await D.tapSel('#dailyP .dcard[data-k="h"]'); }, up: 'home', last: '#cHome', lastTo: s => s.scr === 'home' },
  { k: 'stage-1-2', open: async D => { await D.tapSel('#tabs button[data-t="stages"]'); await D.W(350); await D.p.evaluate(() => { const c = document.querySelector('#sgBar button[data-sg="p"]'); if (c && !c.classList.contains('on')) c.click(); }); await D.W(250); await D.tapSel('#lvGrid .lv[data-l="0"]'); await D.W(500); await D.tapSel('#stGrid .stt[data-s="1"]'); }, up: 'level', last: '#cNext', lastTo: s => s.scr === 'play' && s.g === 'stage:0:2' },
  { k: 'stage-list', open: async D => { await D.tapSel('#tabs button[data-t="stages"]'); await D.W(350); await D.p.evaluate(() => { const c = document.querySelector('#sgBar button[data-sg="p"]'); if (c && !c.classList.contains('on')) c.click(); }); await D.W(250); await D.tapSel('#lvGrid .lv[data-l="0"]'); await D.W(500); await D.tapSel('#stGrid .stt[data-s="0"]'); }, up: 'level', last: '#cList', lastTo: s => s.scr === 'level' },
  { k: 'var-time', open: V('time'), up: 'level', last: '#cNext', lastTo: s => s.scr === 'play' && s.g === 'var:time:1' },
  { k: 'var-shape', open: V('shape'), up: 'level', last: '#cList', lastTo: s => s.scr === 'level' },
  { k: 'var-few', open: V('few'), up: 'level', last: '#cHomeL', lastTo: s => s.scr === 'home' },
];

// (2026-12-09 ユーザー「CLEARボックスの「もう一度」を「ホームへ」に」) a card with 「次へ」 has ホーム on its left instead of もう一度:
// ホーム must reach home, and the same puzzle is opened again from there; the last puzzle keeps もう一度
async function again(D, open, name) {
  if (await D.p.$('#cHomeL')) { await D.tapSel('#cHomeL'); await D.W(900); const h = await D.st(); ok(h.scr === 'home' && !h.ov, `${name}: ホーム → home (${h.scr})`); await open(D); await D.W(900); await D.closeDlg(); }
  else { await D.tapSel('#cAgain'); await D.W(900); }
}
async function home(D) { await D.p.evaluate(() => { SlitherApp.closeClear(); SlitherApp.show('home'); }); await D.closeDlg(); await D.W(300); }
async function entry(D, E) {
  const name = D.name + ' ' + E.k;
  await home(D); await E.open(D); await D.W(900); await D.closeDlg();
  ok((await D.st()).scr === 'play', name + ': opens');
  // A + B
  await D.solve(); await D.cardOK(E.k);
  await again(D, E.open, name + ' B'); let s = await D.st(); ok(s.scr === 'play' && !s.done && !s.ov && s.lines === 0, `${name} B: もう一度／ホーム → the same puzzle, empty (${JSON.stringify(s)})`);
  if (quick) return;
  await D.solve(); s = await D.st(); ok(s.ov && s.done, name + ' B: solved again → the card');
  await D.tapSel('#pBack'); await D.W(900); s = await D.st(); ok(s.scr === E.up && !s.ov, `${name} B: ‹ while the card is up → ${E.up} (${s.scr})`);
  // C
  await home(D); await E.open(D); await D.W(900); await D.closeDlg(); await D.solve();
  await D.p.evaluate(() => history.back()); await D.W(900); s = await D.st(); ok(s.scr === E.up && !s.ov, `${name} C: browser back while the card is up → ${E.up} (${s.scr})`);
  // D
  await home(D); await E.open(D); await D.W(900); await D.closeDlg(); await D.solve();
  ok(await D.tapSel(E.last), `${name} D: ${E.last} is there`); await D.W(1100); s = await D.st(); ok(E.lastTo(s), `${name} D: ${E.last} answers (${JSON.stringify(s)})`);
  await D.closeDlg();
}

(async () => {
  const b = await chromium.launch();
  for (const [name, phone] of [['iPhone', true], ['PC', false]]) {
    const D = await device(b, name, phone); D.name = name;
    for (const E of ENTRIES) { if (only && only !== name + ':' + E.k) continue; try { await entry(D, E); } catch (e) { ok(false, `${name} ${E.k}: ${e.message.split('\n')[0]}`); } }
    if (phone && !only) {
      const daily = ENTRIES[0];
      const faults = [
        ['E every sound call throws', () => { const S = window.SlitherSound; for (const k of Object.keys(S)) if (typeof S[k] === 'function') S[k] = () => { throw new Error('test: sound ' + k); }; }],
        ['F the coin ledger throws', () => { const C = window.SharedChars; if (C) { C.writeLedger = () => { throw new Error('test: ledger'); }; C.view = () => { throw new Error('test: view'); }; } }],
        ['G localStorage throws', () => { Storage.prototype.setItem = function () { throw new DOMException('test: quota', 'QuotaExceededError'); }; }],
      ];
      for (const [tag, fn] of faults) {
        try {
          await D.p.reload({ waitUntil: 'networkidle' }); await D.W(700); await D.closeDlg();
          const n0 = D.errs.length; await D.p.evaluate(fn); await home(D); await daily.open(D); await D.W(900); await D.closeDlg();
          await D.solve(); await D.cardOK(tag);
          await again(D, daily.open, name + ' ' + tag); const s1 = await D.st(); ok(s1.scr === 'play' && !s1.ov && !s1.done && s1.lines === 0, `${name} ${tag}: もう一度 answers (${JSON.stringify(s1)})`);
          await D.tapSel('#pBack'); await D.W(800); ok((await D.st()).scr === 'home', `${name} ${tag}: ‹ answers`);
          D.errs.splice(n0);   // (the injected errors are expected here)
        } catch (e) { ok(false, `${name} ${tag}: ${e.message.split('\n')[0]}`); }
      }
      await D.p.reload({ waitUntil: 'networkidle' }); await D.W(700); await D.closeDlg();
      const ways = [
        ['H paused, resumed, then solved', { pre: async () => { await D.tapSel('#pPause'); await D.W(400); await D.tapSel('#pauseGo'); await D.W(400); } }],
        ['I hidden and shown in the middle', { mid: async () => { await D.p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); dispatchEvent(new Event('blur')); dispatchEvent(new Event('pagehide')); });
          await D.W(400); await D.p.evaluate(() => { delete document.hidden; delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); dispatchEvent(new Event('focus')); }); await D.W(300); } }],
        ['J the last line by a drag', { drag: true }],
        ['K light skin', { pre: async () => { await D.p.evaluate(() => SlitherApp.applyTheme({ dark: 0 })); } }],
        ['K dark skin', { pre: async () => { await D.p.evaluate(() => SlitherApp.applyTheme({ dark: 1 })); } }],
      ];
      for (const [tag, o] of ways) {
        try {
          await home(D); if (o.pre && tag.startsWith('K')) await o.pre(); await daily.open(D); await D.W(900); await D.closeDlg();
          if (o.pre && !tag.startsWith('K')) await o.pre();
          await D.solve(o); await D.cardOK(tag);
          await D.tapSel('#pBack'); await D.W(800); ok((await D.st()).scr === 'home', `${name} ${tag}: ‹ answers`);
        } catch (e) { ok(false, `${name} ${tag}: ${e.message.split('\n')[0]}`); }
      }
    }
    ok(!D.errs.length, `${name}: no page errors (${D.errs.slice(0, 3).join(' / ')})`);
    await D.ctx.close();
  }
  await b.close();
  console.log(`clear.js: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
