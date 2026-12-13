#!/usr/bin/env node
// BORROWED TIME (bitbox/games/borrowed) check: an autopilot plays stage 1 in the browser and reports what happened.
//   npx http-server -p 8123 -s -c-1   (repo root), then   node tools/bitbox-borrowed-check.js [--shots DIR] [--gm normal] [--god] [--tut]
// It runs right firing, aims up at snipers and bottle throwers, slides under shots at body height, jumps knife men,
// keeps its distance from the hearse and stands under the gunship. Reports errors, how far it got, deaths, last
// breaths and revives, kills, the hearse's and the gunship's life, and (with --shots) saves frames as PNG.
const fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const SLOW = process.argv.includes('--slow'), SHOTS = arg('--shots'), GM = arg('--gm') || 'normal', GOD = process.argv.includes('--god'), TUT = process.argv.includes('--tut');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 500, height: 400 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(0, 3).join(' | '))); p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8123') + '/bitbox/?g=borrowed', { waitUntil: 'load' });
  await p.waitForFunction(() => window.BB && BB.GAMES.find(g => g.id === 'borrowed'), null, { timeout: 30000 });
  await p.waitForTimeout(2500);
  const res = await p.evaluate(async ({ GM, shots, god, tut, slow }) => {
    const G = BB.GAMES.find(g => g.id === 'borrowed'), IN = BB.IN;
    window.Chip.play = () => {}; window.Chip.sfx = () => {}; window.Chip.stop = () => {}; window.Chip.hold = () => {}; window.Chip.release = () => {};
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 240; const ctx = cv.getContext('2d');
    const out = { frames: [] };
    const snap = (tag) => { G.draw(ctx); out.frames.push([tag, cv.toDataURL('image/png')]); };
    G.selectMode(); for (let i = 0; i < 40; i++) G.step(); if (shots) snap('select');
    if (tut) G.startTutorial(); else G.newGame(GM);
    for (let i = 0; i < 40; i++) G.step(); if (shots && !tut) snap('intro40');
    for (let i = 0; i < 70; i++) G.step(); if (shots && !tut) snap('intro110');
    let held = {}; const set = (a, on) => { if (on && !held[a]) { IN.down(a, 1); held[a] = 1; } else if (!on && held[a]) { IN.up(a, 1); delete held[a]; } };
    let minSec = 99, f = 0, deaths = 0, maxCam = 0, lastShot = 0, lbs = 0, midSeen = 0, midHp = 1e9, bossSeen = 0, bossHp = 1e9, slides = 0, lessons = 0, snapB = {};
    if (!tut) { G.S.lives = 99; G.S.cont = 9; }
    while (f < 60 * 420) {
      f++; const S = G.S;
      if (S.mode === 'intro' && S.t > 60) IN.press.a = true;
      if (S.mode === 'continue') { IN.press.a = true; }
      if (S.mode === 'gameover' || S.mode === 'entry' || S.mode === 'title' || S.mode === 'scores' || S.mode === 'select') break;
      if (S.mode === 'dying' && S.t === 1) deaths++;
      if (S.mode === 'play') {
        const P = S.P, B = S.B, H = S.H;
        if (S.lb === 179) lbs++; if (!S.tut) minSec = Math.min(minSec, S.sec); if (f % 600 === 0) (out.secs = out.secs || []).push(Math.round(S.sec));
        let right = true, left = false, jump = false, down = false, up = false, slide = false;
        // threats: a shot coming at body height → slide; a knife man close → jump
        for (const q of S.es) { const dx = q.x - P.x; if (Math.abs(dx) < 46 && Math.sign(-q.vx || 1) === Math.sign(dx || 1) && q.y > P.y - 34 && q.y < P.y - 12 && Math.abs(q.vy) < 1) slide = true; }
        for (const e of S.en) if (e.k === 'jack' && G.alive(e) && Math.abs(e.x - P.x) < 40) { if (e.st === 'leap') slide = true; else jump = true; }
        for (const fl of S.flames) if (fl.x - P.x > 0 && fl.x - P.x < 30) right = false;
        const high = S.en.find(e => G.alive(e) && (e.k === 'snipe' && e.st !== 'hide' || e.k === 'thrower') && Math.abs(e.x - P.x) < 120);
        if (high) { up = true; right = Math.abs(high.x - P.x) > 40 && high.x > P.x; }
        const near = S.en.find(e => G.alive(e) && e.k !== 'snipe' && e.k !== 'thrower' && e.x > P.x && e.x - P.x < 46);
        if (near && !slide) right = false;
        if (H && !H.dead) { midSeen = 1; midHp = Math.min(midHp, H.hp); right = P.x < H.x - 150; left = P.x > H.x - 110; if (H.st === 'lunge' && H.t > 16 && P.on) jump = true; if (shots && !snapB['h' + H.st]) { snapB['h' + H.st] = 1; snap('mid-' + H.st); } }
        if (B && B.hp > 0) { bossSeen = 1; bossHp = Math.min(bossHp, B.hp); const want = B.x - 30; right = P.x < want - 8; left = P.x > want + 8; up = true; if (shots && !snapB['b' + B.st]) { snapB['b' + B.st] = 1; snap('boss-' + B.st); } }
        if (slide && P.on && !P.slide) { set('d', true); IN.press.a = true; slides++; }
        else { set('d', false); if (jump && P.on) IN.press.a = true; }
        if (slow && (f % 300) > 120) right = false;
        set('r', right && !left); set('l', left); set('u', up);
        set('b', (f % 10) < 6);
        if (f - lastShot > 700 && shots) { snap('f' + f); lastShot = f; }
        if (S.lb === 120 && shots && !snapB.lb) { snapB.lb = 1; snap('lastbreath'); }
        maxCam = Math.max(maxCam, S.cam);
        if (tut && S.tut && S.tut.ok && S.tut.okT === 1) { lessons++; if (shots) snap('lesson' + S.tut.i); }
      }
      if (god) S.god = 1;
      G.step(); IN.endStep();
      if (S.mode === 'clear' && S.t === 280 && shots) snap('clear');
    }
    for (const a in held) IN.up(a, 1);
    const S = G.S;
    Object.assign(out, { f, secs: out.secs, mode: S.mode, minSec, hits: S.hits, deaths, lbs, revives: S.revives, maxCam: Math.round(maxCam || 0), score: S.score, kills: S.kills, slides, midSeen, midHp, bossSeen, bossHp, cleared: S.fin ? 1 : 0, lessons, time: S.time });
    if (shots && !tut) {   // the other screens too
      G.S.mode = 'gameover'; G.S.fin = 1; G.S.t = 300; snap('theend');
      G.S.mode = 'continue'; G.S.t = 250; G.S.cs = 0; G.S.cam = G.S.cam || 900; snap('continue');
      G.S.mode = 'gameover'; G.S.fin = 0; G.S.t = 280; snap('over');
      G.S.mode = 'clear'; G.S.t = 240; G.S.bonus = G.S.bonus || { time: 4700, kills: 2000, life: 0 }; G.S.bonusPaid = 6700; G.S.kills = G.S.kills || 40; snap('clear2');
      G.S = G.attractState(); G.S.t = 100; snap('title');
      G.S.mode = 'cast'; G.S.t = 300; snap('cast');
      G.S.mode = 'scores'; G.S.t = 30; snap('scores');
    }
    return out;
  }, { GM, shots: !!SHOTS, god: GOD, tut: TUT, slow: SLOW });
  if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); for (const [tag, url] of res.frames) fs.writeFileSync(path.join(SHOTS, tag + '.png'), Buffer.from(url.split(',')[1], 'base64')); }
  delete res.frames;
  console.log(JSON.stringify(res));
  if (errs.length) console.log(errs.slice(0, 10).join('\n'));
  await b.close();
  process.exit(errs.length ? 1 : 0);
})();
