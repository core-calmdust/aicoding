#!/usr/bin/env node
// ZENITH GP (bitbox/games/zenith) check: an autopilot drives a whole race in the browser with the real inputs
// (held accel, ← → steering, B held to burn the shield on straights while it is over --burn, a double tap at a car
// alongside) and reports what happened.
//   npx http-server -p 8123 -s -c-1   (repo root), then
//   node tools/bitbox-zenith-check.js [--gm standard] [--mach red] [--ta] [--burn 35] [--calm] [--shots DIR]
// Reports: errors, the place and time, lap times, shield (lowest too), frames burning, shield got back from trails
// (siphon) / dips (load) / the pit, side attacks, frames in the air / with GRIP UP / in the tube, cars wrecked, what
// the rivals now think, and how long a frame takes to draw.
const fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const BURNAT = +(arg('--burn') || 35), CALM = process.argv.includes('--calm'), SHOTS = arg('--shots'), GM = arg('--gm') || 'standard', MACH = arg('--mach') || 'red', TA = process.argv.includes('--ta');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 500, height: 400 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8123') + '/bitbox/?g=zenith', { waitUntil: 'load' });
  await p.waitForFunction(() => window.BB && BB.GAMES.find(g => g.id === 'zenith'), null, { timeout: 30000 });
  await p.waitForTimeout(1500);
  const res = await p.evaluate(async ({ GM, MACH, TA, CALM, BURNAT, shots }) => {
    const G = BB.GAMES.find(g => g.id === 'zenith'), IN = BB.IN, TKs = window.ZenithTrack, tk = TKs.COURSES[0];
    Chip.play = Chip.sfx = Chip.stop = Chip.tempo = () => {};
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 240; const ctx = cv.getContext('2d');
    const out = { frames: [], times: [] };
    const snap = tag => { const t0 = performance.now(); G.draw(ctx); out.times.push(performance.now() - t0); if (shots) out.frames.push([tag, cv.toDataURL('image/png')]); };
    G.selectMode(); for (let i = 0; i < 10; i++) G.step(); G.draw(ctx);
    G.newGame(GM, MACH, TA);
    const held = {}; const set = (a, on) => { if (on && !held[a]) { IN.down(a, 1); held[a] = 1; } else if (!on && held[a]) { IN.up(a, 1); delete held[a]; } };
    const st = { burn: 0, siphon: 0, load: 0, pit: 0, minSh: 100, sides: 0, air: 0, grip: 0, tube: 0, wall: 0 };
    let f = 0, tap = null, lastBoost = 0;
    while (f < 60 * 300) {
      f++; const S = G.S;
      if (!['intro', 'count', 'race', 'finish'].includes(S.mode)) break;
      const P = S.cars[S.pi], N = tk.N, i = ((Math.floor(P.z) % N) + N) % N, ah = ((Math.floor(P.z + 24 + P.v * 8) % N) + N) % N;
      set('a', S.mode !== 'intro');
      if (S.mode === 'race' && !P.fin) {
        // steer for the racing line, round a car in the way
        let tgt = tk.LINE[ah];
        for (const o of S.cars) { if (o === P || o.gone) continue; const dz = G.gap(P, o); if (dz > 0 && dz < 14 && Math.abs(o.x - P.x) < 0.25) { tgt = o.x + (o.x > P.x ? -0.32 : 0.32); break; } }
        const want = (tgt - P.x) * 7 - P.vx * 25 + tk.C[i] * P.v * P.v * 21;
        if (!tap) { set('r', want > 0.25); set('l', want < -0.25); }
        // a side attack on a car right alongside (a double tap toward it)
        const side = S.cars.find(o => o !== P && !o.gone && Math.abs(G.gap(P, o)) < 2.5 && Math.abs(o.x - P.x) < 0.42 && Math.abs(o.x - P.x) > 0.12);
        if (side && !CALM && !tap && P.sideCd <= 0 && f - (st.lastTap || -999) > 150) { tap = { d: side.x > P.x ? 'r' : 'l', k: 0 }; st.lastTap = f; }
        if (tap) { const k = tap.k++; set('l', false); set('r', false); if (k === 0 || k === 3) set(tap.d, true); if (k >= 5) tap = null; }
        // burn on a straight while the shield is over the line (keep burning down to the line once started)
        set('b', S.go && P.sh > BURNAT - (held.b ? 8 : 0) && Math.abs(tk.C[ah]) < 0.003);
        if (P.burn) st.burn++;
        if (P.air) st.air++; if (P.gripMsg > 0) st.grip++; if (P.tubeT) st.tube++; if (P.scrape > 0) st.wall++;
      } else { set('l', false); set('r', false); set('b', false); }
      const s0 = P.sideCd, h0 = P.sh;
      G.step();
      if (P.chg > 0) { if (P.chgK === 'trail') st.siphon += P.chg; else if (P.chgK === 'pit') st.pit += P.chg; else st.load += P.chg; }
      if (S.mode === 'race') st.minSh = Math.min(st.minSh, P.sh);
      if (P.sideCd > s0 + 1) st.sides++;
      if (P.sh < h0 && !P.burn) { if (P.scrape > 0 && P.hitT <= 6) st.dWall = (st.dWall || 0) + h0 - P.sh; else st.dCar = (st.dCar || 0) + h0 - P.sh; }
      IN.endStep();
      if (f % 300 === 0 && S.mode === 'race') { if (f > 600) snap('f' + f); else window.ZenithArt.warmStep(50); }
    }
    const S = G.S, P = S.cars[S.pi];
    out.mode = S.mode; out.place = P.rank; out.time = P.fin; out.laps = P.lapT; out.sh = Math.round(P.sh); delete st.lastTap; out.st = st; out.lost = S.why || null;
    out.wrecked = S.cars.filter(c => c.gone).length; out.rel = S.rel; out.rel0 = S.rel0;
    out.field = S.cars.slice().sort((a, b) => a.rank - b.rank).slice(0, 5).map(c => (c === P ? 'YOU' : c.pilot || c.sch) + ' ' + (c.fin ? G.tfmt(c.fin) : '-'));
    for (let k = 0; k < 4; k++) G.step();
    return out;
  }, { GM, MACH, TA, CALM, BURNAT, shots: !!SHOTS });
  if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); for (const [t, u] of res.frames) fs.writeFileSync(path.join(SHOTS, t + '.png'), Buffer.from(u.split(',')[1], 'base64')); }
  const tm = res.times, fr = n => (n * 1000 / 60 / 1000).toFixed(2) + 's';
  console.log(`ZENITH GP ${GM} ${MACH}${TA ? ' time attack' : ''}: ended in ${res.mode}${res.lost ? ' (' + res.lost + ')' : ''}, place ${res.place}, time ${res.time ? fr(res.time) : '-'}, laps ${res.laps.map(fr).join(' ')}`);
  console.log(`  shield ${res.sh} (lowest ${Math.round(res.st.minSh)}), burning ${res.st.burn}f, back from trails ${Math.round(res.st.siphon)} dips ${Math.round(res.st.load)} pit ${Math.round(res.st.pit)}, side attacks ${res.st.sides}, air ${res.st.air}f, grip-up ${res.st.grip}f, tube ${res.st.tube}f, wall ${res.st.wall}f (shield lost: wall ${Math.round(res.st.dWall || 0)}, cars ${Math.round(res.st.dCar || 0)}), wrecked ${res.wrecked}`);
  console.log('  top 5: ' + res.field.join(' | '));
  console.log('  rivals: ' + Object.keys(res.rel).map(k => k + ' ' + res.rel0[k] + '→' + res.rel[k]).join(', '));
  console.log(`  draw ${(tm.reduce((a, b) => a + b, 0) / tm.length).toFixed(1)} ms avg, ${Math.max(...tm).toFixed(1)} max (${tm.length} frames)`);
  if (errs.length) { console.log('ERRORS'); console.log(errs.slice(0, 10).join('\n')); process.exitCode = 1; }
  await b.close();
})();
