#!/usr/bin/env node
// HANDS UP! (bitbox/games/handsup) check: an autopilot plays stage 1 in the browser and reports what happened.
//   npx http-server -p 8123 -s -c-1   (repo root), then   node tools/bitbox-handsup-check.js [--shots DIR] [--gm normal]
// It runs right and shoots, snatches when a guard is in reach, jumps shells and dodges the ram on the roof; reports
// errors, how far it got, deaths, arrests/snatches, the boss's life, and (with --shots) saves frames as PNG.
const fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const SHOTS = arg('--shots'), GM = arg('--gm') || 'normal', GOD = process.argv.includes('--god');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 500, height: 400 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8123') + '/bitbox/?g=handsup', { waitUntil: 'load' });
  await p.waitForFunction(() => window.BB && BB.GAMES.find(g => g.id === 'handsup'), null, { timeout: 30000 });
  await p.waitForTimeout(1500);
  const res = await p.evaluate(async ({ GM, shots, god }) => {
    const G = BB.GAMES.find(g => g.id === 'handsup'), IN = BB.IN;
    BB.useSprites && BB.useSprites('handsup');
    window.Chip.play = () => {}; window.Chip.sfx = () => {}; window.Chip.stop = () => {};
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 240; const ctx = cv.getContext('2d');
    const out = { frames: [] };
    const snap = (tag) => { G.draw(ctx); out.frames.push([tag, cv.toDataURL('image/png')]); };
    G.selectMode(); if (shots) snap('select'); G.newGame(GM);
    for (let i = 0; i < 100; i++) G.step(); if (shots) snap('intro');
    let held = {}; const set = (a, on) => { if (on && !held[a]) { IN.down(a, 1); held[a] = 1; } else if (!on && held[a]) { IN.up(a, 1); delete held[a]; } };
    let f = 0, deaths = 0, maxCam = 0, lastShot = 0, bossSeen = 0, minHp = 1e9;
    G.S.lives = 99; G.S.cont = 9;
    while (f < 60 * 400) {
      f++; const S = G.S;
      if (S.mode === 'intro' && S.t > 60) IN.press.a = true;
      if (S.mode === 'continue') { IN.press.a = true; }
      if (S.mode === 'gameover' || S.mode === 'entry' || S.mode === 'title' || S.mode === 'scores') break;
      if (S.mode === 'dying' && S.t === 1) deaths++;
      if (S.mode === 'play') {
        const P = S.P, B = S.B;
        let right = true, jump = false, down = false, up = false;
        // snatch: a guard right in front
        const tgt = G.snatchTarget();
        // threats: an enemy shot coming at head height, a shell on the ground
        for (const q of S.es) { const dx = (q.x - P.x); if (Math.abs(dx) < 50 && Math.sign(-q.vx || 1) === Math.sign(dx || 1) && q.y > P.y - 30 && q.y < P.y + 2) jump = true; }
        if (B) {
          right = P.x < B.x - 250;
          if (B.st === 'ram' && B.t > 30) { right = P.x < S.cam + 60; if (P.on && P.y >= 208) jump = true; }
          if (P.x > B.x - 236) right = false;
          if (B.tur > 0 && (f >> 6) & 1) up = false;
          minHp = Math.min(minHp, B.hp); bossSeen = 1;
        } else {
          const above = S.en.find(e => e.armed && e.st !== 'fly' && Math.abs(e.x - P.x) < 80 && P.y - e.y > 30);
          const ahead = S.en.find(e => e.armed && e.st !== 'fly' && (e.x - P.x) > 0 && (e.x - P.x) < 70 && Math.abs(e.y - P.y) <= 30);
          if (above) { up = Math.abs(above.x - P.x) < 6; right = above.x > P.x + 3; if (above.x < P.x - 3) set('l', true); }
          else if (ahead && (ahead.x - P.x) < 34) right = false;
        }
        set('r', right); if (right || !(S.en.some(e => e.armed && P.y - e.y > 30 && e.x < P.x - 3 && Math.abs(e.x - P.x) < 80))) set('l', false); set('u', up); set('d', down);
        if (jump && P.on) { IN.press.a = true; set('a', true); } else if (!jump) set('a', false);
        if (tgt) { IN.press.b = true; set('b', true); }
        else set('b', (f % 6) < 4);
        if (f - lastShot > 900 && shots) { snap('f' + f); lastShot = f; }
        if (B && shots && B.t === 30 && out.frames.length < 30) snap('boss' + B.st);
        maxCam = Math.max(maxCam, S.cam);
      }
      if (god && S.P) S.P.inv = Math.max(S.P.inv, 2);
      G.step(); IN.endStep();
      if (S.mode === 'clear' && S.t === 260 && shots) snap('clear');
    }
    for (const a in held) IN.up(a, 1);
    const S = G.S;
    Object.assign(out, { f, mode: S.mode, deaths, maxCam: Math.round(maxCam), score: S.score, arrests: S.arrests, stolen: S.stolen, kills: S.kills, bossSeen, bossHp: minHp, cleared: S.fin ? 1 : 0, time: S.time });
    if (shots) {   // the other screens too
      G.S.mode = 'continue'; G.S.t = 250; G.S.cs = 0; snap('continue');
      G.S.mode = 'gameover'; G.S.fin = 0; G.S.t = 90; snap('over');
      G.S.fin = 1; G.S.t = 200; snap('theend');
      G.S = G.attractState(); G.S.t = 100; snap('title');
      G.S.mode = 'cast'; G.S.t = 300; snap('cast');
    }
    return out;
  }, { GM, shots: !!SHOTS, god: GOD });
  if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); for (const [tag, url] of res.frames) fs.writeFileSync(path.join(SHOTS, tag + '.png'), Buffer.from(url.split(',')[1], 'base64')); }
  delete res.frames;
  console.log(JSON.stringify(res));
  if (errs.length) console.log(errs.slice(0, 10).join('\n'));
  await b.close();
  process.exit(errs.length ? 1 : 0);
})();
