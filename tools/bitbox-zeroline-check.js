#!/usr/bin/env node
// ZERO LINE (bitbox/games/zeroline) check: an autopilot plays stage 1 in the browser and reports what happened.
//   npx http-server -p 8123 -s -c-1   (repo root), then   node tools/bitbox-zeroline-check.js [--shots DIR] [--gm normal] [--god]
// It runs right and shoots, flips the gravity over the holes in the deck and away from THE CLAMP's ram, jumps enemy
// shots; reports errors, how far it got, deaths, crew saved, slams, the boss's life, and (with --shots) saves frames.
const fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const SHOTS = arg('--shots'), GM = arg('--gm') || 'normal', GOD = process.argv.includes('--god'), MAXF = +(arg('--frames') || 60 * 400);
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 500, height: 400 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8123') + '/bitbox/?g=zeroline', { waitUntil: 'load' });
  await p.waitForFunction(() => window.BB && BB.GAMES.find(g => g.id === 'zeroline'), null, { timeout: 30000 });
  await p.waitForTimeout(2500);
  const res = await p.evaluate(async ({ GM, shots, god, MAXF }) => {
    const G = BB.GAMES.find(g => g.id === 'zeroline'), IN = BB.IN;
    window.Chip.play = () => {}; window.Chip.sfx = () => {}; window.Chip.stop = () => {};
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 240; const ctx = cv.getContext('2d');
    const out = { frames: [], log: [] };
    const snap = (tag) => { G.draw(ctx); out.frames.push([tag, cv.toDataURL('image/png')]); };
    const { CEIL, FLOOR } = window.ZerolineGeom;
    G.selectMode(); for (let i = 0; i < 30; i++) G.step(); if (shots) snap('select'); G.newGame(GM);
    for (let i = 0; i < 90; i++) G.step(); if (shots) snap('intro');
    let held = {}; const set = (a, on) => { if (on && !held[a]) { IN.down(a, 1); held[a] = 1; } else if (!on && held[a]) { IN.up(a, 1); delete held[a]; } };
    let f = 0, deaths = 0, maxCam = 0, lastShot = 0, bossSeen = 0, minHp = 1e9, wantFlip = 0, flipsDone = 0, aPrev = 0;
    const bossShots = {};
    G.S.lives = 99; G.S.cont = 9;
    while (f < MAXF) {
      f++; const S = G.S;
      if (S.mode === 'intro' && S.t > 70) IN.press.a = true;
      if (S.mode === 'continue') { IN.press.a = true; }
      if (S.mode === 'gameover' || S.mode === 'entry' || S.mode === 'title' || S.mode === 'scores') break;
      if (S.mode === 'dying' && S.t === 1) { deaths++; out.log.push('die@' + Math.round(S.P.x) + ' g' + S.g + (S.B ? ' boss:' + S.B.st : '')); }
      let pressA = false;
      if (S.mode === 'play') {
        const P = S.P, B = S.B, g = S.g;
        let right = true, jump = false;
        // holes in the deck ahead on the side she walks on: flip to the other side
        const side = g > 0 ? 'f' : 'c';
        const holeAhead = G.L.def.gaps[side].some(([a, z]) => P.x + 30 > a && P.x < z);
        const otherHole = G.L.def.gaps[side === 'f' ? 'c' : 'f'].some(([a, z]) => P.x + 70 > a && P.x + 30 < z);
        if (holeAhead && !otherHole && S.pips > 0) wantFlip = 1;
        if (holeAhead && (otherHole || S.pips <= 0)) right = false;
        // a solid crate in the way: hop on it (jump) — the autopilot is simple
        if (G.blockAt(P.x + 6, P.y, g, 34)) jump = true;
        for (const q of S.es) { const dx = q.x - P.x; if (Math.abs(dx) < 46 && Math.sign(-q.vx || 1) === Math.sign(dx || 1) && Math.abs(q.y - (P.y - g * 18)) < 18) jump = true; }
        if (B) {
          bossSeen = 1; minHp = Math.min(minHp, B.hp);
          right = P.x < B.x - 150;
          if (P.x > B.x - 120) right = false;
          if (B.st === 'ram' && B.t > 2 && B.t < 44 && (P.y > (CEIL + FLOOR) / 2 ? 1 : -1) === B.side) wantFlip = 1;
          if (shots && !bossShots[B.st] && B.t === 30) { bossShots[B.st] = 1; snap('boss-' + B.st); }
        }
        set('r', right); set('l', false);
        set('u', !!B && (f >> 5) % 4 === 0 && false);
        if (wantFlip) {
          if (P.on) pressA = true;
          else if (P.air > 5 && !P.flip && S.pips > 0) { pressA = true; wantFlip = 0; flipsDone++; }
          else if (S.pips <= 0) wantFlip = 0;
        } else if (jump && P.on) pressA = true;
        set('b', (f % 6) < 4);
        if (f - lastShot > 700 && shots) { snap('f' + f); lastShot = f; }
        maxCam = Math.max(maxCam, S.cam);
      }
      if (pressA && !aPrev) { IN.press.a = true; set('a', true); } else set('a', false);
      aPrev = pressA && !aPrev;
      if (god && S.P) S.P.inv = Math.max(S.P.inv, 2);
      G.step(); IN.endStep();
      if (S.mode === 'clear' && S.t === 300 && shots) snap('clear');
    }
    for (const a in held) IN.up(a, 1);
    const S = G.S;
    Object.assign(out, { f, mode: S.mode, deaths, maxCam: Math.round(maxCam), score: S.score, saved: S.saved, slams: S.slams, flips: S.flips, kills: S.kills, bossSeen, bossHp: minHp, cleared: S.fin ? 1 : 0, time: S.time });
    if (shots) {
      G.S.mode = 'continue'; G.S.t = 250; G.S.cs = 0; snap('continue');
      G.S.mode = 'gameover'; G.S.fin = 0; G.S.t = 120; snap('over');
      G.S.t = 230; snap('over2');
      G.S.fin = 1; G.S.t = 200; snap('theend');
      G.S = G.attractState(); G.S.t = 100; snap('title');
      G.S.mode = 'cast'; G.S.t = 300; snap('cast');
      G.S.mode = 'scores'; G.S.t = 10; snap('scores');
    }
    return out;
  }, { GM, shots: !!SHOTS, god: GOD, MAXF });
  if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); for (const [tag, url] of res.frames) fs.writeFileSync(path.join(SHOTS, tag + '.png'), Buffer.from(url.split(',')[1], 'base64')); }
  delete res.frames;
  console.log(JSON.stringify(res));
  if (errs.length) console.log(errs.slice(0, 10).join('\n'));
  await b.close();
  process.exit(errs.length ? 1 : 0);
})();
