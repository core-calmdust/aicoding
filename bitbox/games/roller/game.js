/* ROLLER BLAZE — the game (BITBOX, YOKO 320×240). claude/bitbox-roller-spec.md.
   A side-scrolling skate run: keep your FLOW (grinds, tricks, kicks, jumps over the gang) and you go faster and score
   more. Tricks pay only when you land them. Modes: title → cast → BEST 10 (attract), select, intro, ready, play, miss,
   clear, continue, gameover, entry, ending. */
(function () {
'use strict';
const { D, IN, rng } = BB;
const Ph = window.RollerPhys, K = Ph.K, STAGES = window.RollerStages, GY = window.RollerGY;
BB.defSprites(window.RollerSprites);
const SW = 320, SH = 240, TOPH = 16, BOTY = 224, OP_END = 720;
const RECKEY = 'roller';
const SPIN = 22;                 // frames for one turn of a trick
const TRICK_PTS = [0, 500, 1200, 2500, 4000, 6000];
const IDLE_T = 90;               // frames going slow before FLOW drains
const CRUISE_FLOW = 0.03;        // FLOW per frame while holding top speed (one speed level in about 7 s)
const NAMES = { cone: 'CONE', punk: 'PUNK', bull: 'BULL', biker: 'BIKER', pot: 'POT' };

/* ---------------- backgrounds: four layers per theme, baked once ---------------- */
// sky (fixed), far (×0.12), mid (×0.3), near (×0.6). Far / mid / near are 512 px tiles that repeat.
const THEMES = {
  sunset: { sky: ['I', 'v', 'v', 'u', 'u', 't', 'o', 'n', 'n'], sun: [236, 124, 30, 'm', 'l', 1], stars: 1, far: 'city', farC: 'v', farWin: 'u', mid: 'city', midC: 'I', midEdge: 'v', midLit: 'n', midWinOff: '1', signs: ['p', 'x', 'm', 'B'], near: 'palm', walk: ['2', '3', '4'],
    road: '3', roadTop: '6', roadLine: '5', side: '2', rail: ['7', '8', '9'], block: 'kiosk' },
  harbor: { sky: ['I', 'H', 'v', 'u', 'o', 'n', 'n', 'm'], sun: [70, 132, 22, 'n', 'm', 1], far: 'cranes', mid: 'containers', near: 'lamps', sea: true,
    road: '9', roadTop: '8', roadLine: 'E', side: '2', rail: ['7', '8', '9'], block: 'container' },
  downtown: { sky: ['0', '1', '1', 'I', 'I', 'H', 'H', '2'], sun: [262, 46, 13, '6', 'D', 0], stars: 2, far: 'city', farC: '2', farWin: '4', mid: 'city', midC: '1', midEdge: '2', midLit: 'l', midWinOff: '2', signs: ['p', 'x', 'B', 't'], near: 'tanks', walk: ['2', '3', '4'],
    road: '2', roadTop: '4', roadLine: '3', side: '1', rail: ['6', '5', '4'], block: 'roof' },
  highway: { sky: ['0', '1', 'I', 'I', 'H', 'H', 'v', 'u'], stars: 2, far: 'lights', farC: 'I', mid: 'hills', midC: '1', near: 'hwlamps', walk: ['9', '8', '7'],
    road: '2', roadTop: '9', roadLine: 'D', side: '1', rail: ['7', '8', '9'], block: 'kiosk' },
  neon: { sky: ['0', '1', '1', 'I', 'H', 'v', 'v', 'u'], stars: 1, far: 'city', farC: 'I', farWin: 'v', mid: 'neon', midC: '1', midEdge: 'H', signs: ['p', 'x', 'B', 'm', 't', 'w'], near: 'arches', walk: ['1', '2', 'H'],
    road: '2', roadTop: 'w', roadLine: 'u', side: '1', rail: ['B', 'C', 'i'], block: 'kiosk' },
};
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function srand(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; let t = Math.imul(s ^ (s >>> 12), 0x297a2d39); t ^= t >>> 15; return (t >>> 0) / 4294967296; }; }
// a neon sign: a dark board with a tube border and a line of light inside
function neonSign(x, y, w, h, c) { D.rect(x, y, w, h, '1'); D.frame(x, y, w, h, c); D.rect(x + 3, y + (h >> 1), w - 6, 1, c); if (w > 14) D.rect(x + 3, y + 2, 2, h - 4, c); }
function bakeTheme(name) {
  const T = THEMES[name], out = {};
  // sky: bands with a dithered seam between them; the sun (striped, sinking) or the moon
  const sky = mkCanvas(SW, BOTY); let prev = D.use(sky.getContext('2d'));
  const bh = Math.ceil(170 / T.sky.length);
  T.sky.forEach((c, i) => { D.rect(0, i * bh, SW, bh, c); if (i) for (let x = 0; x < SW; x += 2) D.px(x + (i & 1), i * bh - 1, c); });
  D.rect(0, 170, SW, BOTY - 170, T.sky[T.sky.length - 1]);
  const r0 = srand(name.length * 5 + 1);
  if (T.stars) for (let i = 0; i < 40 * T.stars; i++) { const y = r0() * 90 + 4; D.px(r0() * SW, y, r0() > 0.7 ? '7' : y < 40 ? '5' : '4'); }
  if (T.sun) { const [sx, sy, r, c1, c2, striped] = T.sun, g = D.g; g.fillStyle = BB.PAL[c1]; g.beginPath(); g.arc(sx, sy, r, 0, 7); g.fill(); g.fillStyle = BB.PAL[c2]; g.beginPath(); g.arc(sx - 3, sy - 3, r - (striped ? 7 : 3), 0, 7); g.fill();
    if (striped) for (let k = 0; k < 5; k++) { const y = sy + 4 + k * 5; D.rect(sx - r, y, r * 2, 1 + (k >> 1), T.sky[Math.min(T.sky.length - 1, Math.floor(y / bh))]); }
    else { g.fillStyle = BB.PAL['E']; for (const [dx, dy, rr] of [[-4, 2, 2], [3, -3, 1.5], [2, 4, 1]]) { g.beginPath(); g.arc(sx + dx, sy + dy, rr, 0, 7); g.fill(); } } }
  D.use(prev); out.sky = sky;
  // far layer (×0.12)
  const far = mkCanvas(512, BOTY); prev = D.use(far.getContext('2d')); const r1 = srand(name.length * 31 + 3);
  if (T.far === 'cranes') {
    for (let x = 20; x < 512; x += 128) { const h = 70 + r1() * 30; D.rect(x, 178 - h, 6, h, 'H'); D.rect(x - 30, 178 - h, 90, 5, 'H'); D.rect(x + 40, 178 - h + 5, 2, 40, 'H'); D.rect(x + 34, 178 - h + 45, 14, 8, 'H'); for (let k = 0; k < h; k += 8) D.rect(x + 1, 178 - h + k, 4, 1, 'v'); D.px(x + 2, 178 - h - 2, 'p'); }
  } else if (T.far === 'lights') {
    // the city across the bay at night: low dark blocks and many small lights
    for (let x = 0; x < 512;) { const w = 14 + (r1() * 20 | 0), h = 16 + (r1() * 40 | 0); D.rect(x, 176 - h, w, h, T.farC); for (let k = 0; k < w * h / 30; k++) D.px(x + 1 + r1() * (w - 2), 178 - h + r1() * (h - 4), r1() > 0.5 ? 'n' : 'l'); x += w; }
    for (let i = 0; i < 6; i++) { const x = r1() * 512; D.rect(x, 120, 1, 56, '1'); D.px(x, 119, (i & 1) ? 'p' : 'q'); }
  } else {
    for (let x = 0; x < 512;) { const w = 18 + (r1() * 26 | 0), h = 46 + (r1() * 70 | 0); D.rect(x, 186 - h, w, h, T.farC); for (let y = 190 - h; y < 180; y += 6) for (let wx = x + 3; wx < x + w - 3; wx += 5) if (r1() > 0.8) D.px(wx, y, T.farWin); if (r1() > 0.7) { D.rect(x + (w >> 1), 186 - h - 8, 1, 8, T.farC); if (r1() > 0.4) D.px(x + (w >> 1), 186 - h - 9, 'p'); } x += w + (r1() * 4 | 0); }
  }
  D.use(prev); out.far = far;
  // mid layer (×0.3)
  const mid = mkCanvas(512, BOTY); prev = D.use(mid.getContext('2d')); const r2 = srand(name.length * 77 + 11);
  if (T.mid === 'containers') {
    D.rect(0, 178, 512, 46, 'A');
    for (let x = 0; x < 512; x += 3) if (r2() > 0.6) D.rect(x, 180 + (r2() * 40 | 0), 4 + (r2() * 6 | 0), 1, r2() > 0.5 ? 'z' : 'y');
    for (let x = 8; x < 512;) { const w = 40 + (r2() * 20 | 0), st = 1 + (r2() * 3 | 0); for (let k = 0; k < st; k++) { const c = 'qAiod'[(r2() * 5) | 0], y = 178 - (k + 1) * 14; D.rect(x + k * 3, y, w, 13, c); for (let sx = x + k * 3 + 2; sx < x + k * 3 + w - 2; sx += 3) D.rect(sx, y + 2, 1, 9, '1'); D.rect(x + k * 3, y, w, 1, '8'); } x += w + 14 + (r2() * 30 | 0); }
  } else if (T.mid === 'hills') {
    // dark hills and the lit ribbon of the other carriageway
    for (let x = 0; x < 512; x++) { const h = 30 + Math.sin(x / 41) * 10 + Math.sin(x / 13) * 4; D.rect(x, 188 - h, 1, h, T.midC); }
    D.rect(0, 176, 512, 3, '2'); for (let x = 0; x < 512; x += 12) { D.px(x, 177, (x / 12) & 1 ? 'q' : 'l'); }
  } else if (T.mid === 'neon') {
    // arcade storefronts: dark fronts, big neon signs, lit doorways
    for (let x = 0; x < 512;) { const w = 50 + (r2() * 30 | 0), h = 60 + (r2() * 40 | 0); D.rect(x, 188 - h, w, h, T.midC); D.rect(x, 188 - h, w, 1, T.midEdge);
      const c = T.signs[(r2() * T.signs.length) | 0], c2 = T.signs[(r2() * T.signs.length) | 0];
      neonSign(x + 5, 188 - h + 6, w - 10, 14, c); neonSign(x + 8, 188 - h + 26, 12, 22, c2);
      D.rect(x + w - 22, 166, 14, 22, '2'); D.rect(x + w - 20, 168, 10, 20, (r2() > 0.5 ? 'm' : 'x')); D.rect(x + w - 20, 168, 10, 1, '7');
      for (let k = 0; k < 4; k++) D.px(x + 26 + k * 5, 188 - h + 34, c);
      x += w + 4 + (r2() * 8 | 0); }
  } else {
    for (let x = 0; x < 512;) { const w = 30 + (r2() * 34 | 0), h = 30 + (r2() * 44 | 0); D.rect(x, 188 - h, w, h, T.midC); D.rect(x, 188 - h, w, 1, T.midEdge);
      for (let y = 194 - h; y < 182; y += 8) for (let wx = x + 4; wx < x + w - 4; wx += 7) { const q = r2(); D.rect(wx, y, 3, 4, q > 0.86 ? T.midLit : q > 0.5 ? T.midWinOff : T.midC); }
      if (r2() > 0.4) { const c = T.signs[(r2() * T.signs.length) | 0], sw = Math.min(w - 8, 22); neonSign(x + 4, 188 - h + 6, sw, 7, c); }
      x += w + 2 + (r2() * 10 | 0); }
  }
  D.use(prev); out.mid = mid;
  // near layer (×0.6): what stands along the sidewalk
  const near = mkCanvas(512, BOTY); prev = D.use(near.getContext('2d')); const r3 = srand(name.length * 13 + 5);
  if (T.walk) { const [w0, w1, w2] = T.walk; D.rect(0, 188, 512, 12, w0); D.rect(0, 188, 512, 1, w2); for (let x = 0; x < 512; x += 16) D.rect(x, 189, 1, 11, w1); D.rect(0, 194, 512, 1, w1); }
  const lamp = (x, top, c) => { D.rect(x, top, 2, 196 - top, '1'); D.rect(x - 6, top - 2, 10, 3, '1'); D.rect(x - 6, top + 1, 4, 2, c); };
  if (T.near === 'palm') {
    for (let x = 40; x < 512; x += 120 + (r3() * 60 | 0)) {
      for (let y = 196; y > 110; y -= 1) D.rect(x + Math.round(Math.sin((196 - y) / 40) * 6), y, 3, 1, '1');
      const tx = x + Math.round(Math.sin(86 / 40) * 6) + 1, ty = 110;
      for (const [dx, dy, l] of [[-1, 0, 18], [1, 0, 18], [-1, 0.5, 14], [1, 0.5, 14], [-0.4, -0.6, 10], [0.5, -0.5, 10]]) for (let k = 0; k < l; k++) { const px = tx + dx * k, py = ty + dy * k + (k * k) / 28; D.rect(px, py, 2, 2, '1'); if (k % 3 === 0) D.rect(px, py + 2, 1, 2, '1'); }
    }
    for (let x = 100; x < 512; x += 256) lamp(x, 140, 'l');
  } else if (T.near === 'tanks') {
    // rooftop water tanks and antennas against the sky
    for (let x = 30; x < 512; x += 150 + (r3() * 60 | 0)) { D.rect(x, 150, 24, 22, '0'); D.rect(x - 2, 148, 28, 3, '0'); D.rect(x + 2, 172, 2, 16, '0'); D.rect(x + 20, 172, 2, 16, '0'); D.rect(x + 2, 178, 20, 1, '0'); D.rect(x + 50, 120, 1, 68, '0'); D.rect(x + 44, 130, 13, 1, '0'); D.rect(x + 46, 140, 9, 1, '0'); D.px(x + 50, 119, 'p'); }
  } else if (T.near === 'hwlamps') {
    for (let x = 30; x < 512; x += 128) { D.rect(x, 120, 2, 76, '1'); D.rect(x, 120, 14, 2, '1'); D.rect(x + 10, 122, 6, 2, 'n'); }
  } else if (T.near === 'arches') {
    for (let x = 60; x < 512; x += 256) { for (let k = 0; k < 60; k++) { const a = k / 59 * Math.PI; D.px(x + 40 - Math.cos(a) * 40, 150 - Math.sin(a) * 30, k % 6 < 3 ? 'p' : 'm'); } D.rect(x - 1, 150, 2, 46, '1'); D.rect(x + 79, 150, 2, 46, '1'); }
  } else {
    for (let x = 60; x < 512; x += 170) lamp(x, 130, 'l');
  }
  D.use(prev); out.near = near;
  return out;
}

/* ---------------- the game ---------------- */
const G = {
  id: 'roller', name: 'ROLLER BLAZE', screen: 'yoko', w: SW, h: SH, color: '#ff7aa8',
  music: window.RollerMusic,
  get cab() { return window.ROLLER_CAB || null; },   // cab/cabinet.js loads after this file
  resumeSong(S) { return STAGES[S.stage].music; },
  saveLabel(S) { return 'STAGE ' + (S.stage + 1) + (S.round > 1 ? ' / ROUND ' + S.round : ''); },
  padLabels: { a: 'jump', b: 'rbTrick' },
  howKeys(touch) {
    return touch ? [['✚', 'rbMove'], ['A', 'rbJump'], ['B', 'rbB'], ['↓', 'rbDuck']]
      : [['← →', 'rbMove'], ['Z / Space', 'rbJump'], ['X / Shift', 'rbB'], ['↓', 'rbDuck']];
  },
  i18n: window.RollerI18n,
  noPause: ['entry', 'select', 'continue', 'opening'],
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
  // the DEBUG MENU (js/debug.js, F3 in a build still being made): any stage, any round; the ending
  dbg: {
    stages() { return STAGES.map(s => s.name); }, rounds: 9, hold: { lives: 'lives', time: 'time' },
    jump(i, o) { const S = this.S; S.stage = i; if (o.round) S.round = o.round; this.loadStage(true); },
    invOf(S) { return S; },
    extra: [{ l: 'ENDING', run(o) { this.newGame(o.mode); const S = this.S; S.stage = STAGES.length - 1; this.loadStage(true); S.mode = 'ending'; S.t = 0; Chip.stop(); Chip.play('ending'); } }],
  },
  newGame(gm) {
    gm = gm === 'arcade' ? gm : 'normal';
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    this.S = { mode: 'intro', t: 0, stage: 0, round: 1, score: 0, lives: 3, nextLife: 30000, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm, cont: gm === 'arcade' ? 0 : this.contStock(), conts: 0, tapes: 0, frame: 0 }; BB.dipRun(this.S, this.id);   // the operator's DIP settings (core.js)
    this.loadStage(true); this.S.mode = 'opening'; this.S.t = 0; Chip.stop(); Chip.play('title');
  },
  // fresh: a new stage (the letters and the time start again); otherwise back to the last checkpoint after a miss
  loadStage(fresh) {
    const S = this.S, def = this.def();
    this.L = Ph.level(def);
    if (fresh) { S.check = 0; S.letters = ''; S.time = def.time * 60; S.taken = {}; S.stageF = S.frame; }
    S.P = Ph.spawn(S.check + 40, this.L); S.P.vx = 0;
    Object.assign(S, { boss: null, hp: 3, helmet: S.helmet && !fresh ? S.helmet : 0, flow: 0, idle: 0, spin: 0, spinQ: 0, turns: 0, kick: 0, kcd: 0, hurt: 0, inv: 0, duck: false, act: [], next: 0, fx: [], pops: [], cam: Math.max(-200, S.check - 60), warn: [], shake: 0, grindT: 0, trickT: 0 });
    // spawn index: skip what lies behind the checkpoint
    while (S.next < def.obj.length && def.obj[S.next].x < S.cam + 40) S.next++;
    S.mode = 'intro'; S.t = 0;
    this.theme(def.theme);
  },
  theme(n) { if (this.bgName !== n) { this.bg = bakeTheme(n); this.bgName = n; } },
  spd() { return (1 + (this.S.round - 1) * 0.12) * BB.rk(this.S, 0.06); },   // (× the DIP rank, core.js BB.rk)
  lv() { return Math.min(7, Math.floor(this.S.flow / 12.5)); },
  mult() { return this.lv() + 1; },
  pop(x, y, n, c, t, fix) { const S = this.S; for (const q of S.pops) if (q.t > 24 && Math.abs(q.x - x) < 40 && Math.abs(q.y - y) < 9) y = q.y - 9; S.pops.push({ x, y, t: t || 40, n, c, fix }); },
  addScore(n, x, y, c, raw) {
    const S = this.S, v = raw ? n : n * this.mult();
    S.score += v;
    if (S.score >= S.nextLife * BB.ext(S)) { S.lives++; S.nextLife += S.nextLife < 100000 ? 70000 : 100000; Chip.sfx('oneup'); this.pop(S.P.x, S.P.y - 40, '1UP!', 'C', 70); }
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
    if (S.mode === 'opening') return this.stepOpening();
    S.frame++;
    if (S.mode === 'intro') { if (S.t === 1) Chip.play('start'); if (S.t > 130) { S.mode = 'play'; S.t = 0; Chip.play(this.def().music); } this.camStep(); return; }
    if (S.mode === 'miss') return this.stepMiss();
    if (S.mode === 'play' && S.stop > 0) { S.stop--; return; }   // hit-stop: the world holds still for a beat on a big hit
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
    // FLOW: holding your top speed keeps building it (slowly; the moves build it fast); it drains only when you slow down
    if (P.on === 'ground' && !S.kick) {
      const top = Ph.top(this.lv()) * this.spd();
      if (P.vx >= top * 0.92 && IN.h('r')) { S.idle = 0; if (S.flow < 100) this.addFlow(CRUISE_FLOW); }
      else if (P.vx < top * 0.6) { S.idle++; if (S.idle > IDLE_T) S.flow = Math.max(0, S.flow - 0.2); }
    }
    if (S.hurt) S.hurt--; if (S.inv) S.inv--;
    // time
    if (S.time > 0 && S.boss == null) { S.time--; if (S.time <= 15 * 60 && S.time % 60 === 0) Chip.sfx('tick'); if (S.time === 15 * 60) { Chip.sfx('warn'); this.pop(P.x, 90, 'HURRY UP!', 'p', 90, 1); } if (S.time === 0) return this.miss(false); }
    this.camStep();
    this.spawnObjects();
    this.stepActors();
    this.stepFx();
    // the stage is done when you pass the goal
    const goal = def.obj.find(o => o.k === 'goal') || S.act.find(a => a.k === 'goal');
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
  // the opening (bitbox-spec §2): three short scenes, OP_END frames in all; A / START skips to the stage card
  stepOpening() {
    const S = this.S, t = S.t;
    if (t === 92 || t === 116) Chip.sfx('spin'); if (t === 128) Chip.sfx('land');
    if (t === 250) Chip.sfx('warn'); if (t === 300) Chip.sfx('horn'); if (t === 372) Chip.sfx('smack'); if (t === 430) Chip.sfx('wipe');
    if (t === 610) Chip.sfx('lvup'); if (t === 660) Chip.sfx('ramp');
    if (t > OP_END || (t > 20 && (IN.p('a') || IN.p('st')))) { Chip.stop(); S.mode = 'intro'; S.t = 0; }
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
      if (o.k === 'car') { a.v = (o.v || 1.4) * this.spd(); a.c = 'qAiozw'[id % 6]; a.y = Ph.ground(this.L, o.x); this.carPlat(a); }
      if (o.k === 'baron') { a.st = 'wait'; a.hp = 5 + Math.min(3, S.round - 1); a.cd = 120; }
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
        case 'car': {
          a.x += a.v; const pl = this.L.plat[a.pi]; pl.x0 = a.x - 20; pl.x1 = a.x + 20; pl.y = a.y - 17;
          if (P.on === 'ground' && P.sup === a.pi) { P.x += a.v; if (!a.rode) { a.rode = 1; this.addScore(200, a.x, a.y - 30, '6'); this.addFlow(4); } }
          else if (hit(pb, { x0: a.x - 24, x1: a.x + 24, y0: a.y - 15, y1: a.y }) && !S.inv) { this.damage(); P.x = Math.min(P.x, a.x - 30); P.vx = Math.min(P.vx, a.v * 0.5); }
          if (a.x > S.cam + SW + 120) { a.st = 'gone'; pl.x0 = pl.x1 = -1e6; }
          continue;
        }
        case 'potman': {
          // leans out and drops his pot so that it would land where she is heading; the shadow shows where
          const lead = 30 * Math.max(1.2, P.vx);
          if (!a.drop && a.x - P.x < lead + 40 && a.x > P.x) { a.drop = 1; a.t = 0; S.act.push({ id: -1, k: 'pot', x: a.x, y: a.y + 4, vy: 0, vx: 0, t: 0, st: 'fall' }); Chip.sfx('whistle'); }
          continue;
        }
        case 'pot': {
          if (a.st === 'fall') {
            a.vy = Math.min(5, a.vy + 0.2); a.y += a.vy; a.x += a.vx;
            if ((kickBox && hit(kickBox, box)) || (spinBox && hit(spinBox, box))) { this.knock(a, 500, 4); continue; }
            if (hit(pb, box) && !S.inv) { this.damage(); this.shatter(a); continue; }
            const gy = Ph.ground(this.L, a.x); if (a.y >= gy) { a.y = gy; this.shatter(a); }
          }
          continue;
        }
        case 'drum': {
          if (a.st === 'back') {   // kicked back at BARON
            a.vy += 0.15; a.x += a.vx; a.y += a.vy; a.rot = (a.rot || 0) + 0.4;
            const bz = S.act.find(b => b.k === 'baron' && b.st !== 'gone');
            if (bz && bz.st !== 'down' && hit(box, this.box(bz))) { a.st = 'gone'; this.hitBaron(bz); }
            if (a.y > 260 || a.x > S.cam + SW + 40) a.st = 'gone';
            continue;
          }
          a.x += a.vx; a.rot = (a.rot || 0) - 0.25; const gy = Ph.ground(this.L, a.x); if (a.y < gy) { a.vy += 0.3; a.y = Math.min(gy, a.y + a.vy); } else a.y = gy;
          if ((kickBox && hit(kickBox, box)) || (spinBox && hit(spinBox, box))) { a.st = 'back'; a.vx = 5.5 + P.vx * 0.5; a.vy = -3.2; this.addScore(300, a.x, a.y - 20, 'm'); this.addFlow(5); Chip.sfx('smack'); this.stars(a.x, a.y - 6); continue; }
          const rel = Math.sign(P.x - a.x);
          if (a.rel && rel !== a.rel && air && !a.over) { a.over = 1; this.addScore(200, a.x, a.y - 20, '6'); this.addFlow(4); Chip.sfx('over'); }
          a.rel = rel;
          if (hit(pb, box) && !S.inv) { this.damage(); a.st = 'ko'; a.vx = 2; a.vy = -3; }
          if (a.x < S.cam - 40) a.st = 'gone';
          continue;
        }
        case 'baron': this.stepBaron(a, pb, hit); continue;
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
      case 'drum': return { x0: a.x - 5, x1: a.x + 5, y0: a.y - 11, y1: a.y };
      case 'baron': return { x0: a.x - 20, x1: a.x + 22, y0: a.y - 30, y1: a.y };
      default: return { x0: a.x - 6, x1: a.x + 6, y0: a.y - 16, y1: a.y };
    }
  },
  // a car's roof is a one-way platform that moves with it (its index in L.plat stays; a gone car's is moved away)
  carPlat(a) { const L = this.L; a.pi = L.plat.length; L.plat.push({ k: 'plat', x0: a.x - 20, x1: a.x + 20, y: a.y - 17, car: 1 }); },
  knock(a, pts, up) {
    const S = this.S;
    a.st = 'ko'; a.vx = S.P.vx + 2.5; a.vy = -up; a.rot = 0; if (a.k !== 'cone') S.stop = 4;
    this.addScore(pts, a.x, a.y - 24, 'm'); this.addFlow(5); S.idle = 0;
    Chip.sfx(a.k === 'cone' ? 'cone' : 'smack'); this.stars(a.x, a.y - 10);
    if (a.k !== 'cone') S.shake = 3;
  },
  shatter(a) { a.st = 'gone'; Chip.sfx('crash'); for (let i = 0; i < 8; i++) this.S.fx.push({ k: 'shard', x: a.x, y: a.y - 3, vx: (i - 3.5) * 0.5, vy: -1.5 - (i % 3) * 0.5, t: 24 }); },
  // BARON: rides ahead of her (a little right of centre), rolls oil drums back; kick a drum back into him. From the third hit
  // he also brakes hard to ram her (his brake light flashes for a second first): jump over the trike.
  stepBaron(a, pb, hit) {
    const S = this.S, P = S.P, L = this.L;
    if (a.st === 'wait') { if (P.x > a.x - 120) { a.st = 'enter'; a.t = 0; a.x = S.cam - 60; a.y = Ph.ground(L, a.x + 60); Chip.stop(); Chip.sfx('horn'); S.boss = a.id; this.pop(S.cam + 160, 70, 'BARON!', 'p', 120, 1); } return; }
    const home = S.cam + 236 + Math.sin(S.frame / 40) * 10;
    a.y = Ph.ground(L, a.x);
    if (a.st === 'enter') { a.x += Math.max(P.vx + 3, 4); if (a.x >= home) { a.st = 'ride'; a.t = 0; Chip.play('boss'); } if (S.frame % 3 === 0) this.smoke(a.x - 22, a.y - 6); return; }
    if (a.st === 'down') { a.vy += 0.25; a.y = a.y0 + (a.dy = (a.dy || 0) + a.vy); a.x += 2.5; a.rot = (a.rot || 0) + 0.12; if (a.t % 6 === 0) this.boom(a.x + (a.t % 18) - 9, a.y - 20 + (a.t % 12)); if (a.t > 120) { a.st = 'gone'; S.boss = null; S.act.push({ id: -2, k: 'goal', x: P.x + 260, y: Ph.ground(L, P.x + 260), t: 0, st: 'idle' }); Chip.play('st5'); } return; }
    if (a.flash) a.flash--;
    if (a.st === 'ride') {
      a.x += (home - a.x) * 0.08;
      if (S.frame % 4 === 0) this.smoke(a.x - 22, a.y - 6);
      a.cd--;
      if (a.cd <= 0) {
        if (a.hits >= 3 && a.t > 200 && Math.random() < 0.4) { a.st = 'brake'; a.t = 0; Chip.sfx('warn'); }
        else { S.act.push({ id: -3, k: 'drum', x: a.x - 20, y: a.y - 18, vx: -1.2 - (a.hits || 0) * 0.15, vy: -1, t: 0, st: 'roll' }); Chip.sfx('throw'); a.cd = Math.max(60, 120 - (a.hits || 0) * 12) + ((S.frame * 7) % 40); }
      }
    } else if (a.st === 'brake') {
      if (a.t < 60) a.x += (home - a.x) * 0.08;               // brake light flashing: get ready
      else if (a.t < 120) a.x -= Math.max(2.5, P.vx + 2.5);     // ramming backwards past her
      else { a.x += (home - a.x) * 0.06; if (Math.abs(home - a.x) < 4) { a.st = 'ride'; a.cd = 90; } }
      if (a.t === 60) Chip.sfx('screech');
      if (a.t >= 60 && !a.over && Math.sign(P.x - a.x) > 0 && P.on === 'air') { a.over = 1; this.addScore(1000, a.x, a.y - 40, 'm'); this.addFlow(8); Chip.sfx('over'); }
      if (a.t === 1) a.over = 0;
    }
    if (hit(pb, this.box(a)) && !S.inv) { this.damage(); P.vx = Math.max(0, P.vx - 1); }
  },
  hitBaron(a) {
    const S = this.S;
    a.hits = (a.hits || 0) + 1; a.flash = 30; S.shake = 8; S.stop = 7; Chip.sfx('bossHit'); this.stars(a.x, a.y - 20); this.addScore(2000, a.x, a.y - 40, 'm');
    if (a.hits >= a.hp) { a.st = 'down'; a.t = 0; a.vy = -4; a.y0 = a.y; a.dy = 0; Chip.stop(); Chip.sfx('bossDown'); this.addScore(20000, a.x, a.y - 52, 'p', true); this.pop(S.cam + 160, 80, 'BARON DOWN!', 'm', 150, 1); }
  },
  boom(x, y) { for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2; this.S.fx.push({ k: 'boom', x, y, vx: Math.cos(t) * 1.2, vy: Math.sin(t) * 1.2 - 0.5, t: 18 }); } },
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
      if (S.cs === 0) { S.cont--; S.conts++; S.lives = S.lv0 || 3; S.score = 0; S.nextLife = 30000; S.cs = null; Chip.sfx('coin'); this.respawn(); return; }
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
    if (BBSel.entryTick(S)) this.commitEntry();   // 20 s, then the name as it stands (js/modesel.js)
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
    if (S.mode === 'opening') return this.drawOpening();
    this.drawWorld(ctx);
    this.drawHud();
    this.drawBossBar();
    if (S.mode === 'intro') this.drawIntro();
    if (S.mode === 'clear') this.drawClear();
    if (S.mode === 'gameover') this.drawOver();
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
    this.drawPits(x0, x1, th);
    for (const s of L.solid) { if (s.x1 < x0 || s.x0 > x1) continue; this.drawSolid(s, th, s.y === GY || s.y > GY - 16); }
    this.drawPitEdges(x0, x1);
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
      else if (f.k === 'shard') { f.vy += 0.2; D.rect(f.x, f.y, 2, 2, f.t & 4 ? 'o' : 'd'); }
      else if (f.k === 'boom') D.rect(f.x - 1, f.y - 1, 3, 3, f.t > 12 ? '7' : f.t > 6 ? 'm' : 'o');
      else if (f.k === 'smoke') { D.g.globalAlpha = f.t / 40; D.rect(f.x - 2, f.y - 2, 4 + (26 - f.t) / 6, 4, '8'); D.g.globalAlpha = 1; }
    }
    for (const p of S.pops) D.text(p.n, p.fix ? cam + 160 : p.x, p.y - 8, p.c, { a: 'c' });
    ctx.restore();
    // speed lines once the FLOW is high: thin streaks rushing past, more and longer the faster you go
    { const lv = this.lv(); if (lv >= 3 && S.mode === 'play' && S.P.vx > 2) { const n = (lv - 2) * 3, f = S.frame;
      for (let i = 0; i < n; i++) { const y = 40 + ((i * 53 + 17) % 150), sp = 6 + (i % 3) * 3, len = 10 + lv * 3 + (i % 4) * 4, x = SW - ((f * sp + i * 97) % (SW + 60)); D.rect(x, y, len, 1, i % 3 ? '6' : '7'); } } }
    // bikers' warning at the left edge
    for (const a of S.act) if (a.k === 'biker' && a.st === 'warn' && (a.t >> 3) & 1) { D.rect(2, 150, 18, 30, 'p'); D.frame(2, 150, 18, 30, '7'); D.text('!', 8, 158, '7', { s: 2, sh: false }); D.text('<', 6, 182, 'p'); }
  },
  // the gaps in the road: a dark drop (water at the harbour), so a pit reads as a pit and not as more city
  pits(x0, x1) {
    const L = this.L, out = []; let a = null;
    for (let x = x0; x <= x1; x += 2) { const open = !isFinite(Ph.ground(L, x)); if (open && a == null) a = x; if ((!open || x + 2 > x1) && a != null) { out.push([a, open ? x1 : x]); a = null; } }
    // each gap with the top of its drop: the lower of the two edges (a road, or the roofs either side of an alley)
    return out.map(([a, b]) => { const l = Ph.ground(L, a - 3), r = Ph.ground(L, b + 1); return [a, b, Math.max(isFinite(l) ? l : 0, isFinite(r) ? r : 0) || GY]; });
  },
  drawPits(x0, x1, th) {
    const sea = this.def().theme === 'harbor', f = this.S.frame;
    for (const [a, b, top] of this.pits(x0, x1)) {
      const w = b - a;
      if (top < GY - 16) {   // an alley between rooftops: the walls fall away into the dark
        D.rect(a, top + 6, w, BOTY - top - 6, '1'); D.rect(a, top + 30, w, BOTY - top - 30, '0');
        for (let y = top + 8; y < top + 30; y += 2) D.rect(a, y, w, 1, '0');
        continue;
      }
      D.rect(a, top, w, BOTY - top, '0'); D.rect(a, top + 2, w, 3, '1');
      if (sea) { D.rect(a, top + 14, w, BOTY - top - 14, 'A'); for (let x = a; x < b; x += 2) { const y = top + 14 + ((((x >> 2) + (f >> 3)) & 3) === 0 ? -1 : 0); D.px(x, y, 'y'); } }
      else { for (let x = a + 2; x < b - 2; x += 6) D.px(x, top + 10 + ((x * 7) % 9), '2'); }
    }
  },
  // hazard stripes on the road where it ends at a pit, and a warning cone painted on the last metres
  drawPitEdges(x0, x1) {
    for (const [a, b] of this.pits(x0, x1)) {
      for (const [x, dir] of [[a, -1], [b, 1]]) {
        const gy = Ph.ground(this.L, x + dir * 2); if (!isFinite(gy) || gy < GY - 16) continue;
        for (let i = 0; i < 16; i += 4) D.rect(dir < 0 ? x - 16 + i : x + i, gy, 2, 2, 'm');
        D.rect(dir < 0 ? x - 1 : x, gy, 1, BOTY - gy, '1');
      }
    }
  },
  drawSolid(s, th, road) {
    const y = s.y, x0 = s.x0, w = s.x1 - s.x0;
    if (road) {
      D.rect(x0, y, w, BOTY - y, th.road); D.rect(x0, y, w, 2, th.roadTop); D.rect(x0, y + 2, w, 1, th.side);
      const c = this.S.cam; for (let x = Math.max(x0, Math.floor(c / 40) * 40); x < Math.min(s.x1, c + SW + 40); x += 40) D.rect(x, y + 12, 20, 2, th.roadLine);
      D.rect(x0, y, 1, BOTY - y, '1'); D.rect(s.x1 - 1, y, 1, BOTY - y, '1');
    } else if (th.block === 'roof') {
      // a rooftop: the parapet, then the face of the building down past the bottom with its lit windows
      D.rect(x0, y, w, BOTY - y, '2'); D.rect(x0, y, w, 3, '8'); D.rect(x0, y + 3, w, 1, '9'); D.rect(x0, y + 4, w, 1, '1');
      const r = srand(x0); for (let wy = y + 10; wy < BOTY - 4; wy += 10) for (let wx = x0 + 6; wx < s.x1 - 8; wx += 12) { const q = r(); D.rect(wx, wy, 5, 6, q > 0.7 ? 'l' : q > 0.55 ? 'n' : '1'); }
      D.rect(x0, y, 1, BOTY - y, '1'); D.rect(s.x1 - 1, y, 1, BOTY - y, '1');
    } else if (th.block === 'container') {
      D.rect(x0, y, w, BOTY - y, 'q'); D.rect(x0, y, w, 2, 's');
      for (let x = x0 + 3; x < s.x1 - 2; x += 4) D.rect(x, y + 4, 1, BOTY - y - 8, 'r');
      D.frame(x0, y, w, BOTY - y + 1, '1');
    } else {
      // a kiosk / planter: a lit counter with a striped awning on top
      D.rect(x0, y, w, BOTY - y, '4'); D.rect(x0, y, w, 2, '6');
      for (let x = x0; x < s.x1; x += 8) D.rect(x, y + 2, 4, 5, (x - x0) & 8 ? '7' : 'p');
      D.rect(x0 + 4, y + 10, w - 8, Math.max(0, GY - y - 14), '1'); D.rect(x0 + 6, y + 12, w - 12, Math.max(0, GY - y - 18), 'm');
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
      case 'potman': {   // his balcony on the face of a building, then the man (leaning out once he has dropped it)
        const bx = a.x - 22, by = a.y - 34;
        D.rect(bx - 6, by - 20, 56, 64, '1'); D.rect(bx - 4, by - 18, 52, 60, '2'); D.rect(bx + 6, by - 12, 32, 30, a.drop ? 'n' : 'l'); D.rect(bx + 21, by - 12, 2, 30, '2');
        D.spr(a.drop && a.t < 30 ? 'potman1' : 'potman0', a.x - 8, a.y - 13);
        if (!a.drop) D.spr('pot', a.x + 2, a.y - 10);
        D.rect(bx - 2, a.y - 4, 48, 2, '9'); for (let x = bx; x < bx + 46; x += 5) D.rect(x, a.y - 4, 1, 10, '9'); D.rect(bx - 2, a.y + 6, 48, 3, '8'); return;
      }
      case 'pot': { if (a.st === 'fall') { const gy = Ph.ground(this.L, a.x), k = Math.max(0, 1 - (gy - a.y) / 100); D.g.globalAlpha = 0.35 + k * 0.4; D.rect(a.x - 3 - k * 3, gy - 2, 6 + k * 6, 2, '0'); D.g.globalAlpha = 1; } D.spr('pot', a.x - 4, a.y - 8, { rot: a.st === 'ko' ? a.rot : 0 }); return; }
      case 'drum': D.spr('drum', a.x - 5, a.y - 12, { rot: a.rot || 0 }); return;
      case 'car': this.drawCar(a); return;
      case 'baron': if (a.st === 'wait') return; { const fl = a.flash && (a.flash >> 1) & 1; D.spr('baron' + f, a.x - 24, a.y - 32, { rot: a.st === 'down' ? a.rot : 0, tint: fl ? '7' : null }); if (a.st === 'brake' && a.t < 60 && (a.t >> 2) & 1) { D.rect(a.x - 24, a.y - 14, 4, 3, 'p'); D.rect(a.x - 25, a.y - 15, 6, 5, 'q'); } } return;
    }
  },
  // a car from the side (48×20): body colour varies, windows, wheels, lights
  drawCar(a) {
    const x = Math.round(a.x - 24), y = Math.round(a.y), c = a.c, f = (this.S.frame >> 2) & 1;
    D.rect(x, y - 15, 48, 10, '1'); D.rect(x + 1, y - 14, 46, 8, c); D.rect(x + 1, y - 14, 46, 1, '7');
    D.rect(x + 9, y - 21, 28, 7, '1'); D.rect(x + 10, y - 20, 26, 6, c); D.rect(x + 12, y - 19, 10, 4, 'x'); D.rect(x + 24, y - 19, 10, 4, 'x'); D.rect(x + 12, y - 19, 3, 1, '7');
    D.rect(x + 46, y - 12, 2, 3, 'l'); D.rect(x, y - 12, 2, 3, 'q');
    for (const wx of [x + 6, x + 34]) { D.rect(wx, y - 6, 8, 6, '0'); D.rect(wx + 2, y - 4, 4, 2, f ? '8' : '9'); }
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
  drawBossBar() {
    const S = this.S, a = S.boss != null && S.act.find(b => b.k === 'baron'); if (!a) return;
    D.rect(96, 18, 128, 10, '0'); D.text('BARON', 100, 19, 'p');
    for (let i = 0; i < a.hp; i++) D.rect(146 + i * 9, 20, 7, 6, i < a.hp - (a.hits || 0) ? 'p' : '2');
  },
  banner(txt, c, dy) { const w = D.tw(txt, 2) + 24; D.rect(160 - w / 2, 96 + (dy || 0), w, 26, '0'); D.frame(160 - w / 2, 96 + (dy || 0), w, 26, c); D.text(txt, 160, 102 + (dy || 0), c, { a: 'c', s: 2 }); },
  // the stage card (こあ 2026-12-11「STAGE1とかのUIをゲームのデザインに合わせて凝ったグラフィックに」): a synthwave strip wipes in
  // on a slant: a dusk sky, a striped sun sinking into a neon grid that runs at you, the stage number in slanted chrome
  // letters that skate in from the right trailing speed lines, the street's name in neon, then a big chrome GO!
  // that bounces up as the strip wipes away to the right
  drawIntro() {
    const S = this.S, t = S.t, C = BBCard, g = D.g, Y0 = 62, Y1 = 170, HZ = 136;
    const inK = C.out(C.k(t, 0, 12)), outK = C.inn(C.k(t, 112, 130));
    const sl = 40, xl = Math.round(-sl + (SW + sl * 2) * outK), xr = Math.round(-sl + (SW + sl * 2) * inK);   // the strip's left and right edges (slanted)
    if (xr <= xl - sl) return;
    g.save(); g.beginPath(); g.moveTo(xl + sl, Y0); g.lineTo(xr + sl, Y0); g.lineTo(xr, Y1); g.lineTo(xl, Y1); g.closePath(); g.clip();
    // the sky, banded with dithered steps
    const sky = ['I', 'H', 'v', 'u', 't', 'p', 'n'], bh = (HZ - Y0) / sky.length;
    for (let i = 0; i < sky.length; i++) { const y = Math.round(Y0 + i * bh); D.rect(0, y, SW, Math.ceil(bh), sky[i]); if (i + 1 < sky.length) C.dith(0, y + Math.ceil(bh) - 3, SW, 3, sky[i + 1], 6); }
    for (let i = 0; i < 18; i++) { const x = (i * 71 + S.stage * 23) % SW, y = Y0 + 3 + (i * 37) % 30; D.px(x, y, (t + i * 5) % 40 < 4 ? '7' : '5'); }
    // the sun: stripes cut out of its lower half
    const sx = 160, sy = HZ - 2, R = 38;
    for (let y = -R; y <= 0; y++) {
      const hw = Math.round(Math.sqrt(R * R - y * y)), yy = sy + y, gap = y > -16 && ((y + 16) % 6) < 1 + ((y + 16) / 6 | 0);
      if (gap) continue; D.rect(sx - hw, yy, hw * 2 + 1, 1, y < -26 ? 'l' : y < -14 ? 'm' : y < -6 ? 'n' : 'o');
    }
    // the grid floor running at you
    D.rect(0, HZ, SW, Y1 - HZ, '1'); D.rect(0, HZ, SW, 1, 't');
    for (let i = 0; i < 6; i++) { const z = ((i + (t % 12) / 12) / 6), y = Math.round(HZ + (Y1 - HZ) * z * z); D.rect(0, y, SW, 1, z > 0.3 ? 'u' : 'v'); }
    for (let i = -7; i <= 7; i++) { const x0 = 160 + i * 10, x1 = 160 + i * 64; for (let y = HZ; y < Y1; y += 1) { const k = (y - HZ) / (Y1 - HZ); D.px(x0 + (x1 - x0) * k, y, 'u'); } }
    D.rect(0, Y0, SW, 2, 'x'); D.rect(0, Y1 - 2, SW, 2, 't');
    // the stage number: chrome, slanted, skating in from the right with speed lines
    const sty = { s: 3, ital: 6, fill: ['D', '6', 'x', '4', 'H', 'u', 't'], hi: '7', ol: '1', ol2: 'x', sh: 'I', sd: 2 };
    if (S.round > 1) D.text('ROUND ' + S.round, 160, Y0 + 7, 'l', { a: 'c', sh: 'I' });
    const head = 'STAGE ' + C.num(S), by = Y0 + (S.round > 1 ? 18 : 14);
    C.big(head, 160, by, Object.assign(sty, { a: 'c', fx: i => {
      const k = C.out(C.k(t, 6 + i * 3, 20 + i * 3)); if (k <= 0) return { hide: 1 };
      const dx = (1 - k) * 260; if (dx > 2) for (let j = 0; j < 4; j++) D.rect(160 - 82 + i * 24 + dx + 22, by + 3 + j * 5, 20 + dx * 0.3, 1, j & 1 ? 'x' : '7');
      return { dx };
    } }));
    // the street's name in neon
    if (t > 34) {
      const k = C.k(t, 34, 44), flick = k < 1 && (t & 2);
      const nm = { s: 1, fill: ['7', 'l', 'l', 'l', 'l', 'm', 'm'], ol: 'q', ol2: 'I', a: 'c', sp: 1 };
      if (!flick) C.big(this.def().name, 160, by + 30, nm);
    }
    // GO!
    if (t >= 88) {
      const k = C.k(t, 88, 102), go = { s: 5, ital: 8, fill: ['7', 'l', 'm', 'm', 'n', 'o', 'q'], hi: '7', ol: '0', ol2: 'x', ow2: 1, sh: 'I', sd: 3, a: 'c' };
      const dy = (1 - C.bounce(k)) * 40; if ((t >> 2) & 1 || k < 1) C.big('GO!', 162, Y1 - 46 + dy, go);
    }
    // Rikka rolls in along the grid and pops a jump as GO! lands
    if (t > 40) {
      const k = C.out(C.k(t, 40, 76)), rx = Math.round(-24 + k * 64), jk = C.k(t, 92, 116), jy = Math.sin(jk * Math.PI) * 16;
      for (let j = 0; j < 3; j++) D.rect(rx - 18 - j * 7, Y1 - 22 + j * 5 - jy, 14 - j * 2, 1, j & 1 ? 'x' : 't');
      D.spr(jk > 0 && jk < 1 ? 'rk_jump' : t > 116 ? 'rk_cheer' : ((t >> 3) % 3 === 0 ? 'rk_skate1' : 'rk_skate0'), rx, Y1 - 28 - Math.round(jy));
    }
    g.restore();
    // the strip's neon edges
    for (const [x, c] of [[xl, 'x'], [xr, 't']]) if (x > -sl && x < SW + sl) for (let y = Y0; y < Y1; y++) { const xx = x + sl * (Y1 - y) / (Y1 - Y0); D.rect(xx - 1, y, 3, 1, c); }
  },


  // ---- the screens between streets (こあ 2026-12-12「コンティニューやゲームオーバーやクリアの画面をいい感じにデザインされた画面に」):
  // all synthwave like the stage card — a banded dusk sky, the striped sun, the neon grid, chrome italic letters, neon tubes
  // the dusk between Y0 and Y1 with the horizon at HZ: sky bands, stars, the sun (its centre sunk by `sink` px), the grid
  synth(Y0, Y1, HZ, t, sink, seed) {
    const C = BBCard, sky = ['I', 'H', 'v', 'u', 't', 'p', 'n'], bh = (HZ - Y0) / sky.length;
    for (let i = 0; i < sky.length; i++) { const y = Math.round(Y0 + i * bh); D.rect(0, y, SW, Math.ceil(bh), sky[i]); if (i + 1 < sky.length) C.dith(0, y + Math.ceil(bh) - 3, SW, 3, sky[i + 1], 6); }
    for (let i = 0; i < 18; i++) { const x = (i * 71 + (seed || 0) * 23) % SW, y = Y0 + 3 + (i * 37) % Math.max(1, (HZ - Y0) >> 1); D.px(x, y, (t + i * 5) % 40 < 4 ? '7' : '5'); }
    const sx = 160, sy = HZ - 2 + (sink || 0), R = Math.min(38, (HZ - Y0) - 6);
    for (let y = -R; y <= 0; y++) {
      const hw = Math.round(Math.sqrt(R * R - y * y)), yy = sy + y, gap = y > -16 && ((y + 16) % 6) < 1 + ((y + 16) / 6 | 0);
      if (gap || yy >= HZ || yy < Y0) continue; D.rect(sx - hw, yy, hw * 2 + 1, 1, y < -26 ? 'l' : y < -14 ? 'm' : y < -6 ? 'n' : 'o');
    }
    D.rect(0, HZ, SW, Y1 - HZ, '1'); D.rect(0, HZ, SW, 1, 't');
    for (let i = 0; i < 6; i++) { const z = ((i + (t % 12) / 12) / 6), y = Math.round(HZ + (Y1 - HZ) * z * z); D.rect(0, y, SW, 1, z > 0.3 ? 'u' : 'v'); }
    for (let i = -7; i <= 7; i++) { const x0 = 160 + i * 10, x1 = 160 + i * 64; for (let y = HZ; y < Y1; y++) { const k = (y - HZ) / (Y1 - HZ); D.px(x0 + (x1 - x0) * k, y, 'u'); } }
  },
  // the slanted strip of the stage card: clip to it (k: 0 → 1 wipes it in from the left); returns false when nothing shows
  strip(Y0, Y1, inK, outK) {
    const sl = 40, xl = Math.round(-sl + (SW + sl * 2) * outK), xr = Math.round(-sl + (SW + sl * 2) * inK), g = D.g;
    if (xr <= xl - sl) return false;
    g.save(); g.beginPath(); g.moveTo(xl + sl, Y0); g.lineTo(xr + sl, Y0); g.lineTo(xr, Y1); g.lineTo(xl, Y1); g.closePath(); g.clip();
    this._strip = [xl, xr, sl, Y0, Y1]; return true;
  },
  stripEdges() {
    const [xl, xr, sl, Y0, Y1] = this._strip; D.g.restore();
    for (const [x, c] of [[xl, 'x'], [xr, 't']]) if (x > -sl && x < SW + sl) for (let y = Y0; y < Y1; y++) { const xx = x + sl * (Y1 - y) / (Y1 - Y0); D.rect(xx - 1, y, 3, 1, c); }
  },
  chrome(s, ital) { return { s, ital: ital == null ? s * 2 : ital, fill: ['D', '6', 'x', '4', 'H', 'u', 't'], hi: '7', ol: '1', ol2: 'x', sh: 'I', sd: Math.max(1, s - 1) }; },
  neon(c1, c2) { return { s: 1, fill: ['7', c1, c1, c1, c1, c2, c2], ol: c2 === 'm' ? 'q' : 'u', ol2: 'I', sp: 1 }; },
  // a cassette: shell, label, window and two reels (f: how much tape has run from the left reel to the right)
  cassette(x, y, w, h, t, f, spin, label) {
    D.rect(x + 3, y + 3, w, h, '0');
    D.rect(x, y, w, h, '2'); D.rect(x, y, w, 1, '4'); D.rect(x, y + h - 1, w, 1, '1'); D.rect(x + 1, y + 1, 1, h - 2, '3');
    for (const [sx, sy] of [[x + 4, y + 4], [x + w - 5, y + 4], [x + 4, y + h - 5], [x + w - 5, y + h - 5]]) { D.px(sx, sy, '9'); }
    D.rect(x + 10, y + 6, w - 20, h - 30, label || 'D'); D.rect(x + 10, y + 6, w - 20, 6, 't'); D.rect(x + 10, y + 12, w - 20, 2, 'm');
    for (let ly = y + h - 38; ly > y + 30; ly -= 9) D.rect(x + 14, ly, w - 28, 1, 'E');   // the label's ruled lines
    const wy = y + h - 22, wx = x + (w >> 1) - 46, ww = 92;
    D.rect(wx, wy, ww, 16, '1'); D.frame(wx - 1, wy - 1, ww + 2, 18, '9');
    D.rect(x + (w >> 1) - 30, y + h - 6, 60, 6, '3'); D.rect(x + (w >> 1) - 30, y + h - 6, 60, 1, '4');
    const r0 = 3 + Math.round(10 * (1 - f)), r1 = 3 + Math.round(10 * f);
    for (const [cx, r] of [[wx + 22, r0], [wx + ww - 22, r1]]) {
      BBCard.disc(cx, wy + 8, Math.min(r, 8), 'e'); BBCard.disc(cx, wy + 8, 3, 'D');
      for (let k = 0; k < 3; k++) { const a = spin + k * 2.094; D.px(cx + Math.cos(a) * 2, wy + 8 + Math.sin(a) * 2, '2'); }
    }
  },
  // STAGE CLEAR: the strip wipes in, STAGE CLEAR skates in in chrome, then a mixtape slides up: the time left is counted off it
  // as its reels turn, the B-L-A-Z-E letters light up in neon, and the tapes picked up are listed
  drawClear() {
    const S = this.S, t = S.t, C = BBCard, Y0 = 34, Y1 = 206, HZ = 104;
    if (!this.strip(Y0, Y1, C.out(C.k(t, 16, 30)), 0)) return;
    this.synth(Y0, Y1, HZ, t, 0, S.stage);
    D.rect(0, Y0, SW, 2, 'x'); D.rect(0, Y1 - 2, SW, 2, 't');
    const by = Y0 + 12, sty = this.chrome(2, 5);
    C.big('STAGE CLEAR', 160, by, Object.assign(sty, { a: 'c', fx: i => {
      const k = C.out(C.k(t, 24 + i * 2, 36 + i * 2)); if (k <= 0) return { hide: 1 };
      const dx = (1 - k) * 260; if (dx > 2) for (let j = 0; j < 3; j++) D.rect(160 - 87 + i * 16 + dx + 14, by + 3 + j * 5, 14 + dx * 0.3, 1, j & 1 ? 'x' : '7');
      return { dx };
    } }));
    if (t > 40) { const k = C.k(t, 40, 50); if (!(k < 1 && (t & 2))) C.big(this.def().name, 160, by + 22, Object.assign(this.neon('l', 'm'), { a: 'c' })); }
    if (t > 70) {
      const k = C.out(C.k(t, 70, 90)), w = 220, h = 92, x = 160 - w / 2, y = Math.round(HZ - 8 + (1 - k) * 140), T = S.tally;
      this.cassette(x, y, w, h, t, S.t > 150 ? Math.min(1, (S.t - 150) / 60) : 0, S.t > 150 && T.time > 0 ? t * 0.5 : t * 0.05);
      const lx = x + 16, rx = x + w - 16;
      D.text('SIDE A', lx, y + 6, 'D', { sh: false }); D.text('MIXTAPE', rx, y + 6, 'D', { a: 'r', sh: false });
      D.text('TIME', lx, y + 17, 'H', { sh: false }); D.text(D.num(T.time, 5), rx, y + 17, T.time > 0 ? 'q' : '9', { a: 'r', sh: false });
      const L = 'BLAZE'; for (let i = 0; i < 5; i++) { const got = S.letters.includes(L[i]), xx = lx + i * 12; D.rect(xx, y + 27, 10, 11, got ? 'u' : 'E'); D.text(L[i], xx + 1, y + 29, got ? ((t >> 3) + i & 1 ? 'D' : 's') : '8', { sh: false }); }
      D.text(S.letters.length === 5 ? '10000' : '    0', rx, y + 29, S.letters.length === 5 ? 'u' : '9', { a: 'r', sh: false });
      D.spr('tape', lx + 64, y + 26); D.text('x' + S.tapes, lx + 80, y + 29, 'H', { sh: false });
      D.text('SCORE', lx, y + 47, 'H', { sh: false }); D.text(D.num(S.score, 7), rx, y + 47, 'u', { a: 'r', sh: false });
    }
    if (S.wordT && t - S.wordT < 50 && (t >> 2) & 1) C.big('B-L-A-Z-E!', 160, HZ - 30, Object.assign(this.neon('s', 'u'), { s: 2, a: 'c' }));
    // Rikka skates in at the left and throws a spin now and then, arms up between; a Dust Devil runs off at the right
    if (t > 40) {
      const k = C.out(C.k(t, 40, 64)), rx = Math.round(-20 + k * 40), ph = (t - 64) % 90, spin = k >= 1 && ph < 22;
      for (let j = 0; j < 3 && k < 1; j++) D.rect(rx - 20 - j * 6, Y1 - 30 + j * 5, 14, 1, j & 1 ? 'x' : 't');
      if (spin) { const g = D.g; g.save(); g.translate(rx + 8, Y1 - 36 - Math.sin(ph / 22 * Math.PI) * 14); g.rotate(ph / 22 * Math.PI * 2); D.spr('rk_tuck', -8, -8); g.restore(); C.spark(rx + 8, Y1 - 52, 2, 'l', 'x'); }
      else D.spr(k >= 1 && (t >> 4) & 1 ? 'rk_cheer' : 'rk_skate0', rx, Y1 - 28);
    }
    if (t > 90 && t < 220) { const x = Math.round(262 + (t - 90) * 0.9); D.spr((t >> 2) & 1 ? 'punk1' : 'punk0', x, Y1 - 28); if ((t >> 3) & 1) D.text('!!', x + 8, Y1 - 40, 'p', { a: 'c', sh: '1' }); }
    this.stripEdges();
  },
  // CONTINUE?: a cassette in a neon-lit deck — the tape runs from one reel to the other over the ten seconds, the count is
  // printed big on its label, CONTINUE? buzzes in pink neon above and YES / NO are two neon buttons
  drawContinue() {
    const S = this.S, t = S.t, C = BBCard, n = Math.max(0, 9 - Math.floor(t / 60)), f = (t % 60) / 60, cs = S.cs || 0, Y0 = 30, Y1 = 212, HZ = 92;
    if (!this.strip(Y0, Y1, C.out(C.k(t, 0, 14)), 0)) return;
    this.synth(Y0, Y1, HZ, t, Math.round(t / 600 * 40), 1);
    D.rect(0, Y0, SW, 2, 'x'); D.rect(0, Y1 - 2, SW, 2, 't');
    const fl = t < 30 && ((t * 7) % 5 < 2);
    if (!fl) C.big('CONTINUE?', 160, Y0 + 12, Object.assign(this.neon('s', 'u'), { s: 2, a: 'c' }));
    const w = 176, h = 96, x = 160 - w / 2, y = Y0 + 42;
    this.cassette(x, y, w, h, t, Math.min(1, t / 600), t * 0.3);
    const late = n <= 3, pop = f < 0.1 ? 1 - f / 0.1 : 0;
    C.big(String(n), 160, y + 16 - Math.round(pop * 3), Object.assign(late ? { s: 4, ital: 6, fill: ['D', 's', 'p', 'p', 'q', 'q', 'r'], hi: '7', ol: '1', ol2: 'D', sh: 'I', sd: 2 } : this.chrome(4, 6), { a: 'c' }));
    D.text('REWIND?', x + 14, y + 16, '2', { sh: false }); D.text('CR ' + S.cont, x + w - 14, y + 16, '2', { a: 'r', sh: false });
    // the story on the road under the deck: Rikka, worn out on the curb; the Dust Devils roll up one a second and rev, Baron's
    // trike last of all (bitbox-spec §2「幕間は物語を演じる」)
    this.gangStreet(t, n, Y1);
    [['YES', 34], ['NO', 286]].forEach(([wd, bx], i) => {
      const on = cs === i, yy = y + 30;
      D.rect(bx - 26, yy, 52, 20, '1'); D.frame(bx - 26, yy, 52, 20, on ? ((t >> 3) & 1 ? 'x' : 'y') : '3'); if (on) D.frame(bx - 25, yy + 1, 50, 18, 'z');
      if (on) C.big(wd, bx, yy + 6, Object.assign(this.neon('x', 'y'), { a: 'c' })); else D.text(wd, bx, yy + 6, '4', { a: 'c', sh: false });
    });
    this.stripEdges();
  },
  // the road at the bottom of CONTINUE?: Rikka sits panting on the curb at the left; from the right the gang rolls up, one
  // rider a second, stops in a line and revs (exhaust puffs, the bikes rocking); from 3 the Baron's trike noses in behind
  gangRider(i) { return { k: i % 3 === 1 ? 'punk' : 'biker', at: 30 + i * 70, x: 104 + i * 34 }; },
  gangStreet(t, n, Y1) {
    const C = BBCard, ry = Y1 - 8;
    D.rect(0, ry - 14, SW, 22, '2'); D.rect(0, ry - 14, SW, 1, '3'); D.rect(0, ry + 8, SW, 1, '1'); for (let x = 0; x < SW; x += 32) D.rect(x, ry - 2, 14, 1, '4');
    D.rect(0, ry - 18, SW, 4, '3'); D.rect(0, ry - 18, SW, 1, '4');
    // Rikka on the curb, getting her breath back
    const pant = (t >> 4) & 1;
    D.spr(n <= 3 ? 'rk_hurt' : 'rk_crouch', 60, ry - 23 + pant);
    if ((t >> 5) & 1) D.text(n <= 3 ? '!' : 'HUFF', 68, ry - 34, n <= 3 ? 'p' : '8', { a: 'c', sh: '1' });
    for (let i = 0; i < 6; i++) {
      const R = this.gangRider(i); if (t < R.at) continue;
      const k = C.out(C.k(t, R.at, R.at + 30)), x = Math.round(R.x + (1 - k) * 260), rev = k >= 1 && ((t + i * 7) >> 2) & 1;
      if (R.k === 'biker') { D.spr((t >> 2) & 1 ? 'biker1' : 'biker0', x, ry - 22 - (rev ? 1 : 0), { flip: true }); if (k >= 1) for (let j = 0; j < 2; j++) { const ph = (t * 2 + i * 13 + j * 9) % 24; C.disc(x + 32 + ph * 0.6, ry - 6 - ph * 0.3, 1 + (ph >> 3), ph < 12 ? '8' : '9'); } }
      else D.spr((t >> 3) & 1 ? 'punk1' : 'punk0', x + 8, ry - 23, { flip: true });
      if (k > 0 && k < 1) for (let j = 0; j < 3; j++) D.rect(x + 34 + j * 6, ry - 18 + j * 5, 10 + (1 - k) * 30, 1, j & 1 ? 'x' : '7');
      if (k >= 1 && ((t >> 3) + i) % 7 === 0) D.text('VROOM', x + 16, ry - 32, 'u', { a: 'c', sh: '1' });
    }
    if (n <= 3) { const k = C.out(C.k(t, 400, 440)), bx = Math.round(270 + (1 - k) * 80); D.spr((t >> 2) & 1 ? 'baron1' : 'baron0', bx, ry - 31, { flip: true }); if ((t >> 3) & 1) C.dith(bx - 30, ry - 18, 30, 10, 'l', 6); }
  },
  // GAME OVER: the tape stops — tracking lines tear across the frozen street, STOP in the corner, the sun sinks on a strip and
  // GAME OVER drops in chrome, its rows jittering like a worn tape
  drawOver() {
    const S = this.S, t = S.t, C = BBCard, g = D.g;
    C.dim(SW, SH, '1', Math.min(10, t / 3), TOPH, BOTY);
    for (let i = 0; i < 3; i++) { const y = TOPH + ((t * (2 + i) + i * 70) % (BOTY - TOPH)); C.dith(0, y, SW, 3 + i, i & 1 ? '7' : '8', 6); }
    if (t < 40 || (t >> 5) & 1) { D.rect(17, 25, 12, 12, '0'); D.rect(16, 24, 12, 12, '7'); D.text('STOP', 34, 24, '7', { s: 2, sh: '0' }); D.text('SP  0:00:' + String(Math.floor(t / 60) % 60).padStart(2, '0'), 304, 26, '7', { a: 'r', sh: '0' }); }
    const Y0 = 66, Y1 = 176, HZ = 140;
    if (!this.strip(Y0, Y1, C.out(C.k(t, 8, 22)), 0)) return;
    this.synth(Y0, Y1, HZ, t, Math.round(C.k(t, 20, 200) * 40), 4);
    D.rect(0, Y0, SW, 2, 'x'); D.rect(0, Y1 - 2, SW, 2, 't');
    if (t > 24) {
      const k = C.k(t, 24, 40), dy = (1 - C.bounce(k)) * -50;
      const st = this.chrome(4, 8); st.fill = ['D', 's', 'p', 'p', 'q', 'u', 'v']; st.ol2 = 's';
      const W = this.overWord || (this.overWord = (() => { const c = document.createElement('canvas'); c.width = 320; c.height = 48; const o = D.use(c.getContext('2d')); C.big('GAME OVER', 160, 8, Object.assign(st, { a: 'c' })); D.use(o); return c; })());
      // rows of the word shifted sideways now and then (a tape glitch)
      const y0 = Math.round(Y0 + 22 + dy), gl = t > 40 && ((t >> 3) % 7 === 0);
      for (let r = 0; r < 48; r += 4) { const sh = gl ? Math.round(Math.sin(r * 1.7 + t) * 6) : 0; g.drawImage(W, 0, r, 320, 4, sh, y0 + r, 320, 4); }
    }
    if (t > 90 && S.score > 0) C.big('SCORE ' + D.num(S.score), 160, Y1 - 20, Object.assign(this.neon('x', 'y'), { a: 'c' }));
    this.stripEdges();
    this.dustStreet(t);
  },
  // under the GAME OVER strip, the street: the gang that lined up in CONTINUE? tears off left past Rikka, buries her in a cloud
  // of dust (they are the DUST DEVILS), and when it clears she is grey from head to skates, coughing — and the wall behind her
  // has been tagged DUST DEVILS in dripping pink spray
  dustStreet(t) {
    const C = BBCard, g = D.g, ry = 214, wy = 180;
    D.rect(0, wy, SW, ry - 14 - wy, 'I'); for (let x = 0; x < SW; x += 16) for (let y = wy + 2; y < ry - 16; y += 8) D.rect(x + ((y >> 3) & 1) * 8, y, 15, 7, 'H');
    D.rect(0, ry - 14, SW, 22, '2'); D.rect(0, ry - 14, SW, 1, '3'); for (let x = 0; x < SW; x += 32) D.rect(x, ry - 2, 14, 1, '4');
    // the tag, sprayed while the dust hides everything (it is there when the dust clears)
    if (t > 34) {
      const n = Math.min(11, Math.floor((t - 34) / 3)), tag = 'DUST DEVILS';
      C.big(tag, 196, wy + 4, { s: 2, ital: 4, fill: ['s', 'u', 'u', 'v'], ol: '1', a: 'c', sp: 0, fx: i => i >= n ? { hide: 1 } : null });
      for (let i = 0; i < n; i++) if (tag[i] !== ' ') { const dx = 196 - 87 + i * 16 + (i * 5) % 9, dl = Math.min(6, (t - 34 - i * 3) >> 3) + (i * 3) % 4; D.rect(dx, wy + 18, 1, dl, 'u'); }
    }
    const dusty = t > 26, cough = t > 70 && ((t >> 4) & 1);
    D.spr(t < 26 ? 'rk_crouch' : 'rk_hurt', 60, ry - 23 + (cough ? 1 : 0), dusty ? { tint: { x: '8', y: '8', z: '9', l: '8', m: '8', n: '9', o: '9', p: '9', q: '9', s: '8', t: '9', u: '8', v: '9', D: '7', 6: '8', 4: '9', H: '9', I: '2' } } : null);
    if (t > 70) { if (cough) { D.text('COUGH!', 76, ry - 40, '8', { a: 'c', sh: '1' }); C.disc(78, ry - 18, 2, '8'); C.disc(82, ry - 22, 1, '8'); } for (let i = 0; i < 4; i++) { const ph = (t + i * 17) % 60; D.px(58 + i * 5, ry - 26 - ph * 0.4, ph < 30 ? '8' : '9'); } }
    // the gang tears past, right to left
    for (let i = 0; i < 6; i++) {
      const R = this.gangRider(i), x = Math.round(R.x - Math.max(0, t - 4 - i * 2) ** 2 * 0.09 - Math.max(0, t - 4 - i * 2) * 1.2);
      if (x < -40) continue;
      if (R.k === 'biker') D.spr((t >> 1) & 1 ? 'biker1' : 'biker0', x, ry - 22, { flip: true }); else D.spr((t >> 2) & 1 ? 'punk1' : 'punk0', x + 8, ry - 23, { flip: true });
      for (let j = 0; j < 3; j++) D.rect(x + 34 + j * 4, ry - 18 + j * 5, 16, 1, j & 1 ? 'x' : '7');
    }
    // the dust: a cloud boiling up over the street, then settling
    if (t > 10 && t < 110) {
      const k = C.k(t, 10, 30), fade = 1 - C.k(t, 60, 110);
      for (let i = 0; i < 16; i++) { const cx = 20 + i * 19 + Math.sin(t / 9 + i) * 4, cy = ry - 10 - (i * 7) % 18 - k * 10, r = (8 + (i * 5) % 9) * k; C.disc(cx, cy, r, '9'); C.disc(cx - 2, cy - 2, r * 0.7, '8'); }
      if (fade < 1) C.dith(0, wy - 6, SW, ry + 10 - wy, '2', Math.round((1 - fade) * 16));
      if (t < 60 && (t >> 2) & 1) D.text('VROOOM!', 40 + (60 - t) * 2, ry - 44, 'u', { a: 'c', sh: '1' });
    }
  },
  // the end of the last street: the neon city at night under the striped sun, Rikka skating along the boulevard
  drawEnding() {
    const S = this.S, t = S.t, C = BBCard, HZ = 132;
    this.synth(0, SH, HZ, t, Math.round(Math.sin(t / 80) * 2), 2);
    // the skyline: dark towers with lit windows, neon trims
    for (let i = 0; i < 14; i++) { const w = 18 + (i * 7) % 14, x = i * 24 - 8 + (i * 13) % 9, h = 24 + (i * 29) % 46, y = HZ - h; D.rect(x, y, w, h, '1'); D.rect(x, y, w, 1, i & 1 ? 't' : 'x'); for (let yy = y + 4; yy < HZ - 3; yy += 5) for (let xx = x + 3; xx < x + w - 2; xx += 4) if (((xx * 3 + yy * 7 + i) % 5) < 2 && ((t >> 5) + xx + yy) % 23) D.rect(xx, yy, 2, 2, (xx + yy) % 3 ? 'l' : 'x'); }
    D.rect(0, HZ, SW, 1, 't');
    // the road
    D.rect(0, 200, SW, 40, '2'); D.rect(0, 200, SW, 2, 't'); for (let x = -((t * 4) % 40); x < SW; x += 40) D.rect(x, 216, 20, 2, 'l');
    const kx = 40 + ((t * 0.8) % 300);
    for (let j = 0; j < 4; j++) D.rect(kx - 18 - j * 8, 178 + j * 5, 14 - j * 2, 1, j & 1 ? 'x' : 't');
    D.spr((t >> 4) & 1 ? 'rk_cheer' : 'rk_tuck', kx, 168);
    // the Dust Devils, done for tonight: two punks push the Baron's smoking trike off down the road the other way
    { const bx = Math.round(330 - ((t * 0.45) % 460)); D.spr('baron0', bx, 176, { flip: true, tint: { q: 'r', p: 'q', m: '8', l: '9' } }); for (let i = 0; i < 2; i++) D.spr((t >> 3) & 1 ? 'punk1' : 'punk0', bx + 46 + i * 14, 184 + i, { flip: true }); for (let i = 0; i < 3; i++) { const ph = (t + i * 20) % 60; C.disc(bx + 20 + Math.sin(ph / 9) * 3, 176 - ph * 0.5, 2 + ph / 20, ph < 30 ? '9' : '2'); } if (((t >> 5) & 3) === 1) D.text('SIGH...', bx + 60, 168, '8', { a: 'c', sh: '1' }); }
    C.big('THE CITY', 160, 20, Object.assign(this.chrome(3, 6), { a: 'c', fx: i => { const k = C.out(C.k(t, 6 + i * 3, 22 + i * 3)); return k <= 0 ? { hide: 1 } : { dx: (1 - k) * 260 }; } }));
    C.big('IS YOURS!', 160, 48, Object.assign(this.chrome(3, 6), { a: 'c', fx: i => { const k = C.out(C.k(t, 30 + i * 3, 46 + i * 3)); return k <= 0 ? { hide: 1 } : { dx: (1 - k) * 260 }; } }));
    if (t > 70) C.big('THE DUST DEVILS ARE DONE FOR TONIGHT', 160, 84, Object.assign(this.neon('l', 'm'), { a: 'c', sp: 0 }));
    if (t > 100) D.text('SCORE ' + D.num(S.score), 160, 146, 'D', { a: 'c', sh: 'I' });
    if (t > 120 && (t >> 4) & 1) C.big('NEXT ROUND - FASTER!', 160, 226, Object.assign(this.neon('s', 'u'), { a: 'c', sp: 0 }));
  },
  /* ---- the opening, played out (こあ2 2026-12-12「オープニングのアニメーションをもっとリッチに（全ゲーム）」, bitbox-spec §2):
     1 (0–230) SUNSET CITY: the strip at dusk, Riko skates in past her boombox, throws a spin and lands it — the streets are the
       skaters'. 2 (230–500) the ground shakes, the Dust Devils tear in from the right in a cloud, circle her, a punk boots the
       boombox to bits, the Baron's trike noses in (HONK), they tag the wall DUST DEVILS and roar off left, burying her in dust.
     3 (500–720) close up: grey with dust, she gets up, shakes it off, the colour comes back; TAKE BACK THE CITY! — she crouches
       and blasts off right on a trail of fire into the stage card. */
  opSkyline(HZ, t, wall) {
    for (let i = 0; i < 14; i++) { const w = 18 + (i * 7) % 14, x = i * 24 - 8 + (i * 13) % 9, mid = Math.abs(x + w / 2 - 160) < 50, h = mid ? 8 + (i * 5) % 8 : 24 + (i * 29) % 46, y = HZ - h; D.rect(x, y, w, h, '1'); D.rect(x, y, w, 1, i & 1 ? 't' : 'x'); for (let yy = y + 4; yy < HZ - 3; yy += 5) for (let xx = x + 3; xx < x + w - 2; xx += 4) if (((xx * 3 + yy * 7 + i) % 5) < 2 && ((t >> 5) + xx + yy) % 23) D.rect(xx, yy, 2, 2, (xx + yy) % 3 ? 'l' : 'x'); }
    D.rect(0, HZ, SW, 1, 't');
  },
  opStreet(t, scroll) {
    const ry = 200;
    // the brick wall along the strip (where the tag goes), the curb, the road with its dashes
    D.rect(0, 150, SW, ry - 150, 'I'); for (let y = 152; y < ry - 4; y += 8) for (let x = -((scroll | 0) % 16) - 16; x < SW; x += 16) D.rect(x + ((y >> 3) & 1) * 8, y, 15, 7, 'H');
    D.rect(0, 150, SW, 2, '1');
    D.rect(0, ry - 4, SW, 4, '3'); D.rect(0, ry - 4, SW, 1, '4');
    D.rect(0, ry, SW, 40, '2'); D.rect(0, ry, SW, 1, 't'); for (let x = -((scroll | 0) % 40); x < SW; x += 40) D.rect(x, 216, 20, 2, 'l');
  },
  boombox(x, y, t, broke) {
    if (broke) { D.rect(x, y + 6, 8, 4, '9'); D.rect(x + 12, y + 8, 10, 2, '8'); D.px(x + 26, y + 9, 'p'); return; }
    D.rect(x, y, 28, 14, '1'); D.rect(x + 1, y + 1, 26, 12, '9'); D.rect(x + 8, y - 4, 12, 2, '8'); D.rect(x + 7, y - 3, 1, 4, '8'); D.rect(x + 20, y - 3, 1, 4, '8');
    const b = (t >> 3) & 1; BBCard.disc(x + 7, y + 7, 4 + b * 0.5, '2'); BBCard.disc(x + 21, y + 7, 4 + b * 0.5, '2'); BBCard.disc(x + 7, y + 7, 1.5, 'u'); BBCard.disc(x + 21, y + 7, 1.5, 'u'); D.rect(x + 12, y + 3, 4, 2, 'l');
    // the notes it gives off
    for (let i = 0; i < 3; i++) { const ph = (t + i * 22) % 66, nx = x + 14 + Math.sin(ph / 8 + i) * 8 + i * 3, ny = y - 6 - ph * 0.5; if (ph < 50) { D.rect(nx, ny, 2, 2, i & 1 ? 'x' : 't'); D.rect(nx + 1, ny - 5, 1, 5, i & 1 ? 'x' : 't'); D.px(nx + 2, ny - 5, i & 1 ? 'x' : 't'); } }
  },
  drawOpening() {
    const S = this.S, t = S.t, C = BBCard, g = D.g, HZ = 108, ry = 200;
    const sc = t < 230 ? 0 : t < 500 ? 1 : 2, lt = sc === 0 ? t : sc === 1 ? t - 230 : t - 500;
    const caption = (a, b, t0) => {
      C.big(a, 160, 12, Object.assign(this.chrome(2, 5), { a: 'c', fx: i => { const k = C.out(C.k(lt, t0 + i * 2, t0 + 14 + i * 2)); return k <= 0 ? { hide: 1 } : { dx: (1 - k) * 220 }; } }));
      if (b && lt > t0 + 30) { const k = C.k(lt, t0 + 30, t0 + 44); C.alpha(k, () => C.big(b, 160, 36 + (1 - C.out(k)) * 6, Object.assign(this.neon('l', 'm'), { a: 'c', sp: 0 }))); }   // (fades up: no flicker)
    };
    if (sc < 2) {
      const shake = sc === 1 && lt > 18 && lt < 200 ? Math.sin(t * 1.7) * 1.2 : 0;
      g.save(); g.translate(0, shake);
      this.synth(0, 150, HZ, t, 0, 3); this.opSkyline(HZ, t);
      this.opStreet(t, sc === 0 ? t * 1.5 : 0);
      // the tag, sprayed while the gang circles (scene 2, from 150)
      if (sc === 1 && lt > 150) {
        const n = Math.min(11, Math.floor((lt - 150) / 4)), tag = 'DUST DEVILS';
        C.big(tag, 200, 155, { s: 2, ital: 4, fill: ['s', 'u', 'u', 'v'], ol: '1', a: 'c', sp: 0, fx: i => i >= n ? { hide: 1 } : null });
        for (let i = 0; i < n; i++) if (tag[i] !== ' ') { const dx = 200 - 87 + i * 16 + (i * 5) % 9, dl = Math.min(6, (lt - 150 - i * 4) / 8) + (i * 3) % 4; D.rect(dx, 169, 1, dl, 'u'); }
        if (n < 11) { const sx = 200 - 87 + n * 16; D.spr((t >> 2) & 1 ? 'punk1' : 'punk0', sx + 6, ry - 24, { flip: true }); for (let j = 0; j < 5; j++) D.px(sx + 2 - j * 2 + ((t + j) % 3), 166 + ((t * 3 + j * 5) % 9), 'u'); C.alpha(C.pulse(t, 14, 0.4), () => D.text('PSSHH', sx + 10, 140 + C.bob(t, 14, 1), 'u', { a: 'c', sh: '1' })); }
      }
    }
    if (sc === 0) {
      // the boombox on the curb, Riko skating in, the spin at 90, the landing and the pose
      this.boombox(236, ry - 18, t, false);
      const k = C.out(C.k(t, 10, 70)), rx = Math.round(-30 + k * 150), ph = t - 90, air = ph >= 0 && ph < 38;
      for (let j = 0; j < 3 && k < 1; j++) D.rect(rx - 20 - j * 6, ry - 20 + j * 5, 14, 1, j & 1 ? 'x' : 't');
      if (air) { const h = Math.sin(ph / 38 * Math.PI) * 34; g.save(); g.translate(rx + 8, ry - 14 - h); g.rotate(ph / 38 * Math.PI * 4); D.spr('rk_tuck', -8, -8); g.restore(); for (let j = 0; j < 4; j++) C.spark(rx + 8 + Math.cos(ph / 4 + j * 1.6) * 16, ry - 14 - h + Math.sin(ph / 4 + j * 1.6) * 16, 1, j & 1 ? 'l' : 'x', '7'); }
      else { const land = ph >= 38 ? Math.max(0, C.swing(ph - 38, 16, 10)) * 3 : 0; D.spr(ph >= 38 ? 'rk_cheer' : ['rk_skate0', 'rk_skate1', 'rk_skate0', 'rk_skate2'][(t >> 3) % 4], rx, ry - 24 + land - (k < 1 ? 0 : ph >= 38 ? Math.abs(Math.sin((ph - 38) / 12 * Math.PI)) * 2 * C.k(ph, 50, 60) : C.bob(t, 40, 1))); }
      if (ph >= 38 && ph < 90) { C.spark(rx + 8, ry - 34, 2 + Math.round(0.5 + 0.5 * Math.sin(t / 3)), 'l', 'x'); C.pop('YEAH!', rx + 8, ry - 44, 'l', ph - 38, 52, { s: 2, sh: '1', squash: 1 }); }
      caption('SUNSET CITY', 'THE STREETS BELONGED TO THE SKATERS', 4);
    } else if (sc === 1) {
      // Riko stops, turns: the dust on the right, the riders tear in and circle, the boombox gets booted, the Baron, the tag,
      // and they roar off left, burying her in dust
      const dusted = lt > 236;
      D.spr(lt < 20 ? 'rk_skate0' : lt < 236 ? 'rk_crouch' : 'rk_hurt', 120, ry - 23, dusted ? { tint: { x: '8', y: '8', z: '9', l: '8', m: '8', n: '9', o: '9', p: '9', q: '9', s: '8', t: '9', u: '8', v: '9', D: '7', 6: '8', 4: '9', H: '9', I: '2' } } : null);
      if (lt > 16 && lt < 60) C.pop('!', 128, ry - 32, 'p', lt - 16, 44, { s: 2, sh: '1' });
      this.boombox(236, ry - 18, t, lt > 142);
      if (lt > 142 && lt < 200) { const q = lt - 142; for (let i = 0; i < 5; i++) D.rect(250 + i * 9 * q / 20 - 10, ry - 18 - Math.sin(q / 12 + i) * 30 + q * q * 0.02, 3, 3, i & 1 ? '9' : 'u'); if (q < 34) C.pop('CRUNCH!', 250, ry - 46, 'p', q, 34, { s: 2, sh: '1', rise: 8 }); }
      // the dust on the horizon, then the riders: in from the right to a ring around her
      if (lt < 40) { const k = C.k(lt, 4, 40); for (let i = 0; i < 6; i++) C.disc(300 + i * 6 - k * 30, ry - 8 - (i % 3) * 5, 4 + k * 6, '9'); }
      const RD = [{ k: 'biker', at: 20, x: 196 }, { k: 'biker', at: 30, x: 40 }, { k: 'punk', at: 44, x: 168 }, { k: 'biker', at: 52, x: 260 }];
      const leave = Math.max(0, lt - 210);
      RD.forEach((R, i) => {
        if (lt < R.at) return;
        const k = C.out(C.k(lt, R.at, R.at + 36)), circ = k >= 1 ? Math.sin((lt + i * 20) / 14) * 6 : 0;
        let x = Math.round(R.x + (1 - k) * 300 + circ - leave * leave * 0.1 - leave * 1.4);
        if (x < -50) return;
        if (R.k === 'biker') D.spr((t >> 2) & 1 ? 'biker1' : 'biker0', x, ry - 22, { flip: true });
        else D.spr((t >> 3) & 1 ? 'punk1' : 'punk0', x, ry - 24, { flip: true });
        if (k < 1 || leave) for (let j = 0; j < 3; j++) D.rect(x + 34 + j * 6, ry - 18 + j * 5, 12 + (1 - k) * 30 + leave * 0.5, 1, j & 1 ? 'x' : '7');
        if (k >= 1 && !leave && (lt < 136 || lt > 180)) { const q = (lt + i * 16) % 64; if (q < 20) C.pop('VROOM', x + 16, ry - 28, 'u', q, 20, { sh: '1', rise: 4 }); }
      });
      // the punk who boots the boombox: runs at it from the left of it at 120, the kick at 142
      if (lt > 110 && lt < 210) { const x = Math.round(lt < 142 ? 300 - (lt - 110) * 1.2 : 262); D.spr(lt >= 142 && lt < 156 ? 'punk1' : (t >> 3) & 1 ? 'punk1' : 'punk0', x, ry - 24, { flip: true, rot: lt >= 142 && lt < 156 ? -0.3 : 0 }); }
      // the Baron: in at 66, HONK at 70, laughs
      if (lt > 60) {
        const k = C.out(C.k(lt, 60, 100)), bx = Math.round(200 + (1 - k) * 160 - leave * leave * 0.12 - leave * 1.2);
        if (bx > -60) { D.spr((t >> 2) & 1 ? 'baron1' : 'baron0', bx, ry - 31, { flip: true }); if (k < 1) C.dith(bx + 40, ry - 18, 40, 10, 'l', 6); }
        if (lt > 70 && lt < 102) C.pop('HONK! HONK!', bx + 20, ry - 56, 'n', lt - 70, 32, { sh: '1', squash: 1 });
        if (lt > 104 && lt < 205) { const q = (lt - 104) % 50; C.pop('HAR HAR HAR!', bx + 20, ry - 56 + C.bob(lt, 12, 1), 'p', q, Math.min(46, 205 - lt + q), { sh: '1' }); }
      }
      // the dust they leave her in
      if (lt > 214) {
        const k = C.k(lt, 214, 234), fade = 1 - C.k(lt, 240, 270);
        for (let i = 0; i < 14; i++) { const cx = 10 + i * 22 + Math.sin(t / 9 + i) * 4, cy = ry - 10 - (i * 7) % 18 - k * 10, r = (8 + (i * 5) % 9) * k * (0.4 + fade * 0.6); C.disc(cx, cy, r, '9'); C.disc(cx - 2, cy - 2, r * 0.7, '8'); }
        if (lt < 256) C.pop('VROOOOM!', 70, ry - 56, 'u', lt - 214, 42, { s: 2, sh: '1', squash: 1 });
      }
      g.restore();
      caption('THEN CAME', 'THE DUST DEVILS', 20);
    } else {
      // close up on a speed-line field: grey Riko at 3x, shaking off the dust; the colour comes back; she crouches and is gone
      D.rect(0, 0, SW, SH, '1');
      const go = Math.max(0, lt - 160), spd = 2 + go * 0.6;
      for (let i = 0; i < 40; i++) { const y = (i * 37) % SH, len = 20 + (i * 13) % 50 + go * 2, x = SW - ((i * 71 + t * spd * (1 + (i % 3))) % (SW + len)); D.rect(x, y, len, 1, i % 4 === 0 ? 't' : i % 4 === 1 ? 'u' : '3'); }
      if (lt > 90) { const k = C.out(C.k(lt, 90, 110)); g.save(); g.globalAlpha = 0.35 * k; C.disc(160, 132, 70 * k, 'u'); g.restore(); }
      const grey = lt < 70, shakeOff = lt >= 30 && lt < 70, cs = shakeOff ? Math.sin(t * 1.4) * 3 : 0;
      const tint = grey ? { tint: { x: '8', y: '8', z: '9', l: '8', m: '8', n: '9', o: '9', p: '9', q: '9', s: '8', t: '9', u: '8', v: '9', D: '7', 6: '8', 4: '9', H: '9', I: '2' } } : {};
      const rx = Math.round(160 - 24 + cs + go * go * 0.35), spr = lt < 30 ? 'rk_hurt' : lt < 70 ? 'rk_crouch' : lt < 140 ? 'rk_cheer' : 'rk_crouch';
      if (rx < SW + 10) {
        if (go) for (let j = 0; j < 6; j++) { const fx = rx - 10 - j * 14 - ((t * 3) % 10), fy = 150 + (j & 1) * 6; C.disc(fx, fy, 6 - j * 0.7, j < 2 ? 'l' : j < 4 ? 'm' : 'o'); }
        D.spr(spr, rx, 96 + (lt >= 140 && !go ? 4 * C.out(C.k(lt, 140, 148)) : 0) - (lt >= 70 && lt < 140 ? Math.abs(Math.sin((lt - 70) / 14 * Math.PI)) * 4 : 0), Object.assign({ s: 3 }, tint));
      }
      if (shakeOff) for (let i = 0; i < 8; i++) { const a = i * 0.8 + t * 0.2, r = 30 + ((t * 2 + i * 9) % 30); C.disc(160 + Math.cos(a) * r, 130 + Math.sin(a) * r * 0.7, 3, '8'); }
      if (lt >= 30 && lt < 74) C.pop('SHAKE SHAKE', 160 + cs, 84, '8', lt - 30, 44, { sh: '1', squash: 1 });
      if (lt >= 70 && lt < 90) for (let i = 0; i < 8; i++) C.spark(160 + Math.cos(i * 0.8) * 44, 132 + Math.sin(i * 0.8) * 40, 2, 'l', 'x');
      if (lt > 96) C.big('TAKE BACK', 160, 14, Object.assign(this.chrome(3, 6), { a: 'c', fx: i => { const k = C.out(C.k(lt, 96 + i * 3, 110 + i * 3)); return k <= 0 ? { hide: 1 } : { dx: (1 - k) * 260 }; } }));
      if (lt > 112) C.big('THE CITY!', 160, 42, Object.assign(this.chrome(3, 6), { a: 'c', fx: i => { const k = C.out(C.k(lt, 112 + i * 3, 126 + i * 3)); return k <= 0 ? { hide: 1 } : { dx: (1 - k) * 260 }; } }));
      if (lt > 160 && lt < 216) C.alpha(C.fa(lt, 160, 216, 6) * C.pulse(lt, 12, 0.6), () => C.big("LET'S ROLL!", 160, 200 - C.out(C.k(lt, 160, 172)) * 4, Object.assign(this.neon('s', 'u'), { s: 2, a: 'c' })));
    }
    if (t < 8 || t > OP_END - 8) { g.save(); g.globalAlpha = t < 8 ? 1 - t / 8 : (t - OP_END + 8) / 8; D.rect(0, 0, SW, SH, '0'); g.restore(); }
    if (sc === 0 && lt > 222 || sc === 1 && lt > 262) { const k = sc === 0 ? (lt - 222) / 8 : (lt - 262) / 8; C.dim(SW, SH, '0', Math.round(Math.min(1, k) * 16)); }
    D.text('START = SKIP', 312, 232, '9', { a: 'r', sh: false });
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
      if ((t >> 5) % 2 === 0) D.text(BB.startTxt(), 160, 128, 'm', { a: 'c' });
      D.text('NORMAL ' + D.num(this.hi('normal')) + '  ARCADE ' + D.num(this.hi('arcade')), 160, 146, 'x', { a: 'c' });
      D.text('© 2026 CALMDUST', 160, 222, '8', { a: 'c' });
      D.text(BB.coinTxt(), 312, 222, '9', { a: 'r', sh: false });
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
    D.text('CONGRATULATIONS!', 160, 38, 'm', { a: 'c', s: 2 });
    D.text('ENTER YOUR NAME', 160, 66, '7', { a: 'c' });
    D.text('SCORE ' + D.num(S.score), 160, 84, 'x', { a: 'c' });
    for (let i = 0; i < 3; i++) { const x = 136 + i * 20, on = i === S.ni; D.text(S.name[i], x, 116, on && (t >> 3) & 1 ? 'm' : '7', { s: 2 }); D.rect(x, 134, 14, 2, on ? 'm' : '9'); }
    D.text('↑↓ SELECT   A NEXT   B BACK', 160, 164, '8', { a: 'c' }); D.text('START = DONE', 160, 176, '8', { a: 'c' });
    D.spr('rk_cheer', 152, 188);
    BBSel.entryClock(this);   // the 20 s to enter it (js/modesel.js)
  },

  // ---- save support ----
  snapshot() { return JSON.parse(JSON.stringify(this.S)); },
  restore(S) {
    this.S = S; this.L = Ph.level(STAGES[S.stage]); this.theme(STAGES[S.stage].theme); S.mode = 'intro'; S.t = 60;
    const nStatic = this.L.plat.length;
    for (const a of S.act) if (a.k === 'car' && a.st !== 'gone') this.carPlat(a);   // the moving roofs are not in the level data
    if (S.P.sup >= nStatic) { S.P.sup = -1; S.P.on = 'air'; S.P.vy = 0; }
  },
  canSave() { const m = this.S && this.S.mode; return m === 'play' || m === 'intro'; },
  playing() { const m = this.S && this.S.mode; return !!m && !['title', 'cast', 'scores'].includes(m); },
};
BB.add(G);
})();
