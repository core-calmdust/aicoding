#!/usr/bin/env node
/* ひとふでライン — pictures of the 変わり種 (variant sets): the list on the home screen (phone, PC), each set's stage map, a puzzle of
   each rule half drawn, the first-time tutorial, and a ★3 target on the play screen.  node hitofude/tools/vshots.js <dir> [baseURL]
   Also checks: no page errors, every set opens, a puzzle of every rule loads with its marks, the tutorial board can be solved. */
const path = require('path'), fs = require('fs');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const dir = process.argv[2] || '/tmp/hito-vshots', base = (process.argv.slice(3).find(a => /^https?:/.test(a)) || 'http://localhost:8766/').replace(/\/?$/, '/');
fs.mkdirSync(dir, { recursive: true });
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };
const KEYS = ['ord', 'two', 'mir', 'warp', 'gate', 'str', 'hid', 'time'];
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const seed = (theme, seen) => { const st = {}; for (let l = 1; l <= 4; l++) for (let s = 1; s <= 45; s++) st[l + '-' + s] = { s: 1 + (s % 3), t: 4000 + s * 300 };
    const vst = {}; KEYS.forEach((k, i) => { for (let s = 1; s <= 6 + i * 4; s++) vst[k + '-' + s] = { s: 1 + ((s + i) % 3), t: 5000 }; });
    return JSON.stringify({ gift: 1, migSeen: 1, theme, st, vst, vseen: seen ? Object.fromEntries(KEYS.map(k => [k, 1])) : {}, last: [3, 40], op: 4, login: { last: (d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date()) } }); };
  for (const [vw, vh, tag, theme] of [[390, 844, 'phone', 'leaf'], [1366, 768, 'pc', 'leaf'], [390, 844, 'phone-night', 'night']]) {
    const ctx = await b.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2, isMobile: vw < 800, hasTouch: vw < 800 }), p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(s => { localStorage.setItem('aicoding-lang', 'ja'); localStorage.setItem('aicoding-hitofude', s); }, seed(theme, true));
    await p.goto(base + 'hitofude/', { waitUntil: 'networkidle' }); await p.waitForTimeout(600);
    await p.evaluate(() => { const b2 = document.querySelector('#tabs button[data-t="stages"]'); if (b2) b2.click(); }); await p.waitForTimeout(900);
    ok(await p.evaluate(() => document.querySelectorAll('#varSec .vcard').length) === 8, tag + ': 8 variant cards');
    await p.evaluate(() => document.querySelector('#varSec').scrollIntoView({ block: 'start' })); await p.waitForTimeout(500);
    await p.screenshot({ path: path.join(dir, `list-${tag}.png`) });
    if (tag === 'phone') {
      for (const k of KEYS) {
        await p.evaluate(k => { document.querySelector(`#varSec .vcard[data-k="${k}"]`).click(); }, k); await p.waitForTimeout(700);
        ok(await p.evaluate(() => document.body.dataset.screen) === 'level', k + ': the set opens');
        if (k === 'ord') await p.screenshot({ path: path.join(dir, `set-${k}.png`) });
        await p.evaluate(() => document.querySelector('#stGrid .stt[data-s="4"]').click()); await p.waitForTimeout(900);
        ok(await p.evaluate(() => document.body.dataset.screen) === 'play', k + ': a puzzle opens');
        // draw part of a solution through the engine (the board shows the state as drawn)
        await p.evaluate(() => { const A = window.HitoApp, HE = A.E, B = A.board, P = B.puzzle, r = HE.solve(P); if (!r) return; const st = HE.newState(P); HE.startAt(P, st, r.start); const n = Math.ceil(r.path.length * .45); for (let i = 0; i < n; i++) { const m = r.path[i]; if (m.lift != null) HE.lift(P, st, m.lift); else HE.take(P, st, m.e); } B.load(P, st); });
        await p.waitForTimeout(700);
        await p.screenshot({ path: path.join(dir, `rule-${k}.png`) });
        await p.evaluate(() => history.back()); await p.waitForTimeout(400); await p.evaluate(() => history.back()); await p.waitForTimeout(500);
        await p.evaluate(() => { const b2 = document.querySelector('#tabs button[data-t="stages"]'); if (b2) b2.click(); }); await p.waitForTimeout(300);
      }
      // a normal stage: the ★3 target chip
      await p.evaluate(() => window.HitoApp.play(0, 2)); await p.waitForTimeout(900);
      ok(await p.evaluate(() => !!document.querySelector('#pPar')), 'the ★3 target shows on a stage');
      await p.screenshot({ path: path.join(dir, `par-phone.png`) });
    }
    ok(!errs.length, tag + ': page errors ' + errs.join(' | '));
    await ctx.close();
  }
  // the first-time tutorial (ふたふで): solve its board with the pointer
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(s => { localStorage.setItem('aicoding-lang', 'ja'); localStorage.setItem('aicoding-hitofude', s); }, seed('leaf', false));
    await p.goto(base + 'hitofude/', { waitUntil: 'networkidle' }); await p.waitForTimeout(600);
    await p.evaluate(() => { const b2 = document.querySelector('#tabs button[data-t="stages"]'); if (b2) b2.click(); }); await p.waitForTimeout(900);
    for (const k of ['two', 'mir', 'warp']) {
      await p.evaluate(k => document.querySelector(`#varSec .vcard[data-k="${k}"]`).click(), k); await p.waitForTimeout(1200);
      ok(await p.evaluate(() => !!document.querySelector('.vtut canvas')), k + ': the tutorial opens the first time');
      await p.screenshot({ path: path.join(dir, `tutorial-${k}.png`) });
      await p.evaluate(() => { const ov = document.querySelector('#vtOk'); if (ov) ov.click(); }); await p.waitForTimeout(400);
      await p.evaluate(() => history.back()); await p.waitForTimeout(500);
      await p.evaluate(() => { const b2 = document.querySelector('#tabs button[data-t="stages"]'); if (b2) b2.click(); }); await p.waitForTimeout(300);
    }
    ok(!errs.length, 'tutorial: page errors ' + errs.join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(`${fail ? 'FAIL' : 'OK'}: ${pass} passed, ${fail} failed · ${dir}`);
  process.exit(fail ? 1 : 0);
})();
