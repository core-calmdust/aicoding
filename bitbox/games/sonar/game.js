/* DEEP SONAR — a side-scrolling shooter into the dark. claude/bitbox-sonar-spec.md.
   The sea gets darker as the sub goes deeper: only what the sub's lamp reaches, the glowing creatures and the shots
   are seen. B pings the sonar: the ring lights up the cave and the creatures it passes, and locks up to eight of them;
   B again while the locks hold fires a salvo of homing torpedoes. The ping is heard, though: whatever it touches wakes up.
   The darkness is drawn with palette colours only — a 4×4 ordered dither of the depth's dark colours over the scene. */
(function () {
'use strict';
const { D, IN, rng } = BB;
const STAGES = window.SonarStages, TRAIN = window.SonarTrain, CV = window.SonarCave;
const SC = window.SonarScenery;
const SW = 320, SH = 240, OY = 16, PH = 212, COL = CV.COL;
const RECKEY = 'sonar';

/* ---------------- tuning ---------------- */
const SCROLL = 0.5;            // world px a frame
const SUB_ACC = 0.28, SUB_MAX = 1.7, SUB_DRAG = 0.82;
const FIRE_T = 8, SHOT_V = 5.2;
const PING_T = 36, PING_R = 170, LOCK_T = 180, MAX_LOCK = 8;
const SON_T = 150, SON_T_EASY = 96;      // frames for the sonar gauge to fill
const AIR_T = 150 * 60;                 // a full tank lasts 150 s
const LIGHT_L = 150, LIGHT_A = 0.42, AURA = 26;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/* ---------------- small pixel helpers (palette fills only, no anti-aliasing) ---------------- */
function ell(cx, cy, rx, ry, c) {
  cx = Math.round(cx); cy = Math.round(cy);
  for (let dy = -ry; dy <= ry; dy++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry + 0.01)))); if (w >= 0) D.rect(cx - w, cy + dy, w * 2 + 1, 1, c); }
}
const disc = (x, y, r, c) => ell(x, y, r, r, c);
function ring(cx, cy, r, c, step) { const n = Math.max(12, Math.round(r * 6.3 / (step || 1))); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; D.px(cx + Math.cos(a) * r, cy + Math.sin(a) * r, c); } }
function line(x0, y0, x1, y1, c) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; for (let i = 0; i <= n; i++) D.px(x0 + (x1 - x0) * i / (n || 1), y0 + (y1 - y0) * i / (n || 1), c); }
const hsh = (i, k) => { let x = (Math.imul(i + 1, 374761393) + Math.imul(k + 7, 668265263)) >>> 0; x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// the sonar's picture of a thing: every colour mapped by its brightness onto the sonar greens (bright, mid, dim)
const SONAR = {}, SONAR_DIM = {};
for (const k in BB.RGB) { const [r, g2, b] = BB.RGB[k], l = r * 0.3 + g2 * 0.59 + b * 0.11; SONAR[k] = k === '0' || k === '1' ? k : l > 175 ? '7' : l > 110 ? 'B' : l > 55 ? 'C' : 'z'; SONAR_DIM[k] = k === '0' || k === '1' ? k : l > 140 ? 'C' : l > 55 ? 'z' : 'A'; }
// a vertical gradient through palette colours, dithered with the 4×4 Bayer pattern (cached)
const GRAD = {};
function grad(w, h, cols, stops) {
  const key = w + 'x' + h + cols.join('') + (stops || []).join(',');
  if (GRAD[key]) return GRAD[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  const st = stops || cols.map((_, i) => i / (cols.length - 1));
  for (let y = 0; y < h; y++) {
    const f = y / (h - 1); let i = 0; while (i < st.length - 2 && f > st[i + 1]) i++;
    const k = clamp((f - st[i]) / ((st[i + 1] - st[i]) || 1), 0, 1);
    for (let x = 0; x < w; x++) { const col = BB.RGB[k * 16 > BAYER[(y & 3) * 4 + (x & 3)] + 0.5 ? cols[i + 1] : cols[i]], o = (y * w + x) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255; }
  }
  g.putImageData(im, 0, 0); return (GRAD[key] = c);
}

/* ---------------- the cave ---------------- */
function colAt(def, wx) { return clamp(Math.floor(wx / COL), 0, def.top.length - 1); }
function topAt(def, wx) { return def.top[colAt(def, wx)]; }
function botAt(def, wx) { return def.bot[colAt(def, wx)]; }
function spanAt(def, x0, x1) { let t = 0, b = PH; for (let i = colAt(def, x0); i <= colAt(def, x1); i++) { if (def.top[i] > t) t = def.top[i]; if (def.bot[i] < b) b = def.bot[i]; } return [t, b]; }

/* ---------------- themes: rock and water colours of each dive ---------------- */
const THEMES = {
  shelf: { rock: ['F', 'e', 'e', 'f'], edge: 'E', deco: 'g', sky: ['x', 'y', 'y', 'z'], snow: '6' },
  kelp: { rock: ['F', 'e', 'e', 'f'], edge: 'E', deco: 'h', sky: ['y', 'z', 'z', 'A'], snow: '6' },
  trench: { rock: ['9', '3', '2', '1'], edge: '8', deco: 'w', sky: ['z', 'A', 'A', '1'], snow: '5' },
  reef: { rock: ['u', 'v', 'H', '1'], edge: 't', deco: 'C', sky: ['A', '1', '1', '0'], snow: '4' },
  abyss: { rock: ['2', '1', '1', '0'], edge: '3', deco: 'B', sky: ['1', '0', '0', '0'], snow: '3' },
};
// a rock texture strip per theme (64 px wide, the playfield tall): layered strata and pebbles, drawn once
const TEX = {};
function rockTex(theme) {
  if (TEX[theme]) return TEX[theme];
  const th = THEMES[theme], c = document.createElement('canvas'); c.width = 64; c.height = PH; const g = c.getContext('2d'), prev = D.use(g);
  for (let y = 0; y < PH; y++) for (let x = 0; x < 64; x++) {
    const n = hsh(x + y * 64, 3), band = Math.floor((y + Math.sin(x / 9) * 3) / 6) % 4;
    let k = band === 0 ? 1 : band === 2 ? 2 : 1; if (n < 0.12) k = 2; if (n > 0.93) k = 0; if (((x >> 3) + (y >> 3)) % 5 === 0 && n > 0.7) k = 3;
    D.px(x, y, th.rock[k]);
  }
  for (let i = 0; i < 26; i++) { const x = hsh(i, 11) * 64 | 0, y = hsh(i, 12) * PH | 0; D.rect(x, y, 3, 2, th.rock[0]); D.px(x, y + 2, th.rock[3]); D.px(x + 2, y + 2, th.rock[3]); }
  D.use(prev); return (TEX[theme] = c);
}

/* ---------------- texts ---------------- */
const OPENING = [
  { sc: 'base', l: ['6500 M BELOW THE WAVES,', 'THE DEEP BASE ABYSSAL-1', 'WENT SILENT.'] },
  { sc: 'ping', l: ["ITS LAST SIGNAL: 'THE IRON TIDE", "HAS TAKEN THE SEA FLOOR.'", 'THEN, THE ECHO OF SOMETHING HUGE.'] },
  { sc: 'dive', l: ['PILOT MARU TAKES THE', 'ATTACK SUB PEARL DOWN ALONE.', 'DIVE!'] },
];
const ENDING = [
  { sc: 'found', l: ['IN THE MAW OF THE ABYSS,', 'MARU BROKE THE IRON TIDE.', 'THE CREW OF ABYSSAL-1 IS SAFE.'] },
  { sc: 'deeper', l: ['BUT THE SONAR KEPT PINGING...', 'FROM EVEN DEEPER.', ''] },
];
const BOSSNAME = { crag: 'DREADCLAW', ribbon: 'CHAINTAIL', inkmaw: 'INKMAW', lumen: 'TIDE FORTRESS', gloom: 'GLOOMJAW' };

/* ---------------- TRAINING: lessons on an easy shelf, played for real (の the tutorial) ---------------- */
const TUT = [
  { key: 'sTut1', goal: 'kill', n: 5 },     // move and fire
  { key: 'sTut2', goal: 'bub', n: 4 },      // the air runs out: bubbles
  { key: 'sTut3', goal: 'ping', n: 1 },     // dark: the sonar shows the way
  { key: 'sTut4', goal: 'salvo', n: 3 },    // lock, B again: salvo
  { key: 'sTut5', goal: 'wake', n: 2 },     // the ping wakes them: puffers
  { key: 'sTut6', goal: 'item', n: 1 },     // the shellback carries P
];

/* =====================================================================================================
   enemies. Fields: x (world), y, vx, vy, hp, t, alert (frames left awake), rev (frames left shown by the sonar),
   lk (locked), face (-1 swims left), k (kind). E[k]: hp, pts, hit half-size, lockable, glow, step, draw, eyes.
   ===================================================================================================== */
const E = {
  kib: { hp: 1, pts: 100, hw: 5, hh: 3, eyes: [[-4, 0]] },
  lamp: { hp: 2, pts: 200, hw: 6, hh: 4, glowAt: [-5, -5, 22], eyes: [[-5, 0]] },
  puf: { hp: 3, pts: 300, hw: 6, hh: 5, eyes: [[-2, 0], [-1, 0]] },
  jel: { hp: 4, pts: 400, hw: 6, hh: 6, glowAt: [0, -2, 30] },
  urch: { hp: 2, pts: 300, hw: 6, hh: 6, eyes: [[-1, -3]] },
  squ: { hp: 2, pts: 300, hw: 5, hh: 5, eyes: [[-3, -5], [-2, -5]] },
  crab: { hp: 3, pts: 300, hw: 7, hh: 5, eyes: [[-6, 3], [2, 3]] },
  gulp: { hp: 3, pts: 500, hw: 7, hh: 5, eyes: [[-5, -3]] },
  naut: { hp: 4, pts: 500, hw: 7, hh: 7, eyes: [[-5, 4], [4, 4]] },
};

const G = {
  id: RECKEY, name: 'DEEP SONAR', screen: 'yoko', w: SW, h: SH, color: '#2ec4e6',
  S: null, ov: null, ovImg: null, light: null, music: window.SonarMusic,

  /* ---------------- app.js contract ---------------- */
  boot() { this.S = this.attractState(); },
  attractState() { return { mode: 'title', t: 0, frame: 0 }; },
  playing() { const m = this.S && this.S.mode; return !!m && !['title', 'cast', 'scores', 'howplay'].includes(m); },
  canSave() { const S = this.S; return !!S && !S.tut && !S.boss && (S.mode === 'play' || S.mode === 'ready'); },
  snapshot() { return JSON.parse(JSON.stringify(this.S)); },
  restore(S) { this.S = S; this.loadStage(false); S.mode = 'ready'; S.t = 0; },   // back to the start of the stage, score and lives kept
  resumeSong(S) { return this.def().music; },
  saveLabel(S) { return 'STAGE ' + (S.stage + 1) + (S.round > 1 ? ' / ROUND ' + S.round : ''); },
  padLabels: { a: 'sFire', b: 'sSonar' },
  howKeys(touch) {
    return touch ? [['✚', 'sMove'], ['A', 'sFireL'], ['B', 'sSonarL'], ['B → B', 'sSalvoL']]
      : [['← → ↑ ↓ / WASD', 'sMove'], ['Z / Space', 'sFireL'], ['X / Shift', 'sSonarL'], ['X → X', 'sSalvoL'], ['Enter / P / Esc', 'kPause'], ['F', 'kFull']];
  },
  tutNote: 'sTutNote',

  /* ---------------- records ---------------- */
  boardKey(gm) { return gm === 'arcade' ? RECKEY + '-arcade' : gm === 'easy' ? RECKEY + '-easy' : RECKEY; },
  scores(gm) { if (gm == null) gm = this.S && this.S.gm || 'normal'; const r = BB.load(); return (r.scores && r.scores[this.boardKey(gm)]) || [{ n: 'MRU', s: 50000 }, { n: 'PRL', s: 40000 }, { n: 'SNR', s: 30000 }, { n: 'ABY', s: 25000 }, { n: 'DIV', s: 20000 }, { n: 'ECO', s: 15000 }, { n: 'KLP', s: 10000 }, { n: 'JEL', s: 6000 }, { n: 'BIT', s: 3000 }, { n: 'BOX', s: 1000 }]; },
  hi(gm) { return this.scores(gm)[0].s; },
  contStock() { const r = BB.load(), n = (r.plays && r.plays[RECKEY]) || 0; return Math.min(2, 1 + Math.floor(n / 3)); },

  /* ---------------- game flow ---------------- */
  selectMode() { const r = BB.load(), g = r.gm && r.gm[RECKEY], fresh = !(r.plays && r.plays[RECKEY]) && !(r.tut && r.tut[RECKEY]); this.S = { mode: 'select', t: 0, frame: 0, sel: fresh ? 3 : g === 'easy' ? 0 : g === 'arcade' ? 2 : 1 }; Chip.play('title'); },
  // the DEBUG MENU (js/debug.js, F3 in a build still being made): any stage, any round; the ending
  dbg: {
    stages() { return STAGES.map(s => s.name); }, rounds: 9, hold: { lives: 'lives', time: 'air' }, timeWord: 'INFINITE AIR',
    jump(i, o) { const S = this.S; S.tut = null; S.stage = i; if (o.round) S.round = o.round; this.loadStage(true); },
    extra: [{ l: 'ENDING', run(o) { this.newGame(o.mode); const S = this.S; S.stage = STAGES.length - 1; this.loadStage(true); S.mode = 'ending'; S.t = 0; S.sp = 0; Chip.stop(); Chip.play('ending'); } }],
  },
  newGame(gm) {
    gm = gm === 'arcade' || gm === 'easy' ? gm : 'normal';
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    this.S = { mode: 'opening', t: 0, sp: 0, stage: 0, round: 1, score: 0, lives: 3, nextLife: 20000, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm, cont: gm === 'arcade' ? 0 : gm === 'easy' ? 2 : this.contStock(), conts: 0, power: 1, frame: 0 }; BB.dipRun(this.S, this.id);   // the operator's DIP settings (core.js)
    this.loadStage(true); this.S.mode = 'opening'; this.S.t = 0;
    Chip.stop(); Chip.play('story');
  },
  def() { return this.S.tut ? TRAIN : STAGES[this.S.stage]; },
  loadStage(fresh) {
    const S = this.S, def = this.def();
    S.cam = 0; S.si = 0; S.en = []; S.shots = []; S.hts = []; S.eb = []; S.items = []; S.bubs = []; S.fx = []; S.pops = []; S.echo = [];
    S.ping = null; S.lockT = 0; S.salvo = null; S.son = 1; S.air = AIR_T; S.boss = null; S.bossDone = 0; S.ink = []; S.flash = 0;
    S.P = { x: 70, y: 100, vx: 0, vy: 0, inv: 120, fcd: 0, face: 1, prop: 0 };
    S.frame = S.frame || 0; S.stageF = S.frame; S.mode = 'intro'; S.t = 0; S.kills = 0; S.shake = 0;
    if (fresh && S.power == null) S.power = 1;
    if (!S.tut) { Chip.stop(); Chip.play('start'); }
  },
  // EASY: kinder; later rounds and ARCADE: rougher
  bulletV() { const S = this.S; return (S.gm === 'easy' ? 0.75 : 1) * (1 + 0.15 * (S.round - 1)) * (S.gm === 'arcade' ? 1.1 : 1) * BB.rk(S, 0.06); },   // (× the DIP rank, core.js BB.rk)
  fireMul() { const S = this.S; return (S.gm === 'easy' ? 1.6 : (S.gm === 'arcade' ? 0.8 : 1) / (1 + 0.18 * (S.round - 1))) / BB.rk(S, 0.1); },
  addScore(n, x, y, c) {
    const S = this.S; if (S.tut) return; S.score += n; if (x != null) S.pops.push({ x, y, t: 50, n: String(n), c: c || '7' });
    if (S.score >= S.nextLife * BB.ext(S)) { S.lives++; S.nextLife += S.nextLife === 20000 ? 40000 : 60000; Chip.sfx('oneup'); S.pops.push({ x: S.cam + 160, y: 100, t: 80, n: '1UP!', c: 'm' }); }
  },

  /* ================= step ================= */
  step() {
    const S = this.S; S.t++;
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores' || S.mode === 'howplay') { S.frame++; return this.stepAttract(); }
    if (S.mode === 'entry') return this.stepEntry();
    if (S.mode === 'select') { S.frame++; return this.stepSelect(); }
    if (S.mode === 'continue') return this.stepContinue();
    if (S.mode === 'gameover') { if (S.t > (S.fin ? 900 : 300) || (S.t > (S.fin ? 150 : 60) && (IN.p('a') || IN.p('st')))) this.afterGame(); return; }
    if (S.mode === 'opening' || S.mode === 'ending') return this.stepStory();
    S.frame++;
    if (S.mode === 'intro') { if (S.t > 150) { S.mode = 'ready'; S.t = 0; } this.stepWorld(false); return; }
    if (S.mode === 'ready') { if (S.t === 1) Chip.play(this.def().music); if (S.t > 60) { S.mode = 'play'; S.t = 0; } this.stepWorld(true); return; }
    if (S.mode === 'dying') return this.stepDying();
    if (S.mode === 'clear') return this.stepClear();
    this.stepWorld(true);
  },
  // everything that moves while the dive goes on
  stepWorld(live) {
    const S = this.S, def = this.def(), P = S.P;
    // scroll: stops at the boss arena
    const stopAt = def.len - SW;
    if (S.cam < stopAt) { S.cam = Math.min(stopAt, S.cam + SCROLL); }
    else if (!S.boss && !S.bossDone && def.boss && !S.tut) this.startBoss();
    this.spawn();
    if (live && S.mode === 'play') this.stepPlayer();
    else if (live) this.pushPlayer();
    this.stepShots();
    this.stepSonar(live && S.mode === 'play');
    for (const e of S.en) this.stepEnemy(e);
    S.en = S.en.filter(e => !e.gone);
    if (S.boss) this.stepBoss();
    this.stepBullets();
    this.stepItems();
    this.stepVents();
    this.stepFx();
    if (live && S.mode === 'play') {
      // air
      if (!S.tut || S.tut.air) { S.air -= (S.gm === 'easy' ? 0.8 : 1) * BB.rk(S, 0.05); if (S.air < AIR_T * 0.25 && S.frame % 40 === 0) Chip.sfx('warn'); if (S.air <= 0) { S.air = 0; return this.die('air'); } }
      // the sub against creatures and shots
      if (P.inv > 0) P.inv--;
      else {
        for (const e of S.en) if (!e.dead && !e.hide && Math.abs(e.x - (S.cam + P.x)) < E[e.k].hw + 5 && Math.abs(e.y - P.y) < E[e.k].hh + 3) return this.die();
        for (const b of S.eb) if (Math.abs(b.x - (S.cam + P.x)) < 6 && Math.abs(b.y - P.y) < 4) return this.die();
        if (S.boss && this.bossHits(S.cam + P.x, P.y)) return this.die();
      }
      if (S.tut) this.stepTut();
    }
  },
  /* ---- the sub ---- */
  stepPlayer() {
    const S = this.S, P = S.P, def = this.def();
    const ix = (IN.h('r') ? 1 : 0) - (IN.h('l') ? 1 : 0), iy = (IN.h('d') ? 1 : 0) - (IN.h('u') ? 1 : 0);
    const k = ix && iy ? 0.7071 : 1;
    if (ix) P.vx = clamp(P.vx + ix * SUB_ACC, -SUB_MAX * k, SUB_MAX * k); else P.vx *= SUB_DRAG;
    if (iy) P.vy = clamp(P.vy + iy * SUB_ACC, -SUB_MAX * k, SUB_MAX * k); else P.vy *= SUB_DRAG;
    if (Math.abs(P.vx) < 0.05) P.vx = 0; if (Math.abs(P.vy) < 0.05) P.vy = 0;
    // move across, unless the cave closes in front
    let nx = clamp(P.x + P.vx, 12, SW - 16);
    const [t1, b1] = spanAt(def, S.cam + nx - 10, S.cam + nx + 11);
    if (b1 - t1 < 14 || P.y - 6 < t1 - 2 || P.y + 6 > b1 + 2) { if (b1 - t1 >= 14 && Math.abs(P.vx) > 0) { /* slide: let the vertical push sort it */ } else nx = P.x; }
    P.x = nx;
    P.y = clamp(P.y + P.vy, 7, PH - 7);
    this.pushPlayer();
    P.prop = (P.prop + 1 + Math.abs(P.vx) * 0.6) % 8;
    // torpedoes
    if (P.fcd > 0) P.fcd--;
    if (IN.h('a') && P.fcd === 0 && S.shots.length < 8) { this.fire(); P.fcd = FIRE_T; }
    // sonar / salvo
    if (IN.p('b')) {
      if (S.lockT > 0 && S.en.concat(S.boss ? [S.boss] : []).some(e => this.lockCount(e))) this.salvo();
      else if (S.son >= 1 && !S.ping) this.pingStart();
      else Chip.sfx('nope');
    }
  },
  // the cave pushes the sub: up or down out of the rock, or back with the scroll; pinned against the left edge = crushed
  pushPlayer() {
    const S = this.S, P = S.P, def = this.def();
    let [t, b] = spanAt(def, S.cam + P.x - 10, S.cam + P.x + 11);
    if (b - t < 14) {   // the rock closes in on the sub: pushed back
      P.x -= SCROLL + 0.5; [t, b] = spanAt(def, S.cam + P.x - 10, S.cam + P.x + 11);
      if (P.x < 10 && b - t < 14 && S.mode === 'play' && !P.inv) return this.die('crush');
      if (P.x < 8) P.x = 8;
    }
    if (P.y - 6 < t) { P.y = t + 6; if (P.vy < 0) P.vy = 0; }
    if (P.y + 6 > b) { P.y = b - 6; if (P.vy > 0) P.vy = 0; }
  },
  fire() {
    const S = this.S, P = S.P, wx = S.cam + P.x + 12;
    const add = (dy, vy) => S.shots.push({ x: wx, y: P.y + 1 + dy, vx: SHOT_V, vy, t: 0 });
    if (S.power >= 2) { add(-3, 0); add(4, 0); } else add(1, 0);
    if (S.power >= 3) { add(-4, -1.3); add(5, 1.3); }
    Chip.sfx('shot');
  },
  stepShots() {
    const S = this.S, def = this.def();
    for (const s of S.shots) {
      s.x += s.vx; s.y += s.vy; s.t++;
      if (s.x > S.cam + SW + 8 || s.y < -4 || s.y > PH + 4) { s.dead = 1; continue; }
      if (s.y < topAt(def, s.x) || s.y > botAt(def, s.x)) { s.dead = 1; this.spark(s.x, s.y, 3, 'E'); continue; }
      for (const e of S.en) {
        if (e.dead || e.hide || Math.abs(e.x - s.x) > E[e.k].hw + 3 || Math.abs(e.y - s.y) > E[e.k].hh + 2) continue;
        s.dead = 1; this.hurt(e, 1); break;
      }
      if (!s.dead && S.boss) { const r = this.bossShot(s.x, s.y, 1); if (r) s.dead = 1; }
    }
    S.shots = S.shots.filter(s => !s.dead);
    // homing torpedoes of a salvo
    for (const h of S.hts) {
      h.t++;
      const tg = h.boss ? (S.boss && this.bossPart(h.part)) : S.en.find(e => e.id === h.tg && !e.dead);
      if (tg) {
        const dx = tg.x - h.x, dy = tg.y - h.y, d = Math.hypot(dx, dy) || 1;
        const sp = Math.min(6, 2.6 + h.t * 0.12), turn = h.t < 8 ? 0.12 : 0.35;
        h.vx += (dx / d * sp - h.vx) * turn; h.vy += (dy / d * sp - h.vy) * turn;
        if (d < 7) {
          h.dead = 1; this.boom(h.x, h.y, 1);
          if (h.boss) { if (S.boss) this.bossDamage(4, h.x, h.y, true); }
          else this.hurt(tg, 9, true);
        }
      } else if (h.t > 90) { h.dead = 1; }
      h.x += h.vx; h.y += h.vy;
      if (h.t % 2 === 0) S.fx.push({ k: 'bub', x: h.x - h.vx, y: h.y - h.vy, vx: 0, vy: -0.2, t: 18 });
      if (h.x < S.cam - 20 || h.x > S.cam + SW + 20 || h.y < -20 || h.y > PH + 20) h.dead = 1;
    }
    S.hts = S.hts.filter(h => !h.dead);
    if (S.salvo && !S.hts.length) this.endSalvo();
  },
  hurt(e, n, bySalvo) {
    const S = this.S; e.hp -= n; e.flash = 4;
    if (e.hp > 0) { Chip.sfx('hit'); if (!e.alert && e.k !== 'kib') e.alert = 120; return; }
    e.dead = 1; e.gone = 1; S.kills++;
    let pts = E[e.k].pts;
    if (bySalvo && S.salvo) { const k = ++S.salvo.n; pts *= Math.min(8, k); if (k >= 2) S.pops.push({ x: e.x, y: e.y - 18, t: 50, n: 'x' + Math.min(8, k), c: 'l' }); }
    this.addScore(pts, e.x, e.y - 10, bySalvo ? 'm' : '7');
    this.boom(e.x, e.y, e.k === 'naut' || e.k === 'jel' ? 2 : 1);
    if (e.k === 'naut') S.items.push({ k: e.item || 'P', x: e.x, y: e.y, t: 0 });
    // ARCADE and later rounds: some creatures burst into a revenge spine
    if (!S.tut && (S.gm === 'arcade' || S.round > 1) && S.kills % 3 === 0 && e.x - S.cam > 60) this.aimed(e.x, e.y, 'spine', 1.1);
    if (S.tut && S.tut.cnt != null) { const L = TUT[S.tut.i]; if (L.goal === 'kill' || (L.goal === 'salvo' && bySalvo) || (L.goal === 'wake' && e.k === 'puf')) S.tut.cnt++; }
  },
  /* ---- sonar ---- */
  pingStart() {
    const S = this.S, P = S.P, def = this.def(), px = S.cam + P.x + 4, py = P.y;
    S.ping = { x: px, y: py, t: 0, hit: {} }; S.son = 0; S.lockT = 0;
    for (const e of S.en) e.lk = 0; if (S.boss) S.boss.lk = [];
    Chip.sfx('ping');
    // the cave's outline answers the ring: echo points along the rock edges, each shown when the ring reaches it
    for (let x = px - PING_R; x <= px + PING_R; x += 4) {
      for (const y of [topAt(def, x), botAt(def, x)]) {
        if (y <= 1 || y >= PH - 1) continue;
        const d = Math.hypot(x - px, y - py); if (d > PING_R) continue;
        S.echo.push({ x, y, at: S.frame + this.ringT(d), t: 0 });
      }
    }
    if (S.tut && TUT[S.tut.i].goal === 'ping') S.tut.cnt = 1;
  },
  ringR(t) { const f = Math.min(1, t / PING_T); return PING_R * (1 - (1 - f) * (1 - f)); },
  ringT(d) { return Math.round(PING_T * (1 - Math.sqrt(Math.max(0, 1 - d / PING_R)))); },
  lockCount(e) { return e.boss ? (e.lk || []).length : e.lk ? 1 : 0; },
  stepSonar(live) {
    const S = this.S, def = this.def();
    if (!S.ping) { if (S.son < 1) S.son = Math.min(1, S.son + 1 / (S.gm === 'easy' || S.tut ? SON_T_EASY : SON_T)); if (S.son >= 1 && S.sonWas < 1) Chip.sfx('ready'); S.sonWas = S.son; }
    if (S.ping) {
      const p = S.ping; p.t++;
      const r = this.ringR(p.t);
      let locks = S.en.filter(e => e.lk).length + (S.boss ? (S.boss.lk || []).length : 0);
      for (const e of S.en) {
        if (p.hit[e.id] || e.dead) continue;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d <= r) {
          p.hit[e.id] = 1; e.rev = 240; e.alert = 300; e.woke = 1;
          if (!e.hide && locks < MAX_LOCK && e.x > S.cam - 4 && e.x < S.cam + SW + 4) { e.lk = 1; locks++; Chip.sfx('lock'); }
        } else if (d <= r + 60 && p.t >= PING_T) { p.hit[e.id] = 1; e.alert = 240; }   // just outside the ring: heard, not seen
      }
      if (S.boss) this.bossPing(p, r);
      if (p.t >= PING_T) { S.ping = null; S.lockT = LOCK_T; }
    } else if (S.lockT > 0) { S.lockT--; if (S.lockT === 0) { for (const e of S.en) e.lk = 0; if (S.boss) S.boss.lk = []; } }
    for (const q of S.echo) if (S.frame >= q.at) q.t++;
    S.echo = S.echo.filter(q => q.t < 360 && q.x > S.cam - 8);
  },
  salvo() {
    const S = this.S, P = S.P, ox = S.cam + P.x + 6, oy = P.y;
    const tg = S.en.filter(e => e.lk && !e.dead), parts = S.boss ? (S.boss.lk || []) : [];
    const n = tg.length + parts.length; if (!n) return;
    S.salvo = { n: 0, of: tg.length, boss: parts.length };
    let i = 0;
    const spread = k => { const a = (k - (n - 1) / 2) * 0.5; return [Math.cos(a) * 2.2, Math.sin(a) * 2.6 - 0.4]; };
    for (const e of tg) { const [vx, vy] = spread(i++); S.hts.push({ x: ox, y: oy, vx, vy, t: 0, tg: e.id }); e.lk = 0; }
    for (const pi of parts) { const [vx, vy] = spread(i++); S.hts.push({ x: ox, y: oy, vx, vy, t: 0, boss: 1, part: pi }); }
    if (S.boss) S.boss.lk = [];
    S.lockT = 0; Chip.sfx('salvo'); S.flash = 3;
  },
  endSalvo() {
    const S = this.S, v = S.salvo; S.salvo = null;
    if (v.of >= 4 && v.n >= v.of) { const b = v.of * 1000; this.addScore(b, S.cam + 160, 70, 'm'); S.pops.push({ x: S.cam + 160, y: 56, t: 90, n: 'PERFECT SALVO!', c: 'l' }); Chip.sfx('perfect'); }
  },
  /* ---- what swims in ---- */
  spawn() {
    const S = this.S, def = this.def(), sp = def.spawn;
    while (S.si < sp.length && sp[S.si][0] <= S.cam) {
      const [x, kind, y, opt] = sp[S.si++];
      if (S.gm === 'easy' && (kind === 'kibW' || kind === 'kibV' || kind === 'kibD') && S.si % 2 === 0) continue;
      this.put(kind, S.cam + SW + 14, y, opt, x);
      if (S.gm === 'arcade' && S.si % 4 === 0 && (kind === 'lamp' || kind === 'squ')) this.put(kind, S.cam + SW + 40, typeof y === 'number' ? clamp(y + 30, 40, 170) : y, opt, x);
    }
  },
  put(kind, wx, y, opt, at) {
    const S = this.S, def = this.def();
    const mk = (k, x, yy, o) => { const e = Object.assign({ id: (S.eid = (S.eid || 0) + 1), k, x, y: yy, vx: 0, vy: 0, hp: E[k].hp, t: 0, alert: 0, rev: 0, lk: 0, face: -1, y0: yy }, o || {}); S.en.push(e); return e; };
    if (kind === 'kibW') { for (let i = 0; i < 5; i++) mk('kib', wx + i * 16, y, { ph: i * 0.7, amp: 22, path: 'wave', delay: 0 }); return; }
    if (kind === 'kibV') { for (let i = 0; i < 5; i++) mk('kib', wx + Math.abs(i - 2) * 14, y + (i - 2) * 14, { path: 'line' }); return; }
    if (kind === 'kibD') { const up = y > 100; for (let i = 0; i < 5; i++) mk('kib', wx + i * 14, up ? PH + 8 + i * 12 : -8 - i * 12, { path: 'dive', ty: up ? y - 40 : y + 40, dir: up ? -1 : 1 }); return; }
    if (kind === 'urch' || kind === 'crab' || kind === 'gulp') {
      const x = Math.max(wx, at + 320) - 320 + 320;   // sits on the rock at the spawn's column (brought in at the right edge)
      const fl = y === 'F', yy = fl ? botAt(def, wx) : topAt(def, wx);
      if ((fl && yy >= PH - 2) || (!fl && yy <= 2)) return;   // no rock there (open water): skip
      mk(kind, wx, fl ? yy - (kind === 'urch' ? 6 : kind === 'crab' ? 6 : 0) : yy + (kind === 'urch' ? 6 : kind === 'crab' ? 6 : 0), { up: !fl, hide: kind === 'gulp' ? 1 : 0, out: 0, base: yy });
      return;
    }
    if (kind === 'naut') { mk('naut', wx, y, { item: opt || 'P' }); return; }
    mk(kind, wx, y);
  },
  stepEnemy(e) {
    const S = this.S, P = S.P, px = S.cam + P.x, def = this.def(); e.t++;
    if (e.rev > 0) e.rev--; if (e.alert > 0) e.alert--; if (e.flash > 0) e.flash--;
    const on = e.x > S.cam - 10 && e.x < S.cam + SW + 10, fm = this.fireMul();
    switch (e.k) {
      case 'kib':
        if (e.path === 'wave') { e.x -= 1.0; e.y = e.y0 + Math.sin(e.t / 18 + e.ph) * e.amp; }
        else if (e.path === 'line') { e.x -= 1.3; }
        else if (e.path === 'dive') { e.x -= 0.9; e.y += e.dir * 1.6; if ((e.dir < 0 && e.y < e.ty) || (e.dir > 0 && e.y > e.ty)) { e.path = 'line'; } }
        if (e.alert > 0 && !e.dove) { e.dove = 1; e.path = 'chase'; }
        if (e.path === 'chase') { e.vy += clamp(P.y - e.y, -1, 1) * 0.08; e.vy = clamp(e.vy, -1.3, 1.3); e.y += e.vy; e.x -= 1.7; }
        e.face = -1; break;
      case 'lamp':
        e.x -= 0.55; e.y = e.y0 + Math.sin(e.t / 40) * 6;
        if (on && e.x > px + 30 && e.t % Math.round((e.alert ? 60 : 150) * fm) === 40) this.aimed(e.x - 6, e.y - 5, 'orb', 1);
        break;
      case 'puf':
        if (e.alert > 0 && !e.big && !e.blown) { e.big = 1; e.bt = 0; }
        if (e.big) { e.bt++; e.x -= 0.1; if (e.bt === 45) { this.radial(e.x, e.y, 8, 'spine', 1.2, e.t * 0.1); Chip.sfx('spines'); } if (e.bt > 90) { e.big = 0; e.blown = 1; } }
        else { e.x -= 0.4; e.y = e.y0 + Math.sin(e.t / 30) * 8; if (e.alert <= 0) e.blown = 0; }
        break;
      case 'jel': {
        const per = e.alert ? 40 : 70, ph = e.t % per;
        if (ph === 0) e.vy = e.alert ? clamp((P.y - e.y) * 0.02, -1.4, 1.4) - 0.6 : -0.9;
        e.vy += 0.03; e.vy = Math.min(e.vy, 0.45); e.y += e.vy; e.x -= 0.3;
        e.y = clamp(e.y, topAt(def, e.x) + 10, botAt(def, e.x) - 10);
        if (e.alert && on && ph === 20 && e.t % (per * 3) === 20) this.aimed(e.x, e.y + 6, 'orbB', 0.9);
        break;
      }
      case 'urch':
        if (e.alert > 0 && on) { e.ut = (e.ut || 0) + 1; if (e.ut === 20 || (e.ut > 20 && (e.ut - 20) % Math.round(120 * fm) === 0)) { this.radial(e.x, e.y, 8, 'spine', 1.1, 0.2); Chip.sfx('spines'); } }
        else e.ut = 0;
        break;
      case 'squ':
        if (e.alert > 0) {
          if (e.t % 50 === 0) { const dx = px - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1; e.vx = dx / d * 2.8; e.vy = dy / d * 2.8; Chip.sfx('dash'); }
          e.vx *= 0.95; e.vy *= 0.95; e.x += e.vx - 0.2; e.y += e.vy; e.face = e.vx > 0 ? 1 : -1;
        } else { e.x -= 0.5; e.y = e.y0 + Math.sin(e.t / 50) * 10; e.face = -1; }
        e.y = clamp(e.y, topAt(def, e.x) + 8, botAt(def, e.x) - 8);
        break;
      case 'crab':
        e.face = px < e.x ? -1 : 1;
        if (on && px < e.x - 20 && e.t % Math.round((e.alert ? 60 : 130) * fm) === 50) this.aimed(e.x, e.y + (e.up ? 4 : -4), 'orb', 1);
        break;
      case 'gulp': {
        // in the hole; it lunges out (sooner once awake), bites, goes back
        const per = Math.round((e.alert ? 80 : 160) * fm), ph = (e.t + 30) % per, dir = e.up ? 1 : -1;
        const out = ph < 20 ? 0 : ph < 34 ? (ph - 20) / 14 : ph < 64 ? 1 : ph < 80 ? 1 - (ph - 64) / 16 : 0;
        e.out = out; e.hide = out < 0.3 ? 1 : 0; e.y = e.base + dir * (8 + out * 38); e.open = ph > 30 && ph < 56 && (ph >> 3) & 1;
        if (ph === 34 && on) Chip.sfx('bite');
        break;
      }
      case 'naut': e.x -= 0.7; e.y = e.y0 + Math.sin(e.t / 26) * 14; break;
    }
    // swimmers keep off the rock (the dive-in schools once they have arrived)
    if (e.k !== 'crab' && e.k !== 'urch' && e.k !== 'gulp' && !(e.k === 'kib' && e.path === 'dive')) { const hh = E[e.k].hh + 2, t0 = topAt(def, e.x) + hh, b0 = botAt(def, e.x) - hh; if (t0 < b0) e.y = clamp(e.y, t0, b0); }
    if (e.x < S.cam - 40 || e.y < -60 || e.y > PH + 60 || (e.x > S.cam + SW + 200)) e.gone = 1;
  },
  aimed(x, y, k, spd) {
    const S = this.S, P = S.P, dx = S.cam + P.x - x, dy = P.y - y, d = Math.hypot(dx, dy) || 1, v = 1.5 * spd * this.bulletV();
    S.eb.push({ x, y, vx: dx / d * v, vy: dy / d * v, k, t: 0 });
  },
  radial(x, y, n, k, spd, a0) { const S = this.S, v = 1.3 * spd * this.bulletV(); for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2; S.eb.push({ x, y, vx: Math.cos(a) * v - SCROLL * 0.3, vy: Math.sin(a) * v, k, t: 0 }); } },
  stepBullets() {
    const S = this.S, def = this.def();
    for (const b of S.eb) {
      b.t++; if (b.g) b.vy += b.g; b.x += b.vx; b.y += b.vy;
      if (b.x < S.cam - 10 || b.x > S.cam + SW + 10 || b.y < -10 || b.y > PH + 10) b.dead = 1;
      else if (b.k !== 'ring' && b.t > 4 && (b.y < topAt(def, b.x) - 2 || b.y > botAt(def, b.x) + 2)) { b.dead = 1; this.spark(b.x, b.y, 2, b.k === 'spine' ? 'p' : 'x'); }
    }
    S.eb = S.eb.filter(b => !b.dead);
  },
  /* ---- items, air vents ---- */
  stepItems() {
    const S = this.S, P = S.P, px = S.cam + P.x;
    for (const it of S.items) {
      it.t++; it.y += Math.sin(it.t / 12) * 0.3 - 0.05; it.x += 0.15;
      if (Math.abs(it.x - px) < 12 && Math.abs(it.y - P.y) < 9 && S.mode === 'play') {
        it.dead = 1;
        if (it.k === 'A') { S.air = Math.min(AIR_T, S.air + AIR_T * 0.4); Chip.sfx('air'); S.pops.push({ x: it.x, y: it.y - 12, t: 60, n: 'AIR!', c: 'x' }); }
        else if (S.power < 3) { S.power++; Chip.sfx('power'); S.pops.push({ x: it.x, y: it.y - 12, t: 60, n: 'POWER UP!', c: 'p' }); }
        else { this.addScore(2000, it.x, it.y - 12, 'm'); Chip.sfx('power'); }
        if (S.tut && TUT[S.tut.i].goal === 'item') S.tut.cnt = 1;
      }
      if (it.x < S.cam - 20 || it.t > 900) it.dead = 1;
    }
    S.items = S.items.filter(i => !i.dead);
  },
  stepVents() {
    const S = this.S, def = this.def(), P = S.P, px = S.cam + P.x;
    const vents = S.tut ? (S.tut.vent ? [S.tut.vent] : []) : def.vents;
    for (const vx of vents) {
      if (vx < S.cam - 10 || vx > S.cam + SW + 10) continue;
      const by = botAt(def, vx);
      if ((S.frame + vx) % 60 === 0) for (let i = 0; i < 3; i++) S.bubs.push({ x: vx + (i - 1) * 4, y: by - 4 - i * 6, ph: i * 2.1 + S.frame * 0.1, t: 0, big: i === 1 });
    }
    for (const b of S.bubs) {
      b.t++; b.y -= 0.7; b.x += Math.sin(b.t / 9 + b.ph) * 0.35;
      if (b.y < topAt(def, b.x) + 2 || b.t > 400) b.dead = 1;
      if (!b.dead && S.mode === 'play' && Math.abs(b.x - px) < 11 && Math.abs(b.y - P.y) < 8) { b.dead = 1; S.air = Math.min(AIR_T, S.air + AIR_T * (b.big ? 0.06 : 0.04)); Chip.sfx('bubble'); S.fx.push({ k: 'pop', x: b.x, y: b.y, t: 10 }); if (S.tut && TUT[S.tut.i].goal === 'bub') S.tut.cnt++; }
    }
    S.bubs = S.bubs.filter(b => !b.dead);
  },
  /* ---- effects ---- */
  boom(x, y, big) {
    const S = this.S, n = big === 2 ? 18 : big ? 10 : 5;
    S.fx.push({ k: 'flash', x, y, t: big ? 14 : 8, r: big === 2 ? 26 : big ? 16 : 9 });
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + Math.random(), v = 0.6 + Math.random() * (big ? 1.8 : 1); S.fx.push({ k: 'chunk', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 16 + (i % 6) * 3, c: 'lmno'[i % 4] }); }
    for (let i = 0; i < (big ? 6 : 3); i++) S.fx.push({ k: 'bub', x: x + (i - 2) * 3, y, vx: (Math.random() - 0.5) * 0.6, vy: -0.6 - Math.random() * 0.5, t: 30 + i * 6 });
    Chip.sfx(big === 2 ? 'boomL' : 'boom'); if (big === 2) S.shake = 10;
  },
  spark(x, y, n, c) { for (let i = 0; i < n; i++) this.S.fx.push({ k: 'chunk', x, y, vx: (Math.random() - 0.7) * 1.4, vy: (Math.random() - 0.5) * 1.4, t: 8, c }); },
  stepFx() {
    const S = this.S;
    for (const f of S.fx) { f.t--; if (f.vx != null) { f.x += f.vx; f.y += f.vy; } if (f.k === 'chunk') { f.vx *= 0.92; f.vy = f.vy * 0.92 + 0.02; } if (f.k === 'bub') f.x += Math.sin(f.t / 4) * 0.2; }
    S.fx = S.fx.filter(f => f.t > 0);
    for (const p of S.pops) { p.t--; p.y -= p.t > 30 ? 0.4 : 0; }
    S.pops = S.pops.filter(p => p.t > 0);
    if (S.shake > 0) S.shake--; if (S.flash > 0) S.flash--;
    for (const k of S.ink) k.t++; S.ink = S.ink.filter(k => k.t < k.life);
  },
  /* ---- losing a sub ---- */
  die(why) {
    const S = this.S; S.mode = 'dying'; S.t = 0; S.why = why || 'hit';
    const P = S.P; this.boom(S.cam + P.x, P.y, 2); Chip.stop(); Chip.sfx('die');
    for (const e of S.en) e.lk = 0; if (S.boss) S.boss.lk = []; S.lockT = 0; S.salvo = null; S.hts = [];
  },
  stepDying() {
    const S = this.S; S.frame++;
    this.stepWorld(false);
    if (S.t === 100) {
      if (S.tut) { S.mode = 'ready'; S.t = 30; this.respawn(); return; }
      S.lives--;
      if (S.lives <= 0) {
        if (S.cont > 0) { S.mode = 'continue'; S.t = 0; Chip.play('cont'); return; }
        S.mode = 'gameover'; S.t = 0; Chip.play('over'); return;
      }
      this.respawn(); S.mode = 'ready'; S.t = 0;
    }
  },
  respawn() {
    const S = this.S, P = S.P, def = this.def();
    P.x = 60; const [t, b] = spanAt(def, S.cam + 50, S.cam + 71); P.y = (t + b) / 2; P.vx = P.vy = 0; P.inv = 150;
    S.power = Math.max(1, S.power - 1); S.air = AIR_T; S.son = 1; S.eb = [];
  },
  stepContinue() {
    const S = this.S, n = 9 - Math.floor(S.t / 60);
    if (S.cs == null) S.cs = 0;
    if (S.t > 20 && (IN.p('l') || IN.p('r') || IN.p('u') || IN.p('d'))) { S.cs ^= 1; Chip.sfx('move'); }
    if (S.t > 30 && (IN.p('a') || IN.p('st'))) {
      if (S.cs === 0) { S.cont--; S.conts++; S.lives = S.lv0 || 3; S.score = 0; S.nextLife = 20000; S.cs = null; Chip.sfx('coin'); this.respawn(); S.power = 1; S.mode = 'ready'; S.t = 0; return; }
      S.cs = null; S.cont = 0; S.mode = 'gameover'; S.t = 0; Chip.sfx('select'); Chip.stop(); Chip.play('over'); return;
    }
    if (n < 0) { S.cs = null; S.cont = 0; S.mode = 'gameover'; S.t = 0; Chip.stop(); Chip.play('over'); return; }
    if (S.t % 60 === 0 && S.t > 0) Chip.sfx('tick');
  },
  stepClear() {
    const S = this.S; S.frame++;
    this.stepFx(); this.stepBullets();
    const P = S.P; if (S.t > 60) { P.x += 0.5 + (S.t - 60) * 0.04; P.y += Math.sin(S.t / 10) * 0.3; }
    if (S.t === 20) Chip.play('clear');
    if (S.t > 200 && S.air > 0) { const k = Math.min(S.air, 90); S.air -= k; S.airPts = (S.airPts || 0) + 1; if (S.airPts % 2 === 0) { this.addScore(100); Chip.sfx('tick'); } }
    if (S.t > 200 && S.air <= 0 && !S.clearT) S.clearT = S.t;
    if (S.clearT && S.t > S.clearT + 80) {
      S.airPts = 0; S.clearT = 0;
      if (S.stage === STAGES.length - 1) { S.mode = 'ending'; S.t = 0; S.sp = 0; Chip.play('ending'); return; }
      S.stage++; this.loadStage(true);
    }
  },
  stepStory() {
    const S = this.S, pages = S.mode === 'opening' ? OPENING : ENDING;
    if (IN.p('st') || (S.t > 30 && IN.p('a'))) { if (IN.p('st')) S.sp = pages.length; else S.sp++; S.t = 0; Chip.sfx('move'); }
    else if (S.t > 360) { S.sp++; S.t = 0; }
    if (S.sp >= pages.length) {
      if (S.mode === 'opening') { this.loadStage(true); return; }
      // the end of a round: EASY ends here; otherwise the next round, deeper
      if (S.gm === 'easy') { S.mode = 'gameover'; S.fin = 1; S.t = 0; Chip.play('allclear'); return; }
      S.round++; S.stage = 0; this.loadStage(true);
    }
  },
  /* ---- the attract loop, the mode select, the name entry ---- */
  stepAttract() {
    const S = this.S, len = S.mode === 'title' ? 600 : S.mode === 'howplay' ? 560 : 420;
    if (S.t > len) { S.mode = S.mode === 'title' ? 'howplay' : S.mode === 'howplay' ? 'cast' : S.mode === 'cast' ? 'scores' : 'title'; S.t = 0; if (S.mode === 'scores') S.board = ['normal', 'arcade', 'easy'][(this.boardTurn = (this.boardTurn || 0) + 1) % 3]; }
  },
  stepSelect() {
    const S = this.S;
    if (IN.p('u') || IN.p('l')) { S.sel = (S.sel + 3) % 4; Chip.sfx('move'); }
    if (IN.p('d') || IN.p('r')) { S.sel = (S.sel + 1) % 4; Chip.sfx('move'); }
    if ((IN.p('a') || IN.p('st')) && S.t > 6) { Chip.sfx('select'); if (S.sel === 3) { this.startTutorial(); return; } this.newGame(['easy', 'normal', 'arcade'][S.sel]); if (this.onStart) this.onStart(); }
  },
  afterGame() {
    const S = this.S, sc = this.scores();
    if (S.score > sc[sc.length - 1].s) { S.mode = 'entry'; S.t = 0; const last = BB.load().name; S.name = (typeof last === 'string' && last.length === 3 ? last : 'AAA').split(''); S.ni = 0; Chip.play('entry'); }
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
    const sc = this.scores().concat([{ n: S.name.join(''), s: S.score }]).sort((a, b) => b.s - a.s).slice(0, 10);
    r.scores[this.boardKey(S.gm)] = sc; r.name = S.name.join(''); BB.save(r);
    this.S = this.attractState(); this.S.mode = 'scores'; this.S.board = S.gm; this.S.hl = S.name.join('') + S.score;
    Chip.play('title'); if (this.onEnd) this.onEnd();
  },

  /* ================= TRAINING ================= */
  startTutorial() {
    this.S = { mode: 'ready', t: 0, stage: 0, round: 1, score: 0, lives: 99, nextLife: 1e12, seed: 7, sid: Date.now(), gm: 'easy', cont: 0, conts: 0, power: 1, frame: 0, tut: { i: 0, cnt: 0, ok: 0, okT: 0 } };
    this.loadStage(true); this.S.mode = 'ready'; this.S.t = 0; this.lesson(0); Chip.hold('train', () => this.S.tut);
    if (this.onTut) this.onTut();
  },
  lesson(i) {
    const S = this.S, tu = S.tut; tu.i = i; tu.cnt = 0; tu.ok = 0; tu.okT = 0; tu.vent = null; tu.air = 0; tu.dark = 0; tu.wave = 0;
    S.en = []; S.eb = []; S.items = []; S.bubs = []; S.son = 1; S.ping = null; S.lockT = 0; S.air = AIR_T;
    const L = TUT[i];
    if (L.goal === 'bub') { tu.air = 1; S.air = AIR_T * 0.3; tu.vent = Math.round(S.cam + 250); }
    if (L.goal === 'ping') tu.dark = 1;
    if (L.goal === 'item') S.power = 1;
    if (this.onTut) this.onTut();
  },
  stepTut() {
    const S = this.S, tu = S.tut, L = TUT[tu.i];
    tu.wave++;
    // feed each lesson with its creatures
    const live = S.en.length;
    if (L.goal === 'kill' && live < 3 && tu.wave % 90 === 0) this.put('kibW', S.cam + SW + 10, 70 + (tu.wave / 90 % 3) * 30);
    if (L.goal === 'bub' && tu.wave % 200 === 0) tu.vent = Math.round(S.cam + 300);
    if (L.goal === 'ping' && live < 4 && tu.wave % 60 === 0) this.put('squ', S.cam + SW + 10, 50 + (tu.wave / 60 % 4) * 35);
    if (L.goal === 'salvo' && live < 4 && tu.wave % 70 === 0) this.put('lamp', S.cam + SW + 10, 50 + (tu.wave / 70 % 4) * 34);
    if (L.goal === 'wake' && live < 2 && tu.wave % 100 === 0) this.put('puf', S.cam + SW + 10, 70 + (tu.wave / 100 % 2) * 60);
    if (L.goal === 'item' && !live && !S.items.length && tu.wave % 120 === 0) this.put('naut', S.cam + SW + 10, 100, 'P');
    if (!tu.ok && tu.cnt >= L.n) { tu.ok = 1; tu.okT = 0; Chip.sfx('ok'); if (this.onTut) this.onTut(); }
    if (tu.ok) { tu.okT++; S.P.inv = Math.max(S.P.inv, 2); if (tu.okT > 75) { if (tu.i + 1 >= TUT.length) return this.endTutorial(true); this.lesson(tu.i + 1); } }
  },
  endTutorial(done) {
    const r = BB.load(); if (done) { r.tut = r.tut || {}; r.tut[RECKEY] = 1; BB.save(r); }
    this.S = { mode: 'select', t: 0, frame: 0, sel: 1 }; Chip.play('clear'); this.S.tutDone = 120;
    if (this.onTut) this.onTut();
  },
  tutInfo() { const S = this.S; return S && S.tut ? { key: TUT[S.tut.i].key, n: S.tut.i + 1, of: TUT.length, ok: !!S.tut.ok } : null; },
  // the lesson's line in the arcade font when the language can be spelled with it; otherwise app.js lays the HTML box over
  tutLines() {
    const S = this.S; if (!S || !S.tut || !this.tutStr) return null;
    const keys = this.tutKeys ? this.tutKeys() : { J: 'Z', F: 'X' };
    const raw = this.tutStr(TUT[S.tut.i].key).replace(/\{J\}/g, keys.J).replace(/\{F\}/g, keys.F), s = raw.toUpperCase();
    // letters the arcade font lacks (kana, kanji): the hall's dot letters (js/tutfont.js, { u: 1, l })
    for (const ch of s) if (ch !== ' ' && !BB.FONT[ch]) return BB.TF.lines(raw, 280);
    const out = []; let cur = '';
    for (const w of s.split(' ')) { if ((cur + ' ' + w).trim().length > 37) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
    if (cur) out.push(cur); return out;
  },

  /* =====================================================================================================
     bosses. The scroll has stopped; the boss enters from the right. bossParts() gives the parts in world
     coordinates: { x, y, r, weak } — weak parts take damage and can be locked, the others turn shots aside.
     ===================================================================================================== */
  startBoss() {
    const S = this.S, def = this.def(), k = def.boss, ax = S.cam + SW;
    const hp = { crag: 140, ribbon: 170, inkmaw: 200, lumen: 230, gloom: 300 }[k] * (S.gm === 'easy' ? 0.7 : 1) * (1 + 0.2 * (S.round - 1));
    S.boss = { k, boss: 1, x: ax + 80, y: 120, hp: Math.round(hp), max: Math.round(hp), t: 0, st: 'enter', lk: [], flash: 0, seg: [] };
    if (k === 'ribbon') for (let i = 0; i < 16; i++) S.boss.seg.push({ x: ax + 80 + i * 10, y: 120 });
    Chip.stop(); Chip.play('warning'); S.warnT = 150;
  },
  bossPart(i) { const p = this.bossParts()[i]; return p && p.weak ? p : null; },
  bossParts() {
    const S = this.S, B = S.boss; if (!B) return [];
    const t = B.t, x = B.x, y = B.y;
    switch (B.k) {
      case 'crag': { const op = B.claw || 0; return [
        { x: x - 6, y: y - 34, r: 6, weak: 1 }, { x: x + 6, y: y - 36, r: 6, weak: 1 },             // eyes on stalks
        { x: x, y: y, r: 26 }, { x: x + 26, y: y - 6, r: 22 },                                   // body, shell
        { x: x - 30 - op * 70, y: y + 14, r: 11, claw: 1 }, { x: x - 22, y: y + 22, r: 9 },     // the snapping claw, the other
      ]; }
      case 'ribbon': { const out = [{ x: B.seg[0].x, y: B.seg[0].y, r: 9, weak: 1 }]; B.seg.forEach((s, i) => { if (i) out.push({ x: s.x, y: s.y, r: 7, weak: i % 5 === 0 ? 1 : 0 }); }); return out; }
      case 'inkmaw': { const out = [{ x: x - 18, y: y, r: 9, weak: 1 }, { x: x + 14, y: y - 4, r: 26 }]; (B.arms || []).forEach(a => out.push({ x: a.tx, y: a.ty, r: 6, weak: 1, arm: 1 })); return out; }
      case 'lumen': { const open = B.open || 0; return [{ x, y: y + 4, r: 12, weak: open > 0.5 ? 1 : 0 }, { x: x - 30, y: y + 4, r: 9, weak: 1 }, { x: x + 30, y: y + 4, r: 9, weak: 1 }, { x, y: y - 14, r: 34 }]; }
      case 'gloom': { const lure = B.lure || { x: x - 60, y: y - 40 }; return [{ x: lure.x, y: lure.y, r: 7, weak: 1 }, { x: x - 24, y: y + 6, r: 14, weak: (B.mouth || 0) > 0.5 ? 1 : 0 }, { x: x + 10, y: y - 8, r: 36 }, { x: x + 46, y: y, r: 22 }]; }
    }
    return [];
  },
  bossHits(px, py) { if (this.S.boss.st === 'die') return false; return this.bossParts().some(p => Math.hypot(p.x - px, p.y - py) < p.r + 4) || (this.S.boss.k === 'lumen' && this.S.eb.some(() => false)); },
  bossShot(x, y, n) {
    const B = this.S.boss; if (!B || B.st === 'die' || B.st === 'enter') return false;
    for (const p of this.bossParts()) if (Math.hypot(p.x - x, p.y - y) < p.r + 2) { if (p.weak) this.bossDamage(n, x, y); else { this.spark(x, y, 3, 'E'); Chip.sfx('clink'); } return true; }
    return false;
  },
  bossDamage(n, x, y, salvo) {
    const S = this.S, B = S.boss; if (B.st === 'die') return;
    B.hp -= n; B.flash = 4; this.addScore(salvo ? 100 : 10); Chip.sfx('hit');
    if (salvo && S.salvo) S.salvo.n++;
    if (B.hp <= 0) { B.hp = 0; B.st = 'die'; B.t = 0; S.eb = []; Chip.stop(); Chip.sfx('boomL'); this.addScore(10000 * (S.stage + 1), B.x, B.y - 30, 'm'); }
  },
  bossPing(p, r) {
    const S = this.S, B = S.boss; if (B.st === 'enter' || B.st === 'die') return;
    B.rev = 240; B.lk = B.lk || [];
    this.bossParts().forEach((q, i) => { if (!q.weak || B.lk.includes(i) || B.lk.length >= 4) return; if (Math.hypot(q.x - p.x, q.y - p.y) <= r) { B.lk.push(i); Chip.sfx('lock'); } });
    B.angry = 200;
  },
  stepBoss() {
    const S = this.S, B = S.boss, P = S.P, px = S.cam + P.x, fm = this.fireMul(), def = this.def(); B.t++;
    if (B.flash > 0) B.flash--; if (B.rev > 0) B.rev--; if (B.angry > 0) B.angry--;
    if (S.warnT > 0) { S.warnT--; if (S.warnT === 0) Chip.play('boss'); }
    if (B.st === 'die') {
      if (B.t % 8 === 0) this.boom(B.x + (Math.random() - 0.5) * 70, B.y + (Math.random() - 0.5) * 50, B.t % 24 === 0 ? 2 : 1);
      if (B.t > 150) { S.boss = null; S.bossDone = 1; S.mode = 'clear'; S.t = 0; S.eb = []; }
      return;
    }
    const ax = S.cam + 250, hurry = (B.angry ? 1.4 : 1) * (1 + 0.15 * (S.round - 1)) * (B.hp < B.max / 2 ? 1.2 : 1);
    switch (B.k) {
      case 'crag': {
        // a big hermit crab in a sunken bell on the sea floor: shuffles, lobs rocks, shoots the claw across the floor
        const fy = botAt(def, B.x) - 30;
        if (B.st === 'enter') { B.x -= 1; B.y = fy; if (B.x <= ax) { B.st = 'fight'; B.t = 0; } break; }
        B.x = ax + Math.sin(B.t / 70) * 26; B.y = fy + Math.sin(B.t / 9) * 1;
        const cyc = B.t % Math.round(240 / hurry);
        if (cyc === 60 || cyc === 90 || (B.angry && cyc === 120)) { for (let i = 0; i < 3; i++) { const b = { x: B.x - 10, y: B.y - 20, vx: -1.2 - i * 0.7 - Math.random() * 0.4, vy: -2.6 - i * 0.3, k: 'rock', g: 0.06, t: 0 }; S.eb.push(b); } Chip.sfx('throw'); }
        if (cyc > 150 && cyc < 200) { const f = (cyc - 150) / 50; B.claw = f < 0.4 ? f / 0.4 : f < 0.6 ? 1 : 1 - (f - 0.6) / 0.4; if (cyc === 152) Chip.sfx('snap'); } else B.claw = 0;
        if (B.t % Math.round(70 * fm) === 0) this.aimed(B.x - 6, B.y - 34, 'orb', 1);
        break;
      }
      case 'ribbon': {
        // a giant eel: the head swims a looping path round the arena, the body follows
        const sg = B.seg, h = sg[0];
        if (B.st === 'enter') { h.x -= 1.6; h.y = 110 + Math.sin(B.t / 20) * 30; if (h.x <= S.cam + 260) { B.st = 'fight'; B.t = 0; } }
        else {
          const sp = 0.018 * hurry, a = B.t * sp;
          const tx = S.cam + 175 + Math.sin(a) * 120, ty = 106 + Math.sin(a * 2) * 62;
          h.vx = (tx - h.x) * 0.08; h.vy = (ty - h.y) * 0.08; h.x += h.vx; h.y += h.vy;
          if (B.t % Math.round(110 * fm / hurry) === 0) { for (const a2 of [-0.3, 0, 0.3]) { const dx = px - h.x, dy = P.y - h.y, aa = Math.atan2(dy, dx) + a2, v = 1.6 * this.bulletV(); S.eb.push({ x: h.x, y: h.y, vx: Math.cos(aa) * v, vy: Math.sin(aa) * v, k: 'orb', t: 0 }); } Chip.sfx('spit'); }
        }
        for (let i = 1; i < sg.length; i++) { const a = sg[i - 1], b = sg[i], dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy) || 1; if (d > 10) { b.x = a.x - dx / d * 10; b.y = a.y - dy / d * 10; } }
        B.x = h.x; B.y = h.y;
        break;
      }
      case 'inkmaw': {
        // a giant squid hanging in the trench: four arms reach for the sub, ink clouds put out the light
        if (!B.arms) B.arms = [0, 1, 2, 3].map(i => ({ ph: i * 1.6, tx: 0, ty: 0, reach: 0 }));
        if (B.st === 'enter') { B.x -= 0.8; B.y = 100; if (B.x <= ax) { B.st = 'fight'; B.t = 0; } }
        else { B.x = ax + Math.sin(B.t / 90) * 16; B.y = 104 + Math.sin(B.t / 50) * 30; }
        B.arms.forEach((a, i) => {
          const cyc = (B.t + i * 40) % Math.round(200 / hurry), lunge = cyc > 120 && cyc < 170 ? Math.sin((cyc - 120) / 50 * Math.PI) : 0;
          const ang = Math.PI + (i - 1.5) * 0.45 + Math.sin(B.t / 30 + a.ph) * 0.2, len = 50 + lunge * 90;
          const bx = B.x - 10, by = B.y + 10 + (i - 1.5) * 8;
          let tx = bx + Math.cos(ang) * len, ty = by + Math.sin(ang) * len;
          if (lunge > 0) { tx += (px - tx) * lunge * 0.35; ty += (P.y - ty) * lunge * 0.5; }
          a.bx = bx; a.by = by; a.tx = tx; a.ty = clamp(ty, 8, PH - 8);
        });
        if (B.t % Math.round(260 / hurry) === 100) { S.ink.push({ x: B.x - 30, y: B.y, r: 0, t: 0, life: 420, vx: -0.6 }); Chip.sfx('ink'); }
        for (const k of S.ink) { k.x += k.vx; k.r = Math.min(46, k.r + 1.2); }
        if (B.t % Math.round(90 * fm) === 30) this.aimed(B.x - 18, B.y, 'orb', 1);
        break;
      }
      case 'lumen': {
        // a huge glowing jellyfish: sinks and rises, lets out young jellies, rings of light pulse out; the core opens to breathe
        if (B.st === 'enter') { B.x -= 0.7; B.y = 80; if (B.x <= ax - 20) { B.st = 'fight'; B.t = 0; } }
        else { B.x = ax - 20 + Math.sin(B.t / 120) * 40; B.y = 86 + Math.sin(B.t / 40) * 34; }
        const cyc = B.t % Math.round(300 / hurry);
        B.open = cyc > 180 && cyc < 260 ? 1 : 0;
        if (cyc === 60 && S.en.length < 6) { this.put('jel', B.x - 10, B.y + 30); Chip.sfx('spawn'); }
        if (cyc === 120 || (B.angry && cyc === 150)) { this.radial(B.x, B.y + 4, 16, 'orbB', 0.9, B.t * 0.05); Chip.sfx('spines'); }
        if (B.t % Math.round(80 * fm) === 0) this.aimed(B.x - 30, B.y + 4, 'orb', 1);
        break;
      }
      case 'gloom': {
        // the abyss's master: all dark but the lure; it opens its jaws and lunges, the lure flashes to blind
        if (!B.lure) B.lure = { x: B.x - 60, y: B.y - 40 };
        if (B.st === 'enter') { B.x -= 0.6; B.y = 110; if (B.x <= ax) { B.st = 'fight'; B.t = 0; } }
        else {
          const cyc = B.t % Math.round(320 / hurry);
          let lx = ax;
          if (cyc > 200 && cyc < 260) lx = ax - Math.sin((cyc - 200) / 60 * Math.PI) * 120;   // the lunge
          B.x += (lx - B.x) * 0.08; B.y += ((P.y + 10) - B.y) * 0.01 + Math.sin(B.t / 40) * 0.3; B.y = clamp(B.y, 70, 150);
          B.mouth = cyc > 170 && cyc < 270 ? 1 : 0;
          if (cyc === 180) Chip.sfx('roar');
          if (cyc === 100) { S.flash = 10; Chip.sfx('flashL'); }
          if (cyc > 100 && cyc < 160 && cyc % 12 === 0) this.aimed(B.lure.x, B.lure.y, 'orb', 1.1);
          if (B.mouth && cyc % 10 === 0) { const a = Math.PI + (Math.random() - 0.5) * 1.2; S.eb.push({ x: B.x - 30, y: B.y + 6, vx: Math.cos(a) * 1.8 * this.bulletV(), vy: Math.sin(a) * 1.8 * this.bulletV(), k: 'spine', t: 0 }); }
        }
        const lx = B.x - 56 + Math.sin(B.t / 25) * 10, ly = B.y - 44 + Math.cos(B.t / 31) * 8;
        B.lure.x += (lx - B.lure.x) * 0.2; B.lure.y += (ly - B.lure.y) * 0.2;
        break;
      }
    }
  },

  /* ================= draw ================= */
  draw(ctx) {
    const S = this.S; D.use(ctx);
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores' || S.mode === 'howplay') return this.drawAttract();
    if (S.mode === 'entry') return this.drawEntry();
    if (S.mode === 'select') return this.drawSelect();
    if (S.mode === 'opening' || S.mode === 'ending') return this.drawStory();
    const sh = S.shake ? [(Math.random() * 4 - 2) | 0, (Math.random() * 4 - 2) | 0] : [0, 0];
    D.clear('0');
    ctx.save(); ctx.translate(sh[0], OY + sh[1]);
    ctx.beginPath(); ctx.rect(0, 0, SW, PH); ctx.clip();
    this.drawScene();
    ctx.restore();
    this.drawHud(); this.drawGauges();
    if (S.tut) this.drawTutCap();
    if (S.mode === 'intro') this.drawIntro();
    if (S.mode === 'ready' && !S.tut && (S.t >> 3) % 4 !== 3) this.banner('READY!', 'm');
    if (S.warnT > 0 && (S.warnT >> 3) & 1) { this.banner('WARNING!', 'p', -10); D.text(BOSSNAME[this.def().boss] + ' APPROACHING', 160, 126, 'p', { a: 'c' }); }
    if (S.mode === 'clear') this.drawClear();
    if (S.mode === 'gameover' && S.fin) this.drawTheEnd();
    else if (S.mode === 'gameover') this.drawOver();
    if (S.mode === 'continue') this.drawContinue();
  },
  // the sea, the cave, everyone in it, then the dark over it all, then what shines through the dark
  drawScene() {
    const S = this.S, def = this.def(), th = THEMES[def.theme], g = D.g, cam = S.cam, f = S.frame;
    // water: bands of the depth's colours, getting darker downward
    const w = def.water;
    g.drawImage(grad(SW, PH, w, [0, 0.45, 1]), 0, 0);
    // light shafts from the surface in the shallows
    if (def.n === 1 || (S.tut && !S.tut.dark)) for (let i = 0; i < 4; i++) {
      const x0 = ((i * 107 - cam * 0.2) % 430 + 430) % 430 - 60, wd = 14 + (i % 2) * 8, sw = Math.sin((f + i * 70) / 80) * 5;
      for (let y = 0; y < 160; y++) { const dens = (1 - y / 160) * 7, xx = Math.round(x0 + y * 0.4 + sw * y / 160); for (let x = 0; x < wd; x++) if (BAYER[(y & 3) * 4 + ((xx + x) & 3)] < dens * Math.sin(Math.PI * (x + 0.5) / wd)) D.px(xx + x, y, 'x'); }
    }
    // far: the wrecks, the minefields, the pipelines, the base (scenery.js)
    SC.begin(); SC.far(def, cam, f, def.theme);
    // marine snow
    for (let i = 0; i < 40; i++) { const x = ((hsh(i, 5) * 400 - cam * 0.6 - f * 0.1) % 340 + 340) % 340 - 10, y = ((hsh(i, 6) * 240 + f * (0.08 + hsh(i, 7) * 0.1)) % 220); D.px(x, y, th.snow); }
    // the cave
    this.drawCave(def, th);
    // the vents and their bubbles
    const vents = S.tut ? (S.tut.vent ? [S.tut.vent] : []) : def.vents;
    for (const vx of vents) { const x = vx - cam; if (x < -20 || x > SW + 20) continue; const by = botAt(def, vx); D.rect(x - 7, by - 3, 14, 4, '9'); D.rect(x - 4, by - 6, 8, 4, '8'); D.rect(x - 2, by - 7, 4, 1, '0'); if ((f >> 2) & 1) D.px(x, by - 9, '6'); }
    // creatures, shots, the boss
    if (S.boss) this.drawBoss();
    for (const e of S.en) this.drawEnemy(e);
    for (const it of S.items) this.drawItem(it);
    for (const s of S.shots) D.spr('torp', s.x - cam - 4, s.y - 1);
    for (const h of S.hts) D.spr('htorp', h.x - cam - 3, h.y - 2);
    if (S.mode !== 'dying' || S.t < 4) this.drawSub();
    for (const fx of S.fx) this.drawFx(fx, cam);
    // ---- the dark ----
    this.drawDark(def);
    SC.shine((x, y) => this.open(x, y));
    // ---- what shines through ----
    for (const b of S.bubs) D.spr(b.big ? 'bub' : 'bubS', b.x - cam - 2, b.y - 2);
    for (const e of S.en) this.drawGlowing(e);
    if (S.boss) this.drawBossGlow();
    for (const q of S.echo) { if (q.t <= 0) continue; const c = q.t < 20 ? '7' : q.t < 120 ? 'y' : q.t < 240 ? 'z' : 'A'; if (q.t > 240 && (q.x + q.y + (q.t >> 2)) & 1) continue; D.px(q.x - cam, q.y, c); D.px(q.x - cam + 2, q.y, c); }
    if (S.ping) { const r = this.ringR(S.ping.t), x = S.ping.x - cam, y = S.ping.y; ring(x, y, r, S.ping.t < 24 ? '7' : 'x', 1.3); if (r > 10) ring(x, y, r - 5, 'y', 2.5); if (r > 20) ring(x, y, r - 12, 'z', 4); }
    for (const b of S.eb) this.drawBullet(b, cam);
    for (const it of S.items) this.drawItem(it, true);
    // locks: a reticle on every locked creature (and the boss's weak spots)
    for (const e of S.en) if (e.lk) this.reticle(e.x - cam, e.y, f);
    if (S.boss && S.boss.lk) this.bossParts().forEach((p, i) => { if (S.boss.lk.includes(i)) this.reticle(p.x - cam, p.y, f); });
    // the sub's own shape stays readable in the dark: its portholes and lamp
    if (S.mode !== 'dying') { const P = S.P; if (!(P.inv && (f >> 2) & 1)) { D.px(P.x + 12, P.y + 1, 'l'); D.px(P.x + 11, P.y + 1, 'l'); } }
    for (const p of S.pops) D.text(p.n, p.x - cam, p.y - 8, p.c, { a: 'c' });
    if (S.flash) { g.globalAlpha = 1; for (let y = 0; y < PH; y += 2) if ((y >> 1) % (S.flash > 5 ? 1 : 2) === 0) D.rect(0, y, SW, 1, '7'); }
    // the boss's health
    if (S.boss && S.boss.st !== 'enter') { const B = S.boss; D.rect(110, 2, 100, 4, '1'); D.rect(110, 2, Math.ceil(100 * B.hp / B.max), 4, B.hp < B.max * 0.3 ? 'p' : 'n'); D.frame(109, 1, 102, 6, '9'); }
  },
  open(x, y) { const def = this.def(), ci = Math.floor((this.S.cam + x) / COL); return y > (def.top[ci] || 0) && y < (def.bot[ci] == null ? PH : def.bot[ci]); },
  drawCave(def, th) {
    const S = this.S, cam = S.cam, tex = rockTex(def.theme), g = D.g;
    const c0 = Math.floor(cam / COL), off = cam - c0 * COL;
    for (let i = 0; i <= SW / COL + 1; i++) {
      const ci = c0 + i, x = Math.round(i * COL - off), t = def.top[Math.min(def.top.length - 1, ci)], b = def.bot[Math.min(def.bot.length - 1, ci)], tx = ((ci * COL) % 64 + 64) % 64;
      if (t > 0) { g.drawImage(tex, tx, 0, COL, t, x, 0, COL, t); D.rect(x, t - 2, COL, 2, th.edge); D.rect(x, t, COL, 1, th.rock[3]); }
      if (b < PH) { g.drawImage(tex, tx, b, COL, PH - b, x, b, COL, PH - b); D.rect(x, b, COL, 2, th.edge); if (hsh(ci, 4) > 0.6) D.px(x + 1, b - 1, th.edge); }
      SC.surface(def, def.theme, ci, x, t, b, S.frame); SC.props(def, def.theme, ci, x, b, S.frame);
      // decorations on the rock: weed tufts, shells, coral
      const hv = hsh(ci, def.n * 3);
      if (b < PH && hv > 0.86) this.deco(x, b, def.theme, hv, 1);
      if (t > 4 && hv < 0.06) this.deco(x, t, def.theme, hv, -1);
    }
  },
  deco(x, y, theme, hv, dir) {
    const f = this.S.frame, sway = Math.round(Math.sin(f / 30 + x / 20));
    if (theme === 'kelp' && dir > 0) { const h = 20 + (hv * 300 % 40); for (let k = 0; k < h; k++) D.px(x + 2 + Math.round(Math.sin((k + f / 3) / 7) * 2 * k / h) + (k > h / 2 ? sway : 0), y - k, k % 5 === 0 ? 'g' : 'h'); return; }
    if (theme === 'shelf' && dir > 0) { if (hv > 0.94) { D.rect(x, y - 3, 5, 3, 'G'); D.px(x + 1, y - 4, 'c'); D.px(x + 3, y - 4, 'c'); } else for (let k = 0; k < 7; k++) D.px(x + 1 + (k > 3 ? sway : 0), y - k, k % 2 ? 'h' : 'g'); return; }
    if (theme === 'reef') { const c = hv > 0.93 ? 't' : 'C'; for (let k = 0; k < 8; k++) { D.px(x + 1, y - dir * k, c); if (k % 3 === 2) { D.px(x, y - dir * k - dir, c); D.px(x + 3, y - dir * k, c); } } return; }
    if (theme === 'abyss' || theme === 'trench') { if (dir < 0) { for (let k = 0; k < 6 + hv * 40 % 6; k++) D.px(x + 1, y + k, '9'); } else { D.rect(x, y - 2, 4, 2, theme === 'abyss' ? '3' : '8'); D.px(x + 1, y - 3, theme === 'abyss' ? 'B' : 'w'); } return; }
    for (let k = 0; k < 5; k++) D.px(x + 1, y - dir * k, 'i');
  },
  drawSub() {
    const S = this.S, P = S.P, f = S.frame;
    if (P.inv && (f >> 2) & 1 && S.mode !== 'clear') return;
    if (S.mode === 'continue' || S.mode === 'gameover') return;   // she is in the story (drawContinue / drawOver)
    const x = Math.round(P.x - 12), y = Math.round(P.y - 7), fr = P.prop < 4 ? 0 : 1;
    D.spr('sub' + fr, x, y);
    if (P.prop < 2 || (P.prop >= 4 && P.prop < 6)) D.spr('prop0', x - 1, y + 7); else D.spr('prop1', x - 1, y + 7);
    if ((f >> 3) % 3 === 0) S.fx.push({ k: 'bub', x: S.cam + P.x - 14, y: P.y + 1, vx: -0.3, vy: -0.25, t: 20 });
  },
  drawEnemy(e, tnt) {
    const S = this.S, x = Math.round(e.x - S.cam), y = Math.round(e.y), f = S.frame, fl = e.face > 0;
    if (x < -30 || x > SW + 30) return;
    const tint = tnt || (e.flash ? '7' : null), sp = (n, w, h, o) => D.spr(n, x - (w >> 1), y - (h >> 1), Object.assign({ flip: fl, tint }, o || {}));
    switch (e.k) {
      case 'kib': sp('kib' + ((f >> 3) & 1), 10, 7); break;
      case 'lamp': sp('lamp' + ((f >> 4) & 1), 14, 12); break;
      case 'puf': if (e.big) { const s = e.bt < 10 ? '' : 'B'; if (s) sp('pufB', 16, 16); else sp('puf0', 12, 12); } else sp('puf' + ((f >> 4) & 1), 12, 12); break;
      case 'jel': sp('jel' + ((e.t % 70) < 20 ? 1 : 0), 14, 16); break;
      case 'urch': sp('urch', 14, 14, e.up ? { rot: Math.PI } : {}); break;
      case 'squ': sp('squ' + ((f >> 3) & 1), 14, 16); break;
      case 'crab': D.spr('crab' + ((f >> 4) & 1), x - 8, e.up ? y - 6 : y - 6, { tint, rot: e.up ? Math.PI : 0 }); break;
      case 'gulp': this.drawGulper(e, x, y, tint); break;
      case 'naut': sp('naut' + ((f >> 4) & 1), 16, 16); break;
    }
  },
  drawGulper(e, x, y, tint) {
    // the hole always shows; the body reaches from it to the head
    const up = e.up, hy = Math.round(e.base), dir = up ? 1 : -1;
    D.rect(x - 9, hy - (up ? 0 : 3), 18, 3, '0'); D.rect(x - 7, hy - (up ? -3 : 5), 14, 2, '0');
    if (e.out <= 0.05) return;
    for (let yy = hy; yy * dir < y * dir; yy += dir * 5) D.spr('gulpB', x - 4, yy - 2, { tint, rot: up ? Math.PI / 2 : -Math.PI / 2 });
    D.spr(e.open ? 'gulp1' : 'gulp0', x - 9, y - 6, { tint, rot: up ? -Math.PI / 2 : Math.PI / 2 });
  },
  drawItem(it, glow) {
    const S = this.S, x = Math.round(it.x - S.cam), y = Math.round(it.y);
    if (glow) { if ((S.frame >> 2) & 1) ring(x, y, 9, it.k === 'A' ? 'x' : 'p', 2); return; }
    D.spr(it.k === 'A' ? 'capA' : 'capP', x - 6, y - 6);
  },
  drawBullet(b, cam) {
    const x = b.x - cam, y = b.y, f = this.S.frame;
    if (b.k === 'orb') D.spr('orb', x - 2, y - 2, { tint: (f >> 2) & 1 ? null : { x: 'y' } });
    else if (b.k === 'orbB') D.spr('orbB', x - 2, y - 2, { tint: (f >> 2) & 1 ? null : { B: 'C' } });
    else if (b.k === 'spine') D.spr('spine', x - 1, y - 1);
    else if (b.k === 'rock') { D.rect(x - 3, y - 3, 7, 7, '1'); D.rect(x - 2, y - 3, 5, 7, '9'); D.rect(x - 2, y - 2, 5, 1, '8'); D.rect(x - 3, y, 7, 1, '2'); D.px(x, y + 2, (f >> 2) & 1 ? 'p' : 'q'); }   // a depth charge
  },
  // what shows in the dark: eyes (always), glowing creatures, and the outlines the sonar revealed
  drawGlowing(e) {
    const S = this.S, x = Math.round(e.x - S.cam), y = Math.round(e.y), f = S.frame, ty = E[e.k];
    if (x < -30 || x > SW + 30 || e.hide) return;
    // shown by the sonar: the creature's shape in sonar green, fading out
    if (e.rev > 0 && (e.rev > 50 || (e.rev >> 2) & 1) && e.k !== 'jel' && this.def().amb < 0.9) { this.drawEnemy(e, e.flash ? '7' : e.rev > 100 ? SONAR : SONAR_DIM); }
    if (e.k === 'jel') { const on = (e.t % 70) < 30 || e.alert; D.spr('jel' + ((e.t % 70) < 20 ? 1 : 0), x - 7, y - 8, { tint: on ? null : { s: 't', '7': 's' }, flip: e.face > 0 }); return; }
    if (e.k === 'lamp') { const l = e.face > 0 ? x + 5 : x - 5; D.spr('orb', l - 2, y - 7, { tint: ((f >> 3) & 1) || e.alert ? null : { x: 'l', '7': 'l' } }); }
    for (const [dx, dy] of ty.eyes || []) { const ex = x + (e.face > 0 ? -dx : dx), ey = e.up && (e.k === 'crab' || e.k === 'urch') ? y - dy : y + dy; if (e.k === 'gulp') { if (e.out > 0.4) D.px(x + (e.up ? 3 : -3), y + (e.up ? 5 : -5), 'p'); continue; } D.px(ex, ey, e.alert ? ((f >> 2) & 1 ? 'p' : '7') : (f >> 5) % 3 ? 'q' : 'p'); }
  },
  reticle(x, y, f) {
    const r = 9 + ((f >> 2) & 1), c = (f >> 3) & 1 ? 'l' : 'p';
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { D.rect(x + sx * r - (sx > 0 ? 3 : 0), y + sy * r, 4, 1, c); D.rect(x + sx * r, y + sy * r - (sy > 0 ? 3 : 0), 1, 4, c); }
    D.px(x, y, c);
  },
  drawFx(fx, cam) {
    const x = fx.x - cam, y = fx.y;
    if (fx.k === 'chunk') D.px(x, y, fx.t > 6 ? fx.c : '9');
    else if (fx.k === 'bub') { if (fx.t > 12) { D.px(x, y, '6'); D.px(x + 1, y - 1, '6'); } else D.px(x, y, '5'); }
    else if (fx.k === 'pop') ring(x, y, 5 - fx.t / 3, '7', 2);
    else if (fx.k === 'flash') { const r = fx.r * (1 - fx.t / 18); disc(x, y, Math.max(1, Math.round(r * 0.6)), fx.t > 8 ? '7' : 'l'); ring(x, y, r, fx.t > 6 ? 'm' : 'o', 1); }
  },
  /* ---- the light map and the dark ---- */
  drawDark(def) {
    const S = this.S, LW = SW / 2, LH = PH / 2;
    if (!this.light) { this.light = new Float32Array(LW * LH); this.ov = document.createElement('canvas'); this.ov.width = SW; this.ov.height = PH; this.ovg = this.ov.getContext('2d'); this.ovImg = this.ovg.createImageData(SW, PH); this.ov32 = new Uint32Array(this.ovImg.data.buffer); }
    let amb = def.amb; if (S.tut && S.tut.dark) amb = 0.06;
    if (S.flash) amb = Math.max(amb, S.flash / 10);
    if (amb >= 0.999 && !S.ink.length) return;
    const Lm = this.light; Lm.fill(amb);
    const add = (cx, cy, r, k) => {   // a round glow, brightest in the middle
      const x0 = Math.max(0, (cx - r) >> 1), x1 = Math.min(LW - 1, (cx + r) >> 1), y0 = Math.max(0, (cy - r) >> 1), y1 = Math.min(LH - 1, (cy + r) >> 1);
      for (let by = y0; by <= y1; by++) for (let bx = x0; bx <= x1; bx++) { const d = Math.hypot(bx * 2 + 1 - cx, by * 2 + 1 - cy) / r; if (d < 1) { const v = (1 - d) * k * 1.6; const o = by * LW + bx; if (v > Lm[o]) Lm[o] = v; } }
    };
    const P = S.P, cam = S.cam;
    if (S.mode !== 'dying' || S.t < 30) {
      add(P.x, P.y, AURA, 0.9);
      // the lamp: a cone ahead of the nose
      const nx = P.x + 12, ny = P.y + 1;
      const x0 = Math.max(0, nx >> 1), x1 = Math.min(LW - 1, (nx + LIGHT_L) >> 1), y0 = Math.max(0, (ny - LIGHT_L * 0.5) >> 1), y1 = Math.min(LH - 1, (ny + LIGHT_L * 0.5) >> 1);
      for (let by = y0; by <= y1; by++) for (let bx = x0; bx <= x1; bx++) {
        const dx = bx * 2 + 1 - nx, dy = by * 2 + 1 - ny, d = Math.hypot(dx, dy); if (d > LIGHT_L || dx <= 0) continue;
        const a = Math.abs(Math.atan2(dy, dx)); if (a > LIGHT_A) continue;
        const v = (1 - d / LIGHT_L) * 1.25 * (1 - Math.pow(a / LIGHT_A, 3)) + 0.12; const o = by * LW + bx; if (v > Lm[o]) Lm[o] = v;
      }
    }
    for (const e of S.en) { const t = E[e.k]; if (t.glowAt && !e.hide) { const gx = e.x - cam + (e.face > 0 ? -t.glowAt[0] : t.glowAt[0]), gy = e.y + t.glowAt[1]; add(gx, gy, t.glowAt[2] * (e.k === 'jel' && (e.t % 70) >= 30 && !e.alert ? 0.7 : 1), 0.7); } }
    for (const b of S.eb) add(b.x - cam, b.y, 12, 0.5);
    for (const s of S.shots) add(s.x - cam, s.y, 10, 0.45);
    for (const h of S.hts) add(h.x - cam, h.y, 16, 0.7);
    for (const it of S.items) add(it.x - cam, it.y, 20, 0.7);
    for (const fx of S.fx) if (fx.k === 'flash') add(fx.x - cam, fx.y, fx.r * 3, 0.9 * fx.t / 14);
    if (S.boss) this.bossLights(add);
    SC.glow(add, (x, y) => this.open(x, y));
    if (S.ping) {   // the ring itself lights what it passes
      const r = this.ringR(S.ping.t), px = S.ping.x - cam, py = S.ping.y, k = 0.95 * (1 - S.ping.t / PING_T * 0.6);
      for (let by = 0; by < LH; by++) for (let bx = 0; bx < LW; bx++) { const d = Math.abs(Math.hypot(bx * 2 + 1 - px, by * 2 + 1 - py) - r); if (d < 12) { const v = (1 - d / 12) * k; const o = by * LW + bx; if (v > Lm[o]) Lm[o] = v; } }
    }
    // ink: puts out the light where it hangs
    for (const ik of S.ink) { const fade = ik.t > ik.life - 60 ? (ik.life - ik.t) / 60 : 1, cx = ik.x - cam, cy = ik.y, r = ik.r; for (let by = Math.max(0, (cy - r) >> 1); by <= Math.min(LH - 1, (cy + r) >> 1); by++) for (let bx = Math.max(0, (cx - r) >> 1); bx <= Math.min(LW - 1, (cx + r) >> 1); bx++) { const d = Math.hypot(bx * 2 + 1 - cx, by * 2 + 1 - cy) / r; if (d < 1) { const o = by * LW + bx; Lm[o] = Math.min(Lm[o], Lm[o] * (d * 0.7 + 0.3 * (1 - fade)) + 0); } } }
    // dither the dark colours over the scene: under half light, the far dark and the near dark; above, near dark and clear
    const c1 = BB.RGB[def.dark[0]], c2 = BB.RGB[def.dark[1]];
    const p1 = (255 << 24) | (c1[2] << 16) | (c1[1] << 8) | c1[0], p2 = (255 << 24) | (c2[2] << 16) | (c2[1] << 8) | c2[0];
    const o32 = this.ov32;
    for (let y = 0; y < PH; y++) {
      const row = (y >> 1) * LW, br = (y & 3) * 4;
      for (let x = 0; x < SW; x++) {
        const lv = Lm[row + (x >> 1)] * 32, b = BAYER[br + (x & 3)];
        o32[y * SW + x] = lv >= 32 ? 0 : lv >= 16 ? (lv - 16 > b ? 0 : p1) : (lv > b ? p1 : p2);
      }
    }
    this.ovg.putImageData(this.ovImg, 0, 0);
    D.g.drawImage(this.ov, 0, 0);
  },

  /* ---- bosses: drawing ---- */
  // tnt: draw every colour as that one (the sonar's silhouette); outlines ('0', '1') stay
  drawBoss(tnt) {
    const S = this.S, B = S.boss, cam = S.cam, x = Math.round(B.x - cam), y = Math.round(B.y), t = B.t;
    const C = c => tnt ? tnt[c] || c : c;
    if (B.st === 'die' && (t >> 2) & 1) return;
    switch (B.k) {
      case 'crag': {
        // DREADCLAW: an armoured walker of the Iron Tide. A riveted dome with a deck gun, a hull of plates and grilles,
        // hydraulic legs, a piston arm with the snapping claw, two camera periscopes (its weak spots)
        const sx = x + 22, sy = y - 6;
        ell(sx, sy, 36, 31, C('1')); ell(sx, sy, 34, 29, C('9')); ell(sx + 3, sy - 5, 27, 21, C('8')); ell(sx + 6, sy - 12, 14, 8, C('6'));
        for (const dy of [-16, -4, 8, 20]) { const w = Math.round(34 * Math.sqrt(Math.max(0, 1 - dy * dy / (29 * 29)))); D.rect(sx - w, sy + dy, w * 2, 1, C('2')); for (let k = -w + 3; k < w - 2; k += 6) D.px(sx + k, sy + dy - 1, C('6')); }
        D.rect(sx - 30, sy + 14, 60, 4, C('1')); for (let k = 0; k < 60; k += 2) D.rect(sx - 30 + k, sy + 15, 1, 2, C(((k >> 1) & 1) ? 'm' : '1'));
        // deck gun on the dome, pointing ahead
        D.rect(sx - 6, sy - 30, 16, 7, C('1')); D.rect(sx - 5, sy - 29, 14, 5, C('9')); D.rect(sx - 4, sy - 29, 12, 1, C('8'));
        D.rect(sx - 34, sy - 28, 29, 4, C('1')); D.rect(sx - 33, sy - 27, 27, 2, C('8')); D.rect(sx - 36, sy - 29, 4, 6, C('1')); D.rect(sx - 35, sy - 28, 2, 4, C('2'));
        D.rect(sx + 14, sy - 8, 8, 5, C('1')); D.rect(sx + 15, sy - 7, 6, 3, C('2')); D.px(sx + 18, sy - 6, C(((t >> 4) & 1) ? 'p' : 'q'));
        for (let k = 0; k < 4; k++) D.px(sx - 16 + k * 3, sy - 22 + (k & 1), C('d'));
        // the hull below
        D.rect(x - 26, y - 4, 44, 24, C('1')); D.rect(x - 25, y - 3, 42, 22, C('9')); D.rect(x - 25, y - 3, 42, 3, C('8')); D.rect(x - 25, y + 16, 42, 3, C('2'));
        for (let k = 0; k < 5; k++) D.rect(x - 21 + k * 8, y + 4, 5, 8, C('1'));
        for (let k = 0; k < 5; k++) D.rect(x - 20 + k * 8, y + 5, 3, 1, C('2'));
        for (let k = 0; k < 7; k++) D.px(x - 23 + k * 6, y + 1, C('6'));
        // hydraulic legs
        for (let i = 0; i < 3; i++) { const lx = x - 16 + i * 13, k = ((t >> 3) + i) & 1; line(lx, y + 18, lx - 6, y + 26 + k, C('1')); line(lx + 1, y + 18, lx - 5, y + 26 + k, C('8')); disc(lx - 6, y + 26 + k, 2, C('2')); D.rect(lx - 10, y + 29 + k, 8, 2, C('9')); }
        // the piston arm and the snapping claw (it shoots across the floor), and the guard claw
        const op = B.claw || 0, cx = x - 30 - op * 70, cy = y + 14;
        for (let k = 0; k <= 8; k++) { const xx = x - 16 + (cx + 8 - (x - 16)) * k / 8, yy = y + 10 + (cy - y - 10) * k / 8; D.rect(xx - 3, yy - 3, 6, 6, C('1')); D.rect(xx - 2, yy - 2, 4, 4, C(k % 2 ? '8' : 'm')); }
        ell(cx, cy, 13, 9, C('1')); ell(cx, cy, 12, 8, C('9')); ell(cx - 1, cy - 3, 9, 4, C('8')); D.px(cx + 3, cy - 4, C('6'));
        const gap = op > 0.2 ? 2 + ((t >> 2) & 1) * 2 : 1; D.rect(cx - 15, cy - gap, 10, gap * 2, '0'); D.rect(cx - 15, cy - gap - 1, 3, 1, C('7')); D.rect(cx - 15, cy + gap, 3, 1, C('7'));
        ell(x - 22, y + 24, 10, 6, C('1')); ell(x - 22, y + 24, 9, 5, C('9')); ell(x - 23, y + 22, 6, 2, C('8'));
        // camera periscopes
        for (const [ex, ey] of [[-6, -34], [6, -36]]) { line(x + ex * 0.4, y - 4, x + ex, y + ey + 4, C('1')); line(x + ex * 0.4 + 1, y - 4, x + ex + 1, y + ey + 4, C('8')); disc(x + ex, y + ey, 5, C('1')); disc(x + ex, y + ey, 4, C('9')); disc(x + ex - 1, y + ey, 2, C('q')); D.px(x + ex - 2, y + ey - 1, C('7')); }
        break;
      }
      case 'ribbon': {
        // CHAINTAIL: a mechanical sea serpent, armoured rings on a cable; every fifth ring a reactor (weak spot)
        const sg = B.seg;
        for (let i = sg.length - 1; i >= 1; i--) {
          const s = sg[i], r = Math.round(Math.max(4, 8 - i * 0.22)), sx = s.x - cam;
          disc(sx, s.y, r + 1, C('1')); disc(sx, s.y, r, C('9')); disc(sx, s.y - 1, r - 2, C('8')); D.rect(sx - r, s.y, r * 2 + 1, 1, C('2')); D.px(sx - 1, s.y - r + 2, C('6'));
          if (i % 2 === 0) { D.rect(sx - 1, s.y - r - 4, 3, 4, C('1')); D.px(sx, s.y - r - 3, C('8')); D.px(sx, s.y - r - 5, C(((t >> 3) + i) & 1 ? 'p' : 'q')); }
          if (i % 5 === 0) { disc(sx, s.y, 5, C('1')); disc(sx, s.y, 4, C('2')); disc(sx, s.y, 3, C('y')); D.px(sx - 1, s.y - 1, C('x')); }
        }
        const h = sg[0], hx = h.x - cam, ang = Math.atan2(h.vy || 0, (h.vx || -1)), fx = Math.cos(ang), fy = Math.sin(ang);
        ell(hx, h.y, 14, 11, C('1')); ell(hx, h.y, 13, 10, C('9')); ell(hx + fx * 2, h.y - 3, 10, 6, C('8')); ell(hx + fx * 3, h.y - 5, 5, 2, C('6'));
        // the jaw: a dark slot toward where it swims, saw teeth; a fin of plates; one red eye
        for (let k = 3; k < 14; k++) { D.px(hx + fx * k + fy * 2, h.y + fy * k + 2, '0'); D.px(hx + fx * k + fy * 3, h.y + fy * k + 3, '0'); }
        for (let k = 4; k < 14; k += 2) D.px(hx + fx * k + fy * 1, h.y + fy * k + 1, C('7'));
        disc(hx + fx * 5 - fy * 4, h.y + fy * 5 - 4, 2, C('1')); D.px(hx + fx * 5 - fy * 4, h.y + fy * 5 - 4, C('p'));
        for (let k = -2; k <= 2; k++) { D.rect(hx - fx * 4 + k * 3, h.y - 13 + Math.abs(k), 2, 4, C('1')); D.px(hx - fx * 4 + k * 3, h.y - 12 + Math.abs(k), C('m')); }
        break;
      }
      case 'inkmaw': {
        for (const a of B.arms || []) {
          const n = 16;
          for (let i = 0; i <= n; i++) { const k = i / n, xx = a.bx + (a.tx - a.bx) * k + Math.sin(k * 6 + t / 8 + a.ph) * 6 * k, yy = a.by + (a.ty - a.by) * k + Math.cos(k * 5 + t / 9) * 4 * k, r = Math.round(6 - k * 3.5); disc(xx - cam, yy, r + 1, C('1')); disc(xx - cam, yy, r, C(i % 2 ? 'u' : 'v')); if (i % 3 === 1) D.px(xx - cam, yy + r - 1, C('s')); }
          disc(a.tx - cam, a.ty, 5, C('1')); disc(a.tx - cam, a.ty, 4, C('t')); disc(a.tx - cam - 1, a.ty - 1, 2, C('s'));
        }
        // the mantle: a long cone pointing right, with fins
        ell(x + 18, y - 4, 33, 23, C('1')); ell(x + 18, y - 4, 31, 21, C('v')); ell(x + 22, y - 9, 24, 13, C('u'));
        ell(x + 50, y - 4, 14, 9, C('1')); ell(x + 50, y - 4, 12, 7, C('v'));
        for (const dy of [-22, 14]) ell(x + 40, y + dy, 10, 5, C('u'));
        for (let i = 0; i < 7; i++) D.rect(x + 2 + i * 7, y - 22 + (i % 2) * 5, 3, 2, C('t'));
        // the eye
        disc(x, y + 2, 10, C('1')); disc(x, y + 2, 9, C('D')); disc(x - 1, y + 2, 6, C('m')); D.rect(x - 7, y + 1, 13, 3, '0'); D.px(x - 3, y - 2, C('7'));
        break;
      }
      case 'lumen': {
        // TIDE FORTRESS: the heart of the enemy base, a dome hung from the rock. Armour rings, a ring of lit ports,
        // two gun pods (weak) and the core that opens to fire (weak while open); cables trail below
        const pul = (t >> 3) & 1;
        ell(x, y - 14, 40, 26, C('1')); ell(x, y - 14, 38, 24, C('9')); ell(x, y - 17, 33, 19, C('8')); ell(x - 8, y - 26, 16, 7, C('6'));
        for (const dy of [-30, -20, -8]) { const w = Math.round(38 * Math.sqrt(Math.max(0, 1 - Math.pow((dy + 14) / 24, 2)))); D.rect(x - w, y + dy, w * 2, 1, C('2')); for (let k = -w + 4; k < w - 3; k += 7) D.px(x + k, y + dy - 1, C('6')); }
        D.rect(x - 2, y - 48, 4, 10, C('1')); D.rect(x - 1, y - 47, 2, 9, C('8')); D.px(x, y - 49, C(pul ? 'p' : 'q'));
        for (let i = 0; i < 9; i++) { D.rect(x - 34 + i * 8, y - 3, 5, 4, C('1')); D.rect(x - 33 + i * 8, y - 2, 3, 2, C(((t >> 4) + i) % 3 ? 'x' : 'y')); }
        D.rect(x - 38, y + 1, 77, 2, C('1')); for (let k = 0; k < 76; k += 2) D.rect(x - 38 + k, y + 3, 1, 4, C(((k >> 1) & 1) ? 'm' : '1')); D.rect(x - 38, y + 7, 77, 2, C('1'));
        for (let i = 0; i < 9; i++) { const tx = x - 32 + i * 8; for (let k = 0; k < 44; k++) { const xx = tx + Math.sin((k + t / 2 + i * 5) / 6) * 3 * k / 44; D.px(xx, y + 10 + k, C(k % 4 === 3 ? '8' : '2')); } D.px(tx + Math.sin((44 + t / 2 + i * 5) / 6) * 3, y + 54, C(((t >> 3) + i) & 1 ? 'p' : 'r')); }
        for (const dx of [-30, 30]) { disc(x + dx, y + 4, 9, C('1')); disc(x + dx, y + 4, 8, C('9')); disc(x + dx, y + 2, 6, C('8')); disc(x + dx, y + 4, 4, C('1')); disc(x + dx, y + 4, 3, C(pul ? 'p' : 'q')); D.rect(x + dx - (dx < 0 ? 14 : -6), y + 8, 8, 3, C('1')); }
        disc(x, y + 4, 12, C('1')); disc(x, y + 4, 11, C(B.open ? '2' : '9'));
        if (B.open) { disc(x, y + 4, 8, C('n')); disc(x, y + 4, 5, C('l')); } else { D.rect(x - 10, y + 3, 21, 2, C('1')); D.rect(x - 1, y - 6, 2, 21, C('1')); disc(x, y + 4, 3, C('2')); }
        break;
      }
      case 'gloom': {
        // huge head, the underbite thrust forward with teeth up, a short body tapering to a ragged tail, dorsal spines
        const m = B.mouth || 0, jaw = m ? 14 + Math.round(Math.sin(t / 3) * 2) : 3;
        for (let i = 0; i < 6; i++) { const r = 22 - i * 3; disc(x + 40 + i * 9, y - 6 + i, r + 1, C('1')); disc(x + 40 + i * 9, y - 6 + i, r, C('2')); }
        ell(x + 92, y - 6, 6, 18, C('1')); ell(x + 92, y - 6, 5, 16, C('2'));
        ell(x + 8, y - 10, 40, 30, C('1')); ell(x + 8, y - 10, 38, 28, C('2')); ell(x + 6, y - 18, 30, 16, C('3'));
        for (let i = 0; i < 6; i++) { const sx = x + 14 + i * 9; line(sx, y - 36 + i * 2, sx + 4, y - 46 + i * 2, C('3')); }
        // the lower jaw, hinged far back
        ell(x - 12, y + 8 + jaw, 32, 9, C('1')); ell(x - 12, y + 8 + jaw, 30, 7, C('2'));
        D.rect(x - 40, y + 2, 52, jaw + 4, '0');
        for (let i = 0; i < 10; i++) { const tx = x - 38 + i * 5, h = i % 3 === 0 ? 7 : 4; D.rect(tx, y + 2, 2, h, C('D')); D.rect(tx + 2, y + 6 + jaw - h, 2, h, C('D')); D.px(tx + 2, y + 6 + jaw - h - 1, C('7')); }
        disc(x - 4, y - 16, 7, C('1')); disc(x - 4, y - 16, 6, '0'); disc(x - 4, y - 16, 3, C('w')); D.px(x - 5, y - 17, C('7'));
        const L = B.lure; for (let k = 0; k <= 10; k++) { const q = k / 10; D.px(x - 10 + (L.x - cam - x + 10) * q, y - 36 + (L.y - y + 36) * q - Math.sin(q * Math.PI) * 10, C('3')); }
        break;
      }
    }
  },
  drawBossGlow() {
    const S = this.S, B = S.boss, cam = S.cam, f = S.frame, x = B.x - cam, y = B.y;
    if (B.st === 'die') return;
    // shown by the sonar (or the abyss lit by the lure's flash): the whole shape in sonar green
    if (this.def().amb < 0.9 && ((B.rev > 0 && (B.rev > 50 || (B.rev >> 2) & 1)) || (B.k === 'gloom' && S.flash))) this.drawBoss(B.rev > 100 || S.flash ? SONAR : SONAR_DIM);
    // bioluminescent markings: the shape of the dark bosses can always be guessed
    if (B.k === 'gloom') { const L = B.lure; for (let i = 0; i < 8; i++) D.px(x - 20 + i * 9, y + 18 - Math.abs(i - 4), (f >> 4) + i & 1 ? 'B' : 'C'); disc(L.x - cam, L.y, 5, (f >> 2) & 1 ? 'B' : '7'); ring(L.x - cam, L.y, 8 + ((f >> 3) & 1), 'C', 2); D.px(x - 6, y - 14, 'w'); if (B.mouth) for (let i = 0; i < 9; i++) D.px(x - 33 + i * 5, y + 3, 'D'); }
    if (B.k === 'lumen') { for (const dx of [-30, 30]) disc(x + dx, y + 4, 3, (f >> 3) & 1 ? 'p' : 'q'); if (B.open) disc(x, y + 4, 6, 'l'); for (let i = 0; i < 9; i++) D.px(x - 32 + i * 8, y - 1, ((f >> 4) + i) % 3 ? 'x' : 'y'); D.px(x, y - 49, (f >> 3) & 1 ? 'p' : 'q'); }
    if (B.k === 'crag') for (const [ex, ey] of [[-6, -34], [6, -36]]) D.px(x + ex - 1, y + ey, (f >> 3) & 1 ? 'p' : 'q');
    if (B.k === 'ribbon') { B.seg.forEach((s, i) => { if (i && i % 5 === 0) disc(s.x - cam, s.y, 2, (f >> 3) & 1 ? 'x' : 'y'); }); }
    if (B.k === 'inkmaw') { D.px(x - 1, y + 2, 'm'); D.px(x, y + 2, 'm'); for (const a of B.arms || []) { D.px(a.tx - cam, a.ty, 't'); } for (let i = 0; i < 7; i++) D.px(x + 3 + i * 7, y - 21 + (i % 2) * 5, (f >> 3) + i & 1 ? 'w' : 't'); }
    // a hit: the weak spot flashes white
    if (B.flash) for (const p of this.bossParts()) if (p.weak) disc(p.x - cam, p.y, Math.min(4, p.r - 2), B.flash & 2 ? '7' : 'l');
  },
  bossLights(add) {
    const S = this.S, B = S.boss, cam = S.cam;
    if (B.k === 'gloom') add(B.lure.x - cam, B.lure.y, 40, 0.9);
    if (B.k === 'lumen') { add(B.x - cam, B.y - 6, 90, 0.75); }
    if (B.k === 'crag') add(B.x - cam + 40, B.y - 14, 18, 0.5);
    if (B.k === 'ribbon') B.seg.forEach((s, i) => { if (i % 5 === 0) add(s.x - cam, s.y, 18, 0.6); });
    if (B.k === 'inkmaw') { add(B.x - cam, B.y + 2, 26, 0.55); for (const a of B.arms || []) add(a.tx - cam, a.ty, 14, 0.5); }
  },

  /* ---- HUD, gauges ---- */
  drawHud() {
    const S = this.S, def = this.def();
    D.rect(0, 0, SW, OY, '0');
    if (S.tut) {
      D.text('TRAINING', 8, 4, 'x'); D.text((S.tut.i + 1) + ' / ' + TUT.length, 312, 4, '7', { a: 'r' });
      for (let i = 0; i < TUT.length; i++) D.rect(124 + i * 12, 6, 9, 4, i < S.tut.i || (i === S.tut.i && S.tut.ok) ? 'm' : i === S.tut.i ? '7' : '2');
      return;
    }
    D.text('1UP', 8, 0, 'p'); for (let i = 0; i < Math.min(5, S.lives - 1); i++) D.spr('life', 36 + i * 10, 0);
    D.text(D.num(S.score), 8, 8, '7');
    if (((S.frame - (S.stageF || 0)) / 180 | 0) % 2 === 0) { D.text('STAGE ' + (S.round > 1 ? S.round + '-' : '') + (S.stage + 1), 160, 0, 'm', { a: 'c' }); D.text(def.name, 160, 8, '7', { a: 'c' }); }
    else { D.text('HI-SCORE', 160, 0, 'x', { a: 'c' }); D.text(D.num(Math.max(S.score, this.hi())), 160, 8, '7', { a: 'c' }); }
    const prog = clamp(S.cam / Math.max(1, def.len - SW), 0, 1), depth = Math.round((def.d0 + (def.d1 - def.d0) * prog) / 10) * 10;
    D.text('DEPTH', 312, 0, 'y', { a: 'r' }); D.text(String(depth).padStart(4, ' ') + 'M', 312, 8, '7', { a: 'r' });
  },
  drawGauges() {
    const S = this.S, y = OY + PH, f = S.frame;
    D.rect(0, y, SW, 12, '0'); D.rect(0, y, SW, 1, '2');
    // AIR
    const ak = S.air / AIR_T, low = ak < 0.25;
    D.text('AIR', 6, y + 3, low && (f >> 3) & 1 ? 'p' : 'x');
    D.rect(32, y + 3, 72, 7, '1'); D.rect(33, y + 4, Math.ceil(70 * ak), 5, low ? 'p' : ak < 0.5 ? 'm' : 'x'); for (let i = 1; i < 4; i++) D.rect(32 + i * 18, y + 4, 1, 5, '0');
    // SONAR
    const ready = S.son >= 1 && !S.ping, lock = S.lockT > 0 && S.en.some(e => e.lk) || (S.boss && S.boss.lk && S.boss.lk.length && S.lockT > 0);
    D.text('SONAR', 116, y + 3, ready ? ((f >> 4) & 1 ? 'B' : 'C') : 'z');
    D.rect(158, y + 3, 56, 7, '1'); D.rect(159, y + 4, Math.ceil(54 * (S.ping ? 0 : S.son)), 5, ready ? 'B' : 'z');
    if (lock) { const n = S.en.filter(e => e.lk).length + (S.boss && S.boss.lk ? S.boss.lk.length : 0); D.rect(158, y + 2, 56, 9, '0'); D.frame(158, y + 2, 56, 9, (f >> 2) & 1 ? 'l' : 'p'); D.text('LOCK ' + n, 186, y + 3, (f >> 3) & 1 ? 'l' : 'm', { a: 'c', sh: false }); }
    // POWER
    D.text('P', 228, y + 3, 'p'); for (let i = 0; i < 3; i++) D.rect(238 + i * 8, y + 4, 6, 5, i < S.power ? 'p' : '2');
    if (!S.tut && S.gm) D.text(S.gm === 'arcade' ? 'ARCADE' : S.gm === 'easy' ? 'EASY' : 'NORMAL', 314, y + 3, '9', { a: 'r', sh: false });
  },
  banner(txt, c, dy) { const w = D.tw(txt, 2) + 24; D.rect(160 - w / 2, 104 + (dy || 0), w, 26, '0'); D.frame(160 - w / 2, 104 + (dy || 0), w, 26, c); D.text(txt, 160, 110 + (dy || 0), c, { a: 'c', s: 2 }); },
  // the stage card (こあ 2026-12-11「STAGE1とかのUIをゲームのデザインに合わせて凝ったグラフィックに」): the sub's sonar console
  // switches on over the sea: a riveted steel frame, a green scope with a sweeping beam, a ping ring and blips, the stage
  // number typed out in glowing cyan, the area's name, and a depth counter that rolls down to the stage's depth band.
  // It switches off like an old tube (squashed to a line, then a dot) as READY! comes
  drawIntro() {
    const S = this.S, def = this.def(), t = S.t, K = BBCard;
    if (S.tut) return;
    const on = K.out(K.k(t, 0, 14)), off = K.k(t, 134, 148);
    const X0 = 12, X1 = 308, Y0 = 62, Y1 = 166, cy = (Y0 + Y1) >> 1;
    let hh = Math.round((Y1 - Y0) / 2 * on * (1 - K.inn(Math.min(1, off * 1.6)))), hw = Math.round((X1 - X0) / 2 * (off > 0.62 ? 1 - K.k(off, 0.62, 1) : 1));
    if (off >= 1) return;
    if (hh < 2) { if (hw > 0) { D.rect(160 - hw, cy - 1, hw * 2, 2, 'B'); D.rect(160 - (hw >> 1), cy, hw, 1, 'D'); } return; }
    const g = D.g; g.save(); g.beginPath(); g.rect(160 - hw, cy - hh, hw * 2, hh * 2); g.clip();
    // the frame: steel with rivets, a dark glass inside with scanlines
    D.rect(X0, Y0, X1 - X0, Y1 - Y0, '9'); D.rect(X0, Y0, X1 - X0, 1, '8'); D.rect(X0, Y1 - 1, X1 - X0, 1, '2'); D.rect(X0 + 1, Y0 + 1, 1, Y1 - Y0 - 2, '8');
    for (const x of [X0 + 4, X1 - 5]) for (let y = Y0 + 5; y < Y1 - 3; y += 12) { D.rect(x - 1, y - 1, 3, 3, '2'); D.px(x - 1, y - 1, '8'); }
    D.rect(X0 + 9, Y0 + 5, X1 - X0 - 18, Y1 - Y0 - 10, '0'); D.frame(X0 + 8, Y0 + 4, X1 - X0 - 16, Y1 - Y0 - 8, '2');
    for (let y = Y0 + 6; y < Y1 - 6; y += 2) D.rect(X0 + 9, y, X1 - X0 - 18, 1, '1');
    // the scope
    const sx = X0 + 50, sy = cy, R = 38;
    K.disc(sx, sy, R, 'k'); K.ring(sx, sy, R, 'i'); K.ring(sx, sy, R + 1, '2'); K.ring(sx, sy, 27, 'j'); K.ring(sx, sy, 14, 'j');
    D.rect(sx - R + 2, sy, R * 2 - 3, 1, 'j'); D.rect(sx, sy - R + 2, 1, R * 2 - 3, 'j');
    const ang = t * 0.11;
    for (let k = 9; k >= 0; k--) {   // the beam and its fading trail
      const a = ang - k * 0.07, c = k === 0 ? 'B' : k < 3 ? 'C' : k < 6 ? 'i' : 'j';
      for (let r = 2; r < R - 1; r++) D.px(sx + Math.cos(a) * r, sy + Math.sin(a) * r, c);
    }
    const pr = (t * 1.3) % 60; if (pr < R) K.ring(sx, sy, pr, pr < R - 12 ? 'C' : 'i');
    const rr = K.rnd(S.stage * 977 + 13);
    for (let i = 0; i < 4 + S.stage; i++) {   // blips: bright when the beam has just passed
      const a = rr() * Math.PI * 2, r = 8 + rr() * (R - 12), bx = sx + Math.cos(a) * r, by = sy + Math.sin(a) * r;
      const since = ((ang - a) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      if (since < 1.2) { D.rect(bx - 1, by - 1, 3, 3, since < 0.3 ? 'B' : 'C'); D.px(bx, by, 'D'); } else if (since < 2.6) D.px(bx, by, 'i');
    }
    D.text('SONAR', sx, Y1 - 13, 'i', { a: 'c', sh: false });
    // the type-out: stage number, then the area's name
    const tx = X0 + 98, tr = X1 - 12, mid = (tx + tr) >> 1;
    const head = 'STAGE ' + K.num(S), n = Math.floor(K.clamp((t - 12) / 4, 0, head.length));
    if (S.round > 1) D.text('ROUND ' + S.round, mid, Y0 + 10, 'y', { a: 'c', sh: false });
    const sty = { s: 3, sp: head.length > 7 ? -2 : 0, fill: ['D', 'B', 'x', 'x', 'y', 'y', 'z'], ol: 'A', sh: '1', sd: 1, a: 'c' };
    const by = Y0 + (S.round > 1 ? 20 : 16), bw = K.w(head, sty), bx = Math.min(mid, tr - 3 - (bw >> 1));
    K.big(head, bx, by, Object.assign(sty, { fx: i => i >= n ? { hide: 1 } : null }));
    if (n < head.length && t > 12) D.rect(bx - (bw >> 1) + n * (24 + sty.sp), by, 20, 21, 'x');   // the cursor while it types
    if (t > 44) { const nm = '> ' + def.name; D.text(K.type(nm, t - 44, 1), tx + 4, by + 30, 'B', { sh: false }); }
    // the depth: a counter rolling down to the band, and a gauge
    if (t > 60) {
      const k = K.out(K.k(t, 60, 100)), d = Math.round(def.d0 * k), dy = by + 46;
      D.text('DEPTH', tx + 4, dy, 'y', { sh: false }); D.text(D.num(d, 4) + 'M', tr - 2, dy, k < 1 && (t >> 1) & 1 ? 'B' : 'x', { a: 'r', sh: false });
      const gx = tx + 4, gw = tr - 2 - gx, gy = dy + 11, f0 = def.d0 / 6500, f1 = def.d1 / 6500;
      D.rect(gx, gy, gw, 5, 'A'); D.frame(gx - 1, gy - 1, gw + 2, 7, '2');
      D.rect(gx + Math.round(gw * f0 * k), gy, Math.max(2, Math.round(gw * (f1 - f0) * K.k(t, 96, 110))), 5, 'C');
      D.rect(gx + Math.round(gw * f0 * k), gy - 2, 1, 9, 'D');
      if (t > 104) D.text(def.d0 + '-' + def.d1 + 'M', tr - 2, gy + 9, 'i', { a: 'r', sh: false });
    }
    g.restore();
    if (t > 30 && t < 134) { const k = K.out(K.k(t, 30, 44)) * (1 - K.inn(K.k(t, 124, 134))); g.save(); g.beginPath(); g.rect(0, Y1 + 4, SW, 46); g.clip(); this.comm(12, Y1 + 6 + Math.round((1 - k) * 44), 200, 'PEARL, DIVE! DIVE!', t - 40, { talk: 1 }); g.restore(); }
  },
  drawTutCap() {
    const S = this.S, tu = S.tut, lines = this.tutLines(); if (!lines) return;
    const u = lines.u, L = lines.l || lines, lh = u ? 18 : 10, h = L.length * lh + (u ? 6 : 8), w = Math.min(316, Math.max(...L.map(l => u ? BB.TF.w(l) : D.tw(l))) + 16), x = Math.round(160 - w / 2), y = 20;
    D.rect(x, y, w, h, '0'); D.frame(x, y, w, h, tu.ok ? 'm' : 'x');
    L.forEach((l, i) => u ? BB.TF.text(l, 160, y + 3 + i * lh, tu.ok ? 'm' : '7', { a: 'c' }) : D.text(l, 160, y + 5 + i * 10, tu.ok ? 'm' : '7', { a: 'c' }));
    if (tu.ok) D.text('OK!', 160, y + h + 6, 'm', { a: 'c', s: 2 });
    else if (TUT[tu.i].n > 1) D.text(tu.cnt + ' / ' + TUT[tu.i].n, 160, y + h + 4, '8', { a: 'c' });
  },


  // ---- the screens between dives (こあ 2026-12-12「コンティニューやゲームオーバーやクリアの画面をいい感じにデザインされた画面に」):
  // all on the sonar console of the stage card — riveted steel, a dark scanlined glass, green phosphor, aqua type
  // the console frame (riveted steel round dark glass); o.alarm turns its rim red and flashing
  consoleFrame(X0, Y0, X1, Y1, o) {
    o = o || {}; const a = o.alarm, fl = a && (o.t >> 4) & 1;
    D.rect(X0 + 3, Y0 + 3, X1 - X0, Y1 - Y0, '0');
    D.rect(X0, Y0, X1 - X0, Y1 - Y0, '9'); D.rect(X0, Y0, X1 - X0, 1, '8'); D.rect(X0, Y1 - 1, X1 - X0, 1, '2'); D.rect(X0 + 1, Y0 + 1, 1, Y1 - Y0 - 2, '8');
    if (a) for (let x = X0 + 10; x < X1 - 10; x += 8) { D.rect(x, Y0 + 1, 4, 2, fl ? 'p' : 'q'); D.rect(x + 4, Y1 - 3, 4, 2, fl ? 'p' : 'q'); }
    for (const x of [X0 + 4, X1 - 5]) for (let y = Y0 + 5; y < Y1 - 3; y += 12) { D.rect(x - 1, y - 1, 3, 3, '2'); D.px(x - 1, y - 1, '8'); }
    D.rect(X0 + 9, Y0 + 5, X1 - X0 - 18, Y1 - Y0 - 10, '0'); D.frame(X0 + 8, Y0 + 4, X1 - X0 - 16, Y1 - Y0 - 8, a ? (fl ? 'q' : 'r') : '2');
    for (let y = Y0 + 6; y < Y1 - 6; y += 2) D.rect(X0 + 9, y, X1 - X0 - 18, 1, '1');
  },
  // the console opening (a bright line that grows, then the screen unfolds from it): returns false while it is still a line
  consoleOpen(t, t0, X0, Y0, X1, Y1) {
    const K = BBCard, on = K.out(K.k(t, t0, t0 + 14)), cy = (Y0 + Y1) >> 1, hh = Math.round((Y1 - Y0) / 2 * on);
    if (t < t0) return false;
    if (hh < 2) { const hw = Math.round((X1 - X0) / 2 * K.k(t, t0, t0 + 6)); D.rect(160 - hw, cy - 1, hw * 2, 2, 'B'); return false; }
    D.g.save(); D.g.beginPath(); D.g.rect(X0 - 2, cy - hh, X1 - X0 + 8, hh * 2 + 4); D.g.clip(); return true;
  },
  // STAGE CLEAR: the console reports in — the scope sweeps round the sub at the centre, STAGE CLEAR types out, the air left in
  // the tank drains into the score on a gauge, then the next area's name comes up
  drawClear() {
    const S = this.S, t = S.t, K = BBCard, def = this.def();
    if (S.tut) { if (t > 30) this.banner('STAGE CLEAR!', 'm', -16); return; }
    const X0 = 12, X1 = 308, Y0 = 58, Y1 = 174, cy = (Y0 + Y1) >> 1;
    if (!this.consoleOpen(t, 30, X0, Y0, X1, Y1)) return;
    this.consoleFrame(X0, Y0, X1, Y1);
    // the scope: rings, the sweep, the sub at its centre and the contacts it has cleared, crossed out
    const sx = X0 + 50, R = 38, ang = t * 0.11;
    K.disc(sx, cy, R, 'k'); K.ring(sx, cy, R, 'i'); K.ring(sx, cy, R + 1, '2'); K.ring(sx, cy, 27, 'j'); K.ring(sx, cy, 14, 'j');
    D.rect(sx - R + 2, cy, R * 2 - 3, 1, 'j'); D.rect(sx, cy - R + 2, 1, R * 2 - 3, 'j');
    for (let k = 9; k >= 0; k--) { const a = ang - k * 0.07, c = k === 0 ? 'B' : k < 3 ? 'C' : k < 6 ? 'i' : 'j'; for (let r = 2; r < R - 1; r++) D.px(sx + Math.cos(a) * r, cy + Math.sin(a) * r, c); }
    const rr = K.rnd(S.stage * 131 + 7);
    for (let i = 0; i < 6; i++) { const a = rr() * Math.PI * 2, r = 12 + rr() * (R - 16), bx = Math.round(sx + Math.cos(a) * r), by = Math.round(cy + Math.sin(a) * r); D.px(bx - 1, by - 1, 'i'); D.px(bx + 1, by + 1, 'i'); D.px(bx + 1, by - 1, 'i'); D.px(bx - 1, by + 1, 'i'); D.px(bx, by, 'C'); }
    D.rect(sx - 3, cy - 1, 7, 3, 'B'); D.rect(sx - 1, cy - 2, 3, 1, 'B'); D.px(sx + 4, cy, (t >> 3) & 1 ? 'D' : 'C');
    D.text('SONAR', sx, Y1 - 13, 'i', { a: 'c', sh: false });
    const tx = X0 + 98, tr = X1 - 14;
    const head = 'STAGE CLEAR', n = Math.floor(K.clamp((t - 42) / 3, 0, head.length)), sty = { s: 2, fill: ['D', 'B', 'x', 'x', 'y', 'y', 'z'], ol: 'A', sh: '1', sd: 1 };
    K.big(head, tx + 2, Y0 + 13, Object.assign(sty, { fx: i => i >= n ? { hide: 1 } : null }));
    if (n < head.length) D.rect(tx + 2 + n * 16, Y0 + 13, 13, 14, 'x');
    if (t > 80) D.text(K.type('> ' + def.name + ' SECURED', t - 80, 1), tx + 4, Y0 + 36, 'B', { sh: false });
    // the air gauge draining into the score
    if (t > 120) {
      const gy = Y0 + 56, gx = tx + 4, gw = tr - gx, f = Math.max(0, S.air / AIR_T), pts = Math.floor((S.airPts || 0) / 2) * 100;
      D.text('AIR', gx, gy, 'y', { sh: false }); D.text(D.num(Math.ceil(f * 100), 3) + '%', tr, gy, 'x', { a: 'r', sh: false });
      D.rect(gx, gy + 10, gw, 6, 'A'); D.frame(gx - 1, gy + 9, gw + 2, 8, '2'); D.rect(gx, gy + 10, Math.round(gw * f), 6, f < 0.25 ? 'p' : 'y'); D.rect(gx, gy + 10, Math.round(gw * f), 1, f < 0.25 ? 's' : 'x');
      for (let i = 1; i < 10; i++) D.rect(gx + Math.round(gw * i / 10), gy + 15, 1, 2, '2');
      if (S.t > 200 && S.air > 0) for (let i = 0; i < 3; i++) { const ph = (t * 2 + i * 9) % 26; D.px(gx + Math.round(gw * f) - 2 + (i - 1) * 3, gy + 8 - ph, 'x'); }
      D.text('AIR BONUS', gx, gy + 24, 'y', { sh: false }); D.text('+' + pts, tr, gy + 24, pts ? 'D' : '9', { a: 'r', sh: false });
    }
    if (S.clearT) {
      const last = S.stage === STAGES.length - 1, nxt = last ? 'SURFACE' : STAGES[S.stage + 1].name, msg = '> NEXT: ' + nxt;
      D.text(K.type(msg, t - S.clearT, 1.2), tx + 4, Y1 - 15, (t >> 3) & 1 || t - S.clearT < 30 ? 'm' : 'n', { sh: false });
    }
    D.g.restore();
    if (t > 60) { const k = K.out(K.k(t, 60, 76)); this.comm(12 - Math.round((1 - k) * 230), Y1 + 6, 240, 'ALL CLEAR! HEADING ON.', t - 70, { wink: 1, talk: 1, c: 'm' }); }
  },
  // ---- the little story under the console (bitbox-spec §2「幕間は物語を演じる」): CONTINUE? — the PEARL, holed, sinks nose down
  // with air streaming from the crack and her warning lamp turning, and out of the black behind her a gulper eel comes,
  // a little nearer every second, its jaw opening from 3. GAME OVER is the same moment played out: GULP! — the eel swallows
  // the sub whole and swims off with her lamp still blinking in its belly (a BURP of bubbles), then the console loses the echo.
  // the PEARL, big (s 2), centre x, y; tilt in radians, crack: leaking; lamp: the warning lamp turning
  deepSub(x, y, tilt, t, o) {
    o = o || {}; const g = D.g;
    g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(Math.round(tilt / 0.08) * 0.08);
    D.spr('sub' + ((t >> 3) & 1), -36, -21, { s: 3 });
    if (o.lamp) { const on = (t >> 3) & 1; D.rect(-2, -23, 5, 4, on ? 'p' : 'r'); if (on) { D.rect(-7, -22, 3, 1, 's'); D.rect(5, -22, 3, 1, 's'); } }
    if (o.crack) { for (const [a, b] of [[14, -6], [15, -5], [16, -5], [17, -4], [18, -4], [17, -3], [19, -3], [16, -6]]) D.px(a, b, '1'); if ((t >> 2) % 5 === 0) { D.px(17, -6, 'm'); D.px(18, -7, 'D'); } }
    g.restore();
    if (o.crack) for (let i = 0; i < 6; i++) { const ph = (t * 1.2 + i * 11) % 66, bx = x + 16 + Math.sin(ph / 6 + i) * 3, by = y - 8 - ph * 1.4; if (by > OY + 4) D.spr(ph < 30 ? 'bub' : 'bubS', bx, by); }
  },
  // the gulper eel: its head (gulp, s 3, facing right), its body in a wave behind it; open: the jaw; belly: a bulge just
  // behind the head with a lamp blinking inside it
  eel(x, y, t, open, belly) {
    const g = D.g, s = 3;
    for (let i = 7; i >= 1; i--) { const bx = x - 16 - i * 18, by = y + Math.sin(t / 10 - i * 0.8) * 6 * Math.min(1, i / 2); if (bx < -30) continue; D.spr('gulpB', bx - 12, by - 6, { s, flip: true }); }
    if (belly) { const bx = x - 30, by = y + 2 + Math.sin(t / 10 - 0.8) * 3; ell(bx, by, 17, 14, '1'); ell(bx, by, 16, 13, 'C'); ell(bx - 2, by + 4, 12, 7, 'h'); BBCard.dith(bx - 14, by - 10, 28, 20, '1', 6); if ((t >> 3) & 1) { disc(bx + 2, by - 2, 4, 'p'); D.px(bx + 2, by - 2, 's'); } else disc(bx + 2, by - 2, 2, 'r'); }
    D.spr(open ? 'gulp1' : 'gulp0', x - 27, y - 18, { s, flip: true });
    if (open) { BBCard.dith(x + 12, y - 2, 14, 8, '0', 10); }
  },
  // CONTINUE?: the console in alarm (at the right) — the rim strobes red, a ring of ten oxygen cells round the big count drains
  // one a second, and YES / NO are two lit console keys; the sinking sub and the eel at the left
  drawContinue() {
    const S = this.S, t = S.t, K = BBCard, n = Math.max(0, 9 - Math.floor(t / 60)), f = (t % 60) / 60, cs = S.cs || 0, g = D.g;
    K.dim(SW, SH, '0', Math.min(10, t / 2), OY, OY + PH);
    // the story at the left: sinking, and the eel closing in from the dark
    const k = 1 - (n - (1 - f)) / 9, sy = 110 + K.clamp(k, 0, 1) * 70, tilt = 0.12 + k * 0.25;
    const ex = -40 + K.clamp(k, 0, 1) * 66 + Math.sin(t / 30) * 4, ey = sy - 10 + Math.sin(t / 22) * 8;
    if (t > 30) this.eel(ex, ey, t, n <= 3 && ((t >> 4) & 1), false);
    this.deepSub(92, sy, tilt, t, { crack: 1, lamp: 1 });
    if (n <= 5 && n > 0 && (t >> 4) & 1) D.text('!', ex + 18, ey - 26, 'p', { a: 'c', sh: '1' });
    g.save(); g.translate(64, 0);
    const X0 = 84, X1 = 252, Y0 = 46, Y1 = 196;
    if (!this.consoleOpen(t, 0, X0, Y0, X1, Y1)) { g.restore(); return; }
    this.consoleFrame(X0, Y0, X1, Y1, { alarm: 1, t });
    D.text('! HULL BREACH !', 168, Y0 + 9, (t >> 4) & 1 ? 'p' : 'q', { a: 'c', sh: false });
    K.big('CONTINUE?', 168, Y0 + 20, { s: 2, fill: ['D', 'B', 'x', 'x', 'y', 'y', 'z'], ol: 'A', sh: '1', sd: 1, a: 'c' });
    const cx = 168, cyy = Y0 + 72, late = n <= 3;
    for (let i = 0; i < 10; i++) {
      const a0 = -Math.PI / 2 + i * Math.PI / 5 + 0.06, a1 = a0 + Math.PI / 5 - 0.12, on = i < n || (i === n && ((t >> 2) & 1) && f < 0.8);
      const c = on ? (late ? 'p' : 'C') : '2';
      for (let a = a0; a < a1; a += 0.03) for (let r = 27; r < 33; r++) D.px(cx + Math.cos(a) * r, cyy + Math.sin(a) * r, c);
    }
    K.ring(cx, cyy, 25, 'j'); K.ring(cx, cyy, 35, 'j');
    const pop = f < 0.1 ? 1 - f / 0.1 : 0;
    K.big(String(n), cx, cyy - 14 - Math.round(pop * 3), { s: 4, fill: late ? ['D', 's', 'p', 'p', 'q', 'q', 'r'] : ['D', 'B', 'B', 'C', 'C', 'i', 'i'], ol: late ? 'r' : 'k', sh: '1', sd: 1, a: 'c' });
    D.text('O2', cx - 54, cyy - 3, late ? 'p' : 'C', { a: 'c', sh: false });
    D.text('CR', cx + 54, cyy - 8, 'x', { a: 'c', sh: false }); D.text(String(S.cont), cx + 54, cyy + 2, 'x', { a: 'c', sh: false });
    [['YES', cx - 36], ['NO', cx + 36]].forEach(([w, x], i) => {
      const on = cs === i, ky = Y1 - 30 + (on ? 1 : 0), kw = 50;
      D.rect(x - kw / 2, Y1 - 30 + 3, kw, 18, '1');
      D.rect(x - kw / 2, ky, kw, 18, on ? 'C' : '9'); D.rect(x - kw / 2, ky, kw, 1, on ? 'B' : '8'); D.rect(x - kw / 2 + 2, ky + 2, kw - 4, 14, on ? (((t >> 3) & 1) ? 'B' : 'C') : '2');
      D.text(w, x, ky + 6, on ? 'k' : '8', { a: 'c', sh: false });
    });
    g.restore(); g.restore();
  },
  // GAME OVER: GULP! The eel that crept up in CONTINUE? lunges and swallows the PEARL whole, swims off up and away with her
  // lamp blinking in its belly and a BURP of bubbles; then the console below fills with static and the echo runs flat
  drawOver() {
    const S = this.S, t = S.t, K = BBCard, g = D.g;
    K.dim(SW, SH, '0', Math.min(10, t / 3), OY, OY + PH);
    const sy = 186, eat = 22;
    // the eel: from where CONTINUE? left it, a lunge to the sub, then off up to the right with its meal
    const lk = K.inn(K.k(t, 4, eat)), ex0 = 26, ey0 = sy - 10;
    let ex, ey;
    if (t < eat) { ex = ex0 + (92 - 6 - ex0) * lk; ey = ey0 + (sy - 2 - ey0) * lk; }
    else { const k2 = K.k(t, eat + 16, eat + 150); ex = 100 + k2 * 300 + Math.sin(t / 9) * 3; ey = sy - 2 - k2 * 120 - Math.sin(k2 * 3) * 10; }
    const shake = t >= eat && t < eat + 10 ? ((t & 2) ? 2 : -2) : 0;
    if (t < eat) this.deepSub(92, sy, 0.37 + Math.sin(t / 3) * 0.04 * (t > 10), t, { crack: 1, lamp: 1 });
    if (t < eat + 160) this.eel(ex + shake, ey, t, t > 8 && t < eat + 2, t >= eat);
    if (t >= eat && t < eat + 34) { const k3 = K.k(t, eat, eat + 8); K.big('GULP!', 92, 150 - Math.round(K.back(k3) * 10), { s: 3, fill: ['D', 'B', 'x', 'y'], ol: '1', sh: '0', a: 'c' }); for (let i = 0; i < 10; i++) { const a = i * 0.63, r = 8 + (t - eat) * 1.5; D.spr('bubS', 92 + Math.cos(a) * r, sy - 4 + Math.sin(a) * r * 0.6 - (t - eat)); } }
    if (t > eat + 40 && t < eat + 90) { const bx = ex + 30, by = ey - 16; for (let i = 0; i < 4; i++) D.spr('bub', bx + Math.sin(t / 5 + i) * 3, by - i * 7 - (t - eat - 40) * 0.6); if (t > eat + 46) D.text('BURP', bx + 6, by - 34 - (t - eat - 46) * 0.3, 'C', { a: 'c', sh: '1' }); }
    // the console below
    const X0 = 24, X1 = 296, Y0 = 112, Y1 = 214, cy = (Y0 + Y1) >> 1;
    if (t < 70) return;
    g.save(); g.translate(0, 0);
    if (!this.consoleOpen(t, 70, X0, Y0, X1, Y1)) { g.restore(); return; }
    this.consoleFrame(X0, Y0, X1, Y1);
    const tt = t - 64, r = K.rnd(t * 7 + 1), noise = 1 - K.k(tt, 24, 60);
    if (noise > 0) for (let i = 0; i < 700 * noise; i++) { const x = X0 + 9 + r() * (X1 - X0 - 18), y = Y0 + 5 + r() * (Y1 - Y0 - 10); D.px(x, y, r() < 0.5 ? '9' : r() < 0.5 ? '8' : 'C'); }
    if (noise > 0.3) for (let i = 0; i < 3; i++) D.rect(X0 + 9, Y0 + 5 + ((t * 5 + i * 31) % (Y1 - Y0 - 12)), X1 - X0 - 18, 2, '8');
    const lx = X0 + 16, lw = X1 - X0 - 32, ly = Y1 - 20, head = Math.min(lw, Math.max(0, tt - 30) * 3);
    for (let x = 0; x < head; x++) { const live = x < 40, y = ly + (live ? Math.round(Math.sin(x * 0.9) * (40 - x) / 5) : 0); D.px(lx + x, y, x > head - 6 ? 'B' : 'i'); }
    if ((t >> 4) & 1 || tt > 90) D.text('SIGNAL LOST', 160, Y0 + 10, 'p', { a: 'c', sh: false });
    if (tt > 40) {
      const n = Math.floor(K.clamp((tt - 40) / 4, 0, 9));
      K.big('GAME OVER', 160, Y0 + 24, { s: 3, sp: -1, fill: ['D', 's', 'p', 'p', 'q', 'q', 'r'], ol: 'f', sh: '1', sd: 1, a: 'c', fx: i => i >= n ? { hide: 1 } : null });
    }
    if (tt > 80 && S.score > 0) D.text('SCORE ' + D.num(S.score), 160, Y0 + 52, 'x', { a: 'c', sh: false });
    g.restore(); g.restore();
  },
  // a comm window: Maru's face in a frame and a line typed out beside it (stage start: DIVE!, stage clear: ALL CLEAR)
  comm(x, y, w, line, t, o) {
    o = o || {}; const K = BBCard;
    D.rect(x + 2, y + 2, w, 40, '0'); D.rect(x, y, w, 40, '9'); D.rect(x, y, w, 1, '8'); D.rect(x + 3, y + 3, w - 6, 34, '0'); D.frame(x + 3, y + 3, 38, 34, '2');
    for (let yy = y + 4; yy < y + 36; yy += 2) D.rect(x + 4, yy, 36, 1, 'k');
    D.spr('pilot', x + 6, y + 4, { s: 2 });
    if (o.wink && (t >> 4) % 4 === 1) { D.rect(x + 16, y + 14, 4, 4, 'b'); D.rect(x + 16, y + 16, 4, 1, '1'); }
    if (o.talk && (t >> 2) & 1 && K.type(line, t, 1).length < line.length) D.rect(x + 20, y + 18, 6, 2, '1');
    D.text('MARU', x + 46, y + 7, 'y', { sh: false });
    D.text(K.type(line, t, 1), x + 46, y + 20, o.c || 'B', { sh: false });
    if ((t >> 3) & 1) D.rect(x + w - 10, y + 7, 4, 4, 'C');
  },
  // THE END: up from the deep at dawn — the sub breaks the surface in a burst of spray under a rising sun and gulls
  drawTheEnd() {
    const S = this.S, t = S.t, K = BBCard, g = D.g;
    const bands = ['H', 'u', 't', 'o', 'n', 'm'], hz = 124;
    for (let i = 0; i < bands.length; i++) { const y0 = Math.round(i * hz / bands.length), y1 = Math.round((i + 1) * hz / bands.length); D.rect(0, y0, SW, y1 - y0, bands[i]); if (i) K.dith(0, y0 - 3, SW, 3, bands[i], 8); }
    const sy = hz - Math.round(K.out(K.k(t, 0, 120)) * 26);
    K.disc(160, sy, 30, 'l'); K.disc(160, sy, 26, 'D');
    for (let i = 0; i < 12; i++) { const a = Math.PI + i * Math.PI / 11 + t * 0.002; for (let r = 36; r < 120; r += 3) if ((r + i) % 6 < 3) D.px(160 + Math.cos(a) * r, sy + Math.sin(a) * r * 0.8, 'm'); }
    D.rect(0, hz, SW, SH - hz, 'z'); K.dith(0, hz + 30, SW, 40, 'A', 8); D.rect(0, hz + 70, SW, SH - hz - 70, 'A');
    for (let y = hz + 2; y < SH; y += 6) for (let x = ((y * 7 + t) >> 1) % 24 - 24; x < SW; x += 24) D.rect(x, y, 10, 1, y < hz + 30 ? 'x' : 'y');
    for (let x = 130; x < 190; x += 2) D.px(x + ((t >> 2) & 1), hz + 4 + (x % 5), 'l');   // the sun's road on the water
    // the sub, breaching
    const k = K.k(t, 20, 70), by = Math.round(hz + 24 - K.out(k) * 34 + (k >= 1 ? Math.sin(t / 18) * 2 : 0));
    D.spr('sub0', 132, by - 10, { s: 3 });
    D.rect(120, hz, 80, 3, 'x'); D.rect(124, hz + 3, 72, 2, 'y');
    if (t > 40) for (let i = 0; i < 14; i++) { const ph = (t - 40 + i * 7) % 50, x = 160 + (i - 7) * 6 + (i - 7) * ph * 0.3, y = hz - ph * 1.2 + ph * ph * 0.03; if (y < hz) D.rect(x, y, 2, 2, ph < 20 ? 'D' : 'x'); }
    for (let i = 0; i < 4; i++) { const x = (i * 83 + t * (0.6 + i * 0.1)) % 360 - 20, y = 30 + i * 11 + Math.sin(t / 12 + i) * 3, w = (t >> 3) + i & 1; D.px(x, y, '1'); D.px(x - 1, y - w, '1'); D.px(x - 2, y - w, '1'); D.px(x + 1, y - w, '1'); D.px(x + 2, y - w, '1'); }
    // Maru up out of the hatch, waving; the crew of ABYSSAL-1 bob up around her in their escape pods, one after another
    if (t > 70) { const k2 = K.out(K.k(t, 70, 90)), px = 157, py = by - 24 + Math.round((1 - k2) * 12); g.save(); g.beginPath(); g.rect(0, 0, SW, by - 6); g.clip(); D.spr('pilot', px - 8, py); if (k2 >= 1) { const w = (t >> 3) & 1; D.rect(px + 8, py + 8 - w * 3, 2, 5, 'm'); D.rect(px + 8, py + 6 - w * 3, 3, 3, 'b'); } g.restore(); }
    for (let i = 0; i < 4; i++) {
      const t0 = 100 + i * 22; if (t < t0) continue;
      const k2 = K.k(t, t0, t0 + 16), px = [70, 250, 104, 216][i], py = hz + 4 - Math.round(K.back(k2) * 10) + Math.round(Math.sin(t / 14 + i) * 2);
      D.spr(i & 1 ? 'capA' : 'capP', px - 6, py - 6); if (k2 < 1) for (let j = 0; j < 5; j++) D.px(px - 6 + j * 3, hz + 2 - Math.round(k2 * 8 * Math.sin(j)), 'D');
      if (((t >> 4) + i) % 3 === 0 && k2 >= 1) D.text('♥', px + 8, py - 14, 's', { sh: false });
    }
    K.big('THE END', 160, 150, { s: 3, sp: -1, fill: ['D', 'B', 'x', 'x', 'y', 'y', 'z'], ol: 'A', ol2: 'D', sh: '1', sd: 2, a: 'c', fx: i => { const kk = K.k(t, 50 + i * 4, 62 + i * 4); return kk <= 0 ? { hide: 1 } : { dy: (1 - K.out(kk)) * 12 }; } });
    if (t > 90) { D.text('THANK YOU FOR PLAYING!', 160, 188, 'D', { a: 'c', sh: 'A' }); D.text('SCORE ' + D.num(S.score), 160, 202, 'l', { a: 'c', sh: 'A' }); }
  },
  drawSelect() {
    const S = this.S, t = S.t; D.clear('0');
    this.waterBg(t);
    D.text('SELECT MODE', 160, 14, 'x', { a: 'c', s: 2 });
    const rows = [['EASY', 'CONTINUE x 2', 'CALM SEA - 1 ROUND'], ['NORMAL', 'CONTINUE x ' + this.contStock(), 'UP TO 2'], ['ARCADE', 'NO CONTINUE', 'MORE ENEMIES'], ['TRAINING', 'LEARN BY PLAYING', TUT.length + ' SHORT LESSONS']];
    rows.forEach((r, i) => {
      const y = 36 + i * 44, on = S.sel === i;
      D.rect(44, y, 232, 40, on ? 'A' : '0'); D.frame(44, y, 232, 40, on ? 'x' : '9');
      D.spr('sub' + ((t >> 3) & 1), 52 + (on ? Math.round(Math.sin(t / 8) * 2) : 0), y + 13, { tint: on ? null : { m: '9', n: '3', l: '8', x: '3', y: '2', '7': '8' } });
      D.text(r[0], 84, y + 6, on ? 'm' : '8', { s: 2 }); D.text(r[1], 84, y + 22, on ? 'x' : '9'); D.text(r[2], 84, y + 30, on ? '7' : '9');
    });
    D.text('A / START = GO', 160, 216, '8', { a: 'c' });
    if (S.tutDone > 0) { S.tutDone--; this.banner('TRAINING CLEAR!', 'm', -10); }
  },
  waterBg(t) {
    D.g.drawImage(grad(SW, SH, ['z', 'A', '1', '0'], [0, 0.22, 0.6, 1]), 0, 0);
    for (let i = 0; i < 40; i++) { const x = (i * 97 + 13) % 320, y = ((i * 61 + 7) - t * (0.2 + (i % 3) * 0.1) + 2400) % 240; D.px(x, y, i % 3 ? '3' : '4'); }
  },
  drawEntry() {
    const S = this.S, t = S.t; D.clear('0'); this.waterBg(t);
    D.text('NEW RECORD!', 160, 30, 'x', { a: 'c', s: 2 });
    D.text('ENTER YOUR NAME', 160, 66, '7', { a: 'c' });
    D.text('SCORE ' + D.num(S.score), 160, 84, 'y', { a: 'c' });
    for (let i = 0; i < 3; i++) { const x = 136 + i * 20, on = i === S.ni; D.text(S.name[i], x, 116, on && (t >> 3) & 1 ? 'm' : '7', { s: 2 }); D.rect(x, 134, 14, 2, on ? 'm' : '9'); }
    D.text('↑↓ SELECT   A NEXT   B BACK', 160, 164, '8', { a: 'c' }); D.text('START = DONE', 160, 176, '8', { a: 'c' });
    D.spr('sub' + ((t >> 3) & 1), 148, 196);
    BBSel.entryClock(this);   // the 20 s to enter it (js/modesel.js)
  },
  /* ---- story ---- */
  drawStory() {
    const S = this.S, pages = S.mode === 'opening' ? OPENING : ENDING, pg = pages[Math.min(S.sp, pages.length - 1)], t = S.t;
    D.clear('0');
    this.storyPic(pg.sc, t);
    D.rect(0, 160, SW, 80, '0'); D.rect(0, 160, SW, 1, 'y');
    let shown = Math.floor(t * 0.8);
    pg.l.forEach((l, i) => { const s = l.slice(0, Math.max(0, shown)); shown -= l.length; D.text(s, 160, 176 + i * 14, i === 2 && pg.sc === 'dive' ? 'm' : '7', { a: 'c' }); });
    if ((t >> 4) & 1) D.text('A NEXT  START SKIP', 312, 228, '9', { a: 'r', sh: false });
  },
  /* ---- the opening, played out (こあ2 2026-12-12「オープニングのアニメーションをもっとリッチに」): the camera sinking from the waves
     to the base on the floor while its lights go out one by one; the sonar scope filling with the Iron Tide's blips and then one
     huge echo; the launch bay — clamps off, hatch open, the PEARL drops and dives, Maru on the comm ---- */
  openArt(sc, t) {
    const K = BBCard, g = D.g;
    if (sc === 'base') {
      const H = 520, cam = K.inn(K.k(t, 0, 110)) * (H - 160);
      g.save(); g.translate(0, -cam);
      for (let y = 0; y < H; y += 4) D.rect(0, y, SW, 4, y < 30 ? 'x' : y < 120 ? 'A' : y < 300 ? '1' : '0');
      for (let x = 0; x < SW; x += 2) D.rect(x, 26 + Math.round(Math.sin(x / 12 + t / 10) * 2), 2, 2, '7');
      for (let i = 0; i < 8; i++) { const x = 20 + i * 40 + Math.sin(t / 20 + i) * 10; g.save(); g.globalAlpha = 0.25; D.rect(x, 30, 6, 120, '7'); g.restore(); }
      for (let i = 0; i < 40; i++) D.px((i * 97 + 13) % 320, 120 + (i * 61 + t) % (H - 120), '3');
      // a fish school and a jelly on the way down
      for (let i = 0; i < 9; i++) D.rect(60 + i * 9 + Math.sin(t / 8 + i) * 3, 170 + (i % 3) * 5, 5, 2, 'y');
      D.spr('jel' + ((t >> 4) & 1), 240, 260 + Math.sin(t / 15) * 4);
      // the base on the floor
      const fy = H - 30; ell(160, fy + 14, 160, 24, '2'); D.rect(110, fy - 14, 100, 30, '9'); D.rect(110, fy - 14, 100, 3, '8'); ell(160, fy - 14, 30, 18, '8'); ell(160, fy - 14, 26, 14, '9');
      for (let i = 0; i < 6; i++) { const off = t > 120 + i * 10; D.rect(118 + i * 15, fy - 4, 8, 6, off ? '2' : (t + i * 7) % 20 < 3 ? 'm' : 'l'); }
      D.rect(196, fy - 40, 3, 26, '8'); D.px(197, fy - 42, 'q'); if (t <= 190) K.alpha(K.pulse(t, 16, 0), () => D.px(197, fy - 42, 'p'));
      D.text('ABYSSAL-1', 160, fy + 18, '9', { a: 'c', sh: false });
      g.restore();
      // the depth meter
      const dep = Math.round(cam / (H - 160) * 6500); D.rect(SW - 76, 6, 70, 12, '0'); D.frame(SW - 76, 6, 70, 12, '2'); D.text(dep + ' M', SW - 10, 8, 'y', { a: 'r', sh: false });
      if (t > 130 && t < 200) K.alpha(K.fa(t, 130, 200, 12) * K.pulse(t - 130, 32, 0.25), () => D.text('...BLIP... BLIP...', 160, 40, '8', { a: 'c' }));
      return;
    }
    if (sc === 'ping') {
      // the sonar scope: the sweep goes round, the Iron Tide's blips multiply, and then one echo bigger than all of them
      D.rect(0, 0, SW, 160, '0');
      const cx = 160, cy = 80, R = 70, a = t * 0.06, sh = t > 128 && t < 170 ? Math.sin(t * 1.6) * 3 * (1 - K.k(t, 128, 170)) : 0;
      g.save(); g.translate(sh, 0);
      disc(cx, cy, R + 4, '9'); disc(cx, cy, R + 2, '1'); disc(cx, cy, R, 'k');
      for (const r of [R / 3, R * 2 / 3, R]) ring(cx, cy, r, 'j', 1);
      D.rect(cx - R, cy, R * 2, 1, 'j'); D.rect(cx, cy - R, 1, R * 2, 'j');
      for (let k = 0; k < 14; k++) { const q = a - k * 0.04; g.globalAlpha = 1 - k / 14; D.rect(cx + Math.cos(q) * R * 0.98 - 1, cy + Math.sin(q) * R * 0.98 - 1, 2, 2, 'h'); g.globalAlpha = 1; for (let r = 4; r < R; r += 3) if (k === 0) D.px(cx + Math.cos(q) * r, cy + Math.sin(q) * r, 'h'); }
      const nb = Math.min(24, Math.floor(t / 5));
      for (let i = 0; i < nb; i++) { const ba = i * 2.4 + 0.3, br = 20 + (i * 17) % 44, bx = cx + Math.cos(ba) * br, by = cy + Math.sin(ba) * br, age = ((a - ba) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2); if (age < 2.5) D.rect(bx - 1, by - 1, 3, 3, age < 0.6 ? 'p' : 'q'); }
      if (t > 120) { const k = K.out(K.k(t, 120, 150)); g.globalAlpha = 0.7; ell(cx + 30, cy + 26, 34 * k, 20 * k, 'p'); g.globalAlpha = 1; ell(cx + 30, cy + 26, 24 * k, 12 * k, 't'); }
      g.restore();
      K.pop('PING', 50, 34, 'h', t % 60, 34, { rise: 6, sh: false });
      if (t > 30 && t < 120) D.text('CONTACTS: ' + nb, 50, 130, 'q', { a: 'c' });
      if (t > 124) { K.pop('!!!', 270, 46, 'p', t - 124, 0, { s: 2, sh: false, squash: 1 }); K.alpha(K.k(t, 130, 142) * K.pulse(t, 20, 0.4), () => D.text('BWOOOM...', 270 + Math.sin(t / 5) * 1.5, 130, 't', { a: 'c' })); }
      return;
    }
    if (sc === 'dive') {
      // the launch bay: the PEARL in its clamps; CLANK, the clamps open, the hatch below slides apart and it drops into the dark
      const drop = Math.max(0, t - 60), fall = 60 + drop * drop * 0.025 + drop * 0.3, rush = drop > 40, sy = Math.min(fall, 96) + (fall > 96 ? Math.sin(t / 9) * 2 : 0);
      D.rect(0, 0, SW, 160, '0');
      if (rush) for (let i = 0; i < 18; i++) { const x = (i * 53) % 320, y = ((i * 37) - t * 6) % 160; D.rect(x, (y + 160) % 160, 1, 14, i % 3 ? 'A' : 'z'); }
      // the bay walls, scrolling up as the sub falls out of it
      const off = Math.min(200, Math.max(0, drop - 20) * 3);
      g.save(); g.translate(0, -off);
      D.rect(0, 0, 70, 160, '9'); D.rect(250, 0, 70, 160, '9'); for (let y = 6; y < 160; y += 20) { D.rect(0, y, 70, 2, '8'); D.rect(250, y, 70, 2, '8'); D.rect(60, y + 6, 6, 6, 'm'); D.rect(254, y + 6, 6, 6, 'm'); }
      const open = K.out(K.k(t, 40, 60)) * 90; D.rect(70, 140, 90 - open, 12, '8'); D.rect(160 + open, 140, 90 - open, 12, '8'); for (let x = 70; x < 160 - open; x += 10) D.rect(x, 140, 5, 12, 'm'); for (let x = 160 + open; x < 250; x += 10) D.rect(x + 5, 140, 5, 12, 'm');
      const cl = K.out(K.k(t, 24, 36)) * 18; D.rect(90 - cl, 46, 28, 8, '8'); D.rect(202 + cl, 46, 28, 8, '8');
      if (t > 46 && t < 70) for (let i = 0; i < 5; i++) { D.rect(80 + i * 40, 152, 6, 2, 'q'); K.alpha(K.pulse(t, 10, 0), () => D.rect(80 + i * 40, 152, 6, 2, 'p')); }
      g.restore();
      this.deepSub(160 + (rush ? Math.sin(t / 23) * 6 : 0), sy, rush ? 0.2 : 0, t, { lamp: true });
      for (let i = 0; i < 8; i++) { const q = (t * 1.5 + i * 13) % 50; if (drop > 0) D.spr(q < 25 ? 'bub' : 'bubS', 150 + Math.sin(i * 2 + q / 6) * 14, sy - 30 - q); }
      if (t >= 24 && t < 44) K.pop('CLANK!', 160, 34, '7', t - 24, 20, { s: 2 });
      if (t >= 44 && t < 70) K.ftext('HATCH OPEN', 160, 30, 'm', t, 44, 70, { a: 'c' });
      if (t > 70) this.comm(8, 6, 220, t > 110 ? 'DIVE! DIVE!' : 'PEARL, LAUNCHING.', t - 70, { talk: true, c: t > 110 ? 'm' : 'B' });
      return;
    }
  },
  storyPic(sc, t) {
    if (sc === 'base' || sc === 'ping' || sc === 'dive') return this.openArt(sc, t);
    // small scenes drawn with the palette: the base on the sea floor, the ping, the dive, the end
    for (let y = 0; y < 160; y++) D.rect(0, y, SW, 1, y < 40 ? 'A' : y < 100 ? '1' : '0');
    for (let i = 0; i < 30; i++) { const x = (i * 97 + 13) % 320, y = ((i * 61 + 7) + t * 0.2) % 160; D.px(x, y, '3'); }
    if (sc === 'base' || sc === 'found') {
      ell(160, 160, 150, 24, '2'); D.rect(110, 116, 100, 30, '9'); D.rect(110, 116, 100, 3, '8'); ell(160, 116, 30, 18, '8'); ell(160, 116, 26, 14, '9');
      for (let i = 0; i < 6; i++) D.rect(118 + i * 15, 126, 8, 6, sc === 'found' || (t >> 4) & 1 ? (sc === 'found' ? 'l' : '1') : '2');
      D.rect(196, 90, 3, 26, '8'); D.px(197, 88, (t >> 3) & 1 ? 'p' : 'q');
      D.text('ABYSSAL-1', 160, 148, sc === 'found' ? 'm' : '9', { a: 'c', sh: false });
      if (sc === 'found') { D.spr('sub0', 60, 100); for (let i = 0; i < 3; i++) D.spr('pilot', 120 + i * 26, 92, { s: 1 }); }
    }
    if (sc === 'ping' || sc === 'deeper') {
      const r = (t * 1.5) % 140; ring(160, 90, r, 'x', 1); ring(160, 90, (r + 70) % 140, 'y', 2);
      if (t > 60) { ell(220 + Math.sin(t / 30) * 10, 120, 60, 26, '1'); disc(186 + Math.sin(t / 30) * 10, 110, 3, (t >> 3) & 1 ? 'B' : 'C'); }
    }
    if (sc === 'dive') {
      for (let i = 0; i < 8; i++) D.rect(0, 20 + i * 4, SW, 1, i % 2 ? 'y' : 'x');
      const y = Math.min(100, 30 + t * 0.4); D.spr('sub' + ((t >> 3) & 1), 148, y, { s: 2 });
      for (let i = 0; i < 6; i++) D.px(150 + i * 5, y - 6 - ((t + i * 7) % 20), '6');
      D.spr('pilot', 30, 60, { s: 4 });
    }
  },

  /* ---- attract ---- */
  drawAttract() {
    const S = this.S, t = S.t;
    D.clear('0'); this.waterBg(S.frame);
    if (S.mode === 'title') {
      // the war below: a sunken battleship, a minefield on chains, the enemy base with its lights, the sea floor
      SC.begin(); const fr = S.frame;
      SC.base(214, 214, '1', '0', fr, 3, 0.6); SC.warship(6, 210, -1, '1', '0', fr); SC.mines(150, 214, '1', '0', fr, 2);
      for (let x = 0; x < SW; x++) { const h = 214 - Math.round(4 + Math.sin(x / 23) * 3 + Math.sin(x / 7) * 1.5); D.rect(x, h, 1, SH - h, '0'); }
      SC.shine(() => true);
      for (let k = 0; k < 5; k++) { const dx = ((t * 1.3 + k * 90) % 420) - 50; D.spr('kib' + ((t >> 3) & 1), 320 - dx, 132 + k * 9 + Math.round(Math.sin((t + k * 20) / 14) * 3)); }
      // the sonar rings behind the logo
      for (let k = 0; k < 3; k++) { const r = ((t * 0.8 + k * 50) % 150); ring(160, 70, r, r < 40 ? 'x' : r < 100 ? 'y' : 'z', 1.5); }
      this.logo(160, 46);
      D.spr('sub' + ((t >> 3) & 1), 148, 112 + Math.round(Math.sin(t / 20) * 2), { s: 2 });
      if ((t >> 5) % 2 === 0) D.text(BB.startTxt(), 160, 160, 'm', { a: 'c' });
      D.text('NORMAL ' + D.num(this.hi('normal')) + '  ARCADE ' + D.num(this.hi('arcade')), 160, 192, 'y', { a: 'c' });
      D.text('© 2026 CALMDUST', 160, 222, '8', { a: 'c' });
      D.text(BB.coinTxt(), 312, 222, '9', { a: 'r', sh: false });
    } else if (S.mode === 'howplay') {
      D.text('HOW TO DIVE', 160, 10, 'x', { a: 'c', s: 2 });
      // a tiny demonstration: the ping goes out, lights two squids, locks them, the salvo flies
      const k = t % 280, sx = 60, sy = 100;
      D.rect(20, 34, 280, 132, '0'); D.frame(20, 34, 280, 132, '2');
      const r = k < 40 ? PING_R * (1 - (1 - k / 40) * (1 - k / 40)) * 0.8 : 0;
      D.spr('sub0', sx - 12, sy - 7);
      const tg = [[170, 70], [230, 120], [200, 150]];
      tg.forEach(([x, y], i) => {
        const lit = k > 20 && k < 200, hit = k > 120 + i * 6;
        if (!hit) { if (lit) { D.spr('squ' + ((t >> 3) & 1), x - 7, y - 8); D.frame(x - 9, y - 9, 18, 18, 'B'); } else { D.px(x - 3, y - 4, 'l'); } }
        if (k > 40 && k < 120 && !hit) this.reticle(x, y, t);
        if (k > 90 && k < 120 + i * 6) { const p = (k - 90) / (30 + i * 6); D.spr('htorp', sx + (x - sx) * p - 3, sy + (y - sy) * p - 2 + Math.sin(p * 3) * 10 * (i - 1)); }
        if (hit && k < 150 + i * 6) { disc(x, y, 6 - (k - 120 - i * 6) / 5, 'l'); D.text('x' + (i + 1), x, y - 16, 'l', { a: 'c' }); }
      });
      if (r) ring(sx, sy, r, 'x', 1.3);
      D.text(k < 40 ? 'B: SONAR PING' : k < 90 ? 'THE RING LOCKS ON' : 'B AGAIN: SALVO!', 160, 150, k < 90 ? 'B' : 'l', { a: 'c' });
      D.text('THE DARK HIDES THEM. THE PING', 160, 180, '7', { a: 'c' }); D.text('SHOWS THEM - AND WAKES THEM.', 160, 192, '7', { a: 'c' });
      D.text('A: TORPEDO   WATCH YOUR AIR', 160, 212, 'y', { a: 'c' });
    } else if (S.mode === 'cast') {
      D.text('- ENEMY FILE -', 160, 8, 'x', { a: 'c', s: 2 });
      const rows = [['kib0', 'DART', 'RUNS IN PACKS', 100], ['lamp0', 'SPOTTER', 'SEARCHLIGHT SCOUT', 200], ['puf0', 'DRIFT MINE', 'BURSTS WHEN WOKEN', 300], ['jel0', 'GLOW JELLY', 'LIGHTS THE DEEP', 400], ['squ0', 'HARDSUIT', 'RUSHES IN THE DARK', 300], ['crab0', 'TURRET', 'GUNS ON THE ROCK', 300], ['naut0', 'CARGO POD', 'CARRIES ITEMS', 500]];
      rows.forEach((r, i) => { if (t < 16 + i * 24) return; const y = 32 + i * 26, sp = BB.SPR[r[0]]; D.spr(r[0], 52 - (sp.w >> 1), y + 6 - (sp.h >> 1)); D.text(r[1], 76, y, 'x'); D.text(r[2], 76, y + 9, '8'); D.text(String(r[3]), 290, y + 4, '7', { a: 'r' }); });
    } else {
      const bd = S.board || 'normal';
      D.text('BEST 10', 160, 8, 'x', { a: 'c', s: 2 }); D.text(bd.toUpperCase(), 160, 28, bd === 'arcade' ? 'p' : bd === 'easy' ? 'C' : 'm', { a: 'c' });
      this.scores(bd).forEach((r, i) => { const y = 44 + i * 17, c = S.hl === r.n + r.s ? ((t >> 3) & 1 ? 'm' : '7') : i < 3 ? ['m', 'E', 'n'][i] : '6'; D.text(String(i + 1).padStart(2, ' ') + '.', 76, y, c); D.text(r.n, 116, y, c); D.text(D.num(r.s, 7), 244, y, c, { a: 'r' }); });
    }
  },
  // DEEP SONAR in big arcade letters: a cyan-to-blue gradient by rows, a dark outline and a ping line through it
  logo(cx, y) {
    const draw = (txt, s, yy, cols) => {
      const w = D.tw(txt, s), x = Math.round(cx - w / 2);
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [2, 2], [1, 2], [2, 1]]) D._t(txt, x + dx, yy + dy, '1', s);
      const g = D.g; cols.forEach((c, i) => { g.save(); g.beginPath(); g.rect(x - 2, yy + i * s * 7 / cols.length, w + 4, s * 7 / cols.length + 0.5); g.clip(); D._t(txt, x, yy, c, s); g.restore(); });
      return w;
    };
    draw('DEEP', 3, y - 30, ['7', 'x', 'x', 'y']);
    draw('SONAR', 4, y - 4, ['7', 'x', 'y', 'y', 'z']);
    const t = this.S ? this.S.t : 0, sx = ((t * 3) % 260) - 130;
    for (let i = 0; i < 8; i++) D.px(cx + sx + i, y + 26, i < 6 ? 'B' : '7');
  },
};
BB.add(G);
window.SonarGame = G;
})();
