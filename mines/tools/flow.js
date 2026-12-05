#!/usr/bin/env node
/* キノコスイーパー — the flow test with real taps (COMMON 追記 2026-12-05): an iPhone-like page (390×844, DPR 3, touch); every tap is a
   touch at the cell's place on the screen (a long-press for a flag: touch down, hold 0.6 s, up), never a call into the game.
   1. the rules course, every page: skip the example by touching the board, then do the page's task by taps, and go on with 「次へ」
   2. a lesson the same way
   3. a stage solved by taps → the clear card appears → the header ‹ works (to the chapter) ; again → 「次へ」 opens the next stage ;
      a daily solved → the clear card → the header ‹ goes home
   4. a mushroom tapped → the burst card → the header ‹ works
   node mines/tools/flow.js */
const path = require('path');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
(async () => {
  const srv = await require('./serve.js')(0), base = 'http://localhost:' + srv.address().port + '/';   // a free port (other checks run beside)
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await ctx.route(u => !/localhost/.test(u.toString()), r => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(150000);
  const cdp = await ctx.newCDPSession(p);
  const bad = [], errs = []; let n = 0, retries = 0; p.on('pageerror', e => errs.push(e.message));
  const ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } };
  await p.addInitScript(() => { if (sessionStorage.getItem('fl')) return; sessionStorage.setItem('fl', 1); localStorage.setItem('aicoding-lang', 'ja');
    const d = new Date(), q = x => String(x).padStart(2, '0'); localStorage.setItem('aicoding-mines', JSON.stringify({ st: {}, seenTech: { 2: 1, 3: 1, 4: 1 }, login: { last: `${d.getFullYear()}-${q(d.getMonth() + 1)}-${q(d.getDate())}`, n: 1 }, gift: 1, migSeen: 1, auto: false })); });
  await p.goto(base + 'index.html', { waitUntil: 'commit' });
  await p.goto(base + 'mines/?mock=1', { waitUntil: 'commit' }); await p.waitForFunction(() => document.body && document.body.classList.contains('ready'));
  const touch = async (x, y, hold) => { const pt = [{ x, y }]; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt }); await p.waitForTimeout(hold ? 650 : 80); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(hold ? 200 : 90); };
  const tapSel = async sel => { const r = await p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const q = e.getBoundingClientRect(); return q.width ? [q.left + q.width / 2, q.top + q.height / 2] : null; }, sel); if (!r) return false; await touch(r[0], r[1]); return true; };
  // where a cell is on the screen, for the board `which` ('game' = the play board, 'course' = the rules course board)
  const cellXY = (which, i) => p.evaluate(([w, i]) => { const B = w === 'game' ? MinesApp.board : MinesRules.live.b, cv = w === 'game' ? document.querySelector('#play canvas') : document.querySelector('#rulesWrap canvas'); const host = cv.parentNode.getBoundingClientRect(), r = B.cellRect(i); return [host.left + r.x + r.s / 2, host.top + r.y + r.s / 2]; }, [which, i]);
  const tapCell = async (which, i, hold) => { const [x, y] = await cellXY(which, i); await touch(x, y, hold); };
  // solve a board by taps: the solver's order from the current state; safe cells tapped, mushrooms long-pressed (flags) when asked
  const solveByTaps = async (which, withFlags) => {
    for (let guard = 0; guard < 400; guard++) {
      const s = await p.evaluate(w => { const B = w === 'game' ? MinesApp.board : MinesRules.live.b, P = B.puzzle, st = B.state, E = MinesEngine;
        if (E.solved(P, st)) return null; const K = E.knowFrom(P, st.open); for (let i = 0; i < P.N; i++) if (st.flag[i] && P.mines[i]) K[i] = 2;
        if (!st.opened) return { safe: [P.s], mines: [] }; const q = E.step(P, K, { maxTech: 4 }); return q ? { safe: q.safe.filter(i => !st.open[i]), mines: q.mines.filter(i => !st.flag[i]) } : { safe: [], mines: [] }; }, which);
      if (!s) return true; if (!s.safe.length && !s.mines.length) return false;
      if (withFlags) for (const i of s.mines) await tapCell(which, i, true);
      else if (!s.safe.length) { for (const i of s.mines) await tapCell(which, i, true); continue; }
      for (const i of s.safe) { await tapCell(which, i); await p.waitForTimeout(60); }
      await p.waitForTimeout(250);
    }
    return false;
  };
  const vis = sel => p.evaluate(s => { const e = document.querySelector(s); return !!e && !e.hidden && !e.closest('[hidden]') && e.getBoundingClientRect().width > 0; }, sel);
  const scr = () => p.evaluate(() => document.body.dataset.screen);

  // 1 + 2. the rules course and a lesson, every page by taps
  for (const which of ['rules', 'lesson']) {
    await p.evaluate(w => w === 'rules' ? MinesApp.openRules(0) : MinesRules.lesson('p1'), which); await p.waitForFunction(() => !document.getElementById('rulesWrap').hidden && MinesRules.pages && MinesRules.pages.length);
    const pages = await p.evaluate(() => MinesRules.pages.map(x => ({ id: x.id, kind: x.kind || '' })));
    for (let k = 0; k < pages.length; k++) {
      const P = pages[k]; await p.waitForFunction(k => MinesRules.page === k, k, { timeout: 20000 }).catch(() => {});
      { const pg = await p.evaluate(() => MinesRules.page); ok(pg === k, `${which}: on page ${k + 1} (is on ${pg + 1})`); if (pg !== k) k = pg; }
      if (!P.kind) { if (k < pages.length - 1) { ok(await tapSel('#rulesWrap .hfr-next'), `${which} p${k + 1}: 「次へ」 by tap`); } continue; }
      await p.waitForFunction(() => MinesRules.live && MinesRules.live.b && MinesRules.live.b.puzzle, null, { timeout: 20000 });
      await p.waitForTimeout(700);
      // skip the example: touch the board's shield
      if (await vis('#rulesWrap .hfr-shield')) await tapSel('#rulesWrap .hfr-shield');
      await p.waitForFunction(() => document.querySelector('#rulesWrap .hfr-mode').dataset.m === 'turn' || document.querySelector('#rulesWrap .hfr-mode').hidden, null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(400);
      if (P.kind === 'start') await tapCell('course', await p.evaluate(() => MinesRules.live.P.s));
      else if (P.kind === 'chord') { const c = await p.evaluate(() => { const Pz = MinesRules.live.P, st = MinesRules.live.b.state; for (let i = 0; i < Pz.N; i++) { if (!st.open[i] || !Pz.num[i]) continue; let f = 0, h = 0; for (const j of Pz.nb[i]) { if (st.flag[j]) f++; else if (!st.open[j]) h++; } if (f === Pz.num[i] && h) return i; } return -1; }); ok(c >= 0, `${which} p${k + 1}: a number to open around`); if (c >= 0) await tapCell('course', c); }
      else if (P.kind === 'solve') await solveByTaps('course', false);
      else { const tg = await p.evaluate(() => { const L = MinesRules.live, Pz = L.P, st = L.b.state, E = MinesEngine, K = E.knowFrom(Pz, st.open); for (let i = 0; i < Pz.N; i++) if (st.flag[i] && Pz.mines[i]) K[i] = 2; const f = E.forced(Pz, K, true); return f; });
        for (const i of tg.mines) await tapCell('course', i, true); for (const i of tg.safe) await tapCell('course', i); }
      const winOf = () => p.waitForFunction(k => MinesRules.page !== k || (document.querySelector('#rulesWrap .hfr-fb .ok')), k, { timeout: 8000 }).then(() => true).catch(() => false);
      let won = await winOf();
      if (!won) { const st = await p.evaluate(() => { const L = MinesRules.live; return L ? { opened: L.b.state.opened, flags: [...L.b.state.flag].filter(Boolean).length, mode: document.querySelector('#rulesWrap .hfr-mode').dataset.m, fb: document.querySelector('#rulesWrap .hfr-fb').textContent } : null; });
        console.log(`   ${which} p${k + 1}: not done after the taps, state ${JSON.stringify(st)} — a second try (as a person would)`); retries++;
        const tg = await p.evaluate(() => { const L = MinesRules.live, Pz = L.P, st = L.b.state, E = MinesEngine; if (!st.opened && L.page.kind === 'start') return { safe: [Pz.s], mines: [] }; const K = E.knowFrom(Pz, st.open); for (let i = 0; i < Pz.N; i++) if (st.flag[i] && Pz.mines[i]) K[i] = 2; const f = E.forced(Pz, K, true); return { safe: f.safe.filter(i => !st.open[i]), mines: f.mines.filter(i => !st.flag[i]) }; });
        for (const i of tg.mines) await tapCell('course', i, true); for (const i of tg.safe) await tapCell('course', i); won = await winOf(); }
      ok(won, `${which} p${k + 1} (${P.id}): the task done by taps`);
      if (await p.evaluate(k => MinesRules.page === k, k)) await tapSel('#rulesWrap .hfr-next');
    }
    ok(await p.evaluate(() => /_finish|_lfin/.test(MinesRules.pages[MinesRules.page].id)), `${which}: reached the last page`);
    await tapSel('#rulesWrap .hfr-x'); await p.waitForTimeout(800); ok(!(await vis('#rulesWrap')), `${which}: ✕ closes`);
  }
  // 3. a stage by taps → the clear card → header ‹ ; 「次へ」
  for (const how of ['back', 'next']) {
    await p.evaluate(() => { MinesApp.show('home'); document.querySelector('#tabs button[data-t="stages"]').click(); document.querySelector('#lvGrid .lv').click(); }); await p.waitForTimeout(800);
    await tapSel('#stGrid .stt:not(.lock)'); await p.waitForTimeout(900); ok(await scr() === 'play', `stage (${how}): play opened by tap`);
    ok(await solveByTaps('game', false), `stage (${how}): solved by taps`);
    const card = await p.waitForFunction(() => !document.getElementById('clearOv').hidden, null, { timeout: 15000 }).then(() => true).catch(() => false);
    ok(card, `stage (${how}): the clear card appears`);
    await p.waitForTimeout(600);
    if (how === 'back') { ok(await tapSel('#pBack'), 'clear card: header ‹ visible'); await p.waitForTimeout(900); ok(await scr() === 'level', `clear card: header ‹ → the chapter (${await scr()})`); }
    else { ok(await tapSel('#cNext'), 'clear card: 「次へ」'); await p.waitForTimeout(1200); ok(await scr() === 'play' && await p.evaluate(() => MinesApp.G && MinesApp.G.s === 1), 'clear card: 「次へ」 → the next stage'); }
  }
  // the daily (easy) by taps → the clear card → header ‹ → home
  await p.evaluate(() => { MinesApp.show('home'); document.querySelector('#tabs button[data-t="daily"]').click(); }); await p.waitForTimeout(600);
  await p.waitForFunction(() => !document.querySelector('#dailyP .dcard[data-k="e"] .dart.wait'), null, { timeout: 60000 }).catch(() => {});
  await tapSel('#dailyP .dcard[data-k="e"]'); await p.waitForTimeout(1000); ok(await scr() === 'play', 'daily: opened by tap');
  ok(await solveByTaps('game', false), 'daily: solved by taps');
  ok(await p.waitForFunction(() => !document.getElementById('clearOv').hidden, null, { timeout: 15000 }).then(() => true).catch(() => false), 'daily: the clear card appears');
  await p.waitForTimeout(600); await tapSel('#pBack'); await p.waitForTimeout(900); ok(await scr() === 'home', `daily clear: header ‹ → home (${await scr()})`);
  // 4. a mushroom → the burst card → header ‹
  await p.evaluate(() => MinesApp.play(0, 2)); await p.waitForTimeout(1800);   // (the screen slides in: tap once it has settled)
  if (process.env.FLOWSHOT) await p.screenshot({ path: '/tmp/mf/flow-burst.png' });
  for (let k = 0; k < 3 && !(await p.evaluate(() => MinesApp.board.state.opened)); k++) { await tapCell('game', await p.evaluate(() => MinesApp.board.puzzle.s)); await p.waitForTimeout(900); }
  await tapCell('game', await p.evaluate(() => { const B = MinesApp.board, P = B.puzzle; for (let i = 0; i < P.N; i++) if (P.mines[i] && !B.state.flag[i]) return i; }));
  ok(await p.waitForFunction(() => { const e = document.getElementById('pFail'); return e && !e.hidden && e.classList.contains('on'); }, null, { timeout: 8000 }).then(() => true).catch(async () => { console.log('   burst state', await p.evaluate(() => JSON.stringify({ dead: MinesApp.board.dead, boom: MinesApp.board.state.boom, opened: MinesApp.board.state.opened, pf: document.getElementById('pFail') && document.getElementById('pFail').className }))); return false; }), 'burst: the card appears');
  await tapSel('#pBack'); await p.waitForTimeout(900); ok(await scr() !== 'play', `burst: header ‹ leaves the stage (${await scr()})`);
  ok(/\/mines\//.test(await p.evaluate(() => location.pathname)), 'still in the game');
  console.log(`flow: ${n} checks, ${bad.length} problems, ${errs.length} errors, ${retries} second tries`); errs.slice(0, 10).forEach(x => console.log('  JS ' + x));
  await b.close(); srv.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
