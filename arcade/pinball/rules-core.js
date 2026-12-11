/* =====================================================================
   Pinball — the rules' common part (every table): players and balls, serving, ball save, the tilt, the end-of-ball bonus,
   the scoop/kickback service, the lamp states (on / blink / fast / chase), the display's shows and the score digits.
   A table's rules (pinball/tables/<name>-rules.js) build on this: PinRulesCore(api, table) → core; the table hooks into
   core.on.<event> and draws its own lamps and shows.
   ===================================================================== */
(function (root) {
  'use strict';
  function Core(api, opt) {
    const W = api.world, T = api.T;
    const C = {
      players: [], cur: 0, ball: 0, balls: opt.balls || 3, state: 'attract', t: 0,
      saveT: 0, saveLen: opt.ballSave || 10, saveUsed: false, saveArmed: false,
      tiltWarn: 0, tilted: false, lastWarn: -9, inPlay: 0, plunged: false, multiball: false,
      lamps: {}, shows: [], timers: [], on: {}, hi: +(localStorage.getItem('pin-hi-' + T.meta.name) || 0),
      get p() { return C.players[C.cur]; },
    };
    /* ---- lamps: id → { m: 'on'|'blink'|'fast'|'slow'|'off', c: [r,g,b] (optional), ph: phase } ---- */
    C.lamp = (id, m, c) => { C.lamps[id] = m ? { m, c, ph: C.lamps[id] && C.lamps[id].m === m ? C.lamps[id].ph : C.t } : null; };
    C.lampsOff = () => { C.lamps = {}; };
    const idx = {}; T.lamps.forEach((l, i) => { idx[l.id] = i; });
    C.lampValue = (i, l, now) => {
      if (C.state === 'attract' || C.state === 'over') return attractLamp(i, l, now);
      if (C.override) { const v = C.override(i, l, now); if (v !== undefined) return v; }
      const s = C.lamps[l.id]; if (!s) return null;
      const c = s.c || l.color, dt = C.t - s.ph;
      let k = 1;
      if (s.m === 'blink') k = (Math.floor(dt * 4) % 2) ? .08 : 1;
      else if (s.m === 'fast') k = (Math.floor(dt * 10) % 2) ? .08 : 1;
      else if (s.m === 'slow') k = .55 + .45 * Math.cos(dt * Math.PI * 1.6);
      else if (s.m === 'dim') k = .3;
      return [c[0], c[1], c[2], k];
    };
    // the attract show: a sweep up the table, then a rotating sparkle, then everything breathing
    function attractLamp(i, l, now) {
      const ph = Math.floor(now / 6) % 3, c = l.color;
      if (ph === 0) { const y = (now * 700) % 1600 - 200, d = Math.abs(l.y - y); return [c[0], c[1], c[2], Math.max(0, 1 - d / 160)]; }
      if (ph === 1) { const a = Math.atan2(l.y - 470, l.x - 238), k = (Math.sin(a * 2 - now * 5) + 1) / 2; return [c[0], c[1], c[2], Math.pow(k, 3)]; }
      return [c[0], c[1], c[2], .35 + .35 * Math.sin(now * 2 + i * .7)];
    }
    /* ---- timers ---- */
    C.after = (sec, fn, tag) => { const o = { at: C.t + sec, fn, tag }; C.timers.push(o); return o; };
    C.cancel = tag => { C.timers = C.timers.filter(o => o.tag !== tag); };
    /* ---- shows on the display: { dur, draw(g, w, h, k, t), pri } — the highest priority plays, others wait ---- */
    C.show = (o) => { o.t0 = null; o.pri = o.pri || 1; if (o.replace) C.shows = C.shows.filter(s => s.tag !== o.tag); C.shows.push(o); C.shows.sort((a, b) => b.pri - a.pri); };
    C.score = (n, why) => { if (C.tilted || C.state !== 'play') return 0; n = Math.round(n / 10) * 10; C.p.score += n; return n; };
    /* ---- the flow ---- */
    C.start = (n) => {
      C.players = []; for (let i = 0; i < (n || 1); i++) C.players.push(Object.assign({ score: 0, ball: 1, extra: 0 }, opt.newPlayer ? opt.newPlayer() : {}));
      C.cur = 0; C.state = 'play'; C.done = false; C.shows = []; C.timers = []; W.trough = T.troughN; W.balls.length = 0;
      api.music && api.music(true);
      startBall();
    };
    function startBall() {
      C.tilted = false; C.tiltWarn = 0; W.setTilt(false); C.multiball = false; C.saveUsed = false; C.saveArmed = true; C.saveT = 0; C.plunged = false;
      C.lampsOff(); C.on.ballStart && C.on.ballStart(C.p);
      serve();
    }
    function serve() { const b = W.serve(); if (b) C.inPlay++; return b; }
    C.addBall = (delay) => { C.after(delay || 0, () => { serve(); C.after(.35, () => W.autoLaunch(4300 + Math.random() * 300)); }); };
    C.saveOn = (sec) => { C.saveT = C.t + sec; C.saveArmed = false; };
    C.ballSaveActive = () => C.t < C.saveT;
    C.event = (e) => {
      if (C.state !== 'play') return;
      if ((e.type === 'plunge' && e.k > .08) || e.type === 'launch') { if (!C.plunged) { C.plunged = true; if (C.saveArmed) C.saveOn(C.saveLen); C.on.plunge && C.on.plunge(e); } }
      if (e.type === 'nudge') {
        if (e.bob > (opt.tiltBob || 700) && C.t - C.lastWarn > 1) { C.lastWarn = C.t; C.tiltWarn++; if (C.tiltWarn >= 3) tilt(); else { C.on.tiltWarn && C.on.tiltWarn(C.tiltWarn); api.sound('tilt'); } }
      }
      if (e.type === 'drain') { W.trough++; C.inPlay = Math.max(0, C.inPlay - 1); drained(e); return; }
      if (C.tilted) return;
      C.on.event && C.on.event(e);
    };
    function tilt() { C.tilted = true; W.setTilt(true); C.saveT = 0; C.on.tilt && C.on.tilt(); }
    function drained() {
      if (C.inPlay > 0) { if (C.multiball && C.inPlay === 1 && !C.ballSaveActive()) { C.multiball = false; C.on.multiballEnd && C.on.multiballEnd(); } else if (C.multiball && C.ballSaveActive()) { C.addBall(.6); } return; }
      if (!C.tilted && C.ballSaveActive()) { C.on.ballSaved && C.on.ballSaved(); C.saveT = 0; C.addBall(.8); return; }
      if (C.multiball) { C.multiball = false; C.on.multiballEnd && C.on.multiballEnd(); }
      C.state = 'bonus'; C.on.ballEnd && C.on.ballEnd(C.p, C.tilted, () => nextBall());
    }
    function nextBall() {
      C.state = 'play'; W.setTilt(false);
      const p = C.p;
      if (p.extra > 0) { p.extra--; C.on.shootAgain && C.on.shootAgain(); startBall(); return; }
      p.ball++;
      let n = C.players.length, k = 0;
      do { C.cur = (C.cur + 1) % n; k++; } while (k <= n && C.players[C.cur].ball > C.balls);
      if (C.players[C.cur].ball > C.balls) { gameOver(); return; }
      C.on.playerUp && C.on.playerUp(C.cur);
      startBall();
    }
    function gameOver() {
      C.state = 'over'; api.music && api.music(false);
      const best = Math.max.apply(null, C.players.map(p => p.score));
      if (best > C.hi) { C.hi = best; localStorage.setItem('pin-hi-' + T.meta.name, best); C.newHi = true; } else C.newHi = false;
      C.on.gameOver && C.on.gameOver(best);
      C.after(5, () => { C.state = 'attract'; C.done = true; });
    }
    C.tick = (dt) => {
      C.t += dt;
      for (let i = 0; i < C.timers.length; i++) { const o = C.timers[i]; if (C.t >= o.at) { C.timers.splice(i--, 1); o.fn(); } }
      // a safety net: a ball never stays in a scoop (a tilt, a missed rule) for more than 6 s
      T.scoops.forEach(S => { if (S.held.length) { S.wd = (S.wd || 0) + dt; if (S.wd > 6) { S.wd = 0; W.eject(S.id); } } else S.wd = 0; });
      C.on.tick && C.on.tick(dt);
    };
    /* ---- the display ---- */
    C.dmd = (g, w, h, now) => {
      while (C.shows.length) { const s = C.shows[0]; if (s.t0 == null) s.t0 = now; const k = (now - s.t0) / s.dur; if (k >= 1) { C.shows.shift(); continue; } g.save(); s.draw(g, w, h, k, now - s.t0); g.restore(); return; }
      C.on.dmdIdle ? C.on.dmdIdle(g, w, h, now) : null;
    };
    C.fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return C;
  }
  /* small DMD drawing helpers (a 128×32 grey canvas) */
  Core.txt = (g, s, x, y, px, opt) => { opt = opt || {}; g.font = `${opt.w || 700} ${px}px ${opt.f || '"Arial Narrow", "Helvetica Neue", Arial, "Hiragino Sans", sans-serif'}`; g.textAlign = opt.a || 'center'; g.textBaseline = 'middle'; g.fillStyle = opt.c || '#fff'; if (opt.max) g.fillText(s, x, y, opt.max); else g.fillText(s, x, y); };
  root.PinRulesCore = Core;
})(typeof self !== 'undefined' ? self : this);
