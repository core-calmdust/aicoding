/* RAPID RAFTERS (ラピッドラフターズ; internal id 'rapid') — a river-running action game for the BITBOX cabinet (TATE
   240×320). claude/bitbox-rapid-spec.md is the spec.
   Rio the river guide and Kiki the parrot ride a log raft down the jungle rapids after the great catfish that swallowed
   the golden idol. The river scrolls up the screen; the lever paddles (heavy: the raft follows the water and the paddle
   only adds to it), A swings the oar (crocodiles, piranhas, barrels, coconuts back at the monkeys), B hops the raft (low
   rocks, log jams, a waterfall's lip for the big air). The logs are the raft's life and its width: a rock snaps the outer
   one (it is gone), a hit on the last log wrecks the raft. There are no spare rafts (こあ2 2026-12-15「残機制にしなくても
   良いかも」): the raft is the run, and a wreck or the flood goes to CONTINUE? (or GAME OVER).
   river.js keeps the water and the raft (shared with tools/bitbox-rapid-check.js), view.js draws the river, bosses.js the
   two bosses. Game state S is plain JSON (seeded RNG in S.seed). */
(function () {
'use strict';
const { D, IN, rng } = BB;
const Rv = window.RapidRiver, V = window.RapidView, STAGES = window.RapidStages, TUT = window.RapidTutorial || [];
BB.defSprites(window.RapidSprites);
const SW = 240, SH = 320, OY = 16, PH = 292;   // the river between the score line and the raft line
const RECKEY = 'rapid';
const HH = Rv.RAFT_HH;
const LOGS_START = 4, LOGS_MAX = 6;
const CAM_AT = 86;          // the raft rides this far above the bottom of the river view
const SWING_T = 16;         // the oar's swing, frames
const clamp = Rv.clamp;
const PTS = { coin: 50, gem: 500, gem2: 1000, idol: 3000, croc: 300, pir: 200, monkey: 500, snake: 300, bat: 200, hippo: 500, log: 500, regrab: 100, jump: 100, bigair: 1000 };
const OPENING = [
  { sc: 'idol', l: ['DEEP IN THE JUNGLE, THE', 'RIVER PEOPLE KEPT A', 'GOLDEN IDOL THAT KEPT', 'THE WATER CALM.'] },
  { sc: 'gulp', l: ['ONE STORMY NIGHT THE LORD', 'OF THE MAELSTROM ROSE UP:', 'A CATFISH AS BIG AS A', 'HOUSE. IT SWALLOWED THE', 'IDOL WHOLE!'] },
  { sc: 'flood', l: ['WITHOUT THE IDOL, THE', 'RIVER BEGAN TO RISE. A', 'FLOOD CAME ROARING DOWN', 'FROM THE HILLS, STRAIGHT', 'FOR THE VILLAGES!'] },
  { sc: 'raft', l: ['RIO TIED HER BEST LOGS', 'TOGETHER: RING EVERY', 'VILLAGE BELL, STAY AHEAD', 'OF THE FLOOD, AND GET', 'THE IDOL BACK!'] },
];
const ENDING = [
  { sc: 'burp', l: ['WHISKERJAW GAVE A MIGHTY', 'BURP... AND THE GOLDEN', 'IDOL CAME FLYING OUT OF', 'THE WHIRLPOOL!'] },
  { sc: 'calm', l: ['THE FLOOD SANK BACK INTO', 'ITS BANKS. EVERY VILLAGE', 'WAS SAFE, AND RIO AND KIKI', 'PADDLED HOME AT SUNSET.'] },
];

/* ---------------- small drawing helpers ---------------- */
const disc = (x, y, r, c) => V.disc(D.g, x, y, r, c), ell = (x, y, rx, ry, c) => V.ell(D.g, x, y, rx, ry, c);
function line(x0, y0, x1, y1, c, w) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / (n || 1), y = y0 + (y1 - y0) * i / (n || 1); D.rect(x - ((w || 1) >> 1), y - ((w || 1) >> 1), w || 1, w || 1, c); } }
function ring(cx, cy, r, c, sy) { const n = Math.max(10, Math.round(r * 6.3)); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; D.px(cx + Math.cos(a) * r, cy + Math.sin(a) * r * (sy || 1), c); } }
// the raft: logs side by side (5 px each), ropes across, end grain at both ends — one canvas per number of logs
const RAFTC = {};
function raftCanvas(n) {
  if (RAFTC[n]) return RAFTC[n];
  const w = n * 5 + 2, h = 24, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const P = (x, y, ww, hh, k) => { g.fillStyle = BB.PAL[k]; g.fillRect(x, y, ww, hh); };
  P(0, 1, w, h - 2, '1');
  for (let i = 0; i < n; i++) {
    const x = 1 + i * 5, off = (i * 3) % 4 - 1;   // the logs are not all the same length
    P(x, 1 + off, 5, h - 2 - off * 2 + (i % 2), 'd');
    P(x, 1 + off, 1, h - 2 - off * 2 + (i % 2), 'e'); P(x + 1, 2 + off, 2, h - 4 - off * 2, 'c'); P(x + 4, 1 + off, 1, h - 2 - off * 2 + (i % 2), 'e');
    for (let k = 0; k < 3; k++) P(x + 2, 4 + off + k * 6 + (i % 3), 1, 2, 'e');   // knots and bark
    P(x, 1 + off, 5, 1, 'b'); P(x + 1, 1 + off, 3, 1, 'a'); P(x + 2, 1 + off, 1, 1, 'c');
    const yb = h - 2 - off + (i % 2); P(x, yb, 5, 1, 'b'); P(x + 2, yb, 1, 1, 'c');
  }
  for (const ry of [6, 16]) { P(0, ry, w, 2, 'E'); P(0, ry + 1, w, 1, 'F'); for (let i = 0; i < n; i++) P(1 + i * 5 + 4, ry, 1, 2, 'F'); }
  return (RAFTC[n] = c);
}
// a crocodile from above, facing up (its nose at the top), jaws shut or open, as a canvas
const CROCC = {};
function crocCanvas(open, belly) {
  const key = (open ? 'o' : 'c') + (belly ? 'b' : ''); if (CROCC[key]) return CROCC[key];
  const w = 14, h = 34, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const P = (x, y, ww, hh, k) => { g.fillStyle = BB.PAL[k]; g.fillRect(x, y, ww, hh); };
  const body = belly ? 'E' : 'i', dark = belly ? 'F' : 'j', hi = belly ? 'D' : 'h';
  // tail
  for (let y = 24; y < 34; y++) { const hw = Math.max(0, Math.round((34 - y) / 4)); P(7 - hw - 1, y, hw * 2 + 2, 1, '1'); P(7 - hw, y, hw * 2, 1, body); if (!belly && y % 3 === 0) P(6, y, 2, 1, dark); }
  // body
  for (let y = 10; y < 25; y++) { const hw = y < 13 ? 4 : y < 22 ? 5 : 4; P(7 - hw - 1, y, hw * 2 + 2, 1, '1'); P(7 - hw, y, hw * 2, 1, body); P(7 - hw, y, 1, 1, dark); P(7 + hw - 1, y, 1, 1, dark); }
  if (!belly) { for (let y = 12; y < 24; y += 3) { P(5, y, 1, 1, hi); P(8, y, 1, 1, hi); P(6, y + 1, 2, 1, dark); } }
  else for (let y = 12; y < 24; y += 2) P(5, y, 4, 1, 'D');
  // legs
  for (const [ly, s] of [[12, -1], [12, 1], [21, -1], [21, 1]]) { const lx = s < 0 ? 0 : 12; P(lx, ly, 2, 3, '1'); P(lx + (s < 0 ? 1 : 0), ly + 1, 1, 1, body); }
  // head
  if (!open) { for (let y = 1; y < 11; y++) { const hw = y < 3 ? 2 : 3; P(7 - hw - 1, y, hw * 2 + 2, 1, '1'); P(7 - hw, y, hw * 2, 1, body); } P(5, 1, 4, 1, '1'); P(4, 2, 1, 1, '7'); P(9, 2, 1, 1, '7'); P(4, 8, 2, 2, belly ? 'F' : 'm'); P(8, 8, 2, 2, belly ? 'F' : 'm'); P(5, 8, 1, 1, '0'); P(8, 8, 1, 1, '0'); }
  else { for (let y = 0; y < 11; y++) { const sp = y < 7 ? Math.round((7 - y) * 0.7) : 0, hw = 3; P(7 - hw - 1 - sp, y, 3, 1, '1'); P(7 + hw - 2 + sp, y, 3, 1, '1'); P(7 - hw - sp, y, 2, 1, body); P(7 + hw - 2 + sp, y, 2, 1, body); if (y < 7) { P(7 - sp - 1, y, 2 * sp + 2, 1, 'q'); P(7 - sp, y, 1, 1, '7'); P(7 + sp - 1, y, 1, 1, '7'); } } P(4, 8, 2, 2, 'p'); P(8, 8, 2, 2, 'p'); P(4, 8, 1, 1, '0'); P(9, 8, 1, 1, '0'); }
  return (CROCC[key] = c);
}
// a floating log to pick up: light wood, rings at the ends, a sprig of leaves
const LOGC = {};
// half a log, the snapped end splintered (a hit: こあ2 2026-12-13)
const HALFC = {};
function halfLog(top) {
  if (HALFC[top]) return HALFC[top];
  const c = document.createElement('canvas'); c.width = 9; c.height = 15; const g = c.getContext('2d'); const P = (x, y, w, h, k) => { g.fillStyle = BB.PAL[k]; g.fillRect(x, y, w, h); };
  const src = logCanvas(false); g.drawImage(src, 0, top ? 0 : 13, 9, 13, 0, top ? 0 : 2, 9, 13);
  const e = top ? 13 : 1, s = top ? 1 : -1;   // the broken end: jagged splinters, the pale wood inside
  P(1, e, 6, 1, '1'); P(2, e - s, 4, 1, 'a'); P(2, e + s, 1, 1, 'c'); P(4, e + s, 1, 1, 'a'); P(5, e + s * 2, 1, 1, 'c'); P(3, e + s * 2, 1, 1, '1');
  return (HALFC[top] = c);
}
function logCanvas(lost) {
  const key = lost ? 1 : 0; if (LOGC[key]) return LOGC[key];
  const c = document.createElement('canvas'); c.width = 9; c.height = 26; const g = c.getContext('2d'); const P = (x, y, w, h, k) => { g.fillStyle = BB.PAL[k]; g.fillRect(x, y, w, h); };
  P(1, 0, 6, 26, '1'); P(2, 1, 4, 24, 'c'); P(2, 1, 1, 24, 'd'); P(5, 1, 1, 24, 'd'); P(3, 2, 1, 22, 'G');
  P(2, 1, 4, 1, 'a'); P(3, 1, 1, 1, 'c'); P(2, 24, 4, 1, 'a'); P(4, 24, 1, 1, 'c');
  for (let y = 5; y < 22; y += 5) P(4, y, 1, 2, 'e');
  if (!lost) { P(6, 9, 2, 1, 'h'); P(7, 8, 2, 1, 'g'); P(0, 15, 2, 1, 'h'); P(0, 14, 1, 1, 'g'); }
  else { P(0, 6, 9, 2, 'E'); P(0, 7, 9, 1, 'F'); }
  return (LOGC[key] = c);
}
function blitRot(c, cx, cy, ang, o) {
  const g = D.g; o = o || {};
  if (o.a != null) g.globalAlpha = o.a;
  if (!ang) g.drawImage(c, Math.round(cx - c.width / 2), Math.round(cy - c.height / 2));
  else { g.save(); g.translate(Math.round(cx), Math.round(cy)); g.rotate(Math.round(ang * 16) / 16); g.drawImage(c, -Math.round(c.width / 2), -Math.round(c.height / 2)); g.restore(); }
  g.globalAlpha = 1;
}

/* ================= the game ================= */
const G = {
  id: 'rapid', name: 'RAPID RAFTERS', screen: 'tate', w: SW, h: SH, color: '#2ec4e6',
  get music() { return window.RapidMusic; },
  get cab() { return window.RAPID_CAB || null; },
  resumeSong(S) { return this.def().music; },
  saveLabel(S) { return 'RIVER ' + (S.stage + 1) + (S.round > 1 ? ' / ROUND ' + S.round : ''); },
  get cab() { return window.RAPID_CAB || null; },
  padLabels: { a: 'rHop', b: 'rOar' },
  arcadeCont: true,   // ARCADE continues as NORMAL does (no spare rafts: こあ2 2026-12-15; the test mode's warning, service.js)
  howKeys(touch) {
    return touch ? [['✚', 'rkMove'], ['A', 'rkHop'], ['B', 'rkOar'], ['TIME', 'rkTime']]
      : [['← → / A D', 'rkMove'], ['↑ ↓ / W S', 'rkSpeed'], ['Z / Space', 'rkHop'], ['X / Shift', 'rkOar'], ['TIME', 'rkTime']];
  },
  i18n: window.RapidI18n || {},
  tutNote: 'ttNote',
  logoAt: [120, 70],
  S: null, L: null, V: null, vKey: null,
  boot() { this.S = this.attractState(); },
  // the flood clock (こあ2 2026-12-13「強めのタイムアタック」): the time for stretch i (from the start, then from each
  // village bell), in frames. EASY gives more, ARCADE less. The clock runs in play only, never in a lesson or a boss fight.
  segT(i) { const S = this.S, tl = this.def().tl; if (!tl) return 0; return Math.round(tl[Math.min(i, tl.length - 1)] * 60 * (S.tut ? 1 : S.gm === 'easy' ? 1.3 : S.gm === 'arcade' ? 0.95 : 1)); },
  timed() { const S = this.S; return !S.boss && !!this.def().tl; },   // a lesson has a clock only in training 7
  stepClock() {
    const S = this.S, R = S.R, cps = this.def().cps || [];
    while (S.seg < cps.length && R.y >= cps[S.seg]) {   // under a village bell: rung, and the next stretch's time won
      S.rung.push(S.seg); S.seg++; const add = this.segT(S.seg); S.left += add; S.ringT = 90;
      this.addScore(500, R.x, R.y + 30, 'm'); S.pops.push({ x: SW / 2, y: R.y + 64, t: 90, n: 'TIME +' + Math.round(add / 60), c: 'x' });
      Chip.sfx('bell'); S.kiki.st = 'fly'; S.kiki.t = 0; S.kiki.say = 'RING-A-DING!';
      // and the villagers throw a log down into the water ahead, to thank you (it starts still: paddle on to it)
      { const y = R.y + 70, [ca, cb] = Rv.channel(this.L, R.x, y); S.en.push({ k: 'log', x: clamp((R.x + (ca + cb) / 2) / 2, ca + 10, cb - 10), y, t: 0, st: 'idle', vx: 0, vy: 0, ang: 0.3, va: 0.03, oi: -1 }); this.spray(clamp(R.x, ca + 10, cb - 10), y, 8, '7'); }
    }
    if (S.ringT > 0) S.ringT--;
    S.left--;
    if (S.left > 0 && S.left <= 600 && S.left % 60 === 0) Chip.sfx(S.left <= 300 ? 'hurry' : 'tick');
    if (S.left <= 0) { S.left = 0; if (S.tut) S.tut.fin = 1; else this.floodOut(); }   // in training: out of time = once more
  },
  // time up: the flood wave comes over the raft from upstream (the bottom of the screen)
  floodOut() { const S = this.S; this.die(); S.why = 'flood'; Chip.sfx('flood'); S.shake = 30; },
  // the tune for the river now: the boss's while one is up, else the stage's
  bgm() { const S = this.S, d = this.def(); return S && S.boss && !S.tut ? (d.boss === 'whisker' ? 'boss2' : 'boss') : d.music; },
  def() { const S = this.S; return S.tut ? TUT[S.tut.i] : STAGES[S.stage]; },
  attractState() { return { mode: 'title', t: 0 }; },
  boardKey(gm) { return gm === 'arcade' ? RECKEY + '-arcade' : gm === 'easy' ? RECKEY + '-easy' : RECKEY; },
  scores(gm) { if (gm == null) gm = this.S && this.S.gm || 'normal'; const r = BB.load(); return (r.scores && r.scores[this.boardKey(gm)]) || [{ n: 'RIO', s: 60000 }, { n: 'KKI', s: 50000 }, { n: 'RAF', s: 40000 }, { n: 'WHK', s: 30000 }, { n: 'SNP', s: 25000 }, { n: 'OAR', s: 20000 }, { n: 'LOG', s: 15000 }, { n: 'GEM', s: 10000 }, { n: 'BIT', s: 5000 }, { n: 'BOX', s: 2000 }]; },
  hi(gm) { return this.scores(gm)[0].s; },
  contStock() { const r = BB.load(), n = (r.plays && r.plays[RECKEY]) || 0; return Math.min(3, 2 + Math.floor(n / 3)); },   // (no spare rafts: one more than before, 2026-12-15)
  selectMode() { const r = BB.load(), g = r.gm && r.gm[RECKEY], fresh = !(r.plays && r.plays[RECKEY]) && !(r.tut && r.tut[RECKEY]); this.S = { mode: 'select', t: 0, sel: fresh ? 3 : g === 'easy' ? 0 : g === 'arcade' ? 2 : 1 }; },
  // the DEBUG MENU (js/debug.js, F3 in a build still being made): any river, any round; the ending
  dbg: {
    stages() { return STAGES.map(s => s.name); }, rounds: 9, hold: { lives: 'R.logs', time: 'left' }, invOf(S) { return S.R; },   // (FREEZE TIMER: the flood clock)
    jump(i, o) { const S = this.S; S.tut = null; S.stage = i; if (o.round) S.round = o.round; this.loadStage(); },
    extra: [{ l: 'ENDING', run(o) { this.newGame(o.mode); const S = this.S; S.stage = STAGES.length - 1; this.loadStage(); S.mode = 'ending'; S.t = 0; S.sp = 0; Chip.stop(); Chip.play('story'); } }],
  },
  newGame(gm) {
    gm = gm === 'arcade' || gm === 'easy' ? gm : 'normal';
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    this.S = { mode: 'opening', t: 0, sp: 0, stage: 0, round: 1, score: 0, nextLife: 20000, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm, cont: gm === 'easy' ? 3 : this.contStock(), conts: 0, idols: [0, 0, 0, 0, 0] }; BB.dipRun(this.S, this.id);   // the operator's DIP settings (core.js)
    this.S.logs0 = this.S.logs = this.startLogs(gm);
    this.loadStage(); this.S.mode = 'opening'; Chip.stop(); Chip.play('story');
  },
  // no spare rafts: the logs a raft starts with (on each river and after a continue) are the run's life. SW1's LIVES
  // row is START LOGS here (dipLivesV); EASY gives one more
  dipLives: 'START LOGS', dipLivesV: [3, 4, 5, 6], dipExt: 'BONUS LOG',
  startLogs(gm) { const d = BB.dip ? BB.dip(this.id) : null, n = d ? this.dipLivesV[d.lives] || LOGS_START : LOGS_START; return Math.min(LOGS_MAX, n + (gm === 'easy' ? 1 : 0)); },
  hard() { const S = this.S; return (S.gm === 'easy' ? 0.8 : Math.min(1.6, 1 + (S.round - 1) * 0.2)) * BB.rk(S, 0.08); },   // (× the DIP rank, core.js BB.rk)
  level() { return Rv.makeLevel(this.def(), { easy: this.S.gm === 'easy', speed: (this.S.gm === 'easy' ? 0.88 : 1 + (this.S.round - 1) * 0.06) * BB.rk(this.S, 0.04) }); },
  loadStage() {
    const S = this.S, def = this.def();
    this.L = this.level();
    this.V = V.make(this.L, def.theme);
    const logs = def.logs || (S.tut ? LOGS_START : Math.max(S.logs0 || LOGS_START, S.logs || LOGS_START));   // the dock mends the raft to at least its start
    S.R = Rv.newRaft(def.start[0], def.start[1], logs); S.R.vy = 0.6;
    S.cam = 0; S.ix = 0; S.en = []; S.fx = []; S.pops = []; S.chain = 0; S.chainT = 0; S.time = 0; S.surf = 0; S.warned = {}; S.kiki = { x: def.start[0] + 10, y: def.start[1] - 8, z: 6, st: 'perch', t: 0 }; S.boss = null; S.frame = 0; S.shake = 0; S.flash = 0; S.taken = {};
    S.seg = 0; S.rung = []; S.ringT = 0; S.why = null; S.left = this.segT(0);
    S.mode = 'intro'; S.t = 0;
    if (S.tut) { S.mode = 'ready'; S.t = 40; S.tut.ok = 0; S.tut.n = 0; if (this.onTut) this.onTut(); return; }
    Chip.stop(); Chip.play('start');
  },
  addScore(n, x, y, c) {
    const S = this.S; if (S.tut) return; S.score += n; if (x != null) S.pops.push({ x, y, t: 50, n: String(n), c: c || '7' });
    if (S.score >= S.nextLife * BB.ext(S)) { S.nextLife += S.nextLife === 20000 ? 30000 : S.nextLife === 50000 ? 50000 : 100000; this.extraLog(); }
  },
  // the score extend (20000, 50000, then every 100000; no spare rafts to give): a log for the raft. In the clear tally
  // it goes to the raft for the river ahead; with the raft full it is worth what a log is then (500)
  extraLog() {
    const S = this.S, R = S.R; Chip.sfx('oneup');
    if (S.mode === 'clear') { S.logs = Math.min(LOGS_MAX, (S.logs || LOGS_START) + 1); S.pops.push({ x: SW / 2, y: S.cam + 160, t: 80, n: 'EXTRA LOG!', c: 'm' }); }
    else if (R && R.logs < LOGS_MAX) { R.logs++; S.pops.push({ x: R.x, y: R.y + 30, t: 80, n: 'EXTRA LOG!', c: 'm' }); if (S.kiki) { S.kiki.st = 'fly'; S.kiki.t = 0; } }
    else this.addScore(PTS.log, R ? R.x : SW / 2, R ? R.y + 30 : S.cam + 160, 'm');
  },
  sy(y) { return OY + PH - (y - this.S.cam); },

  /* ================= step ================= */
  step() {
    const S = this.S; S.t++;
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores') return this.stepAttract();
    if (S.mode === 'entry') return this.stepEntry();
    if (S.mode === 'select') return this.stepSelect();
    if (S.mode === 'continue') return this.stepContinue();
    if (S.mode === 'gameover') { if (S.t > (S.fin ? 900 : 320) || (S.t > (S.fin ? 150 : 60) && (IN.p('a') || IN.p('st')))) this.afterGame(); return; }
    if (S.mode === 'opening' || S.mode === 'ending') return this.stepStory();
    if (S.mode === 'intro') { this.stepFx(); if (S.t > 170) { S.mode = 'ready'; S.t = 0; } return; }
    if (S.mode === 'ready') { if (S.t === 1 || S.reBgm) { S.reBgm = 0; Chip.play(this.bgm()); } this.idleRaft(); if (S.t > 60) { S.mode = 'play'; S.t = 0; } this.stepFx(); return; }
    if (S.mode === 'dying') return this.stepDying();
    if (S.mode === 'clear') return this.stepClear();
    if (S.mode === 'play') return this.stepPlay();
  },
  // before the start: the raft turns in the water by the dock
  idleRaft() { const S = this.S; S.frame++; this.V && Rv.flow(this.L, S.R.x, S.R.y, S.frame); },
  input() {
    const S = this.S;
    if (S.demo) return S.demo(this);
    return { l: IN.h('l'), r: IN.h('r'), u: IN.h('u'), d: IN.h('d'), hop: IN.p('a'), oar: IN.p('b') };   // A (Z / pad A・B) hops, B (X / pad X・Y) swings the oar (こあ2 2026-12-13)
  },
  stepPlay() {
    const S = this.S, L = this.L, R = S.R, def = this.def(); S.frame++; S.time++;
    const inp = this.input();
    if (inp.oar && !R.sw && R.fall <= 0) { R.sw = SWING_T; R.swDir = R.swDir ? -R.swDir : 1; R.hit = 0; Chip.sfx('swing'); }
    if (R.sw > 0) R.sw--;
    // the water and the raft
    const ev = Rv.stepRaft(L, R, inp, S.frame, []);
    for (const e of ev) this.onRaft(e);
    if (inp.l || inp.r || inp.u || inp.d) { R.pd = (R.pd || 0) + 1; if (R.pd % 22 === 1 && R.z <= 0) { Chip.sfx('paddle'); this.paddleFx(inp); } } else R.pd = 0;
    // the camera follows ahead of the raft and never goes back
    const lock = S.boss ? S.boss.cam : Math.max(0, L.len - PH);
    const want = Math.min(lock, R.y - CAM_AT);
    if (want > S.cam) S.cam += Math.max(0.2, (want - S.cam) * 0.12);
    if (S.cam > lock) S.cam = lock;
    if (R.y < S.cam + HH + 2) { R.y = S.cam + HH + 2; if (R.vy < 0.3) R.vy = 0.3; }
    if (R.y > S.cam + PH - HH - 4) { R.y = S.cam + PH - HH - 4; if (R.vy > 0) R.vy = 0; }
    // SURF: riding the fast white water
    const w = Rv.flow(L, R.x, R.y, S.frame);
    if (w.rap && w.f > 0.55 && R.z <= 0 && !S.tut && !S.boss) { S.surf++; if (S.surf % 6 === 0) { S.score += 10; } } else S.surf = 0;
    // warnings from Kiki: waterfalls ahead, low ceilings, white water
    this.warnings();
    // spawn what the river holds as it comes into view, and run it
    while (S.ix < L.objs.length && L.objs[S.ix][2] < S.cam + PH + 40) { this.spawn(L.objs[S.ix], S.ix); S.ix++; }
    for (const e of S.en) this.stepEnt(e);
    S.en = S.en.filter(e => !e.dead && e.y > S.cam - 80);
    if (S.boss) this.bossStep();
    else if (def.boss && S.cam >= lock - 0.5 && R.y > def.finish - 260) this.bossStart();
    this.stepKiki();
    if (S.chainT > 0 && --S.chainT === 0) S.chain = 0;
    this.stepFx();
    if (S.tut) this.stepTut();
    if (this.timed() && S.mode === 'play') { this.stepClock(); if (S.mode !== 'play') return; }
    // the finishing gate
    if (!def.boss && R.y >= def.finish && S.mode === 'play') this.toClear();
  },
  onRaft(e) {
    const S = this.S, R = S.R;
    switch (e[0]) {
      case 'rock': {
        const r = e[1]; this.spray(R.x - e[2] * Rv.halfW(R.logs), R.y, 8, '7');
        if (S.tut && S.tut.i === 0) { Chip.sfx('bump'); R.inv = Math.max(R.inv, 30); break; }
        this.hit(e[2] || 1, 'rock'); break;
      }
      case 'bank': if (!R.bankT) { Chip.sfx('scrape'); R.bankT = 12; } break;
      case 'hop': Chip.sfx('hop'); this.spray(R.x, R.y - HH, 6, '7'); break;
      case 'land': Chip.sfx('land'); this.ringFx(R.x, R.y, 10); if (R.hopRocks) { this.addScore(PTS.jump * R.hopRocks, R.x, R.y + 18, 'x'); R.hopRocks = 0; } break;
      case 'bigair': this.addScore(PTS.bigair, R.x, R.y + 20, 'm'); S.pops.push({ x: R.x, y: R.y + 34, t: 70, n: 'BIG AIR!', c: 'm' }); Chip.sfx('bigair'); if (S.tut) S.tut.n++; break;
      case 'drop': Chip.sfx('drop'); break;
      case 'splash': Chip.sfx('splash'); S.shake = 8; this.ringFx(R.x, R.y, 18); this.spray(R.x, R.y, 14, '7'); break;
      case 'jam': if (!R.jamT) { Chip.sfx('bump'); R.jamT = 20; } break;
      case 'ceiling': this.hit(Math.random() < 0.5 ? -1 : 1, 'ceiling'); S.pops.push({ x: R.x, y: R.y + 22, t: 60, n: 'LOW!', c: 'p' }); break;
    }
    if (R.bankT > 0) R.bankT--; if (R.jamT > 0) R.jamT--;
  },
  // a hit snaps the outer log on that side in two: the halves sink, and the log is gone for good (こあ2 2026-12-13
  // 「丸太は折れるようにしましょう」 — chasing a lost log back made a hit cost nothing). The last log breaks the raft.
  hit(side, why) {
    const S = this.S, R = S.R;
    if (R.inv > 0 || S.mode !== 'play') return false;
    if (S.tut && S.tut.i < 4) { Chip.sfx('bump'); R.inv = 40; return false; }
    S.shake = 10; S.flash = 4;
    if (R.logs <= 1) { this.die(); return true; }
    R.logs--; R.inv = 90; Chip.sfx('crack');
    const hw = Rv.halfW(R.logs + 1), lx = R.x + side * (hw - 2);
    for (const d of [-1, 1]) S.fx.push({ k: 'half', top: d > 0, x: lx, y: R.y + d * 6, vx: side * (0.9 + Math.random() * 0.4), vy: R.vy * 0.4 + d * 0.6, z: 3, vz: 1.4 + Math.random() * 0.4, ang: side * 0.3 + d * 0.25, va: side * d * 0.11, t: 64 });
    S.pops.push({ x: lx, y: R.y + 24, t: 50, n: 'SNAP!', c: 'p' });
    for (let i = 0; i < 10; i++) S.fx.push({ k: 'chip', x: R.x + side * hw, y: R.y + (i - 3) * 2, vx: side * (0.6 + Math.random()), vy: (Math.random() - 0.5) * 1.2, z: 2, vz: 1 + Math.random(), t: 30 });
    S.kiki.st = 'fly'; S.kiki.t = 0; S.kiki.say = 'SQUAWK!';
    return true;
  },
  die() {
    const S = this.S, R = S.R; S.mode = 'dying'; S.t = 0; Chip.stop(); Chip.sfx('die'); S.shake = 16;
    S.wreck = []; for (let i = 0; i < R.logs + 2; i++) S.wreck.push({ x: R.x + (i - 2) * 5, y: R.y + (i % 3 - 1) * 4, vx: (i - 2) * 0.35, vy: 0.4 + (i % 2) * 0.3, ang: (i - 2) * 0.2, va: (i % 2 ? 1 : -1) * 0.04 });
  },
  stepDying() {
    const S = this.S; S.frame++;
    for (const w of S.wreck) { const f = Rv.flow(this.L, w.x, w.y, S.frame); w.vx += (f.x - w.vx) * 0.05; w.vy += (f.y - w.vy) * 0.05; w.x += w.vx; w.y += w.vy; w.ang += w.va; }
    this.stepFx();
    if (S.t === 30) Chip.play('miss');
    if (S.t > 150) {
      S.wreck = null;
      if (S.tut) { this.respawn(); S.mode = 'play'; Chip.play(this.bgm()); return; }
      // no spare rafts: a wreck or the flood is the end of the run, unless it continues
      if (S.cont > 0) { S.mode = 'continue'; S.t = 0; Chip.stop(); Chip.play('cont'); } else { S.mode = 'gameover'; S.t = 0; Chip.play('over'); }
    }
  },
  // a new raft where the old one broke: the middle of the channel a little downstream, clear of rocks
  respawn() {
    const S = this.S, L = this.L, y0 = clamp(S.R.y, S.cam + 70, S.cam + PH - 60);
    let best = null;
    for (let dy = 0; dy <= 120 && !best; dy += 10) for (const y of [y0 + dy, y0 - dy]) {
      const [a, b] = Rv.channel(L, (L.Lb[Rv.rowOf(L, y)] + L.Rb[Rv.rowOf(L, y)]) / 2, y);
      for (let x = (a + b) / 2, k = 0; k < 9; k++, x = (a + b) / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 10) {
        if (!Rv.inWater(L, x, y, 14)) continue;
        if (Rv.rocksNear(L, y - 40, y + 40).some(r => Math.hypot(r.x - x, r.y - y) < r.r + 26)) continue;
        best = [x, y]; break;
      }
      if (best) break;
    }
    if (!best) best = [S.R.x, y0];
    const logs = S.tut ? (this.def().logs || LOGS_START) : (S.logs0 || LOGS_START);
    S.R = Rv.newRaft(best[0], best[1], logs); S.R.inv = 150; S.R.vy = 0.5;
    S.en = S.en.filter(e => !['pir', 'coco', 'drip'].includes(e.k) || e.st === 'wait');
    if (S.boss && this.bossRespawn) this.bossRespawn();
  },

  /* ---- things on the river ---- */
  spawn(o, i) {
    const S = this.S, [k, x, y] = o, H = this.hard();
    const e = { k, x, y, t: 0, st: 'idle', oi: i };
    switch (k) {
      case '$': e.k = 'coin'; break;
      case 'g': e.k = 'gem'; break;
      case 'G': e.k = 'gem2'; break;
      case 'I': e.k = 'idol'; if (S.idols && S.idols[S.stage]) return; break;
      case 'L': e.k = 'log'; e.ang = 0.1; break;
      case 'B': e.k = 'barrel'; e.what = o[3]; break;
      case 'C': e.k = 'croc'; e.ang = (x < 120 ? 0.25 : -0.25); e.st = 'float'; break;
      case 'P': e.k = 'school'; e.n = o[3]; e.st = 'wait'; break;
      case 'M': e.k = 'monkey'; e.side = x; e.n = 0; e.st = 'wait'; { const r = Rv.rowOf(this.L, y); e.x = x ? this.L.Rb[r] + 10 : this.L.Lb[r] - 10; } break;
      case 'S': e.k = 'snake'; e.side = x; e.reach = o[3]; { const r = Rv.rowOf(this.L, y); e.bx = x ? this.L.Rb[r] : this.L.Lb[r]; e.x = e.bx + (x ? -1 : 1) * e.reach; } e.drop = 0; e.st = 'wait'; break;
      case 'H': e.k = 'hippo'; e.st = 'under'; break;
      case 'b': e.k = 'bat'; e.st = 'hang'; e.hx = x; e.hy = y; break;
      case 'T': e.k = 'drip'; e.st = 'wait'; break;
      case 'X': e.k = 'wave'; break;
      case 't': e.k = 'torch'; { const r = Rv.rowOf(this.L, y); e.x = x ? this.L.Rb[r] + 5 : this.L.Lb[r] - 5; } break;
      case 'c': e.k = 'crystal'; break;
      default: return;
    }
    if (S.taken && S.taken[i]) return;
    e.H = H;
    S.en.push(e);
  },
  raftTouch(x, y, rx, ry) { const R = this.S.R, hw = Rv.halfW(R.logs); return Math.abs(x - R.x) < hw + rx && Math.abs(y - R.y) < HH + ry; },
  // the oar's reach this frame (only while the swing is in its middle), as a test
  oarHits(x, y, r) {
    const R = this.S.R; if (!R.sw || R.sw > SWING_T - 2 || R.sw < 4) return false;
    const hw = Rv.halfW(R.logs);
    return Math.abs(x - R.x) < hw + 15 + (r || 0) && y > R.y - HH && y < R.y + HH + 24 + (r || 0);
  },
  bonk(e, pts, x, y) {
    const S = this.S; S.chain = S.chainT > 0 ? S.chain + 1 : 1; S.chainT = 60;
    const n = pts * Math.min(8, 1 << (S.chain - 1)); this.addScore(n, x != null ? x : e.x, (y != null ? y : e.y) + 14, S.chain > 1 ? 'm' : '7');
    Chip.sfx('bonk'); this.starFx(x != null ? x : e.x, y != null ? y : e.y); S.R.hit = 1; if (S.tut) S.tut.n++;
  },
  take(e) { const S = this.S; if (e.oi != null) S.taken[e.oi] = 1; e.dead = 1; },
  stepEnt(e) {
    const S = this.S, R = S.R, L = this.L; e.t++;
    const drift = (k) => { const f = Rv.flow(L, e.x, e.y, S.frame); e.vx = (e.vx || 0) + (f.x - (e.vx || 0)) * k; e.vy = (e.vy || 0) + (f.y - (e.vy || 0)) * k; e.x += e.vx; e.y += e.vy; const [a, b] = Rv.channel(L, e.x, e.y); e.x = clamp(e.x, a + 6, b - 6); };
    switch (e.k) {
      case 'coin': case 'gem': case 'gem2': case 'idol': {
        const rad = e.k === 'coin' ? 3 : 5;
        if (this.raftTouch(e.x, e.y, rad, rad) && R.fall <= 0 && (R.z < 10 || R.air === 2)) {
          this.take(e);
          if (e.k === 'coin') { S.coinRun = (S.coinT > 0 ? (S.coinRun || 0) + 1 : 0); S.coinT = 50; this.addScore(PTS.coin); Chip.sfx('coin' + Math.min(9, S.coinRun)); this.sparkFx(e.x, e.y, 'm'); if (S.tut) S.tut.n++; }
          else if (e.k === 'idol') { S.idols[S.stage] = 1; this.addScore(PTS.idol, e.x, e.y + 14, 'm'); S.pops.push({ x: SW / 2, y: S.cam + 200, t: 90, n: 'IDOL PIECE!', c: 'm' }); Chip.sfx('idol'); this.sparkFx(e.x, e.y, 'l', 14); }
          else { this.addScore(PTS[e.k], e.x, e.y + 12, e.k === 'gem' ? 'p' : 'x'); Chip.sfx('gem'); this.sparkFx(e.x, e.y, e.k === 'gem' ? 'p' : 'x', 10); }
        }
        break;
      }
      case 'log': {
        drift(0.05); e.ang += e.va || 0; if (e.va) e.va *= 0.98;
        if (e.t > 12 && this.raftTouch(e.x, e.y, 3, 10) && R.z < 6 && R.fall <= 0) {
          this.take(e);
          if (R.logs < LOGS_MAX) { R.logs++; this.addScore(100, e.x, e.y + 14, 'x'); S.pops.push({ x: R.x, y: R.y + 26, t: 50, n: R.logs > LOGS_START ? 'SPEED UP!' : '+LOG', c: R.logs > LOGS_START ? 'm' : 'g' }); }
          else this.addScore(PTS.log, e.x, e.y + 14, 'm');
          Chip.sfx('log'); if (S.tut) S.tut.n++;
        }
        break;
      }
      case 'barrel': {
        drift(0.05);
        if (this.oarHits(e.x, e.y, 4)) { this.take(e); this.breakBarrel(e); break; }
        if (this.raftTouch(e.x, e.y, 5, 5) && R.z < 4) { const s = e.x > R.x ? 1 : -1; e.vx = s * 1.4; e.x += s * 2; Chip.sfx('bump'); }
        break;
      }
      case 'croc': this.stepCroc(e); break;
      case 'school': this.stepSchool(e); break;
      case 'pir': this.stepPiranha(e); break;
      case 'monkey': this.stepMonkey(e); break;
      case 'coco': this.stepCoco(e); break;
      case 'snake': this.stepSnake(e); break;
      case 'hippo': this.stepHippo(e); break;
      case 'bat': this.stepBat(e); break;
      case 'drip': this.stepDrip(e); break;
      case 'wave': if (R.z <= 0 && R.fall <= 0 && Math.abs(R.x - e.x) < 14 && Math.abs(R.y - e.y) < 4 && !e.used) { e.used = 30; R.vz = 1.1; R.z = 0.01; R.air = 1; R.lock = 0; this.spray(e.x, e.y, 8, '7'); Chip.sfx('wave'); } if (e.used > 0) e.used--; break;
      case 'pickup': {   // something out of a barrel: hops out and settles
        e.z = Math.max(0, (e.z || 0) + (e.vz -= 0.2)); if (e.z === 0) e.vz = 0;
        drift(0.04); if (e.t > 600) e.dead = 1;
        if (e.t > 14 && this.raftTouch(e.x, e.y, 4, 4) && R.z < 8) {
          this.take(e);
          if (e.what === 'log') { if (R.logs < LOGS_MAX) { R.logs++; S.pops.push({ x: R.x, y: R.y + 26, t: 50, n: '+LOG', c: 'g' }); } else this.addScore(PTS.log, e.x, e.y + 12, 'm'); Chip.sfx('log'); }
          else if (e.what === 'gem') { this.addScore(PTS.gem, e.x, e.y + 12, 'p'); Chip.sfx('gem'); }
          else { this.addScore(PTS.coin * 4, e.x, e.y + 12, 'm'); Chip.sfx('coin4'); }
        }
        break;
      }
    }
  },
  breakBarrel(e) {
    const S = this.S; this.bonk(e, 100); Chip.sfx('barrel');
    for (let i = 0; i < 8; i++) S.fx.push({ k: 'chip', x: e.x, y: e.y, vx: Math.cos(i * 0.8) * 1.4, vy: Math.sin(i * 0.8) * 1.4, z: 3, vz: 1.5 + (i % 3) * 0.4, t: 34 });
    const what = e.what === 'coins' ? ['coins', 'coins', 'coins'] : [e.what];
    what.forEach((w, i) => S.en.push({ k: 'pickup', what: w === 'coins' ? 'coins' : w, x: e.x + (i - (what.length - 1) / 2) * 9, y: e.y + 6, z: 1, vz: 2.4, t: 0 }));
    if (S.tut) S.tut.n++;
  },
  // crocodiles pass as drifting logs until the raft comes near: the eyes open (the warning), the jaws open and it lunges
  stepCroc(e) {
    const S = this.S, R = S.R, L = this.L, dx = R.x - e.x, dy = R.y - e.y, d = Math.hypot(dx, dy);
    const f = Rv.flow(L, e.x, e.y, S.frame);
    if (e.st === 'float') {
      e.x += f.x * 0.5; e.y += f.y * 0.45; e.ang += Math.sin(e.t / 40) * 0.004;
      if (d < 78 && dy < 30) { e.st = 'eyes'; e.t = 0; Chip.sfx('eyes'); }
    } else if (e.st === 'eyes') {
      e.x += f.x * 0.3; e.y += f.y * 0.3;
      const want = Math.atan2(dx, dy); e.ang += clamp(((want - e.ang + 9.42) % 6.283) - 3.14, -0.08, 0.08);
      if (e.t > 34 / Math.min(1.3, e.H)) { e.st = 'lunge'; e.t = 0; const m = Math.hypot(dx, dy) || 1; e.lx = dx / m; e.ly = dy / m; Chip.sfx('snap'); }
    } else if (e.st === 'lunge') {
      const sp = 2.1 * Math.min(1.25, e.H) * (e.t < 6 ? e.t / 6 : 1);
      e.x += e.lx * sp + f.x * 0.3; e.y += e.ly * sp + f.y * 0.3; e.ang = Math.atan2(e.lx, e.ly);
      const hx = e.x + Math.sin(e.ang) * 12, hy = e.y + Math.cos(e.ang) * 12;
      if (R.z < 6 && this.raftTouch(hx, hy, 4, 4)) { if (this.hit(hx < R.x ? -1 : 1, 'croc')) Chip.sfx('chomp'); e.st = 'dazed'; e.t = 0; }
      if (e.t > 26) { e.st = 'dazed'; e.t = 0; Chip.sfx('chomp'); }
    } else if (e.st === 'dazed') {
      e.x += f.x * 0.6; e.y += f.y * 0.6;
      if (e.t > 60) { e.st = 'sink'; e.t = 0; }
    } else if (e.st === 'sink') { e.x += f.x * 0.6; e.y += f.y * 0.6; if (e.t > 30) e.dead = 1; }
    else if (e.st === 'flip') { e.x += f.x + e.vx; e.y += f.y; e.vx *= 0.95; e.ang += 0.03; if (e.t > 140) e.dead = 1; return; }
    const hx = e.x + Math.sin(e.ang) * 10, hy = e.y + Math.cos(e.ang) * 10;
    if (e.st !== 'float' && e.st !== 'sink' && (this.oarHits(hx, hy, 4) || this.oarHits(e.x, e.y, 2))) { e.st = 'flip'; e.t = 0; e.vx = (e.x > R.x ? 1 : -1) * 1.5; this.bonk(e, PTS.croc); return; }
    // floating crocs bump like logs; a touch wakes them with a snap
    if (e.st === 'float' && R.z < 4 && this.raftTouch(e.x, e.y, 4, 12)) { this.hit(e.x < R.x ? -1 : 1, 'croc'); Chip.sfx('chomp'); e.st = 'dazed'; e.t = 0; }
  },
  // a school of piranhas: red ripples near the raft, then one after another they leap at it
  stepSchool(e) {
    const S = this.S, R = S.R;
    if (e.st === 'wait') { if (R.y > e.y - 120 && R.y < e.y + 60) { e.st = 'go'; e.t = 0; e.k2 = 0; } return; }
    if (e.k2 < e.n && e.t >= e.k2 * Math.round(22 / Math.min(1.4, e.H))) {
      const side = (e.k2 + (e.x > 120 ? 1 : 0)) % 2 ? 1 : -1, ox = side * (34 + (e.k2 * 13) % 18), oy = 40 + (e.k2 * 17) % 30;
      let x = R.x + ox, y = R.y + oy; const [a, b] = Rv.channel(this.L, x, y); x = clamp(x, a + 8, b - 8);
      S.en.push({ k: 'pir', x, y, x0: x, y0: y, st: 'rip', t: 0, H: e.H }); e.k2++;
    }
    if (e.k2 >= e.n) e.dead = 1;
  },
  stepPiranha(e) {
    const S = this.S, R = S.R;
    if (e.st === 'rip') {   // the warning ripples ride the water with the raft
      const f = Rv.flow(this.L, e.x, e.y, S.frame); e.x += f.x; e.y += f.y; e.x0 = e.x; e.y0 = e.y;
      if (e.t >= 40) { e.st = 'leap'; e.t = 0; e.tx = R.x + R.vx * 30; e.ty = R.y + R.vy * 30; Chip.sfx('leap'); this.spray(e.x, e.y, 5, '7'); }
      return;
    }
    if (e.st === 'leap') {
      const T = 30, k = e.t / T; e.x = e.x0 + (e.tx - e.x0) * k; e.y = e.y0 + (e.ty - e.y0) * k; e.z = Math.sin(k * Math.PI) * 18 + (k > 0.8 ? 0 : 0);
      if (e.z > 3 && this.oarHits(e.x, e.y, 4)) { e.st = 'fly'; e.t = 0; e.vx = (e.x > R.x ? 1 : -1) * 2.5; e.vz = 2; this.bonk(e, PTS.pir); return; }
      if (k > 0.75 && R.z < 8 && this.raftTouch(e.x, e.y, 3, 3)) { this.hit(e.x < R.x ? -1 : 1, 'pir'); Chip.sfx('nibble'); e.st = 'fly'; e.t = 0; e.vx = (e.x > R.x ? 1 : -1); e.vz = 1; return; }
      if (e.t >= T) { e.dead = 1; this.spray(e.x, e.y, 6, '7'); Chip.sfx('plop'); }
      return;
    }
    if (e.st === 'fly') { e.x += e.vx; e.y += 0.8; e.z = Math.max(0, e.z + (e.vz -= 0.2)); if (e.z <= 0 || e.t > 40) { e.dead = 1; this.spray(e.x, e.y, 5, '7'); } }
  },
  // monkeys in the bank trees throw coconuts (their shadows show where they land); the oar bats them back
  stepMonkey(e) {
    const S = this.S, R = S.R;
    if (e.st === 'hit') { e.fz = (e.fz || 0) + 1; if (e.t > 50) e.dead = 1; return; }
    if (e.st === 'wait' && R.y > e.y - 200 && R.y < e.y - 10) { e.st = 'throw'; e.t = 40; }
    if (e.st === 'throw') {
      if (R.y > e.y + 20 || e.n >= 3) { e.st = 'done'; return; }
      if (e.t >= Math.round(76 / Math.min(1.4, e.H))) {
        e.t = 0; e.n++; e.arm = 14; Chip.sfx('throw');
        const T = 44, tx = clamp(R.x + R.vx * T * 0.9, 10, 230), ty = R.y + R.vy * T * 0.9;
        S.en.push({ k: 'coco', x: e.x, y: e.y, x0: e.x, y0: e.y + 4, tx, ty, T, t: 0, st: 'fly', z: 24, from: e });
      }
    }
    if (e.arm > 0) e.arm--;
  },
  stepCoco(e) {
    const S = this.S, R = S.R;
    if (e.st === 'fly') {
      const k = e.t / e.T; e.x = e.x0 + (e.tx - e.x0) * k; e.y = e.y0 + (e.ty - e.y0) * k; e.z = (1 - k) * 24 + Math.sin(k * Math.PI) * 36;
      if (e.z < 22 && this.oarHits(e.x, e.y, 5) && e.from && !e.from.dead) { e.st = 'back'; e.t = 0; e.x0 = e.x; e.y0 = e.y; e.z0 = e.z; Chip.sfx('bat'); this.starFx(e.x, e.y - e.z); S.R.hit = 1; return; }
      if (e.t >= e.T) {
        if (R.z < 10 && this.raftTouch(e.x, e.y, 3, 3)) { this.hit(e.x < R.x ? -1 : 1, 'coco'); Chip.sfx('thunk'); }
        else { this.spray(e.x, e.y, 6, '7'); Chip.sfx('plop'); }
        e.dead = 1;
      }
    } else if (e.st === 'back') {
      const m = e.from, k = Math.min(1, e.t / 22); e.x = e.x0 + (m.x - e.x0) * k; e.y = e.y0 + (m.y - e.y0) * k; e.z = e.z0 + (30 - e.z0) * k + Math.sin(k * Math.PI) * 10;
      if (k >= 1) { e.dead = 1; if (!m.dead && m.st !== 'hit') { m.st = 'hit'; m.t = 0; this.bonk(m, PTS.monkey, m.x, m.y); Chip.sfx('monkey'); } }
    }
  },
  // a snake on a branch over the water: it lowers as the raft comes (the warning) and strikes down
  stepSnake(e) {
    const S = this.S, R = S.R;
    if (e.st === 'gone') { e.fy = (e.fy || 0) + 2; if (e.t > 40) e.st = 'off'; return; }
    if (e.st === 'off') return;
    if (e.st === 'wait' && R.y > e.y - 90 && R.y < e.y) { e.st = 'lower'; e.t = 0; Chip.sfx('hiss'); }
    if (e.st === 'lower') { e.drop = Math.min(22, e.drop + 0.7); if (e.t > 34) { e.st = 'strike'; e.t = 0; } }
    if (e.st === 'strike') {
      e.drop = e.t < 8 ? 22 + e.t * 2 : Math.max(10, 38 - (e.t - 8));
      if (e.t > 4 && e.t < 14 && R.z < 14 && this.raftTouch(e.x, e.y, 5, 6)) { this.hit(e.x < R.x ? -1 : 1, 'snake'); }
      if (e.t > 40) { e.st = 'lower'; e.t = 10; }
      if (R.y > e.y + 40) { e.st = 'up'; }
    }
    if (e.st === 'up') e.drop = Math.max(0, e.drop - 1);
    if (e.drop > 6 && e.st !== 'up' && this.oarHits(e.x, e.y, 6)) { e.st = 'gone'; e.t = 0; this.bonk(e, PTS.snake); }
  },
  // hippos: bubbles, then a broad back rises — a rock for a while (hop onto it for a big bounce)
  stepHippo(e) {
    const S = this.S, R = S.R;
    if (e.st === 'under' && R.y > e.y - 150 && R.y < e.y + 10) { e.st = 'bubble'; e.t = 0; }
    if (e.st === 'bubble' && e.t > 60) { e.st = 'up'; e.t = 0; Chip.sfx('hippo'); this.ringFx(e.x, e.y, 16); this.spray(e.x, e.y, 10, '7'); }
    if (e.st === 'up') {
      if (e.t > 170) { e.st = 'down'; e.t = 0; }
      const d = Math.hypot(R.x - e.x, R.y - e.y);
      if (R.z > 1 && R.vz < 0 && d < 16 && R.air) { R.vz = 3.4; R.air = 1; R.z = Math.max(R.z, 2); this.bonk(e, PTS.hippo, e.x, e.y); Chip.sfx('boing'); e.yawn = 30; }
      else if (R.z < 4) {
        const hw = Rv.halfW(R.logs), cx = clamp(e.x, R.x - hw, R.x + hw), cy = clamp(e.y, R.y - HH, R.y + HH);
        if (Math.hypot(e.x - cx, e.y - cy) < 12) {
          const s = R.x >= e.x ? 1 : -1; R.vx = s * 1.6; R.x += s * 2; if (R.y < e.y) { R.vy = Math.min(R.vy, 0.2); R.y -= 1; }
          this.hit(-s, 'hippo');
        }
      }
      if (e.yawn > 0) e.yawn--; else if (e.t % 90 === 40) e.yawn = 40;
    }
    if (e.st === 'down' && e.t > 30) e.st = 'gone';
  },
  // bats hang in the dark and swoop at the raft
  stepBat(e) {
    const S = this.S, R = S.R;
    if (e.st === 'hang') { if (R.y > e.hy - 130 && R.y < e.hy) { e.st = 'swoop'; e.t = 0; e.x0 = e.x; e.y0 = e.y; e.tx = R.x; e.ty = R.y + R.vy * 36; Chip.sfx('bat'); } return; }
    if (e.st === 'swoop') {
      const T = 42, k = Math.min(1, e.t / T);
      e.x = e.x0 + (e.tx - e.x0) * k + Math.sin(k * Math.PI) * 30 * (e.x0 > 120 ? 1 : -1); e.y = e.y0 + (e.ty - e.y0) * k; e.z = 30 * (1 - Math.sin(k * Math.PI * 0.5)) + 4;
      if (this.oarHits(e.x, e.y, 5)) { e.st = 'fall'; e.t = 0; this.bonk(e, PTS.bat); return; }
      if (k > 0.85 && this.raftTouch(e.x, e.y, 4, 4) && R.z < 12) { this.hit(e.x < R.x ? -1 : 1, 'bat'); e.st = 'away'; e.t = 0; }
      if (k >= 1) { e.st = 'away'; e.t = 0; }
    } else if (e.st === 'away') { e.y += 2; e.x += e.x > 120 ? 1 : -1; e.z += 0.6; if (e.t > 80) e.dead = 1; }
    else if (e.st === 'fall') { e.z = Math.max(0, (e.z || 4) - 0.6); if (e.z <= 0) { e.dead = 1; this.spray(e.x, e.y, 5, '7'); } }
  },
  // a stalactite: drips first, its shadow grows, then it drops
  stepDrip(e) {
    const S = this.S, R = S.R;
    if (e.st === 'wait') { if (R.y > e.y - 170 && R.y < e.y - 20) { e.st = 'drip'; e.t = 0; } return; }
    if (e.st === 'drip' && e.t > 56) { e.st = 'fall'; e.t = 0; Chip.sfx('crack2'); }
    if (e.st === 'fall') { e.z = 60 - e.t * e.t * 0.25; if (e.z <= 0) { e.z = 0; e.st = 'done'; e.t = 0; this.spray(e.x, e.y, 10, '7'); this.ringFx(e.x, e.y, 12); Chip.sfx('plop'); if (R.z < 10 && this.raftTouch(e.x, e.y, 5, 5)) this.hit(e.x < R.x ? -1 : 1, 'drip'); } }
    if (e.st === 'done' && e.t > 30) e.dead = 1;
  },

  /* ---- Kiki and her warnings ---- */
  warnings() {
    const S = this.S, R = S.R, L = this.L;
    const say = (key, txt, x, y) => { if (S.warned[key]) return; S.warned[key] = 1; S.kiki.st = 'warn'; S.kiki.t = 0; S.kiki.tx = x; S.kiki.ty = y; S.kiki.say = txt; Chip.sfx('squawk'); };
    for (const f of L.falls) if (f.y > R.y && f.y - R.y < 230) say('f' + f.y, 'FALLS!', R.x, f.y - 10);
    for (let y = R.y + 40; y < R.y + 220; y += 20) { const fl = Rv.flags(L, y); if (fl & Rv.F_LOW) { say('low' + (y / 400 | 0), 'LOW!', R.x, y); break; } if (fl & Rv.F_RAPIDS && !(Rv.flags(L, R.y) & Rv.F_RAPIDS)) { say('rap' + (y / 600 | 0), 'RAPIDS!', R.x, y); break; } }
  },
  stepKiki() {
    const S = this.S, K = S.kiki, R = S.R; K.t++;
    let tx = R.x + 8, ty = R.y - HH + 2, tz = R.z + 4;
    if (K.st === 'warn') { tx = K.tx; ty = Math.min(K.ty, R.y + 150); tz = 24; if (K.t > 90) K.st = 'back'; }
    else if (K.st === 'fly') { tx = R.x + Math.sin(K.t / 8) * 16; ty = R.y + 12; tz = 20; if (K.t > 60) K.st = 'back'; }
    else if (K.st === 'back') { if (Math.hypot(K.x - tx, K.y - ty) < 3) K.st = 'perch'; }
    const k = K.st === 'perch' ? 1 : 0.1;
    K.x += (tx - K.x) * k; K.y += (ty - K.y) * k; K.z += (tz - K.z) * (K.st === 'perch' ? 1 : 0.1);
  },

  /* ---- the finish, the clear, the tally ---- */
  toClear() {
    const S = this.S, def = this.def();
    if (S.tut) { S.tut.fin = 1; return; }
    S.mode = 'clear'; S.t = 0; Chip.stop(); Chip.play('clear');
    const sec = Math.floor(S.time / 60), left = Math.floor((S.left || 0) / 60);
    S.tally = { time: left * 200, logs: S.R.logs * 500, idol: S.idols[S.stage] ? 1 : 0, sec, left, bells: S.rung.length, of: (def.cps || []).length, shown: 0 };
    S.logs = Math.max(LOGS_START, Math.min(LOGS_MAX, S.R.logs));
  },
  stepClear() {
    const S = this.S, R = S.R, T = S.tally; S.frame++;
    // the raft glides into the dock
    R.vy *= 0.97; R.vx *= 0.9; R.y += R.vy; R.x += R.vx; if (S.cam < R.y - CAM_AT && S.cam < this.L.len - PH) S.cam += 0.6;
    // the training's end: back to the mode select (never on to nextStage, which would load the last lesson again)
    if (S.tut) { if (S.t > 260 || (S.t > 90 && (IN.p('a') || IN.p('st')))) this.endTutorial(true); else { this.stepFx(); this.stepKiki(); } return; }
    if (S.t > 120 && S.t % 2 === 0) {
      const step = k => { const n = Math.min(T[k], 200); T[k] -= n; this.addScore(n); if (S.t % 6 === 0) Chip.sfx('tick'); return n; };
      if (T.time > 0) step('time'); else if (T.logs > 0) step('logs');
    }
    if (S.t > 120 && T.time <= 0 && T.logs <= 0 && !T.done) T.done = S.t;
    if (T.done && S.t > T.done + 120) this.nextStage();
    this.stepFx(); this.stepKiki();
  },
  nextStage() {
    const S = this.S;
    if (S.stage === STAGES.length - 1) { S.mode = 'ending'; S.t = 0; S.sp = 0; Chip.stop(); Chip.play('story'); return; }
    S.stage++; this.loadStage();
  },
  stepContinue() {
    const S = this.S, n = 9 - Math.floor(S.t / 60);
    if (S.cs == null) S.cs = 0;
    if (S.t > 20 && (IN.p('l') || IN.p('r') || IN.p('u') || IN.p('d'))) { S.cs ^= 1; Chip.sfx('move'); }
    if (S.t > 30 && (IN.p('a') || IN.p('st'))) {
      if (S.cs === 0) { S.cont--; S.conts++; S.score = 0; S.nextLife = 20000; S.cs = null; Chip.sfx('coinin'); if (S.why === 'flood' || S.left < 600) S.left = this.segT(S.seg); S.why = null; this.respawn(); S.mode = 'ready'; S.t = 0; return; }   // a new raft: the stretch's time again after the flood, else at least 10 s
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
  nextRound() {
    const S = this.S;
    if (S.idols.every(x => x)) { this.addScore(50000); }
    if (S.gm === 'easy') { S.mode = 'gameover'; S.fin = 1; S.t = 0; Chip.play('allclear'); return; }
    S.round++; S.stage = 0; S.idols = [0, 0, 0, 0, 0]; this.loadStage();
  },
  stepSelect() {
    const S = this.S;
    if (IN.p('u') || IN.p('l')) { S.sel = (S.sel + 3) % 4; Chip.sfx('move'); }
    if (IN.p('d') || IN.p('r')) { S.sel = (S.sel + 1) % 4; Chip.sfx('move'); }
    if ((IN.p('a') || IN.p('st')) && S.t > 6) { Chip.sfx('select'); if (S.sel === 3) { this.startTutorial(); return; } this.newGame(['easy', 'normal', 'arcade'][S.sel]); if (this.onStart) this.onStart(); }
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
    const S = this.S, len = S.mode === 'title' ? 600 : S.mode === 'cast' ? 520 : 420;
    if (S.mode === 'title') this.stepTitleRiver();
    if (S.t > len) { S.mode = S.mode === 'title' ? 'cast' : S.mode === 'cast' ? 'scores' : 'title'; S.t = 0; if (S.mode === 'scores') S.board = ['normal', 'arcade', 'easy'][(this.boardTurn = (this.boardTurn || 0) + 1) % 3]; }
  },
  stepStory() {
    const S = this.S, list = S.mode === 'opening' ? OPENING : ENDING, pn = list[S.sp], full = this.storyLen(pn);
    if (IN.p('st') && S.t > 10) { if (S.mode === 'opening') this.toFirstStage(); else this.nextRound(); return; }
    if ((IN.p('a') && S.t > full) || S.t > full + 220) { S.sp++; S.t = 0; if (S.sp >= list.length) { if (S.mode === 'opening') this.toFirstStage(); else this.nextRound(); } return; }
    if (IN.p('a') && S.t < full) S.t = full;
  },
  storyLen(pn) { return pn.l.join('').length * 2 + 20; },
  toFirstStage() { const S = this.S; S.sp = 0; this.loadStage(); },

  /* ---- the tutorial ---- */
  startTutorial() {
    this.S = { mode: 'ready', t: 0, stage: 0, round: 1, score: 0, nextLife: 1e9, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm: 'normal', cont: 0, conts: 0, idols: [0, 0, 0, 0, 0], tut: { i: 0, ok: 0, n: 0 } };
    this.loadStage(); Chip.hold(this.def().music, () => this.S.tut);
  },
  tutInfo() { const S = this.S; return S && S.tut ? { key: TUT[S.tut.i].key, n: S.tut.i + 1, of: TUT.length, ok: !!S.tut.ok } : null; },
  tutLines() {
    const S = this.S; if (!S || !S.tut) return null;
    const k = (this.tutKeys && this.tutKeys()) || { J: 'Z', F: 'X' }, sub = s => s.replace(/\{J\}/g, k.J).replace(/\{F\}/g, k.F);
    const t = this.tutStr && this.tutStr(TUT[S.tut.i].key); if (!t) return null;
    const u = sub(t).replace(/[‘’]/g, "'").toUpperCase();
    // letters the arcade font lacks (kana, kanji, hangul, devanagari, arabic) or too long: the hall's dot letters (js/tutfont.js)
    for (const ch of u) if (ch !== ' ' && !BB.FONT[ch]) return BB.TF.lines(sub(t), 216);
    const l = []; let cur = '';
    for (const w of u.split(' ')) { const n = cur ? cur + ' ' + w : w; if (n.length > 27 && cur) { l.push(cur); cur = w; } else cur = n; }
    if (cur) l.push(cur);
    return l.length > 4 ? BB.TF.lines(sub(t), 216) : { ja: 0, l };
  },
  stepTut() {
    const S = this.S, Tt = S.tut, goal = this.def().goal, R = S.R;
    let ok = false;
    if (goal === 'finish') ok = !!Tt.fin;
    if (goal === 'eddy') ok = Tt.n >= 4 && !!Tt.fin;   // 5 coins in the lesson: one missed is all right
    if (goal === 'bonk') ok = Tt.n >= 4;
    if (goal === 'hop') ok = !!Tt.fin;
    if (goal === 'regrab') ok = R.logs >= 5;
    if (goal === 'bigair') ok = Tt.n >= 1;
    if (goal === 'bells') ok = S.rung.length >= 2;
    if (Tt.fin && !ok) { Tt.fin = 0; Tt.miss = (Tt.miss || 0) + 1; this.loadStage(); S.mode = 'ready'; S.t = 0; Chip.sfx('bump'); return; }   // ran the course without doing it: say so, then once more
    if (!Tt.ok && ok) { Tt.ok = 1; Tt.okT = 0; Chip.sfx('oneup'); S.pops.push({ x: R.x, y: R.y + 30, t: 70, n: 'OK!', c: 'm' }); this.sparkFx(R.x, R.y + 10, 'l', 10); if (this.onTut) this.onTut(); }
    if (Tt.ok) R.inv = Math.max(R.inv, 2);
    if (Tt.ok && ++Tt.okT > 80) { Tt.i++; Tt.miss = 0; if (Tt.i >= TUT.length) { Tt.i = TUT.length - 1; S.mode = 'clear'; S.t = 0; S.tally = { time: 0, logs: 0, done: 1 }; Chip.release(); Chip.play('clear'); return; } this.loadStage(); S.mode = 'play'; }
  },
  endTutorial(done) {
    if (done) { const r = BB.load(); r.tut = r.tut || {}; r.tut[RECKEY] = 1; BB.save(r); }
    this.selectMode(); if (done) this.S.sel = 1; Chip.stop(); Chip.play('title'); if (this.onTut) this.onTut();
  },

  /* ---- effects ---- */
  spray(x, y, n, c) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = 0.4 + Math.random() * 1.2; this.S.fx.push({ k: 'drop', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, z: 1, vz: 1 + Math.random() * 1.5, t: 22, c: c || '7' }); } },
  ringFx(x, y, r) { this.S.fx.push({ k: 'ring', x, y, r: 2, r1: r, t: 18 }); },
  sparkFx(x, y, c, n) { for (let i = 0; i < (n || 6); i++) { const a = i / (n || 6) * 6.28; this.S.fx.push({ k: 'spark', x, y, vx: Math.cos(a) * 1.2, vy: Math.sin(a) * 1.2, z: 4, vz: 0, t: 18, c }); } },
  starFx(x, y) { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; this.S.fx.push({ k: 'star', x, y, vx: Math.cos(a) * 1.6, vy: Math.sin(a) * 1.6, z: 6, vz: 0.5, t: 20 }); } },
  paddleFx(inp) {
    const S = this.S, R = S.R, hw = Rv.halfW(R.logs), side = inp.l ? 1 : inp.r ? -1 : (S.frame >> 5) % 2 ? 1 : -1;
    for (let i = 0; i < 4; i++) S.fx.push({ k: 'drop', x: R.x + side * (hw + 6), y: R.y - 6 + i * 2, vx: side * 0.3, vy: -0.6, z: 1, vz: 0.8 + Math.random(), t: 16, c: '7' });
  },
  stepFx() {
    const S = this.S;
    for (const f of S.fx) { f.x += f.vx || 0; f.y += f.vy || 0; if (f.z != null) { f.z += f.vz || 0; f.vz = (f.vz || 0) - 0.15; if (f.z < 0) { f.z = 0; f.vz = 0; f.vx *= 0.5; f.vy *= 0.5; } } if (f.k === 'ring') f.r += (f.r1 - f.r) * 0.15; if (f.va) f.ang += f.va; f.t--; }
    S.fx = S.fx.filter(f => f.t > 0);
    for (const p of S.pops) { p.t--; if (p.t > 30) p.y += 0.4; }
    S.pops = S.pops.filter(p => p.t > 0);
    if (S.shake > 0) S.shake--; if (S.flash > 0) S.flash--;
    if (S.coinT > 0) S.coinT--;
  },

  /* ================= draw ================= */
  draw(ctx) {
    const S = this.S; D.use(ctx);
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores') return this.drawAttract();
    if (S.mode === 'entry') return this.drawEntry();
    if (S.mode === 'select') return this.drawSelect();
    if (S.mode === 'opening' || S.mode === 'ending') return this.drawStory();
    D.clear('0');
    const sh = S.shake ? [(Math.random() * 4 - 2) | 0, (Math.random() * 3 - 1.5) | 0] : [0, 0];
    ctx.save(); ctx.beginPath(); ctx.rect(0, OY, SW, PH); ctx.clip(); ctx.translate(sh[0], sh[1]);
    this.drawScene(S.mode === 'play' || S.mode === 'dying' || S.mode === 'ready' || S.mode === 'clear');
    ctx.restore();
    this.drawHud();
    if (S.tut) this.drawTutCap();
    if (S.mode === 'intro') this.drawIntro();
    if (S.mode === 'ready' && !S.tut && (S.t >> 3) % 4 !== 3) this.banner('READY!', 'm');
    if (S.mode === 'ready' && S.tut && S.tut.miss && (S.t >> 3) % 4 !== 3) this.banner('TRY AGAIN!', 'p');
    if (S.mode === 'play' && S.tut && this.def().goal === 'bigair' && !S.tut.ok) this.drawLipCue();
    if (S.mode === 'clear' && S.tut) { if (S.t > 30) this.banner('TRAINING CLEAR!', 'm', -16); if (S.t > 90) D.text('NOW PICK A MODE!', 120, 168, '7', { a: 'c' }); }
    else if (S.mode === 'clear') this.drawClear();
    if (S.mode === 'continue') this.drawContinue();
    if (S.mode === 'gameover' && S.fin) this.drawTheEnd();
    else if (S.mode === 'gameover') this.drawOver();
  },
  drawScene(live) {
    const S = this.S, L = this.L, Vw = this.V, cam = Math.floor(S.cam), def = this.def(), sy = y => OY + PH - (y - cam);
    V.drawBase(Vw, cam, OY, PH, 0);
    V.drawWater(Vw, cam, OY, PH, S.frame, live && S.mode !== 'intro');
    // the start dock and the finishing gate
    this.drawDock(def.start[1] - 30, sy); if (def.finish && !def.boss) this.drawGate(def.finish, sy);
    if (def.cps) def.cps.forEach((y, i) => this.drawBell(y, sy, S.rung && S.rung.includes(i), i));
    V.drawRocks(Vw, cam, OY, PH);
    for (const j of L.jams) this.drawJam(j, sy);
    // water-level things
    const air = [];
    for (const e of S.en) { if (this.drawEntLow(e, sy)) air.push(e); }
    if (S.boss) this.bossDraw(0);
    if (S.wreck) for (const w of S.wreck) blitRot(logCanvas(true), w.x, sy(w.y), w.ang);
    if (S.mode === 'dying') this.drawSwimmer(sy);
    else this.drawRaft(S.R, sy);
    for (const e of air) this.drawEntHigh(e, sy);
    // the overhanging trees go over the raft
    V.drawBase(Vw, cam, OY, PH, 1);
    this.drawFx(sy);
    this.drawKiki(sy);
    if (def.theme === 'storm') this.drawStorm();
    if (S.boss) this.bossDraw(1);
    if (Rv.flags(L, S.R.y) & Rv.F_DARK || Rv.flags(L, cam + PH) & Rv.F_DARK || Rv.flags(L, cam) & Rv.F_DARK) this.drawDark(sy);
    // the flood: its front shows at the bottom in the last five seconds, and comes over everything when time is up
    if (S.mode === 'dying' && S.why === 'flood') this.drawFlood(Math.min(PH + 12, S.t * 3.2), true);
    else if (S.mode === 'play' && this.timed() && S.left < 300) this.drawFlood((300 - S.left) / 300 * 20, false);
    for (const p of S.pops) D.text(p.n, p.x, sy(p.y) - 4, p.c, { a: 'c' });
    if (S.mode === 'dying' && S.why === 'flood' && S.t > 40) { this.banner('TOO LATE!', 'p', -20); if (S.t > 64) D.text('THE FLOOD CAUGHT UP!', 120, 154, '7', { a: 'c' }); }
    if (S.flash) { D.g.globalAlpha = 0.25; D.rect(0, OY, SW, PH, 'q'); D.g.globalAlpha = 1; }
  },
  // muddy flood water h px up from the bottom of the river, a churning crest of foam, branches tumbling in it
  drawFlood(h, all) {
    const S = this.S, t = S.frame + S.t * 2, top = OY + PH - h, g = D.g; if (h <= 0) return;
    g.save(); g.beginPath(); g.rect(0, OY, SW, PH); g.clip();
    D.rect(0, top + 4, SW, h, 'F');
    for (let y = top + 8; y < OY + PH; y += 5) for (let x = ((y * 7 + t) % 14) - 14; x < SW; x += 14) D.rect(x, y, 8, 1, 'e');
    for (let k = 0; k < 9; k++) { const x = (k * 71 + t * 0.9 * (k % 2 ? 1 : -1)) % 270 - 15, y = top + 20 + (k * 29) % Math.max(12, h - 16); if (y > OY + PH) continue; D.rect(x, y, 6, 1, 'E'); D.px(x - 1, y + 1, 'E'); D.px(x + 6, y - 1, 'E'); }   // swirls
    for (let x = 0; x < SW; x += 2) { const c = Math.round(Math.sin(x / 9 + t / 5) * 3 + Math.sin(x / 4 - t / 3) * 1.5); D.rect(x, top + c + 4, 2, 3, 'e'); D.rect(x, top + c, 2, 4, 'E'); D.px(x, top + c - 1, 'D'); if ((x + t) % 11 === 0) D.px(x, top + c - 3, 'D'); if ((x * 3 + t) % 17 === 0) D.px(x + 1, top + c - 5 - ((t + x) % 4), 'D'); }
    if (all) for (let k = 0; k < 6; k++) { const x = (k * 53 + t * (k % 2 ? 1 : -1) * 0.7) % 260 - 10, y = top + 14 + (k * 37) % Math.max(10, h - 10); D.rect(x, y, 10, 2, 'f'); D.rect(x + 2, y - 2, 1, 2, 'f'); D.rect(x + 7, y + 2, 1, 2, 'f'); }
    g.restore();
  },
  // the maelstrom's storm: slanting rain over everything, now and then the lightning lights the river white
  drawStorm() {
    const S = this.S, t = S.frame, g = D.g;
    for (let i = 0; i < 70; i++) { const x = (i * 97 + t * 3) % 260 - 10, y = OY + (i * 53 + t * 9 + (i * i) % 37) % PH; D.rect(x, y, 1, 3, i % 3 ? '9' : '8'); D.px(x - 1, y + 3, i % 3 ? '9' : '8'); }
    const k = (t + 140) % 420;
    if (k < 10 && k !== 4 && k !== 5) { g.fillStyle = V.pat(g, '6', k < 3 ? 2 : 1); g.fillRect(0, OY, SW, PH); }
    if (k === 0 && S.mode === 'play') Chip.sfx('thunder');
  },
  drawDark(sy) {
    const S = this.S, L = this.L, R = S.R, lights = [];
    // how dark: fades in over the first 80 px of the dark zone
    lights.push([R.x, sy(R.y) - R.z, 46 + Math.sin(S.frame / 7) * 1.5]);
    for (const e of S.en) { if (e.k === 'torch') lights.push([e.x, sy(e.y), 34 + Math.sin(S.frame / 5 + e.y) * 2]); if (e.k === 'crystal') lights.push([e.x, sy(e.y), 26]); }
    for (const f of L.falls) lights.push([120, sy(f.y + 40), 60]);
    let edge = 0; for (let y = S.cam; y < S.cam + PH; y += 8) if (!(Rv.flags(L, y) & Rv.F_DARK)) lights.push([120, sy(y), 150]);
    V.darkness(lights, OY, PH);
  },
  drawDock(y, sy) {
    const Y = sy(y); if (Y < OY - 30 || Y > OY + PH + 30) return;
    const i = Rv.rowOf(this.L, y), a = this.L.Lb[i];
    for (let k = 0; k < 4; k++) { D.rect(a - 30, Y - 6 + k * 4, 70, 3, k % 2 ? 'd' : 'c'); D.rect(a - 30, Y - 4 + k * 4, 70, 1, 'e'); }
    for (const px of [a - 26, a + 8, a + 36]) { D.rect(px, Y - 9, 4, 18, '1'); D.rect(px + 1, Y - 8, 2, 16, 'e'); D.rect(px + 1, Y - 8, 2, 2, 'c'); }
  },
  drawGate(y, sy) {
    const Y = sy(y); if (Y < OY - 40 || Y > OY + PH + 40) return;
    const i = Rv.rowOf(this.L, y), a = this.L.Lb[i] - 4, b = this.L.Rb[i] + 4, f = (this.S.frame >> 4) & 1;
    // two carved posts and a rope of pennants across
    for (const x of [a, b]) { D.rect(x - 5, Y - 14, 10, 18, '1'); D.rect(x - 4, Y - 13, 8, 16, 'd'); D.rect(x - 3, Y - 12, 6, 3, 'n'); D.rect(x - 2, Y - 11, 1, 1, '0'); D.rect(x + 1, Y - 11, 1, 1, '0'); D.rect(x - 4, Y - 6, 8, 1, 'e'); D.rect(x - 3, Y - 3, 6, 2, 'q'); D.spr('flag' + f, x - 1, Y - 24); }
    for (let x = a; x <= b; x += 1) { const sag = Math.sin((x - a) / (b - a) * Math.PI) * 6; D.px(x, Y - 12 + sag, 'E'); if ((x - a) % 10 === 0) { const c = 'qmxh'[((x - a) / 10) % 4]; D.rect(x - 1, Y - 11 + sag, 3, 3, c); D.px(x, Y - 8 + sag, c); } }
  },
  // a village on the bank, its alarm bell hung over the river on a rope from the bell post. Unrung: a red flag and the
  // villagers looking upstream; rung: the bell swings, a green flag, the villagers wave (and climb to the huts)
  drawBell(y, sy, rung, n) {
    const Y = sy(y); if (Y < OY - 50 || Y > OY + PH + 30) return;
    const S = this.S, i = Rv.rowOf(this.L, y), a = this.L.Lb[i], b = this.L.Rb[i], t = S.frame;
    const side = n % 2 ? 1 : -1, px = side < 0 ? a - 6 : b + 6, ox = side < 0 ? b + 2 : a - 2;   // the bell post on alternate banks
    // stilt huts on the bell post's bank
    for (let k = 0; k < 2; k++) {
      const hx = px + side * (14 + k * 20) - 8, hy = Y - 22 + k * 30;
      D.rect(hx + 1, hy + 10, 1, 8, '1'); D.rect(hx + 13, hy + 10, 1, 8, '1');
      D.rect(hx, hy + 4, 16, 8, '1'); D.rect(hx + 1, hy + 5, 14, 6, 'd'); D.rect(hx + 1, hy + 5, 14, 1, 'b'); D.rect(hx + 6, hy + 7, 4, 4, '0');
      for (let r = 0; r < 5; r++) D.rect(hx - 1 + r, hy + 4 - r, 18 - r * 2, 1, r % 2 ? 'h' : 'g');
    }
    // the bell post, a hut of its own at the top, and the far post
    D.rect(px - 2, Y - 30, 4, 34, '1'); D.rect(px - 1, Y - 29, 2, 32, 'd');
    for (let r = 0; r < 4; r++) D.rect(px - 6 + r, Y - 33 - r, 12 - r * 2, 1, r % 2 ? 'h' : 'g');
    D.rect(ox - 2, Y - 22, 4, 26, '1'); D.rect(ox - 1, Y - 21, 2, 24, 'd');
    // the rope, sagging, and the bell over the middle of the river
    const mx = (a + b) / 2, sw = rung && S.ringT > 0 ? Math.sin(t / 3) * (S.ringT / 90) * 0.6 : Math.sin(t / 40) * 0.05;
    const ropeY = x => { const k = (x - Math.min(px, ox)) / Math.abs(px - ox); return Y - (px < ox ? 29 - k * 8 : 21 + k * 8) + Math.sin(k * Math.PI) * 6; };
    for (let x = Math.min(px, ox); x <= Math.max(px, ox); x++) D.px(x, ropeY(x), 'E');
    const by = ropeY(mx), bx = mx + Math.sin(sw) * 8, bY = by + Math.cos(sw) * 8;
    line(mx, by, bx, bY - 4, 'E');
    D.rect(bx - 2, bY - 5, 5, 2, '1'); D.rect(bx - 3, bY - 3, 7, 4, '1'); D.rect(bx - 4, bY + 1, 9, 3, '1');
    D.rect(bx - 1, bY - 4, 3, 1, 'm'); D.rect(bx - 2, bY - 3, 5, 4, 'm'); D.rect(bx - 3, bY + 1, 7, 2, 'n'); D.px(bx - 1, bY - 2, 'l'); D.px(bx, bY + 4, '1');
    if (rung && S.ringT > 0 && (t >> 2) & 1) { D.px(bx - 7, bY - 4, 'l'); D.px(bx + 7, bY - 4, 'l'); D.px(bx - 8, bY, 'l'); D.px(bx + 8, bY, 'l'); }
    // the flag on the post
    const fc = rung ? 'g' : 'p', fw = (t >> 3) & 1;
    D.rect(px + side * -1, Y - 42, 1, 10, '1'); D.rect(side < 0 ? px : px - 7, Y - 42, 7, 4 + fw, fc);
    // villagers on the bank: watching upstream, then waving
    for (let k = 0; k < 3; k++) {
      const vx = px + side * (8 + k * 9), vy = Y + 6 + (k % 2) * 3, up = rung && ((t >> 3) + k) & 1;
      D.rect(vx - 1, vy - 6, 3, 3, 'r'); D.rect(vx - 1, vy - 3, 3, 4, 'qxg'[k]); D.rect(vx - 1, vy + 1, 1, 2, '1'); D.rect(vx + 1, vy + 1, 1, 2, '1');
      if (rung) { D.px(vx - 2, vy - (up ? 6 : 3), 'r'); D.px(vx + 2, vy - (up ? 3 : 6), 'r'); }
    }
  },
  drawJam(j, sy) {
    const Y = sy(j.y); if (Y < OY - 20 || Y > OY + PH + 20) return;
    for (let x = j.x0, k = 0; x < j.x1; x += 18, k++) { const w = Math.min(20, j.x1 - x + 2); D.rect(x, Y - 5 + (k % 2), w, 6, '1'); D.rect(x + 1, Y - 4 + (k % 2), w - 2, 4, k % 2 ? 'd' : 'c'); D.rect(x + 1, Y - 4 + (k % 2), w - 2, 1, 'b'); D.rect(x + 1, Y - 4 + (k % 2), 1, 4, 'a'); }
    for (let x = j.x0 + 6; x < j.x1; x += 14) { D.px(x, Y - 7, 'h'); D.px(x + 1, Y - 8, 'g'); }
  },
  // the raft, its shadow when in the air, Rio and her oar
  drawRaft(R, sy) {
    const S = this.S, g = D.g, x = R.x, Y = sy(R.y), z = R.z, c = raftCanvas(R.logs), hw = Rv.halfW(R.logs);
    if (R.inv > 0 && (S.frame & 2) && S.mode === 'play') return;
    if (z > 0.5) { g.globalAlpha = 0.5; ell(x, Y, hw + 1, HH - 2, '1'); g.globalAlpha = 1; }
    else { ring(x, Y + HH + 2, hw + 3, this.V.T.water[3], 0.25); }
    const s = R.fall > 0 ? 1 - R.fall / 40 : 1;
    const yy = Y - z * 0.9 - (R.air === 2 ? z * 0.3 : 0);
    blitRot(c, x, yy, R.ang);
    // Rio: leans to the paddling side; the oar
    const sw = R.sw || 0, pd = R.pd || 0;
    const hx = x, hy = yy - 1;
    let oa, ol = 15;
    if (sw > 0) { const k = 1 - sw / SWING_T; oa = R.swDir > 0 ? -Math.PI * (1.1 - k * 1.2) : -Math.PI * (-0.1 + k * 1.2); }
    else if (pd > 0) { const side = IN.h('l') || (this.S.demo && R.lastL) ? 1 : -1, ph = Math.sin(pd / 22 * Math.PI * 2); oa = side > 0 ? -0.2 + ph * 0.5 : Math.PI + 0.2 - ph * 0.5; }
    else oa = -0.5 + Math.sin(S.frame / 50) * 0.1;
    const ox = Math.cos(oa), oy = Math.sin(oa);
    line(hx - ox * 5, hy - oy * 5, hx + ox * ol, hy + oy * ol, 'e');
    line(hx + ox * (ol - 1), hy + oy * (ol - 1), hx + ox * (ol + 3), hy + oy * (ol + 3), 'c', 3);
    if (sw > 3 && sw < SWING_T - 1) { for (let k = 1; k < 5; k++) { const a2 = oa + (R.swDir > 0 ? -1 : 1) * k * 0.22, rr = ol + 2; D.px(hx + Math.cos(a2) * rr, hy + Math.sin(a2) * rr, k < 3 ? '7' : 'x'); D.px(hx + Math.cos(a2) * (rr - 2), hy + Math.sin(a2) * (rr - 2), 'x'); } }
    D.spr(sw > 0 || pd > 0 ? 'rio1' : 'rio0', Math.round(hx - 6), Math.round(hy - 7), { flip: Math.cos(oa) < 0 });
  },
  drawSwimmer(sy) {
    const S = this.S, R = S.R, Y = sy(R.y), t = S.t;
    ring(R.x, Y, 4 + (t % 30) / 5, '7');
    D.spr('rio0', R.x - 6, Y - 6 + Math.sin(t / 6) * 1.5);
    if (t > 40) D.text(t % 40 < 20 ? 'GLUB' : 'GLUB!', R.x, Y - 20, '7', { a: 'c' });
  },
  drawKiki(sy) {
    const S = this.S, K = S.kiki; if (!K || S.mode === 'dying') return;
    const Y = sy(K.y) - K.z, f = K.st === 'perch' ? 1 : (S.frame >> 2) & 1;
    if (K.st !== 'perch') { D.g.globalAlpha = 0.4; ell(K.x, sy(K.y), 4, 2, '1'); D.g.globalAlpha = 1; }
    D.spr('kiki' + f, Math.round(K.x - 5), Math.round(Y - 4));
    if (K.st === 'warn' && K.t < 80 && K.say) { const w = D.tw(K.say) + 6, bx = clamp(Math.round(K.x - w / 2), 2, SW - w - 2), by = Math.max(OY + 31, Math.round(Y - 18)); D.rect(bx, by, w, 11, '7'); D.rect(bx + 1, by + 1, w - 2, 9, '7'); D.frame(bx, by, w, 11, '0'); D.rect(Math.round(K.x), by + 11, 2, 2, '7'); D.text(K.say, bx + 3, by + 2, K.t & 8 ? 'q' : '0', { sh: false }); }
    if (K.st === 'fly' && K.t < 40 && K.say) D.text(K.say, Math.round(K.x), Math.round(Y - 16), 'm', { a: 'c' });
  },
  // things at the water (return true to be drawn again above the raft)
  drawEntLow(e, sy) {
    const S = this.S, Y = sy(e.y), f = S.frame;
    if (Y < OY - 60 || Y > OY + PH + 60) return false;
    switch (e.k) {
      case 'coin': D.spr('coin' + [0, 1, 2, 1][((f >> 3) + (e.oi || 0)) % 4], e.x - 3, Y - 3); return false;
      case 'gem': case 'gem2': if ((f + (e.oi || 0) * 7) % 40 < 4) { D.px(e.x + 3, Y - 5, '7'); D.px(e.x - 4, Y + 2, '7'); } D.spr(e.k, e.x - 3, Y - 3 + (Math.sin(f / 10) > 0.5 ? 1 : 0)); return false;
      case 'idol': { const g = D.g; g.globalAlpha = 0.5 + 0.3 * Math.sin(f / 8); V.ddisc(g, e.x, Y, 10, 'l', 2); g.globalAlpha = 1; D.spr('idol', e.x - 5, Y - 5 + Math.round(Math.sin(f / 12))); return false; }
      case 'log': ring(e.x, Y, 6, this.V.T.water[3], 1.7); blitRot(logCanvas(false), e.x, Y, e.ang); return false;
      case 'barrel': ring(e.x, Y + 1, 7, this.V.T.water[3], 0.8); D.spr('barrel', e.x - 5, Y - 5 + ((f >> 4) & 1)); return false;
      case 'pickup': if (e.z > 0) return true; this.drawPickup(e, Y); return false;
      case 'croc': {
        if (e.st === 'sink') { D.g.globalAlpha = Math.max(0, 1 - e.t / 30); }
        const c = crocCanvas(e.st === 'lunge', e.st === 'flip');
        blitRot(c, e.x, Y, -e.ang + Math.PI);
        D.g.globalAlpha = 1;
        // the eyes: closed while floating (a log?), wide and bright once awake
        const hx = e.x + Math.sin(e.ang) * 10, hy = Y - Math.cos(e.ang) * 10;
        if (e.st === 'eyes' || e.st === 'lunge') { const on = e.st === 'lunge' || (e.t >> 2) & 1; D.px(hx - 2, hy, on ? 'l' : 'm'); D.px(hx + 2, hy, on ? 'l' : 'm'); if (e.st === 'eyes') { D.text('!', hx + 5, hy - 12, 'p', { sh: '0' }); } }
        if (e.st === 'dazed') for (let k = 0; k < 3; k++) { const a = f / 8 + k * 2.1; D.px(hx + Math.cos(a) * 5, hy - 4 + Math.sin(a) * 2, 'l'); }
        if (e.st === 'float' || e.st === 'eyes') ring(e.x, Y, 9, this.V.T.water[3], 1.8);
        return false;
      }
      case 'pir': if (e.st === 'rip') { const k = e.t / 40; for (let r = 0; r < 3; r++) { const rr = 2 + ((e.t + r * 6) % 18) / 2; ring(e.x, Y, rr, (e.t >> 2) & 1 ? 'q' : 'p', 0.6); } return false; } return true;
      case 'coco': { const g = D.g; g.globalAlpha = 0.55; ell(e.x, Y, 3 + Math.max(0, 5 - e.z / 8), 2, '1'); g.globalAlpha = 1; return true; }
      case 'hippo': return this.drawHippo(e, Y);
      case 'drip': { if (e.st === 'drip' || e.st === 'fall') { const g = D.g, k = e.st === 'fall' ? 1 : e.t / 56; g.globalAlpha = 0.6; ell(e.x, Y, 2 + k * 5, 1 + k * 2, '0'); g.globalAlpha = 1; } if (e.st === 'drip' && e.t % 14 < 2) ring(e.x, Y, 2, '6'); return e.st === 'fall'; }
      case 'bat': if (e.z) { D.g.globalAlpha = 0.4; ell(e.x, Y, 4, 2, '0'); D.g.globalAlpha = 1; } return true;
      case 'snake': return true;
      case 'monkey': return true;
      case 'wave': { const p = (f / 6 + e.x) % 6; for (let k = -10; k <= 10; k++) { const yy = Y - Math.abs(k) * 0.4 + Math.sin((k + f / 3) / 2) * 0.8; D.px(e.x + k, yy, Math.abs(k) < 6 ? '7' : this.V.T.water[3]); if (p < 3) D.px(e.x + k, yy - 2, this.V.T.water[3]); } return false; }
      case 'torch': return true;
      case 'crystal': D.spr('crys', e.x - 4, Y - 6); if ((f + e.y) % 50 < 3) D.px(e.x - 1, Y - 4, '7'); return false;
    }
    return false;
  },
  drawPickup(e, Y) {
    const z = e.z || 0, yy = Y - z;
    if (e.what === 'log') blitRot(logCanvas(false), e.x, yy, 0.4);
    else if (e.what === 'gem') D.spr('gem', e.x - 3, yy - 3);
    else { D.spr('coin0', e.x - 5, yy - 3); D.spr('coin0', e.x, yy - 1); D.spr('coin1', e.x - 2, yy - 5); }
  },
  drawEntHigh(e, sy) {
    const S = this.S, Y = sy(e.y), f = S.frame;
    switch (e.k) {
      case 'pickup': this.drawPickup(e, Y); break;
      case 'pir': { const z = e.z || 0, up = e.st === 'leap' ? (e.t < 15) : false; D.spr('pir' + ((f >> 2) & 1), e.x - 5, Y - z - 3, { flip: (e.tx || e.x) < e.x0 }); if (e.st === 'leap' && e.t < 3) ring(e.x0, sy(e.y0), 4, '7'); break; }
      case 'coco': D.spr('coco', e.x - 2, Y - e.z - 2); break;
      case 'bat': D.spr('bat' + ((f >> 2) & 1), e.x - 6, Y - (e.z || 0) - 4); break;
      case 'drip': { const z = e.z || 0; D.rect(e.x - 2, Y - z - 8, 4, 8, '2'); D.rect(e.x - 1, Y - z - 1, 2, 2, '3'); D.px(e.x - 1, Y - z - 7, '4'); break; }
      case 'monkey': this.drawMonkey(e, Y); break;
      case 'snake': this.drawSnake(e, Y); break;
      case 'torch': { const ff = (f >> 3) & 1; D.spr('torch' + ff, e.x - 2, Y - 8); break; }
    }
  },
  drawMonkey(e, Y) {
    const x = e.x, dir = e.side ? -1 : 1;
    // the tree it sits in: a crown, its branch over the bank
    const g = D.g; V.palm(g, x, Y, 14, this.V.T, e.oi || 3);
    if (e.st === 'hit') { const k = Math.min(1, e.t / 40); D.spr('monkey0', x - 6 + dir * k * 20, Y - 6 + k * 10, { flip: dir < 0, rot: k * 4 }); if (e.t < 30) D.text('EEK!', x, Y - 18, 'p', { a: 'c' }); return; }
    D.spr(e.arm > 0 ? 'monkey1' : 'monkey0', x - 6, Y - 7, { flip: dir < 0 });
  },
  drawSnake(e, Y) {
    const x = e.x, bx = e.bx, dir = e.side ? -1 : 1, f = this.S.frame;
    if (e.st === 'off') return;
    // the branch from the bank, its leaves
    for (let k = 0; k <= e.reach + 6; k++) { const xx = bx + dir * (k - 4), yy = Y - 2 + Math.sin(k / 9) * 2; D.rect(xx, yy, 1, 3, k % 7 === 0 ? 'e' : 'd'); D.px(xx, yy, 'c'); if (k % 9 === 4) { D.rect(xx - 1, yy - 4, 3, 3, 'h'); D.px(xx, yy - 4, 'g'); } }
    // the snake: coils on the branch, then hangs down toward the water (toward the raft = down the screen)
    const drop = e.st === 'gone' ? e.drop + (e.fy || 0) : e.drop;
    for (let k = 0; k < 5; k++) D.rect(x - 6 + k * 3, Y - 3 + (k % 2), 3, 2, k % 2 ? 'h' : 'i');
    for (let k = 0; k < drop; k++) { const sx = x + Math.sin((k + f / 3) / 3) * 1.5; D.rect(sx - 1, Y + k, 3, 1, k % 4 < 2 ? 'h' : 'i'); if (k % 4 === 0) D.px(sx, Y + k, 'm'); }
    D.spr('snake' + ((f >> 3) & 1), x - 2, Y + drop - 1, { rot: e.st === 'gone' ? f * 0.3 : 0 });
  },
  drawHippo(e, Y) {
    const f = this.S.frame;
    if (e.st === 'under' || e.st === 'gone') return false;
    if (e.st === 'bubble') { for (let k = 0; k < 5; k++) { const a = k * 1.3 + e.t * 0.05, r = 4 + (k * 3 + e.t) % 9; if ((e.t + k * 7) % 12 < 8) ring(e.x + Math.cos(a) * r, Y + Math.sin(a) * r * 0.7, 1 + ((e.t + k) % 3 === 0), '7'); } return false; }
    const k = e.st === 'up' ? Math.min(1, e.t / 12) : Math.max(0, 1 - e.t / 30);
    if (k <= 0) return false;
    const g = D.g; g.globalAlpha = k < 1 ? 0.5 + k / 2 : 1;
    ell(e.x, Y + 1, 13, 15, '1'); ell(e.x, Y, 12, 14, '9'); ell(e.x - 2, Y - 2, 8, 10, '8'); ell(e.x - 3, Y - 4, 4, 5, '6');
    // the head toward the raft (down the screen), ears, eyes, nostrils; the yawn shows pink
    const hy = Y + 12;
    if (e.yawn > 0) { ell(e.x, hy, 9, 7, '1'); ell(e.x, hy, 8, 6, 't'); D.rect(e.x - 6, hy - 6, 2, 3, '7'); D.rect(e.x + 4, hy - 6, 2, 3, '7'); D.rect(e.x - 6, hy + 4, 2, 2, '7'); D.rect(e.x + 4, hy + 4, 2, 2, '7'); }
    else { ell(e.x, hy, 8, 5, '9'); ell(e.x - 1, hy - 1, 6, 3, '8'); D.px(e.x - 3, hy + 2, '1'); D.px(e.x + 3, hy + 2, '1'); }
    D.rect(e.x - 9, Y - 6, 3, 3, '1'); D.rect(e.x + 6, Y - 6, 3, 3, '1'); D.px(e.x - 8, Y - 5, 's'); D.px(e.x + 7, Y - 5, 's');
    D.rect(e.x - 5, Y + 4, 2, 2, '0'); D.rect(e.x + 3, Y + 4, 2, 2, '0'); D.px(e.x - 5, Y + 4, '7'); D.px(e.x + 3, Y + 4, '7');
    g.globalAlpha = 1;
    ring(e.x, Y, 15, '7', 1.1);
    return false;
  },
  drawFx(sy) {
    for (const f of this.S.fx) {
      const Y = sy(f.y) - (f.z || 0);
      if (f.k === 'drop') D.px(f.x, Y, f.t > 8 ? f.c || '7' : this.V.T.water[3]);
      else if (f.k === 'ring') ring(f.x, sy(f.y), f.r, f.t > 8 ? '7' : this.V.T.water[3], 0.7);
      else if (f.k === 'spark') D.px(f.x, Y, f.t & 2 ? f.c : '7');
      else if (f.k === 'star') { D.px(f.x, Y, 'l'); if (f.t > 10) { D.px(f.x - 1, Y, 'm'); D.px(f.x + 1, Y, 'm'); D.px(f.x, Y - 1, 'm'); D.px(f.x, Y + 1, 'm'); } }
      else if (f.k === 'chip') D.rect(f.x, Y, 2, 1, f.t > 12 ? 'c' : 'd');
      else if (f.k === 'half') {   // a snapped half log: tumbles off, floats a moment, sinks (drawn lower and lower into the water)
        if (f.t < 24 && (f.t & 1)) continue;
        blitRot(halfLog(f.top), f.x, Y + (f.t < 30 ? (30 - f.t) * 0.15 : 0), f.ang);
        if (f.z <= 0 && f.t % 12 === 0) this.S.fx.push({ k: 'ring', x: f.x, y: f.y, r: 2, r1: 7, t: 14 });
      }
    }
  },
  drawHud() {
    const S = this.S, R = S.R;
    D.rect(0, 0, SW, OY, '0');
    D.text('1UP', 4, 4, 'q'); D.text(D.num(S.score), 32, 4, '7');
    D.text('HI', 132, 4, 'q'); D.text(D.num(Math.max(S.score, this.hi())), 152, 4, '7');
    D.rect(0, OY + PH, SW, SH - OY - PH, '0');
    const by = OY + PH + 3;
    // RAFT: one mark per log — the raft's whole life (no spare rafts). On the last log the gauge blinks red: LAST LOG
    const last = R && R.logs === 1 && !S.tut && ['play', 'ready'].includes(S.mode), blink = last && (S.frame >> 3) & 1;
    D.text('RAFT', 3, by, blink ? 'p' : '8', { sh: false });
    for (let i = 0; i < LOGS_MAX; i++) { const x = 38 + i * 5, on = R && i < R.logs; D.rect(x, by - 1, 4, 8, on ? (blink ? 'p' : 'd') : '1'); if (on && !blink) { D.rect(x, by - 1, 4, 1, 'b'); D.rect(x + 1, by, 1, 7, 'c'); } }
    if (last) D.text('LAST LOG', 150, by, blink ? 'p' : '7', { a: 'c', sh: false });   // (in the river's name's place)
    else if (!S.tut) D.text('RIVER ' + (S.round > 1 ? S.round + '-' : '') + (S.stage + 1), 150, by, 'x', { a: 'c', sh: false });
    // SPEED: one chevron per log (more logs, a faster raft); gold past the four the raft starts with
    if (R) { D.text('SPD', 196, by, '8', { sh: false }); for (let i = 0; i < LOGS_MAX; i++) { const x = 214 + i * 4, on = i < R.logs, c = !on ? '1' : i >= LOGS_START ? 'm' : 'x'; for (let k = 0; k < 3; k++) { D.px(x + k, by + k, c); D.px(x + k, by + 6 - k, c); } } }
    // the flood clock, big at the top of the river; red and blinking in the last ten seconds
    if (this.def().tl && !S.boss && ['play', 'ready', 'dying'].includes(S.mode)) {
      const sec = Math.ceil((S.left || 0) / 60), low = sec <= 10, c = low ? ((S.frame >> 3) & 1 ? 'p' : '7') : S.ringT > 0 ? ((S.frame >> 2) & 1 ? 'x' : '7') : '7';
      const g = D.g, cx = S.tut ? 214 : 120, ty = S.tut ? OY + 58 : OY;   // in training 7 the lesson's caption has the top: the clock sits at the right below it
      g.globalAlpha = 0.8; D.rect(cx - 20, ty, 40, 28, '0'); g.globalAlpha = 1; D.rect(cx - 20, ty + 28, 40, 1, low ? 'p' : '4');
      D.text('TIME', cx, ty + 2, low ? 'p' : 'x', { a: 'c', sh: false }); D.text(String(sec), cx, ty + 11, c, { a: 'c', s: 2 });
    }
    if (S.surf > 20) D.text('SURF', 120, OY + 32, (S.frame >> 2) & 1 ? 'x' : '7', { a: 'c' });
  },
  banner(txt, c, dy) { const y = 150 + (dy || 0); D.rect(0, y - 6, SW, 20, '0'); D.rect(0, y - 6, SW, 1, c); D.rect(0, y + 13, SW, 1, c); D.text(txt, 120, y, c, { a: 'c' }); },
  // training 6: a blinking HOP! over the raft as it nears a waterfall's lip (from about 22 px before it: a hop from there on carries over), and a
  // marker on the lip itself, so the moment to hop is plain to see
  drawLipCue() {
    const S = this.S, R = S.R; if (R.z > 0 || R.fall > 0) return;
    for (const f of this.L.falls) {
      const d = f.y - R.y; if (d < -4 || d > 80) continue;
      const ly = this.sy(f.y), c = d < 22 ? ((S.frame >> 2) & 1 ? 'x' : 'm') : '8';
      D.rect(R.x - 14, ly, 4, 1, c); D.rect(R.x + 10, ly, 4, 1, c);
      if (d < 22) D.text('HOP!', R.x, this.sy(R.y) - 30, c, { a: 'c' });
    }
  },
  drawTutCap() {
    const S = this.S, TL = this.tutLines(); if (!TL || S.mode === 'clear') return;
    const lh = TL.u ? 18 : 10, h = TL.l.length * lh + (TL.u ? 6 : 8), w = Math.min(236, Math.max(...TL.l.map(s => TL.u ? BB.TF.w(s) : D.tw(s))) + 14), x = 120 - (w >> 1), y = OY + 4;
    const g = D.g; g.globalAlpha = 0.85; D.rect(x, y, w, h, '0'); g.globalAlpha = 1;
    D.frame(x, y, w, h, S.tut.ok ? 'm' : '4');
    TL.l.forEach((s, i) => TL.u ? BB.TF.text(s, 120, y + 3 + i * lh, S.tut.ok ? 'm' : '7', { a: 'c' }) : D.text(s, 120, y + 5 + i * lh, S.tut.ok ? 'm' : '7', { a: 'c' }));
    D.text((S.tut.i + 1) + '/' + TUT.length, 236, y + h + 2, '8', { a: 'r', sh: false });
  },
  // the stage card, the screens between stages and the logo: screens.js

  /* ---- the screens out of the game ---- */
  // the title: a slice of river flows behind the logo
  stepTitleRiver() {
    if (!this.titleL) { this.titleL = Rv.makeLevel(STAGES[0]); this.titleV = V.make(this.titleL, 'jungle'); }
  },
  drawAttract() {
    const S = this.S, t = S.t;
    D.clear('0');
    if (S.mode === 'title') {
      this.stepTitleRiver();
      const cam = 1600 + ((t * 1.2) % 1400);
      const ctx = D.g; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, SW, SH); ctx.clip();
      V.drawBase(this.titleV, cam, 0, SH, 0); V.drawWater(this.titleV, cam, 0, SH, t, true); V.drawRocks(this.titleV, cam, 0, SH); V.drawBase(this.titleV, cam, 0, SH, 1);
      ctx.restore();
      D.g.globalAlpha = 0.55; D.rect(0, 30, SW, 84, '0'); D.rect(0, 196, SW, 120, '0'); D.g.globalAlpha = 1;
      this.logo(120, 70);
      const rx = 120 + Math.sin(t / 50) * 30, ry = 172;
      blitRot(raftCanvas(4), rx, ry, Math.sin(t / 40) * 0.08); D.spr('rio1', rx - 6, ry - 8, { flip: Math.sin(t / 50) < 0 }); D.spr('kiki' + ((t >> 3) & 1), rx + 10 + Math.sin(t / 13) * 4, ry - 22);
      if ((t >> 5) % 2 === 0) D.text(BB.startTxt(), 120, 214, 'm', { a: 'c' });
      D.text('NORMAL ' + D.num(this.hi('normal')), 120, 236, 'x', { a: 'c' });
      D.text('ARCADE ' + D.num(this.hi('arcade')), 120, 248, 'x', { a: 'c' });
      D.text('© 2026 CALMDUST', 120, 296, '8', { a: 'c' });
      D.text(BB.coinTxt(), 236, 308, '9', { a: 'r', sh: false });
    } else if (S.mode === 'cast') this.drawCast(t);
    else this.drawScores(t);
  },
  // ---- save support ----
  snapshot() { return JSON.parse(JSON.stringify(this.S, (k, v) => (k === 'from' ? undefined : v))); },
  restore(S) { this.S = S; this.L = this.level(); this.V = V.make(this.L, this.def().theme); S.en = S.en.filter(e => e.k !== 'coco'); S.mode = 'ready'; S.t = 0; },
  canSave() { const m = this.S && this.S.mode; return !this.S.tut && !this.S.boss && (m === 'play' || m === 'ready'); },
  playing() { const m = this.S && this.S.mode; return !!m && !['title', 'cast', 'scores'].includes(m); },
  // the bosses fill these in (bosses.js)
  bossStart() {}, bossStep() {}, bossDraw() {},
};
G.art = { blitRot, raftCanvas, crocCanvas, logCanvas }; G.OPENING = OPENING; G.ENDING = ENDING;
window.RapidGame = G;
BB.add(G);
})();
