#!/usr/bin/env node
/* すうじループ — LEVEL 1 「ちいさな輪」 in front (2026-12-06 ユーザー「入門をLEVEL1にする」): a save from before keeps every record.
   node slither/tools/migrate.js [baseURL]      (iPhone-like: 390×844, DPR 3, touch; and a PC 1366×768 for the board sizes)
   1 an old save (no lvv, no pv): stage records, the half-done board, the 「つづきから」 place → after the first start the same stages (now
     one LEVEL up) show the same ★ and clears; lvv = 2, pv = 3; (2026-12-07 every puzzle made anew) the best times of the puzzles
     before are no longer read and the half-done board is dropped; a new clear keeps its time in b; a second start moves nothing
   2 a history entry from before (a level named by its old place) opens the level it meant
   3 a new player: LEVEL 1 is 「ちいさな輪」 (5×4 / 6×4), LEVEL 1 and 2 open, LEVEL 3 locked; the last stage's 次へ goes to LEVEL 2-1
   4 the board's cell: 5×4 / 6×4 never larger than a 5×5 board's (the cap), on the iPhone and the PC
   5 today's かんたん: 12/06 a 5×5, 12/07 and 12/08 a 5×4 and a 6×4 (and ふつう unchanged) */
const path = require('path');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const base = (process.argv.slice(2).find(a => /^https?:/.test(a)) || 'http://127.0.0.1:8801/').replace(/\/?$/, '/');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };
const today = (d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date());
// the old save: LEVEL 1 (now 2) stages 1–3, LEVEL 5 (now 6) stage 7, LEVEL 20 (now 21) stage 30; 「つづきから」 LEVEL 1-6; a half-done board on LEVEL 1-4
const OLD = { gift: 1, migSeen: 1, login: { last: today, n: 1 }, auto: false, seenRule: { c: 1, t: 1 }, name: '', hints: 7, tot: 5, op: 0,
  st: { '1-1': { s: 3, t: 41000 }, '1-2': { s: 2, t: 90500 }, '1-3': { s: 1, t: 123400 }, '5-7': { s: 3, t: 300000 }, '20-30': { s: 2, t: 900000 } },
  last: [0, 5], cur: { k: 's:0-3', m: '', ms: 12345 } };

(async () => {
  const b = await chromium.launch();
  // ---- 1, 2
  {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }), p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    // the half-done board: three lines of LEVEL 1-4's (now 2-4's) answer
    await p.goto(base + 'slither/?nofreeze&mock=1', { waitUntil: 'networkidle' });
    const m = await p.evaluate(async () => { const S = await (await fetch('stages.json?v=' + window.SLIT_STAGES_V)).json(), J = S.levels.find(L => !L.intro).s[3], P = SlitherEngine.parse(J), sol = SlitherEngine.solution(P); let n = 0; return Array.from(sol).map(v => (v && n++ < 3) ? 1 : 0).join(''); });
    OLD.cur.m = m;
    await p.evaluate(o => { localStorage.clear(); localStorage.setItem('aicoding-lang', 'ja'); localStorage.setItem('aicoding-slither', JSON.stringify(o)); }, OLD);
    await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(900);
    const D = await p.evaluate(() => JSON.parse(localStorage.getItem('aicoding-slither')));
    ok(D.lvv === 2, '1 lvv = 2 after the first start');
    ok(JSON.stringify(D.st) === JSON.stringify(OLD.st), '1 the stage records are untouched (same keys, same ★ and times)');
    ok(JSON.stringify(D.last) === '[1,5]', '1 「つづきから」 → LEVEL 2-6 (' + JSON.stringify(D.last) + ')');
    ok(D.pv === 3 && !D.cur, '1 pv = 3, the half-done board dropped (the puzzles are new)');
    // what the screens show
    const lv = async l => { await p.evaluate(() => { const m = document.getElementById('mw'); if (m && !m.hidden) document.getElementById('mX').click(); }); await p.waitForTimeout(300);
      await p.evaluate(() => { const t = document.querySelector('#tabs button[data-t="stages"]'); if (t) t.click(); }); await p.waitForTimeout(350);
      await p.evaluate(l => { const b = document.querySelector(`#lvGrid .lv[data-l="${l}"]`); b.scrollIntoView({ block: 'center' }); }, l); await p.waitForTimeout(200); await p.tap(`#lvGrid .lv[data-l="${l}"]`); await p.waitForTimeout(600);
      return p.evaluate(() => ({ title: document.getElementById('lvTitle').textContent, tiles: [...document.querySelectorAll('#stGrid .stt')].map(b => { const e = b.querySelector('.sst'); return e && e.firstChild && e.firstChild.nodeType === 3 ? e.firstChild.textContent : ''; }) })); };
    let s = await lv(1);
    ok(/LEVEL 2/.test(s.title) && /3\/30/.test(s.title) && /★ 6\/90/.test(s.title), '1 LEVEL 2 (was 1): 3/30, ★ 6 (' + s.title + ')');
    ok(s.tiles[0].startsWith('★★★') && s.tiles[1].startsWith('★★') && !s.tiles[1].startsWith('★★★') && s.tiles[2].startsWith('★') && !s.tiles[3], '1 LEVEL 2 stages 1–3: ★3 ★2 ★1, stage 4 not cleared (' + s.tiles.slice(0, 4).map(x => x.replace(/<[^>]+>/g, '')).join(' | ') + ')');
    await p.evaluate(() => history.back()); await p.waitForTimeout(500);
    s = await lv(5); ok(/LEVEL 6/.test(s.title) && /1\/30/.test(s.title) && s.tiles[6].startsWith('★★★'), '1 LEVEL 6 (was 5): stage 7 ★3 (' + s.title + ')');
    await p.evaluate(() => history.back()); await p.waitForTimeout(500);
    s = await lv(0); ok(/LEVEL 1/.test(s.title) && /0\/15/.test(s.title), '1 LEVEL 1 「ちいさな輪」: 0/15 (' + s.title + ')');
    await p.evaluate(() => history.back()); await p.waitForTimeout(500);
    // the best time on the stage's clear card is the old one: LEVEL 2-1 = 0:41.0
    await p.evaluate(() => SlitherApp.play(1, 3)); await p.waitForTimeout(1000);
    ok(await p.evaluate(() => SlitherApp.board.marks.filter(v => v === 1).length) === 0, '1 LEVEL 2-4: starts empty (no half-done board of the puzzle before)');
    // a stage cleared before (LEVEL 2-1, ★3 in 41.0 s): solved again — the card's best is the new time, not 0:41.0; ★ stays 3
    await p.evaluate(() => SlitherApp.play(1, 0)); await p.waitForTimeout(900);
    await p.evaluate(() => { const B = SlitherApp.board, sol = SlitherEngine.solution(B.puzzle), es = []; sol.forEach((v, e) => { if (v) es.push(e); }); B.set(es.map(e => [e, 1])); });
    await p.waitForSelector('#clearOv.on', { timeout: 6000 }).catch(() => {}); await p.waitForTimeout(500);
    const cd = await p.evaluate(() => ({ txt: document.getElementById('clearOv').textContent, r: SlitherApp.DB.st['1-1'] }));
    ok(cd.r && cd.r.s === 3 && cd.r.t === 41000 && cd.r.b > 0 && cd.r.b < 41000 && !/0:41\.0/.test(cd.txt), '1 LEVEL 2-1 again: ★3 kept, the old best (0:41.0) not shown, the new time in b (' + JSON.stringify(cd.r) + ')');
    await p.evaluate(() => SlitherApp.closeClear());
    // a second start moves nothing
    await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(800);
    const D2 = await p.evaluate(() => JSON.parse(localStorage.getItem('aicoding-slither')));
    ok(D2.lvv === 2 && JSON.stringify(D2.last) === JSON.stringify(await p.evaluate(() => SlitherApp.DB.last)) && D2.last[0] === 1, '1 a second start: nothing moved again (' + JSON.stringify(D2.last) + ')');
    ok(Object.keys(OLD.st).every(k => D2.st[k] && D2.st[k].s === OLD.st[k].s && D2.st[k].t === OLD.st[k].t) && D2.pv === 3, '1 a second start: the clears and ★ the same, nothing moved');
    // the home's 「つづきから」 hero names LEVEL 2
    ok(await p.evaluate(() => /LEVEL 2/.test(document.querySelector('#hero, .hero') ? document.querySelector('#hero, .hero').textContent : document.body.textContent)), '1 home: つづきから in LEVEL 2');
    // 2 an entry from before: { scr: 'level', l: 0 } meant the LEVEL 1 of then = LEVEL 2 now
    await p.evaluate(() => { history.pushState({ scr: 'level', l: 0 }, ''); history.pushState({ scr: 'home' }, ''); }); await p.evaluate(() => history.back()); await p.waitForTimeout(700);
    ok(await p.evaluate(() => document.body.dataset.screen === 'level' && /LEVEL 2/.test(document.getElementById('lvTitle').textContent)), '2 an old entry for LEVEL 1 opens LEVEL 2 (the same level)');
    ok(!errs.length, '1–2 no page errors (' + errs.slice(0, 2).join(' / ') + ')');
    await ctx.close();
  }
  // ---- 3, 4, 5
  for (const [name, phone] of [['iPhone', true], ['PC', false]]) {
    const ctx = await b.newContext(phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 768 } }), p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(t => { if (sessionStorage.getItem('i')) return; sessionStorage.setItem('i', 1); localStorage.setItem('aicoding-lang', 'ja');
      localStorage.setItem('aicoding-slither', JSON.stringify({ gift: 1, migSeen: 1, login: { last: t, n: 1 }, auto: false, seenRule: { c: 1, t: 1 }, name: '' })); }, today);
    await p.goto(base + 'slither/?nofreeze&mock=1', { waitUntil: 'networkidle' }); await p.waitForTimeout(900);
    await p.evaluate(() => { const m = document.getElementById('mw'); if (m && !m.hidden) document.getElementById('mX').click(); });
    if (phone) {
      const v = await p.evaluate(() => ({ lvv: JSON.parse(localStorage.getItem('aicoding-slither')).lvv, last: SlitherApp.DB.last }));
      ok(v.lvv === 2, `3 ${name} a new player's save is lvv 2 from the start`);
      const L = await p.evaluate(() => { document.querySelector('#tabs button[data-t="stages"]').click(); return [...document.querySelectorAll('#lvGrid .lv')].slice(0, 3).map(b => ({ l: b.dataset.l, lock: b.classList.contains('lock') || b.classList.contains('locked'), txt: b.textContent.replace(/\s+/g, ' ').slice(0, 40) })); });
      ok(L[0] && /ちいさな輪/.test(L[0].txt) && /6×4/.test(L[0].txt), `3 ${name} LEVEL 1 is ちいさな輪 (${L[0] && L[0].txt})`);
      ok(L[0] && !L[0].lock && L[1] && !L[1].lock && L[2] && L[2].lock, `3 ${name} LEVEL 1 and 2 open, LEVEL 3 locked (${JSON.stringify(L.map(x => x.lock))})`);
      // the last stage of LEVEL 1 → 次へ → the intermission → LEVEL 2-1
      await p.evaluate(() => { for (let s = 1; s <= 14; s++) SlitherApp.DB.st['0-' + s] = { s: 3, t: 30000 }; SlitherApp.play(0, 14); }); await p.waitForTimeout(900);
      await p.evaluate(() => { const B = SlitherApp.board, sol = SlitherEngine.solution(B.puzzle), es = []; sol.forEach((v, e) => { if (v) es.push(e); }); B.set(es.map(e => [e, 1])); });
      await p.waitForSelector('#clearOv.on', { timeout: 6000 }).catch(() => {}); await p.waitForTimeout(600);
      ok(await p.evaluate(() => /LEVEL 1 COMPLETE/.test(document.getElementById('clearOv').textContent.replace(/\s+/g, ' ').replace(/(\S) (?=\S)/g, '$1'))) || await p.evaluate(() => !!document.querySelector('#clearOv .lvd')), `3 ${name} LEVEL 1 complete on its last stage`);
      await p.tap('#cNext'); await p.waitForTimeout(4200);
      await p.evaluate(() => { const x = document.getElementById('lvx'); if (x && !x.hidden) x.dispatchEvent(new PointerEvent('pointerdown')); }); await p.waitForTimeout(1500);
      ok(await p.evaluate(() => SlitherApp.G && SlitherApp.G.mode === 'stage' && SlitherApp.G.l === 1 && SlitherApp.G.s === 0), `3 ${name} 次へ → LEVEL 2-1`);
    }
    // 4 the cell: LEVEL 1's 5×4 and 6×4 against a 5×5
    const cell = async (l, s) => { await p.evaluate(([l, s]) => SlitherApp.play(l, s), [l, s]); await p.waitForTimeout(900); return p.evaluate(() => { const B = SlitherApp.board, r = document.getElementById('board').getBoundingClientRect(); return { u: Math.round(B.unit * 10) / 10, w: B.puzzle.w, h: B.puzzle.h, bw: Math.round(B.unit * B.puzzle.w), vw: innerWidth, vh: innerHeight }; }); };
    const c54 = await cell(0, 0), c64 = await cell(0, 10), c55 = await cell(1, 0);
    console.log(`  ${name} cell: 5×4 ${c54.u}px (board ${c54.bw}px) · 6×4 ${c64.u}px (${c64.bw}px) · 5×5 ${c55.u}px (${c55.bw}px) · window ${c54.vw}×${c54.vh}`);
    ok(c54.w === 5 && c54.h === 4 && c64.w === 6 && c64.h === 4, `4 ${name} LEVEL 1 boards are 5×4 and 6×4`);
    ok(c54.u <= c55.u + .5 && c64.u <= c55.u + .5, `4 ${name} a small board's cell is not larger than a 5×5's (${c54.u} / ${c64.u} vs ${c55.u})`);
    ok(c64.bw <= c64.vw - 16, `4 ${name} the 6×4 board fits the width (${c64.bw} ≤ ${c64.vw - 16})`);
    ok(c54.u >= (phone ? 56 : 60), `4 ${name} a 5×4 board is not small (${c54.u}px a cell)`);
    // 5 today's かんたん by the date
    const daily = async d => p.evaluate(d => { const D0 = Date; const fake = new D0(d + 'T09:00:00'); window.Date = class extends D0 { constructor(...a) { if (!a.length) return new D0(fake); return new D0(...a); } static now() { return fake.getTime(); } };
      SlitherApp.playDaily('e'); const P = SlitherApp.board ? null : null; window.Date = D0; return true; }, d).then(() => p.waitForTimeout(900)).then(() => p.evaluate(() => ({ w: SlitherApp.G.P.w, h: SlitherApp.G.P.h, date: SlitherApp.G.date })));
    const d6 = await daily('2026-12-06'), d7 = await daily('2026-12-07'), d8 = await daily('2026-12-08');
    ok(d6.date === '2026-12-06' && d6.w === 5 && d6.h === 5, `5 ${name} 12/06 かんたん stays 5×5 (${d6.date} ${d6.w}×${d6.h})`);
    ok(d7.h === 4 && d8.h === 4 && d7.w !== d8.w && [5, 6].includes(d7.w) && [5, 6].includes(d8.w), `5 ${name} 12/07・12/08 かんたん: 5×4 and 6×4 (${d7.w}×${d7.h}, ${d8.w}×${d8.h})`);
    ok(!errs.length, `${name} no page errors (${errs.slice(0, 2).join(' / ')})`);
    await ctx.close();
  }
  await b.close();
  console.log(`migrate.js: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
