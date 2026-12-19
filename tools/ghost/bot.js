// GHOST TRAIN fast-forward bot (runs inside the page): window.GTBOT(stage, frames, opts). Used by tools/bitbox-ghost-allcatch.js.
// opts: cont (keep the running game), god, all (aim at the ghost about to escape, uncaught first), only [gi0, gi1] (aim only
// at those ghosts), spd 'l'|'r' (hold brake / full speed), jmp (jump at ghosts out of the beam's reach above), until (an expression on S), nolight (never light: for screenshots).
// haz: also light (and jump) the stage hazards (embers, cogs, the hands in the graveyard), as a person would
// fast-forward bot, runs inside the page: window.GTBOT(stage, frames, opts) -> log
window.GTBOT = function (stage, frames, o) {
  o = o || {};
  const G = BBX.game, IN = BB.IN, Ph = GhostPhys, log = [];
  if (o.cont) {} else if (o.tut) G.startTutorial(); else if (o.bonus) { G.newGame('normal'); G.S.stage = 4; G.S.bonusRun = 1; G.S.caught0 = 0; G.loadStage(true); } else { G.newGame(o.gm || 'normal'); G.S.stage = stage; G.loadStage(true); G.S.lives = o.lives || 9; }
  let lastI = -1, lastLoad = 0;
  let jumpAt = -1, holdJ = 0;
  const plan = (fast) => { const dg = (o._dodgeOn && o._dodge) || {}; const I = (x, c) => Object.assign({ r: fast || dg.r || o.spd === 'r' || !!Ph.bigAhead(G.L, (c || G.S.C).x), l: (dg.l || o.spd === 'l') && !Ph.bigAhead(G.L, (c || G.S.C).x) }, x);
    // look for the best frame to jump within the next 120 frames, from a clone
    const S = G.S, L = G.L, C = S.C; if (C.rail < 0) return -1;
    const r = L.rails[C.rail]; if (Ph.nexts(L, r).length || r.x1 - C.x > 160) return -1;
    const good = [];
    for (let k = 0; k < 120; k++) {
      const c = Object.assign({}, C); let ok = true;
      for (let i = 0; i < k; i++) { Ph.step(c, I({}, c), L); if (c.rail < 0) { ok = false; break; } }
      if (!ok) break;
      Ph.step(c, I({ jp: true, jh: true }, c), L);
      let f = 0; while (c.rail < 0 && f++ < 200 && c.y < L.H + 30) Ph.step(c, I({ jh: true }, c), L);
      if (c.rail >= 0 && c.x > r.x1) good.push(k);
    }
    if (!good.length) return -1;
    return good[good.length >> 1];
  };
  let stats = { deaths: 0, caught: 0, modes: {} };
  for (let f = 0; f < frames; f++) {
    const S = G.S;
    IN.clear();
    if (S.mode === 'play') {
      const fast = !!(S.boss && S.boss.k === 'manor' && S.boss.st === 'chase' && !S.boss.waitLap);
      if (jumpAt < 0) { jumpAt = plan(fast || !!o.fastAll); }
      if (fast || o.fastAll) IN.held.r = 1; if (o.spd) IN.held[o.spd] = 1; if (Ph.bigAhead(G.L, S.C.x)) { IN.held.r = 1; IN.held.l = 0; }   // (a BIG JUMP: → held up to it)
      // furniture on the rail (the manor): jump it with a held jump when it is close (a person would)
      if (S.C.rail >= 0) for (const b of S.shots) if (b.k === 'furn' && b.t >= (o.lag || 0) && b.tx - S.C.x > 24 && b.tx - S.C.x < 32) { IN.down('a', 1); holdJ = 60; jumpAt = -1; }
      if (jumpAt === 0) { IN.down('a', 1); holdJ = 60; jumpAt = -1; }
      else if (jumpAt > 0) jumpAt--;
      if (holdJ > 0) { holdJ--; IN.held.a = 1; }
      // aim at the nearest ghost ahead
      let best = null, bd = 1e9; for (const g0 of S.gh) { if (o.human) { if (g0.k === 'peek' && (g0.lit || g0.t % 32 < 2)) g0.seen = g0.t; if (g0.x - S.cam.x > 300 || g0.t < 20 || (g0.k === 'peek' && !(g0.seen >= 0 && g0.t - g0.seen < 40))) continue; } const g = { x: g0.x, y: g0.k === 'imp' ? g0.y - 6 : g0.y }; const d = Math.hypot(g.x - S.C.x, g.y - S.C.y); if (o.all) { if (o.only && !(g0.gi >= o.only[0] && g0.gi < o.only[1])) continue; if (g.x > S.C.x - 10 && g0.st !== 'caught' && d < G.beamLen() + 4) { const sc = (g0.gi != null && S.gotG && S.gotG[g0.gi] ? 1000 : 0) + g.x - S.C.x; if (sc < bd) { bd = sc; best = g; } } } else if (g.x > S.C.x - 10 && d < bd) { bd = d; best = g; } }
      if (!S.boss && o.haz) { for (const b of S.shots) if ((b.k === 'hand' && b.t > 30 + (o.lag || 0) && b.t < 118) || b.k === 'ember' || b.k === 'cog') { const d = Math.hypot(b.x - S.C.x, b.y - S.C.y); if (b.x > S.C.x - 6 && d < 120 && (!best || !best.k || d < best.d)) best = { x: b.x, y: b.k === 'hand' ? b.y - 8 : b.k === 'cog' ? b.y - 9 : b.y, k: 1, d }; }
        if (S.C.rail >= 0 && holdJ <= 0) for (const b of S.shots) if ((b.k === 'hand' && b.t >= 44 && b.t < 112 && b.x - S.C.x > 18 && b.x - S.C.x < 30) || (b.k === 'cog' && b.x - S.C.x > 22 && b.x - S.C.x < 30)) { IN.down('a', 1); holdJ = 30; jumpAt = -1; } }
      if (S.boss && !S.boss.dead) { const B = S.boss; best = null;
        if (B.k === 'ring' && B.st === 'open') best = { x: S.cam.x + B.sx, y: S.cam.y + B.sy + 18 };
        if (B.k === 'manor' && B.st === 'win' && B.wo >= 0) { const w = G.manorWin(B.wo); best = { x: S.cam.x + B.sx + w.x, y: S.cam.y + G.manorY() + w.y }; }
        if (B.k === 'clock' && B.st === 'swing') best = G.clockBob(B);
        if (B.k === 'storm' && B.st === 'charge' && B.open > 0) best = G.stormHeart(B);
        if (B.k === 'manor' && B.st === 'door') best = { x: S.cam.x + B.sx + 48, y: S.cam.y + G.manorY() + 70 };
        if (!best) for (const g of S.gh) if (g.x > S.C.x - 10) best = g;
        for (const b of S.shots) if (b.k !== 'cell' && !(b.k === 'furn' && b.kind === 'chair') && b.t >= (o.lag || 0) && Math.hypot(b.x - S.C.x, b.y - S.C.y) < 110) best = b; if (S.boss.k === 'manor' && S.boss.st === 'chase') { best = null; } for (const g of S.gh) if (g.st !== 'caught' && g.t >= 12 + (o.lag || 0) && Math.hypot(g.x - S.C.x, g.y - S.C.y + 18) < 80) best = g; }
      if (o.all && o.jmp) { let hi = null; for (const g0 of S.gh) { if (o.only && !(g0.gi >= o.only[0] && g0.gi < o.only[1])) continue; if (g0.st === 'caught') continue; const dx = g0.x - S.C.x, dy = g0.y - (S.C.y - 18); if (dx > -10 && dx < 120 && dy < -60) hi = g0; }
        if (hi) { best = { x: hi.x, y: hi.y }; if (S.C.rail >= 0 && holdJ <= 0 && Math.abs(hi.x - S.C.x) < 70) { IN.down('a', 1); holdJ = 60; } } }
      if (!o.nolight && best && Math.hypot(best.x - S.C.x, best.y - S.C.y + 18) < G.beamLen() + 6) { IN.held.b = 1; const a = Math.atan2(best.y - (S.C.y - 18), best.x - S.C.x); if (a < -0.45) IN.held.u = 1; else if (a > 0.1) IN.held.d = 1; }
      if (S.boss && S.boss.k === 'storm' && S.boss.strikes) { const ks = S.boss.strikes.filter(k => k.t > 0 && k.T - k.t >= (o.lag || 0)); if (ks.length) { const sig = ks.map(k => k.x | 0).join(','); if (o._sig !== sig) { o._sig = sig; jumpAt = -1; o._dodgeOn = 1; let best = -1; for (const c of [{}, { r: 1 }, { l: 1 }]) { const cc = Object.assign({}, S.C); let md = 1e9; const N = Math.max(...ks.map(k => k.t)) + 12; for (let i = 0; i <= N; i++) { for (const k of ks) if (i >= k.t && i <= k.t + 10) md = Math.min(md, Math.abs(cc.x - k.x)); Ph.step(cc, c, G.L); } if (md > best) { best = md; o._dodge = c; } } } if (o._dodge.r) IN.held.r = 1; if (o._dodge.l) IN.held.l = 1; } else { if (o._dodgeOn) jumpAt = -1; o._sig = null; o._dodgeOn = 0; } }
      if (o.god) S.C.inv = 5;
      if (S.tut && GhostStages.TUT[S.tut.i].goal === 'up') IN.held.u = 1;
    } else if (S.mode === 'continue') { IN.down('a', 1); }
    else if (S.mode === 'clear' && S.t > 400) { IN.down('a', 1); }
    const pm = S.mode, pt = S.tut && S.tut.i; G.step();
    if (G.S.tut && (G.S.tut.i !== lastI)) { log.push('lesson ' + (G.S.tut.i + 1) + ' f' + f); lastI = G.S.tut.i; }
    if (G.S.tut && G.S.pops.some(p => p.n === 'TRY AGAIN!' && p.t === 90)) log.push('retry ' + (G.S.tut.i + 1) + ' f' + f);
    if (G.S.mode === 'dying' && pm === 'play') { stats.deaths++; log.push('die ' + G.S.why + ' st' + G.S.stage + ' x=' + Math.round(G.S.C.x) + ' y=' + Math.round(G.S.C.y) + ' bat=' + Math.round(G.S.bat) + ' gh=' + JSON.stringify(G.S.gh.map(g => [g.k, Math.round(g.x - G.S.C.x), Math.round(g.y - G.S.C.y), g.lit ? 1 : 0])) + (G.S.boss ? ' boss ' + G.S.boss.st : '')); }
    if (G.S.mode !== pm) { stats.modes[G.S.mode] = (stats.modes[G.S.mode] || 0) + 1; if (G.S.mode === 'clear' || G.S.mode === 'ending' || G.S.mode === 'gameover') log.push(G.S.mode + ' st' + G.S.stage + ' f' + f + ' score ' + G.S.score); }
    if (G.S.mode === 'clear' && pm !== 'clear' && o.stopAtClear) break;
    if (G.S.mode === 'title' || G.S.mode === 'entry') break;
    if (o.until && eval(o.until)) break;
  }
  IN.clear();
  const S = G.S; return { log, stats, mode: S.mode, stage: S.stage, x: S.C && Math.round(S.C.x), caught: S.caught, score: S.score, boss: S.boss && { st: S.boss.st, hp: S.boss.hp, dead: S.boss.dead } };
};
