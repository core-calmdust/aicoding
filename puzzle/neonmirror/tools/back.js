#!/usr/bin/env node
/* プリズマティカ — every way back, every clear card, the rules course and the first guide, by real taps (node neonmirror/tools/back.js [baseURL]).
   Without a baseURL the repository is served to the browser directly (page.route), no local server needed.
   (Made from ヴォイドスコープ's back.js; the boards are solved by touch: a few emitters fired, each piece's kind picked in the kit and
   its cell tapped until it faces the right way, 答え合わせ.)
   (2026-12-05 ユーザー「スマホでチュートリアルが操作しにくい」「クリア後のポップアップが出なくなっている」「戻るボタンが機能していない」)
   An iPhone 13 (390×844, DPR 3, touch, mobile) — and the same phone with Safari's bars shown (390×664) for the rules course. Every
   press is a touch at the element's centre (page.touchscreen.tap), never a synthetic click, and the element there must be the one meant
   (nothing lying over it).
   1. the rules course: all 8 steps — the example skipped by a tap on the board, each box solved by taps (lamps, marks, check), 「次へ」 —
      with the sizes measured: buttons ≥ 44 px, the step dots' reach ≥ 36 px (the whole width shared by 9), 「次へ」 in the lower quarter (the thumb), the board's
      lamps r ≥ 10 px, no scrolling needed
   2. the first visit: the stamp card / gift closed by a tap, ステージ1-1 from the hero, its first tip, solved by taps, the clear card
   3. every clear card: a stage, today's three — the card shows; 次へ / もう一度 / 一覧 / ランキング / ホーム;
      the top bar's ‹ on the card (stage → its list, today's → home), the browser's back on the card
   4. every screen's back: home tabs, a level, a stage (‹, browser back, edge swipe), paused, dialogs (×, back, Esc), the rules (back, ×)
   Fails → exit 1. */
const path = require('path');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const BASE_ARG = process.argv.slice(2).find(a => /^https?:/.test(a)), base = (BASE_ARG || 'http://pz.local/').replace(/\/?$/, '/');
const fs = require('fs'), ROOT = path.join(__dirname, '..', '..', '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const ONLY = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7);
const todayS = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
let n = 0, bad = 0; const res = [], errs = [];
const check = (c, what) => { n++; if (!c) { bad++; res.push('NG ' + what); } else res.push('ok ' + what); if (process.env.LIVE) console.log(res[res.length - 1]); };

async function session(vp, seed, fn) {
  const b = await chromium.launch();
  try {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'ja-JP' });
    if (!BASE_ARG) await ctx.route('**/*', r => { const u = new URL(r.request().url()); if (u.host !== 'pz.local') return r.abort(); let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
      if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' } }); });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(([s, sd]) => { if (sessionStorage.getItem('bk')) return; sessionStorage.setItem('bk', '1'); localStorage.setItem('aicoding-lang', 'ja'); if (s) localStorage.setItem('aicoding-neonmirror', JSON.stringify(s)); if (sd) localStorage.setItem('aicoding-neonmirror-rules', '{}'); }, [seed, 1]);
    await p.goto(base + 'neonmirror/?mock=1', { waitUntil: 'load' }); await p.waitForFunction(() => document.body.classList.contains('ready'));
    await fn(p, ctx);
  } finally { await b.close(); }
}
// ---- helpers (all presses are touches)
const H = p => {
  const scr = () => p.evaluate(() => document.body.dataset.screen);
  const vis = sel => p.evaluate(s => { const e = document.querySelector(s); return !!e && !e.hidden && e.getBoundingClientRect().width > 0; }, sel);
  const modal = () => p.evaluate(() => !!document.getElementById('mw') && !document.getElementById('mw').hidden || !!document.querySelector('.ssk-ov, [data-hmodal], .greveal.on'));
  const clearOn = () => p.evaluate(() => !!document.getElementById('clearOv') && !document.getElementById('clearOv').hidden && document.getElementById('clearOv').classList.contains('on'));
  const wait = async (fn, ms = 4000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await p.waitForTimeout(150); } return !!(await fn()); };
  // a touch at the centre of the first visible match; the element found there must be it (or inside it)
  const tap = async (sel, label) => {
    const r = await p.evaluate(s => { const e = [...document.querySelectorAll(s)].find(x => { const b = x.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(x).visibility !== 'hidden'; }); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, at = document.elementFromPoint(x, y); return { x, y, top: !!at && (at === e || e.contains(at)), w: b.width, h: b.height, who: at ? (at.id || at.className || at.tagName) + '' : '' }; }, sel);
    if (!r) { check(false, `${label || sel}: found`); return false; }
    if (!r.top) check(false, `${label || sel}: not covered (found ${r.who})`);
    await p.touchscreen.tap(r.x, r.y); return true;
  };
  const tapXY = (x, y) => p.touchscreen.tap(x, y);
  // a drag by touch (CDP), from (x0, y0) to (x1, y1)
  const drag = async (x0, y0, x1, y1) => { const cdp = await p.context().newCDPSession(p); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
    for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * i / 8, y: y0 + (y1 - y0) * i / 8 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await cdp.detach(); };
  const edgeSwipe = async () => { const cdp = await p.context().newCDPSession(p); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 6, y: 420 }] });
    for (let x = 20; x <= 280; x += 20) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: 422 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await cdp.detach(); };
  // solve a board by touch: two emitters fired (each answer waited for), then every piece: its kind in the kit, its cell tapped until it
  // faces the right way (／ first, ＼ on the second tap), 答え合わせ
  async function solveBox(who, ck, kitSel) {
    const q = await p.evaluate(w => { const B = eval(w), P = B.puzzle, used = new Set(); B.state.shots.forEach(x => { used.add(x.p); x.outs.forEach(o => used.add(o[0])); });
      const free = [...Array(P.NP).keys()].filter(k => !used.has(k)).slice(0, 2); return free.map(k => B.portXY(k)); }, who);
    for (const [x, y] of q) { await tapXY(x, y); await p.waitForTimeout(1250); }
    const todo = await p.evaluate(w => { const B = eval(w), P = B.puzzle, E = NeonMirrorEngine; return P.A.filter(([c, v]) => B.state.marks[c] !== v).map(([c, v]) => ({ c, k: E.kindOf(v), n: E.KIND_CODES[E.kindOf(v)].indexOf(v) + 1 })); }, who);
    for (const d of todo) {
      const kb = await p.evaluate(([sel, k]) => { const b = document.querySelector(sel + ' [data-k="' + k + '"]'); if (!b || b.classList.contains('on')) return null; const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [kitSel, d.k]);
      if (kb) { await tapXY(kb[0], kb[1]); await p.waitForTimeout(150); }
      const xy = await p.evaluate(([w, c]) => eval(w).cellXY(c), [who, d.c]);
      for (let i = 0; i < d.n; i++) { await tapXY(xy[0], xy[1]); await p.waitForTimeout(170); }
    }
    await p.waitForTimeout(200); await tap(ck, 'answer: 答え合わせ');
  }
  const solveMain = () => solveBox('NeonMirrorApp.board', '#cCheck', '#pKit');
  return { scr, vis, modal, clearOn, wait, tap, tapXY, drag, edgeSwipe, solveMain, solveBox };
};

// ================================================================ 1. the rules course, by touch, on the full screen and with Safari's bars
async function rulesCourse(vp) {
  await session(vp, { seenRule: { m: 1, b: 1, s: 1, c: 1 }, gift: 1, login: { last: todayS(), n: 1 } }, async p => {
    const h = H(p), tag = `rules ${vp.width}×${vp.height}`;
    await h.tap('#btnHelp', `${tag}: ? opens the course`);
    check(await h.wait(() => h.vis('#rulesWrap')), `${tag}: the course opens`);
    for (let i = 0; i < 9; i++) {
      await p.waitForTimeout(700);
      const m = await p.evaluate(() => { const r = s => { const e = document.querySelector(s); if (!e || e.hidden) return null; const b = e.getBoundingClientRect(); return b.width ? { x: b.left, y: b.top, w: b.width, h: b.height } : null; };
        const pr = document.querySelector('.hfr-prog').getBoundingClientRect(), col = pr.width / 9, dots = [...document.querySelectorAll('.hfr-prog [data-go]')].map(b => { const s = getComputedStyle(b, '::after'), q = b.getBoundingClientRect(); const aw = s.content && s.content !== 'none' ? parseFloat(s.width) || 0 : 0, ah = s.content && s.content !== 'none' ? parseFloat(s.height) || 0 : 0; return Math.min(Math.max(q.width, aw), col, Math.max(q.height, ah)); });
        const md = document.querySelector('.rmodal'), hd = document.querySelector('.hfr-head'), met = (window.NeonMirrorRules && document.querySelector('.hfr-board canvas')) ? null : null;
        return { page: NeonMirrorRules.page, next: r('.hfr-next'), prev: r('.hfr-prev'), x: r('.hfr-x'), board: r('.hfr-stage'), dot: Math.min(...dots), scroll: md.scrollHeight - md.clientHeight, headCut: hd.scrollHeight - hd.clientHeight, vh: innerHeight }; });
      check(m.page === i, `${tag}: step ${i + 1} shown (page ${m.page + 1})`); if (m.page !== i) await p.evaluate(j => NeonMirrorRules.open(j), i), await p.waitForTimeout(700);
      if (m.next) { check(m.next.h >= 44 && m.next.w >= 120, `${tag} step ${i + 1}: 「次へ」 ${Math.round(m.next.w)}×${Math.round(m.next.h)} (≥120×44)`); check(m.next.y > m.vh * .75, `${tag} step ${i + 1}: 「次へ」 within the thumb's reach (top ${Math.round(m.next.y)} of ${m.vh})`); }
      check(m.prev && m.prev.h >= 44, `${tag} step ${i + 1}: 「前へ」 ≥44 px`); check(m.x && m.x.w >= 36, `${tag} step ${i + 1}: × ≥36 px`);
      check(m.dot >= 36, `${tag} step ${i + 1}: a step dot's reach ${Math.round(m.dot)} px (≥36)`);
      check(m.scroll <= 1, `${tag} step ${i + 1}: no scrolling of the dialog (${m.scroll}px)`);
      const isBoard = i >= 1 && i <= 7;   // 7 boards to play (fire … one-way mirror); the finish (★) runs the hero demo
      if (isBoard) {
        check(m.board && m.board.h >= (vp.height >= 800 ? 330 : 240), `${tag} step ${i + 1}: the board ${m.board ? Math.round(m.board.h) : 0} px high (≥${vp.height >= 800 ? 330 : 240})`);
        // the example: a tap on the board hands it over at once
        const sb = await p.evaluate(() => { const b = document.querySelector('.hfr-stage').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
        await h.tapXY(sb[0], sb[1]); await p.waitForTimeout(500);
        const turn = await p.evaluate(() => document.querySelector('.hfr-mode').dataset.m === 'turn');
        check(turn, `${tag} step ${i + 1}: a tap on the example gives the board to you`);
        // the box: the lamps' size, then solved by touch (the first step: three lamps)
        const mv = await p.evaluate(() => { const L = window.NeonMirrorRules && NeonMirrorRules.live; return L ? { lr: L.b.metrics.lr, id: L.page.id } : null; });
        check(!!mv, `${tag} step ${i + 1}: the board can be read`); if (!mv) continue;
        check(mv.lr >= (vp.height >= 800 ? 12 : 10), `${tag} step ${i + 1}: lamps r ${mv.lr.toFixed(1)} px (≥${vp.height >= 800 ? 12 : 10})`);
        if (mv.id === 'fire') { for (let k = 0; k < 3; k++) { const xy = await p.evaluate(() => { const B = NeonMirrorRules.live.b, used = new Set(); B.state.shots.forEach(x => { used.add(x.p); x.outs.forEach(o => used.add(o[0])); }); let q = 1; while (used.has(q)) q++; return B.portXY(q); }); await h.tapXY(xy[0], xy[1]); await p.waitForTimeout(1300); } }
        else await h.solveBox('NeonMirrorRules.live.b', '.hfr-ck', '.hfr-kit');
        check(await h.wait(() => p.evaluate(() => (document.querySelector('.hfr-fb span') || {}).className === 'ok'), 3500), `${tag} step ${i + 1}: solved by touch (✓)`);
      }
      if (i < 8) {
        // a solved board moves on by itself after 2.4 s (checked: it does); the other steps by a touch on 「次へ」
        if (isBoard) check(await h.wait(() => p.evaluate(j => NeonMirrorRules.page === j, i + 1), 7000), `${tag} step ${i + 1}: solved → the next step by itself`);
        else { await h.tap('.hfr-next', `${tag} step ${i + 1}: 次へ`); await h.wait(() => p.evaluate(j => NeonMirrorRules.page === j, i + 1), 3000); } }
    }
    // the finish: 「ステージで遊ぶ」 starts stage 1
    await h.tap('.hfr-fin [data-act=play]', `${tag}: ステージで遊ぶ`);
    check(await h.wait(async () => (await h.scr()) === 'play' && !(await h.vis('#rulesWrap')), 3000), `${tag}: the finish's 「ステージで遊ぶ」 opens a stage`);
    await p.screenshot({ path: `/tmp/neonmirror-back-rules-${vp.height}.png` });
  });
}

// ================================================================ 2. the first visit
async function firstVisit(vp) {
  await session(vp, null, async p => {
    const h = H(p), F = `first visit ${vp.height}`;
    for (let i = 0; i < 4 && await h.modal(); i++) { await h.tap('#mBody .mact .btn.go, #mBody .btn.go', `${F}: the gift / stamp card’s button`); await p.waitForTimeout(1300); }
    check(!(await h.modal()), `${F}: the welcome cards close by a tap`);
    await h.tap('#heroGo', `${F}: はじめる`); check(await h.wait(async () => (await h.scr()) === 'play'), `${F}: the hero opens stage 1-1`);
    if (await h.wait(() => h.modal(), 1500)) { await p.waitForTimeout(600); await h.tap('#rcOk', `${F}: the technique card’s OK`); await p.waitForTimeout(600); }
    check(await h.wait(() => p.evaluate(() => document.getElementById('pToast').classList.contains('on')), 3000), `${F}: the first tip shows over the board`);
    const tipBox = await p.evaluate(() => { const t = document.getElementById('pToast').getBoundingClientRect(), b = NeonMirrorApp.board, P = b.puzzle; let over = 0; for (let k = 0; k < P.NP; k++) { const [x, y] = b.portXY(k); if (x > t.left - 10 && x < t.right + 10 && y > t.top - 10 && y < t.bottom + 10) over++; } return over; });
    check(tipBox === 0, `${F}: the tip covers no lamp (${tipBox})`);
    await h.solveMain();
    check(await h.wait(() => h.clearOn(), 6000), `${F}: stage 1-1 solved by touch → the clear card`);
  });
}

// ================================================================ 3 + 4. clear cards and every way back
const SEEDED = (() => { const st = {}; for (let l = 1; l <= 4; l++) for (let s = 1; s <= 30; s++) if (!(l === 4 && s > 20)) st[l + '-' + s] = { s: 3, t: 9000, r: 9 }; return { st, seenRule: { m: 1, b: 1, s: 1, c: 1 }, gift: 1, auto: false, login: { last: todayS(), n: 1 }, tab: 'daily' }; })();
async function clearsAndBacks() {
  await session({ width: 390, height: 844 }, SEEDED, async p => {
    const h = H(p);
    const toHome = async () => { for (let i = 0; i < 4 && (await h.scr()) !== 'home'; i++) { await p.goBack(); await p.waitForTimeout(500); } };
    // ---- a stage: the list → a level → a stage, solved by touch
    await h.tap('#tabs button[data-t="stages"]', 'tab ステージ'); await p.waitForTimeout(400);
    await h.tap('#lvGrid .lv', 'LEVEL 1'); check(await h.wait(async () => (await h.scr()) === 'level'), 'a LEVEL opens');
    await h.tap('#stGrid .stt', 'stage 1'); check(await h.wait(async () => (await h.scr()) === 'play'), 'a stage opens');
    await p.waitForTimeout(600); await h.solveMain();
    check(await h.wait(() => h.clearOn(), 6000), 'stage: the clear card');
    await h.tap('#cHomeL', 'clear: ホーム'); check(await h.wait(async () => (await h.scr()) === 'home' && !(await h.clearOn())), 'clear: ホーム → home');   // (2026-12-09: 「もう一度」は「ホーム」に)
    await h.tap('#tabs button[data-t="stages"]', 'tab ステージ'); await p.waitForTimeout(400); await h.tap('#lvGrid .lv', 'LEVEL 1'); await h.wait(async () => (await h.scr()) === 'level');
    await h.tap('#stGrid .stt', 'stage 1 again'); check(await h.wait(async () => (await h.scr()) === 'play' && await p.evaluate(() => NeonMirrorApp.G && !NeonMirrorApp.G.done && NeonMirrorApp.G.s === 0)), 'the same stage again from the list');
    await p.waitForTimeout(500); await h.solveMain(); check(await h.wait(() => h.clearOn(), 6000), 'stage again: the clear card');
    await h.tap('#cNext', 'clear: 次へ'); check(await h.wait(() => p.evaluate(() => NeonMirrorApp.G && NeonMirrorApp.G.s === 1 && !NeonMirrorApp.G.done)), 'clear: 次へ → the next stage');
    await p.waitForTimeout(500); await h.solveMain(); check(await h.wait(() => h.clearOn(), 6000), 'next stage: the clear card');
    await h.tap('#cList', 'clear: ステージ一覧'); check(await h.wait(async () => (await h.scr()) === 'level'), 'clear: 一覧 → the level\'s stages');
    // the top bar's ‹ on the clear card
    await h.tap('#stGrid .stt', 'stage 1 again'); await p.waitForTimeout(700); await h.solveMain(); check(await h.wait(() => h.clearOn(), 6000), 'stage: the clear card (for ‹)');
    await h.tap('#pBack', 'clear card: the top bar ‹'); check(await h.wait(async () => (await h.scr()) === 'level' && !(await h.clearOn())), 'clear card: ‹ → the level\'s stages (the card goes)');
    await p.waitForTimeout(700);   // (the list scrolls its next stage into view just after it opens)
    await h.tap('#lvBack', 'level: ‹'); check(await h.wait(async () => (await h.scr()) === 'home'), 'then ‹ → home');
    // the browser's back on the clear card
    check(await p.evaluate(() => !document.querySelector('.tabp[data-p="stages"]').hidden), 'home after ‹ ‹: still on the ステージ tab');
    await h.tap('#lvGrid .lv', 'LEVEL 1'); check(await h.wait(async () => (await h.scr()) === 'level'), 'LEVEL 1 opens again'); await p.waitForTimeout(700); await h.tap('#stGrid .stt', 'stage 1'); await h.wait(async () => (await h.scr()) === 'play'); await p.waitForTimeout(700); await h.solveMain(); check(await h.wait(() => h.clearOn(), 6000), 'stage: the clear card (for back)');
    await p.goBack(); check(await h.wait(async () => (await h.scr()) === 'level' && !(await h.clearOn())), 'clear card: the browser\'s back → the stages, the card gone');
    await p.goBack(); check(await h.wait(async () => (await h.scr()) === 'home'), 'the browser\'s back → home');
    // the last stage of a level: LEVEL COMPLETE, then ホーム-less buttons still work
    await p.evaluate(() => NeonMirrorApp.play(3, 29)); await p.waitForTimeout(700);
    await h.solveMain(); check(await h.wait(() => h.clearOn(), 6000), 'stage 4-30: the clear card');
    await h.tap('#pBack', 'clear card ‹'); check(await h.wait(async () => (await h.scr()) !== 'play' && !(await h.clearOn())), 'clear card (opened by a link): ‹ leaves the stage');
    await toHome();
    // ---- today's three
    await h.tap('#tabs button[data-t="daily"]', 'tab ホーム'); await p.waitForTimeout(500);
    for (const k of ['e', 'm', 'h']) {
      await h.tap(`#dailyP .dcard[data-k="${k}"]`, `today ${k}`); check(await h.wait(async () => (await h.scr()) === 'play'), `today ${k}: opens`);
      await p.waitForTimeout(700); await h.solveMain(); check(await h.wait(() => h.clearOn(), 6000), `today ${k}: the clear card`);
      if (k === 'e') { await h.tap('#cNext', 'today: next tier'); check(await h.wait(() => p.evaluate(() => NeonMirrorApp.G && NeonMirrorApp.G.tier === 'm' && !NeonMirrorApp.G.done)), 'today かんたん: 「ふつう ▶」 opens ふつう'); await p.waitForTimeout(600); await h.solveMain(); check(await h.wait(() => h.clearOn(), 6000), 'today ふつう (from the card): the clear card');
        await h.tap('#cRank', 'today: ランキング'); check(await h.wait(() => h.modal()), 'today: ランキング opens'); await h.tap('#mX', 'ranking ×'); await h.wait(async () => !(await h.modal()));
        check((await h.scr()) === 'play', 'today: the ranking closed, still on the puzzle'); }
      if (k === 'm') { await h.tap('#cHomeL', 'today: ホーム'); check(await h.wait(async () => (await h.scr()) === 'home' && !(await h.clearOn())), 'today ふつう: ホーム → home');
        await h.tap(`#dailyP .dcard[data-k="m"]`, 'today m again'); check(await h.wait(() => p.evaluate(() => NeonMirrorApp.G && NeonMirrorApp.G.tier === 'm' && !NeonMirrorApp.G.done)), 'today ふつう: again from home'); await p.waitForTimeout(600); await h.solveMain(); check(await h.wait(() => h.clearOn(), 6000), 'today ふつう again: the clear card'); }
      if (k === 'h') { await h.tap('#cHome', 'today むずかしい: ホーム'); check(await h.wait(async () => (await h.scr()) === 'home'), 'today むずかしい: ホーム → home'); continue; }
      await h.tap('#pBack', `today ${k}: ‹ on the clear card`); check(await h.wait(async () => (await h.scr()) === 'home' && !(await h.clearOn())), `today ${k}: ‹ on the clear card → home`);
      await h.tap('#tabs button[data-t="daily"]', 'tab ホーム'); await p.waitForTimeout(400);
    }
    // ---- every screen's back
    await h.tap('#tabs button[data-t="stages"]', 'tab ステージ'); await p.waitForTimeout(300);
    await h.tap('#lvGrid .lv', 'LEVEL 1'); await h.wait(async () => (await h.scr()) === 'level');
    await h.tap('#stGrid .stt', 'stage'); await h.wait(async () => (await h.scr()) === 'play'); await p.waitForTimeout(400);
    await h.tap('#pBack', 'play ‹'); check(await h.wait(async () => (await h.scr()) === 'level'), 'play ‹ → level');
    await h.tap('#stGrid .stt', 'stage'); await p.waitForTimeout(500); await p.goBack(); check(await h.wait(async () => (await h.scr()) === 'level'), 'browser back: play → level');
    await h.tap('#stGrid .stt', 'stage'); await p.waitForTimeout(500); await h.tap('#pPause', 'pause'); check(await h.wait(() => h.vis('#pauseOv')), 'pause shows');
    await h.tap('#pBack', 'paused: ‹'); check(await h.wait(async () => (await h.scr()) === 'level'), 'paused: ‹ → level');
    await h.tap('#stGrid .stt', 'stage'); await p.waitForTimeout(500); check(!(await h.vis('#pauseOv')), 'a stage after leaving paused is not paused');
    await h.edgeSwipe(); check(await h.wait(async () => (await h.scr()) === 'level'), 'edge swipe: play → level');
    await p.goBack(); check(await h.wait(async () => (await h.scr()) === 'home'), 'browser back: level → home');
    await h.tap('#lvGrid .lv', 'LEVEL 1'); await p.waitForTimeout(400); await h.edgeSwipe(); check(await h.wait(async () => (await h.scr()) === 'home'), 'edge swipe: level → home');
    for (const [sel, name] of [['#btnSet', 'settings'], ['#btnAch', 'achievements']]) {
      await h.tap(sel, name); check(await h.wait(() => h.modal()), name + ' opens');
      await h.tap('#mX', name + ' ×'); check(await h.wait(async () => !(await h.modal())), name + ' × closes');
      await h.tap(sel, name); await p.waitForTimeout(300); await p.goBack(); check(await h.wait(async () => !(await h.modal()) && (await h.scr()) === 'home'), name + ' back closes (the screen stays)');
      await h.tap(sel, name); await p.waitForTimeout(300); await p.keyboard.press('Escape'); check(await h.wait(async () => !(await h.modal())), name + ' Esc closes');
    }
    await h.tap('#tabs button[data-t="me"]', 'tab マイページ'); await p.waitForTimeout(300);
    for (const k of ['ga', 'zk', 'rk']) { await h.tap(`#meP [data-me="${k}"]`, `my page ${k}`); check(await h.wait(() => h.modal()), `my page ${k} opens`); await p.goBack(); check(await h.wait(async () => !(await h.modal())), `my page ${k}: back closes`); }
    await h.tap('#tabs button[data-t="daily"]', 'tab ホーム'); await p.waitForTimeout(300);
    await h.tap('#btnHelp', 'rules'); check(await h.wait(() => h.vis('#rulesWrap')), 'rules open');
    await p.goBack(); check(await h.wait(() => p.evaluate(() => { const w = document.getElementById('rulesWrap'); return !!w && w.hidden && document.body.dataset.screen === 'home'; })), 'rules: back closes, the screen stays (at ' + p.url() + ')');
    await h.tap('#btnHelp', 'rules'); await p.waitForTimeout(500); await h.tap('.hfr-x', 'rules ×'); check(await h.wait(() => p.evaluate(() => { const w = document.getElementById('rulesWrap'); return !!w && w.hidden; })), 'rules: × closes');
    for (const t of ['daily', 'stages', 'rec', 'me']) { await h.tap(`#tabs button[data-t="${t}"]`, 'tab ' + t); check(await h.wait(() => p.evaluate(t => !(document.querySelector(`.tabp[data-p="${t}"]`) || {}).hidden, t)), 'tab ' + t); }
    await p.goBack(); check(await h.wait(() => p.evaluate(() => document.body.dataset.screen === 'home' && !(document.querySelector('.tabp[data-p="daily"]') || {}).hidden)), 'home: back on another tab → ホーム tab');
  });
}

(async () => {
  if (!ONLY || ONLY === 'rules') { await rulesCourse({ width: 390, height: 844 }); await rulesCourse({ width: 390, height: 664 }); }
  if (!ONLY || ONLY === 'first') { await firstVisit({ width: 390, height: 844 }); await firstVisit({ width: 390, height: 664 }); }
  if (!ONLY || ONLY === 'clear') await clearsAndBacks();
  res.forEach(x => console.log('  ' + x));
  errs.forEach(e => console.log('  JS ' + e));
  console.log(`back: ${n} checks, ${bad} failed, ${errs.length} script errors`);
  process.exit(bad || errs.length ? 1 : 0);
})();
