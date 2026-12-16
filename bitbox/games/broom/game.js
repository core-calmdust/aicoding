/* BROOM EXPRESS (ほうき急便) — BITBOX, a 640×480 pseudo-3D flight game. claude/bitbox-broom-spec.md is the spec.
   ペチカ, an apprentice witch of the Moonlight Post, flies low through five districts on the night before the Lantern
   Festival with her cat スス: through the magic rings (time and magic), to the houses whose envelope glows (a parcel
   thrown when the lock-on ring is tight is a PERFECT delivery), under the washing lines and bridges, past bells, crows,
   wind and fireworks, before the clock runs out. Everything the game plays is in this.S (saves, run-ahead); the district
   (route, textures, pictures) is made from S.si when it is needed (this.lv).
   Files: art.js (palette, pictures) · world.js (routes) · props.js (sprites) · render.js (the 3D picture) · game.js
   (this: flight, rules, HUD) · screens.js (title, cards, scenes) · select.js (the mode select) · music.js · i18n.js. */
(function () {
'use strict';
const { D, IN, rng } = BB;
const A = window.BroomArt, W = window.BroomWorld, PRP = window.BroomProps, R = window.BroomRender, { BP } = A;
const SW = 640, SH = 480, RECKEY = 'broom';
const K = () => window.BBCard;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ---------------- tuning (claude/bitbox-broom-spec.md §2) ---------------- */
const T = {
  V0: 0.30, VB: 0.64, VLOW: 0.035,         // cruise, dashing (0.47 until こあ 2026-12-15「ブースターはもっと高速に」), extra low (units a frame)
  STEER: 0.15, SACC: 0.020,                // sideways: top speed, how fast it gets there
  CLIMB: 0.10, CACC: 0.014,                // up and down
  ALT0: 0.55, ALT1: 9.6, LOW: 1.35,        // lowest, highest, "low flight" under this
  MP_DRAIN: 0.55, MP_START: 8, MP_GAIN: 0.03,  // magic: held A burns MP_DRAIN a frame (a full meter ≈ 3 s); a dash starts with
                                           // MP_START or more; regained a frame. こあ 2026-12-16: back to "only while held" (a tap
                                           // dash of a fixed length carried her too far); 2026-12-15 it was a tap spending 34
  MP_STAR: 10, MP_RING: 9, MP_GOLD: 30,     // magic back: a magic star, a ring, a gold ring; a checkpoint fills it
                                           // a stretch's time: its length at cruise speed × the district's pace (world.js, spec §2)
  CAM_BACK: 4.0, CAM_UP: 1.35, F: 380,
  RING_R: 1.08, LOCK_FAR: 40, PERFECT: [4.5, 13], GOOD: 24,   // lock-on: segments ahead
  HIT_T: 46,
};
const MODES = {
  easy: { time: 1.3, cont: 3, lock: 1.2, haz: 0.85 },
  normal: { time: 1.0, cont: 3, lock: 1.0, haz: 1.0 },
  hard: { time: 0.86, cont: 1, lock: 0.9, haz: 1.2 },
};
const GRADE = { P: { pts: 3000, word: 'PERFECT!', col: BP.gd3 }, G: { pts: 1500, word: 'GOOD!', col: BP.mg2 }, O: { pts: 700, word: 'OK', col: BP.st6 } };

const G = {
  id: 'broom', name: 'BROOM EXPRESS', screen: 'yoko', w: SW, h: SH, color: '#9358cc',
  T, MODES, GRADE,
  glow: 0,   // its own lights (render.js)
  i18n: window.BroomI18n || {},
  music: window.BroomMusic,
  padLabels: { a: 'brBoost', b: 'brThrow' },
  get cab() { return window.BROOM_CAB || null; },   // cab/cabinet.js loads after this file
  logoAt: [320, 100],
  S: null, L: null,
  resumeSong(S) { return S && S.tut ? 'train' : 'st' + ((S && S.si) || 0); },
  saveLabel(S) { return 'DISTRICT ' + ((S.si || 0) + 1); },
  howKeys(touch) {
    return touch ? [['✚', 'brFly'], ['A', 'brBoost'], ['B', 'brThrow']]
      : [['← → ↑ ↓ / WASD', 'brFly'], ['Z / Space', 'brBoost'], ['X / Shift', 'brThrow']];
  },
  boot() { this.S = this.attractState(); },
  attractState() { return { mode: 'title', t: 0 }; },
  playing() { const m = this.S && this.S.mode; return !!m && !['title', 'cast', 'scores', 'demo', 'howto'].includes(m); },
  canSave() { const m = this.S && this.S.mode; return !this.S.tut && !this.S.demo && (m === 'play' || m === 'intro'); },
  snapshot() { return JSON.parse(JSON.stringify(this.S)); },
  restore(S) { this.S = S; this.lv = null; this.level(); },

  /* ---------------- records ---------------- */
  boardKey(gm) { return RECKEY + '-' + (gm || 'normal'); },
  scores(gm) {
    const r = BB.load();
    return (r.scores && r.scores[this.boardKey(gm)]) || [['PCK', 300000], ['SUS', 250000], ['OWL', 200000], ['MAI', 160000], ['LUM', 120000], ['TOM', 90000], ['ANN', 70000], ['BIT', 50000], ['BOX', 30000], ['RIN', 10000]].map(([n, s]) => ({ n, s }));
  },
  hiScore() { const S = this.S; return Math.max((this.scores(S && S.gm || 'normal')[0] || { s: 0 }).s, (S && S.score) || 0); },

  /* ---------------- a new run ---------------- */
  selectMode() { const r = BB.load(), g = r.gm && r.gm[RECKEY]; this.S = { mode: 'select', t: 0, sel: Math.max(0, ['easy', 'normal', 'hard'].indexOf(g)) }; if (this.S.sel < 0) this.S.sel = 1; },
  // the DEBUG MENU (js/debug.js, F3 in a build still being made): any stage; the ending
  dbg: {
    stages() { return W.STAGES.map(s => s.name); }, hold: { time: 'time' },
    jump(i) { const S = this.S; S.tut = null; S.si = i; this.startStage(true); },
    extra: [{ l: 'ENDING', run(o) { this.newGame(o.mode); const S = this.S; S.si = W.STAGES.length - 1; this.startStage(true); S.mode = 'ending'; S.t = 0; Chip.stop(); Chip.play('ending'); } }],
  },
  newGame(gm) {
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    const M = MODES[gm];
    this.S = { mode: 'story', t: 0, gm, si: 0, score: 0, cont: M.cont, conts: 0, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), time: 0, nextExt: 1 };
    BB.dipRun(this.S, this.id);
    this.S.spare = this.S.lv0 || 3;   // the LIVES switch is the spare parcels in the bag
    if (this.S.cont > 0 && !this.S.contAll && BB.dip(this.id).cont === 0) this.S.cont = M.cont;
    Chip.play('story');
  },
  // the race (こあ 2026-12-15「一定の区間でタイムエクステンドするレースゲー方式」): the district is cut into stretches by its
  // checkpoints (tk.cps); the clock is given the first stretch's time at the start and each checkpoint adds the next one's,
  // and what is left goes on into the next district. Whole seconds, in frames.
  legs() {
    const S = this.S, tk = this.level().tk, M = MODES[S.gm] || MODES.normal, out = [], pace = tk.st.pace || 1;
    let z0 = 6;
    // (the first stretch has 4 seconds more: she starts from a hover, and after a continue there is nothing carried)
    for (const c of tk.cps) { out.push(Math.round(((c - z0) / (T.V0 * 60) * pace + (out.length ? 0 : 4)) * M.time / BB.rk(S, 0.06)) * 60); z0 = c; }
    return out;
  },
  // a district starts (or starts again after a continue): the clock gets the first stretch, the bag is filled
  startStage(again) {
    const S = this.S, lv = this.level(true), st = lv.tk.st;
    const legs = S.tut ? [0] : this.legs();
    S.carry = again ? 0 : Math.max(0, S.time || 0);
    S.time = S.carry + legs[0]; S.cpi = 0;
    S.mode = 'intro'; S.t = 0;
    S.P = { z: 6, x: 0, alt: 2.2, vx: 0, va: 0, v: 0.2, bank: 0, pv: 0, mp: 68, boost: 0, dashT: 0, hitT: 0, spin: 0, throwT: 0, chain: 0, lowT: 0, inv: 0, wall: 0 };
    S.parcels = lv.tk.tgts.length + (S.spare || 3);
    S.got = []; S.sgot = []; S.sN = 0; S.tdone = []; S.pcl = []; S.fx = []; S.msg = []; S.pop = []; S.fw = []; S.hz = []; S.ringN = 0; S.ringMax = lv.tk.rings.length;
    S.hits = 0; S.lowSc = 0; S.lock = null; S.stT = 0; S.tick = -1;
    S.cam = { z: 2, x: 0, y: lv.tk.Y[0] + 3.4, hd: lv.tk.HD[0], f: T.F, hor: 176, roll: 0, shx: 0, shy: 0 };
    Chip.stop(); Chip.play('intro');
  },
  // the district's route, ground and pictures, made from S.si
  level(force) {
    const S = this.S, key = (S.tut ? 'T' : '') + (S.si || 0);
    if (this.lv && this.lv.key === key && !force) return this.lv;
    if (this.lv && this.lv.key === key) return this.lv;
    const tk = W.build(S.si || 0, !!S.tut), tex = W.textures(tk), props = PRP.forStage(tk.st, S.si || 0);
    W.dropTextures(tk.st.key);
    this.lv = { key, tk, tex, props };
    return this.lv;
  },
  gy(z) { const tk = this.lv.tk, N = tk.N; if (tk.loop) z = ((z % N) + N) % N; else z = clamp(z, 0, N - 1); const i = Math.floor(z), f = z - i; return tk.Y[i] + (tk.Y[Math.min(N, i + 1)] - tk.Y[i]) * f; },
  seg(z) { const tk = this.lv.tk, N = tk.N; return tk.loop ? ((Math.floor(z) % N) + N) % N : clamp(Math.floor(z), 0, N - 1); },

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
    const S = this.S, P = S.P;
    // she hovers at the start while the card plays, then GO
    this.fly(true);
    if (S.t === 1 && this.introSfx) this.introSfx(0);
    if (this.introSfx) this.introSfx(S.t);
    if (S.t >= 200 || (S.t > 60 && (IN.p('a') || IN.p('st')))) { S.mode = 'play'; S.t = 0; S.stT = 0; Chip.play(this.resumeSong(S)); Chip.sfx('go'); this.say('GO!', BP.gd3, 2); }
  },
  stepPlay() {
    const S = this.S, P = S.P, lv = this.level();
    S.stT++;
    // a save from before the race has no checkpoint count nor stars
    if (S.cpi == null) { S.cpi = 0; S.sgot = []; S.sN = 0; while (S.cpi < lv.tk.cps.length - 1 && P.z >= lv.tk.cps[S.cpi]) S.cpi++; }
    this.fly(false);
    if (S.mode !== 'play') return;
    // the clock
    if (!S.tut) {
      S.time--;
      const sec = Math.ceil(S.time / 60);
      if (sec <= 10 && sec !== S.tick && S.time > 0) { S.tick = sec; Chip.sfx('tick'); }
      if (S.time <= 0) { S.time = 0; S.mode = 'timeup'; S.t = 0; Chip.stop(); Chip.play('timeup'); return; }
    }
    // a checkpoint: the next stretch's time, the magic filled
    if (!S.tut && S.cpi < lv.tk.cps.length - 1 && P.z >= lv.tk.cps[S.cpi]) this.checkpoint();
    // the goal
    if (!lv.tk.loop && P.z >= lv.tk.goal) { this.toClear(); return; }
    if (S.tut && this.stepTut) this.stepTut();
  },

  checkpoint() {
    const S = this.S, P = S.P, legs = this.legs();
    S.cpi++;
    const add = legs[S.cpi] || 0;
    S.time += add; S.tick = -1; P.mp = 100; P.mpFx = 40;
    Chip.sfx('checkpoint');
    this.say('CHECK POINT!', BP.gd3, 2, 150); this.say('EXTEND TIME +' + Math.round(add / 60) + ' SEC', BP.gd3, 1, 196); this.say('MAGIC FULL', BP.mg2, 0, 330);
    for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2; this.fx({ k: 'star', x: 320 + Math.cos(a) * 30, y: 190 + Math.sin(a) * 16, vx: Math.cos(a) * 7, vy: Math.sin(a) * 4, life: 34, c: k & 1 ? BP.gd3 : BP.mg2 }); }
  },

  /* ---------------- flying ---------------- */
  fly(hover) {
    const S = this.S, P = S.P, lv = this.level(), tk = lv.tk, M = MODES[S.gm] || MODES.normal;
    const demo = S.demo, ai = demo ? this.autopilot() : null;
    const hold = k => ai ? !!ai[k] : IN.h(k), press = k => ai ? !!ai['p' + k] : IN.p(k);
    const stun = P.hitT > 0;
    if (P.hitT > 0) P.hitT--;
    if (P.inv > 0) P.inv--;
    // ---- speed ----
    // the dash: only while A is held, burning the meter
    const want = !stun && !hover && hold('a');
    if (want && !P.dashT && press('a')) {
      if (P.mp >= T.MP_START) {
        P.dashT = 1; P.dashN = (P.dashN || 0) + 1; P.v = Math.max(P.v, T.V0 + 0.08); Chip.sfx('boost'); S.shake = Math.max(S.shake || 0, 4); P.kick = 12;
        for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; this.fx({ k: 'star', rel: 1, x: Math.cos(a) * 10, y: 30 + Math.sin(a) * 6, vx: Math.cos(a) * 4, vy: Math.sin(a) * 2 + 1, life: 20, c: k & 1 ? BP.pk2 : BP.mg3 }); }
      } else { Chip.sfx('empty'); this.say('NO MAGIC', BP.mg2, 0, 330); }
    }
    if (P.dashT && (!want || P.mp <= 0)) { if (P.mp <= 0 && want) this.say('NO MAGIC', BP.mg2, 0, 330); P.dashT = 0; }
    const boosting = P.dashT > 0;
    if (boosting) { P.dashT++; P.mp = Math.max(0, P.mp - T.MP_DRAIN); P.boost = Math.min(1, P.boost + 0.12); }
    else { P.mp = Math.min(100, P.mp + T.MP_GAIN); P.boost = Math.max(0, P.boost - 0.06); }
    const low = P.alt < T.LOW;
    const vt = hover ? 0.03 : stun ? T.V0 * 0.45 : (boosting ? T.VB : T.V0) + (low ? T.VLOW : 0);
    P.v += (vt - P.v) * (vt > P.v ? (boosting ? 0.1 : 0.03) : 0.04);
    if (P.kick > 0) P.kick--;
    if (P.mpFx > 0) P.mpFx--;
    // ---- steering ----
    let sx = (hold('r') ? 1 : 0) - (hold('l') ? 1 : 0), sy = (hold('u') ? 1 : 0) - (hold('d') ? 1 : 0);
    if (!ai && IN.ax != null && IN.ax !== 0 && Math.abs(IN.ax) > Math.abs(sx)) sx = IN.ax;
    if (stun) { sx *= 0.3; sy *= 0.3; }
    P.vx += clamp(sx * T.STEER - P.vx, -T.SACC, T.SACC);
    P.va += clamp(sy * T.CLIMB - P.va, -T.CACC, T.CACC);
    const i = this.seg(P.z);
    // the turn pulls her to its outside a little; the wind pushes
    P.x -= tk.C[i] * P.v * 5.5;
    let gust = 0;
    for (const h of tk.haz) if (h.k === 'gust' && P.z >= h.i && P.z < h.i + h.len) gust = h.dir;
    if (gust) { P.x += gust * 0.05 * M.haz * BB.rk(S, 0.08); if (S.t % 6 === 0) this.fx({ k: 'wind', x: gust < 0 ? SW + 10 : -10, y: 80 + Math.random() * 300, vx: -gust * (14 + Math.random() * 6), life: 40 }); }
    P.x += P.vx; P.alt += P.va;
    // the street's walls (the house fronts)
    const bw = tk.BW[i] - 0.45;
    if (Math.abs(P.x) > bw) {
      const sd = Math.sign(P.x); P.x = sd * bw;
      if (Math.abs(P.vx) > 0.04 && !hover && P.wall <= 0) { P.vx = -sd * 0.06; P.v *= 0.85; P.wall = 20; Chip.sfx('bonk'); this.burst(sd > 0 ? 470 : 170, 300, BP.st6, 8); S.shake = 6; }
      else P.vx *= 0.5;
    }
    if (P.wall > 0) P.wall--;
    if (P.alt < T.ALT0) { P.alt = T.ALT0; if (P.va < 0) P.va = 0; }
    if (P.alt > T.ALT1) { P.alt = T.ALT1; if (P.va > 0) P.va = 0; }
    const z0 = P.z;
    P.z += P.v;
    if (tk.loop && P.z >= tk.N) { P.z -= tk.N; }
    P.bank += (clamp(P.vx / T.STEER, -1, 1) * 0.42 - P.bank) * 0.18;
    P.pv += (clamp(P.va / T.CLIMB, -1, 1) - P.pv) * 0.15;
    if (P.throwT > 0) P.throwT--;
    if (!hover) {
      // the low flight bonus
      if (low && P.v > T.V0 * 0.9) { P.lowT++; if (P.lowT % 6 === 0) { S.score += 10; S.lowSc += 10; } if (P.lowT % 3 === 0) this.fx({ k: 'spray', x: 0, y: 0, rel: 1, vx: (Math.random() - 0.5) * 3, vy: -1 - Math.random() * 2, life: 22 }); }
      else P.lowT = 0;
      this.crossings(z0, P.z);
      this.stars(z0, P.z);
      this.targets(press('b'));
      this.hazards(z0, P.z);
      this.extend();
    }
    // the sparkle trail from the bristles
    if (S.t % (boosting ? 1 : 2) === 0) this.fx({ k: 'trail', rel: 1, x: (Math.random() - 0.5) * 14, y: 40 + Math.random() * 10, vx: (Math.random() - 0.5) * 1.2, vy: 1 + Math.random() * 1.5, life: 26 + (Math.random() * 10 | 0), c: boosting ? (Math.random() < 0.5 ? BP.pk2 : BP.mg2) : (Math.random() < 0.6 ? BP.gd3 : BP.mg2) });
    this.camera();
    this.stepFx();
    this.stepPcl();
  },
  camera() {
    const S = this.S, P = S.P, C = S.cam, tk = this.lv.tk;
    C.z = P.z - T.CAM_BACK - P.boost * 0.9;
    C.x += (P.x * 0.82 - C.x) * 0.14;
    const ty = this.gy(P.z) + P.alt + T.CAM_UP - P.pv * 0.25;
    C.y += (ty - C.y) * 0.16;
    const hz = this.headAt(C.z + 2.5);
    let dh = hz - C.hd; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); C.hd += dh * 0.2;
    C.roll += (P.bank * 0.5 + (P.spin ? Math.sin(P.spin) * 0.3 : 0) - C.roll) * 0.14;
    C.hor = 176 - (P.alt - 2.2) * 4.5 + P.pv * 16;
    // the dash: the view widens and the camera drops back (the town rushes past), with a jolt as it starts
    C.f = T.F * (1 - P.boost * 0.3) * (1 + (P.kick || 0) * 0.006);
    if (S.shake > 0) { S.shake--; C.shx = (Math.random() - 0.5) * S.shake; C.shy = (Math.random() - 0.5) * S.shake; } else { C.shx = C.shy = 0; }
    if (P.spin) { P.spin += 0.4; if (P.spin > Math.PI * 2) P.spin = 0; }
  },
  headAt(z) { const tk = this.lv.tk, N = tk.N; if (tk.loop) z = ((z % N) + N) % N; else z = clamp(z, 0, N - 1); const i = Math.floor(z); return tk.HD[i] + tk.C[i] * (z - i); },

  /* ---------------- rings ---------------- */
  crossings(z0, z1) {
    const S = this.S, P = S.P, tk = this.lv.tk;
    for (let id = 0; id < tk.rings.length; id++) {
      const r = tk.rings[id]; if (S.got[id]) continue;
      if (!(r.i + 0.5 > z0 && r.i + 0.5 <= z1)) continue;
      const d = Math.hypot(P.x - r.x, P.alt - r.y);
      if (d < T.RING_R) {
        S.got[id] = 1; S.ringN++;
        P.chain = Math.min(P.chain + 1, 20);
        const mul = Math.min(10, P.chain), pts = (r.gold ? 1000 : 100) * mul;
        S.score += pts; this.magic(r.gold ? T.MP_GOLD : T.MP_RING);
        Chip.sfx(r.gold ? 'gold' : 'ring');
        this.ringBurst(r.gold);
        if (P.chain >= 2) this.say('RING X' + P.chain, r.gold ? BP.gd3 : BP.mg2, 0, 360);
      } else if (d < 3.2) { if (P.chain >= 3) this.say('CHAIN LOST', BP.st4, 0, 360); P.chain = 0; }
    }
  },
  // magic stars: a pinch of magic back each, and a few points
  stars(z0, z1) {
    const S = this.S, P = S.P, tk = this.lv.tk;
    for (let id = 0; id < tk.stars.length; id++) {
      const m = tk.stars[id]; if (S.sgot[id]) continue;
      if (!(m.i + 0.5 > z0 - 0.3 && m.i + 0.5 <= z1 + 0.3)) continue;
      if (Math.hypot(P.x - m.x, P.alt - m.y) < 1.15) {
        S.sgot[id] = 1; S.sN++; S.score += 200; this.magic(T.MP_STAR); Chip.sfx('star');
        for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; this.fx({ k: 'star', rel: 1, x: 0, y: 10, vx: Math.cos(a) * 3, vy: Math.sin(a) * 3 - 1, life: 18, c: k & 1 ? BP.mg3 : BP.pk2 }); }
      }
    }
  },
  magic(n) { const P = this.S.P; if (P.mp < 100) P.mpFx = 24; P.mp = Math.min(100, P.mp + n); },
  ringBurst(gold) { for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; this.fx({ k: 'star', rel: 1, x: 0, y: -30, vx: Math.cos(a) * 4, vy: Math.sin(a) * 4, life: 24, c: gold ? BP.gd3 : BP.mg2 }); } },

  /* ---------------- deliveries ---------------- */
  // the lock-on: the nearest house still waiting, ahead, on her side, at about her height
  lockOf() {
    const S = this.S, P = S.P, tk = this.lv.tk, M = MODES[S.gm] || MODES.normal;
    let best = null;
    for (let id = 0; id < tk.tgts.length; id++) {
      const T0 = tk.tgts[id]; if (S.tdone[id] || S.pcl.some(q => q.tgt === id)) continue;
      const dz = T0.i - P.z; if (dz < T.PERFECT[0] - 1.5 || dz > T.LOCK_FAR * M.lock) continue;
      const dx = Math.abs(T0.x - P.x), dy = Math.abs(T0.y - P.alt);
      if (dx > 6.8 + (T0.big ? 2 : 0) || dy > 3.6 + (T0.big ? 1.5 : 0)) continue;
      if (!best || dz < best.dz) best = { id, dz, dx, dy };
    }
    if (!best) return null;
    const p = T.PERFECT, M2 = M.lock;
    best.g = best.dz < p[0] ? 'L' : best.dz <= p[1] * M2 ? 'P' : best.dz <= T.GOOD * M2 ? 'G' : 'O';
    return best;
  },
  targets(throwP) {
    const S = this.S, P = S.P, tk = this.lv.tk;
    S.lock = this.lockOf();
    // a house passed without its parcel
    for (let id = 0; id < tk.tgts.length; id++) {
      if (S.tdone[id]) continue;
      if (P.z > tk.tgts[id].i + 1.5 && !S.pcl.some(q => q.tgt === id)) { S.tdone[id] = { g: 'M', t: S.t }; Chip.sfx('miss'); this.say('MISSED...', BP.st4, 1, 150); }
    }
    if (!throwP || P.throwT > 8) return;
    if (S.parcels <= 0) { Chip.sfx('empty'); this.say('NO PARCELS!', BP.red2, 1, 150); return; }
    S.parcels--; P.throwT = 22; Chip.sfx('throw');
    const L = S.lock && S.lock.g !== 'L' ? S.lock : null;
    const y0 = this.gy(P.z) + P.alt + 0.4;
    if (L) {
      const T0 = tk.tgts[L.id], ty = this.gy(T0.i) + T0.y;
      const n = 22 + Math.round(L.dz * 0.4);
      S.pcl.push({ z: P.z + 0.4, x: P.x + 0.3, y: y0, z1: T0.i, x1: T0.x, y1: ty, n, k: 0, tgt: L.id, g: L.g, z0: P.z + 0.4, x0: P.x + 0.3, y0 });
    } else {
      // no lock: it flies on and falls into the street
      S.pcl.push({ z: P.z + 0.4, x: P.x + 0.3, y: y0, vz: P.v + 0.18, vx: P.vx * 0.5, vy: 0.1, free: 1, k: 0 });
    }
  },
  stepPcl() {
    const S = this.S, tk = this.lv.tk;
    for (let q = S.pcl.length - 1; q >= 0; q--) {
      const p = S.pcl[q]; p.k++;
      if (p.free) {
        p.z += p.vz; p.x += p.vx; p.y += p.vy; p.vy -= 0.018;
        if (p.y < this.gy(p.z) + 0.2 || p.k > 120) { S.pcl.splice(q, 1); this.say('WASTED!', BP.st4, 1, 150); Chip.sfx('thud'); }
        continue;
      }
      // homing: a lobbed arc from the hand to the house (the target moves with the route, not the camera)
      const u = Math.min(1, p.k / p.n), e = u;
      p.z = p.z0 + (p.z1 - p.z0) * e; p.x = p.x0 + (p.x1 - p.x0) * e; p.y = p.y0 + (p.y1 - p.y0) * e + Math.sin(u * Math.PI) * 2.2;
      if (u >= 1) { S.pcl.splice(q, 1); this.deliver(p.tgt, p.g); }
    }
  },
  deliver(id, g) {
    const S = this.S, Gd = GRADE[g] || GRADE.O;
    if (S.tdone[id]) return;
    S.tdone[id] = { g, t: S.t };
    S.score += Gd.pts;
    Chip.sfx(g === 'P' ? 'perfect' : 'deliver');
    this.say(Gd.word, Gd.col, 2, 170);
    if (g === 'P') { S.P.look = 70; for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; this.fx({ k: 'star', x: 320 + Math.cos(a) * 20, y: 150 + Math.sin(a) * 20, vx: Math.cos(a) * 5, vy: Math.sin(a) * 5, life: 30, c: k & 1 ? BP.gd3 : BP.pk2 }); } }
  },

  /* ---------------- hazards ---------------- */
  hazPos(h, idx, t) {
    // where a moving hazard is now (deterministic in time: nothing to keep in the state)
    const S = this.S, M = MODES[S.gm] || MODES.normal, sp = M.haz * BB.rk(S, 0.08);
    if (h.k === 'bell') { const a = Math.sin(t * 0.045 * sp + idx); return { z: h.i, x: h.x + a * 2.3, y: h.y - 1.0 - (1 - Math.cos(a)) * 0.5 }; }
    if (h.k === 'balloon') return { z: h.i, x: h.x + Math.sin(t * 0.02 + idx) * 0.7, y: h.y + 1 + Math.sin(t * 0.03 + idx * 2) * 0.5 };
    return null;
  },
  crows(h, idx, t) {
    const S = this.S, M = MODES[S.gm] || MODES.normal, sp = M.haz * BB.rk(S, 0.08), out = [];
    const cx = h.x + Math.sin(t * 0.03 * sp + idx) * 1.6, cy = h.y + Math.cos(t * 0.05 * sp + idx) * 0.6;
    for (let j = 0; j < h.n; j++) { const a = t * 0.07 * sp + j * Math.PI * 2 / h.n; out.push({ z: h.i + Math.sin(a) * 1.4, x: cx + Math.cos(a) * 1.3, y: cy + Math.sin(a * 2) * 0.4, f: ((t >> 3) + j) & 1, fl: Math.cos(a) > 0 }); }
    return out;
  },
  hazards(z0, z1) {
    const S = this.S, P = S.P, tk = this.lv.tk, t = S.t;
    const cross = i => i + 0.5 > z0 && i + 0.5 <= z1;
    const a = P.alt, x = P.x;
    for (let idx = 0; idx < tk.haz.length; idx++) {
      const h = tk.haz[idx];
      // fireworks go up as she comes
      if (h.k === 'firework' && S.fw[idx] == null && P.z > h.i - 34) { S.fw[idx] = t; Chip.sfx('launch'); }
      if (!cross(h.i) && h.k !== 'crows' && h.k !== 'bell' && h.k !== 'balloon') continue;
      let hit = false, bonus = null;
      switch (h.k) {
        case 'washing': hit = a > h.y - 1.15 && a < h.y + 0.3; break;
        case 'lanterns': hit = a > h.y - 0.75 && a < h.y + 0.35 && Math.abs(x - h.gap) > 1.15; break;
        case 'bridge': {
          const open = Math.abs(x) < (h.w - 1.4) * 0.8 && a < 2.3;
          hit = !open && a < 4.5;
          if (!hit && open) bonus = 'UNDER THE BRIDGE!';
          break;
        }
        case 'archgate': {
          const half = h.w - 2.2, u = x / half, top = 3.4 + 2.6 * (1 - u * u);
          const open = Math.abs(x) < half - 0.4 && a < top - 0.5;
          hit = !open && a < 7.2;
          if (!hit && open) bonus = 'THROUGH THE GATE!';
          break;
        }
        case 'pine': hit = Math.abs(x - h.x) < 1.4 && a < 8.6; break;
        case 'firework': {
          const age = S.fw[idx] == null ? -1 : t - S.fw[idx];
          if (age > 40 && age < 90) { const r = Math.min(3, (age - 40) * 0.12); hit = Math.hypot(x - h.x, a - 6) < r * 0.8; }
          break;
        }
        case 'crows': {
          if (Math.abs(h.i - P.z) > 2.5) continue;
          for (const c of this.crows(h, idx, t)) if (Math.abs(c.z - P.z) < 0.4 && Math.hypot(c.x - x, c.y - a) < 0.75) { hit = true; break; }
          break;
        }
        case 'bell': {
          if (Math.abs(h.i - P.z) > 0.6) continue;
          const b = this.hazPos(h, idx, t); hit = Math.hypot(b.x - x, (b.y - 0.8) - a) < 1.05;
          break;
        }
        case 'balloon': {
          if (S.pop[idx] || Math.abs(h.i - P.z) > 0.6) continue;
          const b = this.hazPos(h, idx, t);
          if (Math.hypot(b.x - x, b.y - a) < 0.95) { S.pop[idx] = t; S.score += 500; Chip.sfx('pop'); this.say('POP! 500', BP.pk2, 0, 330); for (let k = 0; k < 10; k++) { const an = k / 10 * 6.28; this.fx({ k: 'star', x: 320, y: 280, rel: 1, vx: Math.cos(an) * 3, vy: Math.sin(an) * 3, life: 18, c: BP.pk2 }); } }
          continue;
        }
      }
      if (hit) this.hit(h.k);
      else if (bonus && !S.tut) { S.score += 1000; Chip.sfx('bonus'); this.say(bonus, BP.gd2, 1, 160); this.say('1000', BP.gd2, 0, 330); }
    }
  },
  hit(why) {
    const S = this.S, P = S.P;
    if (P.inv > 0 || P.hitT > 0) return;
    P.hitT = T.HIT_T; P.inv = T.HIT_T + 30; P.spin = 0.01; P.chain = 0; S.hits++;
    P.v *= 0.5; S.shake = 14;
    Chip.sfx('hit');
    this.say(['OUCH!', 'WHOA!', 'EEK!'][S.hits % 3], BP.red2, 1, 150);
    // a parcel flies out of the bag
    if (S.parcels > 0) {
      S.parcels--;
      this.fx({ k: 'lost', x: 300, y: 300, vx: -3 + Math.random() * 6, vy: -7, life: 70 });
      this.say('-1 PARCEL', BP.red2, 0, 330);
    }
    for (let k = 0; k < 14; k++) this.fx({ k: 'star', rel: 1, x: 0, y: -20, vx: (Math.random() - 0.5) * 7, vy: (Math.random() - 0.7) * 6, life: 26, c: k & 1 ? BP.gd3 : BP.white });
  },
  extend() {
    const S = this.S, step = 150000 * BB.ext(S);
    if (!isFinite(step)) return;
    if (S.score >= S.nextExt * step) { S.nextExt++; S.time += 600; Chip.sfx('extend'); this.say('EXTEND TIME! +10 SEC', BP.gd3, 2, 200); }
  },

  /* ---------------- after the district ---------------- */
  toClear() {
    const S = this.S, tk = this.lv.tk;
    let p = 0, g = 0, o = 0, m = 0;
    tk.tgts.forEach((_, id) => { const d = S.tdone[id]; if (!d || d.g === 'M') m++; else if (d.g === 'P') p++; else if (d.g === 'G') g++; else o++; });
    const all = m === 0, flawless = S.hits === 0;
    // the time left goes on into the next district; only after the last is it paid, 100 a second
    const last = S.si >= W.STAGES.length - 1, sec = Math.floor(Math.max(0, S.time) / 60), timeB = S.tut || !last ? 0 : sec * 100;
    S.tally = { p, g, o, m, rings: S.ringN, ringMax: S.ringMax, all, flawless, time: S.time, sec, timeB, last, bonus: (all ? 10000 : 0) + (flawless ? 5000 : 0) + (S.ringN === S.ringMax ? 5000 : 0) + timeB };
    S.score += S.tally.bonus;
    S.mode = 'clear'; S.t = 0; S.P.hitT = 0;
    Chip.stop(); Chip.play('clear');
  },
  stepClear() {
    const S = this.S, P = S.P;
    // she flies on through the gate and slows, the town cheers
    P.v += (0.12 - P.v) * 0.05; P.z += P.v; P.vx *= 0.9; P.x *= 0.97; P.alt += (3 - P.alt) * 0.03;
    P.bank *= 0.9; P.pv *= 0.9;
    this.camera(); this.stepFx();
    if (this.clearSfx) this.clearSfx(S.t);
    if (S.t > 70 && S.t % 22 === 0 && S.t < 300) this.fx({ k: 'boom', x: 100 + Math.random() * 440, y: 60 + Math.random() * 120, life: 50, c: [BP.pk2, BP.gd3, BP.mg2, BP.red2][(S.t / 22) & 3] });
    if ((S.t > 150 && (IN.p('a') || IN.p('st'))) || S.t > 560) {
      if (S.si >= W.STAGES.length - 1) { S.mode = 'ending'; S.t = 0; Chip.stop(); Chip.play('ending'); if (this.onEnd && false) this.onEnd(); return; }
      S.si++; this.startStage(false);
    }
  },
  stepTimeUp() {
    const S = this.S, P = S.P;
    P.v *= 0.96; P.z += P.v; P.alt = Math.max(T.ALT0, P.alt - 0.03); this.camera(); this.stepFx();
    if (S.t > 150) {
      if (S.tut) { this.endTutorial(); return; }
      if (BB.contN(S) > 0 || (window.BBSvc && !BBSvc.free())) { S.mode = 'continue'; S.t = 0; S.cs = 0; Chip.play('cont'); }
      else { S.mode = 'gameover'; S.t = 0; Chip.play('over'); }
    }
  },
  stepContinue() {
    const S = this.S, n = 9 - Math.floor(S.t / 60);
    if (S.t > 20 && (IN.p('l') || IN.p('r') || IN.p('u') || IN.p('d'))) { S.cs ^= 1; Chip.sfx('move'); }
    if (this.contSfx) this.contSfx(S.t);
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
    if (BBSel.entryTick(S)) this.commitEntry();   // 20 s, then the name as it stands (js/modesel.js)
  },
  commitEntry() {
    const S = this.S, r = BB.load(); r.scores = r.scores || {};
    const sc = this.scores(S.gm).concat([{ n: S.name.join(''), s: S.score, d: S.si + 1 }]).sort((a, b) => b.s - a.s).slice(0, 10);
    r.scores[this.boardKey(S.gm)] = sc; r.name = S.name.join(''); BB.save(r);
    this.S = this.attractState(); this.S.mode = 'scores'; this.S.board = S.gm; this.S.hl = S.name.join('') + S.score;
    Chip.play('title'); if (this.onEnd) this.onEnd();
  },

  /* ---------------- attract: title → demo flight → the cast → the board ---------------- */
  stepAttract() {
    const S = this.S, len = { title: 640, demo: 1260, cast: 720, scores: 560 }[S.mode];
    if (S.mode === 'demo' && S.inner) {
      const keep = this.S, mute = { play: Chip.play, sfx: Chip.sfx, stop: Chip.stop }, sv = BB.save;
      Chip.play = Chip.sfx = Chip.stop = () => {}; BB.save = () => {};
      try { this.S = S.inner; this.S.t++; if (this.S.mode === 'play' || this.S.mode === 'intro') { if (this.S.mode === 'intro') { this.S.mode = 'play'; } this.S.stT++; this.fly(false); this.S.time = 3600; } }
      finally { S.inner = this.S; this.S = keep; Object.assign(Chip, mute); BB.save = sv; }
    }
    if (S.t > len) {
      const nx = { title: 'demo', demo: 'cast', cast: 'scores', scores: 'title' }[S.mode];
      S.mode = nx; S.t = 0; S.inner = null;
      if (nx === 'demo') S.inner = this.demoState((S.dn = ((S.dn || 0) + 1)) % 3);
      if (nx === 'scores') S.board = ['normal', 'easy', 'hard'][(S.bt = (S.bt || 0) + 1) % 3];
    }
  },
  demoState(si) {
    const keep = this.S, mute = { play: Chip.play, sfx: Chip.sfx, stop: Chip.stop }; Chip.play = Chip.sfx = Chip.stop = () => {};
    const sv = BB.save; BB.save = () => {};
    try {
      this.S = { mode: 'intro', t: 0, gm: 'normal', si: [0, 2, 4][si] || 0, score: 0, cont: 0, conts: 0, seed: 7, time: 0, demo: 1, spare: 3, nextExt: 1 };
      this.lv = null; this.startStage(false); this.S.mode = 'play'; this.S.time = 3600;
      // start a little way in, where something happens
      const P = this.S.P; P.z = 40; P.v = T.V0; this.camera();
      return this.S;
    } finally { this.S = keep; Object.assign(Chip, mute); BB.save = sv; }
  },
  // the machine flying itself (the demo): to the next ring, to the next house's lock, round what is in the way
  autopilot() {
    const S = this.S, P = S.P, tk = this.lv.tk, o = {};
    let tx = 0, ta = 2.4, ring = null;
    for (let id = 0; id < tk.rings.length; id++) { const r = tk.rings[id]; if (S.got[id]) continue; const dz = r.i - P.z; if (dz > 0.5 && dz < 34) { if (!ring || dz < ring.dz) ring = { dz, r }; } }
    if (ring) { tx = ring.r.x; ta = ring.r.y; }
    // a magic star when the meter is not full and no ring comes first
    if (S.sgot && P.mp < 90) { let ms = null; for (let id = 0; id < tk.stars.length; id++) { const m = tk.stars[id]; if (S.sgot[id]) continue; const dz = m.i - P.z; if (dz > 0.5 && dz < 26 && (!ms || dz < ms.dz)) ms = { dz, m }; } if (ms && (!ring || ms.dz < ring.dz)) { tx = ms.m.x; ta = ms.m.y; } }
    let tg = null;
    for (let id = 0; id < tk.tgts.length; id++) { if (S.tdone[id]) continue; const T0 = tk.tgts[id], dz = T0.i - P.z; if (dz > 3 && dz < 70 && (!tg || dz < tg.dz)) tg = { dz, T0 }; }
    if (tg && (!ring || tg.dz < ring.dz + 8)) { tx = tg.T0.x - tg.T0.sd * 1.8; ta = tg.T0.y - 0.4; }
    for (let idx = 0; idx < tk.haz.length; idx++) {
      const h = tk.haz[idx], dz = h.i - P.z; if (dz < -1 || dz > 16) continue;
      if (h.k === 'washing') ta = h.y > 3.4 ? 1.4 : h.y + 1.6;
      else if (h.k === 'lanterns') { tx = h.gap; ta = h.y - 0.2; }
      else if (h.k === 'bridge') { tx = 0; ta = 1.3; }
      else if (h.k === 'archgate') { tx = 0; ta = 2.6; }
      else if (h.k === 'pine') { if (Math.abs(tx - h.x) < 2) tx = h.x + (P.x > h.x ? 2.4 : -2.4); }
      else if (h.k === 'crows') ta = h.y > 4 ? 1.5 : 6.5;
      else if (h.k === 'bell') ta = 2.0;
      else if (h.k === 'firework') { if (Math.abs(tx - h.x) < 3) tx = h.x + (P.x > h.x ? 3.4 : -3.4); }
    }
    const bw = tk.BW[this.seg(P.z)] - 0.8; tx = clamp(tx, -bw, bw);
    const lead = 0.6;
    o.r = tx > P.x + lead * 0.4; o.l = tx < P.x - lead * 0.4; o.u = ta > P.alt + 0.25; o.d = ta < P.alt - 0.25;
    // dash on the straights, in bursts of about a third of the meter
    const straight = Math.abs(tk.C[this.seg(P.z)]) < 0.003 && !tg;
    if (!P.dashT) P.apUntil = straight && P.mp >= 40 ? P.mp - 34 : null;
    o.a = straight && P.apUntil != null && P.mp > P.apUntil; o.pa = o.a && !P.dashT;
    const L = this.lockOf(); o.pb = !!(L && L.g === 'P');
    return o;
  },

  /* ---------------- effects and words ---------------- */
  fx(o) { const S = this.S; if (BB.ahead) return; if (S.fx.length > 180) S.fx.shift(); o.t = 0; S.fx.push(o); },
  burst(x, y, c, n) { for (let k = 0; k < n; k++) this.fx({ k: 'star', x, y, vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6, life: 20, c }); },
  stepFx() {
    const S = this.S;
    for (let q = S.fx.length - 1; q >= 0; q--) { const f = S.fx[q]; f.t++; f.x += f.vx || 0; f.y += f.vy || 0; if (f.k === 'lost') f.vy += 0.35; if (f.k === 'trail') { f.vx *= 0.96; } if (f.t >= f.life) S.fx.splice(q, 1); }
    for (let q = S.msg.length - 1; q >= 0; q--) { const m = S.msg[q]; m.t++; if (m.t > m.life) S.msg.splice(q, 1); }
  },
  // a word on the screen: size 0 small (at y), 1 middle, 2 big
  say(txt, col, size, y) { const S = this.S; if (BB.ahead || !S.msg) return; S.msg = S.msg.filter(m => !(m.size === size && size > 0)); S.msg.push({ txt, col, size, y: y || (size === 2 ? 150 : 190), t: 0, life: size === 2 ? 90 : 70 }); },

  /* ================= draw ================= */
  draw(ctx) {
    const prev = D.use(ctx), S = this.S, m = S.mode;
    try {
      if (m === 'title') this.drawTitle();
      else if (m === 'demo') { const keep = this.S; this.S = S.inner; try { this.drawFlight(ctx, true); } finally { this.S = keep; } this.drawDemoBadge && this.drawDemoBadge(); }
      else if (m === 'cast') this.drawCast();
      else if (m === 'scores') this.drawScores();
      else if (m === 'select') this.drawSelect();
      else if (m === 'story') this.drawStory();
      else if (m === 'entry') this.drawEntry();
      else if (m === 'continue') this.drawContinue();
      else if (m === 'gameover') this.drawOver();
      else if (m === 'ending') this.drawEnding();
      else {
        this.drawFlight(ctx, false);
        if (m === 'intro') this.drawIntro();
        if (m === 'clear') this.drawClear();
        if (m === 'timeup') this.drawTimeUp();
        if (S.tut && this.drawTut) this.drawTut();
      }
    } finally { D.use(prev); }
  },
  // the flight: the town in 3D, the witch, the effects, the HUD
  drawFlight(ctx, demo) {
    const S = this.S, P = S.P, lv = this.level(), tk = lv.tk, C = S.cam, PR = lv.props, t = S.t;
    const air = [];
    // parcels in the air
    for (const p of S.pcl) air.push({ z: p.z, x: p.x, y: p.y, sp: PR.parcel, glow: 0.8, gc: BP.win3, ga: 0.4 });
    // the moving hazards
    for (let idx = 0; idx < tk.haz.length; idx++) {
      const h = tk.haz[idx]; const dz = h.i - C.z; if (dz < 0 || dz > 300) continue;
      if (h.k === 'crows') for (const c of this.crows(h, idx, t)) air.push({ z: c.z, x: c.x, y: this.gy(h.i) + c.y, sp: PR.crow[c.f], flip: c.fl });
      else if (h.k === 'bell') { const b = this.hazPos(h, idx, t); air.push({ z: h.i + 0.01, x: b.x, y: this.gy(h.i) + b.y, sp: PR.bell, glow: 1.1, gc: BP.gd2, ga: 0.2 }); }
      else if (h.k === 'balloon') { if (S.pop[idx]) continue; const b = this.hazPos(h, idx, t); air.push({ z: h.i, x: b.x, y: this.gy(h.i) + b.y, sp: PR.balloon[h.v] }); }
      else if (h.k === 'firework') {
        const st = S.fw[idx]; if (st == null) { air.push({ z: h.i, x: h.x, y: this.gy(h.i) + 0.6, sp: PR.firework }); continue; }
        const age = t - st;
        if (age < 40) air.push({ z: h.i, x: h.x, y: this.gy(h.i) + 0.6 + age / 40 * 5.4, sp: PR.firework, glow: 0.9, gc: BP.lamp2, ga: 0.8 });
        else if (age < 100) air.push({ z: h.i, x: h.x, y: this.gy(h.i) + 6, fw: 1, age: age - 40, col: [BP.pk2, BP.gd3, BP.mg2, BP.red2][idx & 3], glow: Math.min(3, (age - 40) * 0.12) * 1.6, gc: [BP.pk1, BP.gd2, BP.mg1, BP.red][idx & 3], ga: Math.max(0, 1 - (age - 40) / 60) });
      }
    }
    const fws = air.filter(o => o.fw);
    R.draw(ctx, { tk, cam: C, props: PR, tex: lv.tex, t, S, air, shadow: P ? { z: P.z, x: P.x, gy: this.gy(P.z) } : null,
      overlay: (g, o) => { this._proj = o.proj; for (const f of fws) this.drawBurst(g, o.proj(f.z, f.x, f.y), f); } });
    // the witch, onto the screen
    const p = this._proj ? this._proj(P.z, P.x, this.gy(P.z) + P.alt) : null;
    let wx = 320, wy = 330, sc = 1;
    if (p) { const q = this.toScreen(p.x, p.y); wx = q[0]; wy = q[1]; sc = clamp(p.s / (T.F / T.CAM_BACK), 0.8, 1.25); }
    this.wpos = [wx, wy, sc];
    if (P.boost > 0.05) this.speedLines(ctx, P.boost, t);
    this.drawWitch(ctx, wx, wy, sc);
    this.drawFx(ctx, wx, wy);
    if (!demo || true) this.drawHud(ctx, demo);
  },
  // the dash: streaks of light rushing out from the middle of the way to the screen's edges
  speedLines(ctx, k, t) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const cx = 320, cy = 196;
    // the edges glow with the magic
    const vg = this.vgCv || (this.vgCv = (() => { const c = document.createElement('canvas'); c.width = 640; c.height = 480; const g = c.getContext('2d'), gr = g.createRadialGradient(320, 220, 150, 320, 220, 420); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, BP.pk1); g.fillStyle = gr; g.fillRect(0, 0, 640, 480); return c; })());
    ctx.globalAlpha = k * 0.32; ctx.drawImage(vg, 0, 0);
    for (let n = 0; n < 60; n++) {
      let h = Math.imul(n + 1, 2654435761) >>> 0; const rr = () => (h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0) / 4294967296;
      const a = rr() * Math.PI * 2, sp = 0.7 + rr() * 0.9, u = ((t * 0.06 * sp + rr()) % 1);
      const r0 = 70 + u * u * 420, r1 = r0 + 24 + u * 170 * k;
      ctx.globalAlpha = k * Math.min(1, u * 3) * 0.8;
      ctx.strokeStyle = n % 4 === 0 ? BP.pk2 : n % 4 === 1 ? BP.white : BP.mg3; ctx.lineWidth = u > 0.7 ? 3 : u > 0.35 ? 2 : 1;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.8); ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 0.8); ctx.stroke();
    }
    ctx.restore();
  },
  // a point in the 704×560 buffer → the screen (the bank turns the buffer about the screen's middle)
  toScreen(bx, by) {
    const C = this.S.cam, r = -(C.roll || 0), c = Math.cos(r), s = Math.sin(r), dx = bx - R.CX, dy = by - R.BH / 2;
    return [R.SW / 2 + dx * c - dy * s + (C.shx || 0), R.SH / 2 + dx * s + dy * c + (C.shy || 0)];
  },
  drawBurst(g, p, f) {
    if (!p) return;
    const r = Math.min(3, f.age * 0.12) * p.s, a = Math.max(0, 1 - f.age / 60);
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.fillStyle = f.col;
    for (let k = 0; k < 28; k++) { const an = k / 28 * Math.PI * 2, rr = r * (0.85 + (k % 3) * 0.08); const x = p.x + Math.cos(an) * rr, y = p.y + Math.sin(an) * rr + f.age * 0.02 * p.s; g.fillRect(x - 1.5, y - 1.5, 3, 3); g.fillRect(x - Math.cos(an) * 6 - 1, y - Math.sin(an) * 6 - 1, 2, 2); }
    g.restore();
  },
  drawWitch(ctx, x, y, sc) {
    const S = this.S, P = S.P, C = S.cam;
    const blink = P.inv > 0 && P.hitT <= 0 && (S.t >> 2) & 1;
    if (blink) return;
    const tilt = P.bank - (C.roll || 0) + (P.spin ? Math.sin(P.spin) * 0.6 : 0);
    let pose = '', arm = 0;
    if (P.throwT > 0) { pose = 'throw'; arm = 1 - P.throwT / 22; }
    else if (P.look > 0) { pose = 'look'; P.look--; }
    if (S.mode === 'clear' && S.t > 40) pose = 'cheer';
    const ph = (S.t * (0.025 + P.v * 0.12)) % 1;
    const c = A.witch(tilt, -P.pv, ph, pose, arm);
    const bob = Math.sin(S.t * 0.07) * 2;
    ctx.imageSmoothingEnabled = false;
    if (Math.abs(sc - 1) < 0.04) ctx.drawImage(c, Math.round(x - A.WX), Math.round(y - A.WY + bob));
    else ctx.drawImage(c, Math.round(x - A.WX * sc), Math.round(y - A.WY * sc + bob), Math.round(c.width * sc), Math.round(c.height * sc));
    // the lantern's warm light and the boost's glow
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const lx = x + (-19 * Math.cos(tilt) - 18 * Math.sin(-tilt)) * sc, ly = y + bob + (18 * Math.cos(tilt) + -19 * Math.sin(tilt)) * sc;
    ctx.globalAlpha = 0.55 + 0.1 * Math.sin(S.t * 0.3); ctx.drawImage(R.glowCv(BP.lamp, 64), lx - 26, ly - 26, 52, 52);
    if (P.boost > 0.05) { ctx.globalAlpha = P.boost * 0.7; ctx.drawImage(R.glowCv(BP.mg1, 64), x - 60, y + 20, 120, 80); }
    ctx.restore();
  },
  drawFx(ctx, wx, wy) {
    const S = this.S;
    for (const f of S.fx) {
      const a = 1 - f.t / f.life, x = f.rel ? wx + f.x : f.x, y = f.rel ? wy + f.y : f.y;
      if (f.k === 'trail') { const s = 3 * a + 1; ctx.fillStyle = f.c; ctx.globalAlpha = Math.min(1, a * 1.4); ctx.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), Math.round(s), Math.round(s)); if (a > 0.6) { ctx.fillRect(Math.round(x - s * 1.5), Math.round(y), Math.round(s * 3), 1); } }
      else if (f.k === 'star') { ctx.globalAlpha = a; ctx.fillStyle = f.c; const s = 2 + a * 3; ctx.fillRect(Math.round(x - s / 2), Math.round(y - 0.5), Math.round(s), 1); ctx.fillRect(Math.round(x - 0.5), Math.round(y - s / 2), 1, Math.round(s)); ctx.fillRect(Math.round(x - 1), Math.round(y - 1), 2, 2); }
      else if (f.k === 'spray') { ctx.globalAlpha = a * 0.8; ctx.fillStyle = BP.st6; ctx.fillRect(Math.round(x), Math.round(y + 46), 2, 2); }
      else if (f.k === 'wind') { ctx.globalAlpha = a * 0.6; ctx.fillStyle = BP.sn3; ctx.fillRect(Math.round(x), Math.round(y), 26, 1); ctx.fillRect(Math.round(x + 8), Math.round(y + 3), 14, 1); }
      else if (f.k === 'lost') { ctx.globalAlpha = 1; const sp = this.lv && this.lv.props.parcel; if (sp) { const c = this.pcCanvas || (this.pcCanvas = A.toCanvas(sp.d, sp.w, sp.h)); ctx.save(); ctx.translate(x, y); ctx.rotate(f.t * 0.2); ctx.drawImage(c, -c.width / 2, -c.height / 2); ctx.restore(); } }
      else if (f.k === 'boom') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.fillStyle = f.c; const r = (1 - a) * 60 + 6; for (let k = 0; k < 24; k++) { const an = k / 24 * Math.PI * 2; ctx.fillRect(Math.round(f.x + Math.cos(an) * r) - 1, Math.round(f.y + Math.sin(an) * r + (1 - a) * 18) - 1, 3, 3); } ctx.restore(); }
    }
    ctx.globalAlpha = 1;
    // snow over the snowy district
    if (this.lv && this.lv.tk.st.snow) {
      ctx.fillStyle = BP.sn3;
      for (let k = 0; k < 90; k++) { const sx = ((k * 97 + S.t * (1 + (k % 3)) * 0.7 + Math.sin(S.t * 0.02 + k) * 20) % 660 + 660) % 660 - 10, sy = ((k * 53 + S.t * (1.5 + (k % 4) * 0.6)) % 500) - 10; const s = k % 5 === 0 ? 3 : 2; ctx.fillRect(Math.round(sx), Math.round(sy), s, s); }
    }
  },

  /* ---------------- HUD ---------------- */
  drawHud(ctx, demo) {
    const S = this.S, P = S.P, tk = this.lv.tk, t = S.t;
    if (!P) return;
    // score and hi-score
    D.text('SCORE', 16, 12, BP.gd2, { sh: BP.ink });
    D.text(String(S.score).padStart(8, '0'), 16, 24, BP.white, { s: 2, sh: BP.ink });
    D.text('HI', 520, 12, BP.pk2, { sh: BP.ink }); D.text(String(this.hiScore()).padStart(8, '0'), 536, 12, BP.st6, { sh: BP.ink });
    // the clock: a pocket watch and the seconds, big
    if (!S.tut) {
      const sec = Math.max(0, Math.ceil(S.time / 60)), low = sec <= 10;
      const cx = 320, wob = low ? Math.sin(t * 0.5) * (sec <= 5 ? 2 : 1) : 0;
      this.watch(ctx, cx - 62, 30, t, low);
      D.text('TIME', cx + 14, 8, low ? BP.red2 : BP.gd2, { a: 'c', sh: BP.ink });
      K().big(String(sec).padStart(2, '0'), cx + 14 + wob, 20, { s: 4, fill: low ? ['p', 'q'] : ['l', 'm', 'n'], ol: '0', ow: 2, sh: '1', sd: 2, a: 'c' });
    }
    // the route: how far, the houses on it
    {
      const x0 = 210, x1 = 430, y = 66, tot = tk.loop ? tk.N : tk.goal;
      D.rect(x0, y, x1 - x0, 3, BP.ink); D.rect(x0, y + 1, x1 - x0, 1, BP.st2);
      for (let id = 0; id < tk.tgts.length; id++) { const T0 = tk.tgts[id], x = x0 + (x1 - x0) * T0.i / tot, d = S.tdone[id]; D.rect(x - 2, y - 2, 5, 7, BP.ink); D.rect(x - 1, y - 1, 3, 5, !d ? BP.mg2 : d.g === 'M' ? BP.st1 : d.g === 'P' ? BP.gd3 : BP.mg1); }
      // the checkpoints: a little gate, gold once passed
      tk.cps.forEach((c, k) => { if (k === tk.cps.length - 1) return; const x = Math.round(x0 + (x1 - x0) * c / tot), on = k < (S.cpi || 0); D.rect(x - 4, y - 7, 9, 11, BP.ink); D.rect(x - 3, y - 6, 2, 9, on ? BP.gd2 : BP.st4); D.rect(x + 2, y - 6, 2, 9, on ? BP.gd2 : BP.st4); D.rect(x - 3, y - 6, 7, 2, on ? BP.gd3 : BP.st5); });
      const px = x0 + (x1 - x0) * clamp(P.z / tot, 0, 1);
      D.rect(px - 3, y - 4, 7, 3, BP.hat2); D.rect(px - 1, y - 7, 3, 3, BP.hat3); D.rect(x1 + 2, y - 6, 2, 10, BP.st5); D.rect(x1 + 4, y - 6, 6, 4, BP.red2);
    }
    // parcels in the bag
    {
      const n = S.parcels, sp = this.lv.props.parcel, c = this.pcCanvas || (this.pcCanvas = A.toCanvas(sp.d, sp.w, sp.h));
      D.text('PARCELS', 16, 446, BP.cream, { sh: BP.ink });
      for (let k = 0; k < Math.min(n, 12); k++) ctx.drawImage(c, 16 + k * 22, 418, 20, 18);
      if (n === 0) D.text('EMPTY!', 16, 426, (t >> 4) & 1 ? BP.red2 : BP.red, { s: 2, sh: BP.ink });
      // the deliveries: one envelope a house
      D.text('DELIVERED', 16, 458, BP.st5, { sh: BP.ink });
      let dn = 0; tk.tgts.forEach((_, id) => { const d = S.tdone[id]; if (d && d.g !== 'M') dn++; });
      D.text(dn + '/' + tk.tgts.length, 96, 458, BP.white, { sh: BP.ink });
    }
    // magic and altitude, bottom right
    {
      const x = 470, y = 446, w = 150;
      D.text('MAGIC', x, y - 12, P.mp > 99 ? BP.mg3 : BP.mg2, { sh: BP.ink });
      D.rect(x - 2, y - 2, w + 4, 12, BP.ink); D.rect(x, y, w, 8, BP.mg0);
      const f = Math.round(w * P.mp / 100), fl = (P.mpFx || 0) > 0 && (t >> 1) & 1;
      D.rect(x, y, f, 8, fl ? BP.mg3 : P.boost > 0.1 ? BP.pk1 : BP.mg1); D.rect(x, y, f, 2, fl ? BP.white : BP.mg3);
      if ((P.mpFx || 0) > 0) D.text('+MAGIC', Math.min(x + f, x + w - 26), y - 22 - (24 - Math.min(24, P.mpFx)) * 0.4, BP.mg3, { a: 'c', sh: BP.ink });
      // quarter marks; the end of the bar sparkles while it burns
      for (let k = 1; k < 4; k++) D.rect(x + Math.round(k * w / 4) - 1, y + 4, 1, 4, BP.mg0);
      if (P.dashT && f > 1) { D.rect(x + f - 2, y - 2, 3, 12, (t >> 1) & 1 ? BP.white : BP.pk2); }
      else if (P.mp >= T.MP_START && (t >> 5) % 3 === 0 && !demo) D.text('HOLD TO DASH', x + w, y - 12, BP.gd2, { a: 'r', sh: BP.ink });
      // altitude, a little column with the hat
      const ax = 626, ay0 = 300, ay1 = 412;
      D.rect(ax - 1, ay0 - 1, 6, ay1 - ay0 + 2, BP.ink); D.rect(ax, ay0, 4, ay1 - ay0, BP.st1);
      const lowY = ay1 - (T.LOW - T.ALT0) / (T.ALT1 - T.ALT0) * (ay1 - ay0); D.rect(ax, lowY, 4, ay1 - lowY, P.lowT > 0 ? BP.gd2 : BP.gd1);
      const hy = ay1 - (P.alt - T.ALT0) / (T.ALT1 - T.ALT0) * (ay1 - ay0);
      D.rect(ax - 5, hy - 2, 14, 4, BP.ink); D.rect(ax - 4, hy - 1, 12, 2, BP.hat3);
      D.text('ALT', ax + 4, ay0 - 12, BP.st5, { a: 'r', sh: BP.ink });
    }
    // the lock-on over the house
    if (S.lock && this._proj && !demo) this.drawLock(ctx);
    else if (!demo) this.drawPointer(ctx);
    // low flight
    if (P.lowT > 20) D.text('LOW FLIGHT BONUS', 320, 410, (t >> 3) & 1 ? BP.gd3 : BP.gd2, { a: 'c', sh: BP.ink });
    // words
    for (const m of S.msg) {
      const k = m.t / m.life, a = m.t < 6 ? m.t / 6 : k > 0.8 ? (1 - k) / 0.2 : 1, rise = m.size ? 0 : k * 24;
      ctx.globalAlpha = Math.max(0, a);
      if (m.size === 2) { const sc = m.t < 8 ? 3 + (8 - m.t) * 0.4 : 3; K().big(m.txt, 320, m.y - 10, { s: Math.round(sc), fill: ['l', 'm', 'n'], ol: '0', ow: 2, sh: '1', sd: 2, a: 'c' }); }
      else D.text(m.txt, 320, m.y - rise, m.col, { a: 'c', s: m.size === 1 ? 2 : 1, sh: BP.ink });
      ctx.globalAlpha = 1;
    }
    // the chain
    if (P.chain >= 2) { D.text('RING CHAIN', 16, 56, BP.mg2, { sh: BP.ink }); D.text('X' + Math.min(10, P.chain), 16, 68, BP.white, { s: 2, sh: BP.ink }); }
  },
  watch(ctx, x, y, t, low) {
    // a brass pocket watch, its hand sweeping
    const c = this.watchCv || (this.watchCv = (() => { const cv = A.cv(40, 40), g = cv.getContext('2d'); A.H.ell(g, 20, 22, 17, 17, 'ink'); A.H.ell(g, 20, 22, 15, 15, 'gd1'); A.H.ell(g, 20, 22, 12.5, 12.5, 'cream'); A.H.rect(g, 17, 1, 6, 5, 'gd1'); A.H.ell(g, 20, 2, 4, 3, 'gd2'); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; A.H.rect(g, 20 + Math.cos(a) * 10 - 0.6, 22 + Math.sin(a) * 10 - 0.6, 1.5, 1.5, 'ink'); } return A.toCanvas(A.finish(cv, null, BP.ink, 1), 40, 40); })());
    ctx.drawImage(c, x, y - 14);
    const a = (t / 60) * Math.PI * 2 / 60 * 60 - Math.PI / 2;
    ctx.strokeStyle = low ? BP.red : BP.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 20, y + 8); ctx.lineTo(x + 20 + Math.cos(a) * 9, y + 8 + Math.sin(a) * 9); ctx.stroke();
  },
  drawLock(ctx) {
    const S = this.S, L = S.lock, tk = this.lv.tk, T0 = tk.tgts[L.id], t = S.t;
    const p = this._proj(T0.i, T0.x, this.gy(T0.i) + T0.y - 0.5); if (!p) return;
    const [x, y] = this.toScreen(p.x, p.y);
    const col = L.g === 'P' ? BP.gd3 : L.g === 'G' ? BP.mg2 : L.g === 'O' ? BP.st5 : BP.red2;
    const r = 14 + clamp(L.dz, 0, 40) * 1.6;
    ctx.save(); ctx.strokeStyle = BP.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    // four ticks turning
    for (let k = 0; k < 4; k++) { const a = t * 0.08 + k * Math.PI / 2; ctx.fillStyle = col; ctx.fillRect(Math.round(x + Math.cos(a) * (r + 6)) - 2, Math.round(y + Math.sin(a) * (r + 6)) - 2, 5, 5); }
    if (L.g === 'P') { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 0.6); ctx.strokeStyle = BP.white; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, r + 10, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
    D.text(L.g === 'P' ? 'NOW!' : L.g === 'L' ? 'TOO CLOSE' : 'LOCK', x, y + r + 8, col, { a: 'c', s: L.g === 'P' ? 2 : 1, sh: BP.ink });
  },
  // the next house waiting, when it is not locked yet: an arrow at the edge
  drawPointer(ctx) {
    const S = this.S, P = S.P, tk = this.lv.tk;
    let best = null; for (let id = 0; id < tk.tgts.length; id++) { if (S.tdone[id]) continue; const dz = tk.tgts[id].i - P.z; if (dz > 0 && dz < 90 && (!best || dz < best.dz)) best = { dz, T0: tk.tgts[id] }; }
    if (!best || !this._proj) return;
    const p = this._proj(best.T0.i, best.T0.x, this.gy(best.T0.i) + best.T0.y);
    if (!p) return;
    const [x, y] = this.toScreen(p.x, p.y);
    const bob = Math.sin(S.t * 0.15) * 3, side = best.T0.x > P.x ? 1 : -1;
    const dy = best.T0.y - P.alt;
    if (x > 40 && x < 600 && y > 40 && y < 440) {
      D.text(dy > 1.6 ? '↑ UP' : dy < -1.6 ? '↓ DOWN' : 'DELIVER', x, y - 34 + bob, BP.mg2, { a: 'c', sh: BP.ink });
    } else {
      const ex = side > 0 ? 600 : 40; D.text(side > 0 ? 'DELIVER →' : '← DELIVER', ex, 230 + bob, BP.mg2, { a: side > 0 ? 'r' : 'l', sh: BP.ink });
    }
  },
};
window.BroomGame = G;
BB.add(G);
})();
