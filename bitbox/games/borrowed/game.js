/* BORROWED TIME — BITBOX YOKO (320×240) run-and-gun noir. claude/bitbox-borrowed-spec.md is the spec.
   ROOK was shot dead by his own crew. A back-alley doctor wound a clockwork heart into his chest: it runs on seconds.
   His life IS the clock — it ticks down every second, a hit takes seconds off, every kill winds it back. At 0 time
   slows for a LAST BREATH: drop one more of them in those 3 seconds and the heart catches again.
   Two long revolvers: the right one fires where he aims, the left one finds the nearest OTHER gunman on its own.
   ↓ + jump slides under shots. The art is its own palette (tools/borrowed/build.py → art.js), not BB.PAL.
   State S is plain JSON (seeded RNG) — run-ahead copies it; the level L is rebuilt from stages.js + art meta. */
(function () {
'use strict';
const { D, IN, rng } = BB;
const ART = window.BorrowedArt, STAGE = window.BorrowedStage;
const SW = 320, SH = 240, GROUND = 200;
const RECKEY = 'borrowed';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const FR = ART.frames, META = ART.meta, RIG = META.st1;

/* ---------------- the sheets: loaded once, a mirrored copy and a white copy (hit flash) ---------------- */
const SHEETS = {}, LAYERS = {};
let loaded = 0, needed = 0;
const base = 'games/borrowed/art/', AV = '?v=25';
function prep(img) {
  const n = BB.cv(img.width, img.height); n.getContext('2d').drawImage(img, 0, 0);
  const f = BB.cv(img.width, img.height); const gf = f.getContext('2d'); gf.translate(img.width, 0); gf.scale(-1, 1); gf.drawImage(img, 0, 0);
  const wht = c => { const w = BB.cv(c.width, c.height), g = w.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); return w; };
  return { n, f, w: wht(n), wf: wht(f), W: img.width };
}
function load(src, cb) { needed++; const im = new Image(); im.onload = () => { cb(im); loaded++; }; im.onerror = () => { loaded++; }; im.src = base + src + AV; }
for (const k in ART.sheets) {
  if (k.startsWith('st1') && k !== 'st1') load(ART.sheets[k], im => { const c = BB.cv(im.width, im.height); c.getContext('2d').drawImage(im, 0, 0); LAYERS[k] = c; });
  else load(ART.sheets[k], im => { SHEETS[k] = prep(im); });
}
// ?art=local: the frames redrawn in the dot editor (lab/dotedit, saved in this browser) take the place of the built ones,
// and every later save there shows up here at once (the storage event) — こあ2 2026-12-14「ドット絵を少しいじってみたい」
(function handArt() {
  if (!/[?&]art=local\b/.test(location.search)) return;
  const STORE = 'dotedit-borrowed', BUILT = {};
  let first = true;
  function apply() {
    let E = null; try { E = JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (e) {}
    for (const k in BUILT) FR[k] = BUILT[k];                    // undo the last swap first
    const ks = E && E.frames ? Object.keys(E.frames).filter(k => BUILT[k] || FR[k]) : [];
    if (first) needed++;
    const ims = {}; let n = 0;
    const done = () => {
      let x = 0, y = 0, rh = 0, W = 1, H = 1; const at = {};
      ks.forEach(k => { const im = ims[k]; if (!im || !im.width) return; if (x + im.width > 1024) { x = 0; y += rh + 1; rh = 0; } at[k] = [x, y]; x += im.width + 1; rh = Math.max(rh, im.height); W = Math.max(W, x); H = Math.max(H, y + rh); });
      const c = BB.cv(W, H), g = c.getContext('2d');
      ks.forEach(k => { if (!at[k]) return; const im = ims[k], e = E.frames[k]; g.drawImage(im, at[k][0], at[k][1]); if (!BUILT[k]) BUILT[k] = FR[k]; FR[k] = ['hand', at[k][0], at[k][1], im.width, im.height, e.ax, e.ay]; });
      SHEETS.hand = prep(c);
      if (first) { first = false; loaded++; }
    };
    if (!ks.length) { done(); return; }
    ks.forEach(k => { const im = new Image(); im.onload = im.onerror = () => { ims[k] = im; if (++n === ks.length) done(); }; im.src = E.frames[k].png; });
  }
  apply();
  addEventListener('storage', e => { if (e.key === STORE) apply(); });
})();
const ready = () => loaded >= needed;
// spr: a frame with its anchor at (x, y); flip mirrors it (facing left); o.w = flash white; o.a = alpha
function spr(key, x, y, flip, o) {
  const f = FR[key]; if (!f) return; const sh = SHEETS[f[0]]; if (!sh) return;
  const g = D.g, [, sx, sy, w, h, ax, ay] = f;
  const wh = o && o.w, X = flip ? Math.round(x - (w - ax)) : Math.round(x - ax), Y = Math.round(y - ay), SX = flip ? sh.W - sx - w : sx;
  if (o && o.a != null) g.globalAlpha = o.a;
  g.drawImage(flip ? sh.f : sh.n, SX, sy, w, h, X, Y, w, h);
  // the hit flash: a white wash over the sprite (strong on the first frame, then a flicker)
  if (wh) { g.globalAlpha = (o.a != null ? o.a : 1) * (o.w === 2 ? 0.9 : 0.55); g.drawImage(flip ? sh.wf : sh.w, SX, sy, w, h, X, Y, w, h); }
  if ((o && o.a != null) || wh) g.globalAlpha = 1;
}
// a frame turned about its anchor (shells, debris, a spinning hat)
function sprRot(key, x, y, a, flip) { const g = D.g; g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(a); spr(key, 0, 0, flip); g.restore(); }

/* ---------------- the gang ---------------- */
const KIND = {
  grunt: { hp: 2, pts: 100, sec: 1, w: 7, h: 36, sp: 0.7 },
  brute: { hp: 7, pts: 400, sec: 3, w: 11, h: 38, sp: 0.45 },
  jack: { hp: 2, pts: 200, sec: 2, w: 7, h: 34, sp: 2.3 },
  thrower: { hp: 2, pts: 300, sec: 2, w: 7, h: 36, sp: 0 },
  snipe: { hp: 1, pts: 300, sec: 3, w: 8, h: 22, sp: 0 },
};
const HAIR_HOLD = 7;   // frames a hair drawing is held (limited animation: about 8 drawings a second)
const DYING = { die: 1, burn: 1, crum: 1, fly: 1 };   // the death states (A flung back, B charred, C crumple, D blown up)
const ACTS = { warm: [6, 8], laugh: [6, 5], dice: [8, 7], talk: [6, 9] };   // idle business: frames, frame length
const FAR_DIRS = [0, -45, -90, -135, 180, 135, 90, 45];   // the left arm's 8 frames (degrees, facing right)
const MAXSEC = 99, START_SEC = 60;
// debris (tools/borrowed/debris.py): per material — e bounce, fr friction on a bounce, g gravity, dr air drag,
// sp spin (frames a tick), lt light enough to be kicked about, gr the colour of its grains
const DEB = {
  glass: { e: 0.3, fr: 0.72, g: 0.2, dr: 0.995, sp: 0.7, lt: 1, gr: ['#c8fff0', '#62aebe'], tw: 1 },
  cglass: { e: 0.32, fr: 0.6, g: 0.2, dr: 0.995, sp: 0.8, lt: 1, gr: ['#d8f0ff', '#6e90b0'], tw: 1 },
  amber: { e: 0.3, fr: 0.7, g: 0.2, dr: 0.995, sp: 0.7, lt: 1, gr: ['#ffe0a0', '#c47a2a'], tw: 1 },
  paint: { e: 0.35, fr: 0.55, g: 0.2, dr: 0.985, sp: 0.5, gr: ['#86343e', '#5c6274'] },
  metal: { e: 0.38, fr: 0.6, g: 0.21, dr: 0.99, sp: 0.6, gr: ['#9298aa', '#5c6274'], tw: 1 },
  bolt: { e: 0.5, fr: 0.7, g: 0.22, dr: 0.998, sp: 0.9, lt: 1 },
  case: { e: 0.5, fr: 0.75, g: 0.2, dr: 0.998, sp: 0.9, lt: 1, tw: 1 },
  brick: { e: 0.18, fr: 0.45, g: 0.24, dr: 0.998, sp: 0.35, gr: ['#b4583e', '#863828'] },
  conc: { e: 0.16, fr: 0.45, g: 0.24, dr: 0.998, sp: 0.35, gr: ['#948e9a', '#68626e'] },
  wood: { e: 0.4, fr: 0.6, g: 0.19, dr: 0.99, sp: 0.55, lt: 1, gr: ['#d8a464', '#a8703a'] },
  paper: { e: 0, fr: 0.5, g: 0.06, dr: 0.95, sp: 0.22, lt: 1, vmax: 0.8, sway: 1 },
  neon: { e: 0.25, fr: 0.7, g: 0.2, dr: 0.995, sp: 0.7, lt: 1, gr: ['#ffeaf6', '#ff4ab0'], tw: 1 },
  tyre: { e: 0.45, fr: 0.7, g: 0.22, dr: 0.995, sp: 0.4 },
  panel: { e: 0.3, fr: 0.5, g: 0.2, dr: 0.98, sp: 0.35, gr: ['#86343e', '#c0646a'] },
  wheel: { e: 0.55, fr: 0.85, g: 0.22, dr: 0.997, sp: 0.5 },
};
// what each kind of break throws: [material, how many per n]
const RECIPE = {
  glass: [['glass', 1]], cglass: [['cglass', 2.2]], amber: [['amber', 1.4]], paper: [['paper', 1]], neon: [['neon', 0.8], ['glass', 0.5]],
  car: [['paint', 0.6], ['panel', 0.3], ['cglass', 1.4], ['bolt', 0.4], ['metal', 0.25], ['wheel', 0.1]],
  metal: [['metal', 0.8], ['bolt', 0.5]], wood: [['wood', 1.1]], brick: [['brick', 0.8], ['conc', 0.6]],
};
// the burning car (tools/borrowed/fire.py): flame emitters on the wreck — x, y from the car's foot, base size
// (s m l x), variant. The cabin windows, a blaze over the roof, the engine bay, the boot, the tyres.
const CAR_FIRE = [[-18, -24, 2, 0], [8, -25, 2, 1], [-4, -29, 3, 2], [38, -17, 1, 0], [-42, -13, 1, 1], [-30, -3, 0, 2], [34, -3, 0, 0]];
const FL_SZ = ['s', 'm', 'l', 'x'];
const CLOTH_W = [-0.4, 0, 0.25, 0.5, 0.75, 1];   // the cloth layers' wind levels (tools/borrowed/build.py CLOTH_WIND)

/* ---------------- the game ---------------- */
const G = {
  id: 'borrowed', name: 'BORROWED TIME', screen: 'yoko', w: SW, h: SH, color: '#c02232',
  music: window.BorrowedMusic,
  get cab() { return window.BORROWED_CAB || null; },
  resumeSong(S) { return S.B || (S.H && !S.H.dead) ? 'boss' : 'st1'; },
  saveLabel(S) { return 'STAGE ' + (S.stage + 1); },
  padLabels: { a: 'btJump', b: 'btShoot' },
  howKeys(touch) {
    return touch ? [['✚', 'btMove'], ['A', 'btJumpK'], ['B', 'btShootK'], ['↓ + A', 'btSlideK']]
      : [['← → / A D', 'btMove'], ['↑ ↓', 'btAim'], ['Z / Space', 'btJumpK'], ['X / Shift', 'btShootK'], ['↓ + Z', 'btSlideK']];
  },
  i18n: window.BorrowedI18n || {},
  logoAt: [160, 60],
  glow: 0.9,
  S: null, L: null,
  boot() { this.S = this.attractState(); },
  def() { return STAGE; },
  attractState() { return { mode: 'title', t: 0 }; },
  boardKey(gm) { return gm === 'arcade' ? RECKEY + '-arcade' : gm === 'easy' ? RECKEY + '-easy' : RECKEY; },
  scores(gm) { if (gm == null) gm = this.S && this.S.gm || 'normal'; const r = BB.load(); return (r.scores && r.scores[this.boardKey(gm)]) || [{ n: 'ROK', s: 80000 }, { n: 'CRW', s: 60000 }, { n: 'DOC', s: 50000 }, { n: 'MRD', s: 40000 }, { n: 'TIK', s: 30000 }, { n: 'TOK', s: 20000 }, { n: 'ASH', s: 15000 }, { n: 'GUN', s: 10000 }, { n: 'BIT', s: 5000 }, { n: 'BOX', s: 2000 }]; },
  hi(gm) { return this.scores(gm)[0].s; },
  contStock() { const r = BB.load(), n = (r.plays && r.plays[RECKEY]) || 0; return Math.min(3, 1 + Math.floor(n / 3)); },
  selectMode() { const r = BB.load(), g = r.gm && r.gm[RECKEY], fresh = !(r.plays && r.plays[RECKEY]) && !(r.tut && r.tut[RECKEY]); this.S = { mode: 'select', t: 0, sel: fresh ? 3 : g === 'easy' ? 0 : g === 'arcade' ? 2 : 1 }; Chip.play('title'); },
  newGame(gm) {
    gm = gm === 'arcade' || gm === 'easy' ? gm : 'normal';
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    this.S = { mode: 'intro', t: 0, stage: 0, score: 0, lives: 3, nextLife: 30000, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm,
      cont: gm === 'arcade' ? 0 : gm === 'easy' ? 3 : this.contStock(), conts: 0 };
    this.loadStage(true);
  },
  loadStage(fresh) {
    const S = this.S;
    this.L = this.makeLevel();
    if (fresh) {
      S.cam = 0; S.si = 0; S.en = []; S.pd = {}; S.kills = 0; S.lock = 0; S.nid = 1; S.B = null; S.H = null; S.midDone = 0; S.bossDone = 0;
      S.items = []; S.flames = []; S.scorch = []; S.time = 0; S.hits = 0; S.revives = 0; S.dropK = 0;
    }
    this.resetPlayer(true);
    if (!S.tut) { S.mode = 'intro'; S.t = 0; Chip.stop(); Chip.play('start'); }
  },
  makeLevel() {
    const props = STAGE.props.map((p, i) => {
      const k0 = p.stages ? p.k + '.0' : p.can ? p.k + '.0' : p.k;
      const f = FR['p.' + k0] || [0, 0, 0, 16, 16, 8, 16];
      return Object.assign({ id: i, w: f[3], h: f[4], ax: f[5] }, p);
    });
    return { props, len: STAGE.len, spawns: STAGE.spawns.slice().sort((a, b) => a.at - b.at) };
  },
  resetPlayer(fresh) {
    const S = this.S;
    const x = fresh ? 48 : S.cam + 70;
    S.P = { x, y: fresh ? GROUND : 30, vx: 0, vy: 0, dir: 1, on: fresh ? 1 : 0, cd: 0, held: 0, run: 0, inv: fresh ? 0 : 150,
      crouch: 0, slide: 0, aim: 'f', fire: 0, ffire: 0, fdi: 0, lq: 0, land: 0, blink: 0, drop: fresh ? 0 : 1, hurtT: 0, runT: 0,
      cx: 0, cvx: 0, cy: 0, cvy: 0, hx: 0, hvx: 0, hy: 0, hvy: 0, cph: 0, hb: null, tx: null, ty: 0, tvx: 0, tvy: 0, ax: 0, ay: 0, avx: 0, avy: 0, hk: null, hs: null, hv: 0, hf: 0, hkT: 0 };   // cloth and hair springs (stepCloth)
    S.sec = S.tut ? 99 : START_SEC; S.secF = 0; S.lb = 0; S.slow = 0;
    S.sh = []; S.es = []; S.fx = []; S.db = []; S.gd = []; S.sm = []; S.em = []; S.bf = []; S.scorch = S.scorch || []; S.pops = []; S.shake = 0; S.flash = 0;
  },
  addScore(n, x, y, c) {
    const S = this.S; if (S.tut) return; S.score += n; if (x != null) S.pops.push({ x, y, t: 50, n: String(n), c: c || '#fff2c8' });
    if (S.score >= S.nextLife) { S.lives++; S.nextLife += 60000; Chip.sfx('oneup'); S.pops.push({ x: S.P.x, y: S.P.y - 54, t: 80, n: '1UP!', c: '#7ef0ff' }); }
  },
  // winding the clock: seconds back (capped), a cyan "+N" over Rook's chest
  addSec(n) {
    const S = this.S; if (n <= 0 || (S.tut && S.tut.clock && !S.lb)) return;
    const was = S.sec; S.sec = Math.min(MAXSEC, S.sec + n);
    if (S.sec > was) S.pops.push({ x: S.P.x, y: S.P.y - 48, t: 40, n: '+' + Math.round(S.sec - was), c: '#5af0ff', s: 1 });
  },
  R() { return rng(this.S); },
  diff(e, n, a) { const g = this.S.gm; return g === 'easy' ? e : g === 'arcade' ? a : n; },

  /* ================= step ================= */
  step() {
    const S = this.S; S.t++;
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores') return this.stepAttract();
    if (S.mode === 'entry') return this.stepEntry();
    if (S.mode === 'select') return this.stepSelect();
    if (S.mode === 'continue') return this.stepContinue();
    if (S.mode === 'gameover') {
      if (S.t > (S.fin ? 900 : 480) || (S.t > (S.fin ? 150 : 90) && (IN.p('a') || IN.p('st') || IN.p('b')))) this.afterGame();
      return;
    }
    if (S.P && (S.mode === 'intro' || S.mode === 'play' || S.mode === 'dying' || S.mode === 'clear')) this.stepCloth();
    if (S.mode === 'intro') { this.stepFx(); if (S.t > 240 || (S.t > 50 && (IN.p('a') || IN.p('st')))) { S.mode = 'play'; S.t = 0; Chip.play('st1'); } return; }
    if (S.mode === 'clear') return S.tut ? this.stepTutClear() : this.stepClear();
    if (S.mode === 'dying') { this.stepDying(); this.world(); return; }
    // play
    S.time++;
    this.stepClock();
    this.stepPlayer();
    // the LAST BREATH: everything else runs at a third of the speed
    if (S.lb > 0 && (S.t % 3) !== 0) { this.stepShotsOnly(); this.camera(); this.stepFx(true); return; }
    this.world();
    if (S.tut && this.stepTut) this.stepTut();
  },
  world() {
    const S = this.S;
    this.spawn();
    this.stepEnemies();
    if (S.H) this.stepMid();
    if (S.B) this.stepBoss();
    this.stepShots();
    this.stepItems();
    this.stepFx();
    this.stepDebris();
    this.stepFire();
    this.camera();
    if (S.shake > 0) S.shake--;
    if (S.flash > 0) S.flash--;
  },
  stepClock() {
    const S = this.S;
    if (S.lb > 0) {
      S.lb--;
      if (S.lb % 20 === 0) Chip.sfx('beat');
      if (S.lb === 0) this.die();
      return;
    }
    if (S.tut && !S.tut.clock) { S.sec = Math.max(S.sec, 30); return; }
    if (S.B && S.B.st === 'enter') return;   // the clock waits while the gunship comes down
    if (++S.secF >= 60) {
      S.secF = 0; S.sec = Math.max(0, S.sec - 1);
      if (S.sec <= 10 && S.sec > 0) Chip.sfx('tick');
      if (S.sec <= 0) this.lastBreath();
    }
  },
  lastBreath() {
    const S = this.S; if (S.lb > 0 || S.mode !== 'play') return;
    S.sec = 0; S.lb = 180; S.slow = 1; Chip.sfx('lbstart'); S.flash = 6;
    S.pops.push({ x: S.P.x, y: S.P.y - 60, t: 90, n: 'LAST BREATH', c: '#ff5a4a' });
  },
  revive() {
    const S = this.S; S.lb = 0; S.revives++; S.sec = this.diff(20, 15, 12); S.secF = 0; S.P.inv = 90; S.flash = 8;
    Chip.sfx('revive'); S.pops.push({ x: S.P.x, y: S.P.y - 62, t: 80, n: 'BORROWED TIME!', c: '#5af0ff' });
  },
  camera() {
    const S = this.S, P = S.P, L = this.L;
    if (S.lock) { S.cam += (S.lock - S.cam) * 0.12; if (Math.abs(S.cam - S.lock) < 0.5) S.cam = S.lock; return; }
    if (S.tut) { S.cam = clamp(S.cam + (clamp(P.x - 150, 0, 260) - S.cam) * 0.08, 0, 260); return; }
    const want = P.x - 130;
    if (want > S.cam) S.cam = Math.min(want, S.cam + 3.2);
    S.cam = clamp(S.cam, 0, L.len - SW);
    if (!S.midDone && !S.H && S.cam >= STAGE.mid - 1 && !S.tut) this.startMid();
    if (!S.bossDone && !S.B && S.cam >= STAGE.arena - 1 && !S.tut) this.startBoss();
  },
  spawn() {
    const S = this.S, L = this.L;
    if (S.tut) return;
    while (S.si < L.spawns.length && L.spawns[S.si].at <= S.cam) {
      const s = L.spawns[S.si++];
      if (S.gm === 'easy' && (s.k === 'grunt' || s.k === 'jack') && S.si % 3 === 0 && !s.idle) continue;
      if (S.H && !S.H.dead && s.at > STAGE.mid) { S.si--; break; }
      if (s.k === 'snipe') { const w = RIG.win[s.win]; if (w) this.addEnemy('snipe', w[0] + 10, w[1] + 28, s); continue; }
      if (s.k === 'thrower') { const p = RIG.plat[s.plat]; if (p) this.addEnemy('thrower', p[0] + 12 + (s.plat % 2) * 16, p[1], s); continue; }
      this.addEnemy(s.k, s.x != null ? s.x : (s.from === 'l' ? S.cam - 24 : S.cam + SW + 24), GROUND, s);
    }
  },
  addEnemy(k, x, y, s) {
    const S = this.S, K = KIND[k];
    const e = { id: S.nid++, k, x, y, vx: 0, vy: 0, dir: -1, st: s && s.idle ? 'idle' : 'walk', t: 0, hp: K.hp, cd: 50 + Math.floor(this.R() * 60), on: 1, hit: 0,
      want: 70 + Math.floor(this.R() * 110), ph: Math.floor(this.R() * 60) };
    if (s && s.from === 'l') e.dir = 1;
    if (s && s.face) e.dir = s.face;
    if (k === 'snipe') { e.st = 'hide'; e.cd = 30 + Math.floor(this.R() * 40); }
    if (k === 'thrower') { e.st = 'perch'; e.cd = 30; }
    if (k === 'jack') { e.st = 'run'; }
    if (s && s.idle) { e.dir = s.face || -1; if (s.act) e.act = s.act; }
    S.en.push(e); return e;
  },

  /* ---------------- Rook ---------------- */
  solidAt(x, yPrev, yNow) {
    const S = this.S; let best = GROUND;
    if (yNow < GROUND) best = Infinity;
    for (const p of this.L.props) {
      if (!p.top || this.gone(p)) continue;
      if (Math.abs(x - p.x) > p.top[0]) continue;
      const ty = GROUND - p.top[1];
      if (yPrev <= ty + 0.5 && yNow >= ty && ty < best) best = ty;
    }
    if (best === Infinity) return null;
    return yNow >= best ? best : null;
  },
  standing(x, y) {
    if (y >= GROUND) return true;
    for (const p of this.L.props) { if (!p.top || this.gone(p)) continue; if (Math.abs(x - p.x) <= p.top[0] && Math.abs(GROUND - p.top[1] - y) < 0.6) return true; }
    return false;
  },
  gone(p) { const d = this.S.pd[p.id]; return d && d.gone; },
  stepPlayer() {
    const S = this.S, P = S.P;
    if (P.inv > 0) P.inv--;
    if (P.hurtT > 0) P.hurtT--;
    if (P.drop) { P.vy = Math.min(P.vy + 0.3, 5); P.y += P.vy; if (P.y >= GROUND) { P.y = GROUND; P.drop = 0; P.on = 1; P.vy = 0; this.dust(P.x, P.y, 4); Chip.sfx('land'); } return; }
    const l = IN.h('l'), r = IN.h('r'), u = IN.h('u'), d = IN.h('d');
    // the slide: a burst along the street, low under the shots; can't turn or shoot the right gun mid-slide
    if (P.slide > 0) {
      P.slide--; P.vx = P.dir * (P.slide > 8 ? 3.4 : 1.2 + P.slide * 0.25);
      if (P.slide % 4 === 0) this.fxAdd('f.dust.0', P.x - P.dir * 6, P.y, -P.dir * 0.4, -0.2, 14, { anim: 'f.dust.', n: 4, rate: 4 });
      P.x = clamp(P.x + P.vx, S.cam + 10, Math.min(S.cam + SW - 10, this.L.len - 10));
      if (!this.standing(P.x, P.y)) { P.slide = 0; P.on = 0; P.vy = 0; }
      this.fireArms(false);
      return;
    }
    P.crouch = P.on && d ? 1 : 0;
    const spd = P.crouch ? 0.8 : 1.6;
    let mv = 0;
    if (l && !r) { mv = -1; P.dir = -1; } else if (r && !l) { mv = 1; P.dir = 1; }
    P.vx = mv * spd;
    // 8 ways (こあ2 2026-12-13「8方向入力に対応」): ↑+←→ up on the slant, and in the air ↓+←→ down on the slant
    P.aim = u ? (mv ? 'fu' : 'u') : (!P.on && d) ? (mv ? 'fd' : 'd') : 'f';
    if (IN.p('a') && P.on) {
      if (d) {
        if (P.y < GROUND && !l && !r) { P.y += 2; P.on = 0; P.vy = 0.5; }   // drop off a car roof / a crate
        else { P.slide = 22; P.crouch = 0; Chip.sfx('slide'); return; }
      } else { P.vy = -5.1; P.on = 0; Chip.sfx('jump'); }
      P.crouch = 0;
    }
    if (!P.on && IN.r('a') && P.vy < -1.6) P.vy = -1.6;
    P.x = clamp(P.x + P.vx, S.cam + 10, Math.min(S.cam + SW - 10, this.L.len - 10));
    if (P.on && !this.standing(P.x, P.y)) { P.on = 0; P.vy = 0; }
    if (!P.on) {
      const y0 = P.y; P.vy = Math.min(P.vy + 0.22, 5.5); P.y += P.vy;
      if (P.vy > 0) { const land = this.solidAt(P.x, y0, P.y); if (land != null) { P.y = land; P.vy = 0; P.on = 1; P.land = 6; this.dust(P.x, P.y, 3); Chip.sfx('land'); } }
    }
    if (P.land > 0) P.land--;
    if (mv && P.on) { P.run++; P.runT = 14; } else if (P.on) { P.run = 0; if (P.runT > 0) P.runT--; }   // runT: the coat and scarf settle after a run
    this.fireArms(true);
    P.blink = (S.t % 220) < 6 ? 1 : 0;
  },
  // the coat, the scarf and the hair hang off the body on springs (こあ2 2026-12-14「もっと髪が動く感じ」「服も物理的に
  // 自然な揺れに」): they trail the body's motion in world space, lag behind a start, swing past when he stops or turns,
  // billow up when he falls and drag down when he rises, and bounce with each footfall. The hair is stiffer and quicker.
  stepCloth() {
    const S = this.S, P = S.P;
    const breeze = Math.sin(S.t * 0.031) * 0.12 + Math.sin(S.t * 0.077) * 0.05;   // the night wind down the street
    const tx = -P.vx * 1.15 - breeze, ty = P.on ? 0 : clamp(P.vy * 0.32, -1.2, 1.6);
    P.cvx = (P.cvx + (tx - P.cx) * 0.045) * 0.9; P.cx += P.cvx;
    P.cvy = (P.cvy + (ty - P.cy) * 0.07) * 0.86; P.cy += P.cvy;
    // the coat keeps the body's bob (hip rising and dropping through the stride, the crouch, the landing squat)
    const hb = this.hip()[1];
    if (P.hb != null && Math.abs(hb - P.hb) < 6) P.cy += (hb - P.hb) * 0.35;
    P.hb = hb;
    if (P.vx && P.on && !P.slide && P.run % 18 === 9) P.cvy -= 0.2;
    if (P.land === 6) P.cvy -= 0.5;
    this.stepHair(breeze);
    P.cph += 0.06 + Math.abs(P.cx) * 0.11 + Math.abs(P.cy) * 0.08;   // the ripple runs faster in a stronger wind
    if (P.cph > 628) P.cph -= 628;
  },
  // the cloth keys from the springs: wind behind him (+) or thrown forward (-), lift, ripple phase
  clothKey(pre) {
    const P = this.S.P, w = -P.cx * P.dir * 0.5, l = P.cy;
    let wi = 0, bd = 9; for (let i = 0; i < CLOTH_W.length; i++) { const d = Math.abs(CLOTH_W[i] - w); if (d < bd) { bd = d; wi = i; } }
    const li = l > 0.75 ? 2 : l > 0.25 ? 1 : 0;
    return pre + wi + '.' + li + '.' + (Math.floor(P.cph / (Math.PI / 3)) % 6);
  },
  // the hair (こあ2 12-14「髪の動きをもう少し物理的に正しい感じに」): its tips are a mass on a stiff spring held at the
  // crown, moved in the world. The crown is where the head is drawn this frame (stride bob, lean, the recoil throwing
  // the torso back, the hit throwing him back), so the hair is dragged after the head by its own inertia — left behind
  // as the head drops or snaps back, flung on when it stops — and the air pushes on it by how fast it moves through
  // it (streaming back on the run, lifting as he falls). P.hx/hy: the tips off their rest (x on screen, y up).
  stepHair(breeze) {
    const P = this.S.P, uk = this.upperKey(), um = META[uk] || {}, hd = um.hd || [-11, -24], hip = this.hip();
    let ax = P.x + (hip[0] + hd[0] + 11) * P.dir + this.bodyDX(), ay = P.y + hip[1] + hd[1] + 9;
    // the drawn crown jumps by whole pixels from one frame of the stride to the next; the neck and the scalp soften
    // that into a motion (without this every 1px snap would be a kick to the hair)
    if (P.tx != null && Math.abs(ax - P.ax) <= 10 && Math.abs(ay - P.ay) <= 10) { ax = P.ax + (ax - P.ax) * 0.5 + P.avx * 0.25; ay = P.ay + (ay - P.ay) * 0.45 + P.avy * 0.25; }
    // worked in the crown's frame: the tips feel the crown's acceleration as a push the other way (inertia)
    if (P.tx == null || Math.abs(ax - P.ax) > 10 || Math.abs(ay - P.ay) > 10) { P.tx = 0; P.ty = 0; P.tvx = 0; P.tvy = 0; P.avx = 0; P.avy = 0; }   // a jump cut
    else {
      const avx = ax - P.ax, avy = ay - P.ay;                           // the crown's velocity
      const aax = clamp(avx - P.avx, -3, 3), aay = clamp(avy - P.avy, -3, 3);   // and its acceleration
      // stiffness and damping (the gelled spikes are stiffer up and down than side to side), air drag
      const KX = 0.085, CX = 0.17, KY = 0.13, CY = 0.24, AIR = 0.05;
      P.tvx += -KX * P.tx - CX * P.tvx - aax + AIR * (-breeze * 3 - (avx + P.tvx));
      P.tvy += -KY * P.ty - CY * P.tvy - aay * 0.8 + AIR * 0.6 * (0 - (avy + P.tvy));
      P.tvx = clamp(P.tvx, -4, 4); P.tvy = clamp(P.tvy, -4, 4);
      P.tx += P.tvx; P.ty += P.tvy;
      const r = Math.hypot(P.tx, P.ty), lim = 4.5;                       // the hair can only bend so far
      if (r > lim) { P.tx *= lim / r; P.ty *= lim / r; const rv = (P.tvx * P.tx + P.tvy * P.ty) / (r * lim / r); if (rv > 0) { P.tvx -= rv * P.tx / lim; P.tvy -= rv * P.ty / lim; } }
      P.avx = avx; P.avy = avy;
    }
    P.ax = ax; P.ay = ay;
    P.hx = P.tx * 1.05; P.hy = -P.ty * 1.05;                              // P.tx/ty: the tips off their rest, relative to the crown
    P.hvx = P.tvx; P.hvy = P.tvy;
    this.stepHairKey();
  },
  // the picture of the body thrown back by its own shot or by a hit (the body itself stays put)
  bodyDX() {
    const P = this.S.P; let d = 0;
    if (P.fire > 0 && P.on && !P.vx && !P.slide) d -= P.dir * (P.fire > 3 ? 2 : 1);
    if (P.hurtT > 0) d -= P.dir * [0, 1, 1, 2, 2, 3, 3, 4, 4, 4, 4, 3, 2, 1, 0][P.hurtT];
    return d;
  },
  // the hair drawing on holds, like limited animation (こあ2 12-14「コマ割りが細かすぎて逆に変。髪はリミテッドアニメ的に」):
  // the physics (stepHair) runs smoothly underneath, but the picture only changes every HAIR_HOLD frames, between
  // a few strong poses (raked back / at rest / thrown forward, lifted / at rest / pressed), and a big jolt (stopping,
  // turning, the kick) cuts to its pose at once. Kept in S.P (P.hk) so the run-ahead copy holds it the same way.
  stepHairKey() {
    const S = this.S, P = S.P, rel = -P.hx * P.dir;
    const s = clamp(Math.round(rel * 1.9 / 2) * 2, -2, 4), v = P.hy > 1.2 ? (P.hy > 2.4 ? 3 : 1) : P.hy < -1.0 ? -2 : 0;
    const dist = Math.abs(rel) * 0.6 + Math.hypot(P.tvx || 0, P.tvy || 0) * 1.3 + Math.abs(P.hy) * 0.25;
    const tossed = dist > 1.0;
    if (P.hkT > 0) P.hkT--;
    const jolt = P.hs != null && (Math.abs(s - P.hs) >= 4 || Math.abs(v - P.hv) >= 3);
    if (P.hs == null || (P.hkT <= 0 && (s !== P.hs || v !== P.hv || tossed || P.hf)) || (jolt && P.hkT <= HAIR_HOLD - 4)) {
      P.hs = s; P.hv = v; P.hf = tossed ? 1 + ((P.hf || 0) % 3) : 0; P.hkT = HAIR_HOLD;
    }
    P.hk = 'r.hr.' + P.hs + '.' + P.hv + '.' + P.hf;
  },
  hairKey() { return this.S.P.hk || 'r.hr.0.0.0'; },
  // the upper body and its hair layer on top
  drawUpper(uk, hx, hy, flip, o) {
    const P = this.S.P, um = META[uk] || {}, hd = um.hd;
    spr(uk, hx, hy, flip, o);
    if (hd) spr(this.hairKey() + (um.ht ? '.' + um.ht : ''), hx + hd[0] * P.dir, hy + hd[1], flip, o);   // ht: the head turned up/down
  },
  drawCoat(lk, hx, hy, flip, o) {
    if (META['r.lo.' + lk] && META['r.lo.' + lk].ct) spr(this.clothKey('r.ct.'), hx, hy, flip, o);
  },
  // B: the right revolver where he aims; the left one, a beat later, at the nearest other gunman
  fireArms(right) {
    const S = this.S, P = S.P;
    if (P.cd > 0) P.cd--;
    if (P.fire > 0) P.fire--;
    if (P.ffire > 0) P.ffire--;
    const want = IN.p('b') || (IN.h('b') && P.held >= 11);
    if (IN.h('b')) P.held++; else P.held = 0;
    if (IN.p('b')) P.held = 0;
    if (want && P.cd <= 0) {
      P.cd = 9;
      if (right) this.fireRight();
      P.lq = right ? 5 : 1;    // the left gun's shot is queued
    }
    if (P.lq > 0 && --P.lq === 0) this.fireLeft(right);
  },
  muzzle() {
    const P = this.S.P, k = this.upperKey(), m = META[k] && META[k].mz || [20, -6], hip = this.hip();
    return [P.x + (hip[0] + m[0]) * P.dir, P.y + hip[1] + m[1]];
  },
  // the way the right gun points: front, up, down, or 45° up / down on the way he faces
  aimAngle() {
    const P = this.S.P, a = P.aim;
    if (a === 'u') return -Math.PI / 2;
    if (a === 'd') return Math.PI / 2;
    if (a === 'fu' || a === 'fd') return Math.atan2(a === 'fu' ? -1 : 1, P.dir);
    return P.dir > 0 ? 0 : Math.PI;
  },
  fireRight() {
    const S = this.S, P = S.P;
    P.fire = 0; const [mx, my] = this.muzzle();   // the shot leaves from the aimed gun, before the kick throws it up
    P.fire = 6;
    { const k = P.vx && P.on ? 0.4 : 1; P.cvx += P.dir * 0.7 * k; P.cvy -= 0.3 * k; }   // the kick jolts the coat (the hair follows the head: stepHair)
    const a = this.aimAngle();
    this.shot(mx, my, a);
    Chip.sfx('shot'); this.makeNoise(mx, 0);
    const [kx, ky] = this.muzzle();   // the flash sits on the gun as drawn (thrown up by the kick)
    this.fxAdd('f.flash.' + (S.t % 3), kx, ky, 0, 0, 3, { rot: a });
    this.fxAdd('a.steam.0', mx + Math.cos(a) * 2, my - 1, Math.cos(a) * 0.2, -0.35, 18, { a: 0.5 });   // a wisp of smoke stays at the muzzle
    this.deb('case', 0, P.x - P.dir * 2, my + 2, -P.dir * (0.6 + this.R()), -1.6 - this.R());
    if (S.tut) S.tut.shots = (S.tut.shots || 0) + 1;
  },
  // the left hand's target: the nearest enemy on screen that the right gun is not already pointing at
  leftTarget() {
    const S = this.S, P = S.P, cx = P.x, cy = P.y - 24;
    const ra = this.aimAngle();
    let best = null, bd = 1e9;
    const consider = (x, y, id) => {
      if (x < S.cam - 4 || x > S.cam + SW + 4 || y < 0) return;
      const a = Math.atan2(y - cy, x - cx); let da = Math.abs(a - ra); if (da > Math.PI) da = Math.PI * 2 - da;
      const dd = Math.hypot(x - cx, y - cy) + (da < 0.25 ? 400 : 0);     // the one in the right gun's line counts last
      if (dd < bd) { bd = dd; best = { x, y, id }; }
    };
    for (const e of S.en) { if (!this.alive(e) || (e.k === 'snipe' && e.st === 'hide')) continue; consider(e.x, e.y - KIND[e.k].h * 0.6, e.id); }
    if (S.H && !S.H.dead && S.H.x < S.cam + SW) consider(S.H.x, S.H.y - 30, 'H');
    if (S.B && S.B.hp > 0) consider(S.B.x - 20, S.B.y + 10, 'B');
    return best;
  },
  fireLeft(withRight) {
    const S = this.S, P = S.P, hip = this.hip(), uk = this.upperKey();
    const sh = META[uk] && META[uk].sh || [0, -11];
    const sx = P.x + (hip[0] + sh[0]) * P.dir, sy = P.y + hip[1] + sh[1];
    const tg = this.leftTarget();
    let a = tg ? Math.atan2(tg.y - sy, tg.x - sx) : (P.dir > 0 ? 0 : Math.PI);
    // snap to the arm's 8 frames (in facing-right space)
    let deg = a * 180 / Math.PI; if (P.dir < 0) deg = 180 - deg;
    let bi = 0, bd = 999; FAR_DIRS.forEach((dd, i) => { let df = Math.abs(((deg - dd) % 360 + 540) % 360 - 180); if (df < bd) { bd = df; bi = i; } });
    P.fdi = bi; P.ffire = 6;
    const m = META['r.fa.' + bi + '.1'] && META['r.fa.' + bi + '.1'].mz || [20, 0];
    const mx = sx + m[0] * P.dir, my = sy + m[1];
    if (!tg) { let rd = FAR_DIRS[bi]; if (P.dir < 0) rd = 180 - rd; a = rd * Math.PI / 180; }
    this.shot(mx, my, a);
    this.fxAdd('f.flash.' + ((S.t + 1) % 3), mx, my, 0, 0, 3, { rot: a });
    if (!withRight) Chip.sfx('shot'); else Chip.sfx('shot2');
  },
  shot(x, y, a) { this.S.sh.push({ x, y, vx: Math.cos(a) * 7, vy: Math.sin(a) * 7, a, t: 0, dmg: 1 }); },
  hip() { const k = this.lowerKey(); const m = META['r.lo.' + k]; return m ? m.hip : [0, -17]; },
  lowerKey() {
    const S = this.S, P = S.P;
    if (P.slide) return 'slide' + (P.slide > 16 ? 0 : P.slide > 6 ? 1 : 2);
    if (P.hurtT > 0 && P.on) return 'hurt';
    if (P.crouch) return P.vx ? 'cwalk' + ((P.run >> 2) % 6) : 'crouch';
    if (!P.on) return P.vy < -1.5 ? 'jump0' : P.vy < 1 ? 'jump1' : P.vy < 2.6 ? 'fall0' : 'fall1';
    if (P.land > 0) return 'land';
    if (P.vx) return 'run' + (Math.floor(P.run / 3) % 12);
    if (P.fire > 0 && !P.crouch) return P.fire > 3 ? 'shot0' : 'shot1';   // the knees take the kick
    return 'idle' + (Math.floor((S.t) / 8) % 6);
  },
  upperKey() {
    const S = this.S, P = S.P;
    if (P.slide) return 'r.up.slide' + (P.fire > 3 ? '.1' : P.fire > 0 ? '.2' : '');
    if (P.hurtT > 6) return 'r.up.fling';
    const fire = P.fire > 3 ? 1 : P.fire > 0 ? 2 : 0;
    if (P.crouch) return 'r.up.f.c.' + fire;
    const aim = P.aim, pose = P.vx && P.on ? 'r' : 's';
    if (aim === 'f' && pose === 's' && !fire) {
      if (S.sec <= 10 && S.mode === 'play') return ((S.t >> 3) & 1) ? 'r.up.f.s.0.gb' : 'r.up.f.s.0.g';   // the last seconds: jaw set, breathing hard
      return P.blink ? 'r.up.f.s.0.b' : ((S.t >> 4) & 1) ? 'r.up.f.s.0.br' : 'r.up.f.s.0';
    }
    // running: the hair is thrown about with the stride (rest, raked, thrown back), in step with the legs
    return 'r.up.' + aim + '.' + pose + '.' + fire;
  },
  hurt(src) {
    const S = this.S, P = S.P;
    if (P.inv > 0 || S.mode !== 'play' || S.lb > 0 || P.drop || S.god) return;
    if (S.tut && !S.tut.clock) { P.inv = 60; P.hurtT = 14; Chip.sfx('ouch'); S.shake = 4; S.tut.hit = 1; return; }
    const loss = this.diff(5, 8, 10);
    S.sec = Math.max(0, S.sec - loss); S.hits++;
    S.pops.push({ x: P.x, y: P.y - 50, t: 50, n: '-' + loss, c: '#ff5a4a', s: 1 });
    P.inv = 90; P.hurtT = 14; P.slide = 0; P.cvx += P.dir * 1.2; Chip.sfx('ouch'); S.shake = 6; S.flash = 3;
    if (S.sec <= 0) this.lastBreath();
  },
  die() {
    const S = this.S, P = S.P;
    S.mode = 'dying'; S.t = 0; S.lb = 0; P.vy = -2.6; P.vx = -P.dir * 1.0; P.on = 0; P.slide = 0;
    Chip.stop(); Chip.sfx('die'); S.shake = 10;
  },
  stepDying() {
    const S = this.S, P = S.P;
    if (S.t < 70) { P.x += P.vx; P.vy = Math.min(P.vy + 0.18, 4); P.y += P.vy; if (P.y >= GROUND && P.vy > 0) { P.y = GROUND; P.vy = -P.vy * 0.3; P.vx *= 0.4; if (Math.abs(P.vy) < 0.6) P.vy = 0; } }
    if (S.t === 50) Chip.play('miss');
    if (S.t > 170 && S.tut) { this.resetPlayer(false); S.mode = 'play'; S.t = 0; this.lesson(S.tut.i); return; }
    if (S.t > 170) {
      S.lives--;
      if (S.lives <= 0) {
        if (S.cont > 0) { S.mode = 'continue'; S.t = 0; S.cs = 0; Chip.play('cont'); }
        else { S.mode = 'gameover'; S.t = 0; Chip.play('over'); }
        return;
      }
      this.resetPlayer(false); S.mode = 'play'; S.t = 0; Chip.play(this.resumeSong(S));
    }
  },

  /* ---------------- the MURDER (the gang) ---------------- */
  alive(e) { return !DYING[e.st] && e.st !== 'dead'; },
  stepEnemies() {
    const S = this.S, P = S.P;
    for (const e of S.en) {
      e.t++; if (e.hit > 0) e.hit--;
      const K = KIND[e.k];
      if (DYING[e.st]) {
        e.x += e.vx; e.vx *= e.st === 'fly' ? 0.99 : 0.96;
        if (e.y < GROUND || e.vy < 0) {
          e.vy = Math.min(e.vy + 0.22, 5); e.y += e.vy;
          if (e.y >= GROUND) {
            e.y = GROUND;
            if (e.st === 'fly') { e.st = 'die'; e.t = 36; e.vy = -1.2; e.vx *= 0.5; this.dust(e.x, e.y, 3); Chip.sfx('thunk'); }   // lands, bounces, lies there
            else if (e.vy > 2.2) { e.vy = -e.vy * 0.3; this.dust(e.x, e.y, 2); } else e.vy = 0;
          }
        }
        if (e.t > (e.st === 'burn' ? 80 : 110)) e.gone = 1;
        continue;
      }
      if (e.x < S.cam - 90 || e.x > S.cam + SW + 140) { if (e.t > 240) e.gone = 1; continue; }
      const dx = P.x - e.x, adx = Math.abs(dx);
      if (e.k === 'snipe') { this.stepSniper(e); continue; }
      if (e.k === 'thrower') { this.stepThrower(e); continue; }
      if (e.k === 'jack') { this.stepJack(e); continue; }
      // grunts and brutes
      if (e.st === 'idle') {
        if (adx < 150 || e.hit) { e.st = 'shock'; e.t = 0; e.dir = dx < 0 ? -1 : 1; Chip.sfx('huh'); S.pops.push({ x: e.x, y: e.y - 50, t: 30, n: '!', c: '#fff2c8' }); }
        continue;
      }
      if (e.st === 'shock') { if (e.t > 26) { e.st = 'walk'; e.t = 0; e.cd = 20 + Math.floor(this.R() * 30); } continue; }
      if (e.st === 'panic') { e.x -= e.dir * 1.6; if (e.t > 50) { e.st = 'walk'; e.t = 0; } continue; }
      e.dir = dx < 0 ? -1 : 1;
      if (e.st === 'walk') {
        if (adx > e.want + 10) e.x += e.dir * K.sp; else if (adx < e.want - 30) e.x -= e.dir * K.sp * 0.7;
        if (--e.cd <= 0 && e.x > S.cam + 6 && e.x < S.cam + SW - 6 && (!S.tut || S.tut.fire)) { e.st = 'aim'; e.t = 0; e.low = e.k === 'grunt' && this.R() < 0.3 ? 1 : 0; }
      } else if (e.st === 'aim') {
        if (e.t >= this.diff(36, 28, 22)) { e.st = 'fire'; e.t = 0; e.burst = e.k === 'brute' ? 1 : this.diff(2, 3, 4); this.enemyFire(e); }
      } else if (e.st === 'fire') {
        if (e.k === 'grunt' && e.t % 6 === 0 && e.burst > 1) { e.burst--; this.enemyFire(e); }
        if (e.t > (e.k === 'brute' ? 30 : 24)) { e.st = 'walk'; e.t = 0; e.cd = Math.floor((64 + this.R() * 70) * this.diff(1.6, 1, 0.72)); }
      }
    }
    S.en = S.en.filter(e => !e.gone);
  },
  stepJack(e) {
    const S = this.S, P = S.P, dx = P.x - e.x;
    if (e.st === 'run') {
      e.dir = dx < 0 ? -1 : 1; e.x += e.dir * KIND.jack.sp * this.diff(0.8, 1, 1.15);
      if (Math.abs(dx) < 70 && Math.abs(dx) > 30 && this.R() < 0.06) { e.st = 'leap'; e.t = 0; e.vy = -4.2; e.vx = e.dir * 2.8; Chip.sfx('leap'); }
    } else if (e.st === 'leap') {
      e.x += e.vx; e.vy += 0.22; e.y += e.vy;
      if (e.y >= GROUND) { e.y = GROUND; e.st = 'skid'; e.t = 0; this.dust(e.x, e.y, 3); }
    } else if (e.st === 'skid') { e.x += e.dir * Math.max(0, 1.6 - e.t * 0.1); if (e.t > 24) { e.st = 'run'; e.t = 0; } }
    // a knife: touching Rook cuts him (sliding under a leap is safe)
    if (Math.abs(P.x - e.x) < 9 && Math.abs((P.y - this.ph() / 2) - (e.y - 16)) < 18) this.hurt(e);
  },
  stepThrower(e) {
    const S = this.S, P = S.P, dx = P.x - e.x;
    e.dir = dx < 0 ? -1 : 1;
    if (e.st === 'perch') { if (Math.abs(dx) < 230 && --e.cd <= 0) { e.st = 'aim'; e.t = 0; } }
    else if (e.st === 'aim') {
      if (e.t === 26) {
        // a fire bottle lobbed to land where Rook will be
        const tx = P.x + P.vx * 30, ty = GROUND, t = 46, vx = (tx - e.x) / t, vy = (ty - (e.y - 30) - 0.5 * 0.16 * t * t) / t;
        S.es.push({ k: 'bottle', x: e.x + e.dir * 6, y: e.y - 30, vx, vy, g: 0.16, t: 0, spin: 1 }); Chip.sfx('throw');
      }
      if (e.t > 40) { e.st = 'perch'; e.t = 0; e.cd = Math.floor(this.diff(150, 110, 80) + this.R() * 40); }
    }
  },
  stepSniper(e) {
    const S = this.S, P = S.P;
    if (e.st === 'hide') { if (--e.cd <= 0 && Math.abs(P.x - e.x) < 260) { e.st = 'show'; e.t = 0; Chip.sfx('creak'); } }
    else if (e.st === 'show') { if (e.t > 16) { e.st = 'laser'; e.t = 0; e.lx = P.x; e.ly = P.y - 20; } }
    else if (e.st === 'laser') {
      const lock = this.diff(70, 56, 44);
      if (e.t < lock - 14) { e.lx += (P.x - e.lx) * 0.12; e.ly += (P.y - 20 - e.ly) * 0.12; }
      if (e.t === lock) {
        const a = Math.atan2(e.ly - (e.y - 16), e.lx - e.x), sp = this.diff(4, 5, 6);
        S.es.push({ k: 'heavy', x: e.x, y: e.y - 16, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0 }); Chip.sfx('snipe');
        this.fxAdd('f.flash.1', e.x, e.y - 16, 0, 0, 3, { rot: a }); this.makeNoise(e.x, 0);
      }
      if (e.t > lock + 20) { e.st = 'hide'; e.t = 0; e.cd = Math.floor(this.diff(170, 130, 100) + this.R() * 40); }
    }
  },
  enemyFire(e) {
    const S = this.S, P = S.P;
    e.ft = S.t;
    const key = 'e.' + e.k + '.' + (e.low ? 'cfire' : 'fire') + '0', m = META[key] && META[key].mz || [20, -24];
    const mx = e.x + m[0] * e.dir, my = e.y + m[1];
    if (e.k === 'brute') {
      for (let i = -1; i <= 1; i++) S.es.push({ k: 'pellet', x: mx, y: my, vx: e.dir * this.diff(2.0, 2.4, 2.8), vy: i * 0.32, t: 0, life: 70 });
      Chip.sfx('shotgun'); S.shake = Math.max(S.shake, 2);
    } else {
      const sp = this.diff(1.8, 2.3, 2.7);
      S.es.push({ k: 'enemy', x: mx, y: my, vx: e.dir * sp, vy: 0, t: 0 }); Chip.sfx('eshot'); this.makeNoise(mx, 0);
    }
    this.fxAdd('f.flash.' + (S.t % 3), mx, my, 0, 0, 3, { rot: e.dir > 0 ? 0 : Math.PI });
  },
  // a hit: white flash; at 0 hp the death — flung back, or charred by an explosion
  hitEnemy(e, dmg, sx, burn) {
    const S = this.S;
    if (!this.alive(e)) return false;
    if (e.k === 'snipe' && e.st === 'hide') return false;
    e.hp -= dmg; e.hit = 5;
    if (e.st === 'idle') { e.st = 'shock'; e.t = 0; }
    if (e.hp > 0) { Chip.sfx('tink'); return true; }
    this.killEnemy(e, sx, burn);
    return true;
  },
  killEnemy(e, sx, burn) {
    const S = this.S, K = KIND[e.k];
    // which death: flung back (A), charred (B), a gut-shot crumple (C) or cartwheeling through the air from a blast (D)
    let st = burn ? 'burn' : 'die';
    if (e.k !== 'snipe') { if (burn && this.R() < 0.5) st = 'fly'; else if (!burn && e.y >= GROUND && this.R() < 0.4) st = 'crum'; }
    const away = Math.sign(e.x - sx || 1);
    e.st = st; e.t = 0; e.vx = away * (burn ? 1.2 : 1.6 + this.R()); e.vy = e.y < GROUND ? -1.5 : -2.6;
    if (st === 'crum') { e.vx = away * 0.25; e.vy = 0; }
    if (st === 'fly') { e.vx = away * (1.8 + this.R()); e.vy = -5 - this.R() * 1.5; }
    S.kills++;
    if (S.tut) S.tut.kills = (S.tut.kills || 0) + 1;
    this.addScore(K.pts, e.x, e.y - 44);
    if (S.lb > 0) this.revive();
    this.addSec(this.diff(K.sec + 1, K.sec, Math.max(1, K.sec - 1)));
    Chip.sfx(burn ? 'scream2' : 'scream');
    // the mask flies off
    if (st !== 'burn' && e.k !== 'snipe') this.fxAdd('f.deb.paper.0', e.x, e.y - 34, e.vx * 0.6, -2.4, 50, { g: 0.15, spin: 'f.deb.paper.', n: 4 });
    // a brute always drops a pocket watch; others now and then
    S.dropK++;
    if (e.k === 'brute' || (S.gm === 'easy' && S.dropK % 5 === 0)) this.dropWatch(e.x, e.y - 20);
    // the ones nearby lose their nerve
    for (const o of S.en) if (o !== e && o.k === 'grunt' && this.alive(o) && o.st === 'walk' && Math.abs(o.x - e.x) < 44 && this.R() < 0.35) { o.st = 'panic'; o.t = 0; o.dir = o.x < S.P.x ? 1 : -1; }
  },
  dropWatch(x, y) { const S = this.S; S.items.push({ k: 'watch', x, y, vx: (this.R() - 0.5) * 1.2, vy: -2.2, t: 0 }); },
  stepItems() {
    const S = this.S, P = S.P;
    for (const it of S.items) {
      it.t++;
      if (it.vy || it.y < GROUND - 8) { it.vy += 0.18; it.y += it.vy; it.x += it.vx; if (it.y >= GROUND - 8) { it.y = GROUND - 8; it.vy = Math.abs(it.vy) > 1 ? -it.vy * 0.4 : 0; it.vx *= 0.6; } }
      if (Math.abs(it.x - P.x) < 12 && it.y > P.y - 40 && it.y < P.y + 4 && S.mode === 'play') {
        it.gone = 1; this.addSec(this.diff(8, 6, 5)); this.addScore(500); Chip.sfx('watch');
        if (S.lb > 0) this.revive();
      }
      if (it.t > 600 || it.x < S.cam - 20) it.gone = 1;
    }
    S.items = S.items.filter(i => !i.gone);
    // fire on the street from the bottles
    for (const f of S.flames) { f.t++; if (f.t > 110) f.gone = 1; else if (f.t > 6 && Math.abs(P.x - f.x) < 10 && P.y > GROUND - 6 && S.mode === 'play') this.hurt(f); }
    S.flames = S.flames.filter(f => !f.gone);
  },

  /* ---------------- shots ---------------- */
  ph() { const P = this.S.P; return P.slide ? 13 : P.crouch ? 24 : 36; },
  stepShotsOnly() {
    // during the slow-down Rook's own rounds still fly at full speed
    const S = this.S;
    this.moveRook();
  },
  stepShots() {
    const S = this.S;
    this.moveRook();
    this.moveEnemyShots();
  },
  moveRook() {
    const S = this.S, L = this.L;
    for (const s of S.sh) {
      s.t++; s.x += s.vx; s.y += s.vy;
      if (s.x < S.cam - 20 || s.x > S.cam + SW + 20 || s.y < -20 || s.y > SH) { s.gone = 1; continue; }
      if (s.y >= GROUND && s.vy > 0) { s.gone = 1; this.fxAdd('f.spark.2', s.x, GROUND - 1, 0, 0, 6); continue; }
      for (const e of S.en) {
        if (!this.alive(e)) continue;
        const K = KIND[e.k];
        if (Math.abs(s.x - e.x) < K.w + 2 && s.y > e.y - K.h && s.y < e.y) {
          if (this.hitEnemy(e, s.dmg, s.x - s.vx)) { s.gone = 1; this.fxAdd('f.spark.' + (S.t % 2), s.x, s.y, 0, 0, 6); break; }
        }
      }
      if (s.gone) continue;
      for (const q of S.es) if ((q.k === 'bottle' || q.k === 'rocket') && !q.gone && Math.abs(q.x - s.x) < 7 && Math.abs(q.y - s.y) < 7) {
        q.gone = 1; s.gone = 1; this.addScore(100, q.x, q.y - 8);
        if (q.k === 'rocket') this.boom(q.x, q.y, 1); else { this.burst(q.x, q.y, 'amber', 4, { dir: Math.sign(q.vx) || 1 }); Chip.sfx('glass'); }
      }
      if (s.gone) continue;
      if (this.lifeShot(s)) { s.gone = 1; continue; }
      for (const p of L.props) {
        if (!p.hp || this.gone(p)) continue;
        const top = GROUND - (p.top ? p.top[1] : p.h);
        if (Math.abs(s.x - p.x) < p.w / 2 && s.y > top && s.y < GROUND) { s.gone = 1; this.hitProp(p, s.dmg, s.x, s.y); break; }
      }
      if (s.gone) continue;
      if (S.H && this.midHitTest(s)) { s.gone = 1; this.fxAdd('f.spark.' + (S.t % 2), s.x, s.y, 0, 0, 6); continue; }
      if (S.B && this.bossHitTest(s)) { s.gone = 1; this.fxAdd('f.spark.' + (S.t % 2), s.x, s.y, 0, 0, 6); }
    }
    S.sh = S.sh.filter(s => !s.gone);
  },
  moveEnemyShots() {
    const S = this.S, P = S.P;
    for (const q of S.es) {
      q.t++;
      if (q.acc) q.vx += q.acc;
      if (q.g) q.vy += q.g;
      q.x += q.vx; q.y += q.vy;
      if (q.k === 'rocket' && q.t % 3 === 0) this.fxAdd('f.puff.0', q.x - q.vx * 3, q.y - q.vy * 3, 0, -0.2, 16, { anim: 'f.puff.', n: 4, rate: 4 });
      if (q.x < S.cam - 30 || q.x > S.cam + SW + 30 || q.y > SH + 10 || q.t > (q.life || 400)) { q.gone = 1; continue; }
      if (q.y >= GROUND - 2 && q.vy > 0) {
        if (q.k === 'bottle') { q.gone = 1; Chip.sfx('fire'); this.burst(q.x, GROUND - 4, 'amber', 3, { dir: Math.sign(q.vx) || 1, sy: 0.6 }); for (let i = -1; i <= 1; i++) S.flames.push({ x: q.x + i * 12, t: -Math.abs(i) * 4 }); this.addScorch(q.x, 's'); continue; }
        if (q.k === 'rocket' || q.k === 'shell') { q.gone = 1; this.boom(q.x, GROUND - 6, 1); continue; }
        if (q.vy > 0.5) { q.gone = 1; this.fxAdd('f.spark.2', q.x, GROUND - 1, 0, 0, 6); continue; }
      }
      const ph = this.ph();
      if (S.tut && P.slide && !q.under && Math.abs(q.x - P.x) < 6 && q.y < P.y - 13 && q.y > P.y - 38) { q.under = 1; S.tut.dodge = (S.tut.dodge || 0) + 1; }
      if (S.mode === 'play' && !P.drop && Math.abs(q.x - P.x) < (q.k === 'rocket' ? 8 : 6) && q.y > P.y - ph && q.y < P.y + 2) {
        q.gone = 1; if (q.k === 'rocket') this.boom(q.x, q.y, 1); this.hurt(q);
      }
    }
    S.es = S.es.filter(q => !q.gone);
  },
  hitProp(p, dmg, x, y) {
    const S = this.S, d = S.pd[p.id] || (S.pd[p.id] = { dmg: 0 });
    d.dmg += dmg; d.hitT = S.t;
    this.fxAdd('f.spark.' + (S.t % 4), x, y, 0, 0, 6);
    if (p.can && d.dmg >= p.hp) {   // a trash can is kicked off down the street
      d.gone = 1; Chip.sfx('clang'); this.addScore(100, p.x, GROUND - 24);
      this.fxAdd('p.can.1', p.x, GROUND - 2, Math.sign(p.x - S.P.x || 1) * 2.4, -3.4, 90, { g: 0.2, spin: 1, bounce: 1 });
      return;
    }
    if (p.stages) {
      const st = p.stages.filter(h => d.dmg >= h).length - 1;
      if (st > (d.st || 0)) {
        d.st = st;
        if (st === 1) { Chip.sfx('glass'); this.burst(x, y, 'cglass', 6, { w: 30 }); }
        if (st >= p.stages.length - 1) { d.wreck = 1; d.wt = S.t; this.addScorch(p.x, 'car'); this.boom(p.x, GROUND - 14, 0); this.addScore(1000, p.x, GROUND - 40); this.burst(p.x, GROUND - 16, p.bits || 'car', 10, { w: 60, sx: 1.4, sy: 1.3 }); }
      } else Chip.sfx('thunk');
      return;
    }
    if (d.dmg >= p.hp) {
      d.gone = 1; this.addScore(200, p.x, GROUND - p.h);
      this.burst(p.x, GROUND - p.h / 2, p.bits || 'wood', 9);
      if (p.boom) { this.boom(p.x, GROUND - 12, 0); for (const k of [-7, 5]) S.bf.push({ x: p.x + k, t: 0, life: 300 + Math.floor(this.R() * 160) }); this.addScorch(p.x, 's'); } else Chip.sfx(p.bits === 'glass' ? 'glass' : 'crash');
      if (p.drop === 'watch') this.dropWatch(p.x, GROUND - p.h);
      if (p.spout) d.spout = S.t;
    } else Chip.sfx(p.bits === 'metal' ? 'tink' : 'thunk');
  },
  // a break: the pieces fly away from where the shot came from (o.dir), up and out; glass also throws a spray of grains
  burst(x, y, mat, n, o) {
    const S = this.S, R = () => this.R(); o = o || {};
    const dir = o.dir || Math.sign(x - S.P.x) || 1, cnt = META.deb || {};
    for (const [m, k] of RECIPE[mat] || RECIPE.wood) {
      const c = Math.max(k >= 0.5 ? 1 : 0, Math.round(n * k + (R() - 0.5)));
      for (let i = 0; i < c; i++) {
        const nv = cnt[m] || 1, v = Math.min(nv - 1, Math.floor(Math.pow(R(), m === 'glass' ? 1.5 : 1) * nv));
        const heavy = (m === 'brick' || m === 'conc' || m === 'tyre') ? 0.7 : 1, big = 1 - v / (nv * 2.2);
        this.deb(m, v, x + (R() - 0.5) * (o.w || 10), y + (R() - 0.5) * (o.h || 8),
          (dir * (0.4 + R() * 2.6) * big + (R() - 0.5) * 1.8) * heavy * (o.sx || 1), (-(0.8 + R() * 3.2) * heavy + (o.vy || 0)) * (o.sy || 1));
      }
    }
    const gr = (DEB[(RECIPE[mat] || RECIPE.wood)[0][0]] || {}).gr;
    if (gr) for (let i = 0, c = Math.round(n * (mat === 'glass' || mat === 'cglass' ? 3 : 1.5)); i < c; i++)
      this.deb('px', 0, x + (R() - 0.5) * 8, y + (R() - 0.5) * 6, (dir * R() * 2.4 + (R() - 0.5) * 2) * (o.sx || 1), -(0.5 + R() * 3) + (o.vy || 0), { c: gr[i & 1] });
    if (mat === 'brick') for (let i = 0; i < 3; i++) this.fxAdd('f.dust.0', x + (R() - 0.5) * 12, y + 4, (R() - 0.5) * 0.6, -0.3, 18, { anim: 'f.dust.', n: 4, rate: 5 });
  },
  deb(m, v, x, y, vx, vy, o) {
    const S = this.S; if (!S.db) S.db = [];
    if (S.db.length > 220) S.db.shift();
    S.db.push(Object.assign({ m, v, x, y, vx, vy, a: Math.floor(this.R() * 12), w: (this.R() - 0.5) * 2 * ((DEB[m] || {}).sp || 0.6), z: Math.floor(this.R() * 11) - 2, b: 0 }, o || {}));
  },
  // the pieces fall, tumble, bounce lower and lower, skid and come to rest on the pavement, where they stay (S.gd)
  stepDebris() {
    const S = this.S, P = S.P, R = () => this.R(); if (!S.db) S.db = []; if (!S.gd) S.gd = [];
    const cam = S.cam, keep = [];
    for (const d of S.db) {
      const M = d.m === 'px' ? { e: 0.25, fr: 0.5, g: 0.2, dr: 0.99 } : DEB[d.m];
      const floor = GROUND - 1 + d.z;
      if (d.slide) {   // skidding along the ground
        d.x += d.vx; d.vx *= 0.82;
        if (Math.abs(d.vx) < 0.15) { this.restDeb(d); continue; }
        keep.push(d); continue;
      }
      d.vy += M.g; d.vx *= M.dr;
      if (M.vmax) { d.vy = Math.min(d.vy, M.vmax); if (M.sway) d.vx += Math.sin((S.t + d.z * 13) * 0.12) * 0.06; }
      d.x += d.vx; d.y += d.vy; d.a += d.w;
      if (d.y >= floor && d.vy > 0) {
        const hit = d.vy; d.y = floor; d.b++;
        // a big pane hitting hard breaks again into smaller shards and grit
        if ((d.m === 'glass' || d.m === 'cglass') && d.v >= 3 && hit > 2.4 && d.b === 1) {
          for (let i = 0; i < 2 + (d.v > 5 ? 1 : 0); i++) this.deb(d.m, Math.floor(R() * Math.min(3, d.v)), d.x, floor - 1, d.vx * 0.6 + (R() - 0.5) * 2, -(0.6 + R() * 1.6));
          for (let i = 0; i < 4; i++) this.deb('px', 0, d.x, floor - 1, d.vx * 0.5 + (R() - 0.5) * 2.4, -(0.4 + R() * 1.4), { c: DEB[d.m].gr[i & 1] });
          if ((S.dsfx || 0) < S.t) { Chip.sfx('glass'); S.dsfx = S.t + 10; }
          continue;
        }
        d.vy = -hit * M.e * (0.7 + R() * 0.6); d.vx *= M.fr;
        d.w = (R() - 0.5) * 2 * (M.sp || 0.5) * Math.min(1.5, Math.abs(d.vx) + 0.4);
        if (d.m !== 'px' && hit > 2 && d.b === 1 && (S.dsfx || 0) < S.t && (d.m === 'metal' || d.m === 'bolt' || d.m === 'case')) { Chip.sfx('tink'); S.dsfx = S.t + 8; }
        if (Math.abs(d.vy) < 0.7 || M.e === 0) { d.vy = 0; if (Math.abs(d.vx) > 0.3 && d.m !== 'paper') { d.slide = 1; keep.push(d); } else this.restDeb(d); continue; }
      }
      if (d.x < cam - 60 || d.x > cam + SW + 60 || d.y > SH + 20) continue;
      keep.push(d);
    }
    S.db = keep;
    // what lies on the pavement: kicked along by a slide or a running boot (the light stuff), forgotten off-screen
    const kick = P && P.on && (P.slide || P.vx) && S.mode === 'play';
    S.gd = S.gd.filter(q => {
      if (q.x < cam - 40) return false;
      if (kick && q.m !== 'px' && DEB[q.m].lt && Math.abs(q.x - P.x) < (P.slide ? 9 : 5) && Math.abs(GROUND - 1 + q.z - P.y) < 6 && R() < (P.slide ? 0.5 : 0.08)) {
        this.deb(q.m, q.v, q.x, q.y - 1, P.vx * (0.5 + R() * 0.6) + (R() - 0.5), -(0.6 + R() * (P.slide ? 1.8 : 0.8)), { z: q.z });
        return false;
      }
      return true;
    });
  },
  restDeb(d) {
    const S = this.S; if (S.gd.length > 180) S.gd.shift();
    S.gd.push({ m: d.m, v: d.v, x: Math.round(d.x), y: GROUND - 1 + d.z, z: d.z, L: (d.v + Math.round(d.x)) & 1, c: d.c, t: S.t });
  },
  // a blast throws everything near it back into the air
  blastDebris(x, y, r) {
    const S = this.S, R = () => this.R(); if (!S.gd) return;
    S.gd = S.gd.filter(q => {
      if (Math.abs(q.x - x) > r || q.m === 'px') return true;
      const s = Math.sign(q.x - x) || 1, f = 1 - Math.abs(q.x - x) / r;
      this.deb(q.m, q.v, q.x, q.y - 1, s * (1 + R() * 2.5) * f, -(1.5 + R() * 3) * f - 0.5, { z: q.z, c: q.c });
      return false;
    });
  },
  drawDebrisGround(cam, t) {
    const S = this.S, g = D.g; if (!S.gd) return;
    for (const q of S.gd) {
      const X = q.x - cam; if (X < -12 || X > SW + 12) continue;
      if (q.m === 'px') { g.fillStyle = q.c; g.fillRect(X, q.y, 1, 1); continue; }
      spr('g.' + q.m + '.' + q.v + '.L' + q.L, X, q.y + 1);
      // wet glass and steel on the pavement catch the lamps now and then: a twinkle
      if (DEB[q.m].tw && ((q.x * 7 + q.z * 31 + (t >> 2)) % 53) === 0) {
        g.fillStyle = '#ffffff'; g.fillRect(X, q.y - 1, 1, 1);
        g.fillStyle = 'rgba(220,250,255,0.6)'; g.fillRect(X - 1, q.y - 1, 3, 1); g.fillRect(X, q.y - 2, 1, 3);
      }
    }
  },
  drawDebrisAir(cam) {
    const S = this.S, g = D.g; if (!S.db) return;
    for (const d of S.db) {
      const X = d.x - cam; if (X < -16 || X > SW + 16) continue;
      if (d.m === 'px') { g.fillStyle = d.c; g.fillRect(Math.round(X), Math.round(d.y), 1, 1); continue; }
      const k = d.slide ? 'L' + ((d.v + 1) & 1) : (((Math.floor(d.a) % 12) + 12) % 12);
      spr('g.' + d.m + '.' + d.v + '.' + k, X, d.y + (d.slide ? 1 : 0));
    }
  },

  /* ---------------- effects ---------------- */
  fxAdd(k, x, y, vx, vy, life, o) { const S = this.S; if (S.fx.length > 160) S.fx.shift(); S.fx.push(Object.assign({ k, x, y, vx, vy, t: 0, life }, o || {})); },
  stepFx(slow) {
    const S = this.S;
    for (const f of S.fx) {
      f.t++; f.x += f.vx; f.y += f.vy;
      if (f.g) { f.vy += f.g; if (f.bounce && f.y > GROUND - 2 && f.vy > 0) { f.vy *= -0.35; f.vx *= 0.6; f.y = GROUND - 2; if (Math.abs(f.vy) < 0.5) { f.vy = 0; f.g = 0; f.vx = 0; } } }
    }
    S.fx = S.fx.filter(f => f.t < f.life);
    if (!slow) { for (const p of S.pops) { p.t--; p.y -= 0.4; } S.pops = S.pops.filter(p => p.t > 0); }
  },
  // explosions: size 0 big (20 frames), 1 small (10), 2 medium (14); they hurt the gang nearby (and Rook, a little)
  boom(x, y, small, noHurt) {
    const S = this.S;
    const k = small === 1 ? 'xs' : small === 2 ? 'xm' : 'xb', n = small === 1 ? 10 : small === 2 ? 14 : 20;
    this.fxAdd('x.' + k + '.0', x, y + (k === 'xb' ? 18 : 8), 0, 0, n * 3, { anim: 'x.' + k + '.', n, rate: 3 });
    this.blastDebris(x, y, small === 1 ? 30 : 60);
    if (!small) { S.shake = Math.max(S.shake, 9); this.burst(x, y, 'metal', 6, { sx: 1.3 }); for (let i = 0; i < 5; i++) this.fxAdd('f.spark.0', x, y, (this.R() - .5) * 5, -1 - this.R() * 3, 24, { g: 0.12, spin: 'f.spark.', n: 4 }); }
    Chip.sfx(small === 1 ? 'boom1' : 'boom2'); this.makeNoise(x, 1);
    const r = small === 1 ? 20 : 34;
    for (const e of S.en) if (this.alive(e) && e.k !== 'snipe' && Math.abs(e.x - x) < r && Math.abs(e.y - 18 - y) < 32) this.hitEnemy(e, small === 1 ? 2 : 6, x, true);
    for (const p of this.L.props) if (p.hp && !this.gone(p) && Math.abs(p.x - x) < r && !(p.stages && (S.pd[p.id] || {}).wreck)) this.hitProp(p, small === 1 ? 1 : 4, p.x, GROUND - 8);
    if (!noHurt && S.mode === 'play' && Math.abs(S.P.x - x) < r * 0.6 && Math.abs(S.P.y - 18 - y) < 26) this.hurt();
  },
  dust(x, y, n) { for (let i = 0; i < n; i++) this.fxAdd('f.dust.0', x + (i - n / 2) * 4, y, (i - n / 2) * 0.3, -0.2, 16, { anim: 'f.dust.', n: 4, rate: 4 }); },

  /* ---------------- stage clear ---------------- */
  stageClear() {
    const S = this.S; S.mode = 'clear'; S.t = 0; Chip.stop(); Chip.play('clear');
    S.bonus = { time: Math.round(S.sec) * 100, kills: S.kills * 50, life: (S.hits === 0 ? 10000 : 0) };
    S.bonusPaid = 0;
  },
  stepClear() {
    const S = this.S; this.stepFx();
    const b = S.bonus, total = b.time + b.kills + b.life;
    if (S.t > 150 && S.bonusPaid < total) { const k = Math.min(total - S.bonusPaid, 300); S.bonusPaid += k; this.addScore(k); if (S.t % 4 === 0) Chip.sfx('count'); }
    if (S.t > 600 || (S.t > 260 && S.bonusPaid >= total && (IN.p('a') || IN.p('st')))) {
      if (S.bonusPaid < total) this.addScore(total - S.bonusPaid);
      S.mode = 'gameover'; S.fin = 1; S.t = 0; Chip.play('allclear');
    }
  },

  /* ---------------- continue / game over / entry / attract ---------------- */
  stepSelect() {
    const S = this.S;
    if (IN.p('u') || IN.p('l')) { S.sel = (S.sel + 3) % 4; Chip.sfx('move'); }
    if (IN.p('d') || IN.p('r')) { S.sel = (S.sel + 1) % 4; Chip.sfx('move'); }
    if ((IN.p('a') || IN.p('st')) && S.t > 6) this.pickMode(S.sel);
  },
  pickMode(i) {
    if (i === 3) { this.startTutorial(); return; }
    this.newGame(['easy', 'normal', 'arcade'][i]); if (this.onStart) this.onStart();
  },
  stepContinue() {
    const S = this.S, n = 9 - Math.floor(S.t / 60);
    if (S.t > 20 && (IN.p('l') || IN.p('r') || IN.p('u') || IN.p('d'))) { S.cs ^= 1; Chip.sfx('move'); }
    if (S.t > 30 && (IN.p('a') || IN.p('st'))) {
      if (S.cs === 0) { S.cont--; S.conts++; S.lives = 3; S.score = 0; S.nextLife = 30000; Chip.sfx('coin'); this.resetPlayer(false); S.mode = 'play'; S.t = 0; Chip.play(this.resumeSong(S)); return; }
      S.cont = 0; S.mode = 'gameover'; S.t = 0; Chip.play('over'); return;
    }
    if (n < 0) { S.cont = 0; S.mode = 'gameover'; S.t = 0; Chip.play('over'); return; }
    if (S.t % 60 === 0 && S.t > 0) Chip.sfx('raven');
  },
  afterGame() {
    const S = this.S, sc = this.scores();
    if (S.score > sc[sc.length - 1].s) { S.mode = 'entry'; S.t = 0; const last = BB.load().name; S.name = (typeof last === 'string' && last.length === 3 ? last : 'AAA').split(''); S.ni = 0; Chip.play('entry'); }
    else { this.S = this.attractState(); Chip.play('title'); if (this.onEnd) this.onEnd(); }
  },
  stepEntry() {
    const S = this.S, AL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ.-♥★';
    let k = AL.indexOf(S.name[S.ni]);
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
    const sc = this.scores().concat([{ n: S.name.join(''), s: S.score }]).sort((a, b) => b.s - a.s).slice(0, 10);
    r.scores[this.boardKey(S.gm)] = sc; r.name = S.name.join(''); BB.save(r);
    this.S = this.attractState(); this.S.mode = 'scores'; this.S.board = S.gm; this.S.hl = S.name.join('') + S.score;
    Chip.play('title'); if (this.onEnd) this.onEnd();
  },
  stepAttract() {
    const S = this.S, len = S.mode === 'title' ? 720 : 480;
    if (S.t > len) { S.mode = S.mode === 'title' ? 'cast' : S.mode === 'cast' ? 'scores' : 'title'; S.t = 0; if (S.mode === 'scores') S.board = ['normal', 'arcade', 'easy'][(this.boardTurn = (this.boardTurn || 0) + 1) % 3]; }
  },

  /* ================= draw ================= */
  draw(ctx) {
    const prev = D.use(ctx), S = this.S;
    if (!ready()) { D.rect(0, 0, SW, SH, '0'); D.text('LOADING', 160, 116, '7', { a: 'c' }); D.use(prev); return; }
    const m = S.mode;
    if (m === 'title' || m === 'cast' || m === 'scores') this.drawAttract();
    else if (m === 'select') this.drawSelect();
    else if (m === 'entry') this.drawEntry();
    else if (m === 'continue') this.drawContinue();
    else if (m === 'gameover') { if (S.fin) this.drawTheEnd(); else this.drawOver(); }
    else {
      this.drawWorld();
      this.drawHud();
      if (m === 'intro') this.drawIntro();
      if (m === 'clear') { if (S.tut) this.drawTutClear(); else this.drawClear(); }
      if (S.tut && m !== 'clear' && this.drawTutCap) this.drawTutCap();
    }
    D.use(prev);
  },
  _spr: spr, _sprRot: sprRot, _layers: LAYERS,
  // Rook posed outside play (title, cast, select, the skits): the cloth and hair layers set by hand, not by the springs.
  // o: w/l/ph the cloth's wind level, lift and ripple phase; hs/hv/hf the hair's rake, lift, flutter; far: the far arm frame
  _rookAt(x, y, lk, uk, flip, o) {
    o = o || {};
    const hip = META['r.lo.' + lk].hip, um = META[uk] || {}, d = flip ? -1 : 1, hx = x + hip[0] * d, hy = y + hip[1];
    const ck = (o.w == null ? 1 : o.w) + '.' + (o.l || 0) + '.' + ((o.ph || 0) % 6);
    if (o.sc !== false) { const kn = um.kn || [3, -11]; spr('r.sc.' + ck, hx + kn[0] * d, hy + kn[1], flip); }
    if (o.far) { const sh = um.sh || [0, -11]; spr(o.far, hx + sh[0] * d, hy + sh[1], flip); }
    if (META['r.lo.' + lk].ct) spr('r.ct.' + ck, hx, hy, flip, o.o);
    spr('r.lo.' + lk, x, y, flip, o.o); spr(uk, hx, hy, flip, o.o);
    if (um.hd) spr('r.hr.' + (o.hs || 0) + '.' + (o.hv || 0) + '.' + (o.hf || 0) + (um.ht ? '.' + um.ht : ''), hx + um.hd[0] * d, hy + um.hd[1], flip, o.o);
  },
  // the parallax: sky fixed, far skyline 0.15, tenements 0.45 (sinking as the street opens onto the square), the street 1.0
  drawBack(cam, t) {
    const g = D.g;
    g.drawImage(LAYERS.st1sky, 0, 0);
    this.drawLightning(t);    // only the sky flashes: the skyline and the tenements stand dark against it
    const far = LAYERS.st1far, mid = LAYERS.st1mid;
    const fx = -Math.round(cam * 0.15) % far.width; g.drawImage(far, fx, GROUND - 140); g.drawImage(far, fx + far.width, GROUND - 140);
    const open = clamp((cam - 1640) / 296, 0, 1), sink = Math.round(open * open * (3 - 2 * open) * 64);
    const mx = -Math.round(cam * 0.45) % mid.width; g.drawImage(mid, mx, GROUND - 214 + sink); g.drawImage(mid, mx + mid.width, GROUND - 214 + sink);
  },
  drawNear(cam) { const g = D.g, n = LAYERS.st1near; g.drawImage(n, cam, 0, SW, SH, 0, 0, SW, SH); },
  drawWorld() {
    const S = this.S, L = this.L, g = D.g, cam = Math.round(S.cam), t = S.t;
    const sx = S.shake ? ((t & 1) ? 1 : -1) * Math.min(3, S.shake >> 1) : 0, sy = S.shake ? ((t & 2) ? 1 : -1) * Math.min(2, S.shake >> 2) : 0;
    g.save(); g.translate(sx, sy);
    this.drawBack(cam, t);
    this.drawTrain(cam, t);
    this.drawNear(cam);
    this.drawNeon(cam, t);
    this.drawLampGlow(cam);
    this.drawLifeBack(cam, t);
    // snipers in their windows
    for (const e of S.en) if (e.k === 'snipe') this.drawSniper(e, cam);
    // soot marks on the pavement
    if (S.scorch) for (const q of S.scorch) spr('fx.scorch.' + q.k, q.x - cam, GROUND + (q.k === 'car' ? 0 : 2));
    // props
    for (const p of L.props) {
      if (p.x + p.w / 2 < cam - 8 || p.x - p.w / 2 > cam + SW + 8) continue;
      const d = S.pd[p.id];
      if (d && d.gone) { if (d.spout) this.drawSpout(p.x - cam, t - d.spout); continue; }
      const key = p.stages ? 'p.' + p.k + '.' + (d && d.st || 0) : p.can ? 'p.' + p.k + '.' + (d && d.dmg ? 1 : 0) : 'p.' + p.k;
      spr(key, p.x - cam, GROUND, false, d && !d.wreck && t - d.hitT < 3 ? { w: 1 } : null);
      if (d && d.wreck) this.drawCarFire(p, d, cam, t);
    }
    this.drawFires(cam, t);
    this.drawLifeFront(cam, t);
    this.drawDebrisGround(cam, t);
    // fire bottles: a whoosh, a steady burn, then it gutters out
    for (const f of S.flames) if (f.t >= 0) { const v = (f.x | 0) % 3; this.flameAt(f.t < 14 || (f.t < 70 && v === 1) ? 'm' : 's', v, f.x - cam, GROUND + 2, t + v * 5, f.t > 90 ? (110 - f.t) / 20 : null, true); if (f.t < 90) this.glowAt(f.x - cam, GROUND - 6, 0.35); }
    if (S.bf) for (const b of S.bf) { const k = 1 - b.t / b.life; this.flameAt(k > 0.5 ? 'm' : 's', (b.x | 0) % 3, b.x - cam, GROUND + 2, t + (b.x | 0), k < 0.15 ? k / 0.15 : null, true); this.glowAt(b.x - cam, GROUND - 6, 0.4 * k); }
    this.drawSmoke(cam);
    for (const it of S.items) if (it.t < 480 || (t & 4)) spr('f.watch.' + ((t >> 3) % 6), it.x - cam, it.y + Math.round(Math.sin(t / 8)) * (it.vy ? 0 : 1));
    if (S.H) this.drawMid(cam);
    for (const e of S.en) if (e.k !== 'snipe') this.drawEnemy(e, cam);
    if (S.B) this.drawBoss(cam);
    this.drawRook(cam);
    this.drawDebrisAir(cam);
    this.drawEmbers(cam, t);
    for (const s of S.sh) sprRot('f.b.rook', s.x - cam, s.y, s.a);
    for (const q of S.es) {
      if (q.k === 'bottle') sprRot('f.b.bottle', q.x - cam, q.y, q.t * 0.3);
      else if (q.k === 'rocket') sprRot('f.b.rocket', q.x - cam, q.y, Math.atan2(q.vy, q.vx));
      else spr('f.b.' + q.k, q.x - cam, q.y, q.vx < 0);
    }
    for (const f of S.fx) {
      let key = f.k;
      if (f.anim) key = f.anim + Math.min(f.n - 1, Math.floor(f.t / f.rate));
      if (f.spin === 1) sprRot(key, f.x - cam, f.y, f.t * 0.25 * Math.sign(f.vx || 1));
      else if (f.spin) { key = f.spin + ((f.t >> 2) % f.n); spr(key, f.x - cam, f.y); }
      else if (f.rot != null) sprRot(key, f.x - cam, f.y, f.rot);
      else spr(key, f.x - cam, f.y, false, f.a != null ? { a: f.a * (1 - f.t / f.life) } : null);
      if (key.startsWith('f.flash')) this.glowAt(f.x - cam, f.y, 0.5);    // a gunshot lights up the wet night around it
    }
    this.drawRain(t);
    g.restore();
    if (S.lb > 0) this.drawLastBreath();
    if (S.flash > 0) { g.fillStyle = S.lb > 0 ? 'rgba(90,240,255,' + S.flash * 0.05 + ')' : 'rgba(255,240,220,' + S.flash * 0.05 + ')'; g.fillRect(0, 0, SW, SH); }
    for (const p of S.pops) D.text(p.n, p.x - cam, p.y, p.c, { a: 'c' });
  },
  drawTrain(cam, t) {
    // an El train crosses the span every so often (only dressing)
    const [x0, x1, ey] = RIG.el, per = 900, k = t % per;
    if (k > 300) return;
    const tx = x1 + 60 - k * 4.2;          // runs right to left over the whole span
    for (let i = 0; i < 3; i++) { const cx = tx + i * 202 - cam; if (cx > -204 && cx < SW + 4) spr('p.train.' + (i & 1), cx, ey + 3 + ((t >> 1) & 1)); }
    if (k === 1 && Math.abs(x0 + 200 - cam) < 500) Chip.sfx('train');
  },
  drawNeon(cam, t) {
    for (const [x, y, kind] of RIG.neon) {
      if (x + 100 < cam || x > cam + SW) continue;
      // each sign has its own flicker: mostly on, a stutter now and then
      const h = ((t + x * 7) % 400), on = !(h > 360 && (h & 6)) && !(kind === 'bar' && ((t >> 5) % 11 === 3));
      spr('p.neon.' + kind + '.' + (on ? 1 : 0), x - cam, y);
    }
  },
  drawLampGlow(cam) {
    const g = D.g; this.glowImg();
    g.globalCompositeOperation = 'lighter';
    for (const [x, y] of RIG.lamp) if (x > cam - 40 && x < cam + SW + 40) g.drawImage(this._glow, x - cam - 32, y - 28);
    g.globalCompositeOperation = 'source-over';
  },
  glowImg() { if (!this._glow) { const c = BB.cv(64, 64), x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(255,220,140,0.55)'); gr.addColorStop(0.4, 'rgba(255,170,90,0.18)'); gr.addColorStop(1, 'rgba(255,140,60,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); this._glow = c; } return this._glow; },
  // a soft warm light (lamp heads, muzzle flashes, drum fires): a radial made once, added on top
  glowAt(x, y, a) {
    const g = D.g; this.glowImg();
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.drawImage(this._glow, Math.round(x) - 32, Math.round(y) - 32); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  },
  // the drums the gang warm their hands at: flames over the rim, a flickering glow on the wall and the men
  drawFires(cam, t) {
    const S = this.S;
    for (const p of this.L.props) {
      if (!p.fire || p.x - cam < -30 || p.x - cam > SW + 30) continue;
      const d = S.pd[p.id]; if (d && d.gone) continue;
      const x = p.x - cam, y = GROUND - 22;
      const pv = (p.x | 0) % 3; this.flameAt('m', pv, x, y + 2, t); this.flameAt('s', (pv + 1) % 3, x - 5, y + 1, t + 9); this.flameAt('s', (pv + 2) % 3, x + 5, y + 1, t + 4);
      const fl = 0.82 + 0.18 * Math.sin(t * 0.41) * Math.sin(t * 0.17 + 2);
      this.glowAt(x, y - 4, 0.6 * fl + 0.2); this.fireGlow(x, y - 2, 0.25 * fl, 56);
      this.shimmer(x - 12, y - 46, 24, 26, 0.6, t);
    }
  },
  /* ---------------- fire (こあ2 2026-12-14「車の燃え方とか火の感じをめちゃくちゃリアルに」) ---------------- */
  addScorch(x, k) { const S = this.S; if (!S.scorch) S.scorch = []; if (S.scorch.length > 30) S.scorch.shift(); S.scorch.push({ x: Math.round(x), k }); },
  // a wrecked car burns hard, then dies down to licks and finally smoulders: 0..1.2
  carFireI(d) {
    const a = this.S.t - (d.wt || 0);
    if (a < 30) return 0.6 + a / 30 * 0.6;
    if (a < 1100) return 1.0;
    if (a < 2300) return 1.0 - (a - 1100) / 1200 * 0.8;
    return 0.16;
  },
  stepFire() {
    const S = this.S, R = () => this.R(), cam = S.cam;
    if (!S.sm) { S.sm = []; S.em = []; S.bf = []; }
    const puff = (x, y, big) => { if (S.sm.length > 70) S.sm.shift(); S.sm.push({ x, y, vx: -0.1 + (R() - 0.5) * 0.16, vy: -(0.45 + R() * 0.35) * (big ? 1.1 : 0.8), t: 0, life: (big ? 200 : 120) + Math.floor(R() * 80), v: R() < 0.5 ? 0 : 1, ph: Math.floor(R() * 8), b: big ? 1 : 0 }); };
    const ember = (x, y, k) => { if (S.em.length > 140) S.em.shift(); S.em.push({ x, y, vx: (R() - 0.5) * 0.7, vy: -(0.6 + R() * 1.5) * k, t: 0, life: 36 + Math.floor(R() * 60), s: Math.floor(R() * 100) }); };
    for (const p of this.L.props) {
      if (p.x < cam - 140 || p.x > cam + SW + 140) continue;
      const d = S.pd[p.id];
      if (p.stages && d && d.wreck) {
        const I = this.carFireI(d);
        if (S.t % (I > 0.7 ? 3 : I > 0.3 ? 6 : 14) === 0) puff(p.x - 20 + R() * 50, GROUND - 34 - R() * 8, I > 0.3);
        if (R() < I * 0.7) ember(p.x - 30 + R() * 70, GROUND - 22 - R() * 14, 0.6 + I * 0.6);
      } else if (p.fire && !(d && d.gone)) {
        if (R() < 0.18) ember(p.x - 4 + R() * 8, GROUND - 26, 0.7);
        if (S.t % 22 === 0) puff(p.x, GROUND - 34, false);
      }
    }
    for (const b of S.bf) { b.t++; if (R() < 0.1 * (1 - b.t / b.life)) ember(b.x, GROUND - 6, 0.5); if (b.t % 40 === 0) puff(b.x, GROUND - 14, false); }
    S.bf = S.bf.filter(b => b.t < b.life);
    for (const f of S.flames) if (f.t >= 0 && R() < 0.12) ember(f.x, GROUND - 6, 0.6);
    for (const q of S.sm) { q.t++; q.x += q.vx + Math.sin((q.t + q.ph * 20) * 0.035) * 0.1; q.y += q.vy; q.vy *= 0.996; q.vx -= 0.0015; }
    S.sm = S.sm.filter(q => q.t < q.life && q.y > -40);
    for (const e of S.em) { e.t++; e.vx += Math.sin(e.t * 0.31 + e.s) * 0.06; e.vy = e.vy * 0.985 - 0.006; e.x += e.vx; e.y += e.vy; }
    S.em = S.em.filter(e => e.t < e.life);
  },
  // one flame sprite, with its reflection in the wet road under it
  flameAt(sz, v, x, y, t, a, refl) {
    const k = 'fl.' + sz + '.' + v + '.' + (((t >> 1) + v * 5) % 16);
    spr(k, x, y, false, a != null ? { a } : null);
    if (refl) { const g = D.g; g.save(); g.translate(0, 2 * (GROUND + 2)); g.scale(1, -1); spr(k, x, y, false, { a: 0.2 * (a == null ? 1 : a) }); g.restore(); }
  },
  fireGlowImg() { if (!this._fglow) { const c = BB.cv(64, 64), x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 1, 32, 32, 32); gr.addColorStop(0, 'rgba(255,120,40,0.42)'); gr.addColorStop(0.45, 'rgba(220,70,20,0.16)'); gr.addColorStop(1, 'rgba(160,40,10,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); this._fglow = c; } return this._fglow; },
  // the orange light a fire throws on the walls, the street and anyone near it
  fireGlow(x, y, a, r) {
    const g = D.g; this.fireGlowImg();
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, a); g.drawImage(this._fglow, Math.round(x - r), Math.round(y - r), r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  },
  // the air above a fire wobbles: rows of what is already drawn, nudged sideways
  shimmer(x0, y0, w, h, amp, t) {
    const g = D.g, cv = g.canvas;
    if (!cv || cv.width !== SW || cv.height !== SH || amp <= 0) return;
    x0 = Math.max(0, Math.round(x0)); w = Math.min(SW - x0, Math.round(w)); if (w <= 0) return;
    for (let y = Math.max(0, Math.round(y0)); y < Math.min(SH, y0 + h); y += 2) {
      const o = Math.round(Math.sin(t * 0.21 + y * 0.55) * amp * (1 - (y0 + h - y) / h * 0.3));
      if (o) g.drawImage(cv, x0, y, w, 2, x0 + o, y, w, 2);
    }
  },
  // the wreck: soot under it, the shell glowing where it is hottest, flames out of every opening
  drawCarFire(p, d, cam, t) {
    const x = p.x - cam, I = this.carFireI(d), flick = 0.82 + 0.18 * Math.sin(t * 0.37) * Math.sin(t * 0.13 + 1);
    const g = D.g;
    if (I > 0.12) { g.globalCompositeOperation = 'lighter'; spr('p.car.heat.' + ((t >> 3) & 1), x, GROUND, false, { a: Math.min(1, I * 0.6 * flick) }); g.globalCompositeOperation = 'source-over'; }
    CAR_FIRE.forEach(([ex, ey, base, v], i) => {
      let lv = base - (I > 0.85 ? 0 : I > 0.55 ? 1 : I > 0.3 ? 2 : 3);
      if (lv < 0) { if (I > 0.12 && i < 3 && ((t >> 5) + i) % 3 === 0) lv = 0; else return; }   // smouldering: a lick here and there
      this.flameAt(FL_SZ[lv], v, x + ex, GROUND + ey, t + i * 7, null, ey > -20);
    });
    this.fireGlow(x, GROUND - 24, (0.3 + I * 0.5) * flick, 44 + I * 44);
    this.shimmer(x - 50, GROUND - 82, 100, 46, I > 0.5 ? 1 : I > 0.2 ? 0.6 : 0, t);
  },
  drawSmoke(cam) {
    const S = this.S; if (!S.sm) return;
    for (const q of S.sm) {
      const k = q.t / q.life, sz = q.b ? (k < 0.18 ? 's' : k < 0.45 ? 'm' : 'l') : (k < 0.4 ? 's' : 'm');
      spr('sm.' + sz + '.' + q.v + '.' + ((q.ph + (q.t >> 3)) % 8), q.x - cam, q.y, false, { a: Math.min(1, (1 - k) * 1.4, q.t / 12) * (q.b ? 0.8 : 0.5) });
    }
  },
  drawEmbers(cam, t) {
    const S = this.S, g = D.g; if (!S.em) return;
    g.globalCompositeOperation = 'lighter';
    for (const e of S.em) {
      const k = e.t / e.life, on = ((e.t + e.s) >> 2) % 5 !== 0;
      if (!on) continue;
      g.fillStyle = k < 0.3 ? '#fff0a0' : k < 0.65 ? '#ffa030' : '#c83a18';
      g.fillRect(Math.round(e.x - cam), Math.round(e.y), 1, 1);
    }
    g.globalCompositeOperation = 'source-over';
  },
  drawSpout(x, t) {
    const g = D.g;
    for (let i = 0; i < 14; i++) { const k = (t * 2 + i * 9) % 36, h = k * (36 - k) / 10; g.fillStyle = i & 1 ? '#a8d8f0' : '#e8f8ff'; g.fillRect(Math.round(x - 3 + (i % 5) * 1.5 + (k * (i % 3 - 1)) * 0.3), Math.round(GROUND - 4 - h), 1 + (i & 1), 2); }
  },
  // rain: long thin streaks on the slant, splashes on the street (all from S.t — run-ahead safe)
  drawRain(t) {
    const g = D.g;
    g.fillStyle = 'rgba(170,160,210,0.28)';
    for (let i = 0; i < 70; i++) {
      const x = (i * 53 + t * 2) % 344 - 12, y = (i * 97 + t * 9) % 262 - 22;
      g.fillRect(x, y, 1, 7); g.fillRect(x - 1, y + 7, 1, 4);
    }
    g.fillStyle = 'rgba(200,190,240,0.45)';
    for (let i = 0; i < 6; i++) { const k = (t + i * 13) % 18; if (k < 4) { const x = (i * 71 + Math.floor((t + i * 13) / 18) * 37) % 320; g.fillRect(x - k, GROUND + 4 + (i % 3) * 9, 1, 1); g.fillRect(x + k, GROUND + 4 + (i % 3) * 9, 1, 1); g.fillRect(x, GROUND + 3 + (i % 3) * 9 - (k >> 1), 1, 1); } }
  },
  drawLastBreath() {
    const S = this.S, g = D.g, k = S.lb;
    g.fillStyle = 'rgba(16,4,24,0.42)'; g.fillRect(0, 0, SW, SH);
    // a red vignette that beats like the heart
    const beat = (k % 20) < 4 ? 1 : 0.6;
    g.fillStyle = 'rgba(200,20,40,' + 0.22 * beat + ')';
    g.fillRect(0, 0, SW, 10); g.fillRect(0, SH - 10, SW, 10); g.fillRect(0, 0, 10, SH); g.fillRect(SW - 10, 0, 10, SH);
    D.text('LAST BREATH', 160, 40, (k >> 3) & 1 ? '#ff5a4a' : '#ffd0c0', { a: 'c', s: 2 });
    D.text('TAKE ONE WITH YOU', 160, 60, '#ffd0c0', { a: 'c' });
    D.text((k / 60).toFixed(1), 160, 72, '#5af0ff', { a: 'c' });
  },
  drawRook(cam) {
    const S = this.S, P = S.P, flip = P.dir < 0, y = P.y; let x = P.x - cam;
    if (P.inv > 0 && (S.t & 2) && S.mode === 'play' && S.lb === 0) return;
    if (S.mode === 'dying') {
      if (S.t < 24) { const h = META['r.lo.hurt'].hip; this.drawCoat('hurt', x + h[0] * P.dir, y + h[1], flip); spr('r.lo.hurt', x, y, flip); this.drawUpper('r.up.fling', x + h[0] * P.dir, y + h[1], flip); return; }
      const hip = META['r.lo.kneel'].hip; spr('r.lo.kneel', x, y, flip); this.drawUpper('r.up.heartd', x + hip[0] * P.dir, y + hip[1], flip, S.t > 120 ? { a: Math.max(0, 1 - (S.t - 120) / 40) } : null); return;
    }
    if (S.mode === 'clear') {
      const hip = META['r.lo.idle0'].hip; this.drawCoat('idle0', x + hip[0] * P.dir, y + hip[1], flip); spr('r.lo.idle' + ((S.t >> 3) % 6), x, y, flip);
      this.drawUpper(S.t > 60 ? 'r.up.low' : 'r.up.f.s.0', x + hip[0] * P.dir, y + hip[1], flip); return;
    }
    if (S.mode === 'intro') {
      const hip = META['r.lo.idle0'].hip; this.drawCoat('idle0', x + hip[0] * P.dir, y + hip[1], flip); spr('r.lo.idle' + ((S.t >> 3) % 6), x, y, flip);
      this.drawUpper(S.t < 150 ? 'r.up.wind' + ((S.t >> 4) & 1) : 'r.up.heart', x + hip[0] * P.dir, y + hip[1], flip); return;
    }
    x += this.bodyDX();   // the whole body rocks back on the shot, or is thrown back by a hit
    const lk = this.lowerKey(), hip = META['r.lo.' + lk].hip, uk = this.upperKey(), um = META[uk] || {};
    const hx = x + hip[0] * P.dir, hy = y + hip[1];
    // the scarf streams from the knot (behind everything)
    const kn = um.kn || [3, -11];
    spr(this.clothKey('r.sc.'), hx + kn[0] * P.dir, hy + kn[1], flip);
    // the far arm (left gun) points at its last target for a while after a shot, else hangs forward
    const sh = um.sh || [0, -11];
    if (!P.slide && P.hurtT <= 6) spr('r.fa.' + (P.ffire > 0 || P.lq > 0 ? P.fdi : (P.aim === 'u' ? 2 : P.aim === 'fu' ? 1 : P.aim === 'd' ? 6 : P.aim === 'fd' ? 7 : 0)) + '.' + (P.ffire > 3 ? 1 : 0), hx + sh[0] * P.dir, hy + sh[1], flip);
    this.drawCoat(lk, hx, hy, flip);
    spr('r.lo.' + lk, x, y, flip);
    this.drawUpper(uk, hx, hy, flip);
    // the heart glows through the coat (stronger as time runs out)
    const lo = S.sec < 10 || S.lb > 0, g = D.g;
    if (lo && (S.t >> 2) & 1) { g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(90,240,255,0.5)'; g.fillRect(Math.round(hx + 4 * P.dir - 1), Math.round(hy - 8), 3, 3); g.globalCompositeOperation = 'source-over'; }
  },
  drawEnemy(e, cam) {
    const S = this.S, x = e.x - cam; let flip = e.dir < 0;
    if (x < -50 || x > SW + 50) return;
    let pose;
    if (e.st === 'die') pose = 'die' + Math.min(9, e.t < 50 ? Math.floor(e.t / 6) : 8 + ((e.t >> 3) & 1) * (e.t < 80 ? 1 : 0));
    else if (e.st === 'crum') pose = 'crum' + (e.t < 36 ? Math.floor(e.t / 6) : e.t < 60 ? 6 : e.t < 80 ? 6 + ((e.t >> 2) & 1) : 6);
    else if (e.st === 'fly') pose = 'fly' + ((e.t >> 2) % 4);
    else if (e.st === 'burn') pose = 'burn' + Math.min(5, Math.floor(e.t / 8));
    else if (e.k === 'jack') pose = e.st === 'leap' ? 'leap' + (e.vy < 0 ? 0 : 1) : e.st === 'skid' ? 'idle0' : 'run' + ((e.t >> 2) % 6);
    else if (e.k === 'thrower') pose = e.st === 'aim' ? (e.t < 20 ? 'aim0' : e.t < 30 ? 'fire0' : 'fire1') : 'idle' + (((e.t + e.ph) >> 3) % 6);
    else if (e.st === 'idle' && e.act) { const [n, r] = ACTS[e.act]; pose = e.act + (Math.floor((e.t + e.ph) / r) % n); }
    else if (e.st === 'idle') pose = e.k === 'grunt' ? 'fidget' + (((e.t + e.ph) >> 4) % 6) : 'idle' + (((e.t + e.ph) >> 3) % 6);
    else if (e.st === 'shock') pose = 'shock' + ((e.t >> 3) & 1);
    else if (e.st === 'panic') pose = 'panic' + ((e.t >> 2) % 6);
    else if (e.st === 'aim') pose = (e.low ? 'cfire0' : 'aim' + ((e.t >> 3) & 1));
    else if (e.st === 'fire') pose = (e.low ? 'cfire' : 'fire') + Math.min(3, (S.t - (e.ft || 0)) >> 1);   // kick, recoil, recover, settle — again on every shot
    else pose = Math.abs(S.P.x - e.x) <= e.want + 10 ? 'idle' + (((e.t + e.ph) >> 3) % 6) : 'walk' + ((e.t >> 3) % 8);
    if ((e.st === 'die' || e.st === 'crum') && e.t > 90 && (e.t & 2)) return;
    if (e.st === 'burn' && e.t > 64 && (e.t & 2)) return;
    if (e.st === 'panic') flip = !flip;
    spr('e.' + e.k + '.' + pose, x, e.y, flip, e.hit && (S.t & 2) ? { w: 1 } : null);
    if (e.st === 'aim' && ((e.t >> 2) & 1) && e.t > 10) {   // the tell: a glint at the muzzle before he fires
      const m = META['e.' + e.k + '.' + (e.low ? 'cfire' : 'fire') + '0']; if (m) spr('f.spark.1', x + m.mz[0] * e.dir, e.y + m.mz[1]);
    }
  },
  drawSniper(e, cam) {
    const S = this.S, x = e.x - cam, g = D.g;
    if (x < -20 || x > SW + 20) return;
    if (!this.alive(e)) { if (e.t < 30) { g.save(); g.beginPath(); g.rect(x - 10, e.y - 28, 20, 28); g.clip(); spr('e.grunt.shock1', x, e.y + 18 + e.t, e.dir < 0); g.restore(); } return; }
    if (e.st === 'hide') return;
    const up = e.st === 'show' ? Math.min(1, e.t / 12) : 1;
    g.save(); g.beginPath(); g.rect(x - 10, e.y - 28, 20, 28); g.clip();
    spr('e.grunt.aim0', x + 2 * e.dir, e.y + 24 - up * 7, S.P.x < e.x, e.hit && (S.t & 2) ? { w: 1 } : null);
    g.restore();
    if (e.st === 'laser') {
      const lock = this.diff(70, 56, 44), on = e.t < lock - 14 || ((e.t >> 1) & 1);
      if (on) { g.strokeStyle = e.t > lock - 14 ? 'rgba(255,60,60,0.95)' : 'rgba(255,40,40,0.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 0.5, e.y - 15.5); g.lineTo(e.lx - cam + 0.5, e.ly + 0.5); g.stroke(); spr('f.laser.' + ((S.t >> 2) & 1), e.lx - cam, e.ly); }
    }
  },
  // the HUD: score, the heart-clock (Rook's life), lives
  drawHud() {
    const S = this.S, P = S.P, g = D.g;
    D.text('1UP', 8, 4, '#ff5a4a'); D.text(D.num(S.score, 7), 34, 4, '#fff2c8');
    D.text('HI', 132, 4, '#ff5a4a'); D.text(D.num(Math.max(S.score, this.hi()), 7), 150, 4, '#fff2c8');
    for (let i = 0; i < Math.min(S.lives - 1, 5); i++) this.drawIcon(306 - i * 12, 4);
    // the clock: a brass pocket watch face, the seconds big beside it
    const sec = Math.ceil(S.sec), low = sec <= 10, cx = 20, cy = 222;
    D.rect(6, 210, 92, 25, 'rgba(14,6,20,0.72)'); D.frame(6, 210, 92, 25, low ? ((S.t >> 3) & 1 ? '#ff5a4a' : '#7a1c2a') : '#c8a040');
    spr('f.watch.0', cx, cy);
    const hand = -Math.PI / 2 + (S.secF / 60) * Math.PI * 2;
    g.strokeStyle = '#1a1a1a'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx + 0.5, cy + 0.5); g.lineTo(cx + 0.5 + Math.cos(hand) * 4, cy + 0.5 + Math.sin(hand) * 4); g.stroke();
    D.text(String(sec).padStart(2, '0'), 38, 214, low ? ((S.t >> 2) & 1 ? '#ff5a4a' : '#ffd0c0') : '#5af0ff', { s: 2 });
    D.text('SEC', 74, 222, '#c8a040');
    if (S.B && S.B.hp > 0 && S.B.st !== 'enter') this.drawBossBar();
    if (S.H && !S.H.dead && S.H.st !== 'enter') this.drawMidBar();
  },
  drawIcon(x, y) { const g = D.g; g.fillStyle = '#e8e4ec'; g.fillRect(x + 2, y, 5, 3); g.fillStyle = '#c02232'; g.fillRect(x + 1, y + 4, 7, 2); g.fillStyle = '#b89660'; g.fillRect(x + 1, y + 6, 7, 3); g.fillStyle = '#5af0ff'; g.fillRect(x + 4, y + 7, 1, 1); },
  bar(label, f, col) {
    D.rect(104, 214, 210, 14, 'rgba(14,6,20,0.72)'); D.frame(104, 214, 210, 14, '#7a1c2a');
    D.text(label, 108, 218, '#ff5a4a');
    const bx = 108 + D.tw(label) + 6, bw = 310 - bx;   // the bar starts after the name, whatever its length
    const w = Math.round((bw - 2) * clamp(f, 0, 1)); D.rect(bx, 217, bw, 8, '#2a1018'); D.rect(bx + 1, 218, w, 6, col); D.rect(bx + 1, 218, w, 1, '#ffd0c0');
  },
  snapshot() { return JSON.parse(JSON.stringify(this.S)); },
  restore(S) { this.S = S; this.L = this.makeLevel(); S.mode = 'play'; S.t = 0; },
  canSave() { const S = this.S, m = S && S.mode; return !S.tut && !S.B && !S.H && !S.lock && m === 'play' && S.lb === 0; },
  playing() { const m = this.S && this.S.mode; return !!m && !['title', 'cast', 'scores'].includes(m); },
};
window.BorrowedGame = G;
BB.add(G);
})();
