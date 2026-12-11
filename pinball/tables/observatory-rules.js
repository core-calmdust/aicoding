/* =====================================================================
   Pinball — "からくり天文台": the rules.
   Shots: the left orbit (spinner), the drop bank, the telescope ramp (left), the dome (scoop), the stand-ups,
   the eclipse ramp (right), the right orbit; the top lanes over the bumpers; the upper flipper's three targets.
     · skill shot: the flashing top lane (flippers move it before the plunge); super skill shot: plunge with the left
       flipper held, then make the telescope ramp in 6 s
     · lanes (lane change with the flippers) → bonus ×2…×5
     · the two stand-ups light the dome → the dome starts the selected constellation (the slingshots move the selection)
       ORION / CYGNUS / SCORPIUS / LYRA / CASSIOPEIA / PEGASUS — 30 s each, each with its own shots
     · the drop bank lights a lock on the eclipse ramp; the third lock starts the eclipse multiball (3 balls):
       jackpots on both ramps, after two the super jackpot (totality) at the dome
     · all six constellations played → the dome lights the wizard mode "GRAND ORRERY" (4 balls, every shot lit)
     · the upper targets light the extra ball at the dome; the spinner relights the kickback; combos between shots
   ===================================================================== */
(function (root) {
  'use strict';
  const Core = root.PinRulesCore;
  const SHOTS = ['orbL', 'drop', 'rampL', 'scoop', 'tgt', 'rampR', 'orbR'];
  const ARROW = { orbL: 'aOrbL', drop: 'aDrop', rampL: 'aRampL', scoop: 'aScoop', tgt: 'aTgt', rampR: 'aRampR', orbR: 'aOrbR' };
  const JA = /^ja/.test((document.documentElement.lang || navigator.language || 'ja'));
  const S = JA ? {
    modes: ['オリオン', 'はくちょう', 'さそり', 'こと', 'カシオペヤ', 'ペガスス'], skill: 'スキルショット', superSkill: 'スーパースキル', ready: 'ドームで開始', locked: 'ロック', mb: '日食マルチボール', jp: 'ジャックポット', sjp: '皆既 スーパージャックポット', eb: 'エクストラボール', ebLit: 'エクストラボール点灯', bonus: 'ボーナス', total: '合計', tilt: 'ティルト', warn: '警告', saved: 'ボールセーブ', combo: 'コンボ', bx: 'ボーナス', kick: 'キックバック点灯', wiz: 'グランドオーラリー', wizReady: 'ドームでウィザード', player: 'プレイヤー', ball: 'ボール', over: 'ゲームオーバー', hi: 'ハイスコア', press: 'はじめるを押してね', shootAgain: 'もう一度', complete: '達成', lanes: 'レーン完成', mode: '星座モード', time: '残り', lockLit: 'ロック点灯', shoot: 'を狙え',
    goal: ['光るショットを狙え', '左右のランプを狙え', 'ドロップとスピナー', 'バンパーを鳴らせ', '5つのショットを全部', 'オービットを狙え'],
  } : {
    modes: ['ORION', 'CYGNUS', 'SCORPIUS', 'LYRA', 'CASSIOPEIA', 'PEGASUS'], skill: 'SKILL SHOT', superSkill: 'SUPER SKILL', ready: 'START AT DOME', locked: 'BALL LOCKED', mb: 'ECLIPSE MULTIBALL', jp: 'JACKPOT', sjp: 'TOTALITY SUPER JACKPOT', eb: 'EXTRA BALL', ebLit: 'EXTRA BALL LIT', bonus: 'BONUS', total: 'TOTAL', tilt: 'TILT', warn: 'WARNING', saved: 'BALL SAVED', combo: 'COMBO', bx: 'BONUS', kick: 'KICKBACK LIT', wiz: 'GRAND ORRERY', wizReady: 'WIZARD AT DOME', player: 'PLAYER', ball: 'BALL', over: 'GAME OVER', hi: 'HIGH SCORE', press: 'PRESS START', shootAgain: 'SHOOT AGAIN', complete: 'COMPLETE', lanes: 'LANES COMPLETE', mode: 'CONSTELLATION', time: '', lockLit: 'LOCK IS LIT', shoot: '',
    goal: ['HIT THE LIT SHOTS', 'SHOOT THE RAMPS', 'DROPS AND SPINNER', 'RING THE BUMPERS', 'ALL FIVE SHOTS', 'SHOOT THE ORBITS'],
  };
  const FJ = '"Hiragino Sans", "Noto Sans JP", "Yu Gothic", sans-serif';
  const txt = (g, s, x, y, px, o) => Core.txt(g, s, x, y, px, Object.assign({ f: JA ? FJ : undefined }, o || {}));

  function rules(A) {
    const W = A.world, T = A.T;
    const C = Core(A, { balls: 3, ballSave: 10, newPlayer: () => ({ lanes: [0, 0, 0], bx: 1, stars: 0, done: [0, 0, 0, 0, 0, 0], played: [0, 0, 0, 0, 0, 0], sel: 0, modeLit: true, tg: { t1: 0, t2: 0 }, up: { u1: 0, u2: 0, u3: 0 }, locksLit: 0, locked: 0, ebLit: false, ebGot: 0, kick: true, spins: 0, ramps: 0, orbits: 0, jpBase: 500000, wizards: 0, mb: 0 }) });
    const au = () => A.audio;
    const chime = (n, l) => au() && au().chime(n, l);
    let mode = null, mb = null, skill = null, lastShot = { t: -9, n: 0, id: null }, scoopWait = 0, bonusShow = null;

    /* ---------------- helpers ---------------- */
    const fmt = C.fmt;
    function award(n, title, sub, lvl, pri) {
      const got = C.score(n);
      if (title) C.show({ dur: lvl === 'x' ? 2.6 : lvl === 'l' ? 1.8 : 1.2, pri: pri || 2, draw: (g, w, h, k, t) => { flashBg(g, w, h, t); txt(g, title, w / 2, sub === false ? 16 : 10, title.length > 12 ? 11 : 13, { max: w - 6 }); if (sub !== false) txt(g, sub || fmt(got), w / 2, 24, 12, { max: w - 6 }); } });
      return got;
    }
    function flashBg(g, w, h, t) { if (t < .25 && Math.floor(t * 16) % 2 === 0) { g.fillStyle = '#555'; g.fillRect(0, 0, w, h); } }
    function sel() { const p = C.p; for (let k = 0; k < 6; k++) { const i = (p.sel + k) % 6; if (!p.played[i]) return i; } return -1; }
    function allPlayed() { return C.p.played.every(Boolean); }
    function shotLamps() {
      // the arrows: what each shot does now (the highest-priority meaning wins)
      SHOTS.forEach(s => C.lamp(ARROW[s], null));
      const p = C.p;
      if (mb) { (mb.wiz ? SHOTS : ['rampL', 'rampR']).forEach(s => { if (mb.lit.has(s)) C.lamp(ARROW[s], 'fast', [1, .84, .4]); }); if (mb.superLit) C.lamp('aScoop', 'fast', [1, 1, 1]); }
      else if (mode) mode.def.lamps(mode).forEach(s => C.lamp(ARROW[s], 'fast', mode.color));
      if (!mb) {
        if (p.locksLit > 0 && !mode) C.lamp('aRampR', 'blink');
        if ((p.modeLit && !mode) || (allPlayed() && !mode)) C.lamp('aScoop', 'blink');
        if (p.ebLit) C.lamp('aScoop', 'slow', [1, .55, .2]);
      }
      if (skill && skill.sup) C.lamp('aRampL', 'fast', [1, 1, 1]);
    }
    function refresh() {
      const p = C.p;
      [1, 2, 3].forEach(i => C.lamp('lane' + i, skill && !skill.used && skill.lane === i - 1 ? 'fast' : p.lanes[i - 1] ? 'on' : null));
      [2, 3, 4, 5].forEach(i => C.lamp('bx' + i, p.bx >= i ? 'on' : p.bx + 1 === i && p.lanes.filter(Boolean).length === 2 ? 'blink' : null));
      for (let i = 0; i < 6; i++) { const lit = p.done[i] ? 'on' : p.played[i] ? 'dim' : null; C.lamp('mode' + (i + 1), mode && mode.i === i ? 'fast' : (!mode && p.modeLit && sel() === i) ? 'blink' : lit); }
      C.lamp('wizard', mb && mb.wiz ? 'fast' : allPlayed() ? 'blink' : null);
      for (let i = 1; i <= 3; i++) C.lamp('lock' + i, p.locked >= i ? 'on' : p.locked + p.locksLit >= i ? 'blink' : null);
      C.lamp('jackpot', mb ? 'fast' : null);
      C.lamp('extra', p.ebLit ? 'blink' : null);
      C.lamp('kickback', p.kick ? 'on' : null); W.armKicker('kick', p.kick);
      C.lamp('t1', p.tg.t1 ? 'on' : 'blink'); C.lamp('t2', p.tg.t2 ? 'on' : 'blink');
      ['u1', 'u2', 'u3'].forEach(u => C.lamp(u, p.up[u] ? 'on' : null));
      ['d1', 'd2', 'd3'].forEach((d, i) => C.lamp(d, T.drops[i].down ? null : 'on'));
      C.lamp('inL', 'on'); C.lamp('inR', 'on'); C.lamp('outL', null); C.lamp('outR', null);
      C.lamp('spin', mode && mode.def.key === 'scorpius' ? 'fast' : null);
      C.lamp('orbR', null);
      C.lamp('shootAgain', C.ballSaveActive() ? 'blink' : p.extra > 0 ? 'on' : null);
      shotLamps();
      A.toys.state.ready = !mb && !mode && (p.modeLit || allPlayed());
      A.toys.state.active = !!mode || !!(mb && mb.wiz);
    }

    /* ---------------- the modes ---------------- */
    const pick = (n, from, not) => { const a = from.filter(s => !(not || []).includes(s)); const out = []; while (out.length < n && a.length) out.push(a.splice(Math.floor(Math.random() * a.length), 1)[0]); return out; };
    const MODES = [
      { key: 'orion', color: [.6, .75, 1], start(m) { m.lit = pick(2, ['orbL', 'drop', 'rampL', 'tgt', 'rampR', 'orbR']); }, lamps: m => m.lit, shot(m, s) { if (!m.lit.includes(s)) return 0; m.lit = pick(2, ['orbL', 'drop', 'rampL', 'tgt', 'rampR', 'orbR'], [s]); return 150000 + 25000 * m.hits; } },
      { key: 'cygnus', color: [.55, 1, .95], start(m) { m.last = null; }, lamps: () => ['rampL', 'rampR'], shot(m, s) { if (s !== 'rampL' && s !== 'rampR') return 0; const alt = m.last && m.last !== s; m.last = s; return 200000 * (alt ? 2 : 1); } },
      { key: 'scorpius', color: [1, .42, .35], start(m) { W.resetDrops('L'); }, lamps: () => ['drop', 'orbL'], shot(m, s) { return s === 'drop' ? 75000 : 0; }, spin() { return 4000; } },
      { key: 'lyra', color: [.75, .62, 1], start(m) { m.pop = 30000; }, lamps: () => [], pop(m) { const v = m.pop; m.pop += 2000; return v; }, lane() { return 60000; } },
      { key: 'cassiopeia', color: [1, .7, .95], start(m) { m.lit = ['orbL', 'rampL', 'tgt', 'rampR', 'orbR']; }, lamps: m => m.lit, shot(m, s) { const i = m.lit.indexOf(s); if (i < 0) return 0; m.lit.splice(i, 1); if (!m.lit.length) { m.complete = true; return 1000000; } return 120000; }, need: 5 },
      { key: 'pegasus', color: [.6, 1, .6], start(m) { m.orb = 250000; }, lamps: () => ['orbL', 'orbR'], shot(m, s) { if (s === 'orbL' || s === 'orbR') { const v = m.orb; m.orb += 50000; return v; } if (s === 'rampL' || s === 'rampR') return 100000; return 0; } },
    ];
    function startMode(i) {
      const p = C.p, def = MODES[i];
      mode = { i, def, color: def.color, t: 30, hits: 0, total: 0 }; def.start(mode);
      p.played[i] = 1; p.modeLit = false; p.tg = { t1: 0, t2: 0 };
      chime(i, 'l'); au() && au().play('whoosh');
      C.show({ dur: 2.4, pri: 4, draw: (g, w, h, k, t) => { flashBg(g, w, h, t); constGlyph(g, def.key, 18, 16, 13, k); txt(g, S.modes[i], 78, 10, 13, { max: 90 }); txt(g, S.goal[i], 78, 24, 9, { max: 92 }); } });
      refresh();
    }
    function endMode() {
      if (!mode) return; const m = mode, p = C.p; mode = null;
      const need = m.def.need || 4;
      if (m.complete || m.hits >= need) { p.done[m.i] = 1; award(250000, S.modes[m.i] + ' ' + S.complete, null, 'l', 3); chime(m.i, 'x'); }
      else C.show({ dur: 1.4, pri: 2, draw: (g, w, h) => { txt(g, S.modes[m.i], w / 2, 10, 12); txt(g, fmt(m.total), w / 2, 24, 12); } });
      p.sel = (m.i + 1) % 6;
      if (allPlayed()) C.show({ dur: 2, pri: 3, draw: (g, w, h, k, t) => { flashBg(g, w, h, t); txt(g, S.wizReady, w / 2, 16, 12, { max: w - 4 }); } });
      refresh();
    }
    function modeShot(s) { if (!mode || !mode.def.shot) return; const v = mode.def.shot(mode, s); if (v) { mode.hits++; const got = C.score(v); mode.total += got; chime(mode.i + mode.hits, 'm'); C.show({ dur: 1, pri: 2, replace: true, tag: 'ms', draw: (g, w, h, k, t) => { flashBg(g, w, h, t); txt(g, S.modes[mode ? mode.i : 0], w / 2, 9, 10); txt(g, fmt(got), w / 2, 23, 15); } }); if (mode.complete) endMode(); else refresh(); } }

    /* ---------------- multiball ---------------- */
    function startMB(wiz) {
      const p = C.p; p.locked = 0; p.locksLit = 0; p.mb++;
      mb = { wiz: !!wiz, jps: 0, lit: new Set(wiz ? SHOTS.filter(s => s !== 'scoop') : ['rampL', 'rampR']), superLit: false, jp: wiz ? 1000000 : p.jpBase, t: 0 };
      C.multiball = true;
      const add = wiz ? 3 : 2; for (let i = 0; i < add; i++) C.addBall(.8 + i * 1.1);
      C.saveOn(wiz ? 20 : 15);
      au() && au().play('rumble', { v: 2 }); chime(0, 'x');
      C.show({ dur: 3, pri: 5, draw: (g, w, h, k, t) => { eclipseAnim(g, w, h, k); txt(g, wiz ? S.wiz : S.mb, w / 2, 26, 11, { max: w - 4 }); } });
      A.flash(.6, .45, .25); A.shake(1);
      refresh();
    }
    function mbShot(s) {
      if (!mb) return false;
      if (mb.superLit && s === 'scoop') { const v = award(mb.jp * (mb.wiz ? 5 : 3), mb.wiz ? S.wiz : S.sjp, null, 'x', 5); mb.superLit = false; mb.jps = 0; mb.lit = new Set(mb.wiz ? SHOTS.filter(x => x !== 'scoop') : ['rampL', 'rampR']); chime(3, 'x'); A.flash(1, .9, .6); A.shake(1.2); au() && au().play('bell', { x: 1320 }); refresh(); return true; }
      if (mb.lit.has(s)) { mb.lit.delete(s); mb.jps++; award(mb.jp, S.jp, null, 'l', 4); chime(mb.jps, 'l'); A.flash(.7, .55, .3); A.shake(.6); if (!mb.lit.size || (!mb.wiz && mb.jps >= 2)) { mb.superLit = true; } refresh(); return true; }
      return false;
    }

    /* ---------------- events ---------------- */
    function shot(s) {
      const p = C.p;
      // combos
      if (C.t - lastShot.t < 3 && lastShot.id !== s) { lastShot.n++; if (lastShot.n >= 2) award(50000 * lastShot.n, lastShot.n + 'x ' + S.combo, null, 's', 2); } else lastShot.n = 1;
      lastShot.t = C.t; lastShot.id = s;
      if (mbShot(s)) return;
      modeShot(s);
    }
    C.on.ballStart = p => { mode = null; mb = null; skill = { lane: Math.floor(Math.random() * 3), used: false, sup: false, t: 0 }; lastShot = { t: -9, n: 0 }; W.resetDrops('L'); refresh(); };
    C.on.plunge = () => { if (skill) { skill.t = C.t; const fl = T.flippers.find(f => f.side === 'left'); if (fl && fl.on) { skill.sup = true; C.show({ dur: 1.6, pri: 3, draw: (g, w, h) => { txt(g, S.superSkill, w / 2, 16, 13, { max: w - 4 }); } }); } } };
    C.on.event = e => {
      const p = C.p;
      if (e.type === 'flip' && e.on) {
        // lane change (and the skill lane before the plunge)
        if (skill && !C.plunged) { skill.lane = (skill.lane + (e.side === 'left' ? 2 : 1)) % 3; }
        else { const l = p.lanes; p.lanes = e.side === 'left' ? [l[1], l[2], l[0]] : [l[2], l[0], l[1]]; }
        refresh(); return;
      }
      if (e.type === 'railOut' && e.made) { p.ramps++; C.score(10000); if (e.id === 'rampL') { if (skill && skill.sup && C.t - skill.t < 8) { skill.sup = false; skill.used = true; award(1000000, S.superSkill, null, 'x', 5); chime(5, 'x'); A.flash(.6, .6, .7); } shot('rampL'); } else { if (p.locksLit > 0 && !mb && !mode) { p.locksLit--; p.locked++; chime(p.locked, 'm'); if (p.locked >= 3) startMB(false); else C.show({ dur: 1.6, pri: 3, draw: (g, w, h, k, t) => { flashBg(g, w, h, t); txt(g, S.locked + ' ' + p.locked, w / 2, 16, 14); } }); } shot('rampR'); } skillOff(); refresh(); return; }
      if (e.type !== 'sw') return;
      switch (e.dev) {
        case 'bumper': p.stars++; A.toys.state.spin = Math.min(3, A.toys.state.spin + .6); C.score(mode && mode.def.pop ? mode.def.pop(mode) : 1000); if (mode && mode.def.pop) { mode.hits++; mode.total += 0; } break;
        case 'sling': C.score(110); if (!mode && p.modeLit) { p.sel = (sel() + 1) % 6; let k = 0; while (p.played[p.sel] && k++ < 6) p.sel = (p.sel + 1) % 6; refresh(); } break;
        case 'spinner': p.spins++; C.score(mode && mode.def.spin ? mode.def.spin() : 100); if (mb) mb.jp += 2500; if (!p.kick && p.spins % 25 === 0) { p.kick = true; C.show({ dur: 1.2, pri: 2, draw: (g, w, h) => txt(g, S.kick, w / 2, 16, 12, { max: w - 4 }) }); refresh(); } break;
        case 'rollover': rollover(e); break;
        case 'target':
          if (e.id === 't1' || e.id === 't2') { C.score(5000); if (!p.tg[e.id]) { p.tg[e.id] = 1; if (p.tg.t1 && p.tg.t2) { p.tg = { t1: 0, t2: 0 }; if (!p.modeLit && sel() >= 0) { p.modeLit = true; C.show({ dur: 1.6, pri: 3, draw: (g, w, h, k, t) => { flashBg(g, w, h, t); txt(g, S.modes[sel()], w / 2, 10, 12); txt(g, S.ready, w / 2, 24, 9); } }); chime(2, 'm'); } else C.score(50000); } } shot('tgt'); }
          else { C.score(5000); if (!p.up[e.id]) { p.up[e.id] = 1; if (p.up.u1 && p.up.u2 && p.up.u3) { p.up = { u1: 0, u2: 0, u3: 0 }; if (!p.ebGot && !p.ebLit) { p.ebLit = true; award(25000, S.ebLit, false, 'm', 3); chime(4, 'm'); } else if (!p.kick) { p.kick = true; award(50000, S.kick, false, 's', 2); } else award(100000, '★★★', null, 's', 2); } } }
          refresh(); break;
        case 'drop': C.score(3000); if (T.drops.every(d => d.down)) { C.score(25000); if (!mode && !mb && p.locked + p.locksLit < 3) { p.locksLit++; C.show({ dur: 1.4, pri: 3, draw: (g, w, h, k, t) => { flashBg(g, w, h, t); txt(g, S.lockLit, w / 2, 16, 13, { max: w - 4 }); } }); chime(1, 'm'); } C.after(.9, () => W.resetDrops('L')); } shot('drop'); refresh(); break;
        case 'scoop': scoop(e); break;
        case 'kicker': if (e.fired) { p.kick = false; C.score(5000); refresh(); } break;
      }
      if (e.dev !== 'rollover') skillOff();
    };
    function skillOff() { if (skill && C.plunged && !skill.sup && C.t - skill.t > .4) skill.used = true; }
    function rollover(e) {
      const p = C.p, id = e.id;
      if (/^lane/.test(id)) {
        const i = +id.slice(4) - 1; C.score(mode && mode.def.lane ? mode.def.lane() : 1000);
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
      shot('scoop');
      if (!mb && !mode) {
        if (allPlayed()) { p.played = [0, 0, 0, 0, 0, 0]; p.done = [0, 0, 0, 0, 0, 0]; p.wizards++; wait = 2.6; startMB(true); }
        else if (p.modeLit && sel() >= 0) { startMode(sel()); wait = 2.2; }
        else if (p.ebLit) { p.ebLit = false; p.ebGot++; p.extra++; award(0, S.eb, false, 'x', 5); chime(0, 'x'); wait = 2; }
        else award(25000, null);
      } else if (p.ebLit && !mb) { p.ebLit = false; p.ebGot++; p.extra++; award(0, S.eb, false, 'x', 5); wait = 1.8; }
      refresh();
      C.after(wait, () => { while (W.heldIn('scoop')) W.eject('scoop'); A.toys.state.spin = 2; });
    }
    C.on.multiballEnd = () => { if (mb && !mb.wiz) C.p.jpBase += 100000; mb = null; refresh(); };
    C.on.ballSaved = () => { C.show({ dur: 1.6, pri: 4, draw: (g, w, h, k, t) => { flashBg(g, w, h, t); txt(g, S.saved, w / 2, 16, 14, { max: w - 4 }); } }); chime(1, 's'); };
    C.on.tiltWarn = n => { C.show({ dur: 1.2, pri: 6, draw: (g, w, h, k, t) => { if (Math.floor(t * 8) % 2 === 0) txt(g, S.warn + (n > 1 ? ' ' + n : ''), w / 2, 16, 16); } }); A.shake(.8); };
    C.on.tilt = () => { mode = null; mb = null; C.lampsOff(); C.show({ dur: 3, pri: 9, draw: (g, w, h) => txt(g, S.tilt, w / 2, 16, 22) }); A.toys.state.ready = A.toys.state.active = false; };
    C.on.shootAgain = () => { C.show({ dur: 1.6, pri: 4, draw: (g, w, h, k, t) => { flashBg(g, w, h, t); txt(g, S.shootAgain, w / 2, 16, 14, { max: w - 4 }); } }); };
    C.on.playerUp = i => { C.show({ dur: 1.5, pri: 4, draw: (g, w, h) => txt(g, S.player + ' ' + (i + 1), w / 2, 16, 14) }); };
    C.on.ballEnd = (p, tilted, next) => {
      endMode();
      const parts = tilted ? [] : [[S.modes[0] && '★', p.stars * 1000], ['RAMP', p.ramps * 10000], ['ORBIT', p.orbits * 5000], [S.mode, p.played.filter(Boolean).length * 25000 + p.done.filter(Boolean).length * 75000]].filter(x => x[1] > 0);
      const base = parts.reduce((s, x) => s + x[1], 0), total = base * p.bx;
      const dur = tilted ? 1.2 : 1.1 + parts.length * .55 + 1.4;
      C.lampsOff();
      C.show({ dur, pri: 7, draw: (g, w, h, k, t) => {
        const i = Math.floor(t / .55);
        if (tilted) { txt(g, S.tilt, w / 2, 16, 20); return; }
        if (i < parts.length) { txt(g, S.bonus, w / 2, 8, 9); txt(g, parts[i][0] + '  ' + fmt(parts[i][1]), w / 2, 22, 13, { max: w - 4 }); }
        else if (i === parts.length) { txt(g, S.bonus + ' ' + fmt(base) + ' × ' + p.bx, w / 2, 16, 12, { max: w - 4 }); }
        else { txt(g, S.total, w / 2, 8, 9); txt(g, fmt(total), w / 2, 22, 16); }
      } });
      p.stars = 0; p.ramps = 0; p.orbits = 0; p.bx = p.extra > 0 ? p.bx : 1; p.lanes = [0, 0, 0];
      C.after(dur * .7, () => { if (!tilted) { C.score(total); } });
      // (score() refuses while not playing: add directly)
      C.after(dur * .7 + .01, () => { if (!tilted && C.state === 'bonus') p.score += total; });
      C.after(dur, () => next());
      bonusShow = true;
    };
    C.on.gameOver = best => { C.show({ dur: 4.5, pri: 8, draw: (g, w, h, k) => { txt(g, C.newHi ? S.hi : S.over, w / 2, 9, 11); txt(g, fmt(best), w / 2, 23, 15); } }); };
    C.on.tick = dt => {
      if (mode && !C.tilted) { mode.t -= dt; if (mode.t <= 0) endMode(); }
      // the ball save lamp and the skill shot timing out
      if (skill && !skill.used && C.plunged && C.t - skill.t > 7 && !skill.sup) skill.used = true;
      if (skill && skill.sup && C.t - skill.t > 8) { skill.sup = false; refresh(); }
      C.lamp('shootAgain', C.ballSaveActive() ? 'blink' : C.p && C.p.extra > 0 ? 'on' : null);
      if (skill && !C.plunged) [1, 2, 3].forEach(i => C.lamp('lane' + i, skill.lane === i - 1 ? 'fast' : C.p.lanes[i - 1] ? 'on' : null));
    };
    C.on.dmdIdle = (g, w, h, now) => {
      if (C.state === 'attract' || C.state === 'over') { attract(g, w, h, now); return; }
      const p = C.p; if (!p) return;
      if (mode) {
        txt(g, S.modes[mode.i], 2, 5, 8, { a: 'left', w: 600 }); txt(g, Math.ceil(mode.t) + '', w - 2, 5, 9, { a: 'right' });
        txt(g, fmt(p.score), w / 2, 18, 15); txt(g, S.goal[mode.i], w / 2, 28.5, 7, { w: 500, max: w - 4 });
        return;
      }
      txt(g, fmt(p.score), w / 2, 13, p.score >= 1e9 ? 15 : 18);
      const bl = S.ball + ' ' + p.ball + (C.players.length > 1 ? '   P' + (C.cur + 1) : '');
      txt(g, bl, 3, 28, 8, { a: 'left', w: 600 });
      if (p.bx > 1) txt(g, '×' + p.bx, w - 3, 28, 8, { a: 'right' });
      if (mb) txt(g, 'JP ' + fmt(mb.jp), w / 2, 28, 8, { w: 600 });
      else if (C.multiball === false && !C.plunged) txt(g, S.skill, w / 2, 28, 7, { w: 500 });
    };
    function attract(g, w, h, now) {
      const ph = Math.floor(now / 3.5) % 4;
      if (ph === 0) { txt(g, 'CLOCKWORK', w / 2, 9, 12, { f: 'Georgia, serif' }); txt(g, 'OBSERVATORY', w / 2, 23, 12, { f: 'Georgia, serif' }); }
      else if (ph === 1) { constGlyph(g, ['orion', 'cygnus', 'scorpius', 'lyra', 'cassiopeia', 'pegasus'][Math.floor(now / 14) % 6], w / 2, 16, 13, (now % 3.5) / 3.5); }
      else if (ph === 2) { txt(g, S.hi, w / 2, 8, 9); txt(g, fmt(C.hi), w / 2, 22, 15); }
      else if (C.players.length) { txt(g, S.over, w / 2, 8, 9); txt(g, fmt(C.players[0].score), w / 2, 22, 15); }
      else { if (Math.floor(now * 2) % 2) txt(g, S.press, w / 2, 16, 11, { max: w - 4 }); }
    }
    function constGlyph(g, key, cx, cy, sz, k) {
      const D = A.theme.CONST[key]; if (!D) return; const pt = i => [cx + D.s[i][0] * sz - sz * .2, cy - D.s[i][1] * sz + sz * .5];
      g.strokeStyle = '#888'; g.lineWidth = 1; const n = Math.ceil(D.l.length * Math.min(1, k * 2.2));
      D.l.slice(0, n).forEach(([a, b]) => { const p = pt(a), q = pt(b); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); });
      g.fillStyle = '#fff'; D.s.forEach((_, i) => { const p = pt(i); g.fillRect(Math.round(p[0]) - 1, Math.round(p[1]) - 1, 2, 2); });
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
