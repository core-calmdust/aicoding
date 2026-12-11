/* =====================================================================
   Pinball — "からくり天文台": the rules. The goal: complete the star chart.
   Shots: the left orbit (spinner), the drop bank, the telescope ramp (left), the dome (scoop), the green stand-ups,
   the eclipse ramp (right), the right orbit; the top lanes over the bumpers; the upper flipper's three targets.
     · the dome (lit at the start) starts an observation round: tonight's constellation (it changes every round) lights
       3 / 4 / 5 / 5 shots by rank, its arrows flash in its colour and its stars wait on the centre dial; each lit shot
       catches a star; all of them in time (40 / 38 / 35 / 30 s) complete the constellation
     · a round that runs out clouds over: the dome goes dark, the two green stand-ups relight it; a round lost to the
       drain is not lost: the dome stays lit. The drop bank adds 10 s during a round (else it relights the kickback)
     · each constellation lights the lock: the dome (or the telescope ramp, its diverter switched) takes the ball up into the
       dome, where it waits on the gallery; after the third constellation the dome lets the two locked balls and the new one
       out → the eclipse multiball (3 balls): jackpots on both ramps,
       after both the super jackpot (totality) at the dome; its end promotes: apprentice → assistant → astronomer → director
     · the director's dome starts the wizard mode GRAND ORRERY (4 balls, every shot a jackpot, the dome a 5× super)
     · skill shot: the flashing top lane (the flippers move it before the plunge); super skill shot: plunge with the left
       flipper held, then make the telescope ramp in 8 s · lanes (lane change with the flippers) → bonus ×2…×5
     · once a round the orrery's magnet takes a ball off the top arch, swings it round the sun and gives a star; the comet
       sweeps across the dome's front in a round and the eclipse (+5 s / the jackpot up); the dome's doors rise for the extra
       ball and the wizard
     · the right bulge's stand-ups light the extra ball at the dome; the spinner relights the kickback; combos between shots
   ===================================================================== */
(function (root) {
  'use strict';
  const Core = root.PinRulesCore;
  const SHOTS = ['orbL', 'drop', 'rampL', 'scoop', 'tgt', 'rampR', 'orbR'];
  const ARROW = { orbL: 'aOrbL', drop: 'aDrop', rampL: 'aRampL', scoop: 'aScoop', tgt: 'aTgt', rampR: 'aRampR', orbR: 'aOrbR' };
  const I = root.PinI18n || { table: {}, font: null };
  const S = I.table.observatory || {};
  const FJ = I.font;
  const txt = (g, s, x, y, px, o) => Core.txt(g, s, x, y, px, Object.assign({ f: FJ || undefined }, o || {}));

  const POOL = ['orbL', 'drop', 'rampL', 'tgt', 'rampR', 'orbR'];
  const KEYS = ['orion', 'cygnus', 'scorpius', 'lyra', 'cassiopeia', 'pegasus'];
  const ORDER = ['lyra', 'cassiopeia', 'cygnus', 'orion', 'scorpius', 'pegasus', 'cygnus', 'lyra', 'orion', 'pegasus', 'scorpius', 'cassiopeia'];
  // a round by rank: how many stars, how many seconds
  const STAGE = [{ n: 3, t: 40 }, { n: 4, t: 38 }, { n: 5, t: 35 }, { n: 5, t: 30 }];
  const COL = { orion: [.55, .72, 1], cygnus: [.5, 1, .92], scorpius: [1, .45, .32], lyra: [.78, .6, 1], cassiopeia: [1, .62, .9], pegasus: [.55, 1, .55] };
  const GOLD = [1, .82, .38], WHITE = [1, 1, 1];

  function rules(A) {
    const W = A.world, T = A.T;
    const C = Core(A, { balls: 3, ballSave: 10, newPlayer: () => ({ lanes: [0, 0, 0], bx: 1, dust: 0, caught: 0, consts: 0, rank: 0, rounds: 0, obs: 0, domeLit: true, tg: { t1: 0, t2: 0 }, up: { u1: 0, u2: 0, u3: 0 }, ebLit: false, ebGot: 0, locks: 0, lockLit: false, kick: true, spins: 0, ramps: 0, orbits: 0, mb: 0, wizards: 0, jpBase: 500000, wizLit: false }) });
    const au = () => A.audio;
    const chime = (n, l) => au() && au().chime(n, l);
    let round = null, mb = null, skill = null, lastShot = { t: -9, n: 0, id: null };
    let physLocked = 0;   // balls up in the dome now (they go back to the trough at the end of the ball; the count stays the player's)
    const nameOf = key => S.modes[KEYS.indexOf(key)] || key.toUpperCase();
    const fmt = C.fmt;
    const fill = (s, o) => String(s || '').replace(/\{(\w+)\}/g, (_, k) => o[k]);

    /* ---------------- helpers ---------------- */
    function award(n, title, sub, lvl, pri) {
      const got = C.score(n);
      if (title) C.show({ dur: lvl === 'x' ? 2.6 : lvl === 'l' ? 1.8 : 1.2, pri: pri || 2, draw: (g, w, h, k, t) => { flashBg(g, w, h, t); txt(g, title, w / 2, sub === false ? 16 : 10, title.length > 12 ? 11 : 13, { max: w - 6 }); if (sub !== false) txt(g, sub || fmt(got), w / 2, 24, 12, { max: w - 6 }); } });
      return got;
    }
    function flashBg(g, w, h, t) { if (t < .25 && Math.floor(t * 16) % 2 === 0) { g.fillStyle = '#555'; g.fillRect(0, 0, w, h); } }
    const pick = (n, from) => { const a = from.slice(), out = []; while (out.length < n && a.length) out.push(a.splice(Math.floor(Math.random() * a.length), 1)[0]); return out; };
    // what the dome does now (one meaning at a time, so the player always knows)
    function domeGoal() { const p = C.p; if (mb || round) return null; if (p.wizLit) return 'wiz'; if (p.lockLit) return 'lock'; if (p.domeLit) return 'round'; if (p.ebLit) return 'eb'; return null; }

    /* ---------------- the lamps: everything says what to shoot next ---------------- */
    function shotLamps() {
      SHOTS.forEach(s => C.lamp(ARROW[s], null));
      const p = C.p;
      if (mb) { mb.lit.forEach(s => C.lamp(ARROW[s], 'fast', mb.wiz ? WHITE : GOLD)); if (mb.superLit) C.lamp('aScoop', 'fast', WHITE); }
      else if (round) round.need.forEach(s => { if (!round.got.includes(s)) C.lamp(ARROW[s], 'fast', round.col); });
      else {
        const d = domeGoal();
        if (d === 'wiz') C.lamp('aScoop', 'fast', WHITE);
        else if (d === 'lock') { C.lamp('aScoop', 'fast', p.rounds >= 3 ? [1, .55, .25] : [1, .86, .5]); C.lamp('aRampL', 'blink', [1, .86, .5]); }
        else if (d === 'round') C.lamp('aScoop', 'blink', [.8, .9, 1]);
        else if (d === 'eb') C.lamp('aScoop', 'slow', [1, .55, .2]);
        if (!p.domeLit && !p.wizLit) C.lamp('aTgt', 'blink', [.5, 1, .6]);
      }
      if (skill && skill.sup) C.lamp('aRampL', 'fast', WHITE);
    }
    function refresh() {
      const p = C.p;
      [1, 2, 3].forEach(i => C.lamp('lane' + i, skill && !skill.used && skill.lane === i - 1 ? 'fast' : p.lanes[i - 1] ? 'on' : null));
      [2, 3, 4, 5].forEach(i => C.lamp('bx' + i, p.bx >= i ? 'on' : p.bx + 1 === i && p.lanes.filter(Boolean).length === 2 ? 'blink' : null));
      // the star chart: tonight's stars
      for (let i = 1; i <= 5; i++) {
        let m = null, c;
        if (mb) { m = mb.wiz ? 'fast' : 'slow'; c = mb.wiz ? WHITE : GOLD; }
        else if (round && i <= round.n) { m = i <= round.got.length ? 'on' : 'blink'; c = round.col; }
        C.lamp('star' + i, m, c);
      }
      for (let i = 1; i <= 4; i++) C.lamp('rank' + i, i <= p.rank + 1 ? 'on' : (mb && !mb.wiz && i === p.rank + 2) ? 'blink' : null);
      for (let i = 1; i <= 3; i++) C.lamp('round' + i, mb && !mb.wiz ? 'fast' : p.rounds >= i ? 'on' : (round && i === p.rounds + 1) ? 'blink' : null);
      C.lamp('wizard', mb && mb.wiz ? 'fast' : p.wizLit ? 'blink' : null);
      C.lamp('jackpot', mb ? 'fast' : null);
      C.lamp('extra', p.ebLit ? 'blink' : null);
      C.lamp('kickback', p.kick ? 'on' : null); W.armKicker('kick', p.kick);
      const relight = !p.domeLit && !p.wizLit && !round && !mb;
      C.lamp('t1', p.tg.t1 ? 'on' : relight ? 'fast' : 'dim'); C.lamp('t2', p.tg.t2 ? 'on' : relight ? 'fast' : 'dim');
      ['u1', 'u2', 'u3'].forEach(u => C.lamp(u, p.up[u] ? 'on' : (!p.ebGot && !p.ebLit) ? 'dim' : null));
      ['d1', 'd2', 'd3'].forEach((d, i) => C.lamp(d, T.drops[i].down ? null : (round ? 'blink' : 'on'), round ? round.col : undefined));
      C.lamp('inL', 'on'); C.lamp('inR', 'on'); C.lamp('outL', null); C.lamp('outR', null);
      C.lamp('spin', !p.kick ? 'slow' : null);
      C.lamp('orbR', null);
      C.lamp('shootAgain', C.ballSaveActive() ? 'blink' : p.extra > 0 ? 'on' : null);
      shotLamps();
      A.toys.state.ready = !mb && !round && (p.domeLit || p.wizLit || p.lockLit);
      A.toys.state.active = !!round || !!(mb && mb.wiz);
      gimmicks();
    }
    // the moving parts follow the state: the telescope's diverter (to the dome while the lock is lit), the orrery's magnet (once
    // a round), the comet (a round, the eclipse), the dome's doors (the extra ball, the wizard)
    function gimmicks() {
      const p = C.p, on = C.state === 'play' && !C.tilted;
      W.setDiverter('rampL', on && domeGoal() === 'lock');
      W.armMagnet('orrery', on && !!round && round.mag === true);
      W.setMover('comet', on && (!!round || !!(mb && !mb.wiz)));
      const wings = on && ((p.ebLit && !mb) || !!(mb && mb.wiz));
      W.setLift('wingL', wings); W.setLift('wingR', wings);
      const ma = !!round && round.mag === true; C.lamp('magL', ma ? 'blink' : null); C.lamp('magR', ma ? 'blink' : null);
      const st = A.toys.state; st.locks = p.locks; st.lockLit = on && domeGoal() === 'lock'; st.eclipse = !!(mb && !mb.wiz); st.orrery = !!round && round.mag === true;
    }

    /* ---------------- the observation round: catch tonight's stars ---------------- */
    function startRound() {
      const p = C.p, key = ORDER[p.obs % ORDER.length], st = STAGE[Math.min(3, p.rank)];
      round = { key, col: COL[key], n: st.n, need: pick(st.n, POOL), got: [], t: st.t, t0: st.t, mag: true };
      p.domeLit = false; p.tg = { t1: 0, t2: 0 };
      chime(KEYS.indexOf(key), 'l'); au() && au().play('whoosh');
      C.show({ dur: 2.6, pri: 4, draw: (g, w, h, k, t) => { flashBg(g, w, h, t); constGlyph(g, key, 20, 16, 13, k, round ? round.got.length : 0, st.n); txt(g, nameOf(key), 82, 10, 13, { max: 88 }); txt(g, fill(S.catchN, { n: st.n }), 82, 24, 9, { max: 90 }); } });
      refresh();
    }
    function roundShot(s) {
      if (!round || !round.need.includes(s) || round.got.includes(s)) return false;
      const p = C.p; round.got.push(s); p.caught++;
      const n = round.got.length, v = C.score(100000 * (p.rank + 1) + 25000 * (n - 1));
      chime(n + 1, 'm'); au() && au().play('bell', { x: 880 + n * 110 }); A.flash(.25, .3, .45);
      if (n >= round.n) { clearRound(); return true; }
      const r = round;
      C.show({ dur: 1.3, pri: 3, replace: true, tag: 'star', draw: (g, w, h, k, t) => { flashBg(g, w, h, t); constGlyph(g, r.key, 20, 16, 13, 1, n, r.n); txt(g, '★ ' + n + ' / ' + r.n, 82, 10, 13); txt(g, fmt(v), 82, 24, 11); } });
      refresh(); return true;
    }
    function clearRound() {
      const p = C.p, r = round; round = null;
      p.rounds++; p.obs++; p.consts++; p.domeLit = true; p.lockLit = true;
      const v = C.score(500000 * (p.rank + 1) + 10000 * Math.ceil(r.t));
      chime(5, 'x'); A.flash(.6, .6, .8); A.shake(.5);
      const left = 3 - p.rounds;
      C.show({ dur: 2.8, pri: 5, draw: (g, w, h, k, t) => { flashBg(g, w, h, t); constGlyph(g, r.key, 20, 16, 13, 1, r.n, r.n, true); txt(g, nameOf(r.key) + ' ' + S.complete, 82, 9, 11, { max: 90 }); txt(g, t < 1.2 ? fmt(v) : t < 2 ? (left > 0 ? S.lockLit : S.eclReady) : left > 0 ? fill(S.toEclipse, { n: left }) : S.domeGo, 82, 23, 10, { max: 90 }); } });
      refresh();
    }
    function failRound() {
      const r = round; round = null; C.p.domeLit = false;
      au() && au().play('rumble', { v: .6 });
      C.show({ dur: 2.2, pri: 4, draw: (g, w, h, k, t) => { constGlyph(g, r.key, 20, 16, 13, 1, r.got.length, r.n); txt(g, S.fail, 82, 10, 12, { max: 90 }); txt(g, S.relight, 82, 24, 8, { max: 90 }); } });
      refresh();
    }

    /* ---------------- the eclipse multiball, the ranks, the wizard ---------------- */
    function startMB(wiz) {
      const p = C.p; p.mb++;
      if (wiz) p.wizLit = false;
      round = null;
      mb = { wiz: !!wiz, jps: 0, lit: new Set(wiz ? POOL : ['rampL', 'rampR']), superLit: false, jp: wiz ? 1000000 : p.jpBase };
      C.multiball = true;
      if (wiz) for (let i = 0; i < 3; i++) C.addBall(.8 + i * 1.1);
      else {
        // the eclipse: the ball that came in and the two locked ones come back out of the dome, one after another
        p.locks = 0; p.lockLit = false; W.parkMover('comet', 6.5);
        for (let i = 0; i < 2; i++) C.after(3.2 + i * 1.1, () => { if (C.state !== 'play' || !mb) return; if (physLocked > 0) physLocked--; else W.trough = Math.max(0, W.trough - 1); W.spawnEject('scoop'); C.inPlay++; A.toys.state.release = (A.toys.state.release || 0) + 1; });
      }
      C.saveOn(wiz ? 20 : 15);
      au() && au().play('rumble', { v: 2 }); chime(0, 'x');
      C.show({ dur: 3, pri: 6, draw: (g, w, h, k, t) => { eclipseAnim(g, w, h, k); txt(g, wiz ? S.wiz : S.mb, w / 2, 26, 11, { max: w - 4 }); } });
      A.flash(.6, .45, .25); A.shake(1);
      refresh();
    }
    function mbShot(s) {
      if (!mb) return false;
      if (mb.superLit && s === 'scoop') {
        award(mb.jp * (mb.wiz ? 5 : 3), mb.wiz ? S.wiz : S.sjp, null, 'x', 6);
        mb.superLit = false; mb.jps = 0; mb.lit = new Set(mb.wiz ? POOL : ['rampL', 'rampR']); mb.jp += mb.wiz ? 250000 : 100000;
        chime(3, 'x'); A.flash(1, .9, .6); A.shake(1.2); au() && au().play('bell', { x: 1320 }); refresh(); return true;
      }
      if (mb.lit.has(s)) {
        mb.lit.delete(s); mb.jps++; award(mb.jp, S.jp, null, 'l', 5); chime(mb.jps, 'l'); A.flash(.7, .55, .3); A.shake(.6);
        if (!mb.lit.size) { mb.superLit = true; C.show({ dur: 1.6, pri: 5, draw: (g, w, h, k, t) => { flashBg(g, w, h, t); txt(g, S.sjpLit, w / 2, 16, 11, { max: w - 4 }); } }); }
        refresh(); return true;
      }
      return false;
    }
    C.on.multiballEnd = () => {
      const p = C.p, m = mb; mb = null;
      if (m && !m.wiz) {
        p.rounds = 0; p.jpBase += 150000;
        if (p.rank < 3) {
          p.rank++;
          C.show({ dur: 2.6, pri: 5, draw: (g, w, h, k, t) => { flashBg(g, w, h, t); txt(g, S.promoted, w / 2, 9, 10, { max: w - 4 }); txt(g, S.ranks[p.rank], w / 2, 23, 13, { max: w - 4 }); } });
          chime(4, 'x');
        }
        if (p.rank >= 3) { p.wizLit = true; C.show({ dur: 2, pri: 4, draw: (g, w, h, k, t) => { flashBg(g, w, h, t); txt(g, S.wizReady, w / 2, 16, 11, { max: w - 4 }); } }); }
      } else if (m && m.wiz) { p.wizards++; p.rounds = 0; }
      refresh();
    };

    /* ---------------- events ---------------- */
    function shot(s) {
      if (C.t - lastShot.t < 3 && lastShot.id !== s) { lastShot.n++; if (lastShot.n >= 2) award(50000 * lastShot.n, lastShot.n + 'x ' + S.combo, null, 's', 2); } else lastShot.n = 1;
      lastShot.t = C.t; lastShot.id = s;
      if (mbShot(s)) return;
      roundShot(s);
    }
    C.on.ballStart = p => { round = null; mb = null; skill = { lane: Math.floor(Math.random() * 3), used: false, sup: false, t: 0 }; lastShot = { t: -9, n: 0 }; W.resetDrops('L'); refresh(); };
    C.on.plunge = () => { if (skill) { skill.t = C.t; const fl = T.flippers.find(f => f.side === 'left'); if (fl && fl.on) { skill.sup = true; C.show({ dur: 1.6, pri: 3, draw: (g, w, h) => { txt(g, S.superSkill, w / 2, 16, 13, { max: w - 4 }); } }); } } };
    C.on.event = e => {
      const p = C.p;
      if (e.type === 'flip' && e.on) {
        if (skill && !C.plunged) { skill.lane = (skill.lane + (e.side === 'left' ? 2 : 1)) % 3; }
        else { const l = p.lanes; p.lanes = e.side === 'left' ? [l[1], l[2], l[0]] : [l[2], l[0], l[1]]; }
        refresh(); return;
      }
      if (e.type === 'railOut' && e.made) {
        p.ramps++; C.score(10000);
        if (e.id === 'rampL' && skill && skill.sup && C.t - skill.t < 8) { skill.sup = false; skill.used = true; award(1000000, S.superSkill, null, 'x', 5); chime(5, 'x'); A.flash(.6, .6, .7); }
        shot(e.id === 'rampL' ? 'rampL' : 'rampR'); skillOff(); refresh(); return;
      }
      if (e.type === 'release' && e.id === 'orrery') { orreryStar(); return; }
      if (e.type !== 'sw') return;
      switch (e.dev) {
        case 'bumper': p.dust++; A.toys.state.spin = Math.min(3, A.toys.state.spin + .6); C.score(1000); break;
        case 'sling': C.score(110); break;
        case 'spinner': p.spins++; p.dust++; C.score(100); if (mb) mb.jp += 2500; if (!p.kick && p.spins % 25 === 0) { p.kick = true; C.show({ dur: 1.2, pri: 2, draw: (g, w, h) => txt(g, S.kick, w / 2, 16, 12, { max: w - 4 }) }); } refresh(); break;
        case 'rollover': rollover(e); break;
        case 'target':
          if (e.id === 't1' || e.id === 't2') {
            C.score(5000);
            if (!p.tg[e.id]) { p.tg[e.id] = 1; if (p.tg.t1 && p.tg.t2) { p.tg = { t1: 0, t2: 0 }; if (!p.domeLit && !round && !mb) { p.domeLit = true; C.show({ dur: 1.6, pri: 3, draw: (g, w, h, k, t) => { flashBg(g, w, h, t); txt(g, S.domeLit, w / 2, 10, 11, { max: w - 4 }); txt(g, S.domeGo, w / 2, 24, 9, { max: w - 4 }); } }); chime(2, 'm'); } else C.score(50000); } }
            shot('tgt');
          } else {
            C.score(5000);
            if (!p.up[e.id]) { p.up[e.id] = 1; if (p.up.u1 && p.up.u2 && p.up.u3) { p.up = { u1: 0, u2: 0, u3: 0 }; if (!p.ebGot && !p.ebLit) { p.ebLit = true; award(25000, S.ebLit, false, 'm', 3); chime(4, 'm'); } else if (!p.kick) { p.kick = true; award(50000, S.kick, false, 's', 2); } else award(100000, '★★★', null, 's', 2); } }
          }
          refresh(); break;
        case 'drop':
          C.score(3000); shot('drop');
          if (T.drops.every(d => d.down)) {
            C.score(25000);
            if (round) { round.t += 10; C.show({ dur: 1.2, pri: 3, draw: (g, w, h, k, t) => { flashBg(g, w, h, t); txt(g, S.more, w / 2, 16, 14, { max: w - 4 }); } }); chime(3, 'm'); }
            else if (!p.kick) { p.kick = true; C.show({ dur: 1.2, pri: 2, draw: (g, w, h) => txt(g, S.kick, w / 2, 16, 12, { max: w - 4 }) }); }
            C.after(.9, () => { W.resetDrops('L'); refresh(); });
          }
          refresh(); break;
        case 'scoop': scoop(e); break;
        case 'mover': comet(e); break;
        case 'magnet': if (round && round.mag === true) round.mag = 'ride'; C.score(25000); au() && au().play('whoosh'); A.toys.state.spin = 3; refresh(); break;
        case 'kicker': if (e.fired) { p.kick = false; C.score(5000); refresh(); } break;
      }
      if (e.dev !== 'rollover') skillOff();
    };
    // the orrery's catch: the ride round the sun brings down one of tonight's stars (the next one still waiting)
    function orreryStar() {
      if (round && round.mag === 'ride') {
        round.mag = 'used'; const s = round.need.find(x => !round.got.includes(x));
        C.show({ dur: 1.5, pri: 4, draw: (g, w, h, k, t) => { flashBg(g, w, h, t); txt(g, S.orrery, w / 2, 16, 12, { max: w - 4 }); } });
        if (s) roundShot(s); else refresh();
      } else refresh();
    }
    // the comet: hit from the front, it adds time to a round; in the eclipse it raises the jackpot
    function comet(e) {
      if (!e.below) return;
      const p = C.p; C.score(25000); au() && au().play('bell', { x: 1760 }); A.flash(.3, .4, .6);
      if (mb && !mb.wiz) { mb.jp += 50000; C.show({ dur: 1.2, pri: 3, replace: true, tag: 'comet', draw: (g, w, h, k, t) => { flashBg(g, w, h, t); txt(g, S.comet + ' · ' + S.jpUp, w / 2, 10, 10, { max: w - 4 }); txt(g, fmt(mb ? mb.jp : 0), w / 2, 24, 12); } }); }
      else if (round) { round.t = Math.min(round.t + 5, round.t0 + 20); C.show({ dur: 1.1, pri: 3, replace: true, tag: 'comet', draw: (g, w, h, k, t) => { flashBg(g, w, h, t); txt(g, S.comet, w / 2, 10, 11, { max: w - 4 }); txt(g, S.more5, w / 2, 24, 12, { max: w - 4 }); } }); }
    }
    function skillOff() { if (skill && C.plunged && !skill.sup && C.t - skill.t > .4) skill.used = true; }
    function rollover(e) {
      const p = C.p, id = e.id;
      if (/^lane/.test(id)) {
        const i = +id.slice(4) - 1; C.score(1000);
        if (skill && !skill.used && C.plunged) { skill.used = true; if (skill.lane === i) { award(250000 * p.ball, S.skill, null, 'l', 4); chime(4, 'l'); A.flash(.4, .35, .2); } }
        if (!p.lanes[i]) { p.lanes[i] = 1; if (p.lanes.every(Boolean)) { p.lanes = [0, 0, 0]; if (p.bx < 5) { p.bx++; award(0, S.bx + ' ' + p.bx + 'X', false, 'm', 3); } else award(100000, S.lanes, null, 'm', 3); chime(p.bx, 'm'); } }
        refresh(); return;
      }
      if (id === 'orbL' || id === 'orbR') { if (e.vy > 0) { p.orbits++; C.score(5000); shot(id); } return; }
      if (id === 'inL' || id === 'inR') { C.score(1000); return; }
      if (id === 'outL' || id === 'outR') { C.score(5000); return; }
    }
    function scoop(e) {
      const p = C.p; let wait = 1.1;
      W.parkMover('comet', 4);   // the comet keeps clear of the dome's eject (it waits at one end of its slot)
      shot('scoop');
      const d = domeGoal();
      if (d === 'wiz') { wait = 2.6; startMB(true); }
      else if (d === 'lock' && p.rounds >= 3) { wait = 2.4; startMB(false); }
      else if (d === 'lock') { lockBall(); return; }
      else if (d === 'round') { startRound(); wait = 2.2; }
      else if (!mb && !round) award(25000, null);
      // the extra ball is collected at the dome whenever it is lit (also with a round)
      if (p.ebLit && !mb) { p.ebLit = false; p.ebGot++; p.extra++; award(0, S.eb, false, 'x', 5); chime(0, 'x'); wait = Math.max(wait, 2); }
      refresh();
      C.after(wait, () => { while (W.heldIn('scoop')) W.eject('scoop'); A.toys.state.spin = 2; });
    }
    // a lock: the ball goes up into the dome (it stays there, shown on the gallery), a new ball is launched
    function lockBall() {
      const p = C.p; p.locks++; p.lockLit = false;
      const n = p.locks; C.score(100000 * n);
      chime(n + 2, 'l'); au() && au().play('rumble', { v: .8 }); A.flash(.45, .35, .2); A.shake(.4);
      C.show({ dur: 2.2, pri: 5, draw: (g, w, h, k, t) => { flashBg(g, w, h, t); txt(g, S.locked + ' ' + n, w / 2, 10, 13, { max: w - 4 }); txt(g, fill(S.toEclipse, { n: 3 - n }), w / 2, 24, 9, { max: w - 4 }); } });
      if (p.ebLit && !mb) { p.ebLit = false; p.ebGot++; p.extra++; award(0, S.eb, false, 'x', 5); }
      refresh();
      C.after(1.5, () => { if (!W.heldIn('scoop')) return; W.lockAway('scoop'); physLocked++; C.inPlay = Math.max(0, C.inPlay - 1); A.toys.state.lockIn = (A.toys.state.lockIn || 0) + 1; C.addBall(.5); refresh(); });
    }
    C.on.ballSaved = () => { C.show({ dur: 1.6, pri: 4, draw: (g, w, h, k, t) => { flashBg(g, w, h, t); txt(g, S.saved, w / 2, 16, 14, { max: w - 4 }); } }); chime(1, 's'); };
    C.on.tiltWarn = n => { C.show({ dur: 1.2, pri: 7, draw: (g, w, h, k, t) => { if (Math.floor(t * 8) % 2 === 0) txt(g, S.warn + (n > 1 ? ' ' + n : ''), w / 2, 16, 16); } }); A.shake(.8); };
    C.on.tilt = () => { round = null; mb = null; C.lampsOff(); gimmicks(); C.show({ dur: 3, pri: 9, draw: (g, w, h) => txt(g, S.tilt, w / 2, 16, 22) }); A.toys.state.ready = A.toys.state.active = false; };
    C.on.shootAgain = () => { C.show({ dur: 1.6, pri: 4, draw: (g, w, h, k, t) => { flashBg(g, w, h, t); txt(g, S.shootAgain, w / 2, 16, 14, { max: w - 4 }); } }); };
    C.on.playerUp = i => { C.show({ dur: 1.5, pri: 4, draw: (g, w, h) => txt(g, S.player + ' ' + (i + 1), w / 2, 16, 14) }); };
    C.on.ballEnd = (p, tilted, next) => {
      // a round in progress is not lost: the dome stays lit for the next ball
      if (round) { round = null; p.domeLit = true; }
      W.trough += physLocked; physLocked = 0; gimmicks(); W.setLift('wingL', false); W.setLift('wingR', false); W.setMover('comet', false); W.setDiverter('rampL', false); W.armMagnet('orrery', false);
      const parts = tilted ? [] : [[S.dust, p.dust * 1000], [S.ramp, p.ramps * 10000], [S.orbit, p.orbits * 5000], ['★', p.caught * 10000], [S.mode, p.consts * 100000]].filter(x => x[1] > 0);
      const base = parts.reduce((s, x) => s + x[1], 0), total = base * p.bx;
      const dur = tilted ? 1.2 : 1.1 + parts.length * .55 + 1.4;
      C.lampsOff();
      C.show({ dur, pri: 8, draw: (g, w, h, k, t) => {
        const i = Math.floor(t / .55);
        if (tilted) { txt(g, S.tilt, w / 2, 16, 20); return; }
        if (i < parts.length) { txt(g, S.bonus, w / 2, 8, 9); txt(g, parts[i][0] + '  ' + fmt(parts[i][1]), w / 2, 22, 13, { max: w - 4 }); }
        else if (i === parts.length) { txt(g, S.bonus + ' ' + fmt(base) + ' × ' + p.bx, w / 2, 16, 12, { max: w - 4 }); }
        else { txt(g, S.total, w / 2, 8, 9); txt(g, fmt(total), w / 2, 22, 16); }
      } });
      p.dust = 0; p.ramps = 0; p.orbits = 0; p.caught = 0; p.consts = 0; p.bx = p.extra > 0 ? p.bx : 1; p.lanes = [0, 0, 0];
      C.after(dur * .7, () => { if (!tilted && C.state === 'bonus') p.score += Math.round(total / 10) * 10; });
      C.after(dur, () => next());
    };
    C.on.gameOver = best => { C.show({ dur: 4.5, pri: 8, draw: (g, w, h, k) => { txt(g, C.newHi ? S.hi : S.over, w / 2, 9, 11); txt(g, fmt(best), w / 2, 23, 15); } }); };
    C.on.tick = dt => {
      if (round && !C.tilted && C.state === 'play') {
        // the clock stops while the ball sits in the dome or on the plunger
        if (!W.heldIn('scoop') && !W.carrying() && C.inPlay > 0) { const tb = round.t; round.t -= dt; if (Math.ceil(tb) !== Math.ceil(round.t) && round.t <= 5 && round.t > 0) au() && au().play('tick'); }
        if (round.t <= 0) failRound();
      }
      if (skill && !skill.used && C.plunged && C.t - skill.t > 7 && !skill.sup) skill.used = true;
      if (skill && skill.sup && C.t - skill.t > 8) { skill.sup = false; refresh(); }
      C.lamp('shootAgain', C.ballSaveActive() ? 'blink' : C.p && C.p.extra > 0 ? 'on' : null);
      if (skill && !C.plunged) [1, 2, 3].forEach(i => C.lamp('lane' + i, skill.lane === i - 1 ? 'fast' : C.p.lanes[i - 1] ? 'on' : null));
    };
    C.on.dmdIdle = (g, w, h, now) => {
      if (C.state === 'attract' || C.state === 'over') { attract(g, w, h, now); return; }
      const p = C.p; if (!p) return;
      if (round) {
        // the round: the constellation (caught stars bright, the rest blinking), its name, the clock, the score
        constGlyph(g, round.key, 20, 16, 13, 1, round.got.length, round.n, false, now);
        txt(g, nameOf(round.key), 44, 6, 8, { a: 'left', w: 600, max: 64 });
        const s = Math.max(0, Math.ceil(round.t)); if (s > 5 || Math.floor(now * 4) % 2) txt(g, s + '', w - 2, 6, 10, { a: 'right' });
        txt(g, fmt(p.score), 86, 19, 12, { max: 82 });
        txt(g, '★ ' + round.got.length + '/' + round.n, 86, 28.5, 7, { w: 500 });
        return;
      }
      txt(g, fmt(p.score), w / 2, 12, p.score >= 1e9 ? 14 : 16);
      // the bottom line: the next goal, blinking; every few seconds the ball and the rank
      let goal = null;
      if (mb) goal = mb.superLit ? S.sjpLit : 'JP ' + fmt(mb.jp);
      else if (!C.plunged) goal = S.skill;
      else { const d = domeGoal(); goal = d === 'wiz' ? S.wizReady : d === 'round' ? S.domeGo : !p.domeLit ? S.relight : null; }
      const alt = Math.floor(now / 3) % 3 === 2;
      if (goal && !alt) { if (mb || Math.floor(now * 2.5) % 4) txt(g, goal, w / 2, 27.5, 7, { w: 500, max: w - 4 }); }
      else {
        txt(g, S.ball + ' ' + p.ball + (C.players.length > 1 ? ' P' + (C.cur + 1) : ''), 3, 27.5, 7, { a: 'left', w: 600 });
        txt(g, S.ranks[p.rank], w / 2 + 6, 27.5, 7, { w: 500, max: 64 });
        txt(g, (p.bx > 1 ? '×' + p.bx + ' ' : '') + '◐'.repeat(p.rounds) + '○'.repeat(3 - p.rounds), w - 3, 27.5, 7, { a: 'right' });
      }
    };
    function attract(g, w, h, now) {
      const ph = Math.floor(now / 3.5) % 4;
      if (ph === 0) { txt(g, 'CLOCKWORK', w / 2, 9, 12, { f: 'Georgia, serif' }); txt(g, 'OBSERVATORY', w / 2, 23, 12, { f: 'Georgia, serif' }); }
      else if (ph === 1) { constGlyph(g, KEYS[Math.floor(now / 14) % 6], w / 2, 16, 13, (now % 3.5) / 3.5); }
      else if (ph === 2) { txt(g, S.hi, w / 2, 8, 9); txt(g, fmt(C.hi), w / 2, 22, 15); }
      else if (C.players.length) { txt(g, S.over, w / 2, 8, 9); txt(g, fmt(C.players[0].score), w / 2, 22, 15); }
      else { if (Math.floor(now * 2) % 2) txt(g, S.press, w / 2, 16, 11, { max: w - 4 }); }
    }
    // a constellation on the dots: its figure lines grow with the stars caught; the n target stars (spread over the figure)
    // are big when caught and blink while they wait; done = the whole figure drawn
    function constGlyph(g, key, cx, cy, sz, k, got, n, done, now) {
      const D = A.theme.CONST[key]; if (!D) return;
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9; D.s.forEach(([u, v]) => { x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v); });
      const sc = sz * 2 / Math.max(x1 - x0, y1 - y0, .5), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
      const pt = i => [cx + (D.s[i][0] - mx) * sc, cy - (D.s[i][1] - my) * sc];
      const tgt = []; if (n) for (let j = 0; j < n; j++) tgt.push(Math.round(j * (D.s.length - 1) / Math.max(1, n - 1)));
      const frac = done ? 1 : n ? (got || 0) / n : Math.min(1, k * 2.2);
      g.strokeStyle = done ? '#bbb' : '#666'; g.lineWidth = 1; const nl = Math.ceil(D.l.length * frac);
      D.l.slice(0, nl).forEach(([a, b]) => { const p = pt(a), q = pt(b); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); });
      const blink = Math.floor((now != null ? now : C.t) * 4) % 2;
      D.s.forEach((_, i) => {
        const p = pt(i), j = tgt.indexOf(i), x = Math.round(p[0]), y = Math.round(p[1]);
        if (j < 0) { g.fillStyle = '#777'; g.fillRect(x - 1, y - 1, 2, 2); return; }
        if (done || j < (got || 0)) { g.fillStyle = '#fff'; g.fillRect(x - 2, y - 1, 4, 2); g.fillRect(x - 1, y - 2, 2, 4); }
        else if (blink) { g.fillStyle = '#999'; g.fillRect(x - 1, y - 1, 2, 2); g.strokeStyle = '#999'; g.strokeRect(x - 2.5, y - 2.5, 5, 5); }
      });
    }
    function eclipseAnim(g, w, h, k) {
      const cx = w / 2, cy = 11, r = 8, off = (1 - Math.min(1, k * 1.6)) * 20;
      g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
      if (k > .55) { g.fillStyle = '#777'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + k * 3; g.fillRect(cx + Math.cos(a) * (r + 2 + (i % 2) * 2), cy + Math.sin(a) * (r + 2 + (i % 2) * 2), 1.4, 1.4); } }
      g.fillStyle = '#000'; g.beginPath(); g.arc(cx + off, cy, r - .3, 0, Math.PI * 2); g.fill();
    }

    return {
      start: n => { C.start(n || 1); },
      event: e => C.event(e),
      tick: (dt) => C.tick(dt),
      lamp: (i, l, now) => C.lampValue(i, l, now),
      dmd: (g, w, h, now) => C.dmd(g, w, h, now),
      nudged() {},
      get over() { return C.done === true && C.state === 'attract'; },
      get score() { return C.p ? C.p.score : 0; },
      get ball() { return C.p ? C.p.ball : 0; },
      ballLabel: () => (C.p ? S.ball + ' ' + Math.min(C.p.ball, C.balls) : ''),
      core: C,
    };
  }
  (root.PinRules = root.PinRules || {}).observatory = rules;
})(typeof self !== 'undefined' ? self : this);
