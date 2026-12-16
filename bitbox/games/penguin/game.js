/* PENGUIN SLIDER (ペンギン・スライダー) — BITBOX, a 640×480 pseudo-3D downhill game. claude/bitbox-penguin-spec.md is the spec.
   Pino, a little penguin of the summit colony, slides on his belly down the ice canyon to the sea with the avalanche at his
   tail: five courses (the summit, the crystal cavern, the aurora gorge, the blizzard pass, the glacier falls). ← → steer,
   A jumps (the crevasses; in the air, A again is a flip), B is a dash (it spends the fish meter). Fish feed the meter and the
   score; seals are springboards; rocks, spikes, walruses, snowballs and falling ice knock him rolling. The avalanche is the
   clock: the gap to it shows at the top and its white wall climbs into the picture when it is close. A checkpoint's gate
   holds it back for a moment. Caught: a life. Everything the game plays is in this.S (saves, run-ahead); the course (run,
   textures, pictures) is made from S.si when it is needed (this.lv).
   Files: art.js (palette, the penguin) · world.js (courses) · props.js (sprites) · sky.js · render.js (the 3D picture) ·
   game.js (this: sliding, rules, HUD) · screens.js (title, cards, scenes) · tut.js · select.js · music.js · i18n.js. */
(function () {
'use strict';
const { D, IN } = BB;
const A = window.PenguinArt, W = window.PenguinWorld, PRP = window.PenguinProps, R = window.PenguinRender, { BP } = A;
const SW = 640, SH = 480, RECKEY = 'penguin';
const K = () => window.BBCard;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ---------------- tuning (claude/bitbox-penguin-spec.md §2) ---------------- */
const T = {
  V0: 0.335, VSLOPE: 0.55, VTUCK: 0.045, VBRAKE: 0.13, VICE: 0.05, VPOW: 0.12,   // cruise; extra per unit of fall over 0.12; ↑ / ↓; ice / powder
  ACC: 0.0055, DEC: 0.012,
  STEER: 0.17, SACC: 0.019, SICE: 0.006, AIRC: 0.55,   // sideways: top speed, how fast; on ice; in the air (share)
  PULL: 5.5, PULLICE: 1.7,                             // the turn's pull outward (on ice it carries him wider)
  GRAV: 0.0165, JUMP: 0.235, LIP: 0.30, LAUNCH: 0.035, RAMPX: 1.7,   // gravity; a jump; extra jump off a kicker's lip; leave the ground when it falls away by this; a kicker throws this much harder
  COYOTE: 7, FLIP: 26,                                 // frames after the lip a jump is still taken; frames of a flip
  DASH: 64, DCOST: 34, VDASH: 0.20, FISHM: 7, GOLDM: 30,  // the dash (B): frames, meter cost, extra speed; the meter per fish
  HIT: 54, INV: 100, FALL: 74,                         // knocked rolling; blinking after; down a crevasse
  CAM_BACK: 4.4, CAM_UP: 1.9, F: 380, VANISH: 186,
  CHAIN: 100,                                          // frames a fish chain lasts
};
const MODES = {
  easy: { av: 0.92, gap: 1.25, cont: 3, help: 1 },
  normal: { av: 1.0, gap: 1.0, cont: 3, help: 0 },
  hard: { av: 1.06, gap: 0.85, cont: 1, help: 0 },
};

const G = {
  id: 'penguin', name: 'PENGUIN SLIDER', screen: 'yoko', w: SW, h: SH, color: '#2f6dc8',
  T, MODES,
  i18n: window.PenguinI18n || {},
  music: window.PenguinMusic,
  padLabels: { a: 'pgJump', b: 'pgDash' },
  get cab() { return window.PENGUIN_CAB || null; },
  logoAt: [320, 110],
  S: null, lv: null,
  resumeSong(S) { return S && S.tut ? 'train' : 'st' + ((S && S.si) || 0); },
  saveLabel(S) { return 'COURSE ' + ((S.si || 0) + 1); },
  howKeys(touch) {
    return touch ? [['✚', 'pgSteer'], ['A', 'pgJump'], ['B', 'pgDash']]
      : [['← → / A D', 'pgSteer'], ['↑ ↓', 'pgTuck'], ['Z / Space', 'pgJump'], ['X / Shift', 'pgDash']];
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
    return (r.scores && r.scores[this.boardKey(gm)]) || [['PNO', 400000], ['KAI', 320000], ['NOR', 260000], ['ICE', 200000], ['FSH', 150000], ['SNO', 110000], ['AUR', 80000], ['BIT', 50000], ['BOX', 30000], ['POP', 10000]].map(([n, s]) => ({ n, s }));
  },
  hiScore() { const S = this.S; return Math.max((this.scores(S && S.gm || 'normal')[0] || { s: 0 }).s, (S && S.score) || 0); },

  /* ---------------- a new run ---------------- */
  selectMode() { const r = BB.load(), g = r.gm && r.gm[RECKEY]; const k = ['easy', 'normal', 'hard'].indexOf(g); this.S = { mode: 'select', t: 0, sel: k < 0 ? 1 : k }; },
  // the DEBUG MENU (js/debug.js, F3 in a build still being made): any slope; the ending
  dbg: {
    stages() { return W.STAGES.map(s => s.name); },
    jump(i) { const S = this.S; S.tut = null; S.si = i; this.startStage(true); },
    extra: [{ l: 'ENDING', run(o) { this.newGame(o.mode); const S = this.S; S.si = W.STAGES.length - 1; this.startStage(true); S.mode = 'ending'; S.t = 0; Chip.stop(); Chip.play('ending'); } }],
  },
  newGame(gm) {
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    const M = MODES[gm];
    this.S = { mode: 'story', t: 0, gm, si: 0, score: 0, lives: 3, cont: M.cont, conts: 0, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), nextLife: 1 };
    BB.dipRun(this.S, this.id);
    if (this.S.cont > 0 && !this.S.contAll && BB.dip(this.id).cont === 0) this.S.cont = M.cont;
    Chip.play('story');
  },
  // a course starts (or starts again after a continue)
  startStage(again) {
    const S = this.S, lv = this.level(true), tk = lv.tk, st = tk.st, M = MODES[S.gm] || MODES.normal;
    S.mode = 'intro'; S.t = 0;
    S.P = { z: 3, x: 0, alt: 0, va: 0, vx: 0, v: 0.04, lean: 0, air: 0, gvel: 0, coyote: 0, flip: 0, flipN: 0, flipQ: 0, dashT: 0, meter: 40, hitT: 0, inv: 0, fall: 0, wall: 0, chain: 0, chainT: 0, squash: 0, roll: 0, tuck: 0 };
    S.got = []; S.fx = []; S.msg = []; S.hz = {}; S.cpDone = []; S.fishN = 0; S.fishMax = tk.fish.length; S.flips = 0; S.misses = 0; S.hits = 0; S.tick = -1;
    const av = st.av || { gap0: 999, v: 0, band: 999 };
    S.av = { z: S.P.z - av.gap0 * M.gap, v: 0 };
    S.cam = { z: 0, x: 0, y: tk.Y[0] + 3, hd: tk.HD[0], f: T.F, hor: 150, shor: T.VANISH, roll: 0, shx: 0, shy: 0 };
    S.shake = 0; S.danger = 0;
    if (this.rivalsStart) this.rivalsStart();
    if (!S.tut) { Chip.stop(); Chip.play('intro'); }
    this.camera(true);
  },
  level(force) {
    const S = this.S, key = (S.tut ? 'T' : '') + (S.si || 0);
    if (this.lv && this.lv.key === key) return this.lv;
    const tk = W.build(S.si || 0, !!S.tut), tex = W.textures(tk), props = PRP.forStage(tk.st, tk.si);
    W.dropTextures(tk.si);
    this.lv = { key, tk, tex, props, wall: W.wallTex(tk.wallKind, tk.si), roof: W.roofTex(tk.si) };
    // the bunting across the canyon: its pictures made now (one per width), not in the middle of the run
    for (let i = 0; i <= tk.N; i++) if (tk.OBJ[i]) for (const o of tk.OBJ[i]) if (o.k === 'bunting') props.buntingOf(Math.round(tk.BW[i] * 2) / 2, Math.round(Math.min(7, Math.max(3, tk.HW[i] - 0.6))));
    return this.lv;
  },
  wz(z) { const tk = this.lv.tk, N = tk.N; return tk.loop ? ((z % N) + N) % N : clamp(z, 0, N - 0.001); },
  // the ground's height. On the practice loop the run keeps falling lap after lap: a z past the seam (or before 0) is
  // on the next (previous) lap, a whole lap's fall D lower (higher), so the slope runs on smoothly across the seam
  gy(z) {
    const tk = this.lv.tk; let lap = 0;
    if (tk.loop) { lap = Math.floor(z / tk.N); z -= lap * tk.N; } else z = this.wz(z);
    const i = Math.floor(z), f = z - i; return tk.Y[i] + (tk.Y[i + 1] - tk.Y[i]) * f + (lap ? lap * (tk.Y[tk.N] - tk.Y[0]) : 0);
  },
  seg(z) { return Math.floor(this.wz(z)); },
  headAt(z) { const tk = this.lv.tk; z = this.wz(z); const i = Math.floor(z); return tk.HD[i] + tk.C[i] * (z - i); },
  // the zone under a place (the abyss of a crevasse, blue ice, powder), or null
  zoneAt(z, x) { const Z = this.lv.tk.ZONE[this.seg(z)]; if (!Z) return null; for (const q of Z) if (x >= q.a && x <= q.b) return q.t; return null; },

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
      case 'caught': return this.stepCaught();
      case 'continue': return this.stepContinue();
      case 'gameover': if (S.t > 660 || (S.t > 70 && (IN.p('a') || IN.p('st') || IN.p('b')))) this.afterGame(); return;
      case 'ending': return this.stepEnding();
      case 'entry': return this.stepEntry();
    }
  },
  stepStory() {
    const S = this.S;
    if ((S.t > 30 && (IN.p('st') || IN.p('a'))) || S.t > (this.storyLen ? this.storyLen() : 1500)) { this.startStage(false); if (this.onStart) this.onStart(); }
  },
  stepIntro() {
    const S = this.S;
    this.camera(); this.stepFx();
    if (this.introSfx) this.introSfx(S.t);
    const len = S.tut ? 40 : 210;
    if (S.t >= len || (S.t > 70 && !S.tut && (IN.p('a') || IN.p('st')))) this.go();
  },
  go() {
    const S = this.S; S.mode = 'play'; S.t = 0; S.P.v = 0.16; S.P.dashT = 24;
    if (!S.tut) { Chip.play(this.resumeSong(S)); Chip.sfx('go'); this.say('GO!', BP.ye2, 2); }
  },
  stepPlay() {
    const S = this.S, P = S.P, lv = this.level();
    this.slide(false);
    if (S.mode !== 'play') return;
    if (!S.tut) {
      this.rivalsStep();
      this.avalanche();
      if (S.mode !== 'play') return;
      if (!lv.tk.loop && P.z >= lv.tk.goal && !P.fall) { this.toClear(); return; }
    }
    if (S.tut && this.stepTut) this.stepTut();
  },

  /* ---------------- sliding ---------------- */
  input() {
    const S = this.S, ai = S.demo || S.auto ? this.autopilot() : null;
    const hold = k => ai ? !!ai[k] : IN.h(k), press = k => ai ? !!ai['p' + k] : IN.p(k);
    let sx = (hold('r') ? 1 : 0) - (hold('l') ? 1 : 0);
    if (!ai && IN.ax != null && IN.ax !== 0 && Math.abs(IN.ax) > Math.abs(sx) * 0.99) sx = IN.ax;
    return { sx, up: hold('u'), dn: hold('d'), ja: press('a'), jb: press('b') };
  },
  slide(hover) {
    const S = this.S, P = S.P, lv = this.level(), tk = lv.tk, M = MODES[S.gm] || MODES.normal;
    const I = this.input();
    if (P.hitT > 0) P.hitT--;
    if (P.inv > 0) P.inv--;
    if (P.chainT > 0 && --P.chainT === 0) P.chain = 0;
    if (P.squash > 0) P.squash = Math.max(0, P.squash - 0.08);
    // ---- down a crevasse: he drops, then is set back on the far side ----
    if (P.fall) {
      P.fall++; P.va -= T.GRAV * 1.2; P.alt += P.va; P.z += P.v * 0.4; P.v *= 0.97;
      if (P.fall === 2) { Chip.sfx('fall'); this.say(['WAAAH!', 'WHOOPS!', 'EEK!'][S.misses % 3], BP.ic6, 1, 150); S.misses++; }
      if (P.fall > T.FALL) this.respawnFall();
      this.camera(); this.stepFx(); return;
    }
    const stun = P.hitT > 0, z0 = P.z, i = this.seg(P.z), zone = this.zoneAt(P.z, P.x);
    const ground = this.gy(P.z), slopeF = (this.gy(P.z) - this.gy(P.z + 1));   // fall a segment here (positive downhill)
    // ---- speed ----
    if (I.jb && !stun && !hover) {
      if (P.meter >= T.DCOST && !P.dashT) {
        P.meter -= T.DCOST; P.dashT = T.DASH; P.dashN = (P.dashN || 0) + 1; Chip.sfx('dash');
        for (let k = 0; k < 12; k++) this.fx({ k: 'star', rel: 1, x: (Math.random() - 0.5) * 50, y: 10, vx: (Math.random() - 0.5) * 5, vy: 2 + Math.random() * 3, life: 20, c: k & 1 ? BP.ic6 : BP.ye3 });
      } else if (!P.dashT) { Chip.sfx('empty'); this.say('NEED FISH!', BP.fs3, 0, 330); }
    }
    if (P.dashT > 0) P.dashT--;
    const onIce = !P.air && zone === 'ice', inPow = !P.air && zone === 'powder';
    let vt = T.V0 + (slopeF - 0.12) * T.VSLOPE;
    if (I.up) vt += T.VTUCK; if (I.dn) vt -= T.VBRAKE;
    if (onIce) vt += T.VICE; if (inPow) vt -= T.VPOW;
    if (P.dashT > 0) vt += T.VDASH;
    if (stun) vt = 0.1; if (hover) vt = 0.04;
    vt *= BB.rk(S, 0.03);
    P.v += clamp(vt - P.v, -T.DEC, P.air ? T.ACC * 0.3 : T.ACC * (P.dashT ? 2.5 : 1));
    P.tuck = I.up ? Math.min(1, P.tuck + 0.15) : Math.max(0, P.tuck - 0.15);
    // ---- steering ----
    let sx = I.sx; if (stun || hover) sx *= 0.25;
    const acc = (P.air ? T.SACC * T.AIRC : onIce ? T.SICE : T.SACC) * (I.dn ? 1.3 : 1);
    P.vx += clamp(sx * T.STEER - P.vx, -acc, acc);
    P.x -= tk.C[i] * P.v * T.PULL * (P.air ? 0.5 : onIce ? T.PULLICE : 1);
    for (const gu of tk.gusts) if (P.z >= gu.i && P.z < gu.i1) { P.x += gu.dir * 0.045 * BB.rk(S, 0.08); if (S.t % 4 === 0) this.fx({ k: 'wind', x: gu.dir < 0 ? SW + 10 : -10, y: 60 + Math.random() * 320, vx: gu.dir * (16 + Math.random() * 6), life: 44 }); }
    P.x += P.vx;
    // the walls
    const bw = tk.BW[i] - 0.55;
    if (Math.abs(P.x) > bw) {
      const sd = Math.sign(P.x); P.x = sd * bw;
      if (Math.abs(P.vx) > 0.05 && !hover && P.wall <= 0) { P.vx = -sd * 0.07; P.v *= 0.88; P.wall = 18; Chip.sfx('bonk'); this.burst(sd > 0 ? 470 : 170, 330, BP.ic6, 10); S.shake = 6; }
      else P.vx *= 0.4;
    }
    if (P.wall > 0) P.wall--;
    // ---- up and down: the ground, the kickers, jumps, flips ----
    P.z += P.v;
    const g1 = this.gy(P.z), gvel = (g1 - ground);   // the ground's rise this frame (measured before the loop's seam wraps z)
    // round the practice loop: back to its start, the camera lifted by the lap's fall so nothing jumps
    if (tk.loop && P.z >= tk.N) { P.z -= tk.N; S.cam.y -= tk.Y[tk.N] - tk.Y[0]; }
    if (!P.air) {
      P.alt = 0;
      // the ground falls away faster than he can follow: off the lip (a kicker's lip throws him up)
      if (gvel < P.gvel - T.LAUNCH && P.gvel > -0.2) {
        P.air = 1; P.va = Math.max(0, P.gvel) * T.RAMPX; P.alt = 0.001; P.coyote = T.COYOTE; P.lip = P.gvel > 0.03;
        if (P.lip) Chip.sfx('whoosh');
      }
      P.gvel = gvel;
    }
    if (P.coyote > 0) P.coyote--;
    // A: a jump on the ground (or just off a lip); in the air, a flip
    if (I.ja && !stun && !hover) {
      if (!P.air || (P.coyote > 0 && P.va <= 0.02 + (P.lip ? 0.4 : 0) && P.alt < 0.6)) {
        if (!P.air) { P.air = 1; P.alt = 0.001; P.va = 0; }
        P.va = Math.max(P.va, 0) + T.JUMP + (P.lip ? T.LIP : 0); P.coyote = 0; P.squash = 0.6; P.jumps = (P.jumps || 0) + 1;
        Chip.sfx(P.lip ? 'bigjump' : 'jump');
        if (P.lip) this.say('BIG AIR!', BP.ye2, 1, 150);
      } else if (P.air && P.alt > 0.5 && P.flip === 0) { P.flip = 1; Chip.sfx('flip'); }
      else if (P.air && P.flip > 0) P.flipQ = 1;
    }
    if (P.air) {
      P.va -= T.GRAV; P.alt += P.va - gvel;   // the height over the ground: the ground moves under him
      if (P.flip > 0) {
        P.flip++;
        if (P.flip > T.FLIP) { P.flipN++; P.flip = P.flipQ ? 1 : 0; P.flipQ = 0; if (P.flip) Chip.sfx('flip'); }
      }
      if (P.alt <= 0) this.land(gvel);
    }
    P.lean += (clamp(P.vx / T.STEER, -1, 1) - P.lean) * 0.2;
    if (!hover) {
      // the crevasse under him (on the ground)
      if (!P.air && this.zoneAt(P.z, P.x) === 'gap' && !P.fall) { if (P.coyoteG == null) P.coyoteG = 5; if (--P.coyoteG <= 0) { P.fall = 1; P.va = -0.02; P.coyoteG = null; P.chain = 0; } }
      else P.coyoteG = null;
      this.fishes(z0, P.z);
      this.hazards(z0, P.z);
      this.checkpoints(z0, P.z);
      this.extend();
      // the spray off his belly
      if (!P.air && P.v > 0.12 && S.t % 2 === 0) for (let k = 0; k < (P.dashT ? 3 : 1); k++) this.fx({ k: 'spray', rel: 1, x: (Math.random() - 0.5) * 30 + P.lean * -12, y: 18, vx: (Math.random() - 0.5) * 4 - P.lean * 2, vy: -1.5 - Math.random() * 2.5, life: 18 + (Math.random() * 10 | 0), c: onIce ? BP.ic6 : BP.white });
      if (I.dn && !P.air && P.v > 0.15 && S.t % 2 === 0) for (const sd of [-1, 1]) this.fx({ k: 'spray', rel: 1, x: sd * 34, y: -6, vx: sd * (2 + Math.random() * 2), vy: -2 - Math.random() * 2, life: 16, c: BP.sn5 });
    }
    this.camera(); this.stepFx();
  },
  land(gvel) {
    const S = this.S, P = S.P, hard = P.va < -0.3;
    P.air = 0; P.alt = 0; P.gvel = gvel;
    if (P.flip > 0) {   // came down mid-flip: a tumble
      P.flip = 0; P.flipN = 0; this.hit('flip'); return;
    }
    if (P.flipN > 0) {
      const n = P.flipN, pts = [0, 1000, 3000, 6000, 10000][Math.min(4, n)];
      S.score += pts; S.flips += n; P.meter = Math.min(100, P.meter + 12 * n);
      this.say(n === 1 ? 'FLIP!' : n === 2 ? 'DOUBLE FLIP!' : n === 3 ? 'TRIPLE FLIP!' : 'MEGA FLIP!', BP.ye2, 2, 130); this.say(String(pts), BP.ye3, 0, 330);
      Chip.sfx('trick'); P.flipN = 0;
      for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; this.fx({ k: 'star', rel: 1, x: 0, y: -10, vx: Math.cos(a) * 5, vy: Math.sin(a) * 4, life: 24, c: k & 1 ? BP.ye3 : BP.white }); }
    }
    P.squash = hard ? 1 : 0.5; P.va = 0; P.lip = false;
    if (hard) { Chip.sfx('land'); S.shake = Math.max(S.shake, 4); for (let k = 0; k < 14; k++) this.fx({ k: 'spray', rel: 1, x: (Math.random() - 0.5) * 60, y: 16, vx: (Math.random() - 0.5) * 7, vy: -2 - Math.random() * 3, life: 22, c: BP.white }); }
  },
  respawnFall() {
    const S = this.S, P = S.P, tk = this.lv.tk;
    // on past the crevasse he fell into, in the middle (on a bridge, on the bridge)
    let to = P.z + 4, x = 0;
    for (const c of tk.cre) if (P.z >= c.i - 2 && P.z <= c.i1 + 2) { to = Math.max(to, c.bridge ? P.z + 3 : c.i1 + 3); if (c.bridge) x = 0; }
    if (this.zoneAt(to, x) === 'gap') { to += 4; }
    P.z = to; P.x = x; P.alt = 0; P.va = 0; P.air = 0; P.vx = 0; P.v = 0.14; P.fall = 0; P.inv = T.INV; P.flip = 0; P.flipN = 0; P.gvel = this.gy(to + 0.3) - this.gy(to);
    this.camera(true); Chip.sfx('pop');
    this.say('UP YOU GET!', BP.ic6, 1, 150);
  },

  /* ---------------- the avalanche ---------------- */
  avalanche() {
    const S = this.S, P = S.P, av = S.av, tk = this.lv.tk, st = tk.st.av, M = MODES[S.gm] || MODES.normal;
    let v = st.v * M.av * BB.rk(S, 0.04);
    const gap = P.z - av.z;
    const band = st.band * M.gap;
    if (gap > band) v += (gap - band) * 0.01;               // it never falls far behind
    if (gap < 12) v *= 0.9 + gap / 120;                      // and it never jumps on a slider who is trying
    av.v = v; av.z += v;
    S.gap = P.z - av.z;
    S.danger += (clamp((24 - S.gap) / 24, 0, 1) - S.danger) * 0.1;
    if (S.gap < 24 && S.t % Math.max(8, Math.round(S.gap * 1.6)) === 0) Chip.sfx('rumble');
    if (S.gap < 10 && S.t % 30 === 0) this.say('HURRY!', BP.rd3, 1, 400);
    if (S.gap <= 0 && !P.fall) this.caught();
  },
  caught() {
    const S = this.S; S.mode = 'caught'; S.t = 0; S.P.hitT = 0; Chip.stop(); Chip.play('caught'); Chip.sfx('crash');
  },
  stepCaught() {
    const S = this.S, P = S.P;
    P.v *= 0.95; P.z += P.v; this.camera(); this.stepFx();
    if (S.t === 160) {
      if (S.tut) return;
      S.lives--;
      if (S.lives > 0) {
        // he tumbles out of the snow's front, on the run ahead of it: set the gap back
        const tk = this.lv.tk; let z = P.z + 2; while (this.zoneAt(z, 0) === 'gap') z += 2;
        P.z = z; P.x = 0; P.alt = 0; P.air = 0; P.va = 0; P.v = 0.1; P.inv = T.INV; P.fall = 0; P.flip = 0; P.dashT = 30; P.gvel = this.gy(z + 0.3) - this.gy(z);
        S.av.z = P.z - 34 * ((MODES[S.gm] || MODES.normal).gap);
        S.mode = 'play'; S.t = 0; Chip.play(this.resumeSong(S)); this.say('KEEP GOING!', BP.ye2, 2); this.camera(true);
      } else if (BB.contN(S) > 0 || (window.BBSvc && !BBSvc.free())) { S.mode = 'continue'; S.t = 0; S.cs = 0; Chip.play('cont'); }
      else { S.mode = 'gameover'; S.t = 0; Chip.play('over'); }
    }
  },

  /* ---------------- fish ---------------- */
  fishes(z0, z1) {
    const S = this.S, P = S.P, tk = this.lv.tk;
    const lo = Math.floor(Math.min(z0, z1)) - 1, hi = Math.floor(Math.max(z0, z1)) + 1;
    for (let ii = lo; ii <= hi; ii++) {
      const objs = tk.OBJ[tk.loop ? ((ii % tk.N) + tk.N) % tk.N : ii]; if (!objs) continue;
      for (const o of objs) {
        if (o.k !== 'fish') continue; const F = o.f; if (S.got[F.id]) continue;
        const fz = F.i + 0.5, cross = tk.loop ? this.crossLoop(z0, z1, fz) : (fz > z0 - 0.4 && fz <= z1 + 0.4);
        if (!cross) continue;
        if (Math.abs(P.x - F.x) < 1.05 && Math.abs(P.alt - (F.y - 0.45)) < 1.15) {
          S.got[F.id] = 1; S.fishN++;
          P.chain = Math.min(P.chain + 1, 99); P.chainT = T.CHAIN;
          const mul = Math.min(10, P.chain), pts = (F.gold ? 1000 : 100) * mul;
          S.score += pts; P.meter = Math.min(100, P.meter + (F.gold ? T.GOLDM : T.FISHM));
          Chip.sfx(F.gold ? 'gold' : 'fish');
          for (let k = 0; k < (F.gold ? 16 : 8); k++) { const a = k / (F.gold ? 16 : 8) * Math.PI * 2; this.fx({ k: 'star', rel: 1, x: (F.x - P.x) * 40, y: -30 - (F.y - P.alt) * 30, vx: Math.cos(a) * 3.5, vy: Math.sin(a) * 3.5, life: 20, c: F.gold ? BP.gd3 : BP.fs3 }); }
          if (P.chain >= 3) this.say('FISH X' + P.chain, F.gold ? BP.gd3 : BP.fs3, 0, 360);
          if (F.gold) this.say('GOLDEN FISH! ' + pts, BP.gd3, 1, 170);
        }
      }
    }
  },
  crossLoop(z0, z1, fz) { const N = this.lv.tk.N; if (z1 < z0) z1 += N; let f = fz; if (f < z0 - 1) f += N; return f > z0 - 0.4 && f <= z1 + 0.4; },

  /* ---------------- hazards ---------------- */
  hzs(h) { const S = this.S, k = h.i + ':' + h.x.toFixed(1); return S.hz[k] || (S.hz[k] = {}); },
  // where a moving hazard is now: { z, x, y (over the ground), live } (the state lives in S.hz)
  hazNow(h) {
    const S = this.S, P = S.P, s = this.hzs(h), sp = BB.rk(S, 0.06);
    if (h.k === 'snowball') {
      if (s.t0 == null) { if (P.z > h.i - 46) s.t0 = S.t; else return null; }
      const a = (S.t - s.t0) * sp, x = h.x - h.sd * 7 + a * 0.085 * h.sd, z = h.i - a * 0.05;   // rolls across and a little toward him
      if (Math.abs(x) > this.lv.tk.BW[h.i] + 3) return null;
      return { z, x, y: 0, f: (a >> 2) & 3 };
    }
    if (h.k === 'icicle') {
      const roof = this.lv.tk.ROOF[h.i] || 9;
      if (s.t0 == null) { if (P.z > h.i - 24) { s.t0 = S.t; Chip.sfx('crack'); } else return { z: h.i, x: h.x, y: roof - 2.4, hang: 1 }; }
      const a = S.t - s.t0, y = Math.max(0, roof - 2.4 - 0.5 * 0.02 * a * a * sp);
      if (y <= 0 && !s.land) { s.land = 1; Chip.sfx('shatter'); for (let k = 0; k < 6; k++) this.fx({ k: 'shard', z: h.i, x: h.x, vx: (Math.random() - 0.5) * 0.2, vy: 0.15 + Math.random() * 0.1, y: 0.3, life: 30 }); }
      return { z: h.i, x: h.x, y, landed: y <= 0 };
    }
    if (h.k === 'serac') {
      if (s.t0 == null) { if (P.z > h.i - 40) { s.t0 = S.t; Chip.sfx('crack'); } else return null; }
      const a = S.t - s.t0, y = Math.max(0, 15 - 0.5 * 0.018 * a * a * sp);
      if (y <= 0 && !s.land) { s.land = 1; Chip.sfx('crash'); this.S.shake = 10; }
      return { z: h.i, x: h.x - h.sd * h.span / 2, y, landed: y <= 0, warn: a };
    }
    return { z: h.i, x: h.x, y: 0 };
  },
  hazards(z0, z1) {
    const S = this.S, P = S.P, tk = this.lv.tk;
    for (const h of tk.haz) {
      const dz = h.i - P.z; if (dz < -4 || dz > 60) continue;
      const n = this.hazNow(h); if (!n) continue;
      const near = Math.abs(n.z - P.z) < 0.55 + P.v * 0.5;
      if (!near) continue;
      const dx = Math.abs(P.x - n.x), s = this.hzs(h);
      switch (h.k) {
        case 'seal':
          if (dx < h.r + 0.4 && P.alt < 0.9 && !s.used) { s.used = 1; h.bounceT = 1; P.air = 1; P.alt = 0.3; P.va = 0.34; P.coyote = 0; S.score += 300; Chip.sfx('boing'); this.say('BOING! 300', BP.ic6, 0, 330); P.squash = 0.8; }
          break;
        case 'rock': case 'spike': case 'walrus':
          if (dx < h.r + 0.35 && P.alt < h.h) this.hit(h.k);
          break;
        case 'snowball': if (dx < h.r + 0.4 && P.alt < h.h) this.hit('snowball'); break;
        case 'icicle': if (dx < 0.9 && (n.landed ? P.alt < 0.9 : P.alt + 1.2 > n.y && n.y < 2.4)) this.hit('icicle'); break;
        case 'serac': { const half = h.span / 2; if (Math.abs(P.x - n.x) < half + 0.3 && (n.landed ? P.alt < 1.4 : n.y < 2.6)) this.hit('serac'); break; }
      }
    }
  },
  hit(why) {
    const S = this.S, P = S.P;
    if (P.inv > 0 || P.hitT > 0 || S.tut && S.tut.noHit) return;
    P.hitT = T.HIT; P.inv = T.HIT + T.INV; P.chain = 0; P.roll = 0; S.hits++; P.dashT = 0; P.flip = 0; P.flipN = 0;
    P.v *= 0.35; S.shake = 14; P.vx *= 0.3;
    Chip.sfx('hit');
    this.say(['OUCH!', 'BONK!', 'OOF!'][S.hits % 3], BP.rd3, 1, 150);
    for (let k = 0; k < 16; k++) this.fx({ k: 'spray', rel: 1, x: 0, y: 0, vx: (Math.random() - 0.5) * 9, vy: -1 - Math.random() * 5, life: 26, c: k & 1 ? BP.white : BP.ic5 });
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; this.fx({ k: 'birdie', rel: 1, a, life: T.HIT }); }
  },
  checkpoints(z0, z1) {
    const S = this.S, tk = this.lv.tk, M = MODES[S.gm] || MODES.normal;
    tk.cps.forEach((c, n) => {
      if (S.cpDone[n] || !(c + 0.5 > z0 && c + 0.5 <= z1)) return;
      S.cpDone[n] = 1; S.score += 1000;
      const add = Math.round(16 * M.gap); S.av.z -= add;
      Chip.sfx('checkpoint'); this.say('CHECKPOINT!', BP.ye2, 2, 140); this.say('GATE SHUT  +' + add * 2 + 'M', BP.ic6, 0, 320);
      S.cpFlash = 50;
    });
  },
  extend() {
    const S = this.S, step = 100000 * BB.ext(S);
    if (!isFinite(step) || S.tut) return;
    if (S.score >= S.nextLife * step) { S.nextLife++; S.lives++; Chip.sfx('extend'); this.say('EXTRA PENGUIN!', BP.ye3, 2, 200); }
  },

  /* ---------------- after the course ---------------- */
  toClear() {
    const S = this.S, P = S.P;
    const gapM = Math.max(0, Math.round(S.gap * 2));
    const all = S.fishN >= S.fishMax, clean = S.hits === 0 && S.misses === 0;
    const place = this.rivalsPlace(), placeB = this.RT.PLACE[place - 1] || 0;
    S.tally = { fish: S.fishN, fishMax: S.fishMax, flips: S.flips, gapM, gapB: gapM * 100, all, clean, place, placeB, bonus: gapM * 100 + placeB + (all ? 10000 : 0) + (clean ? 5000 : 0) };
    S.score += S.tally.bonus;
    S.mode = 'clear'; S.t = 0; P.hitT = 0; P.dashT = 0;
    Chip.stop(); Chip.play(S.si === 4 ? 'splash' : 'clear');
  },
  stepClear() {
    const S = this.S, P = S.P, tk = this.lv.tk;
    if (S.si === 4) {
      // the jump into the sea: on through the air, then the splash
      if (!P.sea) { P.z += P.v; P.v = Math.max(P.v, 0.34); P.air = 1; P.va -= T.GRAV * 0.6; P.alt += P.va - (this.gy(P.z) - this.gy(P.z - P.v)); if (P.alt <= 0) { P.sea = S.t; P.alt = 0; Chip.sfx('splash'); for (let k = 0; k < 40; k++) this.fx({ k: 'drop', x: 320 + (Math.random() - 0.5) * 120, y: 330, vx: (Math.random() - 0.5) * 10, vy: -4 - Math.random() * 9, life: 50 }); } }
      else { P.v *= 0.95; P.z += P.v; }
    } else { P.v += (0.05 - P.v) * 0.03; P.z += P.v; P.x *= 0.96; P.vx = 0; P.lean *= 0.9; }
    this.rivalsStep();
    // the avalanche stops at the finish (it piles up behind the gate: the camera shakes once)
    if (S.t === 40) { S.shake = 12; Chip.sfx('crash'); }
    this.camera(); this.stepFx(); if (this.clearSfx) this.clearSfx(S.t);
    if (S.t > 60 && S.t % 26 === 0 && S.t < 300) this.fx({ k: 'boom', x: 100 + Math.random() * 440, y: 60 + Math.random() * 120, life: 50, c: [BP.ye3, BP.pk2, BP.ic6, BP.gn2][(S.t / 26) & 3] });
    if ((S.t > 170 && (IN.p('a') || IN.p('st'))) || S.t > 600) {
      if (S.si >= W.STAGES.length - 1) { S.mode = 'ending'; S.t = 0; Chip.stop(); Chip.play('ending'); return; }
      S.si++; this.startStage(false);
    }
  },
  stepContinue() {
    const S = this.S, n = 9 - Math.floor(S.t / 60);
    if (S.t > 20 && (IN.p('l') || IN.p('r') || IN.p('u') || IN.p('d'))) { S.cs ^= 1; Chip.sfx('move'); }
    if (S.t > 30 && (IN.p('a') || IN.p('st'))) {
      if (S.cs === 0) {
        if (window.BBSvc && !BBSvc.free()) { if (!BBSvc.take()) { Chip.sfx('empty'); return; } } else S.cont--;
        S.conts++; if (S.contAll) S.cont = 9; Chip.sfx('coin'); S.score = 0; S.nextLife = 1; S.lives = S.lv0 || 3;
        // the course again from its last checkpoint
        const tk = this.lv.tk, cp = S.cpDone.length ? tk.cps[S.cpDone.length - 1] : 0, keep = S.cpDone.slice();
        this.startStage(true); S.cpDone = keep;
        if (cp) { S.P.z = cp + 2; S.av.z = S.P.z - tk.st.av.gap0 * (MODES[S.gm] || MODES.normal).gap; S.got = []; this.camera(true); }
        return;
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

  /* ---------------- the camera ---------------- */
  camera(snap) {
    const S = this.S, P = S.P, C = S.cam, tk = this.lv.tk;
    const k = snap ? 1 : 0.15;
    C.z = P.z - T.CAM_BACK;
    C.x += (P.x * 0.78 - C.x) * (snap ? 1 : 0.16);
    const ty = this.gy(P.z) + T.CAM_UP + Math.max(0, P.alt) * 0.55 + (P.fall ? -0.3 : 0);
    C.y += (ty - C.y) * (snap ? 1 : 0.2);
    let dh = this.headAt(C.z + 3) - C.hd; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); C.hd += dh * (snap ? 1 : 0.2);
    C.roll += (P.lean * 0.11 + (P.hitT ? Math.sin(S.t * 0.4) * 0.05 : 0) - C.roll) * 0.12;
    // pitch: the slope ahead goes to the vanishing line (a steep drop tilts the view down the fall line)
    const sl = (this.gy(C.z + 34) - this.gy(C.z + 4)) / 30;
    const hor = T.VANISH + sl * C.f * 0.9 + (P.alt > 0 ? Math.min(30, P.alt * 6) : 0);
    C.hor = snap ? hor : C.hor + (hor - C.hor) * 0.08;
    C.shor = C.hor - sl * C.f * 0.9;
    C.f += (T.F * (1 - (P.dashT > 0 ? 0.14 : 0) - Math.min(0.08, Math.max(0, P.v - 0.34) * 0.5)) - C.f) * 0.1;
    if (S.shake > 0) { S.shake--; C.shx = (Math.random() - 0.5) * S.shake; C.shy = (Math.random() - 0.5) * S.shake; } else { C.shx = C.shy = 0; }
    if (S.danger > 0.2 && S.mode === 'play') { C.shx += (Math.random() - 0.5) * S.danger * 4; C.shy += (Math.random() - 0.5) * S.danger * 3; }
  },

  /* ---------------- attract: title → demo run → the cast → the board ---------------- */
  stepAttract() {
    const S = this.S, len = { title: 640, demo: 1320, cast: 760, scores: 560 }[S.mode];
    if (S.mode === 'demo' && S.inner) {
      const keep = this.S, mute = { play: Chip.play, sfx: Chip.sfx, stop: Chip.stop }, sv = BB.save;
      Chip.play = Chip.sfx = Chip.stop = () => {}; BB.save = () => {};
      try { this.S = S.inner; this.S.t++; if (this.S.mode === 'intro') this.go(); if (this.S.mode === 'play') { this.slide(false); this.rivalsStep(); this.S.gap = 40; } else if (this.S.mode !== 'play') { this.S.mode = 'play'; } }
      finally { S.inner = this.S; this.S = keep; Object.assign(Chip, mute); BB.save = sv; }
    }
    if (S.t > len) {
      const nx = { title: 'demo', demo: 'cast', cast: 'scores', scores: 'title' }[S.mode];
      S.mode = nx; S.t = 0; S.inner = null;
      if (nx === 'demo') S.inner = this.demoState((S.dn = ((S.dn || 0) + 1)) % 3);
      if (nx === 'scores') S.board = ['normal', 'easy', 'hard'][(S.bt = (S.bt || 0) + 1) % 3];
    }
  },
  demoState(n) {
    const keep = this.S, mute = { play: Chip.play, sfx: Chip.sfx, stop: Chip.stop }; Chip.play = Chip.sfx = Chip.stop = () => {};
    const sv = BB.save; BB.save = () => {};
    try {
      this.S = { mode: 'intro', t: 0, gm: 'normal', si: [0, 2, 4][n] || 0, score: 0, lives: 3, cont: 0, conts: 0, seed: 7, demo: 1, nextLife: 1 };
      this.lv = null; this.startStage(false); this.go();
      const P = this.S.P; P.z = 60; P.v = 0.33; this.camera(true);
      for (const r of this.S.rv || []) { r.z += 59; r.v = r.base; }
      return this.S;
    } finally { this.S = keep; Object.assign(Chip, mute); BB.save = sv; }
  },
  // the machine sliding itself (the demo, and the checks): a lane clear of what is ahead, the fish when it can, a jump
  // before a crevasse, a flip off a kicker, a dash on a clear straight
  autopilot() {
    const S = this.S, P = S.P, tk = this.lv.tk, o = {};
    const bw = tk.BW[this.seg(P.z)] - 1.0;
    // score the lanes across: -bw … bw
    let best = 0, bestV = -1e9;
    for (let lx = -bw; lx <= bw + 0.01; lx += 0.5) {
      let v = -Math.abs(lx - P.x) * 0.6 - Math.abs(lx) * 0.15;
      for (let dz = 2; dz < 36; dz += 1) {
        const z = P.z + dz, zn = this.zoneAt(z, lx);
        if (zn === 'gap') { const full = this.zoneAt(z, 0) === 'gap' && this.zoneAt(z, -bw) === 'gap' && this.zoneAt(z, bw) === 'gap'; if (!full) v -= 60 / dz * 10; }
        if (zn === 'powder') v -= 1;
        if (zn === 'ice') v += 0.2;
      }
      for (const h of tk.haz) {
        const dz = h.i - P.z; if (dz < -1 || dz > 40) continue;
        const n = this.hazNow(h); if (!n) continue;
        if (h.k === 'seal') { if (Math.abs(n.x - lx) < 1.6) v += 4; continue; }
        const r = (h.k === 'serac' ? h.span / 2 : h.r) + 1.1;
        if (Math.abs(n.x - lx) < r) v -= 400 / Math.max(2, n.z - P.z);
        if (h.k === 'snowball') { const fut = n.x + h.sd * 0.085 * Math.max(0, (n.z - P.z) / Math.max(0.2, P.v)); if (Math.abs(fut - lx) < 2.2) v -= 300 / Math.max(2, n.z - P.z); }
      }
      if (S.rv) for (const r of S.rv) { if (r.out || r.fall) continue; const dz = r.z - P.z; if (dz < 0.5 || dz > 24) continue; const fut = r.x + r.vx * Math.min(30, dz / Math.max(0.05, P.v - r.v)); if (Math.abs(fut - lx) < 1.4) v -= 160 / Math.max(2, dz); }
      for (let ii = Math.floor(P.z) + 2; ii < P.z + 30; ii++) { const objs = tk.OBJ[tk.loop ? ii % tk.N : ii]; if (!objs) continue; for (const ob of objs) if (ob.k === 'fish' && !S.got[ob.f.id] && ob.f.y < 1 && Math.abs(ob.f.x - lx) < 1) v += (ob.f.gold ? 8 : 2) * (1 - (ii - P.z) / 30); }
      if (v > bestV) { bestV = v; best = lx; }
    }
    const tx = best;
    o.r = tx > P.x + 0.25; o.l = tx < P.x - 0.25;
    // a full-width crevasse close ahead: jump
    if (!P.air) for (let dz = 0.6; dz < 3.2; dz += 0.2) { if (this.zoneAt(P.z + dz, P.x) === 'gap') { o.pa = 1; break; } }
    // off a kicker's lip with height to spare: flip (only if the flight is long enough)
    if (P.air && P.alt > 1.2 && P.va > 0.05 && P.flip === 0 && !S.demoNoFlip) o.pa = 1;
    // the fish meter full and the way clear: dash
    o.pb = P.meter >= 99 && !P.dashT && !P.air && bestV > -5;
    return o;
  },

  /* ---------------- effects and words ---------------- */
  fx(o) { const S = this.S; if (BB.ahead) return; if (S.fx.length > 220) S.fx.shift(); o.t = 0; S.fx.push(o); },
  burst(x, y, c, n) { for (let k = 0; k < n; k++) this.fx({ k: 'star', x, y, vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6, life: 20, c }); },
  stepFx() {
    const S = this.S;
    for (let q = S.fx.length - 1; q >= 0; q--) { const f = S.fx[q]; f.t++; if (f.k !== 'shard') { f.x += f.vx || 0; f.y += f.vy || 0; } if (f.k === 'spray' || f.k === 'drop') f.vy += 0.3; if (f.t >= f.life) S.fx.splice(q, 1); }
    for (let q = S.msg.length - 1; q >= 0; q--) { const m = S.msg[q]; m.t++; if (m.t > m.life) S.msg.splice(q, 1); }
    if (S.cpFlash > 0) S.cpFlash--;
    for (const k in S.hz) { const h = S.hz[k]; if (h.bt) h.bt++; }
  },
  say(txt, col, size, y) { const S = this.S; if (BB.ahead || !S.msg) return; S.msg = S.msg.filter(m => !(m.size === size && size > 0)); S.msg.push({ txt, col, size, y: y || (size === 2 ? 150 : 190), t: 0, life: size === 2 ? 90 : 70 }); },

  /* ================= draw ================= */
  draw(ctx) {
    const prev = D.use(ctx), S = this.S, m = S.mode;
    try {
      if (m === 'title') this.drawTitle();
      else if (m === 'demo') { const keep = this.S; this.S = S.inner; try { this.drawRun(ctx, true); } finally { this.S = keep; } this.drawDemoBadge && this.drawDemoBadge(); }
      else if (m === 'cast') this.drawCast();
      else if (m === 'scores') this.drawScores();
      else if (m === 'select') this.drawSelect();
      else if (m === 'story') this.drawStory();
      else if (m === 'entry') this.drawEntry();
      else if (m === 'continue') this.drawContinue();
      else if (m === 'gameover') this.drawOver();
      else if (m === 'ending') this.drawEnding();
      else {
        this.drawRun(ctx, false);
        if (m === 'intro') this.drawIntro();
        if (m === 'clear') this.drawClear();
        if (m === 'caught') this.drawCaught();
        if (S.tut && this.drawTut) this.drawTut();
      }
    } finally { D.use(prev); }
  },
  // the run: the canyon in 3D, the slider, the effects, the avalanche's wall, the HUD
  drawRun(ctx, demo) {
    const S = this.S, P = S.P, lv = this.level(), tk = lv.tk, C = S.cam, PR = lv.props, t = S.t;
    const air = [], shadows = [];
    // the moving hazards
    for (const h of tk.haz) {
      const dz = h.i - C.z; if (dz < -2 || dz > 200) continue;
      if (h.k === 'snowball') { const n = this.hazNow(h); if (n) { air.push({ z: n.z, x: n.x, y: this.gy(n.z), sp: PR.snowball[n.f] }); shadows.push({ z: n.z + 0.1, x: n.x, rx: 1.2, gy: this.gy(n.z) }); } }
      else if (h.k === 'icicle') { const n = this.hazNow(h); if (!n) continue; if (n.hang) continue; if (!n.landed) { air.push({ z: n.z, x: n.x, y: this.gy(n.z) + n.y, sp: PR.icicle }); shadows.push({ z: n.z, x: n.x, rx: 0.5 + (1 - n.y / 9) * 0.5, gy: this.gy(n.z) }); } else air.push({ z: n.z, x: n.x, y: this.gy(n.z), sp: PR.spike[1], sc: 0.6 }); }
      else if (h.k === 'serac') {
        const n = this.hazNow(h); if (!n) continue;
        if (!n.landed) { air.push({ z: n.z, x: n.x, y: this.gy(n.z) + n.y, sp: PR.block }); shadows.push({ z: n.z, x: n.x, rx: h.span / 2 * (0.4 + 0.6 * (1 - n.y / 15)), gy: this.gy(n.z) }); }
        else air.push({ z: n.z, x: n.x, y: this.gy(n.z), sp: PR.rubble });
      }
    }
    this.rivalsDraw(air, shadows);
    // his shadow on the snow (a soft contact shadow sliding, a smaller one under him in the air)
    if (P && !P.fall) shadows.push({ z: P.z, x: P.x, rx: P.air ? 0.7 - Math.min(0.35, P.alt * 0.07) : 0.46, gy: this.gy(P.z) });
    R.draw(ctx, { tk, cam: C, props: PR, tex: lv.tex, wall: lv.wall, roof: lv.roof, t, S, air, shadows,
      overlay: (g, o) => { this._proj = o.proj; } });
    // the slider, onto the screen
    const p = this._proj && P ? this._proj(P.z, P.x, this.gy(P.z) + Math.max(0, P.alt)) : null;
    let px = 320, py = 380, sc = 1;
    if (p) { const q = this.toScreen(p.x, p.y); px = q[0]; py = q[1]; sc = clamp(p.s / (T.F / T.CAM_BACK), 0.6, 1.3); }
    this.ppos = [px, py, sc];
    if (P) this.drawPino(ctx, px, py, sc);
    this.drawFx(ctx, px, py);
    this.drawWeather(ctx);
    if (P && S.mode === 'play') this.drawSpeed(ctx, P);
    this.drawVignette(ctx);
    if (S.danger > 0.01 && (S.mode === 'play' || S.mode === 'caught')) this.drawAvalanche(ctx, S.mode === 'caught' ? 1 : S.danger);
    if (S.mode === 'caught') this.drawWhiteout(ctx);
    this.drawHud(ctx, demo);
  },
  toScreen(bx, by) {
    const C = this.S.cam, r = -(C.roll || 0), c = Math.cos(r), s = Math.sin(r), dx = bx - R.CX, dy = by - R.BH / 2;
    return [R.SW / 2 + dx * c - dy * s + (C.shx || 0), R.SH / 2 + dx * s + dy * c + (C.shy || 0)];
  },
  drawPino(ctx, x, y, sc) {
    const S = this.S, P = S.P, C = S.cam, si = this.lv.tk.si;
    if (P.inv > 0 && P.hitT <= 0 && (S.t >> 2) & 1) return;
    let pose = 'slide';
    if (P.dashT > 0) pose = 'tuck'; else if (P.tuck > 0.5) pose = 'tuck';
    if (this.input && S.mode === 'play' && !S.demo && IN.h('d') && !P.air) pose = 'brake';
    if (P.air) pose = 'air';
    if (P.fall) pose = 'fall';
    if (S.mode === 'clear' && S.t > 70 && S.si !== 4) pose = 'cheer';
    const lean = clamp(P.lean - (C.roll || 0) * 2, -1, 1);
    const ph = (S.t * (0.04 + P.v * 0.15)) % 1;
    let c = A.pino(lean, ph, pose, P.squash, si);
    ctx.imageSmoothingEnabled = false;
    let rot = 0, s2 = sc;
    if (P.flip > 0) rot = (P.flip / T.FLIP) * Math.PI * 2;
    if (P.hitT > 0) rot = (T.HIT - P.hitT) * 0.45;
    if (P.fall) { s2 = sc * Math.max(0.15, 1 - P.fall / 50); y += P.fall * 1.5; }
    if (S.mode === 'clear' && S.si === 4 && P.sea) return;
    const w = c.width * s2, h = c.height * s2;
    if (rot) {
      // a flip turns him end over end: drawn squashed in height as he rolls away from us
      ctx.save(); ctx.translate(Math.round(x), Math.round(y - 20 * s2)); if (P.flip > 0) ctx.scale(1, Math.cos(rot) * 0.9 + (Math.cos(rot) >= 0 ? 0.1 : -0.1)); else ctx.rotate(rot);
      ctx.drawImage(c, -A.PX * s2, -(A.PY - 20) * s2, w, h); ctx.restore();
    } else ctx.drawImage(c, Math.round(x - A.PX * s2), Math.round(y - A.PY * s2), Math.round(w), Math.round(h));
    // the dash: a streak of light behind him
    if (P.dashT > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, P.dashT / 20) * 0.6; ctx.drawImage(R.glowCv('#80d8ff', 64), x - 70 * sc, y - 30 * sc, 140 * sc, 90 * sc); ctx.restore(); }
  },
  drawFx(ctx, wx, wy) {
    const S = this.S, P = S.P;
    for (const f of S.fx) {
      const a = 1 - f.t / f.life, x = f.rel ? wx + f.x : f.x, y = f.rel ? wy + f.y : f.y;
      if (f.k === 'spray') { const s = 2 + Math.round(a * 3); ctx.globalAlpha = Math.min(1, a * 1.6); ctx.fillStyle = f.c; ctx.fillRect(Math.round(x), Math.round(y), s, s); }
      else if (f.k === 'star') { ctx.globalAlpha = a; ctx.fillStyle = f.c; const s = 2 + a * 4; ctx.fillRect(Math.round(x - s / 2), Math.round(y - 0.5), Math.round(s), 2); ctx.fillRect(Math.round(x - 0.5), Math.round(y - s / 2), 2, Math.round(s)); }
      else if (f.k === 'wind') { ctx.globalAlpha = a * 0.7; ctx.fillStyle = BP.sn5; ctx.fillRect(Math.round(x), Math.round(y), 34, 2); ctx.fillRect(Math.round(x + 10), Math.round(y + 5), 18, 1); }
      else if (f.k === 'drop') { ctx.globalAlpha = a; ctx.fillStyle = f.t & 2 ? BP.sea3 : BP.white; ctx.fillRect(Math.round(x), Math.round(y), 4, 4); }
      else if (f.k === 'birdie') { if (!P || P.hitT <= 0) continue; const an = f.a + S.t * 0.15; ctx.globalAlpha = 1; ctx.fillStyle = BP.ye2; const bx = wx + Math.cos(an) * 34, by = wy - 70 + Math.sin(an) * 9; ctx.fillRect(Math.round(bx) - 3, Math.round(by) - 1, 7, 3); ctx.fillRect(Math.round(bx) - 1, Math.round(by) - 3, 3, 7); }
      else if (f.k === 'boom') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.fillStyle = f.c; const r = (1 - a) * 60 + 6; for (let k = 0; k < 24; k++) { const an = k / 24 * Math.PI * 2; ctx.fillRect(Math.round(f.x + Math.cos(an) * r) - 1, Math.round(f.y + Math.sin(an) * r + (1 - a) * 18) - 1, 3, 3); } ctx.restore(); }
      else if (f.k === 'shard' && this._proj) { const p = this._proj(f.z, f.x + f.vx * f.t, this.gy(f.z) + f.y + f.vy * f.t - 0.01 * f.t * f.t); if (p) { const q = this.toScreen(p.x, p.y); ctx.globalAlpha = a; ctx.fillStyle = BP.ic6; ctx.fillRect(Math.round(q[0]), Math.round(q[1]), 3, 3); } }
    }
    ctx.globalAlpha = 1;
  },
  // speed: streaks of snow rushing out from the vanishing point when he is flying along (always in a dash)
  drawSpeed(ctx, P) {
    const S = this.S, C = S.cam, k = Math.max(P.dashT > 0 ? 1 : 0, (P.v - 0.40) / 0.12); if (k <= 0) return;
    const a = Math.min(1, k), cx = 320, cy = C.hor - 40, t = S.t;
    ctx.save(); ctx.globalAlpha = 0.5 * a; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let n = 0; n < 26; n++) {
      const h = Math.imul(n * 7 + 3, 2654435761) >>> 0, an = (h & 1023) / 1023 * Math.PI * 2, ph = ((t * 0.09 + (h >>> 10 & 255) / 255) % 1);
      const r0 = 120 + ph * 360, r1 = r0 + 30 + ph * 90;
      if (Math.sin(an) < -0.55) continue;   // not across the sky
      ctx.moveTo(cx + Math.cos(an) * r0, cy + Math.sin(an) * r0 * 0.7); ctx.lineTo(cx + Math.cos(an) * r1, cy + Math.sin(an) * r1 * 0.7);
    }
    ctx.stroke(); ctx.restore();
  },
  // a soft darkening at the corners (the picture's frame), made once
  drawVignette(ctx) {
    const v = this.vigCv || (this.vigCv = (() => { const c = BB.cv(SW, SH), g = c.getContext('2d'), rg = g.createRadialGradient(SW / 2, SH * 0.55, SH * 0.42, SW / 2, SH * 0.55, SH * 0.95); rg.addColorStop(0, 'rgba(8,14,40,0)'); rg.addColorStop(1, 'rgba(8,14,40,0.38)'); g.fillStyle = rg; g.fillRect(0, 0, SW, SH); return c; })());
    ctx.drawImage(v, 0, 0);
  },
  // the air of each course: diamond dust on the summit, ice dust in the cavern, the blizzard's snow, the sunset's motes
  drawWeather(ctx) {
    const S = this.S, tk = this.lv.tk, t = S.t, key = tk.st.key, sp = (S.P && S.P.v) || 0.2;
    if (key === 'pass') {
      ctx.fillStyle = 'rgba(220,228,240,0.16)'; ctx.fillRect(0, 0, SW, SH);
      ctx.fillStyle = BP.white;
      for (let k = 0; k < 170; k++) { const z = (k % 5) + 1, sx = ((k * 97 + t * (2 + z) * 1.6 + Math.sin(t * 0.03 + k) * 30) % 700 + 700) % 700 - 30, sy = ((k * 53 + t * (1 + z) * 2.2 * (0.5 + sp * 3)) % 520) - 20; const s = z > 3 ? 3 : 2; ctx.globalAlpha = 0.5 + z * 0.1; ctx.fillRect(Math.round(sx), Math.round(sy), s + (z > 4 ? 3 : 0), s); }
      ctx.globalAlpha = 1;
    } else if (key === 'summit' || key === 'train') {
      for (let k = 0; k < 26; k++) { const sx = ((k * 131 + t * 0.4 + Math.sin(t * 0.01 + k) * 30) % 660 + 660) % 660 - 10, sy = ((k * 71 + t * 0.6) % 420); if (((t >> 3) + k) % 7 === 0) { ctx.fillStyle = BP.white; ctx.fillRect(Math.round(sx) - 2, Math.round(sy), 5, 1); ctx.fillRect(Math.round(sx), Math.round(sy) - 2, 1, 5); } else { ctx.fillStyle = BP.ic6; ctx.fillRect(Math.round(sx), Math.round(sy), 1, 1); } }
    } else if (key === 'cavern') {
      ctx.fillStyle = BP.ln2;
      for (let k = 0; k < 40; k++) { const sx = ((k * 157) % 640), sy = ((k * 91 + t * (0.8 + (k % 3) * 0.4)) % 500) - 10; ctx.globalAlpha = 0.6; ctx.fillRect(sx, Math.round(sy), 1, 2 + (k % 3)); }
      ctx.globalAlpha = 1;
    } else if (key === 'falls') {
      for (let k = 0; k < 30; k++) { const sx = ((k * 211 + t * 0.3) % 660) - 10, sy = ((k * 37 - t * 0.2) % 480 + 480) % 480; ctx.fillStyle = k & 1 ? BP.ss4 : BP.ss5; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 0.05 + k); ctx.fillRect(Math.round(sx), Math.round(sy), 2, 2); }
      ctx.globalAlpha = 1;
    }
  },
  // the avalanche, close behind: a rolling wall of snow climbing from the bottom of the picture, chunks of ice and
  // broken pines tumbling in it, snow dust blowing past the slider
  drawAvalanche(ctx, d) {
    const S = this.S, t = S.t, top = SH - (30 + d * 230);
    const AV = this.avCv || (this.avCv = { c: BB.cv(SW, SH) });
    const g = AV.c.getContext('2d'); g.clearRect(0, 0, SW, SH);
    // the body: big billows, each lit on top and blue underneath, rolling forward
    for (let L = 0; L < 3; L++) {
      const yb = top + L * 46 + 20, n = 9 - L;
      for (let k = 0; k < n; k++) {
        const ph = t * (0.05 + L * 0.02) + k * 1.9 + L, x = (k + 0.5) * SW / n + Math.sin(ph) * 22, y = yb + Math.sin(ph * 1.7) * 10, r = 64 + L * 18 + Math.sin(ph * 0.7 + k) * 10;
        g.fillStyle = L === 0 ? '#8ea4c8' : '#a6bad8'; g.beginPath(); g.arc(x, y + 8, r, 0, Math.PI * 2); g.fill();
        g.fillStyle = L === 0 ? '#dce8f8' : '#eef4ff'; g.beginPath(); g.arc(x - 6, y - 4, r * 0.92, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - 16, y - 16, r * 0.55, 0, Math.PI * 2); g.fill();
      }
    }
    g.fillStyle = '#c4d4ec'; g.fillRect(0, top + 140, SW, SH);
    // what it carries: ice blocks and a broken pine tumbling
    for (let k = 0; k < 5; k++) {
      const ph = (t * 0.03 + k * 1.3), x = ((k * 151 + t * 1.2) % 700) - 30, y = top + 30 + Math.abs(Math.sin(ph)) * 60;
      g.save(); g.translate(x, y); g.rotate(ph * 2);
      if (k === 2) { g.fillStyle = '#4a2a1a'; g.fillRect(-28, -4, 56, 8); g.fillStyle = '#1d5646'; g.fillRect(-20, -10, 16, 8); g.fillRect(4, 4, 18, 8); }
      else { g.fillStyle = '#62b4e6'; g.fillRect(-12, -9, 24, 18); g.fillStyle = '#d8f5ff'; g.fillRect(-12, -9, 24, 5); g.fillStyle = '#1a5b98'; g.fillRect(6, -4, 6, 13); }
      g.restore();
    }
    // posterise its edge into dots and lay it on
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = Math.min(1, 0.35 + d * 0.8); ctx.drawImage(AV.c, 0, 0); ctx.restore();
    // snow dust streaming past
    ctx.fillStyle = BP.white;
    for (let k = 0; k < Math.round(40 * d); k++) { const sx = ((k * 83 + t * 9) % 680) - 20, sy = SH - ((k * 47 + t * (6 + k % 5)) % (SH - top + 60)); ctx.globalAlpha = 0.7; ctx.fillRect(Math.round(sx), Math.round(sy), 3, 3); }
    ctx.globalAlpha = 1;
    // the edges throb red when it is very close
    if (d > 0.5) { const a = (d - 0.5) * 0.6 * (0.6 + 0.4 * Math.sin(t * 0.3)); ctx.fillStyle = `rgba(220,40,50,${a})`; ctx.fillRect(0, 0, SW, 8); ctx.fillRect(0, 0, 8, SH); ctx.fillRect(SW - 8, 0, 8, SH); }
  },
  drawWhiteout(ctx) {
    const S = this.S, t = S.t, a = Math.min(1, t / 40);
    ctx.fillStyle = `rgba(240,246,255,${a})`; ctx.fillRect(0, 0, SW, SH);
    if (t > 50) {
      // Pino's head pops out of the snow, dazed
      const y = 300 - Math.min(40, (t - 50) * 3), c = this.headCv || (this.headCv = this.pinoHead && this.pinoHead());
      if (c) ctx.drawImage(c, 320 - c.width / 2, y - c.height / 2 + 40);
      if (t > 70) K().big('CAUGHT!', 320, 150, { s: 5, fill: [BP.ic3, BP.ic2, BP.ic1], ol: BP.ink, ow: 2, sh: BP.ink, sd: 2, a: 'c' });
      if (t > 90) D.text(S.lives > 1 ? 'PENGUINS LEFT ' + (S.lives - 1) : 'LAST PENGUIN LOST', 320, 210, BP.ink2, { a: 'c', s: 2 });
    }
  },

  /* ---------------- HUD ---------------- */
  drawHud(ctx, demo) {
    const S = this.S, P = S.P, tk = this.lv.tk, t = S.t;
    if (!P) return;
    const help = !!(S.tut || (MODES[S.gm] || {}).help || S.si === 0);
    D.text('SCORE', 16, 12, BP.ye2, { sh: BP.ink });
    D.text(String(S.score).padStart(8, '0'), 16, 24, BP.white, { s: 2, sh: BP.ink });
    D.text('HI', 520, 12, BP.pk2, { sh: BP.ink }); D.text(String(this.hiScore()).padStart(8, '0'), 536, 12, BP.sn4, { sh: BP.ink });
    // the avalanche: a strip with its wave at the left and Pino at the gap
    if (!S.tut && S.mode !== 'clear') {
      const x0 = 200, x1 = 440, y = 14, gap = Math.max(0, S.gap == null ? 60 : S.gap), low = gap < 20;
      const fr = clamp(gap / 90, 0, 1), px = x0 + 26 + (x1 - x0 - 34) * fr;
      D.rect(x0 - 2, y - 2, x1 - x0 + 4, 20, BP.ink); D.rect(x0, y, x1 - x0, 16, low ? ((t >> 3) & 1 ? BP.rd1 : BP.rd0) : BP.ic1);
      D.rect(x0, y, px - x0, 16, low ? BP.rd2 : BP.ic2);
      for (let k = 0; k < 5; k++) { const bx = x0 + 2 + k * 6, by = y + 2 + ((t >> 2) + k) % 3; D.rect(bx, by, 8, 12 - ((k + (t >> 3)) % 3), BP.white); D.rect(bx, by + 8, 8, 4, BP.sn2); }
      const hc = this.hudHead || (this.hudHead = this.pinoIcon && this.pinoIcon());
      if (hc) ctx.drawImage(hc, Math.round(px - 8), y - 3);
      D.text('AVALANCHE', x0, y + 22, low ? BP.rd3 : BP.sn3, { sh: BP.ink });
      D.text((gap * 2 | 0) + 'M', x1, y + 22, low ? ((t >> 3) & 1 ? BP.rd3 : BP.white) : BP.white, { a: 'r', sh: BP.ink });
      // the course: how far, its checkpoints, the finish
      const yy = 54, tot = tk.goal;
      D.rect(x0, yy, x1 - x0, 3, BP.ink); D.rect(x0, yy + 1, x1 - x0, 1, BP.sn1);
      tk.cps.forEach((c, n) => { const cx = x0 + (x1 - x0) * c / tot; D.rect(cx - 2, yy - 3, 5, 9, BP.ink); D.rect(cx - 1, yy - 2, 3, 7, S.cpDone[n] ? BP.ye2 : BP.bu2); });
      const pp = x0 + (x1 - x0) * clamp(P.z / tot, 0, 1); D.rect(pp - 3, yy - 4, 7, 4, BP.rd2); D.rect(pp - 1, yy - 6, 3, 2, BP.pg1);
      D.rect(x1 + 2, yy - 7, 2, 11, BP.sn4); for (let k = 0; k < 3; k++) D.rect(x1 + 4 + k * 2, yy - 7 + (k & 1) * 2, 2, 2, BP.ink), D.rect(x1 + 4 + k * 2, yy - 5 - (k & 1) * 2, 2, 2, BP.white);
    }
    // the place in the race, top right
    if (!S.tut && S.rv && S.rv.length && S.mode !== 'clear') {
      const pl = this.rivalsPlace(), col = pl === 1 ? BP.ye3 : pl <= 3 ? BP.ye2 : BP.white;
      if (this._plPrev != null && pl !== this._plPrev) this._plFlash = 24; this._plPrev = pl;
      D.text('PLACE', 520, 30, BP.ic5, { sh: BP.ink });
      const fl = this._plFlash > 0 && (this._plFlash-- >> 2) & 1;
      D.text(this.ord(pl), 624, 40, fl ? BP.white : col, { a: 'r', s: 3, sh: BP.ink });
    }
    // lives (penguin heads), bottom left
    if (!S.tut) {
      const hc = this.hudHead || (this.hudHead = this.pinoIcon && this.pinoIcon());
      for (let k = 0; k < Math.min(6, S.lives - (S.mode === 'caught' && S.t > 150 ? 1 : 0)); k++) if (hc) ctx.drawImage(hc, 16 + k * 22, 440);
      D.text(S.gm ? S.gm.toUpperCase() : '', 16, 462, BP.sn3, { sh: BP.ink });
    }
    // the fish meter (the dash), bottom right
    {
      const x = 468, y = 446, w = 152;
      D.text('FISH', x, y - 24, P.meter > 99 ? BP.ye3 : BP.fs3, { sh: BP.ink });
      D.rect(x - 2, y - 2, w + 4, 12, BP.ink); D.rect(x, y, w, 8, BP.fs0);
      const f = Math.round(w * P.meter / 100); D.rect(x, y, f, 8, P.dashT ? BP.ye2 : BP.fs2); D.rect(x, y, f, 2, BP.fs3);
      const nd = Math.floor(P.meter / T.DCOST);
      for (let k = 1; k * T.DCOST < 100; k++) D.rect(x + Math.round(k * T.DCOST / 100 * w) - 1, y - 2, 2, 12, BP.ink);
      for (let k = 0; k < Math.floor(100 / T.DCOST); k++) { const sx = x + Math.round((k + 0.5) * T.DCOST / 100 * w); D.rect(sx - 3, y - 10, 7, 6, BP.ink); D.rect(sx - 2, y - 9, 5, 4, k < nd ? ((t >> 3) % 2 && k === nd - 1 ? BP.ye3 : BP.ye2) : BP.fs0); }
      if (nd > 0 && !P.dashT && (t >> 5) % 3 === 0 && !demo) D.text('DASH OK', x + w, y - 24, BP.ye2, { a: 'r', sh: BP.ink });
      // speed
      D.text(String(Math.round(P.v * 330)).padStart(3, ' ') + ' KM/H', x + w, y + 14, BP.sn4, { a: 'r', sh: BP.ink });
    }
    // the fish chain
    if (P.chain >= 2) { D.text('FISH CHAIN', 16, 56, BP.fs3, { sh: BP.ink }); D.text('X' + Math.min(10, P.chain), 16, 68, BP.white, { s: 2, sh: BP.ink }); D.rect(16, 86, Math.round(P.chainT / T.CHAIN * 80), 2, BP.fs3); }
    // the jump prompt: a crevasse right ahead (the first course, EASY and the school show it)
    if (help && !demo && S.mode === 'play' && !P.air && !P.fall) {
      for (let dz = 1; dz < 9; dz += 0.5) if (this.zoneAt(P.z + dz, P.x) === 'gap') {
        const now = dz < 4.2, [x, y] = this.ppos || [320, 380];
        const col = now ? ((t >> 2) & 1 ? BP.ye3 : BP.ye2) : BP.sn4;
        this.drawKeyPrompt(ctx, x, y - 120, 'A', now ? 'JUMP!' : 'GET READY', col, now);
        break;
      }
    }
    // words
    for (const m of S.msg) {
      const k = m.t / m.life, a = m.t < 6 ? m.t / 6 : k > 0.8 ? (1 - k) / 0.2 : 1, rise = m.size ? 0 : k * 24;
      ctx.globalAlpha = Math.max(0, a);
      if (m.size === 2) { const sc = m.t < 8 ? 3 + (8 - m.t) * 0.4 : 3; K().big(m.txt, 320, m.y - 10, { s: Math.round(sc), fill: [BP.ye3, BP.ye2, BP.ye1], ol: BP.ink, ow: 2, sh: BP.ink, sd: 2, a: 'c' }); }
      else D.text(m.txt, 320, m.y - rise, m.col, { a: 'c', s: m.size === 1 ? 2 : 1, sh: BP.ink });
      ctx.globalAlpha = 1;
    }
    if (S.cpFlash > 0 && (S.cpFlash >> 2) & 1) { ctx.fillStyle = 'rgba(255,240,160,0.12)'; ctx.fillRect(0, 0, SW, SH); }
  },
  // a round key cap with the button's letter and a word beside it
  drawKeyPrompt(ctx, x, y, key, word, col, big) {
    const r = big ? 15 : 12, w = word.length * 8 * (big ? 2 : 1);
    const x0 = Math.round(x - (r * 2 + 8 + w) / 2);
    ctx.fillStyle = BP.ink; ctx.beginPath(); ctx.arc(x0 + r, y, r + 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x0 + r, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = BP.white; ctx.beginPath(); ctx.arc(x0 + r - 4, y - 5, r * 0.35, 0, Math.PI * 2); ctx.fill();
    D.text(key, x0 + r, y - (big ? 7 : 3), BP.ink, { a: 'c', s: big ? 2 : 1 });
    D.text(word, x0 + r * 2 + 8, y - (big ? 7 : 3), col, { s: big ? 2 : 1, sh: BP.ink });
  },
};
window.PenguinGame = G;
BB.add(G);
})();
