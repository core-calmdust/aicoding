/* GHOST TAXI (ゴーストタクシー) — BITBOX, a 640×480 pseudo-3D driving game. claude/bitbox-taxi-spec.md is the spec.
   On the one night of the year the dead come home (the Night of Lanterns), the old ghost coach line has broken down and
   トモリ, a young cabbie who can see the dead from her late grandfather's cab OLD MOTH, drives them home before the
   dawn bell: through five districts, each with a quota of souls and a clock. A fare waits in a pillar of green light at
   the kerb; stop in it and they float in; the guide wisp ヒノコ flies ahead down the streets to where they are going,
   their candle burning down as you drive; stop in the gold light at the door. A fast ride pays a tip and buys time.
   The night traffic, cats, umbrellas, pumpkins, skeletons and road works are in the way; the SPIRIT DASH (A) turns the
   cab to a ghost for a moment that passes through them. Brake (B) to stop, to reverse, and with a turn to slide.
   Everything the game plays is in this.S (saves, run-ahead); the town (cells, textures, pictures) is made from S.si.
   Files: art.js (palette, the cars' 3D painter) · town.js (the towns) · tex.js (house fronts, ground) · sky.js ·
   props.js (sprites) · render.js (the ray caster) · game.js (this: driving, rules, HUD) · screens.js · select.js · tut.js
   · music.js · i18n.js · cab/ (the cabinet's print). */
(function () {
'use strict';
const { D, IN } = BB;
const A = window.TaxiArt, TW = window.TaxiTown, TX = window.TaxiTex, SK = window.TaxiSky, PR = window.TaxiProps, R = window.TaxiRender, { TP } = A;
const SW = 640, SH = 480, RECKEY = 'taxi';
const K = () => window.BBCard;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const wrapA = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const rnd = S => BB.rng(S);
// the palette's colours as BBCard fills (it looks colours up by key: the hex is its own key)
for (const h of Object.values(TP)) if (typeof h === 'string' && h[0] === '#' && !BB.RGB[h]) BB.RGB[h] = A.hex(h);

/* ---------------- tuning (claude/bitbox-taxi-spec.md §2) ---------------- */
const T = {
  VMAX: 0.13, VDASH: 0.2, ACC: 0.0034, BRAKE: 0.0085, REV: 0.04, DRAG: 0.0012,   // cells a frame
  TURN: 0.074, DRIFT_TURN: 1.5, GRIP: 0.7, DRIFT_GRIP: 0.94, SRAMP: 0.16,         // yaw (rad a frame at speed), lateral decay
  R: 0.26, CRASH_V: 0.045,                                                         // the cab's radius; a bump harder than this is a crash
  SP_COST: 34, DASH: 72, SP_DRIFT: 0.22, SP_NEAR: 9,                                // the spirit meter
  STOP_R: 1.15, STOP_V: 0.024, PERFECT_R: 0.42,                                     // stopping for a fare
  CAM_BACK: 2.15, EYE: 1.0, HOR: 192,
  BOARD: 48, ALIGHT: 50,
};
const MODES = {
  easy: { time: 1.25, candle: 1.35, cars: 0.7, haz: 0.7, cont: 3, wait: 1 },
  normal: { time: 1.0, candle: 1.0, cars: 1.0, haz: 1.0, cont: 3, wait: 0 },
  hard: { time: 0.88, candle: 0.85, cars: 1.35, haz: 1.3, cont: 1, wait: 0 },
};
const HAZ = { row: ['cat', 'kasa', 'cat', 'barrier'], canal: ['puddle', 'cat', 'barrier', 'hitodama', 'puddle'], fest: ['lion', 'kasa', 'cat', 'barrier', 'kasa'], hill: ['pumpkin', 'skel', 'hitodama', 'puddle', 'pumpkin'], tower: ['skel', 'barrier', 'hitodama', 'cat', 'pumpkin'], school: ['barrier'] };
const CARK = { row: ['coat', 'cab', 'red'], canal: ['truck', 'coat', 'hearse', 'red'], fest: ['red', 'coat', 'truck', 'cab'], hill: ['hearse', 'coat', 'hearse'], tower: ['coat', 'red', 'hearse', 'truck', 'cab'], school: ['coat'] };
// a tip by what is left of the candle
const TIER = [{ f: 0.62, word: 'SPOOKY FAST!', tip: 1.0, sec: 7, col: TP.gd3 }, { f: 0.3, word: 'NICE RIDE!', tip: 0.5, sec: 5, col: TP.gh3 }, { f: 0, word: 'THANKS…', tip: 0.15, sec: 3, col: TP.st6 }, { f: -1, word: 'TOO SLOW!', tip: 0, sec: 1, col: TP.rd4 }];

const G = {
  id: 'taxi', name: 'GHOST TAXI', screen: 'yoko', w: SW, h: SH, color: '#f2ac20',
  T, MODES, TIER,
  glow: 0,
  i18n: window.TaxiI18n || {},
  music: window.TaxiMusic,
  padLabels: { a: 'txDash', b: 'txBrake' },
  get cab() { return window.TAXI_CAB || null; },
  logoAt: [320, 118],
  S: null, lv: null,
  resumeSong(S) { return S && S.tut ? 'train' : 'st' + ((S && S.si) || 0); },
  saveLabel(S) { return 'DISTRICT ' + ((S.si || 0) + 1); },
  howKeys(touch) {
    return touch ? [['◀ ▶', 'txSteer'], ['A', 'txDash'], ['B', 'txBrake']]
      : [['← → / A D', 'txSteer'], ['Z / Space', 'txDash'], ['X / Shift / ↓', 'txBrake']];
  },
  get cab() { return window.TAXI_CAB || null; },   // cab/cabinet.js loads after this file
  boot() { this.S = this.attractState(); },
  attractState() { return { mode: 'title', t: 0 }; },
  playing() { const m = this.S && this.S.mode; return !!m && !['title', 'cast', 'scores', 'demo', 'howto'].includes(m); },
  noPause: ['entry', 'select', 'continue', 'story', 'intro', 'ending'],   // START advances the story there instead of pausing
  canSave() { const m = this.S && this.S.mode; return !this.S.tut && !this.S.demo && (m === 'play' || m === 'intro'); },
  snapshot() { return JSON.parse(JSON.stringify(this.S)); },
  restore(S) { this.S = S; this.lv = null; this.level(); },

  /* ---------------- records ---------------- */
  boardKey(gm) { return RECKEY + '-' + (gm || 'normal'); },
  scores(gm) {
    const r = BB.load();
    return (r.scores && r.scores[this.boardKey(gm)]) || [['TOM', 300000], ['HNK', 250000], ['MOI', 200000], ['UME', 160000], ['BON', 120000], ['NEK', 90000], ['KSA', 70000], ['BIT', 50000], ['BOX', 30000], ['OWL', 10000]].map(([n, s]) => ({ n, s }));
  },
  hiScore() { const S = this.S; return Math.max((this.scores(S && S.gm || 'normal')[0] || { s: 0 }).s, (S && S.score) || 0); },

  /* ---------------- a new run ---------------- */
  selectMode() { const r = BB.load(), g = r.gm && r.gm[RECKEY]; this.S = { mode: 'select', t: 0, sel: Math.max(0, ['easy', 'normal', 'hard'].indexOf(g)) }; if (this.S.sel < 0) this.S.sel = 1; },
  // the DEBUG MENU (js/debug.js, F3 in a build still being made): any district; the ending
  dbg: {
    stages() { return TW.STAGES.map(s => s.name); }, hold: { time: 'time' }, inv: false,
    jump(i) { const S = this.S; S.tut = null; S.si = i; this.startStage(true); },
    extra: [{ l: 'ENDING', run(o) { this.newGame(o.mode); const S = this.S; S.si = TW.STAGES.length - 1; this.startStage(true); S.mode = 'ending'; S.t = 0; Chip.stop(); Chip.play('ending'); } }],
  },
  newGame(gm) {
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    const M = MODES[gm];
    this.S = { mode: 'story', t: 0, gm, si: 0, score: 0, cont: M.cont, conts: 0, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), time: 0, nextExt: 1 };
    BB.dipRun(this.S, this.id);
    if (this.S.cont > 0 && !this.S.contAll && BB.dip(this.id).cont === 0) this.S.cont = M.cont;
    Chip.play('story');
  },
  // a district starts (or again after a continue): the clock, the cab at the start, the fares, the traffic
  startStage(again) {
    const S = this.S, lv = this.level(true), Tn = lv.T, st = Tn.st, M = MODES[S.gm] || MODES.normal;
    S.time = Math.round(st.time * 60 * M.time / BB.rk(S, 0.05));
    S.mode = 'intro'; S.t = 0;
    const s0 = Tn.start;
    S.P = { x: s0.x, y: s0.y, a: s0.a, vx: 0, vy: 0, sp: 0, sv: 0, dashT: 0, hitT: 0, drift: 0, mp: 68, rev: 0, dashN: 0, bump: 0, sk: 0 };
    S.done = 0; S.quota = st.quota; S.ride = null; S.board = null; S.alight = null; S.wait = []; S.spawnT = 0;
    S.fx = []; S.msg = []; S.crash = 0; S.perfect = 0; S.tips = 0; S.fares = 0; S.near = {}; S.stT = 0; S.tick = -1; S.shake = 0;
    S.cam = { x: s0.x - Math.cos(s0.a) * T.CAM_BACK, y: s0.y - Math.sin(s0.a) * T.CAM_BACK, a: s0.a, h: T.EYE, hor: T.HOR, roll: 0, near: 0, shx: 0, shy: 0 };
    S.wisp = { x: s0.x + Math.cos(s0.a) * 3, y: s0.y + Math.sin(s0.a) * 3, z: 0.9 };
    // the traffic and the things in the way
    S.cars = []; S.hz = [];
    const nCars = Math.round(st.carsN * M.cars * (S.tut ? 0 : 1) * BB.rk(S, 0.08));
    for (let k = 0; k < nCars; k++) this.addCar(k);
    const hk = HAZ[st.key] || [], nH = Math.round(st.hazN * M.haz * (S.tut ? 0 : 1) * BB.rk(S, 0.06));
    for (let k = 0; k < nH; k++) this.addHaz(hk[k % hk.length], k);
    // the first fares wait at once
    const nW = (S.tut ? 0 : 3 + (st.quota >= 6 ? 1 : 0)) + (S.tut ? 0 : M.wait);
    for (let k = 0; k < nW; k++) this.spawnFare(k === 0);
    Chip.stop(); Chip.play('intro');
  },
  // the district's town, textures and pictures, made from S.si (kept between frames, never in S)
  level(force) {
    const S = this.S, key = (S.tut ? 'T' : '') + (S.si || 0);
    if (this.lv && this.lv.key === key) return this.lv;
    // a few towns are kept (the title's, the demo's and the one being played), the oldest let go
    const C = this.lvs || (this.lvs = []);
    let lv = C.find(l => l.key === key);
    if (!lv) {
      const Tn = TW.build(S.si || 0, !!S.tut);
      lv = { key, T: Tn, W: TX.forTown(Tn), G: TX.ground(Tn), sky: SK.get(Tn.st.sky), map: null };
      C.push(lv); if (C.length > 3) C.shift();
    }
    return this.lv = lv;
  },

  /* ================= step ================= */
  step() {
    const S = this.S; S.t++;
    switch (S.mode) {
      case 'title': case 'cast': case 'scores': case 'demo': return this.stepAttract();
      case 'select': return this.stepSelect();
      case 'story': return this.stepStory();
      case 'intro': return this.stepIntro();
      case 'play': return this.stepPlay();
      case 'clear': return this.stepClear();
      case 'timeup': return this.stepTimeUp();
      case 'continue': return this.stepContinue();
      case 'gameover': if (S.t > 660 || (S.t > 70 && (IN.p('a') || IN.p('st') || IN.p('b')))) this.afterGame(); return;
      case 'ending': return this.stepEnding();
      case 'entry': return this.stepEntry();
    }
  },
  stepStory() {
    const S = this.S;
    if ((S.t > 30 && (IN.p('st') || IN.p('a'))) || S.t > (this.storyLen ? this.storyLen() : 1500)) { S.mode = 'pre'; this.startStage(false); if (this.onStart) this.onStart(); }
  },
  stepIntro() {
    const S = this.S;
    this.world(true);
    if (this.introSfx) this.introSfx(S.t);
    if (S.t >= 210 || (S.t > 60 && (IN.p('a') || IN.p('st')))) { S.mode = 'play'; S.t = 0; S.stT = 0; Chip.play(this.resumeSong(S)); Chip.sfx('go'); this.say('GO!', TP.gd3, 2); }
  },
  stepPlay() {
    const S = this.S;
    S.stT++;
    this.world(false);
    if (S.mode !== 'play') return;
    if (!S.tut) {
      S.time--;
      const sec = Math.ceil(S.time / 60);
      if (sec <= 10 && sec !== S.tick && S.time > 0) { S.tick = sec; Chip.sfx('tick'); }
      if (S.time <= 0) { S.time = 0; S.mode = 'timeup'; S.t = 0; Chip.stop(); Chip.play('timeup'); return; }
    }
    if (S.tut && this.stepTut) this.stepTut();
  },

  /* ---------------- one frame of the town: the cab, the fares, the traffic, the camera ---------------- */
  world(hold) {
    const S = this.S;
    this.drive(hold);
    this.stepCars(); this.stepHaz();
    if (!hold) this.fares();
    this.guide();
    this.camera();
    this.stepFx();
  },
  drive(hold) {
    const S = this.S, P = S.P, Tn = this.level().T, M = MODES[S.gm] || MODES.normal;
    const demo = S.demo, ai = demo || S.auto ? this.autopilot() : null;
    const held = k => ai ? !!ai[k] : IN.h(k), press = k => ai ? !!ai['p' + k] : IN.p(k);
    if (P.hitT > 0) P.hitT--;
    if (P.bump > 0) P.bump--;
    const frozen = hold || S.board || S.alight;
    let sx = (held('r') ? 1 : 0) - (held('l') ? 1 : 0);
    if (!ai && IN.ax != null && IN.ax !== 0 && Math.abs(IN.ax) > Math.abs(sx) * 0.5) sx = clamp(IN.ax * 1.15, -1, 1);
    const brake = held('b') || held('d');
    // the spirit dash
    if (!frozen && press('a')) {
      if (P.mp >= T.SP_COST && P.hitT <= 0) { P.mp -= T.SP_COST; P.dashT = T.DASH; P.dashN++; Chip.sfx('dash'); this.say('SPIRIT DASH!', TP.gh3, 1, 330); for (let k = 0; k < 18; k++) this.fx({ k: 'spark', rel: 1, x: (Math.random() - 0.5) * 120, y: -20 + Math.random() * 40, vx: (Math.random() - 0.5) * 3, vy: -1 - Math.random() * 2, life: 26, c: k & 1 ? TP.gh3 : TP.gh5 }); }
      else if (!P.dashT) { Chip.sfx('empty'); this.say('NO SPIRIT', TP.gh2, 0, 340); }
    }
    if (P.dashT > 0) P.dashT--;
    const ca = Math.cos(P.a), sa = Math.sin(P.a);
    let vf = P.vx * ca + P.vy * sa, vl = -P.vx * sa + P.vy * ca;
    if (frozen) { vf *= 0.85; vl *= 0.7; }
    else {
      let top = P.hitT > 0 ? T.VMAX * 0.45 : P.dashT > 0 ? T.VDASH : T.VMAX;
      if (S.tut && S.tut.i < 3 && !P.dashT) top *= S.tut.i === 0 ? 0.6 : 0.78;   // the first lessons: a gentler cab
      if (brake) {
        if (vf > 0.006) vf = Math.max(0, vf - T.BRAKE);
        else { P.rev = 1; vf = Math.max(-T.REV, vf - 0.0026); }
      } else {
        P.rev = 0;
        if (vf < top) vf = Math.min(top, vf + T.ACC * (1.15 - 0.55 * Math.max(0, vf) / T.VMAX) + (P.dashT > 0 ? 0.006 : 0));
        else vf += (top - vf) * 0.06;
      }
      vf -= Math.sign(vf) * Math.min(Math.abs(vf), T.DRAG * 0.3);
    }
    // steering: the wheel follows the stick, quicker back to the middle
    P.sv += clamp(sx - P.sv, -T.SRAMP * (sx === 0 ? 1.6 : 1), T.SRAMP * (sx === 0 ? 1.6 : 1));
    const spd = Math.abs(vf);
    // a slide: brake with a turn at speed; it goes on while the wheel is held and there is speed
    if (!frozen && brake && Math.abs(sx) > 0.3 && vf > 0.07) P.drift = Math.max(P.drift, 14);
    if (P.drift > 0) { if (Math.abs(P.sv) > 0.25 && vf > 0.05) P.drift = Math.max(P.drift - 1, Math.abs(P.sv) > 0.5 ? 6 : 0); else P.drift--; }
    const drifting = P.drift > 0;
    let yaw = P.sv * T.TURN * clamp(spd / 0.045, 0, 1) * (1 - 0.22 * clamp(spd / T.VMAX, 0, 1.5)) * (vf < 0 ? -1 : 1);
    if (drifting) yaw *= T.DRIFT_TURN;
    if (P.hitT > 0) yaw *= 0.6;
    if (!frozen) P.a = wrapA(P.a + yaw);
    // the velocity, seen from the new heading: the sideways part dies away (grip), less while sliding
    const vx0 = ca * vf - sa * vl, vy0 = sa * vf + ca * vl, c2 = Math.cos(P.a), s2 = Math.sin(P.a);
    let f2 = vx0 * c2 + vy0 * s2, l2 = -vx0 * s2 + vy0 * c2;
    l2 *= drifting ? T.DRIFT_GRIP : T.GRIP;
    P.vx = c2 * f2 - s2 * l2; P.vy = s2 * f2 + c2 * l2;
    if (drifting && spd > 0.06) { P.mp = Math.min(100, P.mp + T.SP_DRIFT); if ((S.t & 3) === 0) this.fx({ k: 'smoke', wx: P.x - c2 * 0.45, wy: P.y - s2 * 0.45, life: 34 }); if (!P.sk) { Chip.sfx('skid'); P.sk = 1; } } else P.sk = 0;
    // never left inside a wall (a knock from a road block can push it there): out to the nearest free spot
    if (!TW.free(Tn, P.x, P.y, T.R)) {
      out: for (let r = 0.1; r <= 1.2; r += 0.1) for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, qx = P.x + Math.cos(a) * r, qy = P.y + Math.sin(a) * r; if (TW.free(Tn, qx, qy, T.R)) { P.x = qx; P.y = qy; break out; } }
    }
    // move, against the walls
    const nx = P.x + P.vx, ny = P.y + P.vy;
    if (TW.free(Tn, nx, ny, T.R)) { P.x = nx; P.y = ny; }
    else {
      const sp0 = Math.hypot(P.vx, P.vy);
      let moved = false;
      if (TW.free(Tn, nx, P.y, T.R)) { P.x = nx; P.vy *= -0.15; moved = true; }
      else if (TW.free(Tn, P.x, ny, T.R)) { P.y = ny; P.vx *= -0.15; moved = true; }
      else { P.vx *= -0.2; P.vy *= -0.2; }
      // how hard it hit: the speed lost
      const lost = sp0 - Math.hypot(P.vx, P.vy);
      if (lost > T.CRASH_V && P.bump <= 0) { this.crash('wall', lost); }
      else if (!moved) { P.vx *= 0.5; P.vy *= 0.5; }
      else { P.vx *= 0.92; P.vy *= 0.92; }
    }
    // the spirit fills slowly by itself
    if (!frozen) P.mp = Math.min(100, P.mp + 0.02);
  },
  crash(why, hard) {
    const S = this.S, P = S.P;
    if (P.bump > 0) return;
    P.bump = 28; P.hitT = why === 'wall' ? 18 : 34; S.crash++; S.shake = 10;
    P.vx *= 0.4; P.vy *= 0.4; P.drift = 0;
    Chip.sfx(why === 'wall' ? 'bump' : 'crash');
    for (let k = 0; k < 14; k++) this.fx({ k: 'spark', rel: 1, x: (Math.random() - 0.5) * 140, y: -10 + Math.random() * 30, vx: (Math.random() - 0.5) * 7, vy: -2 - Math.random() * 4, life: 22, c: k & 1 ? TP.lp4 : TP.white });
    if (S.ride) {
      S.ride.fear++; S.ride.left = Math.max(0, S.ride.left - 150);
      this.say(['EEK!', 'OUCH!', 'MY BONES!', 'CAREFUL!'][S.ride.fear & 3], TP.gh3, 1, 300);
    } else this.say(why === 'wall' ? 'BUMP!' : 'CRASH!', TP.rd4, 1, 300);
  },

  /* ---------------- the night traffic: cars along the street graph, keeping to their lane ---------------- */
  addCar(k) {
    const S = this.S, Tn = this.level().T;
    let e = null; for (let tries = 0; tries < 40; tries++) { const c = Tn.edges[Math.floor(rnd(S) * Tn.edges.length)]; const n = Tn.nodes[c.a]; if (Math.hypot(n.x - S.P.x, n.y - S.P.y) > 6) { e = c; break; } }
    if (!e) e = Tn.edges[0];
    const kinds = CARK[Tn.st.key] || ['coat'];
    const c = { e: e.id, dir: rnd(S) < 0.5 ? 1 : -1, s: rnd(S), v: 0.055 + rnd(S) * 0.025, kind: kinds[k % kinds.length], x: 0, y: 0, a: 0, ph: 'edge', u: 0, wait: 0, honk: 0 };
    this.carPos(c); S.cars.push(c);
  },
  // where a car is: on its edge (s from 0 to 1 along it, in its lane), or turning through a crossing (u along a curve)
  lane(Tn, e, dir) {
    const A0 = Tn.nodes[dir > 0 ? e.a : e.b], B0 = Tn.nodes[dir > 0 ? e.b : e.a];
    const hx = Math.sign(B0.x - A0.x), hy = Math.sign(B0.y - A0.y), w = e.h ? Tn.YS[A0.yi][1] : Tn.XS[A0.xi][1];
    const rx = -hy, ry = hx, off = w / 4;
    const wA = e.h ? Tn.XS[A0.xi][1] : Tn.YS[A0.yi][1], wB = e.h ? Tn.XS[B0.xi][1] : Tn.YS[B0.yi][1];
    const p0 = [A0.x + hx * (wA / 2 + 0.15) + rx * off, A0.y + hy * (wA / 2 + 0.15) + ry * off], p1 = [B0.x - hx * (wB / 2 + 0.15) + rx * off, B0.y - hy * (wB / 2 + 0.15) + ry * off];
    return { p0, p1, hx, hy, len: Math.max(0.01, Math.hypot(p1[0] - p0[0], p1[1] - p0[1])), node: dir > 0 ? e.b : e.a };
  },
  carPos(c) {
    const Tn = this.level().T, e = Tn.edges[c.e], L = this.lane(Tn, e, c.dir);
    if (c.ph === 'edge') { c.x = L.p0[0] + (L.p1[0] - L.p0[0]) * c.s; c.y = L.p0[1] + (L.p1[1] - L.p0[1]) * c.s; c.a = Math.atan2(L.hy, L.hx); }
    else {
      const t = c.u, q = c.q, x = (1 - t) * (1 - t) * q[0] + 2 * (1 - t) * t * q[2] + t * t * q[4], y = (1 - t) * (1 - t) * q[1] + 2 * (1 - t) * t * q[3] + t * t * q[5];
      const dx = 2 * (1 - t) * (q[2] - q[0]) + 2 * t * (q[4] - q[2]), dy = 2 * (1 - t) * (q[3] - q[1]) + 2 * t * (q[5] - q[3]);
      c.x = x; c.y = y; if (dx || dy) c.a = Math.atan2(dy, dx);
    }
  },
  stepCars() {
    const S = this.S, P = S.P, Tn = this.level().T;
    for (const c of S.cars) {
      if (c.wait > 0) { c.wait--; continue; }
      // keep a gap to the cab and the car ahead
      let v = c.v;
      const fx = Math.cos(c.a), fy = Math.sin(c.a);
      const ahead = (ox, oy, d) => { const rx = ox - c.x, ry = oy - c.y, al = rx * fx + ry * fy, ac = Math.abs(-rx * fy + ry * fx); return al > 0 && al < d && ac < 0.4; };
      if (ahead(P.x, P.y, 1.3)) { v *= 0.2; if (!c.honk) { c.honk = 90; if (Math.hypot(P.x - c.x, P.y - c.y) < 6) Chip.sfx('honk'); } }
      for (const o of S.cars) if (o !== c && ahead(o.x, o.y, 1.25)) v *= 0.3;
      if (c.honk > 0) c.honk--;
      if (c.ph === 'edge') {
        const L = this.lane(Tn, Tn.edges[c.e], c.dir);
        c.s += v / L.len;
        if (c.s >= 1) {
          // into the crossing: pick the next street (not back, unless it is a dead end)
          const node = Tn.nodes[L.node], outs = node.e.filter(id => id !== c.e);
          const nid = outs.length ? outs[Math.floor(rnd(S) * outs.length)] : c.e;
          const ne = Tn.edges[nid], ndir = ne.a === L.node ? 1 : -1, L2 = this.lane(Tn, ne, ndir);
          // the control point: where the two lanes would meet
          let cx, cy; if (L.hx !== 0 && L2.hy !== 0) { cx = L2.p0[0]; cy = L.p1[1]; } else if (L.hy !== 0 && L2.hx !== 0) { cx = L.p1[0]; cy = L2.p0[1]; } else { cx = (L.p1[0] + L2.p0[0]) / 2; cy = (L.p1[1] + L2.p0[1]) / 2; if (nid === c.e) { cx = node.x; cy = node.y; } }
          c.q = [L.p1[0], L.p1[1], cx, cy, L2.p0[0], L2.p0[1]]; c.ph = 'turn'; c.u = 0; c.ne = nid; c.nd = ndir;
          c.qlen = Math.hypot(cx - L.p1[0], cy - L.p1[1]) + Math.hypot(L2.p0[0] - cx, L2.p0[1] - cy) + 0.01;
        }
      } else {
        c.u += v / c.qlen;
        if (c.u >= 1) { c.ph = 'edge'; c.e = c.ne; c.dir = c.nd; c.s = 0; }
      }
      this.carPos(c);
      // against the cab
      const dx = P.x - c.x, dy = P.y - c.y, d = Math.hypot(dx, dy);
      if (d < 0.56) {
        if (P.dashT > 0) { if (!c.thru) { c.thru = 1; S.score += 200; this.pop('+200', c.x, c.y, TP.gh3); Chip.sfx('phase'); } }
        else if (P.bump <= 0) {
          const nx = dx / (d || 1), ny = dy / (d || 1);
          P.x = c.x + nx * 0.57; P.y = c.y + ny * 0.57; if (!TW.free(Tn, P.x, P.y, T.R)) { P.x -= nx * 0.2; P.y -= ny * 0.2; }
          P.vx = nx * 0.04; P.vy = ny * 0.04; c.wait = 40; this.crash('car');
        }
      } else if (d > 1.2) c.thru = 0;
      // a close call: passing fast within a whisker
      if (d < 0.95 && d >= 0.56 && P.dashT <= 0 && Math.hypot(P.vx, P.vy) > 0.09) {
        const key = 'c' + S.cars.indexOf(c);
        if (!S.near[key] || S.t - S.near[key] > 90) { S.near[key] = S.t; P.mp = Math.min(100, P.mp + T.SP_NEAR); S.score += 100; this.say('CLOSE CALL!', TP.gh3, 0, 360); Chip.sfx('near'); }
      }
    }
  },

  /* ---------------- things in the way ---------------- */
  addHaz(k, idx) {
    const S = this.S, Tn = this.level().T;
    let e = null;
    for (let tries = 0; tries < 60; tries++) {
      const c = Tn.edges[Math.floor(rnd(S) * Tn.edges.length)], A0 = Tn.nodes[c.a], B0 = Tn.nodes[c.b], L = c.h ? B0.x - A0.x : B0.y - A0.y;
      if (L < 5) continue; const mx = (A0.x + B0.x) / 2, my = (A0.y + B0.y) / 2;
      if (Math.hypot(mx - S.P.x, my - S.P.y) < 6) continue;
      if (S.hz.some(h => h.e === c.id)) continue;
      e = c; break;
    }
    if (!e) return;
    const A0 = Tn.nodes[e.a], B0 = Tn.nodes[e.b], w = e.h ? Tn.YS[A0.yi][1] : Tn.XS[A0.xi][1];
    const h = { k, e: e.id, s: 0.25 + rnd(S) * 0.5, lat: 0, dir: rnd(S) < 0.5 ? 1 : -1, t: Math.floor(rnd(S) * 300), w, hit: 0, gone: 0 };
    if (k === 'barrier' || k === 'puddle') h.lat = (rnd(S) < 0.5 ? -1 : 1) * w * 0.25;
    this.hazPos(h); S.hz.push(h);
  },
  // where a thing is now: along its street (s), across it (lat)
  hazPos(h) {
    const Tn = this.level().T, e = Tn.edges[h.e], A0 = Tn.nodes[e.a], B0 = Tn.nodes[e.b];
    const t = h.t, w = h.w;
    if (h.k === 'cat' || h.k === 'skel' || h.k === 'lion') {
      // crosses the street and back, waiting at each kerb
      const per = h.k === 'lion' ? 520 : h.k === 'skel' ? 420 : 260, q = (t % per) / per, span = w / 2 - 0.25;
      let f; if (q < 0.15) f = -1; else if (q < 0.5) f = -1 + (q - 0.15) / 0.35 * 2; else if (q < 0.65) f = 1; else f = 1 - (q - 0.65) / 0.35 * 2;
      h.lat = f * span * h.dir; h.mv = q < 0.15 || (q >= 0.5 && q < 0.65) ? 0 : (q < 0.5 ? 1 : -1) * h.dir;
    } else if (h.k === 'kasa') { h.lat = Math.sin(t * 0.025) * (w / 2 - 0.35); h.hop = Math.abs(Math.sin(t * 0.12)) * 0.35; h.s = 0.5 + Math.sin(t * 0.004) * 0.3; }
    else if (h.k === 'pumpkin') { h.s = 0.5 + Math.sin(t * 0.006 * h.dir) * 0.42; h.lat = Math.sin(t * 0.011) * (w / 2 - 0.4); }
    else if (h.k === 'hitodama') { h.s = 0.5 + Math.sin(t * 0.005) * 0.4; h.lat = Math.sin(t * 0.03 + 1) * (w / 2 - 0.3); h.z = 0.35 + Math.sin(t * 0.07) * 0.15; }
    const x = e.h ? A0.x + (B0.x - A0.x) * h.s : A0.x + h.lat, y = e.h ? A0.y + h.lat : A0.y + (B0.y - A0.y) * h.s;
    h.x = x; h.y = y;
  },
  stepHaz() {
    const S = this.S, P = S.P;
    for (const h of S.hz) {
      h.t++; if (h.hit > 0) h.hit--; if (h.gone > 0) { h.gone--; continue; }
      this.hazPos(h);
      const r = h.k === 'barrier' ? 0.62 : h.k === 'lion' ? 0.6 : h.k === 'puddle' ? 0.5 : 0.3;
      if (h.k === 'barrier') {
        // the barrier is a wall across half the street: a box along the street
        const Tn = this.level().T, e = Tn.edges[h.e];
        const ax = e.h ? 0.8 : 0.3, ay = e.h ? 0.3 : 0.8;
        if (Math.abs(P.x - h.x) < ax + T.R && Math.abs(P.y - h.y) < ay + T.R && h.hit <= 0) {
          if (P.dashT > 0) { h.hit = 30; S.score += 200; this.pop('+200', h.x, h.y, TP.gh3); Chip.sfx('phase'); }
          else { const sp0 = Math.hypot(P.vx, P.vy), bx = P.x - P.vx * 2, by = P.y - P.vy * 2; if (TW.free(Tn, bx, by, T.R)) { P.x = bx; P.y = by; } P.vx *= -0.3; P.vy *= -0.3; h.hit = 30; if (sp0 > 0.03) this.crash('haz'); }
        }
        continue;
      }
      const d = Math.hypot(P.x - h.x, P.y - h.y);
      if (d < r + T.R && h.hit <= 0) {
        h.hit = 60;
        if (h.k === 'puddle') { if (Math.hypot(P.vx, P.vy) > 0.06 && P.dashT <= 0) { P.a = wrapA(P.a + (rnd(S) < 0.5 ? -0.55 : 0.55)); P.drift = 20; Chip.sfx('splash'); this.say('SPLASH!', TP.wa3, 1, 300); for (let k = 0; k < 16; k++) this.fx({ k: 'drop', rel: 1, x: (Math.random() - 0.5) * 160, y: 10, vx: (Math.random() - 0.5) * 6, vy: -3 - Math.random() * 4, life: 28 }); } continue; }
        if (P.dashT > 0) { S.score += 300; this.pop('+300', h.x, h.y, TP.gh3); Chip.sfx('phase'); continue; }
        if (Math.hypot(P.vx, P.vy) < 0.03) { h.hit = 20; continue; }
        h.gone = h.k === 'pumpkin' ? 360 : h.k === 'hitodama' ? 300 : 0;
        if (h.k === 'pumpkin') for (let k = 0; k < 12; k++) this.fx({ k: 'chunk', rel: 1, x: (Math.random() - 0.5) * 80, y: -10, vx: (Math.random() - 0.5) * 8, vy: -3 - Math.random() * 5, life: 34, c: k & 1 ? '#e8700e' : '#ffd27a' });
        if (h.k === 'skel') for (let k = 0; k < 10; k++) this.fx({ k: 'chunk', rel: 1, x: (Math.random() - 0.5) * 80, y: -20, vx: (Math.random() - 0.5) * 8, vy: -3 - Math.random() * 5, life: 34, c: '#ece2cc' });
        if (h.k === 'cat') { Chip.sfx('meow'); }
        this.crash('haz');
      }
    }
  },

  /* ---------------- the fares ---------------- */
  spawnFare(near) {
    const S = this.S, Tn = this.level().T, P = S.P;
    for (let tries = 0; tries < 80; tries++) {
      const kb = Tn.kerbs[Math.floor(rnd(S) * Tn.kerbs.length)]; if (!kb) return;
      const d = Math.hypot(kb.x - P.x, kb.y - P.y);
      if (d < (near ? 4 : 7) || (near && d > 13)) continue;
      if (S.wait.some(w => Math.hypot(w.x - kb.x, w.y - kb.y) < 6)) continue;
      // where to: a place not too near
      const opts = Tn.places.filter(p => Math.hypot(p.x - kb.x, p.y - kb.y) > Tn.MW * 0.28);
      const dest = (opts.length ? opts : Tn.places)[Math.floor(rnd(S) * (opts.length || Tn.places.length))];
      const kind = PR.KINDS[Math.floor(rnd(S) * PR.KINDS.length)];
      S.wait.push({ x: kb.x, y: kb.y, d: kb.d, kind, dest: dest.id, t: 0, ph: Math.floor(rnd(S) * 100) });
      return;
    }
  },
  fares() {
    const S = this.S, P = S.P, lv = this.level(), Tn = lv.T, st = Tn.st, M = MODES[S.gm] || MODES.normal;
    const spd = Math.hypot(P.vx, P.vy);
    for (const w of S.wait) w.t++;
    // boarding: the ghost floats into the cab
    if (S.board) {
      S.board.t++;
      if (S.board.t >= T.BOARD) {
        const w = S.board.w, dest = Tn.places[w.dest];
        const F = TW.field(Tn, Math.floor(dest.x), Math.floor(dest.y)), dist = Math.max(4, F[Math.floor(w.y) * Tn.MW + Math.floor(w.x)] || 10);
        const max = Math.round((dist / (T.VMAX * 0.56) + 200) * st.candle * M.candle / BB.rk(S, 0.05));
        S.ride = { kind: w.kind, dest: w.dest, dist, max, left: max, fear: 0, t: 0 };
        S.board = null; Chip.sfx('door'); this.say('TO THE ' + dest.name + '!', TP.gd3, 1, 300);
        S.spawnT = 90;
      }
      return;
    }
    if (S.alight) {
      S.alight.t++;
      if (S.alight.t >= T.ALIGHT) {
        S.alight = null;
        if (S.done >= S.quota && !S.tut) { this.toClear(); return; }
      }
      return;
    }
    // a new fare appears now and then while there are fewer than wanted
    const want = 3 + (st.quota >= 6 ? 1 : 0) + M.wait;
    if (S.spawnT > 0) S.spawnT--;
    else if (!S.tut && S.wait.length < want) { this.spawnFare(false); S.spawnT = 140; }
    if (!S.ride) {
      for (let k = 0; k < S.wait.length; k++) {
        const w = S.wait[k], d = Math.hypot(w.x - P.x, w.y - P.y);
        if (d < T.STOP_R && spd < T.STOP_V) {
          S.wait.splice(k, 1); S.board = { t: 0, w, x: w.x, y: w.y };
          P.vx = 0; P.vy = 0; Chip.sfx('pickup');
          const perfect = d < T.PERFECT_R; if (perfect) { S.perfect++; S.score += 500; P.mp = Math.min(100, P.mp + 12); this.say('PERFECT STOP +500', TP.gd3, 0, 380); }
          if (this.onPick) this.onPick(perfect);
          return;
        }
      }
    } else {
      const R0 = S.ride; R0.t++;
      if (R0.left > 0) R0.left--;
      if (R0.left === 0 && !R0.late) { R0.late = 1; this.say('HURRY UP!', TP.rd4, 1, 300); Chip.sfx('late'); }
      const dest = Tn.places[R0.dest], d = Math.hypot(dest.x - P.x, dest.y - P.y);
      if (d < T.STOP_R && spd < T.STOP_V) this.deliver(d < T.PERFECT_R);
    }
  },
  deliver(perfect) {
    const S = this.S, R0 = S.ride, P = S.P, Tn = this.level().T, dest = Tn.places[R0.dest];
    const f = R0.left / R0.max, tier = R0.left <= 0 ? TIER[3] : f >= TIER[0].f ? TIER[0] : f >= TIER[1].f ? TIER[1] : TIER[2];
    const fare = 1000 + Math.round(R0.dist * 60), tip = Math.round(fare * tier.tip * Math.max(0, 1 - R0.fear * 0.2)) + (perfect ? 500 : 0);
    S.score += fare + tip; S.fares += fare; S.tips += tip; S.done++;
    if (!S.tut) S.time += tier.sec * 60;
    if (perfect) { S.perfect++; P.mp = Math.min(100, P.mp + 12); }
    S.alight = { t: 0, kind: R0.kind, x: dest.x, y: dest.y, wx: dest.i + 0.5, wy: dest.j + 0.5, fare, tip, tier: TIER.indexOf(tier), perfect: !!perfect };
    S.ride = null; P.vx = 0; P.vy = 0;
    Chip.sfx(tier === TIER[0] ? 'fanfare' : 'drop');
    this.say(tier.word, tier.col, 2);
    this.say('FARE ' + (fare + tip) + (tier.sec ? '  +' + tier.sec + ' SEC' : ''), TP.white, 1, 250);
    if (perfect) this.say('PERFECT STOP!', TP.gd3, 0, 380);
    this.extend();
    if (this.onDeliver) this.onDeliver(perfect);
  },
  extend() {
    const S = this.S;
    while (S.score >= S.nextExt * 100000 * BB.ext(S)) { S.nextExt++; if (!S.tut) { S.time += 600; Chip.sfx('extend'); this.say('EXTEND +10 SEC', TP.gh3, 1, 220); } }
  },
  toClear() {
    const S = this.S;
    S.mode = 'clear'; S.t = 0;
    const left = Math.ceil(S.time / 60);
    S.bonus = { time: left * 100, perfect: S.perfect * 1000, safe: S.crash === 0 ? 5000 : 0 };
    S.score += S.bonus.time + S.bonus.perfect + S.bonus.safe;
    this.extend();
    Chip.stop(); Chip.play('clear');
  },
  // the target now: the fare's door, else the nearest waiting ghost (by the streets)
  target() {
    const S = this.S, Tn = this.level().T, P = S.P;
    if (S.ride) { const p = Tn.places[S.ride.dest]; return { x: p.x, y: p.y, kind: 'dest' }; }
    if (S.alight) return null;
    let best = null, bd = 1e9;
    const pi = Math.floor(P.x), pj = Math.floor(P.y);
    for (const w of S.wait) { const F = TW.field(Tn, Math.floor(w.x), Math.floor(w.y)), v = F[pj * Tn.MW + pi]; const d = v >= 0 ? v : 999; if (d < bd) { bd = d; best = w; } }
    return best ? { x: best.x, y: best.y, kind: 'fare', w: best } : null;
  },
  // the guide wisp flies a few cells ahead along the way; the next turn for the HUD
  guide() {
    const S = this.S, Tn = this.level().T, P = S.P, W = S.wisp, tg = this.target();
    S.turn = 0; S.dist = 0;
    if (!tg) { W.x += (P.x + Math.cos(P.a) * 1.6 - W.x) * 0.05; W.y += (P.y + Math.sin(P.a) * 1.6 - W.y) * 0.05; return; }
    const F = TW.field(Tn, Math.floor(tg.x), Math.floor(tg.y)), pa = TW.path(Tn, F, P.x, P.y, 12);
    S.dist = F[Math.floor(P.y) * Tn.MW + Math.floor(P.x)];
    let gx, gy;
    if (S.dist >= 0 && S.dist <= 3) { gx = tg.x; gy = tg.y; }
    else { const q = pa[Math.min(pa.length - 1, 3)] || [tg.x, tg.y]; gx = q[0]; gy = q[1]; }
    W.x += (gx - W.x) * 0.07; W.y += (gy - W.y) * 0.07;
    // the next turn within a few cells: the way the path bends from the cab's heading
    if (pa.length > 3 && S.dist > 3) {
      const ca = Math.cos(P.a), sa = Math.sin(P.a);
      for (let k = 2; k < Math.min(pa.length, 7); k++) {
        const dx = pa[k][0] - P.x, dy = pa[k][1] - P.y, al = dx * ca + dy * sa, ac = -dx * sa + dy * ca;
        if (Math.abs(ac) > 1.25 && al < 5) { S.turn = ac > 0 ? 1 : -1; S.turnD = k; break; }
        if (al < -0.5) { S.turn = 2; break; }
      }
    }
  },
  camera() {
    const S = this.S, P = S.P, C = S.cam, Tn = this.level().T;
    // the camera's heading lags the cab's (more while sliding, so the slide shows)
    let want = P.a; const spd = Math.hypot(P.vx, P.vy);
    if (spd > 0.03 && !P.rev) { const va = Math.atan2(P.vy, P.vx); want = P.a + wrapA(va - P.a) * 0.55; }
    C.a = wrapA(C.a + wrapA(want - C.a) * (P.drift > 0 ? 0.08 : 0.14));
    let back = T.CAM_BACK + (P.dashT > 0 ? 0.25 : 0);
    // pulled in where a wall is behind the cab
    let cx = P.x - Math.cos(C.a) * back, cy = P.y - Math.sin(C.a) * back;
    // a wall behind the cab: the camera keeps its distance (the cab stays in view) and the walls nearer than the first
    // free point on the way to the cab are not drawn
    let near = 0;
    if (!TW.free(Tn, cx, cy, 0.12)) { near = back; for (let k = 1; k <= 20; k++) { const b = back * (1 - k / 20); if (TW.free(Tn, P.x - Math.cos(C.a) * b, P.y - Math.sin(C.a) * b, 0.12)) { near = (back - b) * 1.0 + 0.05; break; } } }
    C.near += (near - (C.near || 0)) * (near > (C.near || 0) ? 1 : 0.2);
    C.x = cx; C.y = cy; C.back = back;
    C.h = T.EYE;
    C.roll += (clamp(-P.sv * spd * 3.2, -0.06, 0.06) - C.roll) * 0.12;
    if (S.shake > 0) { S.shake--; C.shx = (Math.random() - 0.5) * S.shake * 1.2; C.shy = (Math.random() - 0.5) * S.shake; } else { C.shx = 0; C.shy = 0; }
    C.hor = T.HOR + (P.dashT > 0 ? 4 : 0) + Math.sin(S.t * 0.4) * spd * 3;
  },

  /* ---------------- after the district ---------------- */
  stepClear() {
    const S = this.S, P = S.P;
    P.vx *= 0.95; P.vy *= 0.95; this.camera(); this.stepFx();
    if (this.clearSfx) this.clearSfx(S.t);
    if ((S.t > 200 && (IN.p('a') || IN.p('st'))) || S.t > 620) {
      if (S.si >= TW.STAGES.length - 1) { S.mode = 'ending'; S.t = 0; Chip.stop(); Chip.play('ending'); return; }
      S.si++; this.startStage(false);
    }
  },
  stepTimeUp() {
    const S = this.S, P = S.P;
    P.vx *= 0.96; P.vy *= 0.96; P.x += P.vx; P.y += P.vy; this.camera(); this.stepFx();
    if (S.t > 160) {
      if (S.tut) { this.endTutorial(); return; }
      if (BB.contN(S) > 0 || (window.BBSvc && !BBSvc.free())) { S.mode = 'continue'; S.t = 0; S.cs = 0; Chip.play('cont'); }
      else { S.mode = 'gameover'; S.t = 0; Chip.play('over'); }
    }
  },
  stepContinue() {
    const S = this.S, n = 9 - Math.floor(S.t / 60);
    if (S.t > 20 && (IN.p('l') || IN.p('r') || IN.p('u') || IN.p('d'))) { S.cs ^= 1; Chip.sfx('move'); }
    if (S.t > 30 && (IN.p('a') || IN.p('st'))) {
      if (S.cs === 0) {
        if (window.BBSvc && !BBSvc.free()) { if (!BBSvc.take()) { Chip.sfx('empty'); return; } } else S.cont--;
        S.conts++; if (S.contAll) S.cont = 9; Chip.sfx('coin'); S.score = 0; S.nextExt = 1; this.startStage(true); return;
      }
      S.mode = 'gameover'; S.t = 0; Chip.play('over'); return;
    }
    if (n < 0) { S.mode = 'gameover'; S.t = 0; Chip.play('over'); return; }
    if (S.t % 60 === 0 && S.t > 0) Chip.sfx('tick');
  },
  stepEnding() {
    const S = this.S;
    if ((S.t > 600 && (IN.p('a') || IN.p('st'))) || S.t > (this.endLen ? this.endLen() : 2400)) { S.cleared = 1; this.afterGame(); }
  },
  afterGame() {
    const S = this.S, sc = this.scores(S.gm);
    if (S.score > sc[sc.length - 1].s && !S.tut) { S.mode = 'entry'; S.t = 0; const last = BB.load().name; S.name = (typeof last === 'string' && last.length === 3 ? last : 'AAA').split(''); S.ni = 0; Chip.play('entry'); }
    else { this.S = this.attractState(); Chip.play('title'); if (this.onEnd) this.onEnd(); }
  },
  stepEntry() {
    const S = this.S, AL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ.-♥★';
    let k = AL.indexOf(S.name[S.ni]); if (k < 0) k = 0;
    if (IN.p('u') || IN.p('r')) { k = (k + 1) % AL.length; Chip.sfx('move'); }
    if (IN.p('d') || IN.p('l')) { k = (k + AL.length - 1) % AL.length; Chip.sfx('move'); }
    S.name[S.ni] = AL[k];
    if (IN.p('st')) { Chip.sfx('select'); return this.commitEntry(); }
    if (IN.p('a')) { Chip.sfx('select'); S.ni++; if (S.ni >= 3) return this.commitEntry(); }
    if (IN.p('b') && S.ni > 0) { S.ni--; Chip.sfx('move'); }
    if (S.t > 3600) this.commitEntry();
  },
  commitEntry() {
    const S = this.S, r = BB.load(); r.scores = r.scores || {};
    const sc = this.scores(S.gm).concat([{ n: S.name.join(''), s: S.score, d: S.si + 1 }]).sort((a, b) => b.s - a.s).slice(0, 10);
    r.scores[this.boardKey(S.gm)] = sc; r.name = S.name.join(''); BB.save(r);
    this.S = this.attractState(); this.S.mode = 'scores'; this.S.board = S.gm; this.S.hl = S.name.join('') + S.score;
    Chip.play('title'); if (this.onEnd) this.onEnd();
  },

  /* ---------------- attract: title → demo drive → the cast → the board ---------------- */
  stepAttract() {
    const S = this.S, len = { title: 640, demo: 1500, cast: 760, scores: 560 }[S.mode];
    if (S.mode === 'title' && !S.inner) S.inner = this.demoState(3);
    if ((S.mode === 'demo' || S.mode === 'title') && S.inner) {
      const keep = this.S, mute = { play: Chip.play, sfx: Chip.sfx, stop: Chip.stop }, sv = BB.save;
      Chip.play = Chip.sfx = Chip.stop = () => {}; BB.save = () => {};
      try { this.S = S.inner; this.S.t++; if (this.S.mode === 'intro') this.S.mode = 'play'; if (this.S.mode === 'play') { this.S.stT++; this.world(false); this.S.time = 3600; } else if (this.S.mode === 'clear') { this.S.mode = 'play'; } }
      finally { S.inner = this.S; this.S = keep; Object.assign(Chip, mute); BB.save = sv; }
    }
    if (S.t > len) {
      const nx = { title: 'demo', demo: 'cast', cast: 'scores', scores: 'title' }[S.mode];
      S.mode = nx; S.t = 0; S.inner = null; S.dn = S.dn || 0;
      if (nx === 'demo') S.inner = this.demoState((S.dn = ((S.dn || 0) + 1)) % 3);
      if (nx === 'scores') S.board = ['normal', 'easy', 'hard'][(S.bt = (S.bt || 0) + 1) % 3];
    }
  },
  demoState(k) {
    const keep = this.S, mute = { play: Chip.play, sfx: Chip.sfx, stop: Chip.stop }; Chip.play = Chip.sfx = Chip.stop = () => {};
    const sv = BB.save; BB.save = () => {};
    try {
      this.S = { mode: 'intro', t: 0, gm: 'normal', si: [0, 2, 4, 0][k] || 0, score: 0, cont: 0, conts: 0, seed: 7 + k, time: 0, demo: 1, nextExt: 1 };
      this.lv = null; this.startStage(false); this.S.mode = 'play'; this.S.time = 3600;
      return this.S;
    } finally { this.S = keep; Object.assign(Chip, mute); BB.save = sv; }
  },
  // the machine driving itself (the demo, and the tuning tests): along the guide's path to the fare / the door; slow
  // for the bends and for the stop; a dash on a long straight
  autopilot() {
    const S = this.S, P = S.P, Tn = this.level().T, o = {};
    const tg = this.target(); if (!tg) return o;
    const F = TW.field(Tn, Math.floor(tg.x), Math.floor(tg.y)), pa = TW.path(Tn, F, P.x, P.y, 10);
    const dTg = Math.hypot(tg.x - P.x, tg.y - P.y), dist = F[Math.floor(P.y) * Tn.MW + Math.floor(P.x)];
    let ax, ay;
    if (dist >= 0 && dist <= 2) { ax = tg.x; ay = tg.y; }
    else { const q = pa[Math.min(pa.length - 1, 2)] || [tg.x, tg.y]; ax = q[0]; ay = q[1]; }
    const want = Math.atan2(ay - P.y, ax - P.x), err = wrapA(want - P.a);
    o.r = err > 0.08; o.l = err < -0.08;
    // how sharp is the way ahead?
    let bend = 0; for (let k = 1; k < Math.min(pa.length - 1, 5); k++) { const a1 = Math.atan2(pa[k][1] - pa[k - 1][1], pa[k][0] - pa[k - 1][0]), a2 = Math.atan2(pa[k + 1][1] - pa[k][1], pa[k + 1][0] - pa[k][0]); bend = Math.max(bend, Math.abs(wrapA(a2 - a1)) / k); }
    const spd = Math.hypot(P.vx, P.vy);
    let vt = T.VMAX;
    if (bend > 0.5) vt = 0.085; if (Math.abs(err) > 0.9) vt = 0.05;
    if (dist >= 0 && dist <= 4) vt = Math.min(vt, 0.02 + dTg * 0.03);
    if (dTg < 0.28) vt = 0;
    // a car close ahead: slow
    for (const c of S.cars) { const rx = c.x - P.x, ry = c.y - P.y, al = rx * Math.cos(P.a) + ry * Math.sin(P.a), ac = Math.abs(-rx * Math.sin(P.a) + ry * Math.cos(P.a)); if (al > 0 && al < 1.6 && ac < 0.5 && P.dashT <= 0) vt = Math.min(vt, 0.03); }
    o.b = spd > vt + 0.008;
    o.pa = P.mp >= T.SP_COST && P.dashT <= 0 && bend < 0.2 && dist > 8 && Math.abs(err) < 0.15;
    // stuck against something: back up a little
    if (spd < 0.01 && !o.b && dTg > 1.2) { P.stuck = (P.stuck || 0) + 1; if (P.stuck > 40) { o.b = true; o.l = !o.l; o.r = !o.r; if (P.stuck > 80) P.stuck = 0; } } else P.stuck = 0;
    return o;
  },

  /* ---------------- effects and words ---------------- */
  fx(o) { const S = this.S; if (BB.ahead) return; if (S.fx.length > 140) S.fx.shift(); o.t = 0; S.fx.push(o); },
  pop(txt, x, y, col) { this.fx({ k: 'pop', wx: x, wy: y, txt, c: col, life: 50 }); },
  stepFx() {
    const S = this.S;
    for (let q = S.fx.length - 1; q >= 0; q--) { const f = S.fx[q]; f.t++; f.x += f.vx || 0; f.y += f.vy || 0; if (f.k === 'chunk' || f.k === 'drop') f.vy += 0.4; if (f.t >= f.life) S.fx.splice(q, 1); }
    for (let q = S.msg.length - 1; q >= 0; q--) { const m = S.msg[q]; m.t++; if (m.t > m.life) S.msg.splice(q, 1); }
  },
  say(txt, col, size, y) { const S = this.S; if (BB.ahead || !S.msg) return; S.msg = S.msg.filter(m => !(m.size === size && size > 0)); S.msg.push({ txt, col, size, y: y || (size === 2 ? 150 : 190), t: 0, life: size === 2 ? 90 : 76 }); },

  /* ================= draw ================= */
  draw(ctx) {
    const prev = D.use(ctx), S = this.S, m = S.mode;
    try {
      if (m === 'title') this.drawTitle();
      else if (m === 'demo') { const keep = this.S; this.S = S.inner; try { this.drawWorld(ctx, true); } finally { this.S = keep; } this.drawDemoBadge && this.drawDemoBadge(); }
      else if (m === 'cast') this.drawCast();
      else if (m === 'scores') this.drawScores();
      else if (m === 'select') this.drawSelect();
      else if (m === 'story') this.drawStory();
      else if (m === 'entry') this.drawEntry();
      else if (m === 'continue') this.drawContinue();
      else if (m === 'gameover') this.drawOver();
      else if (m === 'ending') this.drawEnding();
      else {
        this.drawWorld(ctx, false);
        if (m === 'intro') this.drawIntro();
        if (m === 'clear') this.drawClear();
        if (m === 'timeup') this.drawTimeUp();
        if (S.tut && this.drawTut) this.drawTut();
      }
    } finally { D.use(prev); }
  },
  // the town in 3D, the cab, the effects, the HUD
  drawWorld(ctx, demo, bare) {
    const S = this.S, P = S.P, lv = this.level(), Tn = lv.T, C = S.cam, t = S.t;
    const spr = [], glow = [];
    const ca = Math.cos(C.a), sa = Math.sin(C.a);
    const near = (x, y, d) => { const rx = x - C.x, ry = y - C.y; return rx * ca + ry * sa > -0.5 && rx * rx + ry * ry < d * d; };
    // the town's props
    for (const p of Tn.props) {
      if (!near(p.x, p.y, R.DMAX)) continue;
      let key = p.k;
      if (p.k === 'string') {
        // a string across the street shows only when it is seen across (it is a line along x or y)
        const along = p.across ? Math.abs(ca) : Math.abs(sa); if (along < 0.55) continue;
        key = 'string' + Math.min(3, p.w) + p.v; spr.push({ x: p.x, y: p.y, z: 1.55, s: PR.get(key) }); continue;
      }
      if (['grave', 'deadtree', 'stall', 'boat', 'crates', 'pumpkins', 'pots'].includes(p.k)) key = p.k + (p.v || 0);
      if (p.k === 'bench') key = 'bench0';
      const s = PR.get(key); if (!s) continue;
      spr.push({ x: p.x, y: p.y, z: p.k === 'boat' ? -0.15 : 0, s });
      if (p.lamp) { const lz = p.k === 'lantern' ? 1.25 : p.k === 'oillamp' ? 1.2 : p.k === 'gaslamp2' ? 1.5 : 1.45; glow.push({ x: p.x, y: p.y, z: lz, r: 0.9, c: p.k === 'lantern' ? '#ff6a5a' : '#ffbf4a', a: 0.55 + 0.08 * Math.sin(t * 0.13 + p.x) }); }
      if (p.k === 'stall') glow.push({ x: p.x, y: p.y, z: 0.85, r: 0.8, c: '#ff9e2c', a: 0.4 });
      if (p.k === 'stonelamp') glow.push({ x: p.x, y: p.y, z: 0.62, r: 0.6, c: '#ffbf4a', a: 0.5 });
    }
    // the places: a gold pillar at the one the fare is going to; a soft green over each door
    for (const p of Tn.places) {
      if (S.ride && S.ride.dest === p.id && near(p.x, p.y, 60)) { spr.push({ x: p.x, y: p.y, z: 0, s: PR.get('pillarY'), add: 1, sc: 1 + 0.05 * Math.sin(t * 0.2) }); glow.push({ x: p.x, y: p.y, z: 0.4, r: 1.6, c: '#ffbf4a', a: 0.5 }); }
    }
    // the waiting dead, in their green light
    for (const w of S.wait) {
      if (!near(w.x, w.y, 60)) continue;
      spr.push({ x: w.x, y: w.y, z: 0, s: PR.get('pillarG'), add: 1, sc: 0.9 + 0.06 * Math.sin((t + w.ph) * 0.15) });
      spr.push({ x: w.x, y: w.y, z: 0.12 + Math.sin((t + w.ph) * 0.08) * 0.06, s: PR.get('p_' + w.kind + (((t + w.ph) >> 4) & 1)), a: 0.9 });
      glow.push({ x: w.x, y: w.y, z: 0.5, r: 1.1, c: '#4ad6ac', a: 0.45 });
    }
    // boarding / getting out: the ghost floats between the kerb and the cab
    if (S.board) { const k = S.board.t / T.BOARD; spr.push({ x: S.board.x + (P.x - S.board.x) * k, y: S.board.y + (P.y - S.board.y) * k, z: 0.12 + k * 0.25, s: PR.get('p_' + S.board.w.kind + ((t >> 3) & 1)), a: 1 - k * 0.8 }); }
    if (S.alight) { const k = Math.min(1, S.alight.t / T.ALIGHT); spr.push({ x: P.x + (S.alight.wx - P.x) * k, y: P.y + (S.alight.wy - P.y) * k, z: 0.2 + k * 0.4, s: PR.get('p_' + S.alight.kind + ((t >> 3) & 1)), a: 1 - k * 0.7 }); }
    // the traffic
    for (const c of S.cars) {
      if (!near(c.x, c.y, R.DMAX)) continue;
      const rel = wrapA(c.a - Math.atan2(c.y - C.y, c.x - C.x)), k16 = ((Math.round(rel / (Math.PI * 2) * 16) % 16) + 16) % 16;
      spr.push({ x: c.x, y: c.y, z: 0, s: A.carSprite(c.kind, k16) });
      // their lamps
      const fx = Math.cos(c.a), fy = Math.sin(c.a);
      glow.push({ x: c.x + fx * 0.55, y: c.y + fy * 0.55, z: 0.17, r: 0.45, c: '#fff6d4', a: 0.5 });
      glow.push({ x: c.x - fx * 0.55, y: c.y - fy * 0.55, z: 0.16, r: 0.3, c: '#e03444', a: 0.45 });
    }
    // the things in the way
    for (const h of S.hz) {
      if (h.gone > 0 || !near(h.x, h.y, R.DMAX)) continue;
      const f = (h.t >> 4) & 1;
      if (h.k === 'cat') spr.push({ x: h.x, y: h.y, z: 0, s: PR.get('cat' + (h.mv ? f : 0)), flip: h.mv < 0 });
      else if (h.k === 'kasa') spr.push({ x: h.x, y: h.y, z: h.hop || 0, s: PR.get('kasaH' + f) });
      else if (h.k === 'pumpkin') spr.push({ x: h.x, y: h.y, z: 0, s: PR.get('pumpkin' + ((h.t >> 3) & 3)) });
      else if (h.k === 'skel') spr.push({ x: h.x, y: h.y, z: 0, s: PR.get('skel' + (h.mv ? f : 0)), flip: h.mv < 0 });
      else if (h.k === 'lion') spr.push({ x: h.x, y: h.y, z: 0, s: PR.get('lion' + f), flip: h.mv < 0 });
      else if (h.k === 'hitodama') { spr.push({ x: h.x, y: h.y, z: h.z || 0.3, s: PR.get('hitodama' + ((h.t >> 3) % 3)), add: 1 }); glow.push({ x: h.x, y: h.y, z: (h.z || 0.3) + 0.15, r: 0.7, c: '#4e72c0', a: 0.6 }); }
      else if (h.k === 'barrier') { spr.push({ x: h.x, y: h.y, z: 0, s: PR.get('barrier') }); if ((t >> 4) & 1) glow.push({ x: h.x, y: h.y, z: 0.6, r: 0.5, c: '#ffbf4a', a: 0.6 }); }
      else if (h.k === 'puddle') spr.push({ x: h.x, y: h.y, z: 0, s: PR.get('puddle') });
    }
    // the guide wisp
    if (this.target() && S.mode !== 'intro') {
      const W = S.wisp, z = 0.85 + Math.sin(t * 0.09) * 0.12;
      spr.push({ x: W.x, y: W.y, z: z - 0.25, s: PR.get('wisp' + ((t >> 3) & 3)), sc: 0.8 });
      glow.push({ x: W.x, y: W.y, z, r: 1.0, c: '#ff9e2c', a: 0.7 });
    }
    R.draw(ctx, { T: Tn, W: lv.W, G: lv.G, sky: lv.sky, cam: C, car: { x: P.x, y: P.y, a: P.a, beam: 1 }, spr, glow, t });
    this.drawCab(ctx);
    this.drawFx(ctx);
    if (Tn.st.key === 'hill') this.drawMist(ctx);
    if (!bare) this.drawHud(ctx, demo);
  },
  // the cab: painted at its angle to the camera, where it stands on the screen
  drawCab(ctx) {
    const S = this.S, P = S.P, C = S.cam, V = { cam: C };
    const p = R.proj(V, P.x, P.y, 0); if (!p) return;
    const yaw = wrapA(P.a - C.a), brake = (IN.h('b') || IN.h('d')) && !S.demo;
    const ghost = P.dashT > 0;
    const pic = A.cabPic(clamp(yaw, -A.CAB_MAX, A.CAB_MAX), brake, 0.34);
    const sc = p.s / 210, w = Math.round(pic.width * sc), h = Math.round(pic.height * sc);
    const x = Math.round(p.x - A.CX * sc + (C.shx || 0)), bob = (P.bump > 0 ? Math.sin(P.bump * 1.3) * 3 : 0) + Math.sin(S.t * 0.5) * Math.min(1, Math.hypot(P.vx, P.vy) * 8) * 0.8;
    const y = Math.round(p.y - A.CY * sc + bob + (C.shy || 0));
    ctx.imageSmoothingEnabled = false;
    // the shadow
    ctx.save(); ctx.globalAlpha = 0.45; ctx.fillStyle = '#05030a'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, 70 * sc / 1.2, 16 * sc / 1.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    if (ghost) {
      // the spirit dash: the cab goes pale and see-through, a trail of ghost-green after-images
      ctx.save();
      for (let k = 3; k >= 1; k--) { ctx.globalAlpha = 0.12 * (4 - k); ctx.drawImage(pic, x, y + k * 7, w, h); }
      ctx.globalAlpha = 0.55 + 0.2 * Math.sin(S.t * 0.6); ctx.drawImage(pic, x, y, w, h);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35; ctx.drawImage(R.glowCv('#4ad6ac', 64), p.x - 120, p.y - 110, 240, 150);
      ctx.restore();
    } else ctx.drawImage(pic, x, y, w, h);
    // a passenger in the back window
    if (S.ride) {
      const s = PR.canvas('p_' + S.ride.kind + ((S.t >> 4) & 1));
      if (s) { ctx.save(); ctx.globalAlpha = 0.75; const ww = Math.round(s.width * 0.34 * sc), hh = Math.round(s.height * 0.34 * sc); ctx.beginPath(); ctx.rect(p.x - 46 * sc, y + 54 * sc, 92 * sc, 30 * sc); ctx.clip(); ctx.drawImage(s, Math.round(p.x - ww / 2 + yaw * 30 * sc), Math.round(y + 50 * sc), ww, hh); ctx.restore(); }
    }
    // the roof lamp's glow, the brake lights
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.5 + 0.1 * Math.sin(S.t * 0.2); ctx.drawImage(R.glowCv('#8af5cf', 64), p.x - 30 + yaw * 20, y + 4 * sc, 60, 40);
    if (brake) { ctx.globalAlpha = 0.7; for (const dx of [-48, 48]) ctx.drawImage(R.glowCv('#ff3a3a', 64), p.x + dx * sc - 22, y + 88 * sc, 44, 30); }
    ctx.restore();
    this.cabAt = [p.x, y, sc];
  },
  drawMist(ctx) {
    const t = this.S.t; ctx.save(); ctx.globalAlpha = 0.16;
    for (let k = 0; k < 6; k++) { const x = ((k * 173 + t * (0.3 + k * 0.05)) % 900) - 130, y = 210 + (k % 3) * 22; ctx.drawImage(R.glowCv('#93c4c4', 64), x, y - 40, 260, 80); }
    ctx.restore();
  },
  drawFx(ctx) {
    const S = this.S, V = { cam: S.cam }, cab = this.cabAt || [320, 330, 1];
    for (const f of S.fx) {
      const a = 1 - f.t / f.life;
      if (f.k === 'pop') { const p = R.proj(V, f.wx, f.wy, 0.9 + f.t * 0.01); if (p) D.text(f.txt, p.x, p.y - f.t * 0.6, f.c, { a: 'c', sh: TP.ink }); continue; }
      if (f.k === 'smoke') { const p = R.proj(V, f.wx, f.wy, 0.1 + f.t * 0.006); if (p) { ctx.globalAlpha = a * 0.45; const r = (6 + f.t * 0.6) * p.s / 200; ctx.fillStyle = '#aaa8c2'; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill(); } continue; }
      const x = f.rel ? cab[0] + f.x : f.x, y = f.rel ? cab[1] + 80 * cab[2] + f.y : f.y;
      if (f.k === 'spark') { ctx.globalAlpha = a; ctx.fillStyle = f.c; const s = 2 + a * 3; ctx.fillRect(Math.round(x - s / 2), Math.round(y), Math.round(s), 2); ctx.fillRect(Math.round(x - 1), Math.round(y - s / 2), 2, Math.round(s)); }
      else if (f.k === 'chunk') { ctx.globalAlpha = 1; ctx.fillStyle = f.c; ctx.fillRect(Math.round(x) - 3, Math.round(y) - 3, 6, 6); }
      else if (f.k === 'drop') { ctx.globalAlpha = a; ctx.fillStyle = '#7ab8d8'; ctx.fillRect(Math.round(x), Math.round(y), 3, 5); }
    }
    ctx.globalAlpha = 1;
  },

  /* ---------------- HUD ---------------- */
  drawHud(ctx, demo) {
    const S = this.S, P = S.P, Tn = this.level().T, t = S.t;
    if (!P) return;
    // a shade along the top so the numbers read over the bright fronts
    ctx.save(); const gr = ctx.createLinearGradient(0, 0, 0, 78); gr.addColorStop(0, 'rgba(9,6,14,0.72)'); gr.addColorStop(0.7, 'rgba(9,6,14,0.35)'); gr.addColorStop(1, 'rgba(9,6,14,0)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, SW, 78); ctx.restore();
    D.text('SCORE', 16, 12, TP.gd2, { sh: TP.ink });
    D.text(String(S.score).padStart(8, '0'), 16, 24, TP.white, { s: 2, sh: TP.ink });
    D.text('HI ' + String(this.hiScore()).padStart(8, '0'), 16, 46, TP.st5, { sh: TP.ink });
    // the clock on a taxi meter
    if (!S.tut) {
      const sec = Math.max(0, Math.ceil(S.time / 60)), low = sec <= 10, cx = 320, wob = low ? Math.sin(t * 0.5) * (sec <= 5 ? 2 : 1) : 0;
      this.meter(ctx, cx - 70, 6, 140, 58, low, t);
      D.text('TIME', cx, 12, low ? TP.rd4 : TP.gh3, { a: 'c', sh: TP.ink });
      K().big(String(sec).padStart(2, '0'), cx + wob, 24, { s: 4, fill: low ? [TP.rd4, TP.rd3] : [TP.gh4, TP.gh3, TP.gh2], ol: TP.ink, ow: 2, sh: TP.ink, sd: 2, a: 'c' });
    }
    // the souls brought home: a row of little ghosts
    if (!S.tut) {
      const n = S.quota, x0 = 624 - n * 22;
      D.text('SOULS', 624, 12, TP.gh3, { a: 'r', sh: TP.ink });
      for (let k = 0; k < n; k++) { const on = k < S.done; this.soul(ctx, x0 + k * 22, 26, on, t + k * 7); }
      D.text(S.done + '/' + n, 624, 52, TP.white, { a: 'r', sh: TP.ink });
    }
    // the fare in the cab: who, where, the candle
    this.drawFare(ctx, demo);
    // the spirit meter, bottom left
    {
      const x = 16, y = 452, w = 150;
      D.text('SPIRIT', x, y - 14, P.mp >= T.SP_COST ? TP.gh3 : TP.gh1, { sh: TP.ink });
      D.rect(x - 2, y - 2, w + 4, 12, TP.ink); D.rect(x, y, w, 8, TP.gh0);
      const f = Math.round(w * P.mp / 100); D.rect(x, y, f, 8, P.dashT > 0 ? TP.gh4 : TP.gh2); D.rect(x, y, f, 2, TP.gh5);
      for (let k = 1; k * T.SP_COST < 100; k++) D.rect(x + Math.round(k * T.SP_COST / 100 * w) - 1, y - 2, 2, 12, TP.ink);
      const nd = Math.floor(P.mp / T.SP_COST);
      for (let k = 0; k < Math.floor(100 / T.SP_COST); k++) { const sx = x + Math.round((k + 0.5) * T.SP_COST / 100 * w); D.rect(sx - 3, y - 9, 6, 5, TP.ink); D.rect(sx - 2, y - 8, 4, 3, k < nd ? ((t >> 3) % 2 && k === nd - 1 ? TP.gh5 : TP.gh3) : TP.gh0); }
      if (nd > 0 && !P.dashT && (t >> 5) % 3 === 0 && !demo) D.text('DASH OK', x + w, y - 14, TP.gh4, { a: 'r', sh: TP.ink });
      // speed
      const kmh = Math.round(Math.hypot(P.vx, P.vy) * 900);
      D.text(String(kmh).padStart(3, ' '), x + 184, y - 12, TP.white, { s: 2, a: 'r', sh: TP.ink }); D.text('KM/H', x + 188, y - 4, TP.st5, { sh: TP.ink });
    }
    this.drawMap(ctx);
    // closing in on a pillar: a gauge of how near its middle the cab is (stop in the gold for a PERFECT STOP)
    if (!demo && !S.board && !S.alight) {
      const tg = this.target(), d = tg ? Math.hypot(tg.x - P.x, tg.y - P.y) : 9, FAR = 2.6;
      if (d < FAR) {
        const x0 = 200, w = 240, y = S.tut ? 222 : 112, px = v => x0 + Math.round(w * (1 - v / FAR)), cx = px(d);
        D.rect(x0 - 2, y - 2, w + 4, 12, TP.ink); D.rect(x0, y, w, 8, TP.st1);
        D.rect(px(T.STOP_R), y, px(0) - px(T.STOP_R), 8, TP.gh1); D.rect(px(T.PERFECT_R), y, px(0) - px(T.PERFECT_R), 8, TP.gd2);
        D.rect(px(T.PERFECT_R), y, px(0) - px(T.PERFECT_R), 2, TP.gd3);
        D.rect(cx - 4, y - 7, 9, 5, TP.ink); D.rect(cx - 3, y - 6, 7, 3, TP.white); D.rect(cx - 1, y - 3, 3, 14, TP.ink); D.rect(cx, y - 3, 1, 13, TP.white);
        const inP = d < T.PERFECT_R, inS = d < T.STOP_R;
        if (!inP || (t >> 2) & 1) D.text(inP ? 'STOP NOW!' : inS ? 'STOP HERE' : 'SLOW DOWN', 320, y + 14, inP ? TP.gd3 : inS ? TP.gh3 : TP.cream, { a: 'c', sh: TP.ink });
      }
    }
    // the next turn
    if (S.turn && !S.board && !S.alight && (t >> 3) % 4 !== 0) {
      const txt = S.turn === 2 ? 'TURN BACK' : S.turn > 0 ? 'TURN RIGHT' : 'TURN LEFT', col = TP.wisp || '#ffd25a', hw = txt.length * 8;
      D.text(txt, 320, 74, col, { a: 'c', s: 2, sh: TP.ink });
      if (S.turn !== 2) {   // a drawn arrowhead on the side to turn to (the font has none)
        const d = S.turn > 0 ? 1 : -1, ax = 320 + d * (hw + 16);
        for (let k = 0; k < 8; k++) { const xx = ax + d * (k - 4) * 2 - (d < 0 ? 1 : 0), hh = 16 - k * 2; D.rect(xx - 1, 74 + 8 - hh / 2 - 1, 4, hh + 2, TP.ink); }
        for (let k = 0; k < 8; k++) { const xx = ax + d * (k - 4) * 2, hh = 14 - k * 2; if (hh > 0) D.rect(xx, 74 + 8 - hh / 2, 2, hh, col); }
      }
    }
    for (const m of S.msg) {
      const k = m.t / m.life, a = m.t < 6 ? m.t / 6 : k > 0.8 ? (1 - k) / 0.2 : 1, rise = m.size ? 0 : k * 24;
      ctx.globalAlpha = Math.max(0, a);
      if (m.size === 2) { const sc = m.t < 8 ? 3 + (8 - m.t) * 0.4 : 3; K().big(m.txt, 320, m.y - 10, { s: Math.round(sc), fill: [m.col, m.col, TP.white], ol: TP.ink, ow: 2, sh: TP.ink, sd: 2, a: 'c' }); }
      else D.text(m.txt, 320, m.y - rise, m.col, { a: 'c', s: m.size === 1 ? 2 : 1, sh: TP.ink });
      ctx.globalAlpha = 1;
    }
  },
  meter(ctx, x, y, w, h, low, t) {
    D.rect(x, y, w, h, TP.ink); D.rect(x + 2, y + 2, w - 4, h - 4, TP.st1); D.rect(x + 6, y + 16, w - 12, h - 22, TP.black);
    D.rect(x + 2, y + 2, w - 4, 2, TP.st3);
    for (const sx of [x + 8, x + w - 12]) D.rect(sx, y + 6, 4, 4, low && (t >> 3) & 1 ? TP.rd4 : TP.gh2);
  },
  soul(ctx, x, y, on, t) {
    const c = on ? [TP.gh4, TP.gh2] : [TP.st2, TP.st1], b = on ? Math.round(Math.sin(t * 0.1) * 1.5) : 0;
    D.rect(x + 3, y + b, 12, 3, TP.ink); D.rect(x + 1, y + 2 + b, 16, 12, TP.ink); D.rect(x + 1, y + 14 + b, 4, 4, TP.ink); D.rect(x + 7, y + 14 + b, 4, 3, TP.ink); D.rect(x + 13, y + 14 + b, 4, 4, TP.ink);
    D.rect(x + 4, y + 1 + b, 10, 3, c[0]); D.rect(x + 2, y + 3 + b, 14, 11, c[0]); D.rect(x + 2, y + 14 + b, 3, 3, c[1]); D.rect(x + 8, y + 14 + b, 2, 2, c[1]); D.rect(x + 13, y + 14 + b, 3, 3, c[1]);
    if (on) { D.rect(x + 5, y + 6 + b, 2, 3, TP.ink); D.rect(x + 11, y + 6 + b, 2, 3, TP.ink); }
  },
  drawFare(ctx, demo) {
    const S = this.S, Tn = this.level().T, t = S.t;
    const x = 12, y = S.tut ? 194 : 64, w = 212, h = 64;   // (under the lesson's box in the driving school)
    if (!S.ride && !S.board) {
      if (S.alight || demo) return;
      if ((t >> 5) % 4 === 3) return;
      D.text(S.wait.length ? 'FOLLOW HINOKO TO A FARE' : 'LOOKING FOR FARES…', 364, 452, TP.gh3, { a: 'c', sh: TP.ink });
      return;
    }
    D.rect(x, y, w, h, TP.ink); D.rect(x + 2, y + 2, w - 4, h - 4, TP.vi0); D.rect(x + 2, y + 2, w - 4, 2, TP.vi2);
    const kind = S.ride ? S.ride.kind : S.board.w.kind, pc = PR.canvas('p_' + kind + ((t >> 4) & 1));
    if (pc) { ctx.save(); ctx.beginPath(); ctx.rect(x + 4, y + 4, 52, h - 8); ctx.clip(); ctx.drawImage(pc, x + 4, y + 4, 56, Math.round(56 * pc.height / pc.width)); ctx.restore(); }
    const R0 = S.ride;
    if (!R0) { D.text('GETTING IN…', x + 62, y + 12, TP.gh3, { sh: TP.ink }); return; }
    const dest = Tn.places[R0.dest];
    D.text('TO', x + 62, y + 8, TP.st5, { sh: TP.ink }); D.text(dest.name, x + 84, y + 8, TP.gd3, { sh: TP.ink });
    D.text(String(Math.max(0, S.dist)) + ' BLOCKS', x + 62, y + 20, TP.st6, { sh: TP.ink });
    // the candle: wax shrinking, the flame
    const f = R0.left / R0.max, bx = x + 62, by = y + 38, bw = 138;
    D.rect(bx - 2, by - 2, bw + 4, 12, TP.ink); D.rect(bx, by, bw, 8, TP.ink2);
    const col = f >= TIER[0].f ? TP.gd3 : f >= TIER[1].f ? TP.gh3 : f > 0 ? TP.lp2 : TP.rd3;
    D.rect(bx, by, Math.round(bw * f), 8, col); D.rect(bx, by, Math.round(bw * f), 2, TP.white);
    for (const tf of [TIER[0].f, TIER[1].f]) D.rect(bx + Math.round(bw * tf), by - 2, 1, 12, TP.ink);
    const fx = bx + Math.round(bw * f); if (f > 0) { D.rect(fx - 1, by - 7 + ((t >> 2) & 1), 3, 5, TP.lp3); D.rect(fx, by - 9, 1, 3, TP.lp5); }
    D.text(f >= TIER[0].f ? 'TIP X2' : f >= TIER[1].f ? 'TIP X1.5' : f > 0 ? 'TIP' : 'LATE!', bx + bw, by + 12, col, { a: 'r', sh: TP.ink });
    if (R0.fear) D.text('SPOOKED X' + R0.fear, bx, by + 12, TP.rd4, { sh: TP.ink });
  },
  // the map in the corner: the streets turned with the cab (up = ahead), the fares and the door
  drawMap(ctx) {
    const S = this.S, lv = this.level(), Tn = lv.T, P = S.P, C = S.cam, t = S.t;
    const cx = 572, cy = 412, r = 58, sc = 5;
    if (!lv.map) {
      const c = BB.cv(Tn.MW * sc, Tn.MH * sc), g = c.getContext('2d');
      for (let j = 0; j < Tn.MH; j++) for (let i = 0; i < Tn.MW; i++) {
        const ty = Tn.cell[j * Tn.MW + i];
        g.fillStyle = ty === TW.ROAD ? '#5a5a7c' : ty === TW.PLAZA ? '#7f7e9e' : ty === TW.WATER ? '#1c3c68' : ty === TW.GRASS ? '#1c4026' : ty === TW.LOW ? '#26273e' : '#151424';
        g.fillRect(i * sc, j * sc, sc, sc);
      }
      for (const p of Tn.places) { g.fillStyle = '#c27c12'; g.fillRect(p.i * sc, p.j * sc, sc, sc); }
      lv.map = c;
    }
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r + 4, 0, Math.PI * 2); ctx.fillStyle = TP.ink; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip(); ctx.fillStyle = '#0b0912'; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.translate(cx, cy); ctx.rotate(-C.a - Math.PI / 2); ctx.translate(-P.x * sc, -P.y * sc);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(lv.map, 0, 0);
    const dot = (x, y, c, s) => { ctx.fillStyle = TP.ink; ctx.fillRect(x * sc - s / 2 - 1, y * sc - s / 2 - 1, s + 2, s + 2); ctx.fillStyle = c; ctx.fillRect(x * sc - s / 2, y * sc - s / 2, s, s); };
    for (const w of S.wait) dot(w.x, w.y, (t >> 3) & 1 ? TP.gh4 : TP.gh2, 6);
    if (S.ride) { const p = Tn.places[S.ride.dest]; dot(p.x, p.y, (t >> 3) & 1 ? TP.gd4 : TP.gd2, 8); }
    for (const c of S.cars) dot(c.x, c.y, TP.rd3, 3);
    ctx.restore();
    // the cab in the middle, pointing up; the ring
    ctx.save(); ctx.strokeStyle = TP.gd2; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r + 1, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    D.rect(cx - 3, cy - 5, 7, 10, TP.ink); D.rect(cx - 2, cy - 4, 5, 8, TP.cb4); D.rect(cx - 1, cy - 4, 3, 2, TP.gh3);
    D.text('N', cx + Math.cos(-C.a - Math.PI / 2 - Math.PI / 2) * (r - 6) - 3, cy + Math.sin(-C.a - Math.PI) * (r - 6) - 3, TP.st5, { sh: TP.ink });
  },
};
window.TaxiGame = G;
BB.add(G);
})();
