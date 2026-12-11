/* ROLLER BLAZE — the game (BITBOX, YOKO 320×240). claude/bitbox-roller-spec.md.
   A side-scrolling skate run: keep your FLOW (grinds, tricks, kicks, jumps over the gang) and you go faster and score
   more. Tricks pay only when you land them. Modes: title → cast → BEST 10 (attract), select, intro, ready, play, miss,
   clear, continue, gameover, entry, ending. */
(function () {
'use strict';
const { D, IN, rng } = BB;
const Ph = window.RollerPhys, K = Ph.K, STAGES = window.RollerStages, GY = window.RollerGY;
BB.defSprites(window.RollerSprites);
const SW = 320, SH = 240, TOPH = 16, BOTY = 224;
const RECKEY = 'roller';
const SPIN = 22;                 // frames for one turn of a trick
const TRICK_PTS = [0, 500, 1200, 2500, 4000, 6000];
const IDLE_T = 120;              // frames on the ground without a move before FLOW drains
const NAMES = { cone: 'CONE', punk: 'PUNK', bull: 'BULL', biker: 'BIKER', pot: 'POT' };

/* ---------------- backgrounds: four layers per theme, baked once ---------------- */
// sky (fixed), far (×0.12), mid (×0.3), near (×0.6). Far / mid / near are 512 px tiles that repeat.
const THEMES = {
  sunset: { sky: ['I', 'v', 'v', 'u', 'u', 't', 'o', 'n', 'n'], sun: [236, 124, 30, 'm', 'l'], far: 'v', farWin: 'u', mid: 'I', midEdge: 'v', midLit: 'n', midWinOff: '1', midWin: ['p', 'x', 'm', 'B'], near: 'palm', walk: ['2', '3', '4'],
    road: '3', roadTop: '6', roadLine: '5', side: '2', rail: ['7', '8', '9'] },
  harbor: { sky: ['I', 'H', 'v', 'u', 'o', 'n', 'n', 'm'], sun: [70, 132, 22, 'n', 'm'], far: 'cranes', mid: 'containers', near: 'bollards', sea: true, walk: ['9', '8', '9'],
    road: '9', roadTop: '8', roadLine: 'E', side: '2', rail: ['7', '8', '9'] },
};
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function srand(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; let t = Math.imul(s ^ (s >>> 12), 0x297a2d39); t ^= t >>> 15; return (t >>> 0) / 4294967296; }; }
function bakeTheme(name) {
  const T = THEMES[name], out = {};
  // sky: bands with a dithered step between them, and the sun sinking behind the city
  const sky = mkCanvas(SW, BOTY); let prev = D.use(sky.getContext('2d'));
  const bh = Math.ceil(170 / T.sky.length);
  T.sky.forEach((c, i) => { D.rect(0, i * bh, SW, bh, c); if (i) for (let x = 0; x < SW; x += 2) { D.px(x + ((i * 3) & 1), i * bh - 1, c); D.px(x + 1, i * bh - 2 - ((x >> 1) & 1) * 0, ((x >> 1) % 3 === 0) ? c : T.sky[i - 1]); } });
  D.rect(0, 170, SW, BOTY - 170, T.sky[T.sky.length - 1]);
  if (T.sun) { const [sx, sy, r, c1, c2] = T.sun, g = D.g; g.fillStyle = BB.PAL[c1]; g.beginPath(); g.arc(sx, sy, r, 0, 7); g.fill(); g.fillStyle = BB.PAL[c2]; g.beginPath(); g.arc(sx - 3, sy - 3, r - 7, 0, 7); g.fill();
    // the classic striped sun: gaps across its lower half
    for (let k = 0; k < 5; k++) { const y = sy + 4 + k * 5; D.rect(sx - r, y, r * 2, 1 + (k >> 1), T.sky[Math.min(T.sky.length - 1, Math.floor(y / bh))]); } }
  if (name === 'sunset') { const r = srand(7); for (let i = 0; i < 24; i++) D.px(r() * SW, r() * 50 + 4, r() > 0.5 ? '6' : '5'); }
  D.use(prev); out.sky = sky;
  // far layer
  const far = mkCanvas(512, BOTY); prev = D.use(far.getContext('2d')); const r1 = srand(name.length * 31 + 3);
  if (T.far === 'cranes') {
    for (let x = 20; x < 512; x += 128) { const h = 70 + r1() * 30; D.rect(x, 178 - h, 6, h, 'H'); D.rect(x - 30, 178 - h, 90, 5, 'H'); D.rect(x + 40, 178 - h + 5, 2, 40, 'H'); D.rect(x + 34, 178 - h + 45, 14, 8, 'H'); for (let k = 0; k < h; k += 8) D.rect(x + 1, 178 - h + k, 4, 1, 'v'); D.px(x + 2, 178 - h - 2, 'p'); }
  } else {
    for (let x = 0; x < 512;) { const w = 18 + (r1() * 26 | 0), h = 46 + (r1() * 70 | 0); D.rect(x, 186 - h, w, h, T.far); for (let y = 190 - h; y < 180; y += 6) for (let wx = x + 3; wx < x + w - 3; wx += 5) if (r1() > 0.8) D.px(wx, y, T.farWin); if (r1() > 0.7) { D.rect(x + (w >> 1), 186 - h - 8, 1, 8, T.far); if (r1() > 0.4) D.px(x + (w >> 1), 186 - h - 9, 'p'); } x += w + (r1() * 4 | 0); }
  }
  D.use(prev); out.far = far;
  // mid layer
  const mid = mkCanvas(512, BOTY); prev = D.use(mid.getContext('2d')); const r2 = srand(name.length * 77 + 11);
  if (T.mid === 'containers') {
    D.rect(0, 178, 512, 46, T.sea ? 'A' : '2');
    for (let x = 0; x < 512; x += 3) if (r2() > 0.6) D.rect(x, 180 + (r2() * 40 | 0), 4 + (r2() * 6 | 0), 1, r2() > 0.5 ? 'z' : 'y');
    for (let x = 8; x < 512;) { const w = 40 + (r2() * 20 | 0), st = 1 + (r2() * 3 | 0); for (let k = 0; k < st; k++) { const c = 'qAiod'[(r2() * 5) | 0], y = 178 - (k + 1) * 14; D.rect(x + k * 3, y, w, 13, c); for (let sx = x + k * 3 + 2; sx < x + k * 3 + w - 2; sx += 3) D.rect(sx, y + 2, 1, 9, '1'); D.rect(x + k * 3, y, w, 1, '8'); } x += w + 14 + (r2() * 30 | 0); }
  } else {
    for (let x = 0; x < 512;) { const w = 30 + (r2() * 34 | 0), h = 30 + (r2() * 44 | 0); D.rect(x, 188 - h, w, h, T.mid); D.rect(x, 188 - h, w, 1, T.midEdge);
      for (let y = 194 - h; y < 182; y += 8) for (let wx = x + 4; wx < x + w - 4; wx += 7) { const q = r2(); D.rect(wx, y, 3, 4, q > 0.86 ? T.midLit : q > 0.5 ? T.midWinOff : T.mid); }
      if (r2() > 0.4) { const c = T.midWin[(r2() * T.midWin.length) | 0], sw = Math.min(w - 8, 22); D.rect(x + 4, 188 - h + 6, sw, 7, '1'); D.frame(x + 4, 188 - h + 6, sw, 7, c); D.rect(x + 7, 188 - h + 9, sw - 6, 1, c); }
      x += w + 2 + (r2() * 10 | 0); }
  }
  D.use(prev); out.mid = mid;
  // near layer: palm trees and street lamps (sunset), bollards and lamps (harbor)
  const near = mkCanvas(512, BOTY); prev = D.use(near.getContext('2d')); const r3 = srand(name.length * 13 + 5);
  if (!T.sea) { const [w0, w1, w2] = T.walk; D.rect(0, 188, 512, 12, w0); D.rect(0, 188, 512, 1, w2); for (let x = 0; x < 512; x += 16) D.rect(x, 189, 1, 11, w1); D.rect(0, 194, 512, 1, w1); }
  if (T.near === 'palm') {
    for (let x = 40; x < 512; x += 120 + (r3() * 60 | 0)) {
      for (let y = 196; y > 110; y -= 1) D.rect(x + Math.round(Math.sin((196 - y) / 40) * 6), y, 3, 1, '1');
      const tx = x + Math.round(Math.sin(86 / 40) * 6) + 1, ty = 110;
      for (const [dx, dy, l] of [[-1, 0, 18], [1, 0, 18], [-1, 0.5, 14], [1, 0.5, 14], [-0.4, -0.6, 10], [0.5, -0.5, 10]]) for (let k = 0; k < l; k++) { const px = tx + dx * k, py = ty + dy * k + (k * k) / 28; D.rect(px, py, 2, 2, '1'); if (k % 3 === 0) D.rect(px, py + 2, 1, 2, '1'); }
    }
    for (let x = 100; x < 512; x += 256) { D.rect(x, 140, 2, 56, '1'); D.rect(x - 6, 138, 10, 3, '1'); D.rect(x - 6, 141, 4, 2, 'l'); }
  } else {
    for (let x = 60; x < 512; x += 170) { D.rect(x, 130, 2, 66, '1'); D.rect(x - 4, 128, 10, 3, '1'); D.rect(x - 3, 131, 4, 2, 'l'); }
  }
  D.use(prev); out.near = near;
  return out;
}

/* ---------------- the game ---------------- */
const G = {
  id: 'roller', name: 'ROLLER BLAZE', screen: 'yoko', w: SW, h: SH, color: '#ff7aa8',
  music: window.RollerMusic,
  resumeSong(S) { return STAGES[S.stage].music; },
  saveLabel(S) { return 'STAGE ' + (S.stage + 1) + (S.round > 1 ? ' / ROUND ' + S.round : ''); },
  padLabels: { a: 'jump', b: 'rbTrick' },
  howKeys(touch) {
    return touch ? [['✚', 'rbMove'], ['A', 'rbJump'], ['B', 'rbB'], ['↓', 'rbDuck']]
      : [['← →', 'rbMove'], ['Z / Space', 'rbJump'], ['X / Shift', 'rbB'], ['↓', 'rbDuck']];
  },
  i18n: window.RollerI18n,
  noPause: ['entry', 'select', 'continue'],
  noPauseMenu: ['gameover', 'entry', 'clear'],
  S: null, L: null, bg: null, bgName: '',
  boot() { this.S = this.attractState(); },
  attractState() { return { mode: 'title', t: 0 }; },
  def() { return STAGES[this.S.stage]; },
  boardKey(gm) { return gm === 'arcade' ? RECKEY + '-arcade' : RECKEY; },
  scores(gm) { if (gm == null) gm = this.S && this.S.gm || 'normal'; const r = BB.load(); return (r.scores && r.scores[this.boardKey(gm)]) || [{ n: 'RKO', s: 50000 }, { n: 'BRN', s: 40000 }, { n: 'DST', s: 30000 }, { n: 'DVL', s: 25000 }, { n: 'SKT', s: 20000 }, { n: 'GRN', s: 15000 }, { n: 'OLL', s: 10000 }, { n: 'IEE', s: 8000 }, { n: 'BIT', s: 5000 }, { n: 'BOX', s: 3000 }]; },
  hi(gm) { return this.scores(gm)[0].s; },
  contStock() { const r = BB.load(), n = (r.plays && r.plays[RECKEY]) || 0; return Math.min(2, 1 + Math.floor(n / 3)); },
  selectMode() { const r = BB.load(), g = r.gm && r.gm[RECKEY]; this.S = { mode: 'select', t: 0, sel: g === 'arcade' ? 1 : 0 }; },
  newGame(gm) {
    gm = gm === 'arcade' ? gm : 'normal';
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    this.S = { mode: 'intro', t: 0, stage: 0, round: 1, score: 0, lives: 3, nextLife: 30000, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm, cont: gm === 'arcade' ? 0 : this.contStock(), conts: 0, tapes: 0, frame: 0 };
    this.loadStage(true);
  },
  // fresh: a new stage (the letters and the time start again); otherwise back to the last checkpoint after a miss
  loadStage(fresh) {
    const S = this.S, def = this.def();
    this.L = Ph.level(def);
    if (fresh) { S.check = 0; S.letters = ''; S.time = def.time * 60; S.taken = {}; S.stageF = S.frame; }
    S.P = Ph.spawn(S.check + 40, this.L); S.P.vx = 0;
    Object.assign(S, { hp: 3, helmet: S.helmet && !fresh ? S.helmet : 0, flow: 0, idle: 0, spin: 0, spinQ: 0, turns: 0, kick: 0, kcd: 0, hurt: 0, inv: 0, duck: false, act: [], next: 0, fx: [], pops: [], cam: Math.max(-200, S.check - 60), warn: [], shake: 0, grindT: 0, trickT: 0 });
    // spawn index: skip what lies behind the checkpoint
    while (S.next < def.obj.length && def.obj[S.next].x < S.cam + 40) S.next++;
    S.mode = 'intro'; S.t = 0;
    this.theme(def.theme);
  },
  theme(n) { if (this.bgName !== n) { this.bg = bakeTheme(n); this.bgName = n; } },
  spd() { return 1 + (this.S.round - 1) * 0.12; },
  lv() { return Math.min(7, Math.floor(this.S.flow / 12.5)); },
  mult() { return this.lv() + 1; },
  pop(x, y, n, c, t, fix) { const S = this.S; for (const q of S.pops) if (q.t > 24 && Math.abs(q.x - x) < 40 && Math.abs(q.y - y) < 9) y = q.y - 9; S.pops.push({ x, y, t: t || 40, n, c, fix }); },
  addScore(n, x, y, c, raw) {
    const S = this.S, v = raw ? n : n * this.mult();
    S.score += v;
    if (S.score >= S.nextLife) { S.lives++; S.nextLife += S.nextLife < 100000 ? 70000 : 100000; Chip.sfx('oneup'); this.pop(S.P.x, S.P.y - 40, '1UP!', 'C', 70); }
    if (x != null) this.pop(x, y, String(v), c || '7');
    return v;
  },
  addFlow(n) { const S = this.S, l0 = this.lv(); S.flow = Math.max(0, Math.min(100, S.flow + n)); if (n > 0) S.idle = 0; const l1 = this.lv(); if (l1 > l0) { Chip.sfx('lvup'); this.pop(S.P.x, S.P.y - 34, 'x' + (l1 + 1), 'm', 50); } },

  /* ---------------- the step ---------------- */
  step() {
    const S = this.S; S.t++;
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores') return this.stepAttract();
    if (S.mode === 'entry') return this.stepEntry();
    if (S.mode === 'select') return this.stepSelect();
    if (S.mode === 'continue') return this.stepContinue();
    if (S.mode === 'gameover') { if (S.t > 300 || (S.t > 60 && (IN.p('a') || IN.p('st')))) this.afterGame(); return; }
    if (S.mode === 'ending') return this.stepEnding();
    S.frame++;
    if (S.mode === 'intro') { if (S.t === 1) Chip.play('start'); if (S.t > 130) { S.mode = 'play'; S.t = 0; Chip.play(this.def().music); } this.camStep(); return; }
    if (S.mode === 'miss') return this.stepMiss();
    if (S.mode === 'clear') return this.stepClear();
    this.stepPlay();
  },
  stepPlay() {
    const S = this.S, P = S.P, L = this.L, def = this.def();
    // input (no pushing while picking yourself up)
    const down = S.hurt > 0;
    const inp = down ? { l: false, r: false, jp: false, jh: false } : { l: IN.h('l'), r: IN.h('r'), jp: IN.p('a'), jh: IN.h('a') };
    S.duck = !down && P.on === 'ground' && IN.h('d') && !S.kick;
    const wasOn = P.on, oy = P.y;
    const ev = Ph.step(L, P, inp, this.lv(), { spd: this.spd() });
    if (P.x < S.cam + 10) { P.x = S.cam + 10; if (P.vx < 0) P.vx = 0; }
    if (ev.jump) { Chip.sfx('jump'); this.dust(P.x, P.y, 3); }
    if (ev.pop) { Chip.sfx('pop'); S.grindT = 0; this.sparks(P.x, P.y, 6); }
    if (ev.launch) { Chip.sfx('ramp'); this.addFlow(3); S.idle = 0; }
    if (ev.grind) { Chip.sfx('grind'); S.grindT = 0; this.sparks(P.x, P.y, 8); this.endSpin(true); }
    if (ev.ungrind) { S.grindT = 0; }
    if (ev.land) this.landed();
    if (ev.wall && wasOn !== 'air' && P.vx === 0 && IN.h('r') && S.frame % 20 === 0) Chip.sfx('bump');
    if (ev.fall || P.y > K.FALL_Y) return this.miss(true);
    // grinding: points tick, FLOW builds, sparks fly
    if (P.on === 'grind') {
      S.grindT++; this.addFlow(0.25); S.idle = 0;
      if (S.grindT % 4 === 0) this.addScore(10);
      if (S.frame % 3 === 0) this.sparks(P.x - 2, P.y, 2);
      if (S.grindT % 8 === 0) Chip.sfx('grindl');
      if (IN.p('b')) { S.flair = 16; this.addScore(50, P.x, P.y - 30, 'x'); Chip.sfx('flair'); this.addFlow(2); }
    }
    if (S.flair > 0) S.flair--;
    // B: a kick on the ground, a trick turn in the air
    if (IN.p('b') && !down) {
      if (P.on === 'ground' && !S.kick && !S.kcd) { S.kick = 18; S.kcd = 24; Chip.sfx('kick'); }
      else if (P.on === 'air') { if (S.spinQ < 3) { S.spinQ++; if (!S.spin) S.spin = 1; Chip.sfx('spin'); } }
    }
    if (S.kick) S.kick--; if (S.kcd) S.kcd--;
    if (S.spin) { S.spin++; if (S.spin > SPIN) { S.turns++; S.spinQ--; this.addFlow(6); S.spin = S.spinQ > 0 ? 1 : 0; if (S.spin) Chip.sfx('spin'); } }
    // FLOW drains when you just roll along
    if (P.on === 'ground' && !S.kick) { S.idle++; if (S.idle > IDLE_T) S.flow = Math.max(0, S.flow - 0.12); }
    if (S.hurt) S.hurt--; if (S.inv) S.inv--;
    // time
    if (S.time > 0) { S.time--; if (S.time <= 15 * 60 && S.time % 60 === 0) Chip.sfx('tick'); if (S.time === 15 * 60) { Chip.sfx('warn'); this.pop(P.x, 90, 'HURRY UP!', 'p', 90, 1); } if (S.time === 0) return this.miss(false); }
    this.camStep();
    this.spawnObjects();
    this.stepActors();
    this.stepFx();
    // the stage is done when you pass the goal
    const goal = def.obj.find(o => o.k === 'goal');
    if (goal && P.x > goal.x) this.clear();
  },
  landed() {
    const S = this.S, P = S.P;
    this.dust(P.x, P.y, 4);
    if (S.spin && S.spin < SPIN - 5) { this.wipeout(); return; }   // still mid-turn: down she goes
    if (S.spin) { S.turns++; S.spin = 0; S.spinQ = 0; }            // a turn nearly done counts
    this.endSpin(false);
    Chip.sfx('land');
  },
  // a landed trick pays out (also when a rail catches you mid-air)
  endSpin(onRail) {
    const S = this.S, P = S.P;
    if (onRail && S.spin) { if (S.spin < SPIN - 5) { S.spin = 0; S.spinQ = 0; } else { S.turns++; S.spin = 0; S.spinQ = 0; } }
    if (S.turns > 0) {
      const n = Math.min(TRICK_PTS.length - 1, S.turns), v = this.addScore(TRICK_PTS[n], P.x, P.y - 34, n >= 3 ? 'm' : 'x');
      this.pop(P.x, P.y - 44, n === 1 ? '360!' : n === 2 ? '720!' : n === 3 ? '1080!!' : 'MAX ' + n * 360 + '!!', 't', 50);
      Chip.sfx(n >= 2 ? 'trick2' : 'trick'); S.trickT = 40; S.idle = 0;
    }
    S.turns = 0;
  },
  wipeout() {
    const S = this.S, P = S.P;
    S.spin = 0; S.spinQ = 0; S.turns = 0; S.flow = 0; S.hurt = 50; S.inv = 140; P.vx = Math.min(P.vx, 0.6); S.down = 50;
    Chip.sfx('wipe'); S.shake = 8; this.pop(P.x, P.y - 36, 'WIPEOUT!', 'p', 50);
    // landing a trick badly also costs a heart
    this.damage(true);
  },
  damage(already) {
    const S = this.S, P = S.P;
    if (!already) { if (S.inv) return; }
    if (S.helmet) { S.helmet = 0; S.inv = 90; Chip.sfx('clang'); this.pop(P.x, P.y - 36, 'SAVED!', 'x', 40); return; }
    S.hp--; S.flow = already ? 0 : S.flow / 2; S.inv = 120;
    if (!already) { S.hurt = 30; P.vx = Math.min(P.vx, 0.8); if (P.on === 'air') P.vy = Math.min(P.vy, -1.5); Chip.sfx('hurt'); S.shake = 6; }
    if (S.hp <= 0) this.miss(false);
  },
  miss(fell) {
    const S = this.S;
    S.mode = 'miss'; S.t = 0; S.fell = fell; Chip.stop(); Chip.sfx(fell ? 'fall' : 'die'); S.P.vy = fell ? S.P.vy : -3; S.shake = 10;
  },
  stepMiss() {
    const S = this.S, P = S.P;
    if (!S.fell && S.t > 20) { P.vy = Math.min(5, P.vy + 0.25); P.y += P.vy; P.x += 0.4; }
    if (S.t === 40) Chip.play('miss');
    if (S.t > 180) {
      S.lives--;
      if (S.lives <= 0) { if (S.cont > 0) { S.mode = 'continue'; S.t = 0; Chip.stop(); } else { S.mode = 'gameover'; S.t = 0; Chip.play('over'); } return; }
      this.respawn();
    }
    this.stepFx();
  },
  respawn() { const S = this.S, t = S.time; this.loadStage(false); S.time = Math.max(t, 60 * 60); S.mode = 'intro'; S.t = 60; },
  clear() {
    const S = this.S;
    S.mode = 'clear'; S.t = 0; Chip.stop(); Chip.play('clear');
    S.tally = { time: Math.ceil(S.time / 60) * 100, word: S.letters.length === 5 ? 10000 : 0 };
  },
  stepClear() {
    const S = this.S, P = S.P;
    // she rolls on and slows to a stop with a cheer
    P.vx = Math.max(0, P.vx - 0.05); P.x += P.vx; P.y = Math.min(P.y + 3, Ph.ground(this.L, P.x)); this.camStep();
    if (S.t > 150 && S.tally.time > 0) { const k = Math.min(S.tally.time, 300); S.tally.time -= k; this.addScore(k, null, null, null, true); if (S.t % 3 === 0) Chip.sfx('tick'); }
    if (S.t > 150 && S.tally.time <= 0 && S.tally.word > 0 && !S.wordT) { S.wordT = S.t; this.addScore(S.tally.word, null, null, null, true); Chip.sfx('oneup'); }
    if (S.t > 150 && S.tally.time <= 0 && !S.doneT) S.doneT = S.t + (S.tally.word ? 60 : 0);
    if (S.doneT && S.t > S.doneT + 90) {
      S.doneT = 0; S.wordT = 0;
      if (S.stage === STAGES.length - 1) { S.mode = 'ending'; S.t = 0; Chip.play('ending'); return; }
      S.stage++; this.loadStage(true);
    }
    this.stepFx();
  },
  stepEnding() {
    const S = this.S;
    if (S.t > 420 || (S.t > 120 && (IN.p('a') || IN.p('st')))) { S.round++; S.stage = 0; this.loadStage(true); }
  },
  camStep() {
    const S = this.S, P = S.P;
    const lead = Math.max(0, Math.min(130, P.vx * 32));
    const want = P.x - 96 - lead * 0.6;
    if (want > S.cam) S.cam += Math.min(want - S.cam, Math.max(P.vx + 0.5, (want - S.cam) * 0.12));
    if (P.x - S.cam > 230) S.cam = P.x - 230;
    S.cam = Math.min(S.cam, this.def().len - SW);
  },

  /* ---------------- things along the road ---------------- */
  spawnObjects() {
    const S = this.S, def = this.def();
    while (S.next < def.obj.length && def.obj[S.next].x < S.cam + SW + 64) {
      const o = def.obj[S.next], id = S.next; S.next++;
      if (S.taken[id]) continue;
      const a = { id, k: o.k, x: o.x, y: o.y != null ? o.y : Ph.ground(this.L, o.x), t: 0, st: 'idle', vx: 0, vy: 0, c: o.c };
      if (o.k === 'sign') { if (S.round > 1) continue; a.lines = o.t; }
      if (o.k === 'biker') { a.st = 'wait'; }
      if (o.k === 'potman') { a.drop = 0; }
      S.act.push(a);
    }
  },
  stepActors() {
    const S = this.S, P = S.P, L = this.L, spd = this.spd();
    const pb = { x0: P.x - 4, x1: P.x + 4, y0: P.y - (S.duck ? K.HC : K.H), y1: P.y };
    const air = P.on === 'air';
    const kickBox = S.kick > 4 && S.kick < 16 ? { x0: P.x, x1: P.x + 24, y0: P.y - 20, y1: P.y } : null;
    const spinBox = S.spin ? { x0: P.x - 12, x1: P.x + 12, y0: P.y - 22, y1: P.y + 2 } : null;
    const hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
    for (const a of S.act) {
      a.t++;
      const box = this.box(a);
      if (a.st === 'gone') continue;
      if (a.st === 'ko') { a.vy += 0.3; a.x += a.vx; a.y += a.vy; a.rot = (a.rot || 0) + 0.3; if (a.y > 280) a.st = 'gone'; continue; }
      switch (a.k) {
        case 'tape': if (hit(pb, box)) { a.st = 'gone'; S.taken[a.id] = 1; S.tapes++; this.addScore(100, null, null, null, true); this.addFlow(0.5); Chip.sfx('tape' + (S.tapes % 4)); this.sparkle(a.x, a.y - 3, 4); if (S.tapes % 50 === 0) { S.lives++; Chip.sfx('oneup'); this.pop(a.x, a.y - 20, '1UP!', 'C', 70); } } continue;
        case 'letter': if (hit(pb, box)) { a.st = 'gone'; S.taken[a.id] = 1; if (!S.letters.includes(a.c)) S.letters += a.c; this.addScore(1000, a.x, a.y - 14, 'm', true); Chip.sfx('letter'); this.sparkle(a.x, a.y - 6, 10); if (S.letters.length === 5) { this.pop(a.x, a.y - 30, 'B-L-A-Z-E!', 't', 90); Chip.sfx('oneup'); } } continue;
        case 'helmet': if (hit(pb, box)) { a.st = 'gone'; S.taken[a.id] = 1; S.helmet = 1; Chip.sfx('item'); this.pop(a.x, a.y - 18, 'HELMET', 'p', 50); } continue;
        case 'juice': if (hit(pb, box)) { a.st = 'gone'; S.taken[a.id] = 1; if (S.hp < 3) { S.hp++; this.pop(a.x, a.y - 18, 'HP UP', 'C', 50); } else this.addScore(1000, a.x, a.y - 18, 'm', true); Chip.sfx('item'); } continue;
        case 'check': if (P.x > a.x && a.st === 'idle') { a.st = 'up'; S.check = a.x; S.taken[a.id] = 1; Chip.sfx('check'); this.pop(a.x, a.y - 40, 'CHECK!', 'C', 60); } continue;
        case 'goal': case 'sign': continue;
        case 'cone':
          if (kickBox && hit(kickBox, box)) { this.knock(a, 100, 3.5); continue; }
          if (spinBox && hit(spinBox, box)) { this.knock(a, 100, 3); continue; }
          if (hit(pb, box) && !(air && P.vy < 0 && P.y < box.y0 + 2)) { a.st = 'ko'; a.vx = P.vx + 1; a.vy = -2.5; Chip.sfx('cone'); P.vx *= 0.7; S.idle = IDLE_T; }
          continue;
        case 'barrier':
          if (hit(pb, box) && !S.inv) { this.damage(); P.vx = 0; P.x = Math.min(P.x, box.x0 - 5); }
          if (!a.over && P.x > box.x1 && air) { a.over = 1; this.addScore(100, a.x + 12, a.y - 24, '6'); this.addFlow(4); Chip.sfx('over'); }
          continue;
      }
      // the gang
      this.stepFoe(a, spd);
      if (a.st === 'ko' || a.st === 'gone') continue;
      const fb = this.box(a);
      if (kickBox && hit(kickBox, fb)) { this.knock(a, a.k === 'biker' ? 500 : 300, 3.5); continue; }
      if (spinBox && hit(spinBox, fb)) { this.knock(a, a.k === 'biker' ? 500 : 300, 3); continue; }
      // jumped over: she passed from one side of it to the other while in the air above it
      const rel = Math.sign(P.x - (fb.x0 + fb.x1) / 2);
      if (a.rel && rel !== a.rel && air && P.y < fb.y0 + 4 && !a.over) { a.over = 1; this.addScore(200, (fb.x0 + fb.x1) / 2, fb.y0 - 10, '6'); this.addFlow(4); Chip.sfx('over'); }
      a.rel = rel;
      if (hit(pb, fb) && !S.inv) this.damage();
    }
    S.act = S.act.filter(a => a.st !== 'gone' && a.x > S.cam - 80 && !(a.k === 'biker' && a.x > S.cam + SW + 80 && a.st === 'ride'));
  },
  box(a) {
    switch (a.k) {
      case 'tape': return { x0: a.x - 6, x1: a.x + 6, y0: a.y - 8, y1: a.y + 2 };
      case 'letter': return { x0: a.x - 7, x1: a.x + 7, y0: a.y - 14, y1: a.y };
      case 'helmet': case 'juice': return { x0: a.x - 6, x1: a.x + 6, y0: a.y - 10, y1: a.y };
      case 'cone': return { x0: a.x - 3, x1: a.x + 3, y0: a.y - 9, y1: a.y };
      case 'barrier': return { x0: a.x, x1: a.x + 24, y0: a.y - 10, y1: a.y };
      case 'punk': return { x0: a.x - 5, x1: a.x + 5, y0: a.y - 20, y1: a.y };
      case 'bull': return { x0: a.x - 6, x1: a.x + 6, y0: a.y - 9, y1: a.y };
      case 'biker': return { x0: a.x - 12, x1: a.x + 12, y0: a.y - 20, y1: a.y };
      case 'pot': return { x0: a.x - 4, x1: a.x + 4, y0: a.y - 8, y1: a.y };
      default: return { x0: a.x - 6, x1: a.x + 6, y0: a.y - 16, y1: a.y };
    }
  },
  knock(a, pts, up) {
    const S = this.S;
    a.st = 'ko'; a.vx = S.P.vx + 2.5; a.vy = -up; a.rot = 0;
    this.addScore(pts, a.x, a.y - 24, 'm'); this.addFlow(5); S.idle = 0;
    Chip.sfx(a.k === 'cone' ? 'cone' : 'smack'); this.stars(a.x, a.y - 10);
    if (a.k !== 'cone') S.shake = 3;
  },
  stepFoe(a, spd) {
    const S = this.S, P = S.P, L = this.L;
    if (a.k === 'punk') {
      // rolls at you along the ground; stops at an edge
      const v = -1.0 * spd, gy = Ph.ground(L, a.x + v - 6);
      if (Math.abs(gy - a.y) <= 2) { a.x += v; a.y = gy; } else a.st = 'stop';
    } else if (a.k === 'bull') {
      if (a.st === 'idle' && a.x - P.x < 150) { a.st = 'run'; Chip.sfx('bark'); }
      if (a.st === 'run') {
        const v = -1.5 * spd, gy = Ph.ground(L, a.x + v - 6);
        if (Math.abs(gy - a.y) <= 2 || a.vy) a.x += v;
        if (!a.vy && a.t % 50 === 25) a.vy = -2.8;
        if (a.vy) { a.vy += 0.25; a.y += a.vy; const g2 = Ph.ground(L, a.x); if (a.y >= g2) { a.y = g2; a.vy = 0; } }
      }
    } else if (a.k === 'biker') {
      // waits for her to pass its mark, shows the warning at the left edge, then roars in from behind
      if (a.st === 'wait') { if (P.x > a.x) { a.st = 'warn'; a.t = 0; Chip.sfx('horn'); } return; }
      if (a.st === 'warn') { if (a.t > 60) { a.st = 'ride'; a.x = S.cam - 30; a.y = Ph.ground(L, Math.max(a.x, S.cam + 10)); a.v = Math.max(P.vx + 1.6, 3.2) * spd; } return; }
      if (a.st === 'ride') { a.x += a.v; const gy = Ph.ground(L, a.x); a.y = isFinite(gy) && gy < 230 ? gy : a.y; if (S.frame % 4 === 0) this.smoke(a.x - 14, a.y - 6); }
    }
  },

  /* ---------------- particles ---------------- */
  dust(x, y, n) { for (let i = 0; i < n; i++) this.S.fx.push({ k: 'dust', x: x + (i - n / 2) * 3, y: y - 1, vx: (i - n / 2) * 0.25 - 0.4, vy: -0.3 - (i % 3) * 0.15, t: 16 }); },
  sparks(x, y, n) { for (let i = 0; i < n; i++) this.S.fx.push({ k: 'spark', x, y, vx: -1.2 - (i % 4) * 0.5, vy: -1.4 + (i % 5) * 0.35, t: 10 + (i % 4) * 3 }); },
  sparkle(x, y, n) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; this.S.fx.push({ k: 'star', x, y, vx: Math.cos(a) * 1.4, vy: Math.sin(a) * 1.4, t: 14 }); } },
  stars(x, y) { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; this.S.fx.push({ k: 'hit', x, y, vx: Math.cos(a) * 2, vy: Math.sin(a) * 2, t: 10 }); } },
  smoke(x, y) { this.S.fx.push({ k: 'smoke', x, y, vx: -0.4, vy: -0.25, t: 26 }); },
  stepFx() {
    const S = this.S;
    for (const f of S.fx) { f.x += f.vx; f.y += f.vy; if (f.k === 'spark') f.vy += 0.15; f.t--; }
    S.fx = S.fx.filter(f => f.t > 0);
    for (const p of S.pops) { p.t--; p.y -= p.t > 20 ? 0.5 : 0; }
    S.pops = S.pops.filter(p => p.t > 0);
    if (S.shake) S.shake--;
  },

  /* ---------------- other modes ---------------- */
  stepSelect() {
    const S = this.S;
    if (IN.p('u') || IN.p('d') || IN.p('l') || IN.p('r')) { S.sel ^= 1; Chip.sfx('move'); }
    if ((IN.p('a') || IN.p('st')) && S.t > 6) { Chip.sfx('select'); this.newGame(S.sel ? 'arcade' : 'normal'); if (this.onStart) this.onStart(); }
  },
  stepContinue() {
    const S = this.S, n = 9 - Math.floor(S.t / 60);
    if (S.cs == null) S.cs = 0;
    if (S.t > 20 && (IN.p('l') || IN.p('r') || IN.p('u') || IN.p('d'))) { S.cs ^= 1; Chip.sfx('move'); }
    if (S.t > 30 && (IN.p('a') || IN.p('st'))) {
      if (S.cs === 0) { S.cont--; S.conts++; S.lives = 3; S.score = 0; S.nextLife = 30000; S.cs = null; Chip.sfx('coin'); this.respawn(); return; }
      S.cs = null; S.cont = 0; S.mode = 'gameover'; S.t = 0; Chip.sfx('select'); Chip.stop(); Chip.play('over'); return;
    }
    if (n < 0) { S.cs = null; S.cont = 0; S.mode = 'gameover'; S.t = 0; Chip.stop(); Chip.play('over'); return; }
    if (S.t % 60 === 0 && S.t > 0) Chip.sfx('tick');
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
    const S = this.S, len = S.mode === 'title' ? 600 : 480;
    if (S.t > len) { S.mode = S.mode === 'title' ? 'cast' : S.mode === 'cast' ? 'scores' : 'title'; S.t = 0; if (S.mode === 'scores') S.board = ['normal', 'arcade'][(this.boardTurn = (this.boardTurn || 0) + 1) % 2]; }
  },

  /* ---------------- drawing ---------------- */
  draw(ctx) {
    const S = this.S; D.use(ctx);
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores') return this.drawAttract();
    if (S.mode === 'entry') return this.drawEntry();
    if (S.mode === 'select') return this.drawSelect();
    if (S.mode === 'ending') return this.drawEnding();
    this.drawWorld(ctx);
    this.drawHud();
    if (S.mode === 'intro') this.drawIntro();
    if (S.mode === 'clear') this.drawClear();
    if (S.mode === 'gameover') this.banner('GAME OVER', 'p');
    if (S.mode === 'continue') this.drawContinue();
  },
  drawWorld(ctx) {
    const S = this.S, L = this.L, cam = Math.round(S.cam), B = this.bg, th = THEMES[this.def().theme];
    const sh = S.shake ? [((S.frame * 7) % 5) - 2, ((S.frame * 3) % 3) - 1] : [0, 0];
    ctx.save(); ctx.translate(sh[0], sh[1]);
    ctx.drawImage(B.sky, 0, 0);
    for (const [c, k] of [[B.far, 0.12], [B.mid, 0.3], [B.near, 0.6]]) { const o = -Math.round((cam * k) % 512); ctx.drawImage(c, o < -512 ? o + 512 : o, 0); ctx.drawImage(c, (o < -512 ? o + 512 : o) + 512, 0); }
    // geometry
    ctx.translate(-cam, 0);
    const x0 = cam - 8, x1 = cam + SW + 8;
    for (const s of L.solid) { if (s.x1 < x0 || s.x0 > x1) continue; this.drawSolid(s, th, s.y === GY || s.y > GY - 16); }
    for (const r of L.ramp) { if (r.x1 < x0 || r.x0 > x1) continue; this.drawRamp(r); }
    for (const p of L.plat) { if (p.x1 < x0 || p.x0 > x1) continue; this.drawPlat(p, th); }
    for (const r of L.rail) { if (r.x1 < x0 || r.x0 > x1) continue; this.drawRail(r, th); }
    // things (signs stand behind everything)
    for (const a of S.act) if (a.k === 'sign') this.drawSign(a);
    for (const a of S.act) if (a.k !== 'sign') this.drawActor(a);
    this.drawPlayer();
    for (const f of S.fx) {
      if (f.k === 'dust') D.px(f.x, f.y, f.t > 8 ? 'E' : '8');
      else if (f.k === 'spark') D.rect(f.x, f.y, f.t > 8 ? 2 : 1, 1, f.t > 9 ? 'l' : f.t > 5 ? 'm' : 'n');
      else if (f.k === 'star') D.px(f.x, f.y, f.t & 2 ? 'l' : '7');
      else if (f.k === 'hit') D.rect(f.x, f.y, 2, 2, f.t & 2 ? '7' : 'm');
      else if (f.k === 'smoke') { D.g.globalAlpha = f.t / 40; D.rect(f.x - 2, f.y - 2, 4 + (26 - f.t) / 6, 4, '8'); D.g.globalAlpha = 1; }
    }
    for (const p of S.pops) D.text(p.n, p.fix ? cam + 160 : p.x, p.y - 8, p.c, { a: 'c' });
    ctx.restore();
    // bikers' warning at the left edge
    for (const a of S.act) if (a.k === 'biker' && a.st === 'warn' && (a.t >> 3) & 1) { D.rect(2, 150, 18, 30, 'p'); D.frame(2, 150, 18, 30, '7'); D.text('!', 8, 158, '7', { s: 2, sh: false }); D.text('<', 6, 182, 'p'); }
  },
  drawSolid(s, th, road) {
    const y = s.y, x0 = s.x0, w = s.x1 - s.x0;
    if (road) {
      D.rect(x0, y, w, BOTY - y, th.road); D.rect(x0, y, w, 2, th.roadTop); D.rect(x0, y + 2, w, 1, th.side);
      const c = this.S.cam; for (let x = Math.max(x0, Math.floor(c / 40) * 40); x < Math.min(s.x1, c + SW + 40); x += 40) D.rect(x, y + 12, 20, 2, th.roadLine);
      D.rect(x0, y, 1, BOTY - y, '1'); D.rect(s.x1 - 1, y, 1, BOTY - y, '1');
    } else {
      // a block: a container in the harbor, a planter / kiosk elsewhere
      const harbor = this.def().theme === 'harbor';
      D.rect(x0, y, w, BOTY - y, harbor ? 'q' : '4'); D.rect(x0, y, w, 2, harbor ? 's' : '6');
      for (let x = x0 + 3; x < s.x1 - 2; x += 4) D.rect(x, y + 4, 1, BOTY - y - 8, harbor ? 'r' : '3');
      D.frame(x0, y, w, BOTY - y + 1, '1');
    }
  },
  drawRamp(r) {
    const w = r.x1 - r.x0;
    for (let i = 0; i < w; i++) { const h = Math.round(r.h * i / w); D.rect(r.x0 + i, r.y - h, 1, h, i % 6 < 3 ? 'o' : 'n'); D.px(r.x0 + i, r.y - h, 'l'); }
    D.rect(r.x1 - 2, r.y - r.h, 2, r.h, 'd'); D.rect(r.x0, r.y - 1, w, 1, 'e');
  },
  drawPlat(p, th) {
    const w = p.x1 - p.x0, harbor = this.def().theme === 'harbor';
    D.rect(p.x0, p.y, w, 5, harbor ? 'A' : 'z'); D.rect(p.x0, p.y, w, 1, harbor ? 'y' : 'x'); D.rect(p.x0, p.y + 5, w, 1, '1');
    for (const x of [p.x0 + 4, p.x1 - 6]) D.rect(x, p.y + 6, 2, Ph.ground(this.L, x) - p.y - 6, '9');
  },
  drawRail(r, th) {
    const w = r.x1 - r.x0;
    // posts every 40 px and at the far end, then the bar: outlined, a bright top, a shadow below
    const posts = []; for (let x = r.x0 + 6; x < r.x1 - 10; x += 40) posts.push(x); posts.push(r.x1 - 8);
    for (const x of posts) { const g = Ph.ground(this.L, x); if (!isFinite(g)) continue; D.rect(x - 1, r.y + 3, 4, g - r.y - 3, '1'); D.rect(x, r.y + 3, 2, g - r.y - 3, th.rail[2]); D.rect(x, r.y + 3, 1, g - r.y - 3, th.rail[1]); D.rect(x - 2, g - 2, 6, 2, '1'); }
    D.rect(r.x0 - 1, r.y - 2, w + 2, 6, '1');
    D.rect(r.x0, r.y - 1, w, 4, th.rail[1]); D.rect(r.x0, r.y - 1, w, 1, th.rail[0]); D.rect(r.x0, r.y + 2, w, 1, th.rail[2]);
    // a glint that runs along the bar
    const gx = r.x0 + ((this.S.frame * 3 + r.x0) % (w + 60)) - 30; if (gx > r.x0 && gx < r.x1 - 6) D.rect(gx, r.y - 1, 6, 1, '7');
  },
  // a street sign on two posts: green board, white rim, white words (the tutorial of stage 1)
  drawSign(a) {
    const lines = a.lines, w = Math.max(...lines.map(l => D.tw(l))) + 12, h = lines.length * 10 + 6, x = a.x, y = GY - 44 - h;
    D.rect(x + 6, y + h, 3, GY - y - h, '1'); D.rect(x + w - 9, y + h, 3, GY - y - h, '1'); D.rect(x + 7, y + h, 1, GY - y - h, '9'); D.rect(x + w - 8, y + h, 1, GY - y - h, '9');
    D.rect(x - 1, y - 1, w + 2, h + 2, '1'); D.rect(x, y, w, h, 'i'); D.frame(x + 1, y + 1, w - 2, h - 2, '7');
    lines.forEach((l, i) => D.text(l, x + w / 2, y + 4 + i * 10, '7', { a: 'c', sh: 'j' }));
  },
  drawActor(a) {
    const S = this.S, f = (S.frame >> 3) & 1;
    if (a.st === 'gone') return;
    switch (a.k) {
      case 'tape': { const by = a.y - 7 + (((S.frame + a.id * 5) >> 4) & 1), gl = (S.frame + a.id * 11) % 50; D.spr('tape', a.x - 5, by); if (gl < 6) { D.px(a.x - 4 + gl, by + 1, '7'); D.px(a.x - 3 + gl, by + 1, '7'); } return; }
      case 'letter': { const b = Math.round(Math.sin((S.frame + a.id * 7) / 9) * 2); const g = D.g; g.fillStyle = BB.PAL['1']; g.beginPath(); g.arc(a.x, a.y - 7 + b, 8, 0, 7); g.fill(); g.fillStyle = BB.PAL[(S.frame >> 2) & 1 ? 'm' : 'n']; g.beginPath(); g.arc(a.x, a.y - 7 + b, 7, 0, 7); g.fill(); D.text(a.c, a.x + 1, a.y - 10 + b, 'p', { a: 'c', sh: '1' }); return; }
      case 'helmet': D.spr('helmet', a.x - 5, a.y - 7); return;
      case 'juice': D.spr('juice', a.x - 3, a.y - 9); return;
      case 'check': { const up = a.st === 'up'; D.rect(a.x, a.y - 40, 2, 40, '8'); D.rect(a.x + 2, a.y - 40 + (up ? 0 : 26), 14, 10, up ? 'C' : 'p'); D.rect(a.x + 4, a.y - 38 + (up ? 0 : 26), 3, 3, '7'); return; }
      case 'goal': { D.rect(a.x - 1, a.y - 70, 3, 70, '8'); D.rect(a.x + 40, a.y - 70, 3, 70, '8'); D.rect(a.x, a.y - 72, 42, 14, '1'); for (let i = 0; i < 10; i++) D.rect(a.x + 1 + i * 4, a.y - 71 + ((i & 1) ? 6 : 0), 4, 6, '7'); D.text('GOAL', a.x + 21, a.y - 54, 'm', { a: 'c' }); return; }
      case 'cone': if (a.st === 'ko') D.spr('cone', a.x - 4, a.y - 10, { rot: a.rot }); else D.spr('cone', a.x - 4, a.y - 10); return;
      case 'barrier': D.spr('barrier', a.x, a.y - 11); return;
      case 'punk': D.spr('punk' + f, a.x - 8, a.y - 24, { flip: true, rot: a.st === 'ko' ? a.rot : 0 }); return;
      case 'bull': D.spr('bull' + (a.st === 'run' ? f : 0), a.x - 8, a.y - 12, { flip: true, rot: a.st === 'ko' ? a.rot : 0 }); return;
      case 'biker': if (a.st === 'ride' || a.st === 'ko') D.spr('biker' + f, a.x - 16, a.y - 24, { rot: a.st === 'ko' ? a.rot : 0 }); return;
    }
  },
  drawPlayer() {
    const S = this.S, P = S.P;
    if (S.mode === 'miss' && S.fell && S.t > 60) return;
    if (S.inv && S.mode === 'play' && !S.hurt && (S.inv >> 2) & 1) return;
    let n, o = {};
    const run = Math.floor(P.x / 14) % 4;
    if (S.mode === 'miss' && !S.fell) n = 'rk_hurt';
    else if (S.mode === 'clear' && P.vx < 0.3) n = 'rk_cheer';
    else if (S.hurt > 0) n = S.down ? 'rk_down' : 'rk_hurt';
    else if (S.spin) { n = 'rk_tuck'; o.rot = (S.spin / SPIN) * Math.PI * 2; }
    else if (P.on === 'grind') n = S.flair ? 'rk_cheer' : 'rk_grind';
    else if (P.on === 'air') n = P.vy < 0 ? 'rk_jump' : 'rk_fall';
    else if (S.kick) n = S.kick > 12 ? 'rk_kick0' : S.kick > 3 ? 'rk_kick1' : 'rk_kick0';
    else if (S.duck) n = 'rk_crouch';
    else if (P.vx < 0.05) n = 'rk_skate0';
    else n = IN.h('r') && P.vx < Ph.top(this.lv()) - 0.05 ? ['rk_skate0', 'rk_skate1', 'rk_skate0', 'rk_skate2'][run] : 'rk_skate0';
    if (S.down && S.hurt <= 0) S.down = 0;
    const spr = BB.SPR[n], x = Math.round(P.x - 8), y = Math.round(P.y - spr.h + (n === 'rk_tuck' ? -4 : 0));
    D.spr(n, x, y, o);
    if (S.helmet && !S.spin && n !== 'rk_down') D.spr('helmet', x + 4, y - 1);
    // speed lines when fast
    if (this.lv() >= 4 && S.mode === 'play' && P.vx > 3) for (let i = 0; i < 3; i++) D.rect(x - 10 - ((S.frame * 5 + i * 9) % 18), y + 6 + i * 6, 6, 1, i & 1 ? '6' : '7');
  },
  drawHud() {
    const S = this.S;
    D.rect(0, 0, SW, TOPH, '0');
    D.text('1UP', 8, 0, 'p'); for (let i = 0; i < Math.min(5, S.lives - 1); i++) D.spr('life', 36 + i * 9, 0);
    D.text(D.num(S.score), 8, 8, '7');
    if (((S.frame - (S.stageF || 0)) / 180 | 0) % 2 === 0) { D.text('STAGE ' + (S.round > 1 ? S.round + '-' : '') + (S.stage + 1), 160, 0, 'm', { a: 'c' }); D.text(this.def().name, 160, 8, '7', { a: 'c' }); }
    else { D.text('HI-SCORE', 160, 0, 'x', { a: 'c' }); D.text(D.num(Math.max(S.score, this.hi())), 160, 8, '7', { a: 'c' }); }
    const tm = Math.ceil(S.time / 60);
    D.text('TIME', 312, 0, 'p', { a: 'r' }); D.text(String(tm).padStart(2, '0'), 312, 8, tm <= 15 && (S.frame >> 4) & 1 ? 'p' : '7', { a: 'r' });
    // bottom: SPEED (FLOW level) · multiplier · hearts · helmet · letters · tapes
    D.rect(0, BOTY, SW, SH - BOTY, '0'); D.rect(0, BOTY, SW, 1, '2');
    D.text('SPEED', 4, BOTY + 5, 'x');
    const lv = this.lv(), part = (S.flow % 12.5) / 12.5;
    for (let k = 0; k < 8; k++) { const on = k < lv, c = k < 3 ? 'x' : k < 6 ? 'm' : 'p'; D.rect(48 + k * 7, BOTY + 4, 5, 9, on ? c : '2'); if (k === lv && lv < 8) D.rect(48 + k * 7, BOTY + 4 + Math.round(9 * (1 - part)), 5, Math.round(9 * part), '3'); }
    D.text('x' + (lv + 1), 108, BOTY + 5, lv >= 6 ? ((S.frame >> 2) & 1 ? 'p' : 'm') : lv >= 3 ? 'm' : '7');
    for (let i = 0; i < 3; i++) D.spr(i < S.hp ? 'heart' : 'heart0', 136 + i * 9, BOTY + 5);
    if (S.helmet) D.spr('helmet', 164, BOTY + 4);
    'BLAZE'.split('').forEach((c, i) => D.text(c, 184 + i * 9, BOTY + 5, S.letters.includes(c) ? 'm' : '2', { sh: false }));
    D.spr('tape', 238, BOTY + 4); D.text('x' + String(S.tapes).padStart(3, '0'), 250, BOTY + 5, '7');
    if (S.trickT > 0) S.trickT--;
  },
  banner(txt, c, dy) { const w = D.tw(txt, 2) + 24; D.rect(160 - w / 2, 96 + (dy || 0), w, 26, '0'); D.frame(160 - w / 2, 96 + (dy || 0), w, 26, c); D.text(txt, 160, 102 + (dy || 0), c, { a: 'c', s: 2 }); },
  drawIntro() {
    const S = this.S;
    if (S.t < 120) { this.banner('STAGE ' + (S.round > 1 ? S.round + '-' : '') + (S.stage + 1), 'm', -20); D.text(this.def().name, 160, 116, '7', { a: 'c' }); }
    if (S.t >= 90 && (S.t >> 3) & 1) D.text('GO!', 160, 136, 'p', { a: 'c', s: 2 });
  },
  drawClear() {
    const S = this.S;
    if (S.t > 20) this.banner('STAGE CLEAR!', 'm', -30);
    if (S.t > 90) { D.text('TIME BONUS  ' + D.num(S.tally.time, 5), 160, 104, '7', { a: 'c' }); D.text('BLAZE BONUS ' + (S.letters.length === 5 ? '10000' : '    0'), 160, 118, S.letters.length === 5 ? 'm' : '8', { a: 'c' }); D.text('TAPES ' + S.tapes, 160, 132, 'x', { a: 'c' }); }
  },
  drawContinue() {
    const S = this.S, n = Math.max(0, 9 - Math.floor(S.t / 60));
    D.rect(80, 76, 160, 84, '0'); D.frame(80, 76, 160, 84, 'm');
    D.text('CONTINUE?', 160, 84, 'm', { a: 'c', s: 2 });
    D.text(String(n), 160, 106, (S.t % 60) < 40 ? '7' : 'p', { a: 'c', s: 3 });
    D.text('CREDIT ' + S.cont, 160, 132, 'x', { a: 'c' });
    const cs = S.cs || 0;
    [['YES', 124], ['NO', 196]].forEach(([w, x], i) => { const on = cs === i; D.text(w, x, 146, on ? 'm' : '8', { a: 'c' }); if (on && (S.t >> 3) & 1) D.text('>', x - D.tw(w) / 2 - 10, 146, 'm'); });
  },
  drawSelect() {
    const S = this.S; this.drawBackdrop(S.t);
    D.text('SELECT MODE', 160, 40, 'm', { a: 'c', s: 2 });
    [['NORMAL', 'CONTINUES ALLOWED', 'x'], ['ARCADE', 'NO CONTINUE - BEST 10 OF HEROES', 'p']].forEach(([n, d, c], i) => {
      const y = 92 + i * 44, on = S.sel === i;
      D.rect(56, y - 6, 208, 34, on ? '1' : '0'); D.frame(56, y - 6, 208, 34, on ? c : '2');
      D.text(n, 160, y, on ? c : '8', { a: 'c', s: 2 }); D.text(d, 160, y + 18, on ? '7' : '9', { a: 'c' });
      if (on && (S.t >> 3) & 1) D.text('>', 66, y + 4, c);
    });
    D.text('A / START', 160, 196, '8', { a: 'c' });
  },
  drawBackdrop(t) {
    const B = this.bg || (this.bg = bakeTheme('sunset'), this.bgName = 'sunset', this.bg);
    D.g.drawImage(B.sky, 0, 0); const o = -Math.round((t * 0.6) % 512); D.g.drawImage(B.far, o, 0); D.g.drawImage(B.far, o + 512, 0); const o2 = -Math.round((t * 1.5) % 512); D.g.drawImage(B.mid, o2, 0); D.g.drawImage(B.mid, o2 + 512, 0);
    D.rect(0, 196, SW, 44, '3'); D.rect(0, 196, SW, 2, '6'); for (let x = -((t * 4) % 40); x < SW; x += 40) D.rect(x, 210, 20, 2, '5');
    D.g.globalAlpha = 0.45; D.rect(0, 0, SW, SH, '0'); D.g.globalAlpha = 1;
  },
  logo(cx, y) {
    // ROLLER over BLAZE: chrome letters with a hot pink rim, the speed streaks behind
    const g = D.g, t = this.S ? this.S.t : 0;
    for (let i = 0; i < 6; i++) D.rect(cx - 150 + ((i * 53 + t * 3) % 300), y + 6 + i * 7, 26 + (i % 3) * 10, 2, i & 1 ? 't' : 'p');
    const word = (s, sc, yy, c1, c2, c3) => { const w = D.tw(s, sc), x = Math.round(cx - w / 2); D._t(s, x + 3, yy + 3, '1', sc); D._t(s, x + 2, yy + 2, c3, sc); D._t(s, x, yy, c1, sc); g.save(); g.beginPath(); g.rect(x, yy + Math.round(sc * 3.5), w, sc * 4); g.clip(); D._t(s, x, yy, c2, sc); g.restore(); g.save(); g.beginPath(); g.rect(x, yy, w, sc); g.clip(); D._t(s, x, yy, '7', sc); g.restore(); };
    word('ROLLER', 3, y, 'x', 'y', 'u');
    word('BLAZE', 4, y + 26, 'm', 'n', 'q');
  },
  drawAttract() {
    const S = this.S, t = S.t;
    this.drawBackdrop(t);
    if (S.mode === 'title') {
      this.logo(160, 34);
      const x = 160 + Math.sin(t / 50) * 30;
      D.spr(['rk_skate0', 'rk_skate1', 'rk_skate0', 'rk_skate2'][(t >> 3) % 4], x - 8, 172);
      if ((t >> 5) % 2 === 0) D.text('PUSH START', 160, 128, 'm', { a: 'c' });
      D.text('NORMAL ' + D.num(this.hi('normal')) + '  ARCADE ' + D.num(this.hi('arcade')), 160, 146, 'x', { a: 'c' });
      D.text('© 2026 CALMDUST', 160, 222, '8', { a: 'c' });
      D.text('FREE PLAY', 312, 222, '9', { a: 'r', sh: false });
    } else if (S.mode === 'cast') {
      D.text('- CAST -', 160, 12, 'm', { a: 'c', s: 2 });
      const rows = [['rk_skate0', 'RIKO', 'THE ROLLER GIRL', 't', 0], ['punk0', 'PUNK', 'JUMP OVER 200 - KICK 300', 'h', 1], ['bull0', 'BULL', 'CHASES AND HOPS', 'E', 1], ['biker0', 'BIKER', 'COMES FROM BEHIND - KICK 500', 'p', 0], ['cone', 'CONE', 'SLOWS YOU DOWN - KICK 100', 'n', 0], ['barrier', 'BARRIER', 'JUMP IT OR GET HURT', 'n', 0]];
      rows.forEach((r, i) => { if (t < 20 + i * 30) return; const y = 54 + i * 26, sp = BB.SPR[r[0]]; D.spr(r[0], 52 - sp.w / 2, y + 12 - sp.h, { flip: !!r[4] }); D.text(r[1], 86, y - 4, r[3]); D.text(r[2], 86, y + 5, '8'); });
      if (t > 220) { D.text('B IN THE AIR = TRICK  B ON THE ROAD = KICK', 160, 214, 'm', { a: 'c' }); }
    } else {
      const bd = S.board || 'normal';
      D.text('BEST 10', 160, 8, 'm', { a: 'c', s: 2 }); D.text(bd.toUpperCase(), 160, 28, bd === 'arcade' ? 'p' : 'x', { a: 'c' });
      this.scores(bd).forEach((r, i) => { const y = 44 + i * 17, c = S.hl === r.n + r.s ? ((t >> 3) & 1 ? 'm' : '7') : i < 3 ? ['m', 'E', 'n'][i] : '6'; D.text(String(i + 1).padStart(2, ' ') + '.', 76, y, c); D.text(r.n, 116, y, c); D.text(D.num(r.s, 7), 244, y, c, { a: 'r' }); });
    }
  },
  drawEntry() {
    const S = this.S, t = S.t; this.drawBackdrop(t);
    D.text('CONGRATULATIONS!', 160, 30, 'm', { a: 'c', s: 2 });
    D.text('ENTER YOUR NAME', 160, 66, '7', { a: 'c' });
    D.text('SCORE ' + D.num(S.score), 160, 84, 'x', { a: 'c' });
    for (let i = 0; i < 3; i++) { const x = 136 + i * 20, on = i === S.ni; D.text(S.name[i], x, 116, on && (t >> 3) & 1 ? 'm' : '7', { s: 2 }); D.rect(x, 134, 14, 2, on ? 'm' : '9'); }
    D.text('↑↓ SELECT   A NEXT   B BACK', 160, 164, '8', { a: 'c' }); D.text('START = DONE', 160, 176, '8', { a: 'c' });
    D.spr('rk_cheer', 152, 188);
  },
  drawEnding() {
    const S = this.S, t = S.t; this.drawBackdrop(t);
    D.text('THE CITY IS YOURS!', 160, 60, 'm', { a: 'c', s: 2 });
    D.text('THE DUST DEVILS ARE DONE FOR TONIGHT', 160, 92, '7', { a: 'c' });
    D.text('BUT THE NIGHT IS STILL YOUNG...', 160, 108, '7', { a: 'c' });
    D.spr('rk_cheer', 152, 150);
    if (t > 120 && (t >> 4) & 1) D.text('NEXT ROUND - FASTER!', 160, 196, 'p', { a: 'c' });
  },
  // ---- save support ----
  snapshot() { return JSON.parse(JSON.stringify(this.S)); },
  restore(S) { this.S = S; this.L = Ph.level(STAGES[S.stage]); this.theme(STAGES[S.stage].theme); S.mode = 'intro'; S.t = 60; },
  canSave() { const m = this.S && this.S.mode; return m === 'play' || m === 'intro'; },
  playing() { const m = this.S && this.S.mode; return !!m && !['title', 'cast', 'scores'].includes(m); },
};
BB.add(G);
})();
