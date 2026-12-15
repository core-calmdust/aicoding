/* PANCAKE TOWER (パンケーキ・タワー) — BITBOX, a 640×480 pseudo-3D catching game. claude/bitbox-pancake-spec.md is the spec.
   Pom, the roller-skating waitress of Café Fluffy, carries a plate over her head. Bruno the bear chef flips pancakes
   across the room, Coco the squirrel tosses the toppings, and Pom skates under them to stack a tower for each
   customer's order — then serves it (B). The taller it grows the more it sways: move under the lean to right it,
   and pour syrup (A) to glue it still. Burnt pancakes and the Baron's junk knock the top off; a tower that leans too
   far falls (a heart), and so does a customer who waits too long. Five places, the last order of the fifth is the
   King's GRAND TOWER while the Baron's machine throws everything it has.
   Everything the game plays is in this.S (saves, run-ahead); the place's pictures are made from S.si (scene.js).
   Files: art.js · chars.js (the cast) · scene.js (the 3D picture) · places.js (the five places) · game.js (this:
   rules, sway, HUD) · screens.js · select.js · tut.js · music.js · i18n.js · jpfont.js · cab/. */
(function () {
'use strict';
const { D, IN } = BB;
const A = window.PancakeArt, C = window.PancakeChars, SC = window.PancakeScene, PL = window.PancakePlaces, { PP } = A;
const SW = 640, SH = 480, RECKEY = 'pancake', POMU = 86;
const K = () => window.BBCard;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const { POS } = PL;

/* ---------------- tuning (claude/bitbox-pancake-spec.md §3) ---------------- */
const T = {
  XMAX: 4.5, ZLO: -1.1, ZHI: 1.6,          // where Pom can skate
  ACC: 0.0065, VMAX: 0.092, FRIC: 0.90,     // skates: the push, the top speed, the roll-out when let go (a frame)
  ZACC: 0.005, ZVMAX: 0.06,
  HAND: 1.78,                               // the plate's height (units)
  R: 0.62,                                  // a pancake's radius (units)
  CATCH: 1.45, PERF: 0.27,                  // caught within R·CATCH of the top's middle; PERFECT within PERF
  C: 0.075, FIX: 2.0, LIM: 1.15,           // the lean: how skating tips the top back (C), how much faster skating toward the lean rights it, the lean that topples it
  KC: 0.22,                                 // an off-middle catch tips the top by KC a unit off
  SYR_COST: 50, SYR_T: 150, SYR_GAIN: 0.012, // syrup: a pour costs half the bottle and glues the tower for SYR_T frames
  D0: 6.0, FR: 270, FY: 330,                // the camera: nearest distance, the tower's height on the screen, the feet's row
};
const MODES = {
  easy: { pace: 0.86, pat: 1.3, lean: 0.75, catch: 1.65, perf: 0.34, cont: 3, hearts: 2 },
  normal: { pace: 1.0, pat: 1.0, lean: 1.0, catch: 1.45, perf: 0.27, cont: 3, hearts: 0 },
  arcade: { pace: 1.06, pat: 0.92, lean: 1.08, catch: 1.38, perf: 0.25, cont: 0, hearts: 0 },
};
const PANCAKE = { plain: 1, choco: 1, matcha: 1, golden: 1 };
const TOPPING = { berry: 1, blue: 1, banana: 1, cream: 1 };
const JUNK = { boot: 1, fish: 1, can: 1 };
const SPECIES = ['cat', 'rabbit', 'dog', 'frog', 'sheep', 'owl', 'fox', 'panda'];
// points
const PTS = { catch: 100, perfect: 250, topping: 300, golden: 5000, layer: 500, extra: 1000, top: 300, perf: 200, pat: 50 };

// the deterministic dice of a run (S.rs): throws and customers come from it, so a save and the run-ahead replay the same
const rnd = S => { S.rs = (Math.imul(S.rs >>> 0, 1103515245) + 12345) >>> 0; return (S.rs >>> 8) / 16777216; };
const pickW = (S, w) => { let tot = 0; for (const k in w) tot += w[k]; let r = rnd(S) * tot; for (const k in w) { r -= w[k]; if (r <= 0) return k; } return Object.keys(w)[0]; };

const G = {
  id: 'pancake', name: 'PANCAKE TOWER', screen: 'yoko', w: SW, h: SH, color: '#e4649c',
  T, MODES, PTS, POMU,
  glow: 0.35,
  i18n: window.PancakeI18n || {},
  music: window.PancakeMusic,
  padLabels: { a: 'ptSyrup', b: 'ptServe' },
  get cab() { return window.PANCAKE_CAB || null; },
  logoAt: [320, 120],
  S: null,
  resumeSong(S) { if (!S) return 'title'; if (S.tut) return 'train'; if (S.boss && S.boss.on) return 'boss'; return SC.STAGES[S.si || 0].music; },
  saveLabel(S) { return 'STAGE ' + ((S.si || 0) + 1); },
  howKeys(touch) {
    return touch ? [['✚', 'ptMove'], ['A', 'ptSyrup'], ['B', 'ptServe']]
      : [['← → / A D', 'ptMove'], ['Z / Space', 'ptSyrup'], ['X / Shift', 'ptServe']];
  },
  boot() { this.S = this.attractState(); },
  attractState() { return { mode: 'title', t: 0 }; },
  playing() { const m = this.S && this.S.mode; return !!m && !['title', 'cast', 'scores', 'demo', 'howto'].includes(m); },
  canSave() { const m = this.S && this.S.mode; return !this.S.tut && !this.S.demo && (m === 'play' || m === 'intro'); },
  snapshot() { return JSON.parse(JSON.stringify(this.S)); },
  restore(S) { this.S = S; this.place(); },

  /* ---------------- records ---------------- */
  boardKey(gm) { return RECKEY + (gm && gm !== 'normal' ? '-' + gm : ''); },
  scores(gm) {
    const r = BB.load();
    return (r.scores && r.scores[this.boardKey(gm)]) || [['POM', 300000], ['BRU', 240000], ['COC', 190000], ['KNG', 150000], ['MAP', 110000], ['BTR', 80000], ['JAM', 60000], ['BIT', 40000], ['BOX', 25000], ['FLF', 10000]].map(([n, s]) => ({ n, s }));
  },
  hiScore() { const S = this.S; return Math.max((this.scores(S && S.gm || 'normal')[0] || { s: 0 }).s, (S && S.score) || 0); },

  /* ---------------- a new run ---------------- */
  selectMode() { const r = BB.load(), g = r.gm && r.gm[RECKEY]; this.S = { mode: 'select', t: 0, sel: Math.max(0, ['easy', 'normal', 'arcade'].indexOf(g)) }; if (['easy', 'normal', 'arcade'].indexOf(g) < 0) this.S.sel = 1; },
  // the DEBUG MENU (js/debug.js, F3 in a build still being made): any place; the ending
  dbg: {
    stages() { return SC.STAGES.map(s => s.name); }, inv: false,
    jump(i) { const S = this.S; S.tut = null; S.si = i; this.startStage(true); },
    extra: [{ l: 'ENDING', run(o) { this.newGame(o.mode); const S = this.S; S.si = SC.STAGES.length - 1; this.startStage(true); S.mode = 'ending'; S.t = 0; Chip.stop(); Chip.play('ending'); } }],
  },
  newGame(gm) {
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    const M = MODES[gm] || MODES.normal;
    this.S = { mode: 'story', t: 0, gm, si: 0, score: 0, cont: M.cont, conts: 0, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), lives: 3, nextLife: 1 };
    BB.dipRun(this.S, this.id);
    this.S.lives = (this.S.lv0 || 3) + M.hearts;
    this.S.rs = this.S.seed;
    if (this.S.cont > 0 && !this.S.contAll && BB.dip(this.id).cont === 0) this.S.cont = M.cont;
    Chip.play('story');
  },
  M() { return MODES[this.S.gm] || MODES.normal; },
  rand() { return rnd(this.S); },
  st() { const S = this.S; return S.tut ? SC.TRAIN : SC.STAGES[S.si || 0]; },
  place() { const S = this.S; return SC.build(S.si || 0, !!S.tut); },
  // a stage starts (or starts again after a continue)
  startStage(again) {
    const S = this.S, st = this.st();
    S.mode = 'intro'; S.t = 0;
    S.P = { x: 0, z: 0, vx: 0, vz: 0, ax: 0, lean: 0, leg: 0, legT: 0, pose: '', poseT: 0 };
    S.T = { L: [], u: 0, w: 0, glue: 0, slip: 0, stick: 0 };
    S.items = []; S.fall = []; S.splat = []; S.fx = []; S.msg = []; S.pops = [];
    S.syrup = again ? 100 : Math.max(S.syrup || 0, 100); S.combo = 0; S.perfN = 0;
    S.next = 150; S.land = []; S.dbl = 0;
    S.bru = { pose: 'idle', t: 0 }; S.coco = { pose: 'idle', t: 0 }; S.bar = { st: 'hide', t: 0, at: 0 }; S.boss = null;
    S.wind = { v: 0, to: 0, t: 0 };
    S.srv = null; S.oi = 0; S.served = 0;
    S.tally = { catch: 0, perf: 0, drop: 0, maxH: 0, served: 0, tips: 0, top: 0, fell: 0 };
    // the two tables: the customer of the first order and the one waiting after them
    S.tab = [this.newCust(0), this.newCust(1)];
    this.order(0, true);
    S.cam = { x: 0, y: T.FY * T.D0 / SC.F, z: -T.D0, D: T.D0 };
    this.place();
    Chip.stop(); Chip.play('intro');
  },
  newCust(side) { const S = this.S; return { sp: SPECIES[Math.floor(rnd(S) * SPECIES.length)], c: Math.floor(rnd(S) * 8), mood: 'wait', st: 'in', t: 0, side }; },
  // order i of the stage: its customer sits at the table (i & 1); the patience runs while it is the order being made
  order(i, first) {
    const S = this.S, st = this.st(), M = this.M();
    S.oi = i;
    const need = st.orders[i], pat = Math.round(st.pat[i] * 60 * M.pat * (S.tut ? 1 : 1 / BB.rk(S, 0.05)));
    S.O = { need, pat, pat0: pat, side: i & 1, grand: !!(st.boss && i === st.orders.length - 1), hurry: 0 };
    if (S.tab[S.O.side].st !== 'in') S.tab[S.O.side] = this.newCust(S.O.side);
    if (S.O.grand) S.tab[S.O.side] = { sp: 'king', c: 0, mood: 'wait', st: 'in', t: 0, side: S.O.side, king: 1 };
    if (!first) { this.say('ORDER ' + (i + 1) + ' : ' + need + ' HIGH', PP.wh2, 1, 150); Chip.sfx('bell'); }
    if (S.O.grand && !first) this.startBoss();
  },
  startBoss() {
    const S = this.S;
    S.boss = { on: 1, t: 0, x: -7.5, z: 16.5, shot: 0, heat: 0 };
    this.say('WARNING!', PP.rd3, 2, 140);
    Chip.stop(); Chip.play('boss'); Chip.sfx('alarm');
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
      case 'down': return this.stepDown();
      case 'continue': return this.stepContinue();
      case 'gameover': if (S.t > 660 || (S.t > 70 && (IN.p('a') || IN.p('st') || IN.p('b')))) this.afterGame(); return;
      case 'ending': return this.stepEnding();
      case 'entry': return this.stepEntry();
    }
  },
  stepStory() {
    const S = this.S;
    if ((S.t > 30 && IN.p('st')) || S.t > (this.storyLen ? this.storyLen() : 1500)) { this.startStage(false); if (this.onStart) this.onStart(); }
    else if (this.stepStoryPage) this.stepStoryPage();
  },
  stepIntro() {
    const S = this.S;
    this.move(true); this.stepWorld(true);
    if (this.introSfx) this.introSfx(S.t);
    if (S.t >= 210 || (S.t > 60 && (IN.p('a') || IN.p('st')))) {
      S.mode = 'play'; S.t = 0; S.next = 40;
      Chip.play(this.resumeSong(S)); Chip.sfx('go'); this.say('OPEN!', PP.gd3, 2);
      if (S.O.grand) this.startBoss();
    }
  },
  stepPlay() {
    const S = this.S;
    this.move(false);
    this.stepWorld(false);
    if (S.mode !== 'play') return;
    // the order's patience
    if (!S.tut && S.O && !S.srv) {
      S.O.pat--;
      const sec = Math.ceil(S.O.pat / 60);
      if (S.O.pat < S.O.pat0 * 0.25 && sec !== S.O.tick) { S.O.tick = sec; Chip.sfx('tick'); }
      if (S.O.pat <= 0) this.walkOut();
    }
    if (S.tut && this.stepTut) this.stepTut();
  },

  /* ---------------- Pom on her skates ---------------- */
  move(hold) {
    const S = this.S, P = S.P, M = this.M(), demo = S.demo, ai = demo || S.pilot ? this.autopilot() : null;
    const h = k => ai ? !!ai[k] : IN.h(k), p = k => ai ? !!ai['p' + k] : IN.p(k);
    const stun = P.pose === 'oops' || P.pose === 'hurt';
    // she skates across only (the row she skates on is fixed: the things land on it, read by their shadows)
    let sx = (h('r') ? 1 : 0) - (h('l') ? 1 : 0), sz = 0;
    // a pad's stick pushes by how far it is pushed (a light push glides slowly: the tower likes that)
    if (!ai && IN.stick1) { const [ax, ay] = IN.stick1; if (Math.abs(ax) > 0.16) sx = Math.sign(ax) * Math.min(1, (Math.abs(ax) - 0.16) / 0.7); }
    if (hold || stun) { sx *= hold ? 0 : 0.3; sz *= hold ? 0 : 0.3; }
    const vx0 = P.vx;
    // the push: toward the stick's speed, faster to stop than to start (the skates bite when turned)
    const tx = sx * T.VMAX, acc = (Math.sign(tx - P.vx) !== Math.sign(P.vx) && P.vx !== 0 ? 1.25 : 1) * T.ACC * (Math.abs(sx) || 1);
    if (sx) P.vx += clamp(tx - P.vx, -acc, acc);
    else P.vx *= T.FRIC;
    if (sz) P.vz += clamp(sz * T.ZVMAX - P.vz, -T.ZACC, T.ZACC); else P.vz *= T.FRIC;
    P.x += P.vx; P.z += P.vz;
    if (Math.abs(P.x) > T.XMAX) { P.x = Math.sign(P.x) * T.XMAX; P.vx = 0; }
    if (P.z < T.ZLO) { P.z = T.ZLO; P.vz = 0; } if (P.z > T.ZHI) { P.z = T.ZHI; P.vz = 0; }
    P.ax = P.vx - vx0;
    P.lean += (clamp(P.vx / T.VMAX, -1, 1) - P.lean) * 0.15;
    if (Math.abs(P.vx) > 0.02 || Math.abs(P.vz) > 0.02) { P.legT += Math.abs(P.vx) + Math.abs(P.vz); if (P.legT > 0.55) { P.legT = 0; P.leg = (P.leg + 1) & 3; if (P.leg & 1) Chip.sfx('skate'); } } else P.leg = 0;
    if (P.poseT > 0 && --P.poseT === 0) P.pose = '';
    if (hold || stun) return;
    // A: the syrup. B: serve
    if (p('a')) this.pour();
    if (p('b')) this.serve();
  },
  pour() {
    const S = this.S, TT = S.T;
    if (TT.glue > 0) return;
    if (S.syrup < T.SYR_COST) { Chip.sfx('empty'); this.say('NO SYRUP', PP.sy3, 0, 300); return; }
    if (!TT.L.length) { Chip.sfx('empty'); return; }
    S.syrup -= T.SYR_COST; TT.glue = T.SYR_T; TT.pours = (TT.pours || 0) + 1; S.pours = (S.pours || 0) + 1;
    TT.L.push({ k: 'syrup', dx: this.topDx(), dz: 0 });
    Chip.sfx('pour'); this.say('SYRUP!', PP.sy4, 0, 300);
  },
  serve() {
    const S = this.S, O = S.O, n = this.height();
    if (S.srv || !O) return;
    if (S.tut && this.tutCanServe && !this.tutCanServe()) { Chip.sfx('empty'); return; }
    if (n < O.need) { Chip.sfx('empty'); this.say(n ? 'NOT YET! ' + n + '/' + O.need : 'THE PLATE IS EMPTY', PP.wh2, 0, 300); return; }
    // the tower slides off the plate to the customer's table: score it now, show it on the way
    const L = S.T.L, tops = L.filter(l => TOPPING[l.k]).length, perf = L.filter(l => l.pf).length, extra = Math.max(0, n - O.need);
    const patS = Math.ceil(O.pat / 60);
    const pts = n * PTS.layer + extra * PTS.extra + tops * PTS.top + perf * PTS.perf + (S.tut ? 0 : patS * PTS.pat);
    const golden = L.some(l => l.k === 'golden');
    S.score += pts; S.tally.served++; S.tally.tips += pts;
    S.srv = { t: 0, L: L.map(l => Object.assign({}, l)), x0: S.P.x, z0: S.P.z, u: S.T.u, side: O.side, pts, n, extra, tops, perf, golden, grand: O.grand };
    S.T = { L: [], u: 0, w: 0, glue: 0, slip: 0, stick: 0 };
    S.served++;
    S.P.pose = 'serve'; S.P.poseT = 24;
    Chip.sfx('serve');
    this.say(O.grand ? 'GRAND TOWER!' : extra >= 3 ? 'TOWERING!' : 'SERVED!', PP.gd3, 2, 170);
    this.pop('+' + pts, 320, 214, PP.gd4);
    this.extend();
    S.O = null;
  },
  // how tall (pancakes only: the toppings are on them)
  height() { let n = 0; for (const l of this.S.T.L) if (PANCAKE[l.k]) n++; return n; },
  // the tower's height in units and the top's middle (dx from the plate's middle, with the sway)
  stackH() { let h = 0; for (const l of this.S.T.L) h += (A.LAYER[l.k] || A.LAYER.plain).th; return h; },
  // the plate's middle from Pom's feet (her hand moves with her lean; POMU: her picture's dots a unit)
  hx() { return (6 + this.S.P.lean * 24.8) / POMU; },
  topDx() { const L = this.S.T.L; return L.length ? L[L.length - 1].dx : 0; },
  leanK() { return this.S.T.u / T.LIM; },

  /* ---------------- the world each frame: throws, flights, the sway, the customers ---------------- */
  stepWorld(intro) {
    const S = this.S, st = this.st(), M = this.M();
    this.camera();
    this.stepCast();
    if (!intro && S.mode === 'play') this.scheduler();
    this.stepItems();
    this.sway();
    this.stepServe();
    this.stepFx();
    if (st.wind && !S.tut) this.stepWind();
    if (S.boss && S.boss.on) this.stepBoss();
  },
  camera() {
    const S = this.S, P = S.P, C0 = S.cam, top = T.HAND + this.stackH() + 0.7;
    const tD = Math.max(T.D0, SC.F * top / T.FR);
    C0.D += (tD - C0.D) * 0.035;
    C0.z = P.z - C0.D; C0.y = T.FY * C0.D / SC.F;
    C0.x += (clamp(P.x * 0.55, -3, 3) - C0.x) * 0.08;
    if (S.shake > 0) S.shake--;
  },
  // when Bruno, Coco and the Baron throw: the stage's pace, a fair place to land, never a junk landing on a catch
  scheduler() {
    const S = this.S, st = this.st(), M = this.M(), P = S.P;
    if (S.srv && S.srv.t < 20) return;
    if (S.tut && this.tutThrow) { this.tutThrow(); return; }
    if (--S.next > 0) return;
    const pace = M.pace * BB.rk(S, 0.07) * (S.boss && S.boss.on ? 1.12 : 1);
    S.next = Math.round(st.gap / pace * (0.82 + rnd(S) * 0.36));
    const fly = Math.round(st.fly / Math.sqrt(pace));
    // what: a bad one now and then (more when the Baron is about), else from the mix
    let k, from;
    const badP = st.bad * (S.gm === 'easy' ? 0.7 : 1) + (S.boss && S.boss.on ? 0.06 : 0);
    if (S.t > 240 && rnd(S) < badP) {
      if (st.baron && rnd(S) < 0.6 && S.bar.st === 'hide') { this.baronThrow(fly); return; }
      k = 'burnt'; from = 'bruno';
    } else {
      k = pickW(S, st.mix); from = PANCAKE[k] ? 'bruno' : 'coco';
    }
    this.launch(k, from, fly);
    // a double: a second one a moment later, landing on the other side
    if (rnd(S) < st.dbl && !S.tut) S.dbl = 20;
  },
  // pick the landing spot: within reach of where Pom is, not on top of another landing
  target(bad) {
    const S = this.S, P = S.P, st = this.st();
    let reach = st.reach * (S.gm === 'easy' ? 0.85 : 1);
    let x, tries = 0;
    do {
      // near a wall the bad one lands on the wall side, so the way out (toward the middle) stays open
      if (bad && Math.abs(P.x) > T.XMAX - 1.2) x = P.x + Math.sign(P.x) * rnd(S) * 0.8;
      else x = bad ? P.x + (rnd(S) - 0.5) * 1.6 : P.x + (rnd(S) * 2 - 1) * reach;
      if (!bad && Math.abs(x - P.x) < 0.6) x = P.x + Math.sign(x - P.x || 1) * (0.6 + rnd(S) * 0.4);
      x = clamp(x, -T.XMAX + 0.3, T.XMAX - 0.3);
    } while (++tries < 6 && S.items.some(it => !it.out && Math.abs(it.tx - x) < (bad || it.bad ? 1.8 : 0.5) && Math.abs(it.T - it.t - 90) < 40));
    return [x, P.z];
  },
  launch(k, from, fly, at) {
    const S = this.S, P = S.P, bad = k === 'burnt' || !!JUNK[k];
    const [tx, tz] = at || this.target(bad);
    let x0, y0, z0;
    if (from === 'bruno') { x0 = POS.bruno[0] + (S.si === 2 ? 1.6 : 0.4); y0 = 2.3; z0 = POS.bruno[1] - 0.6; S.bru = { pose: 'wind', t: 0 }; }
    else if (from === 'coco') { x0 = POS.coco[0] + 0.3; y0 = 2.0; z0 = POS.coco[1]; S.coco = { pose: 'throw', t: 0 }; }
    else if (from === 'baron') { const b = POS.baron[S.bar.at]; x0 = b[0]; y0 = 3.0; z0 = b[1]; }
    else { x0 = S.boss.x + 1; y0 = 4.4; z0 = S.boss.z - 1; }
    const y1 = T.HAND + this.stackH() + 0.1;
    // a parabola from the hand to the landing, its top well over both ends: g per throw so it takes `fly` frames
    const apex = Math.max(y0, y1) + 2.6 + (from === 'boss' ? 1 : 0), h0 = apex - y0, h1 = apex - y1;
    const g = ((Math.sqrt(2 * h0) + Math.sqrt(2 * h1)) / fly) ** 2, vy = Math.sqrt(2 * g * h0);
    const it = { k, bad, from, x0, y0, z0, tx, tz, x: x0, y: y0, z: z0, py: y0, vy, g, t: 0, T: fly, spin: rnd(S) * 8, sv: 0.18 + rnd(S) * 0.12, out: 0 };
    S.items.push(it);
    Chip.sfx(from === 'bruno' ? (S.si === 2 ? 'cannon' : 'flip') : bad ? 'throwBad' : 'toss');
    if (bad && from === 'bruno') this.fx({ k: 'smoke', w: 1, x: x0, y: y0 + 0.3, z: z0, life: 40 });
    return it;
  },
  baronThrow(fly) {
    const S = this.S; S.bar = { st: 'up', t: 0, at: rnd(S) < 0.5 ? 0 : 1, fly, k: ['boot', 'fish', 'can'][Math.floor(rnd(S) * 3)] };
    Chip.sfx('baron');
  },
  stepCast() {
    const S = this.S;
    if (S.bru.pose !== 'idle' && ++S.bru.t > (S.bru.pose === 'wind' ? 8 : 18)) S.bru = S.bru.pose === 'wind' ? { pose: 'flip', t: 0 } : { pose: 'idle', t: 0 };
    if (S.coco.pose !== 'idle' && ++S.coco.t > 16) S.coco = { pose: 'idle', t: 0 };
    const b = S.bar; b.t++;
    if (b.st === 'up' && b.t > 34) { b.st = 'throw'; b.t = 0; this.launch(b.k, 'baron', b.fly); }
    else if (b.st === 'throw' && b.t > 26) { b.st = 'laugh'; b.t = 0; }
    else if (b.st === 'laugh' && b.t > 30) { b.st = 'down'; b.t = 0; }
    else if (b.st === 'down' && b.t > 14) { b.st = 'hide'; b.t = 0; }
    if (S.dbl > 0 && --S.dbl === 0 && S.mode === 'play') this.launch(pickW(S, this.st().mix), 'bruno', Math.round(this.st().fly / Math.sqrt(this.M().pace)));
    for (const c of S.tab) { c.t++; if (c.st === 'eat' && c.t > 110) { c.st = 'out'; c.t = 0; c.mood = 'happy'; } if (c.st === 'out' && c.t > 30) Object.assign(c, this.newCust(c.side), { st: 'in', t: 0 }); if (c.st === 'mad' && c.t > 50) Object.assign(c, this.newCust(c.side), { st: 'in', t: 0 }); }
    if (S.O) { const c = S.tab[S.O.side]; if (c.st === 'in') c.mood = S.O.pat < S.O.pat0 * 0.25 ? 'angry' : 'wait'; }
  },
  stepItems() {
    const S = this.S, P = S.P, M = this.M();
    const topY = T.HAND + this.stackH(), th = this.S.T;
    for (let q = S.items.length - 1; q >= 0; q--) {
      const it = S.items[q]; it.t++;
      const f = Math.min(1, it.t / it.T);
      it.py = it.y;
      if (!it.out) { it.x = it.x0 + (it.tx - it.x0) * f + (it.drift || 0); it.z = it.z0 + (it.tz - it.z0) * f; }
      else { it.x += it.vx; it.z += it.vz; }
      it.vy -= it.g; it.y += it.vy; it.spin += it.sv;
      if (S.wind.v && !it.out) it.drift = (it.drift || 0) + S.wind.v * 0.012;
      // crossing the top of the tower on the way down: caught, knocked off, or past
      if (!it.out && it.vy < 0 && it.py >= topY && it.y < topY && !S.srv) {
        const tx = P.x + this.hx() + this.topDx() + th.u + (th.wb || 0), dx = it.x - tx, dz = it.z - P.z, d = Math.hypot(dx, dz);
        if (d < T.R * M.catch) { this.caught(it, dx, d); S.items.splice(q, 1); continue; }
        if (d < T.R * 2.1 && !it.bad) { it.out = 1; it.vx = Math.sign(dx || 1) * 0.06; it.vz = 0.02; it.vy = 0.08; Chip.sfx('bonk'); this.say('OOPS!', PP.wh1, 0, 300); S.combo = 0; S.tally.drop++; continue; }
      }
      if (it.y <= 0) {
        if (!it.bad) { S.combo = 0; S.tally.drop++; S.splat.push({ k: PANCAKE[it.k] ? it.k : TOPPING[it.k] ? 'berry' : 'plain', x: it.x, z: it.z, t: 0 }); if (S.splat.length > 12) S.splat.shift(); Chip.sfx('splat'); }
        else { Chip.sfx(JUNK[it.k] ? 'clunk' : 'splat'); S.dodged = (S.dodged || 0) + 1; }
        this.fx({ k: 'dust', w: 1, x: it.x, y: 0.05, z: it.z, life: 24 });
        S.items.splice(q, 1);
      }
    }
    for (const s of S.splat) s.t++;
    while (S.splat.length && S.splat[0].t > 600) S.splat.shift();
  },
  caught(it, dx, d) {
    const S = this.S, TT = S.T, M = this.M(), top = this.topDx();
    if (it.bad) return this.yuck(it, dx);
    const perf = d < M.perf || TT.stick > 0;
    // where the layer sits (the picture: a PERFECT one settles toward the middle) — the lean itself is S.T.u
    const ndx = perf ? top * 0.4 : top * 0.6 + clamp(dx, -T.R, T.R) * (TT.slip > 0 ? 0.5 : 0.25);
    TT.stick = 0;
    S.combo++; S.tally.catch++;
    const mult = Math.min(5, 1 + Math.floor(S.combo / 5));
    if (PANCAKE[it.k]) {
      TT.L.push({ k: it.k, dx: ndx, pf: perf ? 1 : 0 });
      TT.slip = 0;
      if (perf) { TT.u *= 0.55; S.perfN++; S.tally.perf++; S.score += PTS.perfect * mult; Chip.sfx('perfect'); this.say('PERFECT!', PP.gd3, 1, 0); this.sparkle(); }
      else { TT.u += dx * T.KC * (TT.slip > 0 ? 1.7 : 1); Chip.sfx('plop'); S.perfN = 0; }
      S.score += PTS.catch * mult;
      if (it.k === 'golden') { S.score += PTS.golden; if (S.O) S.O.pat = S.O.pat0; Chip.sfx('golden'); this.say('GOLDEN! +' + PTS.golden, PP.gd3, 2, 150); this.sparkle(); }
      if (S.combo >= 5 && S.combo % 5 === 0) this.say('COMBO X' + mult, PP.pk3, 0, 250);
    } else if (TOPPING[it.k]) {
      TT.L.push({ k: it.k, dx: top });
      S.score += PTS.topping * mult; Chip.sfx('topping');
      if (it.k === 'banana') TT.slip = 1;
      if (it.k === 'cream') TT.stick = 1;
      this.say(it.k === 'banana' ? 'SLIPPERY!' : it.k === 'cream' ? 'STICKY!' : 'YUMMY!', PP.pk3, 0, 300);
    } else if (it.k === 'butter') { TT.L.push({ k: 'butter', dx: top }); S.syrup = Math.min(100, S.syrup + 34); S.score += PTS.catch * mult; Chip.sfx('topping'); this.say('BUTTER +SYRUP', PP.bt2, 0, 300); }
    else if (it.k === 'syrup') { S.syrup = 100; S.score += PTS.catch * mult; Chip.sfx('refill'); this.say('SYRUP FULL!', PP.sy4, 0, 300); }
    S.tally.maxH = Math.max(S.tally.maxH, this.height());
    this.extend();
  },
  // a burnt pancake or the Baron's junk lands on the tower: the top comes off
  yuck(it, dx) {
    const S = this.S, TT = S.T, n = JUNK[it.k] ? 2 : 1;
    // glued with syrup, the tower shrugs it off
    if (TT.glue > 0) { Chip.sfx('bonk'); this.say('BOING!', PP.sy4, 0, 300); this.tumble([{ k: it.k === 'burnt' ? 'burnt' : 'plain', junk: JUNK[it.k] ? it.k : null, dx: this.topDx() }], Math.sign(dx || 1), this.stackH() + T.HAND); S.score += 200; return; }
    const off = TT.L.splice(Math.max(0, TT.L.length - n), n);
    off.push({ k: it.k === 'burnt' ? 'burnt' : 'plain', junk: JUNK[it.k] ? it.k : null, dx: this.topDx() });
    this.tumble(off, Math.sign(dx || (this.rand() - 0.5)), this.stackH() + T.HAND);
    TT.u += Math.sign(dx || 1) * (JUNK[it.k] ? 0.3 : 0.18);
    S.combo = 0; S.perfN = 0; S.shake = 10;
    S.P.pose = 'hurt'; S.P.poseT = 26;
    Chip.sfx(JUNK[it.k] ? 'clunk' : 'yuck');
    this.say(JUNK[it.k] ? 'BONK!' : 'YUCK!', PP.rd3, 1, 0);
  },
  // layers flying off the tower (a knock, a topple, a dropped tower)
  tumble(layers, dir, y0) {
    const S = this.S, P = S.P; let y = y0;
    layers.forEach((l, i) => {
      y += (A.LAYER[l.k] || A.LAYER.plain).th;
      S.fall.push({ k: l.k, junk: l.junk || null, x: P.x + this.hx() + l.dx + S.T.u, y, z: P.z, vx: dir * (0.03 + this.rand() * 0.05) + (this.rand() - 0.5) * 0.02, vy: 0.04 + this.rand() * 0.08, vz: (this.rand() - 0.3) * 0.04, r: 0, vr: dir * (0.1 + this.rand() * 0.2), t: 0 });
    });
  },
  // the sway of the tower (claude/bitbox-pancake-spec.md §3): the top's offset u (units) and its speed w
  sway() {
    const S = this.S, TT = S.T, M = this.M(), st = this.st(), P = S.P;
    if (TT.glue > 0) TT.glue--;
    const n = this.height();
    // a little wobble for the picture (a spring kicked by her pushes): it is in where the top is, so catches see it too
    TT.w += -0.07 * (TT.wb || 0) - 0.14 * TT.w - P.ax * 1.4; TT.wb = (TT.wb || 0) + TT.w;
    if (!TT.L.length) { TT.u *= 0.8; TT.w = 0; TT.wb = 0; return; }
    // the lean u: it grows by itself (the taller, the faster), skating tips the top back, skating toward the lean rights it
    const lean = st.lean * M.lean * (S.tut ? 0.6 : BB.rk(S, 0.06)) * (S.boss && S.boss.on ? 1.08 : 1);
    const a = lean * (n + 1.5) * 0.04, k = 0.6 + 0.04 * n;
    const toward = P.vx * TT.u > 0;
    let du = a * TT.u - T.C * P.vx * k * (toward ? T.FIX : 1);
    if (S.wind.v) du += S.wind.v * 0.004 * (0.5 + n * 0.08);
    if (TT.glue > 0) { du = -0.03 * TT.u; for (const l of TT.L) l.dx *= 0.992; }
    TT.u += du;
    const kk = this.leanK();
    if (Math.abs(kk) > 0.72 && S.mode === 'play') { if ((S.t & 15) === 0) Chip.sfx('creak'); if (P.pose === '') { P.pose = 'wobble'; P.poseT = 20; } }
    if (Math.abs(kk) >= 1 && S.mode === 'play') { if (this.tutNoFall && this.tutNoFall()) TT.u *= 0.85; else this.topple(Math.sign(kk)); }
  },
  topple(dir) {
    const S = this.S, TT = S.T;
    this.tumble(TT.L, dir, T.HAND);
    S.tally.fell++;
    S.T = { L: [], u: 0, w: 0, glue: 0, slip: 0, stick: 0 };
    S.P.pose = 'oops'; S.P.poseT = 70; S.shake = 18; S.combo = 0;
    Chip.sfx('crash');
    this.say('TIMBER!', PP.rd3, 2, 170);
    this.loseHeart();
  },
  // a customer who waited too long storms off: a heart; the next one wants the same
  walkOut() {
    const S = this.S, O = S.O, c = S.tab[O.side];
    c.st = 'mad'; c.mood = 'angry'; c.t = 0;
    Chip.sfx('huff'); this.say('TOO SLOW!', PP.rd3, 2, 170);
    O.pat = O.pat0;
    this.loseHeart();
    if (S.mode === 'play' && O.grand) S.tab[O.side] = { sp: 'king', c: 0, mood: 'angry', st: 'in', t: 0, side: O.side, king: 1 };
  },
  loseHeart() {
    const S = this.S;
    if (S.tut) return;
    S.lives--; S.tally.lost = (S.tally.lost || 0) + 1;
    if (S.lives <= 0) { S.lives = 0; S.mode = 'down'; S.t = 0; Chip.stop(); Chip.play('miss'); }
  },
  stepDown() {
    const S = this.S;
    this.move(true); this.stepItems(); this.stepFx();
    if (S.t > 150) {
      if (S.tut) return;
      if (BB.contN(S) > 0 || (window.BBSvc && !BBSvc.free())) { S.mode = 'continue'; S.t = 0; S.cs = 0; Chip.play('cont'); }
      else { S.mode = 'gameover'; S.t = 0; Chip.play('over'); }
    }
  },
  // the tower on its way to the table, the customer eating, the next order
  stepServe() {
    const S = this.S, sv = S.srv; if (!sv) return;
    sv.t++;
    if (sv.t === 46) { const c = S.tab[sv.side]; c.st = 'eat'; c.mood = 'eat'; c.t = 0; Chip.sfx('cheer'); for (let i = 0; i < 10; i++) this.fx({ k: 'coin', w: 1, x: POS.tables[sv.side][0], y: 1.6, z: POS.tables[sv.side][1], vx: (Math.random() - 0.5) * 0.08, vy: 0.08 + Math.random() * 0.06, vz: 0, life: 50 }); }
    if (sv.t === 80) {
      const st = this.st();
      if (S.served >= st.orders.length) { this.toClear(); return; }
      this.order(S.served);
    }
    if (sv.t > 160) S.srv = null;
  },
  stepWind() {
    const S = this.S, W = S.wind;
    if (--W.t <= 0) { W.to = W.to ? 0 : (rnd(S) < 0.5 ? -1 : 1) * (0.6 + rnd(S) * 0.4); W.t = W.to ? 160 + rnd(S) * 120 : 200 + rnd(S) * 160; if (W.to) { Chip.sfx('gust'); this.say(W.to > 0 ? 'WIND →' : '← WIND', PP.sb4, 0, 300); } }
    W.v += (W.to - W.v) * 0.02;
    if (Math.abs(W.v) > 0.2 && (S.t & 3) === 0) this.fx({ k: 'leaf', x: W.v > 0 ? -20 : 660, y: 60 + Math.random() * 320, vx: W.v * (8 + Math.random() * 5), vy: (Math.random() - 0.5) * 2, life: 90, c: [PP.gr3, PP.or3, PP.yl2][S.t % 3] });
  },
  // the Baron's BURNT-O-MATIC during the GRAND TOWER: a volley every few seconds, junk and charcoal
  stepBoss() {
    const S = this.S, B = S.boss; B.t++;
    const per = Math.round(({ easy: 400, normal: 340 }[S.gm] || 300) / BB.rk(S, 0.06));
    if (S.mode === 'play' && B.t % per === per - 60) { Chip.sfx('alarm'); B.warn = 50; }
    if (B.warn > 0) B.warn--;
    if (S.mode === 'play' && B.t % per === 0) {
      // a volley: one at where she stands, then one to a side, toward the middle near a wall (ARCADE: both sides) — skate to the free side
      const P = S.P, side = Math.abs(P.x) > 1.5 ? -Math.sign(P.x) : rnd(S) < 0.5 ? -1 : 1, xs = [P.x, P.x + side * 2.2].concat(S.gm === 'arcade' ? [P.x - side * 2.2] : []);
      xs.forEach((x0, i) => {
        const x = clamp(x0, -T.XMAX + 0.3, T.XMAX - 0.3);
        const it = this.launch(i === 0 ? 'burnt' : ['boot', 'fish', 'can'][Math.floor(rnd(S) * 3)], 'boss', 96 + i * 16, [x, P.z]);
        it.boss = 1;
      });
      B.shot = 20; S.shake = 8;
    }
    if (B.shot > 0) B.shot--;
  },
  extend() {
    const S = this.S, first = 50000 * BB.ext(S), step = 100000 * BB.ext(S);
    if (!isFinite(first) || S.tut) return;
    const need = S.nextLife === 1 ? first : first + (S.nextLife - 1) * step;
    if (S.score >= need) { S.nextLife++; S.lives = Math.min(9, S.lives + 1); Chip.sfx('extend'); this.say('1UP! EXTRA HEART', PP.pk3, 1, 200); }
  },

  /* ---------------- after the stage ---------------- */
  toClear() {
    const S = this.S, st = this.st(), tl = S.tally;
    const nomiss = !tl.fell && !tl.lost, perfRate = tl.catch ? tl.perf / tl.catch : 0;
    tl.bonus = (nomiss ? 10000 : 0) + Math.round(perfRate * 10) * 1000 + (tl.maxH >= 10 ? 3000 : 0);
    tl.nomiss = nomiss; tl.perfRate = perfRate;
    S.score += tl.bonus;
    S.mode = 'clear'; S.t = 0;
    if (S.boss) S.boss.on = 0;
    Chip.stop(); Chip.play('clear');
    this.extend();
  },
  stepClear() {
    const S = this.S;
    this.move(true); this.stepItems(); this.stepFx(); this.camera(); this.stepCast();
    if (this.clearSfx) this.clearSfx(S.t);
    if ((S.t > 180 && (IN.p('a') || IN.p('st'))) || S.t > 620) {
      if (S.tut) { this.endTutorial(true); return; }
      if (S.si >= SC.STAGES.length - 1) { S.mode = 'ending'; S.t = 0; Chip.stop(); Chip.play('ending'); return; }
      S.si++; this.startStage(false);
    }
  },
  stepContinue() {
    const S = this.S, n = 9 - Math.floor(S.t / 60);
    if (S.t > 20 && (IN.p('l') || IN.p('r') || IN.p('u') || IN.p('d'))) { S.cs ^= 1; Chip.sfx('move'); }
    if (this.contSfx) this.contSfx(S.t);
    if (S.t > 30 && (IN.p('a') || IN.p('st'))) {
      if (S.cs === 0) {
        if (window.BBSvc && !BBSvc.free()) { if (!BBSvc.take()) { Chip.sfx('empty'); return; } } else S.cont--;
        S.conts++; if (S.contAll) S.cont = 9; Chip.sfx('coin'); S.score = 0; S.nextLife = 1; S.lives = S.lv0 || 3;
        // the stage goes on from the order it was at, with the tower gone
        const oi = S.oi, served = S.served, tally = S.tally, tab = S.tab;
        this.startStage(true); S.served = served; S.tally = tally; S.tab = tab; this.order(oi, true); return;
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

  /* ---------------- attract: title → demo → the cast → the board ---------------- */
  stepAttract() {
    const S = this.S, len = { title: 660, demo: 1500, cast: 900, scores: 560 }[S.mode];
    if (S.mode === 'demo' && S.inner) {
      const keep = this.S, mute = { play: Chip.play, sfx: Chip.sfx, stop: Chip.stop }, sv = BB.save;
      Chip.play = Chip.sfx = Chip.stop = () => {}; BB.save = () => {};
      try {
        this.S = S.inner; this.S.t++;
        if (this.S.mode === 'intro') this.S.mode = 'play';
        if (this.S.mode === 'play') { this.stepPlay(); if (this.S.O) this.S.O.pat = Math.max(this.S.O.pat, 600); this.S.lives = 3; }
        else if (this.S.mode === 'clear') { this.stepClear(); }
        else if (this.S.mode !== 'play') { this.S.mode = 'play'; }
      } finally { S.inner = this.S; this.S = keep; Object.assign(Chip, mute); BB.save = sv; }
    }
    if (S.t > len) {
      const nx = { title: 'demo', demo: 'cast', cast: 'scores', scores: 'title' }[S.mode];
      S.mode = nx; S.t = 0; S.inner = null;
      if (nx === 'demo') S.inner = this.demoState((S.dn = ((S.dn || 0) + 1)) % 3);
      if (nx === 'scores') S.board = ['normal', 'easy', 'arcade'][(S.bt = (S.bt || 0) + 1) % 3];
    }
  },
  demoState(k) {
    const keep = this.S, mute = { play: Chip.play, sfx: Chip.sfx, stop: Chip.stop }; Chip.play = Chip.sfx = Chip.stop = () => {};
    const sv = BB.save; BB.save = () => {};
    try {
      this.S = { mode: 'intro', t: 0, gm: 'normal', si: [0, 2, 4][k] || 0, score: 0, cont: 0, conts: 0, seed: 7 + k, rs: 7 + k * 101, lives: 3, nextLife: 1, demo: 1 };
      this.startStage(false); this.S.mode = 'play'; this.S.next = 30;
      return this.S;
    } finally { this.S = keep; Object.assign(Chip, mute); BB.save = sv; }
  },
  // the machine playing itself (the demo, the tests): under the next good landing, away from the bad ones, against the lean
  autopilot() {
    const S = this.S, P = S.P, o = {}, topY = T.HAND + this.stackH();
    let best = null, avoid = [];
    for (const it of S.items) {
      if (it.out) continue;
      // when it will cross the top: solve y(t) = topY on the way down
      const a = -it.g / 2, b = it.vy, c = it.y - topY, disc = b * b - 4 * a * c; if (disc < 0) continue;
      const tt = (-b - Math.sqrt(disc)) / (2 * a); if (tt < 0) continue;
      const f = Math.min(1, (it.t + tt) / it.T), lx = it.x0 + (it.tx - it.x0) * f + (it.drift || 0), lz = it.z0 + (it.tz - it.z0) * f;
      if (it.bad) avoid.push({ x: lx, z: lz, tt }); else if (!best || tt < best.tt) best = { x: lx, z: lz, tt };
    }
    const lk = this.leanK(), off = this.hx() + this.topDx() + S.T.u;
    let tx = best ? best.x - off : P.x, tz = best ? best.z : 0;
    for (const a of avoid) if (a.tt < 70 && Math.abs(a.x - (P.x + off)) < 1.8) tx = a.x + (P.x + off > a.x ? 2.2 : -2.2) - off;
    tx = clamp(tx, -T.XMAX, T.XMAX);
    // against the lean: lean right → push right
    const fix = Math.abs(lk) > (best ? 0.3 : 0.12), want = clamp((tx - P.x) * 1.4, -1, 1) * (best || !fix ? 1 : 0) + (fix ? (best ? clamp(lk * 2.4, -1, 1) : Math.sign(lk)) : 0);
    const stop = Math.abs(tx - P.x) < 0.12 && Math.abs(P.vx) < 0.03 && !fix;
    o.r = !stop && want > 0.25 + P.vx * 4; o.l = !stop && want < -0.25 + P.vx * 4;
    o.u = tz > P.z + 0.15; o.d = tz < P.z - 0.15;
    o.pa = (Math.abs(lk) > 0.62 || (S.tut && this.TUT && this.TUT[S.tut.i].goal === 'pour' && S.T.L.length >= 3)) && S.syrup >= T.SYR_COST;
    o.pb = !!(S.O && this.height() >= S.O.need + (S.O.need < 8 && !S.tut ? 1 : 0)) || !!(S.O && S.O.pat < 400 && this.height() >= S.O.need);
    return o;
  },

  /* ---------------- effects and words ---------------- */
  fx(o) { const S = this.S; if (BB.ahead) return; if (S.fx.length > 200) S.fx.shift(); o.t = 0; S.fx.push(o); },
  sparkle() { const P = this.S.P, y = T.HAND + this.stackH(); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; this.fx({ k: 'star', w: 1, x: P.x + this.hx() + this.topDx() + Math.cos(a) * 0.5, y, z: P.z, vx: Math.cos(a) * 0.05, vy: 0.03 + Math.sin(a) * 0.03, vz: 0, life: 26 }); } },
  pop(txt, x, y, col) { if (BB.ahead) return; this.S.pops.push({ txt, x, y, col, t: 0 }); },
  stepFx() {
    const S = this.S;
    for (let q = S.fx.length - 1; q >= 0; q--) { const f = S.fx[q]; f.t++; if (f.w) { f.x += f.vx || 0; f.y += f.vy || 0; f.z += f.vz || 0; if (f.k === 'coin' || f.k === 'star') f.vy -= 0.004; } else { f.x += f.vx || 0; f.y += f.vy || 0; } if (f.t >= f.life) S.fx.splice(q, 1); }
    for (let q = S.msg.length - 1; q >= 0; q--) { const m = S.msg[q]; m.t++; if (m.t > m.life) S.msg.splice(q, 1); }
    for (let q = S.pops.length - 1; q >= 0; q--) { const m = S.pops[q]; m.t++; if (m.t > 60) S.pops.splice(q, 1); }
    for (let q = S.fall.length - 1; q >= 0; q--) { const f = S.fall[q]; f.t++; f.x += f.vx; f.y += f.vy; f.z += f.vz; f.vy -= 0.006; f.r += f.vr; if (f.y < 0.05) { if (!f.landed) { f.landed = 1; f.vx *= 0.3; f.vy = 0; f.vz = 0; f.vr = 0; f.y = 0.05; if (!f.junk) { S.splat.push({ k: f.k === 'burnt' ? 'burnt' : PANCAKE[f.k] ? f.k : 'plain', x: f.x, z: f.z, t: 0 }); if (S.splat.length > 14) S.splat.shift(); } } else { f.vx *= 0.8; } } if (f.t > 160) S.fall.splice(q, 1); }
  },
  // a word on the screen: size 0 small (at y), 1 middle, 2 big
  say(txt, col, size, y) { const S = this.S; if (BB.ahead || !S.msg) return; S.msg = S.msg.filter(m => !(m.size === size && size > 0)); S.msg.push({ txt, col, size, y: y || (size === 2 ? 170 : size === 1 ? 120 : 250), t: 0, life: size === 2 ? 100 : 70 }); },
};
window.PancakeGame = G;
BB.add(G);
})();
