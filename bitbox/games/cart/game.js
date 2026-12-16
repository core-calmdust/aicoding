/* CART RUSH (トロッコ・ラッシュ) — BITBOX, a 640×480 pseudo-3D mine-cart game. claude/bitbox-cart-spec.md is the spec.
   The night of the great quake, Nora rides her grandfather's old cart No.7 down through five shafts of the collapsing
   Bolt Mine to the legendary Mother Lode before dawn shuts it for good. The cart runs on the rails by itself: lean
   (←→) for the gems off the middle and into the hard curves, jump (A) the rocks and the broken track, duck (↓) under the
   beams and the bats, brake (B), and when the gem meter is full, RUSH (↑): a run of speed that smashes through what is in
   the way. At the forks, lean to set the switch: GEMS or SAFE. Each shaft has its own clock; the stations on the way add
   time; what is left at the end is paid as a bonus. Everything the game plays is in this.S (saves, run-ahead); the
   shaft (route, textures, pictures) is made from S.si and the switches S.sw when it is needed (this.lv).
   Files: art.js (palette, Nora and the cart) · world.js (the shafts) · sky.js (caverns and skies) · props.js (sprites)
   · render.js (the 3D picture) · game.js (this: the ride, rules, HUD) · faces.js · screens.js · select.js · tut.js
   · music.js · i18n.js · jpfont.js. */
(function () {
'use strict';
const { D, IN } = BB;
const A = window.CartArt, W = window.CartWorld, PR = window.CartProps, R = window.CartRender, { BP } = A;
const SW = 640, SH = 480, RECKEY = 'cart';
const K = () => window.BBCard;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);

/* ---------------- tuning (claude/bitbox-cart-spec.md §2) ---------------- */
const T = {
  V0: 0.42, SLOPE: 2.4, VBRAKE: 0.2, VRUSH: 0.86, VMAX: 0.72,   // cruise (segments a frame), the drop's push, braking, rushing
  ACC: 0.012, DEC: 0.03,                    // how fast the speed goes toward its target
  JUMP: 0.17, GRAV: 0.01,                   // jump: 34 frames in the air, 1.45 high
  LEAN: 0.12, REACH: 1.3, GRAB: 0.78,       // lean: how fast, how far she reaches out, the reach's half width
  TIP0: 0.62, TIPLEAN: 0.6, TIPBRAKE: 0.25, TIPGAIN: 0.07, TIPDROP: 0.05,   // the curves: what the cart takes before it lifts
  CAM_BACK: 3.4, CAM_UP: 2.3, F: 380, HOR: 170,
  HIT_T: 50, INV: 80, DERAIL_T: 80, FALL_T: 70, FALL_SEC: 3,
  RUSH_T: 240, RUSH_GEM: 4, RUSH_DM: 25,
  CHAIN_T: 100,
  HOP_T: 22,                                // a hop to the next line of a yard (jump + ←/→): frames across
};
const MODES = {
  easy: { time: 1.25, cont: 3, hint: 2 },
  normal: { time: 1.0, cont: 3, hint: 1 },
  hard: { time: 0.92, cont: 1, hint: 0 },
};
const GEM = { rb: { pts: 100, c: 'rb3', n: 'RUBY' }, em: { pts: 200, c: 'em3', n: 'EMERALD' }, cr: { pts: 300, c: 'cr4', n: 'SAPPHIRE' }, dm: { pts: 1000, c: 'white', n: 'DIAMOND' }, gd: { pts: 50, c: 'gd3', n: 'GOLD' }, tm: { pts: 0, c: 'gd3', n: 'WATCH' } };

const G = {
  id: 'cart', name: 'CART RUSH', screen: 'yoko', w: SW, h: SH, color: '#d8902c',
  T, MODES, GEM,
  i18n: window.CartI18n || {},
  music: window.CartMusic,
  padLabels: { a: 'caJump', b: 'caBrake' },
  get cab() { return window.CART_CAB || null; },
  logoAt: [320, 100],
  S: null, lv: null,
  resumeSong(S) { return S && S.tut ? 'train' : S && S.P && S.P.rushT > 0 ? 'rush' : 'st' + ((S && S.si) || 0); },
  saveLabel(S) { return 'SHAFT ' + ((S.si || 0) + 1); },
  howKeys(touch) {
    return touch ? [['◀ ▶', 'caLean'], ['▼', 'caDuck'], ['▲', 'caRush'], ['A', 'caJump'], ['B', 'caBrake']]
      : [['← → / A D', 'caLean'], ['↓ / S', 'caDuck'], ['↑ / W', 'caRush'], ['Z / Space', 'caJump'], ['X / Shift', 'caBrake']];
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
    return (r.scores && r.scores[this.boardKey(gm)]) || [['NOR', 250000], ['BLT', 200000], ['PCO', 160000], ['ORE', 130000], ['GEM', 100000], ['RUB', 80000], ['DIG', 60000], ['BIT', 40000], ['BOX', 25000], ['MOL', 10000]].map(([n, s]) => ({ n, s }));
  },
  hiScore() { const S = this.S; return Math.max((this.scores(S && S.gm || 'normal')[0] || { s: 0 }).s, (S && S.score) || 0); },

  /* ---------------- a new run ---------------- */
  selectMode() { const r = BB.load(), g = r.gm && r.gm[RECKEY]; this.S = { mode: 'select', t: 0, sel: Math.max(0, ['easy', 'normal', 'hard'].indexOf(g)) }; if (this.S.sel < 0) this.S.sel = 1; },
  // the DEBUG MENU (js/debug.js, F3 in a build still being made): any mine; the ending
  dbg: {
    stages() { return W.STAGES.map(s => s.name); }, hold: { time: 'time' },
    jump(i) { const S = this.S; S.tut = null; S.si = i; this.startStage(true); },
    extra: [{ l: 'ENDING', run(o) { this.newGame(o.mode); const S = this.S; S.si = W.STAGES.length - 1; this.startStage(true); S.mode = 'ending'; S.t = 0; S.sc = 0; S.st = 0; Chip.stop(); Chip.play('ending'); } }],
  },
  newGame(gm) {
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    const M = MODES[gm];
    this.S = { mode: 'story', t: 0, gm, si: 0, score: 0, cont: M.cont, conts: 0, sid: Date.now(), time: 0, nextExt: 1, gems: 0 };
    BB.dipRun(this.S, this.id);
    if (this.S.cont > 0 && !this.S.contAll && BB.dip(this.id).cont === 0) this.S.cont = M.cont;
    Chip.play('story');
  },
  // a shaft starts (or starts again after a continue): its own clock, the switches back to SAFE
  startStage(again) {
    const S = this.S, M = MODES[S.gm] || MODES.normal;
    S.sw = []; this.lv = null;
    const lv = this.level(true), st = lv.tk.st;
    S.time = Math.round(st.time * 60 * M.time / BB.rk(S, 0.06));
    S.mode = 'intro'; S.t = 0; S.stT = 0;
    S.P = { z: 4, v: 0, y: 0, vy: 0, lean: 0, duck: 0, tilt: 0, tsd: 0, hitT: 0, inv: 0, dr: 0, fall: 0, rushT: 0, rm: again ? 0 : 0, chain: 0, chainT: 0, brk: 0, air: 0, airMax: 0, land: 0, ph: 0, ln: 0, lx: 0, hop: null };
    S.got = {}; S.smash = {}; S.cr = {}; S.fl = {}; S.fx = []; S.msg = []; S.cpDone = [];
    S.hits = 0; S.pass = {}; S.gemN = 0; S.gemMax = lv.tk.items.filter(it => it.k !== 'tm').length; S.dmN = 0; S.tick = -1; S.warnD = {}; S.hintD = {};
    S.cam = { z: 0, x: 0, y: lv.tk.Y[0] + T.CAM_UP, hd: lv.tk.HD[0], f: T.F, hor: T.HOR, roll: 0, shx: 0, shy: 0 };
    this.camera(true);
    Chip.stop(); Chip.play('intro');
  },
  // the shaft's line, textures and pictures, made from S.si and the switches
  level(force) {
    const S = this.S, sw = (S.sw || []).join(','), plan = S.tut && S.tut.plan, key = (plan ? 'T' + plan.join('.') : '') + (S.si || 0) + '|' + sw;
    if (this.lv && this.lv.key === key && !force) return this.lv;
    const tk = W.build(S.si || 0, S.sw || [], plan || null), tex = W.textures(tk.st.key);
    this.lv = { key, tk, tex };
    return this.lv;
  },
  wrapZ(z) { const tk = this.lv.tk, N = tk.N; return tk.loop ? ((z % N) + N) % N : clamp(z, 0, N - 1); },
  seg(z) { return Math.floor(this.wrapZ(z)); },
  gy(z) { const tk = this.lv.tk, N = tk.N; z = this.wrapZ(z); const i = Math.floor(z), f = z - i; return tk.Y[i] + (tk.Y[Math.min(N, i + 1)] - tk.Y[i]) * f; },
  headAt(z) { const tk = this.lv.tk; z = this.wrapZ(z); const i = Math.floor(z); return tk.HD[i] + tk.C[i] * (z - i); },
  // the cart's place across, from the line's middle: the branch's shift and, in a fork hall, the turnout
  railX(z) {
    const tk = this.lv.tk, zz = this.wrapZ(z), i = Math.floor(zz);
    const o0 = tk.OF[i], o1 = tk.OF[Math.min(tk.N, i + 1)];
    let x = Math.abs(o1 - o0) > 1.5 ? o0 : o0 + (o1 - o0) * (zz - i);   // (a fork's portal jumps the shift: no easing across it)
    for (const F of tk.forks) if (zz >= F.i0 && zz < F.wall) x += F.side * W.FORK_S * sm((zz - F.i0 - 2) / (W.FORK_L - 6));
    return x;
  },
  // the cart's own place across: the line's, and in a yard the line it is on
  cartX(z) { const P = this.S.P; return this.railX(z) + ((P && P.lx) || 0); },
  // a hop to the next line in a yard (sd -1 left, 1 right): only along the yard's straight, never off its edge
  hop(sd) {
    const S = this.S, P = S.P, tk = this.lv.tk, z = this.wrapZ(P.z), Y = W.yardAt(tk, z);
    if (!Y || z < Y.a - 4 || z > Y.b - 8 || P.hop) return false;
    const to = clamp(P.ln + sd, -1, 1); if (to === P.ln) return false;
    P.hop = { f: P.ln, to, t: 0 }; P.ln = to; S.pass.hop = (S.pass.hop || 0) + 1; Chip.sfx('switch');
    return true;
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
  stepIntro() {
    const S = this.S;
    this.ride(true);
    if (this.introSfx) this.introSfx(S.t);
    const len = S.tut ? 110 : 210;
    if (S.t >= len || (S.t > 60 && (IN.p('a') || IN.p('st')))) { S.mode = 'play'; S.t = 0; S.stT = 0; Chip.play(this.resumeSong(S)); Chip.sfx('go'); this.say('GO!', BP.gd3, 2); }
  },
  stepPlay() {
    const S = this.S, lv = this.level();
    S.stT++;
    this.ride(!!(S.tut && this.tutHold && this.tutHold()));
    if (S.mode !== 'play') return;
    if (!S.tut) {
      S.time--;
      const sec = Math.ceil(S.time / 60);
      if (sec <= 10 && sec !== S.tick && S.time > 0) { S.tick = sec; Chip.sfx('tick'); }
      if (S.time <= 0) { S.time = 0; S.mode = 'timeup'; S.t = 0; Chip.stop(); Chip.play('timeup'); return; }
    }
    if (!S.tut && S.P.z >= lv.tk.goal) { this.toClear(); return; }
    if (S.tut && this.stepTut) this.stepTut();
  },

  /* ---------------- the ride ---------------- */
  ride(hold) {
    const S = this.S, P = S.P, lv = this.level(), tk = lv.tk, M = MODES[S.gm] || MODES.normal;
    const ai = S.demo ? this.autopilot() : null;
    const held = k => ai ? !!ai[k] : IN.h(k), press = k => ai ? !!ai['p' + k] : IN.p(k);
    if (P.hitT > 0) P.hitT--;
    if (P.inv > 0) P.inv--;
    if (P.land > 0) P.land--;
    const z0 = P.z, i = this.seg(P.z);
    // ---- fell into a gap: down into the dark, then back on the rails past it ----
    if (P.fall) {
      P.fall++; P.vy -= T.GRAV * 1.4; P.y += P.vy; P.z += P.v * 0.6; P.v *= 0.97;
      if (P.fall === 2) { Chip.sfx('fall'); S.shake = 10; }
      if (P.fall > T.FALL_T) {
        const h = P.gap; P.fall = 0; P.y = 0; P.vy = 0; P.z = h.i + h.len + 1.5; P.v = 0.26; P.inv = T.INV; P.tilt = 0;
        if (!S.tut) { S.time = Math.max(1, S.time - T.FALL_SEC * 60); this.say('-' + T.FALL_SEC + ' SEC', BP.rd3, 1, 150); }
        Chip.sfx('respawn'); this.camera(true);
      }
      this.camera(); this.stepFx(); return;
    }
    // ---- derailed: the cart on its side, Nora pushing it back onto the rails ----
    if (P.dr > 0) {
      P.dr--; P.v *= 0.85; P.z += P.v;
      if (P.dr === 0) { P.tilt = 0; P.v = 0.12; P.inv = T.INV; Chip.sfx('respawn'); }
      this.camera(); this.stepFx(); return;
    }
    // ---- input ----
    let lx = (held('r') ? 1 : 0) - (held('l') ? 1 : 0);
    if (!ai && IN.ax != null && Math.abs(IN.ax) > 0.25 && Math.abs(IN.ax) > Math.abs(lx)) lx = clamp(IN.ax * 1.25, -1, 1);
    const stun = P.hitT > 0;
    if (stun || hold) lx *= stun ? 0.3 : 1;
    P.lean += clamp(lx - P.lean, -T.LEAN, T.LEAN);
    const duck = !hold && held('d') && !stun;
    P.duck += ((duck ? 1 : 0) - P.duck) * 0.3;
    const brake = !hold && held('b');
    P.brk = brake ? P.brk + 1 : 0;
    // jump
    if (!hold && !stun && press('a') && P.y <= 0 && P.vy <= 0) {
      P.vy = T.JUMP; P.y = 0.001; P.air = 0; P.airMax = 0; Chip.sfx('jump');
      for (let k = 0; k < 8; k++) this.fx({ k: 'spark', x: 320 + (k - 3.5) * 14, y: 452, vx: (k - 3.5) * 0.6, vy: -1 - (k & 1), life: 16, c: BP.f4 });
      if (Math.abs(lx) > 0.5) this.hop(Math.sign(lx));
    }
    // ←/→ just after leaving the rails hops too
    else if (!hold && P.y > 0 && !P.hop && P.air < 12 && (press('l') || press('r'))) this.hop(press('l') ? -1 : 1);
    // RUSH
    if (!hold && !stun && press('u') && P.rm >= 100 && P.rushT <= 0) {
      P.rushT = T.RUSH_T; P.rm = 0; S.pass.rush = (S.pass.rush || 0) + 1; P.v = Math.max(P.v, T.V0 + 0.1); Chip.sfx('rush'); Chip.play('rush'); S.shake = 8;
      this.say('RUSH!', BP.gd3, 2, 140);
    } else if (!hold && press('u') && P.rm < 100 && !S.demo) Chip.sfx('empty');
    if (P.rushT > 0) { P.rushT--; if (P.rushT === 0) { Chip.play(this.resumeSong(S)); Chip.sfx('rushEnd'); } }
    // ---- speed: the drop pushes, the brake holds, the rush flies ----
    const slope = (tk.Y[Math.min(tk.N, i + 1)] - tk.Y[i]);
    let vt = hold ? 0.03 : clamp(T.V0 - slope * T.SLOPE, T.V0 * 0.8, T.VMAX);
    if (P.rushT > 0) vt = T.VRUSH;
    else if (brake) vt = T.VBRAKE;
    if (stun) vt = Math.min(vt, 0.16 + (1 - P.hitT / T.HIT_T) * 0.2);
    if (S.mode === 'intro') vt = 0.03;
    P.v += clamp(vt - P.v, -T.DEC * (brake ? 1.2 : 1), T.ACC * (P.rushT > 0 ? 2.5 : 1));
    if (P.v < 0) P.v = 0;
    // brake sparks and its screech
    if (brake && P.v > 0.22 && P.y <= 0) {
      if ((S.t & 7) === 0) Chip.sfx('brake');
      if (S.t & 1) for (const sd of [-1, 1]) this.fx({ k: 'spark', x: 320 + sd * 62, y: 456, vx: -sd * (1 + Math.random() * 2) + (Math.random() - 0.5), vy: -1.5 - Math.random() * 2.5, life: 14 + (Math.random() * 8 | 0), c: Math.random() < 0.5 ? BP.f4 : BP.f5 });
    }
    // ---- the curves: the cart leans out; lean into the bend or brake, or it lifts onto two wheels and goes over ----
    const C = tk.C[i], lat = P.v * P.v * Math.abs(C) * 100 * (P.y > 0 ? 0 : 1);
    const into = Math.sign(C) * P.lean;
    const tol = T.TIP0 + (into > 0 ? into * T.TIPLEAN : into * 0.25) + (brake ? T.TIPBRAKE : 0) + (P.rushT > 0 ? 0.5 : 0) + (S.tut ? 0.3 : 0);
    if (lat > tol && !hold) {
      P.tilt += (lat - tol) * T.TIPGAIN + 0.006; P.tsd = Math.sign(C);
      if ((S.t % 6) === 0) Chip.sfx('screech');
      if (P.tilt > 0.25 && (S.t & 1)) this.fx({ k: 'spark', x: 320 - P.tsd * 60, y: 454, vx: -P.tsd * (1 + Math.random() * 2), vy: -1 - Math.random() * 3, life: 16, c: BP.f4 });
      if (P.tilt >= 1) { this.derail(); this.camera(); this.stepFx(); return; }
    } else P.tilt = Math.max(0, P.tilt - T.TIPDROP);
    if (P.tilt > 0.3 && !S.twT) { S.twT = 1; this.say('TWO WHEELS!', BP.rd3, 1, 210); Chip.sfx('warn'); }
    if (P.tilt <= 0.05) S.twT = 0;
    // ---- along the line ----
    P.z += P.v;
    if (tk.loop && P.z >= tk.N) P.z -= tk.N;
    // across: the yard line it is on, or on its way to the next
    {
      const zz = this.wrapZ(P.z);
      if (P.hop && ++P.hop.t >= T.HOP_T) P.hop = null;
      const Y = W.yardAt(tk, zz);
      if (!Y || P.yi !== Y.i0) { P.ln = 0; P.hop = null; P.yi = Y ? Y.i0 : -1; }   // a new yard: in on the middle line
      P.lx = P.hop ? W.laneX(tk, zz, P.hop.f) + (W.laneX(tk, zz, P.hop.to) - W.laneX(tk, zz, P.hop.f)) * sm(P.hop.t / T.HOP_T) : W.laneX(tk, zz, P.ln);
    }
    P.ph = (P.ph + P.v * 0.3) % 1;
    // ---- up and down ----
    if (P.y > 0 || P.vy > 0) {
      P.vy -= T.GRAV; P.y += P.vy; P.air++; P.airMax = Math.max(P.airMax, P.y);
      if (P.y <= 0) {
        const gp = W.gapAt(tk, this.wrapZ(P.z), S);
        if (gp && !(P.rushT > 0)) { P.y = 0; this.fallIn(gp); }
        else if (gp && P.rushT > 0) { P.y = 0.001; P.vy = T.JUMP * 0.6; }
        else {
          P.y = 0; P.vy = 0; P.land = 8; Chip.sfx('land'); S.shake = Math.max(S.shake || 0, 3);
          for (let k = 0; k < 10; k++) this.fx({ k: 'spark', x: 320 + (k - 4.5) * 12, y: 456, vx: (k - 4.5) * 0.5, vy: -1 - Math.random() * 2, life: 14, c: k & 1 ? BP.f4 : BP.rk5 });
          if (P.airMax > 1.3 && !S.tut) this.bonus('BIG AIR', 300);
        }
      }
    } else {
      const gp = W.gapAt(tk, this.wrapZ(P.z), S);
      if (gp) { if (P.rushT > 0) { P.vy = T.JUMP * 0.8; P.y = 0.001; this.say('RUSH JUMP!', BP.gd3, 0, 330); } else this.fallIn(gp); }
    }
    if (P.fall) { this.camera(); this.stepFx(); return; }
    if (!hold) {
      this.items(z0, P.z);
      this.hazards(z0, P.z);
      this.places(z0, P.z);
      this.forkSwitch(lx);
      this.extend();
    }
    if (P.chainT > 0 && --P.chainT === 0) { if (P.chain >= 5) this.say('CHAIN ' + P.chain, BP.cream2, 0, 360); P.chain = 0; }
    // the wheels' sparks at speed, dust off the bed
    if (P.rushT > 0 && (S.t & 1)) for (let k = 0; k < 2; k++) this.fx({ k: 'streak', x: Math.random() * 640, y: 40 + Math.random() * 360, vx: 0, vy: 0, life: 10, c: Math.random() < 0.5 ? BP.gd3 : BP.f4 });
    this.camera(); this.stepFx();
  },
  camera(snap) {
    const S = this.S, P = S.P, C = S.cam, tk = this.lv.tk;
    C.z = P.z - T.CAM_BACK;
    // across: the cart's place relative to the line where the camera is (render.js draws the line from there)
    const cs = this.seg(C.z), rel = this.cartX(P.z) - tk.OF[cs];
    // the frame of reference moves with the line's shift where the camera is (a fork's portal jumps it by FORK_S): move the
    // smoothed camera with it, so only the cart's own drift is eased
    if (!snap && C.of != null) C.x -= tk.OF[cs] - C.of;
    C.of = tk.OF[cs];
    C.x = snap ? rel : C.x + (rel + P.lean * 0.18 - C.x) * 0.25;
    const ty = this.gy(P.z) + T.CAM_UP + P.y * 0.55 - P.duck * 0.25 + (P.fall ? P.y * 0.4 : 0);
    C.y = snap ? ty : C.y + (ty - C.y) * 0.3;
    const hz = this.headAt(C.z + 2.6);
    if (snap) C.hd = hz; else { let dh = hz - C.hd; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); C.hd += dh * 0.25; }
    // the roll: the bend's pull, the lean, two wheels
    const cv = tk.C[this.seg(P.z + 3)];
    const roll = -cv * 2.4 * Math.min(1, P.v / T.V0) + P.lean * 0.035 + (P.tilt > 0 ? -P.tsd * P.tilt * 0.16 : 0) + (P.dr > 0 ? -P.tsd * 0.2 : 0);
    C.roll = snap ? roll : C.roll + (roll - C.roll) * 0.15;
    C.hor = T.HOR + (P.land > 0 ? P.land * 0.8 : 0);
    C.f = T.F * (1 - (P.rushT > 0 ? 0.1 : 0) - clamp((P.v - T.V0) * 0.25, 0, 0.06));
    if (S.shake > 0) { if (!snap) S.shake--; C.shx = ((S.t * 7919) % 13 - 6) / 6 * S.shake * 0.6; C.shy = ((S.t * 104729) % 11 - 5) / 5 * S.shake * 0.6; } else { C.shx = C.shy = 0; }
  },

  /* ---------------- gems ---------------- */
  reach() { const P = this.S.P; return P.lean * T.REACH; },
  items(z0, z1) {
    const S = this.S, P = S.P, tk = this.lv.tk, rx = this.reach() + (P.lx || 0), lo = P.y + 0.15, hi = P.y + 2.15 - P.duck * 0.85;
    const wrapC = tk.loop && z1 < z0;
    for (const it of tk.items) {
      if (S.got[it.id]) continue;
      const crossed = wrapC ? (it.i > z0 || it.i <= z1) : (it.i > z0 && it.i <= z1);
      if (!crossed) continue;
      if (Math.abs(it.x - rx) > T.GRAB || it.y < lo || it.y > hi) continue;
      this.collect(it);
    }
  },
  collect(it) {
    const S = this.S, P = S.P, g = GEM[it.k];
    S.got[it.id] = 1;
    if (it.k === 'tm') {
      if (!S.tut) S.time += 180;
      Chip.sfx('watch'); this.say('+3 SEC', BP.gd3, 1, 150);
      for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; this.fx({ k: 'star', x: 320 + it.x * 60, y: 300, vx: Math.cos(a) * 4, vy: Math.sin(a) * 4, life: 22, c: BP.gd3 }); }
      return;
    }
    P.chain++; P.chainT = T.CHAIN_T;
    const mul = Math.min(5, 1 + Math.floor((P.chain - 1) / 5));
    const pts = g.pts * mul;
    S.score += pts; S.gemN++; S.gems = (S.gems || 0) + 1;
    if (it.k === 'dm') S.dmN++;
    if (Math.abs(it.x) > 0.5) S.pass.side = (S.pass.side || 0) + 1;
    P.rm = Math.min(100, P.rm + (it.k === 'dm' ? T.RUSH_DM : T.RUSH_GEM) * (P.rushT > 0 ? 0 : 1));
    if (P.rm >= 100 && !S.rmT) { S.rmT = 1; Chip.sfx('ready'); this.say('RUSH READY!  PUSH UP', BP.gd3, 0, 120); }
    if (P.rm < 100) S.rmT = 0;
    Chip.sfx(it.k === 'dm' ? 'diamond' : P.chain >= 5 ? 'gem2' : 'gem');
    if (it.k === 'dm') { this.say('DIAMOND! ' + pts, BP.white, 1, 160); S.flash = 10; }
    else if (mul > 1 && P.chain % 5 === 0) this.say('CHAIN X' + mul, BP.gd3, 0, 340);
    const sx = 320 + it.x * 70, sy = 330 - (it.y - 1) * 70, c = BP[g.c];
    for (let k = 0; k < (it.k === 'dm' ? 20 : 9); k++) { const a = k / 9 * Math.PI * 2 + it.i; this.fx({ k: 'star', x: sx, y: sy, vx: Math.cos(a) * (2 + (k & 1) * 2), vy: Math.sin(a) * (2 + (k & 1) * 2) - 1, life: 18 + (k & 3) * 2, c }); }
    this.fx({ k: 'pts', x: sx, y: sy - 10, vx: 0, vy: -1.2, life: 34, txt: String(pts), c });
  },

  /* ---------------- what is in the way ---------------- */
  // a falling rock or icicle: where it is now (segment, height above the rails); null before it drops
  dropAt(h) {
    const S = this.S, st = S.fl[h.id]; if (st == null) return null;
    const age = S.stT - st, tk = this.lv.tk, top = (tk.CH[Math.floor(h.i)] || 6) - 0.4;
    const y = Math.max(0, top - 0.012 * age * age);
    return { y, landed: y <= 0, age };
  },
  // a lava geyser's spout, 0 (down) .. 1 (up), from its own clock
  geyser(h) { const S = this.S, t = ((S.stT || 0) + h.ph) % 150; return t < 40 ? 0 : t < 52 ? (t - 40) / 12 : t < 96 ? 1 : t < 110 ? 1 - (t - 96) / 14 : 0; },
  // bats: a flock round h.i, flapping at head height (positions from the clock alone)
  bats(h) {
    const S = this.S, out = [], t = S.stT || 0;
    for (let j = 0; j < h.n; j++) { const a = t * 0.09 + j * 2.4; out.push({ z: h.i + Math.sin(a * 0.7 + j) * 1.6, x: (h.x || 0) + Math.sin(a + j * 1.3) * (h.x != null ? 0.8 : 1.2), y: 1.75 + Math.sin(a * 1.6 + j) * 0.35, f: ((t >> 2) + j) & 1 }); }
    return out;
  },
  // a fireball thrown across the line from a side tunnel: its place across, by how far the cart is
  fireX(h) { const P = this.S.P, d = h.i - P.z; return h.sd * clamp(d * 0.42, -7, 7); },
  hazards(z0, z1) {
    const S = this.S, P = S.P, tk = this.lv.tk;
    const wrapC = tk.loop && z1 < z0;
    const cross = q => wrapC ? (q > z0 || q <= z1) : (q > z0 && q <= z1);
    const rush = P.rushT > 0, ducked = P.duck > 0.6 && P.y < 0.15;
    for (const h of tk.haz) {
      if (S.smash[h.id]) continue;
      const d = h.i - P.z;
      // things that start as the cart comes
      if (h.k === 'crumble' && S.cr[h.id] == null && d < 16 && d > -2) { S.cr[h.id] = S.t; Chip.sfx('crumble'); S.shake = Math.max(S.shake || 0, 4); }
      if ((h.k === 'fall' || h.k === 'icicle') && S.fl[h.id] == null && d < 26 && d > 0) { S.fl[h.id] = S.stT; Chip.sfx(h.k === 'fall' ? 'rumble' : 'crack'); }
      if (h.k === 'fire' && !S.warnD[h.id] && d < 22 && d > 0) { S.warnD[h.id] = 1; Chip.sfx('fire'); }
      if (h.k === 'bats' && !S.warnD[h.id] && d < 20 && d > 0) { S.warnD[h.id] = 1; Chip.sfx('bats'); }
      if ((h.k === 'gap' || h.k === 'crumble') && cross(h.i + h.len) && !P.fall) S.pass.gap = (S.pass.gap || 0) + 1;
      if (!cross(h.i)) continue;
      // in a yard: only what is on the cart's own line
      if (h.x != null && Math.abs(h.x - (P.lx || 0)) > 1.35) { if (h.k === 'wagon') S.pass.wagon = (S.pass.wagon || 0) + 1; continue; }
      let hit = false, why = h.k, near = false;
      switch (h.k) {
        case 'rock': hit = P.y < 0.7; near = P.y < 1.0; break;
        case 'fall': case 'icicle': { const q = this.dropAt(h); hit = q ? (q.landed ? P.y < 0.7 : q.y < 2.2 + P.y && q.y > P.y - 0.5) : false; near = !hit && q && q.landed && P.y < 1.0; break; }
        case 'beam': hit = !ducked; near = ducked; break;
        case 'wagon': hit = P.y < 1.75; break;
        case 'bats': hit = !ducked; near = ducked; break;
        case 'fire': hit = !ducked; near = ducked; break;
        case 'geyser': { const u = this.geyser(h); hit = u > 0.3 && P.y < 1.05; near = !hit && u > 0.3; break; }
        default: continue;
      }
      if (hit && rush && (h.k === 'rock' || h.k === 'beam' || h.k === 'fall' || h.k === 'icicle' || h.k === 'wagon')) { this.smash(h); continue; }
      if (hit && rush) continue;
      if (!hit) S.pass[h.k] = (S.pass[h.k] || 0) + 1;
      if (hit) this.crash(why);
      else if (near && !S.tut && P.inv <= 0) this.bonus(h.k === 'beam' || h.k === 'bats' || h.k === 'fire' ? 'CLOSE CALL' : 'NICE JUMP', h.k === 'geyser' ? 500 : 200);
    }
  },
  smash(h) {
    const S = this.S; S.smash[h.id] = 1; S.score += 300; S.shake = 10; Chip.sfx('smash'); this.say('SMASH! 300', BP.f4, 0, 300);
    for (let k = 0; k < 22; k++) this.fx({ k: 'chip', x: 320 + (Math.random() - 0.5) * 120, y: 280 + (Math.random() - 0.5) * 80, vx: (Math.random() - 0.5) * 10, vy: -3 - Math.random() * 6, life: 40, c: h.k === 'beam' ? BP.wd3 : h.k === 'icicle' ? BP.ic4 : BP.rk4 });
  },
  crash(why) {
    const S = this.S, P = S.P;
    if (P.inv > 0 || P.hitT > 0) return;
    P.hitT = T.HIT_T; P.inv = T.HIT_T + T.INV; P.chain = 0; P.chainT = 0; S.hits++;
    P.v *= 0.3; S.shake = 16; P.vy = Math.max(P.vy, 0.05);
    Chip.sfx('crash');
    this.say(['OUCH!', 'WHOA!', 'YIKES!'][S.hits % 3], BP.rd3, 1, 150);
    // gems spill out of the cart
    const lose = Math.min(P.rm, 30); P.rm -= lose;
    for (let k = 0; k < 16; k++) this.fx({ k: 'chip', x: 320 + (Math.random() - 0.5) * 80, y: 330, vx: (Math.random() - 0.5) * 9, vy: -4 - Math.random() * 5, life: 46, c: [BP.rb2, BP.em2, BP.cr3, BP.gd3][k & 3] });
    void why;
  },
  derail() {
    const S = this.S, P = S.P;
    P.dr = T.DERAIL_T; P.tilt = 1; P.chain = 0; P.chainT = 0; S.hits++; S.shake = 22; P.rm = Math.max(0, P.rm - 30);
    Chip.sfx('derail'); this.say('DERAILED!', BP.rd3, 2, 150);
    for (let k = 0; k < 26; k++) this.fx({ k: 'chip', x: 320 - P.tsd * 40 + (Math.random() - 0.5) * 100, y: 400, vx: -P.tsd * Math.random() * 8, vy: -3 - Math.random() * 6, life: 50, c: k & 1 ? BP.f4 : BP.rk4 });
  },
  fallIn(h) {
    const S = this.S, P = S.P;
    P.fall = 1; P.gap = { i: h.i, len: h.len }; P.vy = 0.02; P.chain = 0; P.chainT = 0; S.hits++;
    this.say('AAAH!', BP.rd3, 2, 150);
  },
  bonus(word, pts) { const S = this.S; S.score += pts; Chip.sfx('bonus'); this.say(word + ' ' + pts, BP.gd2, 0, 345); },

  /* ---------------- stations, curves, hints ---------------- */
  places(z0, z1) {
    const S = this.S, P = S.P, tk = this.lv.tk, M = MODES[S.gm] || MODES.normal;
    tk.cps.forEach((cp, k) => {
      if (S.cpDone[k] || !(cp.i > z0 && cp.i <= z1)) return;
      S.cpDone[k] = 1;
      const add = Math.round(cp.add * M.time);
      if (!S.tut) S.time += add * 60;
      Chip.sfx('cp'); this.say('CHECKPOINT', BP.em3, 2, 130); this.say('+' + add + ' SEC', BP.em3, 1, 196);
    });
    // a sharp bend coming: the warning (and Pico's call)
    for (const w of tk.warn) {
      const d = w.i - P.z; if (d > 0 && d < 46 && !S.warnD['w' + w.i]) { S.warnD['w' + w.i] = 1; Chip.sfx('warn'); }
      // through the bend: leaning into it (or braking) counts for the lesson, and a clean one at speed scores
      if (d <= 0 && d > -w.len) { const into = w.sd * P.lean; if (into > 0.5 || P.brk > 0) S.warnD['L' + w.i] = 1; }
      if (w.i + w.len > z0 && w.i + w.len <= z1 && !P.dr) {
        if (S.warnD['L' + w.i]) S.pass.curve = (S.pass.curve || 0) + 1;
        if (!S.tut && S.warnD['L' + w.i] && P.tilt < 0.05 && P.v > T.V0 * 0.95) this.bonus('DRIFT', 300);
      }
    }
    for (const F of tk.forks) if (F.wall > z0 && F.wall <= z1) { S.pass.fork = (S.pass.fork || 0) + 1; if (F.side < 0) S.pass.forkG = (S.pass.forkG || 0) + 1; Chip.sfx('clank'); }
  },
  // the next thing Pico calls out: { a: 'jump' | 'duck' | 'left' | 'right', d } or null
  hintNow() {
    const S = this.S, P = S.P, tk = this.lv.tk, M = MODES[S.gm] || MODES.normal;
    if (!P || S.demo) return null;
    const lvl = S.tut ? 2 : M.hint === 2 ? 2 : M.hint === 1 && tk.st.hint ? 2 : M.hint === 1 ? 1 : 0;
    if (!lvl) return null;
    let best = null;
    const far = 30 + P.v * 20;
    for (const h of tk.hints) { const d = h.i - P.z; if (d > 2 && d < far && (!best || d < best.d)) best = { a: h.a, d }; }
    if (lvl === 1 && best && best.a !== 'duck') { /* on the later shafts, Pico only calls what is hard to see */ const hz = tk.haz.find(q => Math.abs(q.i - (P.z + best.d)) < 0.6); if (!hz || !['fall', 'icicle', 'crumble', 'geyser'].includes(hz.k)) best = null; }
    for (const w of tk.warn) { const d = w.i - P.z; if (d > -w.len * 0.6 && d < 50 && (!best || d < best.d)) best = { a: w.sd > 0 ? 'right' : 'left', d }; }
    return best;
  },
  // the pace note (a rally co-driver's call, drawn as a sign at the top): what comes next on the cart's own line.
  // { k: icon, w: word, d: how far, far, dirs } · EASY and NORMAL call everything, HARD only the bends and the yards
  noteNow() {
    const S = this.S, P = S.P, tk = this.lv.tk, M = MODES[S.gm] || MODES.normal;
    if (!P || S.demo || P.fall || P.dr > 0) return null;
    const all = S.tut || M.hint > 0, far = 34 + P.v * 30, lx = P.lx || 0;
    let best = null;
    const put = n => { if (!best || n.d < best.d) best = n; };
    if (all) for (const h of tk.hints) {
      const d = h.i - P.z; if (d < 1 || d > far) continue;
      if (h.x != null && Math.abs(h.x - lx) > 1.35) continue;
      const hz = tk.haz.find(q => Math.abs(q.i - h.i) < 0.6 && (q.x == null || h.x == null || Math.abs(q.x - h.x) < 0.1));
      if (hz && S.smash[hz.id]) continue;
      const k = hz ? hz.k : h.a;
      if (h.a === 'lane') {
        // a wagon on this line: which way is clear at that gate
        const Y = W.yardAt(tk, h.i), g = Y && Y.gates.find(q => Math.abs(q.i - h.i) < 0.6), ln = P.ln || 0;
        const ok = sd => { const l = ln + sd; return l >= -1 && l <= 1 && g && g.sp[l + 1] !== 'W'; };
        const dirs = [ok(-1) ? -1 : 0, ok(1) ? 1 : 0].filter(v => v);
        put({ k: 'wagon', w: dirs.length === 2 ? 'HOP' : dirs[0] < 0 ? 'HOP LEFT' : 'HOP RIGHT', d, far, dirs });
      } else if (h.a === 'duck') put({ k: k === 'bats' ? 'bats' : k === 'fire' ? 'fire' : 'duck', w: 'DUCK', d, far });
      else put({ k: k === 'gap' || k === 'crumble' ? 'gap' : 'jump', w: k === 'gap' || k === 'crumble' ? 'JUMP GAP' : 'JUMP', d, far });
    }
    for (const w of tk.warn) { const d = w.i - P.z; if (d > -w.len * 0.6 && d < 50) put({ k: w.sd > 0 ? 'right' : 'left', w: w.sd > 0 ? 'LEAN RIGHT' : 'LEAN LEFT', d: Math.max(0, d), far: 50 }); }
    for (const Y of tk.yards) { const d = Y.i0 - P.z; if (d > -6 && d < 60) put({ k: 'yard', w: '3 LINES', d: Math.max(0, d), far: 60, sub: 'JUMP + ←→ = HOP' }); }
    return best;
  },
  // at a fork: the switch follows the lean while the cart is in the hall
  forkSwitch(lx) {
    const S = this.S, P = S.P, tk = this.lv.tk;
    S.fork = null;
    for (const F of tk.forks) {
      const d = F.wall - P.z;
      if (d < -2 || P.z < F.i0 - 60) continue;
      S.fork = { id: F.id, side: F.side, d, sign: F.sign, open: d > 14 };
      if (d > 14 && lx && Math.sign(lx) !== F.side && Math.abs(lx) > 0.5 && !BB.ahead) {
        S.sw[F.id] = Math.sign(lx); Chip.sfx('switch');
        const keepZ = P.z; this.level(); P.z = keepZ;
        S.fork.side = S.sw[F.id];
      }
    }
  },
  extend() {
    const S = this.S, step = 120000 * BB.ext(S);
    if (!isFinite(step)) return;
    if (S.score >= S.nextExt * step) { S.nextExt++; if (!S.tut) S.time += 600; Chip.sfx('extend'); this.say('EXTEND TIME! +10 SEC', BP.gd3, 2, 200); }
  },

  /* ---------------- after the shaft ---------------- */
  toClear() {
    const S = this.S, tk = this.lv.tk;
    const dmAll = tk.dmN > 0 && S.dmN >= tk.dmN, flawless = S.hits === 0;
    const sec = Math.floor(Math.max(0, S.time) / 60), timeB = S.tut ? 0 : sec * 100;
    S.tally = { gems: S.gemN, gemMax: S.gemMax, dm: S.dmN, dmMax: tk.dmN, dmAll, flawless, sec, timeB, bonus: (flawless ? 5000 : 0) + (dmAll ? 10000 : 0) + timeB };
    S.score += S.tally.bonus;
    S.mode = 'clear'; S.t = 0; S.P.hitT = 0; S.P.rushT = 0;
    Chip.stop(); Chip.play('clear');
  },
  stepClear() {
    const S = this.S, P = S.P, tk = this.lv.tk;
    // the cart rolls in under the station and the brakes take it to the buffer
    P.v += (0.04 - P.v) * 0.04; P.z = Math.min(tk.N - 3, P.z + P.v); P.lean *= 0.9; P.duck *= 0.9; P.y = 0; P.tilt = 0;
    this.camera(); this.stepFx();
    if (this.clearSfx) this.clearSfx(S.t);
    if ((S.t > 170 && (IN.p('a') || IN.p('st'))) || S.t > 600) {
      if (S.si >= W.STAGES.length - 1) { S.mode = 'ending'; S.t = 0; S.sc = 0; S.st = 0; Chip.stop(); Chip.play('ending'); return; }
      S.si++; this.startStage(false);
    }
  },
  stepTimeUp() {
    const S = this.S, P = S.P;
    P.v *= 0.95; P.z += P.v; this.camera(); this.stepFx();
    if (S.t > 160) {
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
  afterGame() {
    const S = this.S, sc = this.scores(S.gm);
    if (S.score > sc[sc.length - 1].s && !S.tut) { S.mode = 'entry'; S.t = 0; const last = BB.load().name; S.name = (typeof last === 'string' && last.length === 3 ? last : 'AAA').split(''); S.ni = 0; Chip.play('entry'); }
    else { this.S = this.attractState(); this.lv = null; Chip.play('title'); if (this.onEnd) this.onEnd(); }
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
    this.S = this.attractState(); this.S.mode = 'scores'; this.S.board = S.gm; this.S.hl = S.name.join('') + S.score; this.lv = null;
    Chip.play('title'); if (this.onEnd) this.onEnd();
  },

  /* ---------------- attract: title → demo ride → the cast → the board ---------------- */
  stepAttract() {
    const S = this.S, len = { title: 640, demo: 1500, cast: 760, scores: 560 }[S.mode];
    if (S.mode === 'demo' && S.inner) {
      const keep = this.S, keepLv = this.lv, mute = { play: Chip.play, sfx: Chip.sfx, stop: Chip.stop }, sv = BB.save;
      Chip.play = Chip.sfx = Chip.stop = () => {}; BB.save = () => {};
      try {
        this.S = S.inner; this.lv = S.innerLv || null; this.S.t++;
        if (this.S.mode === 'intro') this.S.mode = 'play';
        if (this.S.mode === 'play') { this.S.stT++; this.ride(false); this.S.time = 3600; if (this.S.P.z >= this.lv.tk.goal - 40) this.S.P.z = 60; }
      } finally { S.inner = this.S; S.innerLv = this.lv; this.S = keep; this.lv = keepLv; Object.assign(Chip, mute); BB.save = sv; }
    }
    if (S.t > len) {
      const nx = { title: 'demo', demo: 'cast', cast: 'scores', scores: 'title' }[S.mode];
      S.mode = nx; S.t = 0; S.inner = null; S.innerLv = null;
      if (nx === 'demo') S.inner = this.demoState((S.dn = ((S.dn || 0) + 1)) % 3);
      if (nx === 'scores') S.board = ['normal', 'easy', 'hard'][(S.bt = (S.bt || 0) + 1) % 3];
    }
  },
  demoState(k) {
    const keep = this.S, keepLv = this.lv, mute = { play: Chip.play, sfx: Chip.sfx, stop: Chip.stop }; Chip.play = Chip.sfx = Chip.stop = () => {};
    const sv = BB.save; BB.save = () => {};
    try {
      this.S = { mode: 'intro', t: 0, gm: 'normal', si: [0, 2, 3][k] || 0, score: 0, cont: 0, conts: 0, time: 0, demo: 1, nextExt: 1 };
      this.lv = null; this.startStage(false); this.S.mode = 'play'; this.S.time = 3600;
      const P = this.S.P; P.z = [60, 120, 300][k] || 60; P.v = T.V0; this.camera(true);
      this.S.innerLvKey = this.lv.key;
      return this.S;
    } finally { const lv = this.lv; this.S = keep; this.lv = keepLv; Object.assign(Chip, mute); BB.save = sv; keep.innerLv = lv; }
  },
  // the machine riding itself (the demo): reach for the gems, jump and duck in time, lean into the bends
  autopilot() {
    const S = this.S, P = S.P, tk = this.lv.tk, o = {};
    let tx = 0, best = 99;
    const lxP = P.lx || 0;
    for (const it of tk.items) { if (S.got[it.id] || Math.abs(it.x - lxP) > 2.1) continue; const d = it.i - P.z; if (d > 0 && d < 14 && d < best) { best = d; tx = clamp((it.x - lxP) / T.REACH, -1, 1); } }
    let jump = false, duck = false, hopTo = 0;
    // in a yard: pick the line for the next gate (a wagon never; a watch, a diamond, gems before nothing) and hop to it
    const zz = this.wrapZ(P.z), Y = W.yardAt(tk, zz);
    if (Y && zz >= Y.a - 4 && zz < Y.b - 8 && !P.hop && P.y <= 0) {
      const g = Y.gates.find(q => q.i - P.z > 4 && q.i - P.z < 40);
      if (g) {
        const val = c => ({ W: -100, R: 3, G: 5, T: 8, D: 9, B: 1, '-': 0 }[c] || 0);
        let bl = P.ln, bv = val(g.sp[P.ln + 1]) + 1.5;
        for (const l of [P.ln - 1, P.ln + 1]) if (l >= -1 && l <= 1 && val(g.sp[l + 1]) > bv) { bv = val(g.sp[l + 1]); bl = l; }
        const d = g.i - P.z;
        if (bl !== P.ln && d > 12 && d < 24) { jump = true; hopTo = bl - P.ln; }
      }
    }
    for (const h of tk.haz) {
      if (S.smash[h.id]) continue;
      if (h.x != null && Math.abs(h.x - lxP) > 1.35) continue;
      const d = h.i - P.z, tj = d / Math.max(0.2, P.v);   // frames till the cart is there
      if (h.k === 'rock' || ((h.k === 'fall' || h.k === 'icicle') && S.fl[h.id] != null)) { if (tj > 10 && tj < 14) jump = true; }
      if (h.k === 'gap' || h.k === 'crumble') { const e = (h.i - P.z) / Math.max(0.2, P.v); if (e > 2 && e < 6) jump = true; }
      if (h.k === 'geyser') { if (tj > 15 && tj < 19) jump = true; }
      if ((h.k === 'beam' || h.k === 'bats' || h.k === 'fire') && d > -1 && d < 7) duck = true;
    }
    for (const w of tk.warn) { const d = w.i - P.z; if (d > -w.len && d < 12) tx = w.sd; }
    for (const F of tk.forks) { const d = F.wall - P.z; if (d > 12 && d < 40) tx = -1; }
    o.l = tx < P.lean - 0.2; o.r = tx > P.lean + 0.2;
    if (hopTo) { o.l = hopTo < 0; o.r = hopTo > 0; }
    o.pa = jump && P.y <= 0; o.d = duck;
    o.pu = P.rm >= 100 && Math.abs(tk.C[this.seg(P.z)]) < 0.004;
    o.b = P.tilt > 0.5;
    return o;
  },

  /* ---------------- effects and words ---------------- */
  fx(o) { const S = this.S; if (BB.ahead || !S.fx) return; if (S.fx.length > 220) S.fx.shift(); o.t = 0; S.fx.push(o); },
  stepFx() {
    const S = this.S;
    for (let q = S.fx.length - 1; q >= 0; q--) { const f = S.fx[q]; f.t++; f.x += f.vx || 0; f.y += f.vy || 0; if (f.k === 'chip' || f.k === 'spark') f.vy += 0.3; if (f.t >= f.life) S.fx.splice(q, 1); }
    for (let q = S.msg.length - 1; q >= 0; q--) { const m = S.msg[q]; m.t++; if (m.t > m.life) S.msg.splice(q, 1); }
    if (S.flash > 0) S.flash--;
  },
  // a word on the screen: size 0 small (at y), 1 middle, 2 big
  say(txt, col, size, y) { const S = this.S; if (BB.ahead || !S.msg) return; S.msg = S.msg.filter(m => !(m.size === size && size > 0) && m.txt !== txt); S.msg.push({ txt, col, size, y: y || (size === 2 ? 150 : 190), t: 0, life: size === 2 ? 90 : 70 }); },

  /* ================= draw ================= */
  draw(ctx) {
    const prev = D.use(ctx), S = this.S, m = S.mode;
    A.warm(3);
    try {
      if (m === 'title') this.drawTitle();
      else if (m === 'demo') { const keep = this.S, keepLv = this.lv; this.S = S.inner; this.lv = S.innerLv; try { if (this.S) this.drawRide(ctx, true); } finally { this.S = keep; this.lv = keepLv; } this.drawDemoBadge && this.drawDemoBadge(); }
      else if (m === 'cast') this.drawCast();
      else if (m === 'scores') this.drawScores();
      else if (m === 'select') this.drawSelect();
      else if (m === 'story') this.drawStory();
      else if (m === 'entry') this.drawEntry();
      else if (m === 'continue') this.drawContinue();
      else if (m === 'gameover') this.drawOver();
      else if (m === 'ending') this.drawEnding();
      else {
        this.drawRide(ctx, false);
        if (m === 'intro') this.drawIntro();
        if (m === 'clear') this.drawClear();
        if (m === 'timeup') this.drawTimeUp();
        if (S.tut && this.drawTut) this.drawTut();
      }
    } finally { D.use(prev); }
  },
  // the ride: the shaft in 3D, the cart, the effects, the HUD
  drawRide(ctx, demo) {
    const S = this.S, P = S.P, lv = this.level(), tk = lv.tk, C = S.cam, t = S.t, st = S.stT || 0;
    const air = [];
    for (const h of tk.haz) {
      const dz = h.i - C.z; if (dz < 0 || dz > 200 || S.smash[h.id]) continue;
      const gy = this.gy(h.i);
      if (h.k === 'bats') for (const b of this.bats(h)) air.push({ z: b.z, x: b.x, y: gy + b.y, sp: PR.bat[b.f] });
      else if (h.k === 'fall' || h.k === 'icicle') {
        const q = this.dropAt(h);
        const sp = h.k === 'fall' ? PR.rock(2) : PR.icdrop;
        if (!q) { if (h.k === 'icicle') air.push({ z: h.i, x: 0, y: gy + (tk.CH[Math.floor(h.i)] || 6) + 1.6, sp }); continue; }
        air.push({ z: h.i, x: 0, y: gy + q.y + (h.k === 'icicle' ? (q.landed ? 1.6 : 2.0) : 0), sp });
        if (q.landed && q.age < 30) for (let k = 0; k < 5; k++) air.push({ z: h.i - 0.2, x: (k - 2) * 0.4 * (1 + q.age * 0.05), y: gy + Math.max(0, 0.6 * Math.sin((q.age / 30) * Math.PI) * (1 - k * 0.1)), sp: PR.shard[k % 3] });
      } else if (h.k === 'fire') {
        const d = h.i - P.z; if (d > 24 || d < -8) continue;
        const x = this.fireX(h);
        air.push({ z: h.i, x, y: gy + 1.8 + Math.sin(d * 0.3) * 0.2, sp: PR.fire[(t >> 2) & 1], lit: 1, glow: 1.6, gc: BP.f3, ga: 0.8 });
        for (let k = 1; k < 5; k++) air.push({ z: h.i, x: x + h.sd * k * 0.35, y: gy + 1.8 + Math.sin((d + k) * 0.3) * 0.2, sp: PR.fire[((t >> 2) + k) & 1], lit: 1, sc: 1 - k * 0.17 });
      }
    }
    R.draw(ctx, { tk, cam: C, tex: lv.tex, props: PR, S, t: st + (S.demo ? t : 0), air, head: { z: P.z + 0.6, x: this.cartX(P.z) - tk.OF[this.seg(C.z)] - C.x + P.lean * 0.2 }, flash: (S.flash || 0) * 6 + (P.rushT > 0 ? 18 : 0), geyser: h => this.geyser(h),
      overlay: (g, o) => { this._proj = o.proj; } });
    this.drawCart(ctx);
    this.drawFx(ctx);
    this.drawHud(ctx, demo);
  },
  // a point in the 704×560 buffer → the screen (the roll turns the buffer about the screen's middle)
  toScreen(bx, by) {
    const C = this.S.cam, r = -(C.roll || 0), c = Math.cos(r), s = Math.sin(r), dx = bx - R.CX, dy = by - R.BH / 2;
    return [R.SW / 2 + dx * c - dy * s + (C.shx || 0), R.SH / 2 + dx * s + dy * c + (C.shy || 0)];
  },
  cartPos() {
    const S = this.S, P = S.P, C = S.cam, tk = this.lv.tk;
    const rel = this.cartX(P.z) - tk.OF[this.seg(C.z)];
    // project() places x across from the line at P.z (its shift included): give it only what railX adds to that shift
    const zz = this.wrapZ(P.z), i = Math.floor(zz), o0 = tk.OF[i], o1 = tk.OF[Math.min(tk.N, i + 1)];
    const ofz = Math.abs(o1 - o0) > 1.5 ? o0 : o0 + (o1 - o0) * (zz - i);
    const p = this._proj ? this._proj(P.z, this.cartX(P.z) - ofz, this.gy(P.z)) : null;
    let x = 320 + (rel - C.x) * 110;
    if (p) x = this.toScreen(p.x, p.y)[0];
    const y = 452 - (P.y - (C.y - this.gy(P.z) - T.CAM_UP)) * 70 + (P.fall ? 0 : 0);
    return [x, y];
  },
  drawCart(ctx) {
    const S = this.S, P = S.P, C = S.cam;
    const blinkOff = P.inv > 0 && P.hitT <= 0 && !P.dr && (S.t >> 2) & 1;
    if (blinkOff) return;
    let [x, y] = this.cartPos();
    let pose = '';
    if (P.hitT > 0 || P.dr > 0 || P.fall) pose = 'hurt';
    else if (P.y > 0.05) pose = 'air';
    else if (P.brk > 0) pose = 'brake';
    if (S.mode === 'clear' && S.t > 30) pose = 'cheer';
    const c = A.cart(P.lean, P.duck, P.ph, pose);
    // the tilt (two wheels, derailed), the roll of the picture taken off so she stays upright to the rails
    let rot = -(C.roll || 0) * 0.6 + (P.tilt > 0 ? P.tsd * P.tilt * 0.22 : 0);
    if (P.dr > 0) { const k = Math.min(1, (T.DERAIL_T - P.dr) / 12), back = P.dr < 20 ? P.dr / 20 : 1; rot = P.tsd * 1.15 * k * back; y += 10 * k * back; }
    if (P.fall) { y += P.fall * P.fall * 0.12; rot += P.fall * 0.02; }
    const bob = P.y <= 0 && !P.dr ? Math.round(Math.sin(P.ph * Math.PI * 2 * 3) * (P.v > 0.3 ? 1 : 0)) : 0;
    ctx.imageSmoothingEnabled = false;
    // the shadow on the bed when in the air
    if (P.y > 0.05 && !P.fall) { ctx.globalAlpha = 0.4 * clamp(1 - P.y / 2, 0.2, 1); ctx.fillStyle = BP.ink; ctx.beginPath(); ctx.ellipse(x, 456, 64 * (1 - P.y * 0.15), 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.save(); ctx.translate(Math.round(x), Math.round(y + bob)); ctx.rotate(rot);
    if (P.fall) { ctx.beginPath(); ctx.rect(-200, -400, 400, 400 + Math.max(0, 470 - y)); ctx.clip(); }
    ctx.drawImage(c, -A.CX, -A.CY);
    ctx.restore();
    // the helmet lamp's glow and the lantern
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const hy = y - 166 + P.duck * 34 + bob, hx = x + P.lean * 16;
    ctx.globalAlpha = 0.55; ctx.drawImage(R.glowCv(BP.f5, 64), hx - 22, hy - 22, 44, 44);
    ctx.globalAlpha = 0.45 + 0.1 * Math.sin(S.t * 0.3); ctx.drawImage(R.glowCv(BP.f4, 64), x - 104, y - 112, 44, 44);
    if (P.rushT > 0) { ctx.globalAlpha = 0.5 + 0.2 * Math.sin(S.t * 0.5); ctx.drawImage(R.glowCv(BP.gd3, 64), x - 140, y - 190, 280, 220); }
    ctx.restore();
    this.cartXY = [x, y];
  },
  drawFx(ctx) {
    const S = this.S;
    for (const f of S.fx) {
      const a = 1 - f.t / f.life, x = f.x, y = f.y;
      if (f.k === 'star') { ctx.globalAlpha = a; ctx.fillStyle = f.c; const s = 2 + a * 3; ctx.fillRect(Math.round(x - s / 2), Math.round(y - 0.5), Math.round(s), 1); ctx.fillRect(Math.round(x - 0.5), Math.round(y - s / 2), 1, Math.round(s)); ctx.fillRect(Math.round(x - 1), Math.round(y - 1), 2, 2); }
      else if (f.k === 'spark') { ctx.globalAlpha = Math.min(1, a * 1.5); ctx.fillStyle = f.c; ctx.fillRect(Math.round(x), Math.round(y), 2, 2); ctx.fillRect(Math.round(x - f.vx), Math.round(y - f.vy), 1, 1); }
      else if (f.k === 'chip') { ctx.globalAlpha = Math.min(1, a * 2); ctx.fillStyle = BP.ink; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 5, 5); ctx.fillStyle = f.c; ctx.fillRect(Math.round(x), Math.round(y), 3, 3); }
      else if (f.k === 'streak') { ctx.globalAlpha = a * 0.7; ctx.fillStyle = f.c; const dx = x - 320, dy = y - 200, l = Math.hypot(dx, dy) || 1; for (let q = 0; q < 6; q++) ctx.fillRect(Math.round(x + dx / l * q * 6), Math.round(y + dy / l * q * 6), 2, 2); }
      else if (f.k === 'pts') { ctx.globalAlpha = Math.min(1, a * 2); D.text(f.txt, x, y, f.c, { a: 'c', sh: BP.ink }); }
    }
    ctx.globalAlpha = 1;
    // snow drifting down the glacier's open spans, embers over the magma
    const tk = this.lv && this.lv.tk, P = S.P;
    if (tk && P) {
      const bk = tk.BK[this.seg(P.z)], th = tk.st.key;
      if (th === 'ice' && bk === 'sky') { ctx.fillStyle = BP.ic5; for (let k = 0; k < 70; k++) { const sx = ((k * 97 + S.t * (1 + (k % 3)) * 0.6 + Math.sin(S.t * 0.02 + k) * 20) % 660 + 660) % 660 - 10, sy = ((k * 53 + S.t * (1.6 + (k % 4) * 0.7)) % 500) - 10; ctx.fillRect(Math.round(sx), Math.round(sy), k % 5 ? 2 : 3, k % 5 ? 2 : 3); } }
      if (th === 'magma') { for (let k = 0; k < 26; k++) { const sx = ((k * 131 + Math.sin(S.t * 0.03 + k) * 30) % 640 + 640) % 640, sy = 480 - ((k * 71 + S.t * (0.8 + (k % 3) * 0.5)) % 520); ctx.fillStyle = k % 3 ? BP.f3 : BP.f4; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(S.t * 0.2 + k); ctx.fillRect(Math.round(sx), Math.round(sy), 2, 2); } ctx.globalAlpha = 1; }
    }
  },

  /* ---------------- HUD ---------------- */
  drawHud(ctx, demo) {
    const S = this.S, P = S.P, tk = this.lv.tk, t = S.t;
    if (!P) return;
    // score and hi-score (the training line has its lesson there instead)
    if (!S.tut) {
      D.text('SCORE', 16, 12, BP.gd2, { sh: BP.ink });
      D.text(String(S.score).padStart(8, '0'), 16, 24, BP.white, { s: 2, sh: BP.ink });
      D.text('HI', 520, 12, BP.rb3, { sh: BP.ink }); D.text(String(this.hiScore()).padStart(8, '0'), 536, 12, BP.cream, { sh: BP.ink });
    }
    // the clock: a stick of dynamite whose fuse burns down, the seconds big beside it
    if (!S.tut) {
      const sec = Math.max(0, Math.ceil(S.time / 60)), low = sec <= 10;
      const cx = 320, wob = low ? Math.sin(t * 0.5) * (sec <= 5 ? 2 : 1) : 0;
      this.fuse(ctx, cx - 92, 22, t, Math.min(1, S.time / (60 * 40)), low);
      D.text('TIME', cx + 18, 8, low ? BP.rd2 : BP.gd2, { a: 'c', sh: BP.ink });
      K().big(String(sec).padStart(2, '0'), cx + 18 + wob, 20, { s: 4, fill: low ? [BP.rd3, BP.rd2, BP.rd2, BP.rd1] : [BP.white, BP.gd4, BP.gd3, BP.gd2], ol: BP.ink, ow: 2, sh: BP.ink, sd: 2, a: 'c' });
    }
    // the line: how far, the stations, the forks, the diamonds
    if (!S.tut) {
      const x0 = 200, x1 = 440, y = 66, tot = tk.goal;
      D.rect(x0, y, x1 - x0, 3, BP.ink); D.rect(x0, y + 1, x1 - x0, 1, BP.rk4);
      for (let q = x0; q < x1; q += 6) D.rect(q, y + 3, 3, 1, BP.wd2);
      tk.cps.forEach((cp, k) => { const x = x0 + (x1 - x0) * cp.i / tot; D.rect(x - 2, y - 4, 5, 10, BP.ink); D.rect(x - 1, y - 3, 3, 8, S.cpDone[k] ? BP.em3 : BP.em1); });
      for (const F of tk.forks) { const x = x0 + (x1 - x0) * F.wall / tot; D.rect(x - 1, y - 5, 3, 3, BP.ink); D.rect(x - 3, y - 7, 7, 2, BP.gd2); }
      const px = x0 + (x1 - x0) * clamp(P.z / tot, 0, 1);
      D.rect(px - 5, y - 6, 11, 7, BP.ink); D.rect(px - 4, y - 5, 9, 5, BP.fe3); D.rect(px - 2, y - 9, 5, 4, BP.ys2);
      D.rect(x1 + 2, y - 8, 2, 12, BP.wd3); D.rect(x1 + 4, y - 8, 8, 5, BP.gd3);
    }
    // gems and the chain, bottom left
    {
      const n = S.gemN || 0;
      ctx.drawImage(this.icon('em'), 14, 420);
      D.text(String(n), 42, 424, BP.white, { s: 2, sh: BP.ink });
      if (!S.tut) D.text('/' + S.gemMax, 42 + String(n).length * 16 + 2, 430, BP.cream2, { sh: BP.ink });
      if (!S.tut) { ctx.drawImage(this.icon('dm'), 14, 446); D.text(S.dmN + '/' + tk.dmN, 42, 452, BP.white, { sh: BP.ink }); }
      if (P.chain >= 2) { const mul = Math.min(5, 1 + Math.floor((P.chain - 1) / 5)); D.text('CHAIN ' + P.chain, 16, 400, BP.gd2, { sh: BP.ink }); if (mul > 1) D.text('X' + mul, 104, 396, BP.gd3, { s: 2, sh: BP.ink }); }
    }
    // the speed and the RUSH meter, bottom right
    {
      const x = 486, y = 450, w = 138;
      const v = Math.round(P.v * 100);
      D.text('SPEED', x, y - 34, BP.cream2, { sh: BP.ink }); D.text(String(v).padStart(3, ' '), x + w, y - 40, P.rushT > 0 ? BP.gd3 : BP.white, { s: 2, a: 'r', sh: BP.ink });
      const rdy = P.rm >= 100;
      D.text(P.rushT > 0 ? 'RUSH!!' : 'RUSH', x, y - 12, P.rushT > 0 || (rdy && (t >> 3) & 1) ? BP.gd3 : BP.f3, { sh: BP.ink });
      D.rect(x - 2, y - 2, w + 4, 12, BP.ink); D.rect(x, y, w, 8, BP.f0);
      const f = P.rushT > 0 ? P.rushT / T.RUSH_T : P.rm / 100;
      D.rect(x, y, Math.round(w * f), 8, P.rushT > 0 ? BP.gd3 : rdy ? ((t >> 2) & 1 ? BP.gd3 : BP.f4) : BP.f2); D.rect(x, y, Math.round(w * f), 2, BP.f5);
      for (let k = 1; k < 5; k++) D.rect(x + Math.round(k * w / 5) - 1, y, 1, 8, BP.ink);
      if (rdy && !P.rushT && !demo) D.text('↑ RUSH READY', x + w, y - 12, (t >> 3) & 1 ? BP.gd3 : BP.f4, { a: 'r', sh: BP.ink });
    }
    // the pace note, or at a fork the two signs and the switch, in the same place
    if (!demo && !(S.fork && S.fork.open)) this.drawNote(ctx);
    if (S.fork && S.fork.open && !demo) {
      const F = S.fork, y = this.noteY() + 16, l = F.side < 0;
      const tw = (s) => s.length * 16;
      const sg = F.sign || ['GEMS', 'SAFE'];
      D.rect(150, y - 6, 340, 34, BP.ink); D.rect(152, y - 4, 336, 30, BP.wd1);
      D.text('← ' + sg[0], 170, y + 4, l ? BP.gd3 : BP.wd4, { s: 2, sh: BP.ink });
      D.text(sg[1] + ' →', 470 - tw(sg[1] + ' →') + 16, y + 4, !l ? BP.em3 : BP.wd4, { s: 2, sh: BP.ink });
      D.text('SWITCH', 320, y + 6, BP.cream2, { a: 'c', sh: BP.ink });
      if ((t >> 3) & 1) D.rect(l ? 156 : 480, y - 2, 4, 26, l ? BP.gd3 : BP.em3);
    }
    // Pico, the canary: on the cart's rim, up and calling when something is coming
    if (!demo) this.drawPico(ctx);
    // two wheels
    if (P.tilt > 0.3 && !P.dr) { const a = (t >> 2) & 1; D.text(P.tsd > 0 ? 'LEAN →' : '← LEAN', 320, 236, a ? BP.rd3 : BP.white, { a: 'c', s: 2, sh: BP.ink }); }
    // words
    for (const m of S.msg) {
      const k = m.t / m.life, a = m.t < 6 ? m.t / 6 : k > 0.8 ? (1 - k) / 0.2 : 1, rise = m.size ? 0 : k * 20;
      ctx.globalAlpha = Math.max(0, a);
      if (m.size === 2) { const sc = m.t < 8 ? 3 + (8 - m.t) * 0.4 : 3; K().big(m.txt, 320, m.y - 10, { s: Math.round(sc) + 1, fill: [BP.white, BP.gd4, BP.gd3, BP.gd2], ol: BP.ink, ow: 2, sh: BP.ink, sd: 2, a: 'c', ital: 3 }); }
      else D.text(m.txt, 320, m.y - rise, m.col, { a: 'c', s: m.size === 1 ? 2 : 1, sh: BP.ink });
      ctx.globalAlpha = 1;
    }
  },
  icon(k) {
    const IC = this._ic || (this._ic = {}); if (IC[k]) return IC[k];
    const c = A.cv(24, 24), g = c.getContext('2d'); A.gem(g, 12, 12, k === 'dm' ? 9 : 8, k, k === 'dm' ? 'round' : '');
    return IC[k] = A.toCanvas(A.finish(c, A.ALL, BP.ink, 1, false), 24, 24);
  },
  // the clock's picture: a stick of dynamite, its fuse burning toward it (f: what is left of a full 40 s)
  fuse(ctx, x, y, t, f, low) {
    const c = this._dyn || (this._dyn = (() => {
      const cv = A.cv(30, 40), g = cv.getContext('2d');
      A.H.rect(g, 6, 8, 18, 30, 'rd1'); A.H.rect(g, 8, 8, 6, 30, 'rd2'); A.H.rect(g, 6, 14, 18, 3, 'cream2'); A.H.rect(g, 6, 30, 18, 3, 'cream2'); A.H.rect(g, 6, 8, 18, 3, 'rd0');
      return A.toCanvas(A.finish(cv, A.ALL, BP.ink, 1, false), 30, 40);
    })());
    ctx.drawImage(c, x + 56, y - 14);
    // the fuse: a rope curling left, burnt back to f
    const len = 52, pts = [];
    for (let q = 0; q <= len; q++) pts.push([x + 70 - q, y - 12 + Math.sin(q * 0.25) * 3 - q * 0.05]);
    const n = Math.max(1, Math.round(len * clamp(f, 0, 1)));
    ctx.fillStyle = BP.ink; for (let q = 0; q < n; q++) ctx.fillRect(Math.round(pts[q][0]) - 1, Math.round(pts[q][1]) - 1, 3, 3);
    ctx.fillStyle = BP.wd4; for (let q = 0; q < n; q++) ctx.fillRect(Math.round(pts[q][0]), Math.round(pts[q][1]), 1, 1);
    const [ex, ey] = pts[n - 1];
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.8 + 0.2 * Math.sin(t * 0.7); ctx.drawImage(R.glowCv(low ? BP.rd3 : BP.f4, 64), ex - 12, ey - 12, 24, 24); ctx.restore();
    for (let k = 0; k < 5; k++) { const a = t * 0.9 + k * 1.3, r = 2 + ((t + k * 3) % 6); ctx.fillStyle = k & 1 ? BP.f5 : BP.f3; ctx.fillRect(Math.round(ex + Math.cos(a) * r), Math.round(ey + Math.sin(a) * r - 1), 1 + (k & 1), 1 + (k & 1)); }
  },
  noteY() { return this.S.tut && this.tutPanelH ? 6 + this.tutPanelH() + 12 : 78; },
  drawNote(ctx) {
    const S = this.S, t = S.t, n = this.noteNow(); if (!n) { this._note = null; return; }
    // a new call slides in
    if (!this._note || this._note.k !== n.k || this._note.w !== n.w) this._note = { k: n.k, w: n.w, t0: t };
    const age = t - this._note.t0, near = n.d < 12;
    const col = { jump: BP.gd3, gap: BP.rd3, duck: BP.cr4, bats: BP.vi3, fire: BP.f4, wagon: BP.rd3, left: BP.f4, right: BP.f4, yard: BP.em3 }[n.k] || BP.cream;
    const tw = n.w.length * 16, w = Math.max(196, 60 + tw + 20), h = n.sub ? 58 : 48, x = Math.round(320 - w / 2), y = this.noteY() - Math.max(0, 10 - age * 2);
    ctx.globalAlpha = Math.min(1, age / 5);
    D.rect(x - 3, y - 3, w + 6, h + 6, BP.ink);
    D.rect(x, y, w, h, near && (t >> 2) & 1 ? BP.rd0 : BP.ink2 || BP.ink);
    D.rect(x, y, w, 2, col); D.rect(x, y + h - 2, w, 2, col); D.rect(x, y, 2, h, col); D.rect(x + w - 2, y, 2, h, col);
    ctx.drawImage(this.noteIcon(n.k, n.dirs), x + 8, y + 6);
    D.text(n.w, x + 60, y + 10, near && (t >> 2) & 1 ? BP.white : col, { s: 2, sh: BP.ink });
    if (n.sub) D.text(n.sub, x + 60, y + 32, BP.cream2, { sh: BP.ink });
    // how near: a bar that fills as it comes
    const f = clamp(1 - n.d / n.far, 0, 1), bw = w - 70;
    D.rect(x + 60, y + h - 9, bw, 4, BP.ink); D.rect(x + 60, y + h - 9, Math.round(bw * f), 4, col);
    ctx.globalAlpha = 1;
  },
  // the note's picture, 44×36: an arrow for what to do over the thing it is for
  noteIcon(k, dirs) {
    const key = k + (dirs ? dirs.join('') : ''), IC = this._nic || (this._nic = {}); if (IC[key]) return IC[key];
    const c = A.cv(44, 36), g = c.getContext('2d'), H = A.H;
    const arrowUp = (cx, y0, y1, cc) => { H.rect(g, cx - 3, y1, 6, y0 - y1, cc); H.poly(g, [cx - 9, y1 + 2, cx + 9, y1 + 2, cx, y1 - 8], cc); };
    const arrowDown = (cx, y0, y1, cc) => { H.rect(g, cx - 3, y0, 6, y1 - y0, cc); H.poly(g, [cx - 9, y1 - 2, cx + 9, y1 - 2, cx, y1 + 8], cc); };
    if (k === 'jump') { H.blob(g, 22, 31, 14, 6, 'rk3', A.rndOf(5), 9, 0.3); H.blob(g, 20, 30, 8, 3, 'rk4', A.rndOf(6), 8, 0.3); g.beginPath(); g.moveTo(6, 30); g.quadraticCurveTo(22, -2, 36, 22); g.strokeStyle = BP.gd3; g.lineWidth = 4; g.stroke(); H.poly(g, [30, 20, 42, 18, 36, 30], 'gd3'); }
    else if (k === 'gap') { for (const x0 of [2, 30]) { H.rect(g, x0, 28, 12, 4, 'fe3'); H.rect(g, x0, 31, 12, 2, 'wd2'); } H.rect(g, 15, 26, 14, 10, 'ink'); g.beginPath(); g.moveTo(5, 25); g.quadraticCurveTo(22, -4, 39, 23); g.strokeStyle = BP.rd3; g.lineWidth = 4; g.stroke(); H.poly(g, [33, 21, 44, 18, 39, 30], 'rd3'); }
    else if (k === 'duck' || k === 'fire' || k === 'bats') {
      if (k === 'duck') { H.rect(g, 2, 2, 40, 8, 'gd2'); for (let x = 4; x < 40; x += 8) H.poly(g, [x, 2, x + 4, 2, x + 1, 10, x - 3, 10], 'ink'); }
      else if (k === 'bats') { for (const [bx, by] of [[12, 7], [30, 5]]) { H.poly(g, [bx - 9, by - 3, bx - 3, by, bx, by - 3, bx + 3, by, bx + 9, by - 3, bx + 6, by + 4, bx, by + 2, bx - 6, by + 4], 'vi2'); H.rect(g, bx - 2, by - 1, 1, 1, 'gd4'); H.rect(g, bx + 1, by - 1, 1, 1, 'gd4'); } }
      else { H.ell(g, 22, 7, 12, 6, 'f2'); H.ell(g, 20, 6, 7, 4, 'f4'); }
      arrowDown(22, 14, 26, 'cr4');
    }
    else if (k === 'left' || k === 'right') {
      const sd = k === 'right' ? 1 : -1; g.save(); if (sd < 0) { g.translate(44, 0); g.scale(-1, 1); }
      g.beginPath(); g.moveTo(10, 34); g.lineTo(10, 18); g.quadraticCurveTo(10, 8, 22, 8); g.lineTo(30, 8); g.strokeStyle = BP.f4; g.lineWidth = 7; g.stroke(); H.poly(g, [28, 0, 42, 8, 28, 16], 'f4'); g.restore();
    }
    else if (k === 'wagon') {
      H.rect(g, 14, 14, 16, 14, 'fe2'); H.rect(g, 14, 14, 16, 3, 'fe4'); H.rect(g, 16, 20, 12, 4, 'rd2'); H.ell(g, 17, 30, 3, 3, 'fe0'); H.ell(g, 27, 30, 3, 3, 'fe0'); H.blob(g, 22, 13, 8, 4, 'rk3', A.rndOf(9), 8, 0.3);
      for (const sd of (dirs && dirs.length ? dirs : [-1, 1])) { g.save(); if (sd < 0) { g.translate(44, 0); g.scale(-1, 1); } H.rect(g, 33, 6, 5, 4, 'em3'); H.poly(g, [36, 1, 44, 8, 36, 15], 'em3'); g.restore(); }
    }
    else if (k === 'yard') { for (const x0 of [6, 22, 38]) { H.rect(g, x0 - 4, 4, 2, 30, 'fe4'); H.rect(g, x0 + 2, 4, 2, 30, 'fe4'); for (let y = 6; y < 34; y += 6) H.rect(g, x0 - 5, y, 10, 2, 'wd3'); } g.beginPath(); g.moveTo(8, 22); g.quadraticCurveTo(15, 4, 22, 14); g.strokeStyle = BP.em3; g.lineWidth = 3; g.stroke(); H.poly(g, [18, 12, 26, 10, 22, 19], 'em3'); }
    return IC[key] = A.toCanvas(A.finish(c, A.ALL, BP.ink, 1, false), 44, 36);
  },
  drawPico(ctx) {
    const S = this.S, P = S.P, t = S.t;
    const h = this.noteNow();
    const cp = this.cartXY || [320, 452];
    let bx = cp[0] + 46 + P.lean * 12, by = cp[1] - 150 + P.duck * 30, pose = '';
    // up and flapping while a call is near (the call itself is the sign at the top)
    if (h && h.d < 40) { by -= 70 * clamp((40 - h.d) / 12, 0, 1); pose = (t >> 3) & 1 ? 'flap' : 'sing'; }
    else if (P.hitT > 0 || P.dr > 0) { by -= 30 + Math.sin(t * 0.4) * 10; pose = 'flap'; }
    else if (P.y > 0.05) { by -= 10; pose = 'flap'; }
    const c = A.bird(pose, (t >> 2) & 1);
    ctx.drawImage(c, Math.round(bx - 20), Math.round(by - 30 + (pose ? Math.sin(t * 0.3) * 3 : 0)));
  },
};
window.CartGame = G;
BB.add(G);
})();
