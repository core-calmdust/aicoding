// GHOST TRAIN boss check (claude/bitbox-ghost-spec.md §6): beat each boss (stage 3 RINGMASTER, stage 5 MANOR) and make
// sure the cart reaches the station soon after, also when the cart is lost just before, at, or after the boss falls.
// Needs a local server at the repo root (default http://localhost:8765, env GT_BASE) and Playwright:
//   python3 -m http.server 8765 &   node tools/bitbox-ghost-boss.js      (GT16=1: the 16-stage run ?gt16, bosses on stages 4, 8 and 16)
// Each case must reach STAGE CLEAR within LIMIT frames of the miss (the old bug rode the empty boss laps for ~70 s; since 2026-12-13 a miss after the boss restarts just before the station).
const path = require('path'), { execSync } = require('child_process');
const pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const BASE = process.env.GT_BASE || 'http://localhost:8765', LIMIT = 450;
(async () => {
  let b; try { b = await pw.chromium.launch(); } catch (e) { b = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); }
  const p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + '/bitbox/?g=ghost' + (process.env.GT16 ? '&gt16' : '')); await p.waitForFunction(() => window.BBX && BBX.game && window.GhostStages);
  let bad = 0;
  for (const st of (process.env.GT_ST || (process.env.GT16 ? '3,7,15' : '2,4')).split(',').map(Number)) for (const sc of (process.env.GT_SC || 'none,before,same,after30,after120').split(',')) {
    const r = await p.evaluate(([st, sc]) => {
      const G = BBX.game, IN = BB.IN, Ph = GhostPhys;
      // a god-mode rider: jumps every broken rail at the middle of its window, lights the boss's weak spot
      const ride = (frames, until) => {
        let jumpAt = -1, hold = 0;
        for (let f = 0; f < frames; f++) {
          const S = G.S; IN.clear();
          if (S.mode === 'play') {
            S.C.inv = 5;
            const fast = !!(S.boss && !S.boss.dead && S.boss.k === 'manor' && S.boss.st === 'chase'), base = fast ? { r: 1 } : {};
            if (jumpAt < 0 && S.C.rail >= 0) { const L = G.L, C = S.C, r = L.rails[C.rail];
              if (!Ph.nexts(L, r).length && r.x1 - C.x < 160) { const good = []; for (let k = 0; k < 120; k++) { const c = Object.assign({}, C); let ok = true; for (let i = 0; i < k; i++) { Ph.step(c, base, L); if (c.rail < 0) { ok = false; break; } } if (!ok) break; Ph.step(c, Object.assign({ jp: true, jh: true }, base), L); let n = 0; while (c.rail < 0 && n++ < 200 && c.y < L.H + 30) Ph.step(c, Object.assign({ jh: true }, base), L); if (c.rail >= 0 && c.x > r.x1) good.push(k); } if (good.length) jumpAt = good[good.length >> 1]; } }
            if (jumpAt === 0) { IN.down('a', 1); hold = 60; jumpAt = -1; } else if (jumpAt > 0) jumpAt--;
            if (hold > 0) { hold--; IN.held.a = 1; }
            const B = S.boss; let t = null;
            if (B && !B.dead) { if (B.k === 'ring' && B.st === 'open') t = { x: S.cam.x + B.sx, y: S.cam.y + B.sy + 18 }; if (B.k === 'manor' && B.st === 'win' && B.wo >= 0) { const w = G.manorWin(B.wo); t = { x: S.cam.x + B.sx + w.x, y: S.cam.y + G.manorY() + w.y }; } if (B.k === 'manor' && B.st === 'door') t = { x: S.cam.x + B.sx + 48, y: S.cam.y + G.manorY() + 70 }; if (B.k === 'clock' && B.st === 'swing') t = G.clockBob(B); if (B.k === 'storm' && B.st === 'charge' && B.open > 0) t = G.stormHeart(B); if (fast) IN.held.r = 1; }
            if (t && Math.hypot(t.x - S.C.x, t.y - S.C.y + 18) < G.beamLen() + 6) { IN.held.b = 1; const a = Math.atan2(t.y - (S.C.y - 18), t.x - S.C.x); if (a < -0.45) IN.held.u = 1; else if (a > 0.1) IN.held.d = 1; }
          } else if (S.mode === 'continue' || (S.mode === 'clear' && S.t > 400)) IN.down('a', 1);
          const pm = S.mode; G.step();
          if (f % 3000 === 0 && G.S.boss) __dbg.push('B ' + JSON.stringify({ st: G.S.boss.st, wo: G.S.boss.wo, open: G.S.boss.open, win: G.S.boss.win, wcap: G.S.boss.wcap, t: G.S.boss.t, sx: Math.round(G.S.boss.sx), x: Math.round(G.S.C.x), wl: G.S.boss.waitLap }));
          if (G.S.mode !== pm) __dbg.push(f + ':' + pm + '>' + G.S.mode + ':' + Math.round(G.S.C ? G.S.C.x : 0) + ':' + (G.S.boss ? G.S.boss.st + '/' + G.S.boss.hp : ''));
          if (until()) return f;
        }
        return -1;
      };
      G.newGame('normal'); G.S.stage = st; G.loadStage(true); G.S.lives = 9; window.__dbg = [];
      const B = () => G.S.boss;
      if (sc === 'before') { ride(30000, () => B() && B().hp < (B().k !== 'manor' ? 20 : 2) && G.S.mode === 'play'); G.die('fall'); }
      else if (sc === 'same') { ride(30000, () => B() && (B().k !== 'manor' ? B().hp < 2 : B().core < 2) && G.S.mode === 'play'); if (B().k !== 'manor') B().hp = 0.5; else B().core = 0.5; for (let i = 0; i < 60 && !B().dead; i++) { IN.clear(); IN.held.b = 1; G.step(); } G.die('ghost'); }
      else { ride(30000, () => B() && B().dead); if (sc !== 'none') { for (let i = 0; i < (sc === 'after30' ? 30 : 120); i++) { IN.clear(); G.step(); } G.die('fall'); } }
      const f = ride(sc === 'before' ? 30000 : 6000, () => G.S.mode === 'clear');
      return { f, dead: !!(B() && B().dead), mode: G.S.mode, dbg: __dbg.slice(0, 30) };
    }, [st, sc]);
    const ok = r.f >= 0 && r.dead && (sc === 'before' || r.f < (sc === 'none' ? 900 : LIMIT));
    if (!ok) bad++;
    if (process.env.GT_DBG) console.log(r.dbg); console.log(`stage ${st + 1} ${sc.padEnd(8)} ${r.f >= 0 ? 'STAGE CLEAR after ' + r.f + 'f' : 'NO CLEAR (' + r.mode + ')'}${ok ? '' : '  << FAIL'}`);
  }
  if (errs.length) { console.log('page errors:', errs.slice(0, 5)); bad++; }
  await b.close(); process.exit(bad ? 1 : 0);
})();
