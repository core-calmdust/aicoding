/* FIZZ FORCE — BITBOX ARCADE (YOKO 320×240). A side-scrolling run-and-gun: Pip shakes his soda can (waggle the lever
   left-right) to build fizz, then opens it: the spray is his weapon and its recoil his flight. Fizzed Flatbots swell into
   balloons that pop in chains; shaken past full the can runs HOT for a geyser, or bursts in his hand. claude/bitbox-fizz-spec.md is the design; physics.js the movement; stages.js the maps. */
(function () {
'use strict';
const { D, IN } = BB;
const Ph = window.FizzPhys, STAGES = window.FizzStages, T = Ph.T, TS = Ph.TS, K = Ph.K;
const SW = 320, SH = 240, OY = 16, FH = 208;          // playfield: y 16..224 on screen, 13 rows of 16
const PMAX = Ph.PRESS_MAX, SEG = Ph.SEG;
const RECKEY = 'fizz';
const INTRO_Q = ['RUN AND THE CAN FIZZES UP!', 'KEEP YOUR COOL ON THE ICE!', 'SWEET, STICKY, AND STACKED!', 'ALL THE WAY TO THE TOP!'];   // the line Pip shouts on each stage card
const SHAKE_ADD = 15;                                   // pressure per lever reversal (about 7 reversals a segment)
// the can fills by itself as Pip plays: running sloshes it, landings and stomps jolt it, every pop splashes back in.
// Shaking is only a quick top-up, and the one way past full (the hot-can gamble)
const RUN_FILL = 1.15, IDLE_FILL = 0.35, LAND_FILL = 8, STOMP_FILL = 30, POP_FILL = 10;
const SPRAY_HOLD = 8;                                   // B held this long opens the can
const SPRAY_PUFF = 0.45, BUBBLE_PUFF = 1.5;             // fizz one spray blob / one bubble puts into a bot
const BAL_T = 360, POP_R = 46;                          // a balloon floats this long; a pop's ring reaches this far
const OVER_ADD = 10, OVER_MAX = 100, FUSE = 180, FUSE_CUT = 8;   // the hot can: each shake past full, and its fuse
const INV_T = 100;
const TUG = 40;                                          // fizz it takes to blow the Baron's hose back
const MAXB = 3;                                         // bubbles on screen at once

/* ---------------- enemies ---------------- */
// w,h: hit box (feet at y, centred on x); cap: fizz it takes to turn into a balloon; pts (popped); fly: no gravity
const EN = {
  walker: { w: 14, h: 13, cap: 5, pts: 100 },
  hopper: { w: 12, h: 14, cap: 5, pts: 200 },
  drone: { w: 14, h: 10, cap: 4, pts: 200, fly: true },
  turret: { w: 14, h: 15, cap: 8, pts: 300, heavy: true },
  tank: { w: 22, h: 18, cap: 10, pts: 1000, heavy: true },
  bomber: { w: 14, h: 8, cap: 5, pts: 300, fly: true },
  spinner: { w: 14, h: 14, cap: 6, pts: 300 },
};
const CAST = [
  ['pip_stand', 'PIP', 'THE LAST FIZZ IN TOWN', 'p'],
  ['walker0', 'PLONK', 'WALKS. BUMPS. 100', '8'],
  ['hopper0', 'BOING', 'JUMPS AT YOU. 200', 'y'],
  ['drone0', 'WHIRR', 'SWOOPS DOWN. 200', '8'],
  ['turret', 'SPOUT', 'SHOOTS - WATCH THE EYE. 300', 'q'],
  ['tank0', 'BULK', 'SHIELD IN FRONT. 1000', 'A'],
];
const STORY = {
  open: [
    ['BUBBLE TOWN WAS THE FIZZIEST', 'TOWN IN THE WORLD...'],
    ['UNTIL BARON FLAT AND HIS FLATBOTS', 'SUCKED EVERY BUBBLE OUT OF IT.'],
    ['ONE CAN WAS LEFT. ONE KID HAD IT.', 'SHAKE IT, PIP. SHAKE IT HARD!'],
  ],
  end: [
    ['THE BARON FIZZLED OUT.', 'THE FACTORY BURST OPEN...'],
    ['AND EVERY BUBBLE CAME HOME.', 'BUBBLE TOWN SPARKLES AGAIN!'],
  ],
};

function rr(S) { return BB.rng(S); }
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

/* ---------------- backdrops (one 640-wide repeating strip per layer, per theme) ---------------- */
const THEME = {
  plant: { sky: ['I', 'H'], far: '2', farHi: '3', mid: '3', midHi: '4', tile: ['8', '9', '3', '2', '1'], top: '6', plat: ['n', 'o', 'd'], light: 'm' },
  ice: { sky: ['A', 'z'], far: 'z', farHi: 'y', mid: '4', midHi: '5', tile: ['6', '5', '4', '3', '1'], top: '7', plat: ['x', 'y', 'z'], light: 'x' },
  sugar: { sky: ['v', 'H'], far: 'u', farHi: 'w', mid: 'H', midHi: 'v', tile: ['E', 'F', 'd', 'e', '1'], top: 'D', plat: ['t', 'u', 'v'], light: 's' },
  tower: { sky: ['0', 'I'], far: '1', farHi: '2', mid: '2', midHi: '3', tile: ['9', '3', '2', '1', '0'], top: 'p', plat: ['q', 'r', '1'], light: 'p' },
};
function bakeLayers(theme) {
  const th = THEME[theme], far = mk(640, FH), mid = mk(640, FH), fg = far.getContext('2d'), mg = mid.getContext('2d');
  const R = (g, x, y, w, h, c) => { g.fillStyle = BB.PAL[c]; g.fillRect(x, y, w, h); };
  const rnd = seeded(theme.length * 977);
  // far: big tanks, chimneys and gantries in silhouette, with small lit windows
  for (let x = 0; x < 640;) {
    const w = 40 + (rnd() * 60 | 0), h = 60 + (rnd() * 90 | 0), kind = rnd() * 3 | 0;
    if (kind === 0) { R(fg, x, FH - h, w, h, th.far); for (let y = FH - h + 8; y < FH - 12; y += 12) for (let k = x + 6; k < x + w - 6; k += 10) if (rnd() < 0.45) R(fg, k, y, 3, 4, th.farHi); }
    else if (kind === 1) { const cx = x + w / 2; R(fg, cx - 6, FH - h - 30, 12, h + 30, th.far); R(fg, cx - 8, FH - h - 34, 16, 4, th.farHi); R(fg, x, FH - h * 0.55, w, h * 0.55, th.far); }
    else { const rr2 = w / 2; fg.fillStyle = BB.PAL[th.far]; fg.beginPath(); fg.arc(x + rr2, FH - h + rr2, rr2, Math.PI, 0); fg.fill(); R(fg, x, FH - h + rr2, w, h, th.far); R(fg, x + 4, FH - h + rr2 + 6, w - 8, 2, th.farHi); }
    x += w + (rnd() * 24 | 0);
  }
  // mid: pipes along the wall, a big wheel of gears, steam stacks
  for (let y = 30; y < FH - 40; y += 46) { R(mg, 0, y, 640, 6, th.mid); R(mg, 0, y, 640, 1, th.midHi); for (let x = (y * 7) % 60; x < 640; x += 64) { R(mg, x, y - 2, 6, 10, th.midHi); R(mg, x + 1, y - 1, 4, 8, th.mid); } }
  for (let k = 0; k < 4; k++) {
    const cx = 80 + k * 160 + (rnd() * 40 | 0), cy = 60 + (rnd() * 80 | 0), r = 18 + (rnd() * 12 | 0);
    mg.fillStyle = BB.PAL[th.mid]; mg.beginPath(); mg.arc(cx, cy, r, 0, 7); mg.fill();
    for (let a = 0; a < 10; a++) { const an = a / 10 * Math.PI * 2; R(mg, cx + Math.cos(an) * (r + 1) - 3, cy + Math.sin(an) * (r + 1) - 3, 6, 6, th.mid); }
    mg.fillStyle = BB.PAL[th.midHi]; mg.beginPath(); mg.arc(cx, cy, r * 0.45, 0, 7); mg.fill(); mg.fillStyle = BB.PAL[th.mid]; mg.beginPath(); mg.arc(cx, cy, r * 0.25, 0, 7); mg.fill();
  }
  return { far, mid };
}
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function seeded(s) { s = s >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// the stage's tiles, baked once into a long strip (crates, conveyors, syrup and spikes are drawn live)
function bakeTiles(L, theme) {
  const th = THEME[theme], W = L.W, c = mk(W * TS, FH), g = c.getContext('2d');
  const R = (x, y, w, h, k) => { g.fillStyle = BB.PAL[k]; g.fillRect(x, y, w, h); };
  const solid = (cc, r) => { const v = Ph.tile(L, cc, r); return v === T.SOLID || v === T.ICE || v === T.CONVL || v === T.CONVR; };
  for (let r = 0; r < 13; r++) for (let cc = 0; cc < W; cc++) {
    const v = L.g[r * W + cc], x = cc * TS, y = r * TS, ch = L.look[r][cc];
    if (v === T.SOLID || v === T.ICE) {
      const top = !solid(cc, r - 1) && r > 0, ice = v === T.ICE;
      const [a, b, d, e, o] = ice ? ['7', '6', '5', '4', '1'] : th.tile;
      R(x, y, 16, 16, d); R(x + 1, y + 1, 14, 14, b); R(x + 2, y + 2, 12, 12, a); R(x + 3, y + 3, 10, 10, b);
      // plates with rivets, panel lines
      R(x, y + 15, 16, 1, o); R(x + 15, y, 1, 16, e);
      R(x + 2, y + 2, 1, 1, '7'); R(x + 13, y + 2, 1, 1, e); R(x + 2, y + 13, 1, 1, e); R(x + 13, y + 13, 1, 1, e);
      if (((cc * 7 + r * 3) % 5) === 0 && !ice) { R(x + 5, y + 6, 6, 1, e); R(x + 5, y + 9, 6, 1, e); }
      if (top) { R(x, y, 16, 2, ice ? '7' : th.top); R(x, y + 2, 16, 1, ice ? 'x' : th.tile[1]); if (!ice) for (let k = 0; k < 16; k += 4) R(x + k, y + 3, 2, 1, th.tile[3]); else R(x + (cc * 5) % 12, y + 3, 3, 1, '7'); }
      if (ice && ((cc + r) % 3 === 0)) { R(x + 4, y + 5, 1, 4, '7'); R(x + 5, y + 4, 1, 1, '7'); }
    } else if (v === T.PLAT) {
      const [p1, p2, p3] = th.plat;
      R(x, y, 16, 3, p1); R(x, y + 3, 16, 2, p2); R(x, y + 5, 16, 1, '1');
      for (let k = 2; k < 16; k += 6) { R(x + k, y + 1, 1, 1, '7'); }
      R(x + 1, y + 6, 1, 6, p3); R(x + 14, y + 6, 1, 6, p3); R(x + 2, y + 9, 12, 1, p3);   // the rail under the catwalk
    }
  }
  return c;
}

// the flattened streets: the same tiles with every pixel pushed to one of five greys (palette colours only)
function greyCopy(src) {
  const c = mk(src.width, src.height), g = c.getContext('2d'); g.drawImage(src, 0, 0);
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data, G5 = ['0', '1', '9', '8', '7'].map(k => BB.RGB[k]);
  for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const l = (d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15) / 255, q = G5[Math.min(4, Math.round(l * 4.2))]; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; }
  g.putImageData(im, 0, 0); return c;
}

/* ---------------- the game object ---------------- */
const G = {
  id: 'fizz', name: 'FIZZ FORCE', screen: 'yoko', w: SW, h: SH, color: '#45d6a0',
  S: null, L: null, lay: null, strip: null, layKey: '',
  padLabels: { a: 'fzJump', b: 'fzB' },
  noPause: ['entry', 'select', 'continue', 'opening', 'ending'],
  howKeys(touch) {
    return touch
      ? [['✚', 'fzMove'], ['← → ← →', 'fzShake'], ['A', 'fzJump'], ['B', 'fzShot'], ['B ———', 'fzSpray'], ['↓ + B ———', 'fzFly'], ['★', 'fzBal'], ['← → ← → …', 'fzHot'], ['↓ + A', 'fzDrop']]
      : [['← → / A D', 'fzMove'], ['← → ← →', 'fzShake'], ['Z / Space', 'fzJump'], ['X / Shift', 'fzShot'], ['X ———', 'fzSpray'], ['↓ + X ———', 'fzFly'], ['★', 'fzBal'], ['← → ← → …', 'fzHot'], ['↓ + Z', 'fzDrop']];
  },
  keys() { const k = this.tutKeys ? this.tutKeys() : { J: 'A', F: 'B' }; return { A: k.J, B: k.F }; },
  boot() { this.S = this.attractState(); },
  attractState() { return { mode: 'title', t: 0 }; },
  def() { return STAGES[this.S.stage]; },
  boardKey(gm) { return gm === 'arcade' ? RECKEY + '-arcade' : gm === 'easy' ? RECKEY + '-easy' : RECKEY; },
  scores(gm) { if (gm == null) gm = this.S && this.S.gm || 'normal'; const r = BB.load(); return (r.scores && r.scores[this.boardKey(gm)]) || [{ n: 'PIP', s: 50000 }, { n: 'FZZ', s: 40000 }, { n: 'POP', s: 30000 }, { n: 'CAN', s: 25000 }, { n: 'SDA', s: 20000 }, { n: 'BUB', s: 15000 }, { n: 'GAS', s: 10000 }, { n: 'CAP', s: 7000 }, { n: 'BIT', s: 4000 }, { n: 'BOX', s: 2000 }]; },
  hi(gm) { return this.scores(gm)[0].s; },
  contStock() { const r = BB.load(), n = (r.plays && r.plays[RECKEY]) || 0; return Math.min(2, 1 + Math.floor(n / 3)); },
  selectMode() { const r = BB.load(), g = r.gm && r.gm[RECKEY]; this.S = { mode: 'select', t: 0, sel: g === 'easy' ? 0 : g === 'arcade' ? 2 : 1 }; },
  // the DEBUG MENU (js/debug.js, F3 in a build still being made): any stage, any round; the ending
  dbg: {
    stages() { return STAGES.map(s => s.name); }, rounds: 9,
    jump(i, o) { const S = this.S; S.stage = i; if (o.round) S.round = o.round; this.loadStage(true); },
    extra: [{ l: 'ENDING', run(o) { this.newGame(o.mode); const S = this.S; S.stage = STAGES.length - 1; this.loadStage(true); S.mode = 'ending'; S.t = 0; S.sp = 0; Chip.stop(); Chip.play('ending'); } }],
  },
  newGame(gm) {
    gm = gm === 'arcade' || gm === 'easy' ? gm : 'normal';
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    const fresh = !((r.seen || {})[RECKEY]);
    this.S = { mode: 'opening', t: 0, sp: 0, stage: 0, round: 1, score: 0, lives: 3, nextLife: 30000, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm,
      cont: gm === 'arcade' ? 0 : gm === 'easy' ? 2 : this.contStock(), conts: 0, fz: 0, signsOn: fresh }; BB.dipRun(this.S, this.id);   // the operator's DIP settings (core.js)
    Chip.stop(); Chip.play('story');
  },
  maxHp() { return this.S.gm === 'easy' ? 5 : 3; },
  // later rounds: quicker bots, more bullets
  spd() { const S = this.S; return (S.gm === 'easy' ? 0.85 : 1) * Math.min(1.6, 1 + (S.round - 1) * 0.2) * (S.gm === 'arcade' ? 1.1 : 1) * BB.rk(S, 0.08); },   // (× the DIP rank, core.js BB.rk)
  fireMul() { const S = this.S; return (S.gm === 'easy' ? 1.45 : S.gm === 'arcade' ? 0.8 : 1) / Math.min(1.7, 1 + (S.round - 1) * 0.25) / BB.rk(S, 0.1); },
  loadStage(fresh) {
    const S = this.S, def = this.def();
    this.L = Ph.makeLevel(def);
    if (fresh) { S.taken = {}; S.chk = null; S.crates = {}; S.hp = this.maxHp(); S.signN = 0; }
    for (const k in S.crates) this.L.hp[k] = 0, this.L.g[k] = T.E;
    const key = S.stage + '|' + def.theme;
    if (this.layKey !== key) { this.lay = bakeLayers(def.theme); this.strip = bakeTiles(this.L, def.theme); this.grey = greyCopy(this.strip); this.layKey = key; }
    if (fresh || !S.fizzed) S.fizzed = {};
    // the grey tiles of the flattened streets (solid or catwalk) and how many there are
    this.flatN = 0; const L = this.L;
    for (const [c0, c1] of def.flat || []) for (let c = c0; c <= Math.min(c1, L.W - 1); c++) for (let r = 0; r < 13; r++) { const v = L.g[r * L.W + c]; if (v && v !== T.SYRUP && v !== T.SPIKE) this.flatN++; }
    this.respawn();
    S.mode = 'intro'; S.t = 0; S.stageF = S.frame || 0;
    Chip.stop(); Chip.play('start');
  },
  // a life starts at the stage start or the last checkpoint passed
  respawn() {
    const S = this.S, L = this.L;
    const P = Ph.newPlayer(L);
    if (S.chk) { P.x = S.chk.x; P.y = S.chk.y; }
    P.inv = 90; P.hurt = 0;
    S.P = P; S.cam = clamp(P.x - 96, 0, L.W * TS - SW); P.minX = S.cam;
    S.en = []; S.shots = []; S.sprays = []; S.bursts = []; S.esh = []; S.fx = []; S.pops = []; S.over = 0; S.fuse = 0; S.drops = []; S.chain = 0; S.geyT = 0; S.bHeld = 0;
    S.spawned = {}; S.boss = null; S.lock = null; S.bossT = 0; S.frame = S.frame || 0; S.dieT = 0; S.clearT = 0; S.warnT = 0;
    S.hp = this.maxHp();
    if (S.fz < SEG) S.fz = SEG;     // every life starts with one segment in the can
    // anything that was on screen before the checkpoint stays behind
    L.ents.forEach((e, i) => { if (e.x < S.cam - 16) S.spawned[i] = 1; });
  },
  addScore(n, x, y, c) {
    const S = this.S; S.score += n; if (x != null) S.pops.push({ x, y, t: 50, n: String(n), c: c || '7' });
    if (S.score >= S.nextLife * BB.ext(S)) { S.lives++; S.nextLife += 50000; Chip.sfx('oneup'); S.pops.push({ x: S.P.x, y: S.P.y - 40, t: 80, n: '1UP!', c: 'm' }); }
  },

  /* ================= step ================= */
  step() {
    const S = this.S; S.t++;
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores') return this.stepAttract();
    if (S.mode === 'entry') return this.stepEntry();
    if (S.mode === 'select') return this.stepSelect();
    if (S.mode === 'continue') return this.stepContinue();
    if (S.mode === 'opening' || S.mode === 'ending') return this.stepStory();
    if (S.mode === 'gameover') { if (S.t > (S.fin ? 900 : 300) || (S.t > (S.fin ? 150 : 60) && (IN.p('a') || IN.p('st')))) this.afterGame(); return; }
    S.frame++;
    if (S.mode === 'intro') { this.stepWorld(false); if (S.t > 120) { S.mode = 'ready'; S.t = 0; } return; }
    if (S.mode === 'ready') { if (S.t === 1) Chip.play(this.def().music); this.stepWorld(false); if (S.t > 50) { S.mode = 'play'; S.t = 0; } return; }
    if (S.mode === 'dying') return this.stepDying();
    if (S.mode === 'clear') return this.stepClear();
    this.stepPlay();
  },
  stepWorld(live) {
    // presses, conveyors and steam keep moving behind the banners
    this.stepFx();
  },

  /* ---- play ---- */
  stepPlay() {
    const S = this.S, L = this.L, P = S.P;
    const ctl = P.hurt <= 0;
    // B: a tap blows a bubble; held, it opens the can (the spray) while there is pressure left
    // (↓ in the air means "fly": the can opens at once, no bubble first)
    const flyNow = P.st !== 'ground' && IN.h('d') && S.fz > 0 && !S.over;
    if (ctl && IN.p('b')) { if (flyNow) S.bHeld = SPRAY_HOLD - 1; else { S.bHeld = 0; this.fire(); } }
    S.bHeld = ctl && IN.h('b') ? (S.bHeld || 0) + 1 : 0;
    const spraying = S.bHeld >= SPRAY_HOLD && S.fz > 0 && !S.over;
    const inp = ctl ? { l: IN.h('l'), r: IN.h('r'), u: IN.h('u'), d: IN.h('d'), jp: IN.p('a'), jh: IN.h('a'), spray: spraying, pow: S.fz / PMAX } : { jh: false };
    P.minX = S.cam;
    if (P.hurt > 0) P.hurt--;
    const ev = Ph.step(P, inp, L);
    for (const e of ev) {
      if (e === 'jump') { Chip.sfx('jump'); this.dust(P.x, P.y, 3); }
      else if (e === 'land') { Chip.sfx('land'); this.dust(P.x, P.y, 4); this.addFizz(LAND_FILL); }
      else if (e === 'lift') { this.dust(P.x, P.y, 6); }
      else if (e === 'rev') this.shook();
    }
    if (spraying) this.spray(); else if (S.sprayT) { S.sprayT = 0; Chip.sfx('sprayEnd'); }
    // the can fills as Pip moves (and slowly while he stands); not while it is open
    if (!spraying && ctl && S.mode === 'play') this.addFizz(P.st === 'ground' ? IDLE_FILL + RUN_FILL * Math.min(1, Math.abs(P.vx) / K.WALK) : IDLE_FILL);
    if (S.bHeld === SPRAY_HOLD && S.fz <= 0 && !S.over) { Chip.sfx('dud'); S.pops.push({ x: P.x, y: P.y - 34, t: 40, n: 'EMPTY!', c: 'p' }); }
    // the gamble: past full the can is hot. B lets it blow as a geyser; wait too long and it blows in Pip's hand
    if (S.over) {
      S.fuse--;
      if (S.fuse % Math.max(6, S.fuse >> 2) === 0) Chip.sfx('tick');
      if (ctl && IN.p('b')) this.geyser();
      else if (S.fuse <= 0) this.canBlows();
    }
    if (P.inv > 0) P.inv--;
    if (S.geyT > 30) { P.vy = Math.min(P.vy, -3.2); P.st = 'air'; }   // riding the geyser's column
    // ---- camera: only forward; locks on the boss room
    const room = L.boss;
    if (!S.lock && room && P.x > room.x + 40) { S.lock = room.x; S.bossT = 0; Chip.stop(); Chip.sfx('warn'); S.warnT = 150; }
    const target = S.lock != null ? S.lock : Math.min(L.W * TS - SW, Math.max(S.cam, P.x - 140));
    S.cam = S.lock != null ? Math.min(S.lock, S.cam + 3) : target;
    if (S.lock != null && S.cam >= S.lock) { S.cam = S.lock; P.minX = S.lock; if (!S.boss && S.warnT <= 0) this.startBoss(); }
    if (S.warnT > 0) { S.warnT--; if (S.warnT % 30 === 0 && S.warnT > 0) Chip.sfx('warn'); }
    if (P.x + 5 > L.W * TS) P.x = L.W * TS - 5;
    if (P.y < 22) { P.y = 22; if (P.vy < 0) P.vy = 0; }
    // ---- checkpoints
    for (const k of L.checks) if (P.x >= k.x && (!S.chk || S.chk.x < k.x)) { S.chk = { x: k.x, y: k.y }; Chip.sfx('check'); S.pops.push({ x: k.x, y: k.y - 40, t: 70, n: 'CHECK!', c: 'C' }); }
    // ---- spawn what comes into view
    L.ents.forEach((e, i) => {
      if (S.spawned[i] || e.x > S.cam + SW + 24) return;
      S.spawned[i] = 1;
      if (EN[e.type]) S.en.push({ type: e.type, x: e.x, y: e.y, vx: 0, vy: 0, dir: e.x > P.x ? -1 : 1, puff: 0, t: (rr(S) * 60) | 0, st: 'go', home: e.y, flash: 0, id: i });
      else if (!S.taken[i]) S.drops.push({ type: e.type, x: e.x, y: e.y, id: i, t: 0 });
    });
    this.stepEnemies();
    this.stepShots();
    this.stepBursts();
    if (S.boss) this.stepBoss();
    this.stepPickups();
    this.stepFx();
    if (S.shake > 0) S.shake--;
    if (S.chainT > 0 && --S.chainT === 0) S.chain = 0;
    // ---- hazards
    if (P.y > FH + 24) return this.die('fall');
    if (this.touchTile(P, T.SYRUP)) return this.die('sink');
    if (this.touchTile(P, T.SPIKE)) { this.hurt(P.x + P.face, true); P.vy = -4.2; P.st = 'air'; }
    for (const pr of L.presses) { const b = this.pressBox(pr); if (b && hit(this.pbox(), b)) this.hurt(pr.x + 8); }
  },
  touchTile(P, kind) {
    const c0 = Math.floor((P.x - 4) / TS), c1 = Math.floor((P.x + 4) / TS), r0 = Math.floor((P.y - 14) / TS), r1 = Math.floor((P.y - 1) / TS);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (Ph.tile(this.L, c, r) === kind) return true;
    return false;
  },
  pbox() { const P = this.S.P; return { x0: P.x - 4, x1: P.x + 4, y0: P.y - 18, y1: P.y - 1 }; },
  // fizz into the can (never past full here): a chime and a number at each new segment
  addFizz(n, shk) {
    const S = this.S, P = S.P; if (S.fz >= PMAX || S.over || n <= 0) return;
    const was = Math.floor(S.fz / SEG); S.fz = Math.min(PMAX, S.fz + n); const now = Math.floor(S.fz / SEG);
    if (now > was || S.fz >= PMAX) { Chip.sfx(S.fz >= PMAX ? 'full' : 'seg'); S.pops.push({ x: P.x, y: P.y - 34, t: 30, n: S.fz >= PMAX ? 'MAX!' : now + '!', c: S.fz >= PMAX ? 'p' : 'C' }); }
    else if (shk) Chip.sfx('shk');
  },
  shook() {
    const S = this.S, P = S.P;
    if (S.fz < PMAX) this.addFizz(SHAKE_ADD, true);
    else {
      // past full: the can heats up. Each shake raises the geyser's multiplier and shortens the fuse
      if (!S.over) { S.fuse = FUSE; S.pops.push({ x: P.x, y: P.y - 36, t: 50, n: 'DANGER!', c: 'p' }); }
      S.over = Math.min(OVER_MAX, S.over + OVER_ADD); S.fuse -= FUSE_CUT;
      Chip.sfx('over'); S.shake = Math.max(S.shake, 2);
    }
    for (let i = 0; i < 2; i++) S.fx.push({ k: 'drop', x: P.x + P.face * 5 + (rr(S) * 6 - 3), y: P.y - 22, vx: (rr(S) - 0.5) * 1.6, vy: -1 - rr(S) * 1.2, t: 26 });
  },
  // the multiplier the geyser pays: ×2 at the first hot shake, up to ×5
  overMul() { return 1 + Math.min(4, Math.ceil(this.S.over / (OVER_MAX / 4))); },
  canPos() { const P = this.S.P; return { x: P.x + P.ax * 7, y: P.y - 11 + P.ay * 9 }; },
  fire() {
    const S = this.S, P = S.P;
    if (S.shots.length >= MAXB) return;
    const a = { x: P.face, y: IN.h('u') ? -0.8 : 0 }; if (a.y) a.x *= 0.6;
    S.shots.push({ x: P.x + P.face * 7, y: P.y - 12 + a.y * 6, vx: a.x * 4.4 + P.vx * 0.3, vy: a.y * 4.4, t: 0, life: 44, w: S.frame });
    Chip.sfx('shot');
  },
  // the open can: a stream of foam along the aim; each blob carries fizz into what it hits
  spray() {
    const S = this.S, P = S.P;
    S.fz = Math.max(0, S.fz - K.DRAIN); S.sprayT = (S.sprayT || 0) + 1;
    if (S.sprayT % 5 === 1) Chip.sfx('spray');
    const c = this.canPos(), sp = 5.2 + 1.4 * S.fz / PMAX;
    for (let i = 0; i < 2; i++) {
      const j = (rr(S) - 0.5) * 0.28, ax = P.ax * Math.cos(j) - P.ay * Math.sin(j), ay = P.ax * Math.sin(j) + P.ay * Math.cos(j), v = sp * (0.8 + rr(S) * 0.35);
      S.sprays.push({ x: c.x + ax * 3 * i, y: c.y + ay * 3 * i, vx: ax * v + P.vx * 0.5, vy: ay * v + P.vy * 0.5, t: 0, life: 15 + (rr(S) * 5 | 0) });
    }
    if (S.fz <= 0) { Chip.sfx('dud'); S.pops.push({ x: P.x, y: P.y - 34, t: 40, n: 'EMPTY!', c: 'p' }); }
  },
  // the geyser: the hot can is let go. Every bot on screen fills and pops in one chain; Pip rides the column up
  geyser() {
    const S = this.S, P = S.P, mul = this.overMul();
    S.over = 0; S.fz = 0; S.fuse = 0; S.flash = 10; S.shake = 16; S.geyT = 50; S.geyMul = mul;
    Chip.sfx('geyser');
    S.pops.push({ x: P.x, y: P.y - 48, t: 90, n: 'GEYSER x' + mul + '!', c: 'm' });
    P.vy = -5.4; P.st = 'air'; P.inv = Math.max(P.inv, 60);
    for (let i = 0; i < 40; i++) { const a = -Math.PI / 2 + (rr(S) - 0.5) * 1.1; S.fx.push({ k: 'foam', x: P.x, y: P.y, vx: Math.cos(a) * (1 + rr(S) * 3), vy: Math.sin(a) * (2 + rr(S) * 4), t: 40 + (rr(S) * 20 | 0) }); }
    // a wave of fizz from Pip outwards across the screen
    S.bursts.push({ x: P.x, y: P.y - 12, r: 0, rMax: 360, grow: 9, chain: 0, mul, gey: 1 });
    if (S.boss && S.boss.vul) this.puffBoss(S.boss.cap * 0.6 * mul / 3, S.boss.x, 60);
    S.esh.forEach(e => { if (e.shootable || e.k === 'pellet' || e.k === 'coin' || e.k === 'ice' || e.k === 'bomb') { e.dead = 1; this.popFx(e.x, e.y, 1); } });
  },
  // too late: the can bursts in Pip's hand
  canBlows() {
    const S = this.S, P = S.P;
    S.over = 0; S.fz = 0; S.fuse = 0; S.shake = 12; S.flash = 6;
    Chip.sfx('burst'); S.pops.push({ x: P.x, y: P.y - 40, t: 70, n: 'KABOOM!', c: 'p' });
    for (let i = 0; i < 30; i++) { const a = rr(S) * Math.PI * 2; S.fx.push({ k: 'foam', x: P.x + P.face * 5, y: P.y - 12, vx: Math.cos(a) * (1 + rr(S) * 3), vy: Math.sin(a) * (1 + rr(S) * 3), t: 40 }); }
    P.inv = 0; this.hurt(P.x + P.face * 10);
    if (S.mode === 'play') { P.vx = -P.face * 3; P.vy = -4.6; }
  },
  stepShots() {
    const S = this.S, L = this.L;
    // bubbles: one blob of fizz each
    for (const s of S.shots) {
      s.t++; s.x += s.vx; s.y += s.vy + Math.sin((s.t + s.w) / 3) * 0.35;
      if (s.t > s.life || s.x < S.cam - 20 || s.x > S.cam + SW + 20) { s.dead = 1; continue; }
      if (this.blobHits(s, BUBBLE_PUFF, 3)) { s.dead = 1; this.popFx(s.x, s.y, 0); }
    }
    S.shots = S.shots.filter(s => !s.dead);
    // the spray
    for (const s of S.sprays) {
      s.t++; s.x += s.vx; s.y += s.vy; s.vy += 0.06; s.vx *= 0.97;
      if (s.t > s.life) { s.dead = 1; continue; }
      if (this.blobHits(s, SPRAY_PUFF, 4)) { s.dead = 1; if (S.frame % 2) this.foam(s.x, s.y, 1, 0); }
    }
    S.sprays = S.sprays.filter(s => !s.dead);
    // enemy bullets
    const P = S.P, pb = this.pbox();
    for (const e of S.esh) {
      e.t++;
      if (e.k === 'bomb' || e.k === 'can' || e.k === 'cube') { e.vy += e.g || 0.18; }
      if (e.home) { const a = Math.atan2(P.y - 10 - e.y, P.x - e.x), sp = Math.hypot(e.vx, e.vy); const cur = Math.atan2(e.vy, e.vx); let d = a - cur; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; const nc = cur + clamp(d, -0.03, 0.03); e.vx = Math.cos(nc) * sp; e.vy = Math.sin(nc) * sp; }
      e.x += e.vx; e.y += e.vy;
      if (e.k === 'bomb' || e.k === 'can' || e.k === 'cube') {
        const top = Math.floor(e.y / TS) * TS;
        if (Ph.isTop(Ph.tile(L, Math.floor(e.x / TS), Math.floor(e.y / TS))) && e.vy > 0) {
          if (e.k === 'cube' && (e.bounce || 0) < 2) { e.y = top - 1; e.vy = -e.vy * 0.55; e.bounce = (e.bounce || 0) + 1; Chip.sfx('tink'); }
          else { e.dead = 1; this.boom(e.x, top - 4, 1); Chip.sfx('ebomb'); if (e.k === 'can') S.esh.push({ k: 'puddle', x: e.x, y: top, vx: 0, vy: 0, t: 0, life: 60 }); else S.esh.push({ k: 'blast', x: e.x, y: top, vx: 0, vy: 0, t: 0, life: 14 }); }
        }
      }
      if (e.life && e.t > e.life) e.dead = 1;
      if (e.k !== 'puddle' && e.k !== 'blast' && e.k !== 'wave' && (e.x < S.cam - 30 || e.x > S.cam + SW + 30 || e.y > FH + 20 || e.y < -40)) e.dead = 1;
      if (e.k === 'pellet' || e.k === 'shell' || e.k === 'coin' || e.k === 'missile' || e.k === 'ice') { if (Ph.isSolid(Ph.tile(L, Math.floor(e.x / TS), Math.floor(e.y / TS)))) { e.dead = 1; this.popFx(e.x, e.y, 0); } }
      if (e.dead || P.inv > 0 || S.geyT > 0) continue;
      const r = e.r || 3;
      let eb;
      if (e.k === 'puddle') eb = { x0: e.x - 12, x1: e.x + 12, y0: e.y - 4, y1: e.y };
      else if (e.k === 'blast') eb = { x0: e.x - 14, x1: e.x + 14, y0: e.y - 14, y1: e.y };
      else if (e.k === 'wave') eb = { x0: e.x - 6, x1: e.x + 6, y0: e.y - (e.hgt || 10), y1: e.y };
      else eb = { x0: e.x - r, x1: e.x + r, y0: e.y - r, y1: e.y + r };
      if (hit(pb, eb)) { this.hurt(e.x); if (e.k !== 'puddle' && e.k !== 'blast' && e.k !== 'wave') e.dead = 1; }
    }
    S.esh = S.esh.filter(e => !e.dead);
  },
  // a blob of fizz (bubble or spray) against walls, crates, bots, balloons, the boss and shootable bullets
  blobHits(s, puff, r) {
    const S = this.S, L = this.L;
    const c = Math.floor(s.x / TS), row = Math.floor(s.y / TS), v = Ph.tile(L, c, row);
    if (v === T.CRATE) { const k = row * L.W + c; L.hp[k] -= puff >= 1 ? 1 : 0.12; if (L.hp[k] <= 0) this.breakCrate(c, row); else if (puff >= 1) Chip.sfx('tink'); this.fizzTile(c, row); return true; }
    if (Ph.isSolid(v)) { this.fizzTile(c, row); return true; }
    const sb = { x0: s.x - r, x1: s.x + r, y0: s.y - r, y1: s.y + r };
    for (const e of S.en) {
      if (e.dead || !hit(sb, this.ebox(e))) continue;
      // a balloon: a bubble bursts it; the spray only blows it along (herd them together, then pop one)
      if (e.bal) { if (puff >= 1) this.popEnemy(e, 0); else { e.vx = clamp((e.vx || 0) + s.vx * 0.05, -2, 2); e.vy += s.vy * 0.03; } return true; }
      // BULK's shield: fizz from the front, below the hatch, splashes off
      if (e.type === 'tank' && Math.sign(s.vx) === -e.dir && Math.abs(s.vx) > Math.abs(s.vy) * 0.5 && s.y > e.y - 14) { if (puff >= 1 || S.frame % 4 === 0) { Chip.sfx('tink'); this.spark(s.x, s.y); } return true; }
      this.inflate(e, puff, s.vx);
      return true;
    }
    if (S.boss && S.boss.st === 'suck' && S.boss.t > 40 && !S.boss.stun) {
      const nz = this.nozzle();
      if (Math.hypot(s.x - nz.x, s.y - nz.y) < 22) {
        const b = S.boss; b.tug = (b.tug || 0) + puff * 2.2;
        if (b.tug >= TUG) { b.tug = 0; S.pops.push({ x: nz.x, y: nz.y - 24, t: 70, n: 'BACKFIRE!', c: 'm' }); Chip.sfx('backfire'); b.puff = b.cap; b.calm = 0; this.puffBoss(0.01, nz.x, nz.y); }
        else if (S.frame % 3 === 0) { Chip.sfx('bhit'); this.spark(nz.x, nz.y); }
        return true;
      }
    }
    if (S.boss && S.boss.vul) for (const b of this.bossBoxes()) if (hit(sb, b)) { this.puffBoss(puff, s.x, s.y); return true; }
    for (const e of S.esh) if (!e.dead && e.shootable && Math.abs(e.x - s.x) < r + 4 && Math.abs(e.y - s.y) < r + 4) { e.hp = (e.hp || 2) - puff; if (e.hp <= 0) { e.dead = 1; this.boom(e.x, e.y, 0); this.addScore(50, e.x, e.y - 8); } return true; }
    return false;
  },
  // fizz lands on a grey street tile: it and its neighbours get their colour back
  // a crate shot to pieces (3 hits): gone for the rest of the stage (S.crates keeps it gone after a miss, loadStage)
  breakCrate(c, r) {
    const S = this.S, L = this.L, k = r * L.W + c, x = c * TS + 8, y = r * TS + 8;
    L.g[k] = T.E; L.hp[k] = 0; S.crates[k] = 1;
    this.addScore(50, x, y - 6);
    for (let i = 0; i < 12; i++) S.fx.push({ k: 'chip', x: x + (rr(S) - 0.5) * 12, y: y + (rr(S) - 0.5) * 12, vx: (rr(S) - 0.5) * 3, vy: -1.5 - rr(S) * 2, t: 34, c: 'cde'[i % 3] });
    Chip.sfx('crate');
  },
  isFlat(c) { const f = this.def().flat; if (!f) return false; for (const [a, b] of f) if (c >= a && c <= b) return true; return false; },
  fizzTile(c, r) {
    const S = this.S, L = this.L;
    if (!this.isFlat(c)) return;
    let n = 0;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const cc = c + dc, rr2 = r + dr; if (rr2 < 0 || rr2 > 12 || !this.isFlat(cc)) continue;
      const k = rr2 * L.W + cc, v = L.g[k]; if (!v || v === T.SYRUP || v === T.SPIKE || S.fizzed[k]) continue;
      S.fizzed[k] = S.frame; n++;
    }
    if (n) { this.addScore(10 * n); if (S.frame % 3 === 0) Chip.sfx('color'); for (let i = 0; i < n; i++) S.fx.push({ k: 'spark', x: c * TS + 8 + (rr(S) - 0.5) * 20, y: r * TS + 8 + (rr(S) - 0.5) * 16, vx: 0, vy: -0.6, t: 16 }); }
  },
  fizzPct() { return this.flatN ? Math.round(100 * Object.keys(this.S.fizzed || {}).length / this.flatN) : 0; },
  ebox(e) { const d = EN[e.type], k = 1 + (e.puff / d.cap) * 0.7; return { x0: e.x - d.w * k / 2, x1: e.x + d.w * k / 2, y0: e.y - d.h * k, y1: e.y }; },
  // fizz goes in: the bot swells; full, it turns into a balloon (harmless, floating, poppable, bounces Pip)
  inflate(e, n, push) {
    const S = this.S, d = EN[e.type];
    if (e.bal) return;
    e.puff += n; e.flash = 2; e.calm = 30;
    if (push && !d.heavy) e.x += Math.sign(push) * 0.25;
    if (e.puff >= d.cap) {
      e.puff = d.cap; e.bal = BAL_T; e.vx = 0; e.vy = -0.4; e.st = 'bal';
      Chip.sfx('inflate'); this.addScore(10, e.x, e.y - d.h * 1.7);
    } else if (n >= 1 || S.frame % 6 === 0) Chip.sfx('puff');
  },
  // a balloon bursts: points doubled by the chain it belongs to, and a ring of fizz that fills (and pops) its neighbours
  popEnemy(e, chain) {
    const S = this.S, d = EN[e.type];
    if (e.dead) return;
    e.dead = 1; this.addFizz(POP_FILL);
    const mul = Math.min(16, 1 << chain) * (S.geyMulNow || 1), pts = d.pts * mul;
    S.chain = Math.max(S.chain || 0, chain + 1); S.chainT = 90;
    this.addScore(pts, e.x, e.y - d.h * 1.7, chain ? 'm' : '7');
    if (chain) S.pops.push({ x: e.x, y: e.y - d.h * 1.7 - 10, t: 50, n: 'CHAIN ' + (chain + 1), c: 'x' });
    Chip.sfx('pop' + Math.min(4, 1 + chain));
    S.shake = Math.max(S.shake, 3 + Math.min(5, chain));
    const cy = e.y - d.h * 0.9;
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; S.fx.push({ k: 'foam', x: e.x, y: cy, vx: Math.cos(a) * 2.2, vy: Math.sin(a) * 2.2, t: 22 }); }
    for (let i = 0; i < 3; i++) S.fx.push({ k: 'bolt', x: e.x, y: cy, vx: (rr(S) - 0.5) * 3, vy: -1.5 - rr(S) * 2, t: 40 });
    S.bursts.push({ x: e.x, y: cy, r: 0, rMax: POP_R + (e.type === 'tank' ? 16 : 0), grow: 4, chain: chain + 1 });
    // drops: BULK always leaves a can; others sometimes a cap, rarely a can
    const q = rr(S);
    if (e.type === 'tank' || q < 0.12) S.drops.push({ type: 'can', x: e.x, y: e.y - 4, t: 0, fall: true, vy: -2.5 });
    else if (q < 0.35) S.drops.push({ type: 'cap', x: e.x, y: e.y - 4, t: 0, fall: true, vy: -2.5 });
  },
  // pop rings spread; whatever they reach fills up, balloons in reach burst a moment later (the chain)
  stepBursts() {
    const S = this.S;
    for (const b of S.bursts) {
      const r0 = b.r; b.r = Math.min(b.rMax, b.r + b.grow);
      for (const e of S.en) {
        if (e.dead) continue;
        const d = EN[e.type], dist = Math.hypot(e.x - b.x, e.y - d.h / 2 - b.y);
        if (dist > b.r || dist < r0 - 12) continue;
        if (b.gey) { if (!e.bal) { e.puff = d.cap; e.bal = BAL_T; e.st = 'bal'; } e.popAt = S.frame + 4 + (dist / 30 | 0); e.popChain = b.chain; e.popMul = b.mul; continue; }
        if (e.bal) { if (!e.popAt) { e.popAt = S.frame + 6; e.popChain = b.chain; } }
        else this.inflate(e, d.cap * 0.75, 0);
      }
      if (b.r >= b.rMax) b.dead = 1;
    }
    S.bursts = S.bursts.filter(b => !b.dead);
    for (const e of S.en) if (e.popAt && S.frame >= e.popAt) { S.geyMulNow = e.popMul || 1; this.popEnemy(e, e.popChain || 0); S.geyMulNow = 1; }
  },
  hurt(fromX, soft) {
    const S = this.S, P = S.P;
    if (P.inv > 0 || S.mode !== 'play' || S.geyT > 0) return;
    S.hp--;
    if (S.hp <= 0) return this.die('hit');
    P.inv = INV_T; P.hurt = 18; P.vx = (P.x < fromX ? -1 : 1) * 1.8; P.vy = -3; P.st = 'air'; P.shake = 0;
    Chip.sfx('hurt'); S.shake = 6;
  },
  die(how) {
    const S = this.S, P = S.P;
    S.mode = 'dying'; S.t = 0; S.how = how; P.vy = how === 'fall' ? 0 : -3.5; S.over = 0;
    Chip.stop(); Chip.sfx(how === 'sink' ? 'sink' : 'die');
  },
  stepDying() {
    const S = this.S, P = S.P;
    if (S.how === 'hit') { if (S.t > 30) { P.vy += 0.2; P.y += P.vy; } }
    else if (S.how === 'sink') { P.y += 0.25; if (S.t % 6 === 0) S.fx.push({ k: 'foam', x: P.x + (rr(S) * 8 - 4), y: P.y - 18, vx: 0, vy: -0.5, t: 30 }); }
    this.stepFx();
    if (S.t === 40) Chip.play('miss');
    if (S.t > 170) {
      S.lives--;
      if (S.lives > 0) { this.respawn(); S.mode = 'ready'; S.t = 0; return; }
      if (S.cont > 0) { S.mode = 'continue'; S.t = 0; S.cs = 0; Chip.stop(); return; }   // no music under the count (the series' rule)
      S.mode = 'gameover'; S.t = 0; Chip.play('over');
    }
  },
  stepContinue() {
    const S = this.S, n = 9 - Math.floor(S.t / 60);
    if (S.t > 20 && (IN.p('l') || IN.p('r') || IN.p('u') || IN.p('d'))) { S.cs ^= 1; Chip.sfx('move'); }
    if (S.t > 30 && (IN.p('a') || IN.p('st'))) {
      if (S.cs === 0) { S.cont--; S.conts++; S.lives = S.lv0 || 3; S.score = 0; S.nextLife = 30000; Chip.sfx('coin'); this.respawn(); S.mode = 'ready'; S.t = 0; return; }
      S.cont = 0; S.mode = 'gameover'; S.t = 0; Chip.sfx('select'); Chip.stop(); Chip.play('over'); return;
    }
    if (n < 0) { S.cont = 0; S.mode = 'gameover'; S.t = 0; Chip.stop(); Chip.play('over'); return; }
    if (S.t % 60 === 0 && S.t > 0) Chip.sfx('tick');
  },
  stepClear() {
    const S = this.S, P = S.P;
    this.stepFx();
    // Pip walks off to the right, can raised
    if (S.t > 60) { P.face = 1; if (P.x < S.cam + SW + 20) P.x += 1.2; P.run = (P.run || 0) + 1; }
    if (S.t === 20) Chip.play('clear');
    if (S.t > 140 && S.hp > 0 && S.t % 8 === 0) { S.hp--; this.addScore(1000); Chip.sfx('tick'); S.hpBonus = (S.hpBonus || 0) + 1; }
    if (S.t > 150 && S.fz >= 20 && S.t % 3 === 0) { S.fz -= 20; this.addScore(20); }
    if (S.t === 200 && this.flatN) { S.townPct = this.fizzPct(); this.addScore(S.townPct * 100); Chip.sfx(S.townPct >= 100 ? 'oneup' : 'gold'); if (S.townPct >= 100) S.pops.push({ x: S.cam + 160, y: 60, t: 120, n: 'PERFECT FIZZ!', c: 'm' }); }
    if (S.t > 330) {
      S.hpBonus = 0;
      if (S.stage === STAGES.length - 1) { S.mode = 'ending'; S.t = 0; S.sp = 0; Chip.play('ending'); return; }
      S.stage++; this.loadStage(true);
    }
  },
  /* ---- story: the opening before stage 1, the ending after the Baron ---- */
  stepStory() {
    const S = this.S, pages = S.mode === 'opening' ? STORY.open : STORY.end;
    if (IN.p('st') && S.mode === 'opening') { this.loadStage(true); return; }
    if (S.t > 40 && (IN.p('a') || S.t > 330)) {
      S.sp++; S.t = 0; Chip.sfx('move');
      if (S.sp >= pages.length) {
        if (S.mode === 'opening') { this.loadStage(true); return; }
        // the end of a round: EASY finishes here; otherwise round 2 with interest
        if (S.gm === 'easy') { S.mode = 'gameover'; S.fin = 1; S.t = 0; Chip.play('allclear'); return; }
        S.round++; S.stage = 0; this.addScore(10000); S.pops = []; this.loadStage(true); return;
      }
    }
  },
  stepSelect() {
    const S = this.S;
    if (IN.p('u') || IN.p('l')) { S.sel = (S.sel + 2) % 3; Chip.sfx('move'); }
    if (IN.p('d') || IN.p('r')) { S.sel = (S.sel + 1) % 3; Chip.sfx('move'); }
    if ((IN.p('a') || IN.p('st')) && S.t > 6) { Chip.sfx('select'); this.newGame(['easy', 'normal', 'arcade'][S.sel]); if (this.onStart) this.onStart(); }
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
    const S = this.S, len = S.mode === 'title' ? 600 : S.mode === 'cast' ? 480 : 420;
    if (S.t > len) { S.mode = S.mode === 'title' ? 'cast' : S.mode === 'cast' ? 'scores' : 'title'; S.t = 0; if (S.mode === 'scores') S.board = ['normal', 'arcade', 'easy'][(this.boardTurn = (this.boardTurn || 0) + 1) % 3]; }
  },

  /* ---------------- enemies ---------------- */
  stepEnemies() {
    const S = this.S, L = this.L, P = S.P, sp = this.spd(), fm = this.fireMul();
    const pb = this.pbox();
    for (const e of S.en) {
      if (e.dead) continue;
      e.t++; if (e.flash > 0) e.flash--;
      const dx = P.x - e.x, adx = Math.abs(dx);
      if (e.bal) { this.stepBalloon(e); continue; }
      if (e.fallBack) { e.vx = 0; this.fall(e); if (e.landed) e.fallBack = 0; else { if (e.y > FH + 40) e.dead = 1; continue; } }
      // fizz leaks back out of a half-filled bot; while it holds some, it is sluggish
      if (e.calm > 0) e.calm--; else if (e.puff > 0) e.puff = Math.max(0, e.puff - 0.02);
      if (e.puff > EN[e.type].cap * 0.4 && e.t % 2) { e.t--; continue; }
      const onFloor = (x, y) => Ph.floorAt(L, x, y) != null;
      if (e.type === 'walker' || e.type === 'tank') {
        const v = (e.type === 'tank' ? 0.32 : 0.6) * sp;
        if (e.type === 'tank' && e.t % 40 === 0 && adx < 200) e.dir = Math.sign(dx) || e.dir;
        const nx = e.x + e.dir * v, ahead = nx + e.dir * (EN[e.type].w / 2);
        if (Ph.boxHitsSolid(L, ahead, e.y) || !onFloor(ahead, e.y)) e.dir = -e.dir; else e.x = nx;
        if (e.type === 'tank' && adx < 230 && e.t % Math.round(150 * fm) === 0) { S.esh.push({ k: 'shell', x: e.x + e.dir * 14, y: e.y - 13, vx: e.dir * 2.2, vy: 0, t: 0, r: 3, shootable: true }); Chip.sfx('eshot'); e.recoil = 8; }
        if (e.recoil > 0) e.recoil--;
      } else if (e.type === 'hopper') {
        if (e.st === 'go') { if (e.t > 50 && adx < 180) { e.st = 'crouch'; e.t = 0; } }
        else if (e.st === 'crouch') { if (e.t > 14) { e.st = 'air'; e.vy = -4.4; e.vx = clamp(dx / 40, -1.5, 1.5) * sp; e.dir = Math.sign(dx) || 1; Chip.sfx('boing'); } }
        else { this.fall(e); if (e.vy === 0 && e.landed) { e.st = 'go'; e.t = (rr(S) * 30) | 0; e.vx = 0; } }
      } else if (e.type === 'drone') {
        if (e.st === 'go') {
          e.x += clamp(dx * 0.01, -0.7, 0.7) * sp; e.y = e.home + Math.sin(e.t / 26) * 10;
          if (adx < 34 && P.y > e.y + 20 && e.t > 60) { e.st = 'dive'; e.t = 0; e.tx = P.x; Chip.sfx('dive'); }
        } else if (e.st === 'dive') { e.y += 2.4 * sp; e.x += clamp((e.tx - e.x) * 0.05, -1, 1); if (e.y > P.y - 4 || e.t > 70 || Ph.isSolid(Ph.tile(L, Math.floor(e.x / TS), Math.floor((e.y + 2) / TS)))) { e.st = 'back'; e.t = 0; } }
        else { e.y -= 1.2 * sp; if (e.y <= e.home) { e.y = e.home; e.st = 'go'; e.t = 0; } }
        e.dir = Math.sign(dx) || 1;
      } else if (e.type === 'turret') {
        e.dir = Math.sign(dx) || 1;
        const per = Math.round(110 * fm);
        e.warn = adx < 230 && e.t % per > per - 24;
        if (adx < 230 && e.t % per === 0) { const a = Math.atan2(P.y - 10 - (e.y - 12), dx); S.esh.push({ k: 'pellet', x: e.x + e.dir * 7, y: e.y - 12, vx: Math.cos(a) * 1.9 * sp, vy: Math.sin(a) * 1.9 * sp, t: 0, r: 2 }); Chip.sfx('eshot'); }
      } else if (e.type === 'bomber') {
        e.dir = e.dir || -1; e.x += e.dir * 0.9 * sp; e.y = e.home + Math.sin(e.t / 20) * 3;
        if ((e.dir < 0 && e.x < S.cam + 20) || (e.dir > 0 && e.x > S.cam + SW - 20)) e.dir = -e.dir;
        if (adx < 14 && (e.cool || 0) <= 0) { S.esh.push({ k: 'bomb', x: e.x, y: e.y + 4, vx: e.dir * 0.4, vy: 0.5, t: 0, r: 3 }); e.cool = Math.round(80 * fm); Chip.sfx('drop'); }
        if (e.cool > 0) e.cool--;
      } else if (e.type === 'spinner') {
        if (e.st === 'go' && adx < 200) { e.st = 'roll'; e.dir = Math.sign(dx) || -1; }
        if (e.st === 'roll') { e.vx = e.dir * 1.35 * sp; this.fall(e, true); }
      }
      if (e.x < S.cam - 64 || e.y > FH + 40) { e.dead = 1; continue; }
      if (hit(pb, this.ebox(e))) this.hurt(e.x);
    }
    S.en = S.en.filter(e => !e.dead);
  },
  // a balloon: rises slowly and bobs; Pip landing on it pops it and bounces off; its time up, it sags back into a bot
  stepBalloon(e) {
    const S = this.S, P = S.P, d = EN[e.type];
    e.bal--;
    const top = 40 + (e.id % 5) * 6;
    e.vy = e.y - d.h > top ? Math.max(-0.5, e.vy - 0.02) : e.vy * 0.9 + 0.01;
    e.y += e.vy; e.x += Math.sin((e.t + e.id * 17) / 24) * 0.25 + (e.vx || 0); e.vx = (e.vx || 0) * 0.94;
    if (Ph.boxHitsSolid(this.L, e.x, e.y - d.h * 1.6)) { e.y -= e.vy; e.vy = 0; }
    const b = this.ebox(e);
    if (S.mode === 'play' && hit(this.pbox(), b)) {
      if (P.vy > 0.5 && P.y < b.y0 + 8) { P.vy = -5.6; P.st = 'air'; Chip.sfx('boing'); this.addFizz(STOMP_FILL); this.popEnemy(e, 0); return; }   // stomp: pop and bounce
      e.vx = Math.sign(e.x - P.x) * 0.8;   // a nudge
    }
    if (e.bal < 90 && (e.bal >> 2) % 2) e.flash = 1;
    if (e.bal <= 0) { e.bal = 0; e.puff = 0; e.st = 'go'; e.t = 0; e.vy = 0; Chip.sfx('deflate'); if (!d.fly) { e.fallBack = 1; e.home = e.y; } else e.home = e.y; }
  },
  // gravity + walls for the walking kinds (hopper in the air, spinner)
  fall(e, roll) {
    const L = this.L; e.landed = false;
    const nx = e.x + e.vx;
    if (Ph.boxHitsSolid(L, nx + Math.sign(e.vx) * 6, e.y - 1)) { if (roll) { e.dir = -e.dir; e.vx = -e.vx; } else e.vx = 0; } else e.x = nx;
    if (!roll || Ph.floorAt(L, e.x, e.y) == null || e.vy < 0) {
      e.vy = Math.min(4.5, e.vy + 0.24);
      const ny = e.y + e.vy, top = Math.floor(ny / TS) * TS;
      if (e.vy > 0 && e.y <= top && ny >= top && Ph.floorAt(L, e.x, top) != null) { e.y = top; e.vy = 0; e.landed = true; }
      else if (e.vy < 0 && Ph.boxHitsSolid(L, e.x, ny)) e.vy = 0;
      else e.y = ny;
    }
  },

  /* ---------------- pick-ups ---------------- */
  stepPickups() {
    const S = this.S, P = S.P, L = this.L;
    for (const d of S.drops) {
      d.t++;
      if (d.fall) { d.vy = Math.min(3, d.vy + 0.2); const ny = d.y + d.vy, top = Math.floor(ny / TS) * TS; if (d.vy > 0 && d.y <= top && ny >= top && Ph.floorAt(L, d.x, top) != null) { d.y = top; d.fall = false; } else d.y = ny; if (d.y > FH + 20) d.dead = 1; }
      if (d.t > 600 && d.id == null) { d.dead = 1; continue; }   // drops from bots fade away after 10 s
      if (Math.abs(P.x - d.x) < 11 && P.y - 20 < d.y && P.y > d.y - 16 && S.mode === 'play') {
        d.dead = 1; if (d.id != null) S.taken[d.id] = 1;
        if (d.type === 'can') { const was = S.fz; S.fz = Math.min(PMAX, S.fz + SEG); this.addScore(50, d.x, d.y - 18, 'C'); Chip.sfx('can'); if (was >= PMAX) this.addScore(450); }
        else if (d.type === 'cap') { this.addScore(100, d.x, d.y - 16); Chip.sfx('cap'); }
        else if (d.type === 'gold') { this.addScore(1000, d.x, d.y - 16, 'm'); Chip.sfx('gold'); }
        else if (d.type === 'heart') { if (S.hp < this.maxHp()) { S.hp++; S.pops.push({ x: d.x, y: d.y - 18, t: 50, n: 'LIFE +1', c: 'p' }); } else this.addScore(500, d.x, d.y - 18, 'p'); Chip.sfx('heart'); }
        else if (d.type === 'oneup') { S.lives++; S.pops.push({ x: d.x, y: d.y - 18, t: 80, n: '1UP!', c: 'm' }); Chip.sfx('oneup'); }
        this.sparkle(d.x, d.y - 8, 6);
      }
      if (d.x < S.cam - 32) d.dead = 1;
    }
    S.drops = S.drops.filter(d => !d.dead);
  },

  /* ---------------- presses ---------------- */
  pressCycle(pr) { return (this.S.frame + pr.c * 23) % 150; },
  // the head's bottom y: up at the top, slams down to the floor, waits, winds back up
  pressY(pr) {
    const c = this.pressCycle(pr), floor = this.pressFloor(pr), up = pr.top + 26, dn = floor;
    if (c < 80) return up;
    if (c < 92) return up + (c - 80) / 12 * 2;            // the warning shudder (drawn shaking)
    if (c < 100) return up + (dn - up) * ((c - 92) / 8) ** 2;
    if (c < 120) return dn;
    return dn + (up - dn) * ((c - 120) / 30);
  },
  pressFloor(pr) { if (pr.fl != null) return pr.fl; const L = this.L; let r = pr.r + 1; while (r < 13 && !Ph.isTop(Ph.tile(L, pr.c, r))) r++; pr.fl = r * TS; return pr.fl; },
  pressBox(pr) { const y = this.pressY(pr), c = this.pressCycle(pr); if (c < 93 || c > 128) return null; return { x0: pr.x + 1, x1: pr.x + 15, y0: y - 14, y1: y }; },

  /* ---------------- bosses ---------------- */
  startBoss() {
    const S = this.S, def = this.def(), rx = this.L.boss.x, fy = 11 * TS;
    const base = { type: def.boss, t: 0, ph: 0, st: 'in', vul: false, flash: 0, x: rx + 240, y: fy, dieT: 0 };
    const CAP = { vendo: 40, chiller: 30, grinder: 40, baron: 46 }[def.boss];
    base.cap = Math.round(CAP * (1 + (S.round - 1) * 0.3) * (S.gm === 'easy' ? 0.75 : 1)); base.puff = 0;
    base.pops = base.maxPops = def.boss === 'baron' ? 4 : 3;
    if (def.boss === 'chiller') { base.x = rx + 220; base.y = 60; }
    if (def.boss === 'grinder') { base.x = rx + 160; base.y = 40; base.cy = 40; }
    if (def.boss === 'baron') { base.x = rx + 250; }
    S.boss = base; Chip.play('boss');
  },
  bossBoxes() {
    const b = this.S.boss; if (!b) return [];
    if (b.type === 'vendo') return [{ x0: b.x - 28, x1: b.x + 28, y0: b.y - 96 + (b.hopY || 0), y1: b.y + (b.hopY || 0) }];
    if (b.type === 'chiller') return [{ x0: b.x - 24, x1: b.x + 24, y0: b.y - 20, y1: b.y + 20 }];
    if (b.type === 'grinder') return [{ x0: b.x - 14, x1: b.x + 14, y0: b.cy - 10, y1: b.cy + 22 }];
    if (b.type === 'baron') return b.ph < 2 ? [{ x0: b.x - 26, x1: b.x + 26, y0: b.y - 70, y1: b.y - 8 }] : [{ x0: b.x - 26, x1: b.x + 26, y0: b.y - 30, y1: b.y + 14 }];
    return [];
  },
  // the Baron's hose mouth (in front of him, low on the roller, under him in the air)
  nozzle() { const b = this.S.boss, air = b.ph >= 2 && b.y < 11 * TS - 20; return air ? { x: b.x - 30, y: b.y + 22 } : { x: b.x - 52, y: b.y - 26 }; },
  // fizz into the boss: it swells; full, it bursts (one of its POPS gone) and sags for a moment, then fills again
  puffBoss(n, x, y) {
    const S = this.S, b = S.boss; if (!b || !b.vul || b.dieT || b.stun) return;
    if (b.type === 'grinder' && b.st === 'grind') n *= 1.5;   // the core is low and open while it grinds
    if (b.type === 'chiller' && b.st === 'vent' && b.t > 20) n *= 1.5;   // defrosting, door open
    b.puff += n; b.calm = 40; b.flash = 2; this.addScore(Math.max(1, Math.round(n * 4)));
    if (S.frame % 4 === 0) { Chip.sfx('bhit'); this.spark(x, y); }
    if (b.puff < b.cap) return;
    b.pops--; b.puff = 0; b.stun = 70; b.flash = 12; S.shake = 14; S.flash = 6;
    Chip.sfx('bigpop'); this.addScore(3000 * S.round, b.x, 50, 'm');
    const bx = this.bossBoxes()[0], cx = (bx.x0 + bx.x1) / 2, cy = (bx.y0 + bx.y1) / 2;
    for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; S.fx.push({ k: 'foam', x: cx, y: cy, vx: Math.cos(a) * (2 + rr(S) * 2), vy: Math.sin(a) * (2 + rr(S) * 2), t: 34 }); }
    S.bursts.push({ x: cx, y: cy, r: 0, rMax: 120, grow: 6, chain: 1 });
    S.pops.push({ x: cx, y: Math.max(40, bx.y0 - 10), t: 60, n: 'POP!', c: 'x' });
    if (b.pops <= Math.floor(b.maxPops / 2) && !b.half) { b.half = 1; b.ph = Math.max(b.ph, 1); S.pops.push({ x: b.x, y: 40, t: 60, n: 'ANGRY!', c: 'p' }); if (b.type === 'baron') { b.st = 'lift'; b.t = 0; b.ph = 2; } }
    if (b.pops <= 0) { b.pops = 0; b.dieT = 1; b.vul = false; Chip.stop(); Chip.sfx('bossdie'); S.esh = []; this.addScore(20000 * S.round, b.x, 60, 'm'); }
  },
  stepBoss() {
    const S = this.S, b = S.boss, P = S.P, rx = this.L.boss.x, fy = 11 * TS, fm = this.fireMul(), sp = this.spd();
    b.t++; if (b.flash > 0) b.flash--;
    if (b.calm > 0) b.calm--; else if (b.puff > 0) b.puff = Math.max(0, b.puff - 0.05);
    if (b.stun > 0 && !b.dieT) { b.stun--; if (b.stun === 0 && b.st !== 'in') { b.st = b.type === 'grinder' ? 'up' : b.type === 'baron' && b.ph >= 2 ? 'lift' : 'idle'; b.t = 0; b.tug = 0; } }
    if (b.dieT) {
      b.dieT++;
      if (b.dieT % 6 === 0) { const bx = this.bossBoxes()[0] || { x0: b.x - 20, x1: b.x + 20, y0: b.y - 40, y1: b.y }; this.boom(bx.x0 + rr(S) * (bx.x1 - bx.x0), bx.y0 + rr(S) * (bx.y1 - bx.y0), 2); Chip.sfx('bigboom'); S.shake = 4; }
      if (b.dieT > 160) { S.boss = null; S.mode = 'clear'; S.t = 0; P.inv = 999; }
      return;
    }
    const pb = this.pbox();
    const touch = box => { if (hit(pb, box)) this.hurt(b.x); };
    if (b.stun > 0) {
      // sagging after a POP: no attacks, just wobble (the ice blocks below still slide)
    } else if (b.type === 'vendo') {
      // VENDO-MAX: a giant vending machine. Toss cans (they fizz on the floor) · spit coins low/high · hop and slam
      if (b.st === 'in') { b.x = Math.max(rx + 268, b.x - 1); if (b.x <= rx + 268) { b.st = 'idle'; b.t = 0; b.vul = true; } }
      else if (b.st === 'idle') { if (b.t > (b.ph ? 40 : 70)) { b.st = ['toss', 'coins', 'hop'][b.n = ((b.n || 0) + 1) % 3]; b.t = 0; } }
      else if (b.st === 'toss') {
        const n = b.ph ? 5 : 3;
        if (b.t > 30 && (b.t - 30) % 18 === 0 && (b.t - 30) / 18 < n) { const k = (b.t - 30) / 18, tx = clamp(P.x + (k - (n - 1) / 2) * 36, rx + 16, rx + 230), ft = 56, x0 = b.x - 20, y0 = b.y - 62; S.esh.push({ k: 'can', x: x0, y: y0, vx: (tx - x0) / ft, vy: -(0.18 * ft / 2) + (fy - y0) / ft, g: 0.18, t: 0, r: 4, tx }); Chip.sfx('toss'); }
        if (b.t > 30 + n * 18 + 40) { b.st = 'idle'; b.t = 0; }
      } else if (b.st === 'coins') {
        const n = b.ph ? 7 : 5;
        if (b.t > 30 && (b.t - 30) % Math.round(26 * fm + 8) === 0 && b.k2 !== b.t) { b.k2 = b.t; b.ci = (b.ci || 0) + 1; const hi = b.ci % 2 === 0; S.esh.push({ k: 'coin', x: b.x - 30, y: hi ? fy - 30 : fy - 7, vx: -2.3 * sp, vy: 0, t: 0, r: 3 }); Chip.sfx('coinspit'); }
        if (b.t > 30 + n * (Math.round(26 * fm + 8))) { b.st = 'idle'; b.t = 0; }
      } else if (b.st === 'hop') {
        // squat (telegraph) → a hop toward Pip → slam with a shockwave each way → walk home
        if (b.t === 1) { b.hx = b.x; b.tx = clamp(P.x + 40, rx + 90, rx + 268); }
        if (b.t < 30) b.hopY = b.t % 6 < 3 ? 1 : 0;
        else if (b.t < 70) { const k = (b.t - 30) / 40; b.x = b.hx + (b.tx - b.hx) * k; b.hopY = -Math.sin(k * Math.PI) * 50; }
        else if (b.t === 70) { b.hopY = 0; S.shake = 10; Chip.sfx('slam'); for (const d of [-1, 1]) S.esh.push({ k: 'wave', x: b.x + d * 30, y: fy, vx: d * 2.6, vy: 0, t: 0, life: 90, hgt: 12 }); }
        else if (b.t > 110) { b.x = Math.min(rx + 268, b.x + 1.5); if (b.x >= rx + 268) { b.st = 'idle'; b.t = 0; } }
      }
      for (const box of this.bossBoxes()) touch(box);
    } else if (b.type === 'chiller') {
      // CHILLER: a flying freezer. Drops ice blocks (shadow first) that slide and stay a while as steps · a frost wave
      // along the floor (stand on a block or jump) · icicle fans
      // every few attacks it sinks low to DEFROST: the door hangs open, it drips, and fizz goes in half again as well
      if (b.st !== 'vent') b.x += Math.sin(b.t / 50) * 0.8;
      b.x = clamp(b.x, rx + 40, rx + 280); b.hy = b.hy == null ? 56 : b.hy;
      b.hy += ((b.st === 'vent' && b.t < 130 ? 112 : 56) - b.hy) * 0.06; b.y = b.hy + Math.sin(b.t / 23) * (b.st === 'vent' ? 2 : 6);
      if (b.st === 'in') { if (b.t > 60) { b.st = 'idle'; b.t = 0; b.vul = true; } }
      else if (b.st === 'idle') { if (b.t > (b.ph ? 40 : 70)) { b.st = ['blocks', 'wave', 'vent', 'icicles'][b.n = ((b.n || 0) + 1) % 4]; b.t = 0; } }
      else if (b.st === 'vent') {
        if (b.t === 1) { Chip.sfx('warnlo'); S.pops.push({ x: b.x, y: 40, t: 50, n: 'DEFROST!', c: 'C' }); }
        if (b.t > 30 && b.t < 130 && S.frame % 4 === 0) S.fx.push({ k: 'drop', x: b.x + (rr(S) - 0.5) * 44, y: b.y + 22, vx: 0, vy: 0.5, t: 30 });
        if (b.t > (b.ph ? 150 : 170)) { b.st = 'idle'; b.t = 0; }
      }
      else if (b.st === 'blocks') {
        const n = b.ph ? 3 : 2;
        if (b.t % 50 === 1 && b.t < n * 50) { const tx = clamp(P.x + (rr(S) - 0.5) * 40, rx + 24, rx + 296); S.esh.push({ k: 'shadow', x: tx, y: fy, vx: 0, vy: 0, t: 0, life: 40 }); b.drop = (b.drop || []).concat([{ x: tx, at: b.t + 40 }]); Chip.sfx('warnlo'); }
        for (const d of b.drop || []) if (d.at === b.t) { S.blocks = (S.blocks || []).concat([{ x: d.x, y: -10, vy: 2, t: 0, dir: Math.sign(P.x - d.x) || 1 }]); }
        if (b.t > n * 50 + 60) { b.st = 'idle'; b.t = 0; b.drop = []; }
      } else if (b.st === 'wave') {
        if (b.t === 30) { const d = P.x < rx + 160 ? 1 : -1; S.esh.push({ k: 'wave', x: d > 0 ? rx - 4 : rx + 324, y: fy, vx: d * 2.2 * sp, vy: 0, t: 0, life: 160, hgt: 14, frost: 1 }); Chip.sfx('frost'); }
        if (b.t < 30 && b.t % 6 === 0) Chip.sfx('warnlo');
        if (b.t > 150) { b.st = 'idle'; b.t = 0; }
      } else if (b.st === 'icicles') {
        if (b.t === 30 || (b.ph && b.t === 70)) { for (let k = -2; k <= 2; k++) { const a = Math.PI / 2 + k * 0.32; S.esh.push({ k: 'ice', x: b.x, y: b.y + 16, vx: Math.cos(a) * 2.2 * sp, vy: Math.sin(a) * 2.2 * sp, t: 0, r: 3 }); } Chip.sfx('eshot'); }
        if (b.t > 110) { b.st = 'idle'; b.t = 0; }
      }
      for (const box of this.bossBoxes()) touch(box);
    } else if (b.type === 'grinder') {
      // GRINDER: a sugar-crusher on a rail. Its claw follows Pip, stops (shadow), drops and grinds the floor; while it
      // grinds the core hangs low and takes more damage. Between grinds it spits bouncing sugar cubes.
      b.cy = b.cy == null ? 40 : b.cy;
      if (b.st === 'in') { if (b.t > 60) { b.st = 'track'; b.t = 0; b.vul = true; } }
      else if (b.st === 'track') { b.x += clamp(P.x - b.x, -1.4 * sp, 1.4 * sp); b.cy = 40; if (b.t > (b.ph ? 70 : 100)) { b.st = 'aim'; b.t = 0; S.esh.push({ k: 'shadow', x: b.x, y: fy, vx: 0, vy: 0, t: 0, life: 36, w: 20 }); Chip.sfx('warnlo'); } if (b.t % Math.round(60 * fm) === 30) { for (const d of [-1, 1]) S.esh.push({ k: 'cube', x: b.x, y: b.cy + 24, vx: d * (0.8 + rr(S)), vy: -2, g: 0.16, t: 0, r: 3 }); Chip.sfx('toss'); } }
      else if (b.st === 'aim') { if (b.t > 36) { b.st = 'drop'; b.t = 0; } }
      else if (b.st === 'drop') { b.cy = Math.min(fy - 22, b.cy + 6); if (b.cy >= fy - 22) { b.st = 'grind'; b.t = 0; S.shake = 8; Chip.sfx('slam'); } }
      else if (b.st === 'grind') { if (b.t % 6 === 0) { Chip.sfx('grind'); for (let i = 0; i < 2; i++) S.fx.push({ k: 'sugar', x: b.x + (rr(S) - 0.5) * 24, y: fy - 2, vx: (rr(S) - 0.5) * 3, vy: -1 - rr(S) * 2, t: 24 }); } if (b.t > (b.ph ? 60 : 80)) { b.st = 'up'; b.t = 0; } }
      else if (b.st === 'up') { b.cy = Math.max(40, b.cy - 3); if (b.cy <= 40) { b.st = 'track'; b.t = 0; } }
      // the claw's jaws hurt; the core (above them) is the target
      touch({ x0: b.x - 16, x1: b.x + 16, y0: b.cy + 14, y1: b.cy + 26 });
    } else if (b.type === 'baron') {
      // BARON FLAT: on his roller — sends flat-rollers along the floor (jump them), homing flat-missiles (shoot them down);
      // at half health he takes off and stamps from the air (shadows), then lands to roll again
      if (b.st === 'in') { b.x = Math.max(rx + 250, b.x - 1); if (b.x <= rx + 250) { b.st = 'idle'; b.t = 0; b.vul = true; } }
      else if (b.st === 'idle') { b.y = fy; if (b.t > (b.ph ? 40 : 60)) { b.st = b.ph >= 2 ? ['stamp', 'suck', 'missiles', 'stamp', 'roll', 'suck'][b.n = ((b.n || 0) + 1) % 6] : ['roll', 'missiles', 'suck'][b.n = ((b.n || 0) + 1) % 3]; b.t = 0; b.tug = 0; if (b.st === 'stamp' && b.ph >= 2) b.st = 'lift'; } }
      else if (b.st === 'suck') {
        // the hose: it drinks the fizz out of Pip's can and drags him in. Spray straight into it to blow it back
        const nz = this.nozzle(), on = b.t > 40 && b.t < 260;
        if (b.t < 40 && b.t % 10 === 0) Chip.sfx('warnlo');
        if (on) {
          if (b.t % 8 === 0) Chip.sfx('suck');
          const dx = nz.x - P.x, dy = nz.y - (P.y - 10), d = Math.hypot(dx, dy) || 1, pull = 0.16 * sp * Math.min(1, 140 / d);
          if (S.mode === 'play' && !P.inv) { P.x += dx / d * pull * 4.5; if (P.st !== 'ground') P.vy += dy / d * pull * 0.5; if (!S.over) S.fz = Math.max(0, S.fz - 0.8); }
          if (S.frame % 2 === 0) { const a = rr(S) * Math.PI * 2, r = 30 + rr(S) * 40; S.fx.push({ k: 'suck', x: nz.x + Math.cos(a) * r, y: nz.y + Math.sin(a) * r, tx: nz.x, ty: nz.y, t: 16 }); }
          b.tug = Math.max(0, (b.tug || 0) - 0.25);
          touch({ x0: nz.x - 8, x1: nz.x + 8, y0: nz.y - 8, y1: nz.y + 8 });
        }
        if (b.t > 280) { b.st = b.ph >= 2 ? 'lift' : 'idle'; b.t = 0; b.tug = 0; }
      }
      else if (b.st === 'roll') {
        if (b.t === 20 || (b.ph && b.t === 75)) { S.esh.push({ k: 'roller', x: b.x - 34, y: fy - 11, vx: -2.1 * sp, vy: 0, t: 0, r: 11 }); Chip.sfx('roll'); }
        if (b.t > 140) { b.st = 'idle'; b.t = 0; }
      } else if (b.st === 'missiles') {
        if (b.t % 40 === 20 && b.t < (b.ph ? 140 : 100)) { S.esh.push({ k: 'missile', x: b.x - 10, y: b.y - 70, vx: -1.2, vy: -1.2, t: 0, r: 4, home: true, shootable: true, life: 300 }); Chip.sfx('missile'); }
        if (b.t > 160) { b.st = 'idle'; b.t = 0; }
      } else if (b.st === 'lift') { b.y = Math.max(70, b.y - 2); if (b.y <= 70) { b.st = 'hover'; b.t = 0; } }
      else if (b.st === 'hover') {
        b.x += clamp(P.x - b.x, -1.6 * sp, 1.6 * sp); b.y = 70 + Math.sin(b.t / 10) * 3;
        if (b.t === 50) { S.esh.push({ k: 'shadow', x: b.x, y: fy, vx: 0, vy: 0, t: 0, life: 30, w: 26 }); Chip.sfx('warnlo'); }
        if (b.t > 80) { b.st = 'stomp'; b.t = 0; }
      } else if (b.st === 'stomp') {
        b.y = Math.min(fy - 14, b.y + 7);
        if (b.y >= fy - 14) { if (b.t2 !== 1) { b.t2 = 1; S.shake = 10; Chip.sfx('slam'); for (const d of [-1, 1]) S.esh.push({ k: 'wave', x: b.x + d * 26, y: fy, vx: d * 2.4, vy: 0, t: 0, life: 80, hgt: 10 }); } if (b.t > 40) { b.t2 = 0; b.st = (b.stomps = (b.stomps || 0) + 1) % 3 ? 'lift' : 'land'; b.t = 0; } }
      } else if (b.st === 'land') { b.y = fy; b.x = Math.min(rx + 250, b.x + 2); if (b.x >= rx + 250) { b.st = 'idle'; b.t = 0; } }
      for (const box of this.bossBoxes()) touch(box);
    }
    // the ice blocks of the CHILLER: fall, then slide slowly toward Pip; Pip can stand on them
    if (S.blocks) {
      for (const k of S.blocks) {
        k.t++;
        if (k.vy) { k.y += k.vy; k.vy += 0.3; if (k.y >= fy) { k.y = fy; k.vy = 0; S.shake = 4; Chip.sfx('thud'); } if (!P.inv && hit(pb, { x0: k.x - 12, x1: k.x + 12, y0: k.y - 16, y1: k.y })) this.hurt(k.x); }
        else { k.x += k.dir * 0.25; if (k.x < rx + 12 || k.x > rx + 308) k.dir = -k.dir; }
        if (k.t > 330) k.dead = 1;
      }
      S.blocks = S.blocks.filter(k => !k.dead);
      this.blockStand();
    }
  },
  // the blocks are solid from above: let Pip land and stand on them (simple, outside the tile physics)
  blockStand() {
    const S = this.S, P = S.P;
    for (const k of S.blocks) {
      if (k.vy) continue;
      const top = k.y - 16;
      if (P.x > k.x - 14 && P.x < k.x + 14 && P.vy >= 0 && P.y >= top && P.y <= top + 5 && P.st !== 'ground') { P.y = top; P.vy = 0; P.st = 'ground'; P.onFloor = T.ICE; P.coyote = 0; P.onBlock = k; }
    }
    if (P.onBlock) {
      const k = P.onBlock;
      if (k.dead || !(P.x > k.x - 14 && P.x < k.x + 14) || P.st !== 'ground' || P.vy < 0) P.onBlock = null;
      else { P.y = k.y - 16; P.x += k.dir * 0.25; P.st = 'ground'; }
    }
  },

  /* ---------------- effects ---------------- */
  foam(x, y, n, dir, spd) { const S = this.S; for (let i = 0; i < n; i++) S.fx.push({ k: 'foam', x, y, vx: (dir || 0) * (0.5 + rr(S)) + (rr(S) - 0.5) * 0.8, vy: spd ? spd * (0.6 + rr(S) * 0.6) : -(0.3 + rr(S)), t: 18 + (rr(S) * 10 | 0) }); },
  dust(x, y, n) { for (let i = 0; i < n; i++) this.S.fx.push({ k: 'dust', x: x + (i - n / 2) * 3, y: y - 1, vx: (i - n / 2) * 0.25, vy: -0.3, t: 14 }); },
  sparkle(x, y, n) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; this.S.fx.push({ k: 'spark', x, y, vx: Math.cos(a) * 1.2, vy: Math.sin(a) * 1.2, t: 18 }); } },
  spark(x, y) { for (let i = 0; i < 4; i++) this.S.fx.push({ k: 'spark', x, y, vx: (this.S.frame % 3 - 1) + (i - 1.5) * 0.6, vy: -0.5 - i * 0.3, t: 10 }); },
  popFx(x, y, lv) { const S = this.S; S.fx.push({ k: 'ring', x, y, t: 10 + lv * 3, r: 2 + lv * 2 }); },
  boom(x, y, big) { this.S.fx.push({ k: 'boom', x, y, t: 0, big }); },
  stepFx() {
    const S = this.S;
    for (const f of S.fx) {
      f.t--; if (f.k === 'boom') { f.t += 2; if (f.t > 24) f.t = -1; continue; }
      f.x += f.vx || 0; f.y += f.vy || 0;
      if (f.k === 'drop' || f.k === 'chip' || f.k === 'bolt' || f.k === 'sugar') f.vy += 0.15;
      if (f.k === 'foam') { f.vy -= 0.02; f.vx *= 0.96; }
      if (f.k === 'suck') { f.x += (f.tx - f.x) * 0.18; f.y += (f.ty - f.y) * 0.18; }
    }
    S.fx = S.fx.filter(f => f.t > 0 || (f.k === 'boom' && f.t >= 0));
    for (const p of S.pops) { p.t--; p.y -= 0.35; }
    S.pops = S.pops.filter(p => p.t > 0);
  },

  /* ================= drawing ================= */
  draw(ctx) {
    const S = this.S; D.use(ctx);
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores') return this.drawAttract();
    if (S.mode === 'entry') return this.drawEntry();
    if (S.mode === 'select') return this.drawSelect();
    if (S.mode === 'opening' || S.mode === 'ending') return this.drawStory();
    if (S.mode === 'gameover' && S.fin) return this.drawTheEnd();
    const L = this.L, th = THEME[this.def().theme];
    const sh = S.shake ? [((S.frame * 7) % 5) - 2, ((S.frame * 3) % 5) - 2] : [0, 0];
    const cam = Math.round(S.cam);
    D.clear('0');
    ctx.save(); ctx.translate(sh[0], OY + sh[1]);
    // sky gradient (two bands), far and mid layers with parallax
    D.rect(0, 0, SW, FH, th.sky[0]); for (let y = 0; y < 60; y += 4) D.rect(0, FH - 60 + y, SW, 4, (y / 4) % 2 ? th.sky[1] : th.sky[0]); D.rect(0, FH - 40, SW, 40, th.sky[1]);
    const fx = Math.round(cam * 0.25) % 640, mx = Math.round(cam * 0.55) % 640;
    ctx.drawImage(this.lay.far, -fx, 0); ctx.drawImage(this.lay.far, 640 - fx, 0);
    ctx.drawImage(this.lay.mid, -mx, 0); ctx.drawImage(this.lay.mid, 640 - mx, 0);
    this.drawAmbient(th, cam);
    ctx.translate(-cam, 0);
    this.drawSigns(cam);
    this.drawVents(cam);
    ctx.drawImage(this.strip, cam, 0, SW, FH, cam, 0, SW, FH);
    this.drawFlat(cam);
    this.drawLive(cam, th);
    this.drawChecks();
    for (const d of S.drops) this.drawDrop(d);
    for (const pr of L.presses) if (pr.x > cam - 32 && pr.x < cam + SW + 16) this.drawPress(pr);
    if (S.boss) this.drawBoss();
    if (S.blocks) for (const k of S.blocks) this.drawBlock(k);
    for (const e of S.en) this.drawEnemy(e);
    for (const e of S.esh) this.drawEShot(e);
    this.drawPlayer();
    for (const s of S.shots) this.drawShot(s);
    this.drawSpray();
    this.drawBursts();
    this.drawFx();
    for (const p of S.pops) { const w = D.tw(p.n) / 2 + 2; D.text(p.n, clamp(p.x, cam + w, cam + SW - w), p.y - 8, p.c, { a: 'c' }); }
    ctx.restore();
    if (S.flash > 0) { if (S.flash-- & 1) { ctx.globalAlpha = 0.5; D.rect(0, 0, SW, SH, '7'); ctx.globalAlpha = 1; } }
    this.drawHud();
    if (S.warnT > 0 && (S.warnT >> 3) % 2) { D.rect(0, 92, SW, 34, 'r'); D.rect(0, 94, SW, 30, 'q'); D.text('WARNING!', 160, 98, 'l', { a: 'c', s: 2 }); D.text('A HUGE FLATBOT IS COMING', 160, 115, '7', { a: 'c' }); }
    if (S.mode === 'intro') this.drawIntro();
    if (S.mode === 'ready' && (S.t >> 3) % 4 !== 3) this.banner('READY!', 'm');
    if (S.mode === 'clear') this.drawClear();
    if (S.mode === 'gameover') this.drawOver();
    if (S.mode === 'continue') this.drawContinue();
  },
  drawAmbient(th, cam) {
    const S = this.S, f = S.frame;
    // rising bubbles in the far air (the town's fizz, sucked to the factory), slow and pale
    for (let i = 0; i < 14; i++) {
      const x = ((i * 53 + 17) - cam * 0.4 + 6400) % 340 - 10, y = FH - ((f * (0.2 + (i % 3) * 0.08) + i * 37) % (FH + 20));
      D.px(x, y, th.farHi); if (i % 3 === 0) { D.px(x + 1, y, th.farHi); D.px(x, y + 1, th.farHi); }
    }
  },
  // grey over the flattened streets' tiles not fizzed yet; a just-fizzed tile flashes white once
  drawFlat(cam) {
    const S = this.S, L = this.L, f = this.def().flat; if (!f) return;
    const c0 = Math.floor(cam / TS), c1 = c0 + 21;
    for (const [a, b] of f) for (let c = Math.max(a, c0); c <= Math.min(b, c1, L.W - 1); c++) for (let r = 0; r < 13; r++) {
      const k = r * L.W + c, v = L.g[k]; if (!v || v === T.SYRUP || v === T.SPIKE) continue;
      const t = S.fizzed[k];
      if (!t) D.g.drawImage(this.grey, c * TS, r * TS, TS, TS, c * TS, r * TS, TS, TS);
      else if (S.frame - t < 6) D.rect(c * TS, r * TS, TS, TS, '7');
    }
    // a hint over a grey street: the town's name board, faded
    for (const [a] of f) if (a * TS > cam - SW && a * TS < cam + SW) { const pct = this.zonePct(a); if (pct < 100) D.text('BUBBLE TOWN ' + pct + '%', a * TS + 8, 22, pct > 60 ? 'C' : '8'); }
  },
  zonePct(a) {
    const S = this.S, L = this.L, f = this.def().flat.find(z => z[0] === a); let n = 0, m = 0;
    for (let c = f[0]; c <= Math.min(f[1], L.W - 1); c++) for (let r = 0; r < 13; r++) { const k = r * L.W + c, v = L.g[k]; if (!v || v === T.SYRUP || v === T.SPIKE) continue; n++; if (S.fizzed[k]) m++; }
    return n ? Math.round(100 * m / n) : 100;
  },
  drawSigns(cam) {
    const S = this.S, L = this.L, sg = this.def().signs; if (!sg || !sg.length) return;
    const k = this.keys();
    for (const s of L.signs) {
      if (s.x > cam + SW || s.x + 112 < cam) continue;
      const kind = sg[s.i]; if (!kind) continue;
      const x = s.x, y = s.y, w = 104, h = 46, f = S.frame;
      D.rect(x + 12, y + h, 3, FH, '2'); D.rect(x + w - 15, y + h, 3, FH, '2');   // posts
      D.rect(x - 1, y - 1, w + 2, h + 2, '1'); D.rect(x, y, w, h, '0'); D.frame(x + 1, y + 1, w - 2, h - 2, 'C');
      for (let i = 0; i < w; i += 8) D.px(x + i + ((f >> 3) % 8), y + 1, (i >> 3) % 2 ? 'm' : 'C');   // chasing bulbs
      const cx = x + 22, cy = y + 24;
      if (kind === 'shake') {
        // the can fills by itself as Pip runs (bubbles rise out of it); the gauge fills along
        const fr = (f >> 3) % 3; D.spr('pip_run' + fr, cx - 8, cy - 8 + (fr === 1 ? -1 : 0)); D.spr('can', cx + 4, cy + 2);
        for (let i = 0; i < 3; i++) D.px(cx + 6 + i * 2, cy - 2 - ((f + i * 9) % 18) / 2, i % 2 ? '7' : 'B');
        D.text('RUN =', x + 44, y + 8, 'C'); D.text('FIZZ UP', x + 44, y + 20, '7');
        for (let i = 0; i < 4; i++) D.rect(x + 44 + i * 13, y + 32, 11, 6, i <= (f >> 5) % 4 ? 'C' : '2');
      } else if (kind === 'spray') {
        const ph = f % 90, on = ph > 20 && ph < 70, back = on ? (ph - 20) * 0.5 : ph >= 70 ? 25 : 0;
        D.spr('pip_stand', cx - 8 - back * 0.4, cy - 8); D.spr('can', cx - 2 - back * 0.4, cy + 2);
        if (on) for (let i = 0; i < 6; i++) D.px(cx + 6 - back * 0.4 + ((f * 3 + i * 7) % 30), cy + 5 + ((i * 5 + f) % 5) - 2, i % 2 ? '7' : 'B');
        D.text('HOLD ' + k.B, x + 44, y + 8, 'm'); D.text('SPRAY!', x + 44, y + 20, '7'); D.text('PUSHES', x + 44, y + 32, 'C');
      } else if (kind === 'fly') {
        const ph = f % 100, up = ph < 50 ? ph * 0.5 : Math.max(0, 25 - (ph - 50) * 0.5);
        D.spr(up > 2 ? 'pip_jump' : 'pip_stand', cx - 8, cy - 8 - up); D.spr('can_d', cx - 3, cy + 12 - up);
        if (ph < 50) for (let i = 0; i < 5; i++) D.px(cx + ((i * 3 + f) % 5) - 2, cy + 18 - up + i * 3 + ((f >> 1) % 3), i % 2 ? '7' : 'B');
        D.text('↓+' + k.B, x + 44, y + 8, 'm'); D.text('FLY UP', x + 44, y + 20, '7'); D.text('AIM=GO', x + 44, y + 32, 'C');
      } else if (kind === 'pop') {
        const ph = f % 120, sc = ph < 50 ? 1 + ph / 70 : ph < 90 ? 1.7 : 0;
        D.spr('pip_stand', cx - 14, cy - 8); D.spr('can', cx - 8, cy + 2);
        if (sc) { D.g.save(); D.g.translate(cx + 14, cy + 16); D.g.scale(sc, sc); D.spr('walker0', -8, -16 - (ph > 50 ? (ph - 50) * 0.05 : 0)); D.g.restore(); }
        else { D.g.strokeStyle = BB.PAL.x; D.g.beginPath(); D.g.arc(cx + 14, cy + 4, 4 + (ph - 90) * 0.6, 0, 7); D.g.stroke(); }
        D.text('FILL IT', x + 44, y + 8, 'm'); D.text('POP IT', x + 44, y + 20, '7'); D.text('CHAIN!', x + 44, y + 32, 'x');
      } else if (kind === 'hot') {
        const ph = (f >> 3) & 1;
        D.text(ph ? '←' : '→', cx - 12, y + 6, 'm'); D.text(ph ? '→' : '←', cx + 4, y + 6, 'm');
        D.spr(ph ? 'pip_shake' : 'pip_stand', cx - 8, cy - 8); D.spr('can_hot', cx + (ph ? 1 : -2), cy - 6 + (ph ? -6 : 2));
        D.text('MAX AND', x + 44, y + 8, 'p'); D.text('SHAKE ON', x + 44, y + 20, '7'); D.text(k.B + ' BLOW!', x + 44, y + 32, 'm');
      }
    }
  },
  drawVents(cam) {
    const S = this.S, f = S.frame;
    for (const v of this.L.vents) {
      if (v.x1 < cam || v.x0 > cam + SW) continue;
      D.rect(v.x0 + 2, v.bot - 4, 12, 4, '9'); D.rect(v.x0 + 1, v.bot - 5, 14, 1, '8'); D.rect(v.x0 + 5, v.bot - 6, 6, 1, '1');
      for (let i = 0; i < 10; i++) {
        const k = (f * 2.2 + i * 23) % (v.bot - v.top + 16), y = v.bot - 6 - k, x = v.x0 + 8 + Math.sin((f + i * 40) / 9) * (2 + k / 20);
        D.rect(x - 1, y, 2 + (i % 2), 2, k > (v.bot - v.top) * 0.7 ? '6' : '7');
      }
    }
  },
  // the parts of the map that move: conveyors, syrup, spikes, crates
  drawLive(cam, th) {
    const L = this.L, S = this.S, f = S.frame, c0 = Math.max(0, Math.floor(cam / TS) - 1), c1 = Math.min(L.W - 1, c0 + 22);
    for (let r = 0; r < 13; r++) for (let c = c0; c <= c1; c++) {
      const v = L.g[r * L.W + c], x = c * TS, y = r * TS;
      if (v === T.CONVL || v === T.CONVR) {
        D.rect(x, y, 16, 16, '1'); D.rect(x, y + 1, 16, 5, '9'); D.rect(x, y + 1, 16, 1, '8');
        const d = v === T.CONVR ? 1 : -1, o = ((f * d * 0.7) % 8 + 8) % 8;
        for (let k = -8; k < 16; k += 8) { const xx = x + k + o; if (xx >= x && xx < x + 15) { D.rect(xx, y + 3, 2, 1, th.light); D.rect(xx + (d > 0 ? 1 : -1) + (d > 0 ? 0 : 1), y + 2, 1, 3, th.light); } }
        D.rect(x, y + 6, 16, 10, '2'); const rot = (f >> 2) % 2; for (let k = 3; k < 16; k += 6) { D.rect(x + k, y + 9, 4, 4, '9'); D.px(x + k + 1 + rot, y + 10 + rot, '8'); }
        D.rect(x, y + 15, 16, 1, '1');
      } else if (v === T.SYRUP) {
        const top = Ph.tile(L, c, r - 1) !== T.SYRUP;
        D.rect(x, y, 16, 16, 'e'); D.rect(x, y + 8, 16, 8, 'f');
        if (top) { for (let k = 0; k < 16; k++) { const h = Math.round(Math.sin((x + k) / 5 + f / 14) * 1.5); D.rect(x + k, y + 2 + h, 1, 2, 'c'); D.px(x + k, y + 1 + h, 'n'); } if ((c * 7 + (f >> 4)) % 9 === 0) { const b = (f >> 1) % 8; D.px(x + 6, y + 2 - b / 3, 'n'); D.px(x + 7, y + 1 - b / 3, 'G'); } }
      } else if (v === T.SPIKE) {
        for (let k = 0; k < 16; k += 4) { D.rect(x + k + 1, y + 10, 2, 6, '8'); D.rect(x + k + 1, y + 6, 2, 4, '6'); D.px(x + k + 1, y + 5, '7'); D.px(x + k + 2, y + 5, '7'); }
        D.rect(x, y + 15, 16, 1, '9');
      } else if (v === T.CRATE) {
        const hp = L.hp[r * L.W + c];
        D.rect(x, y, 16, 16, 'e'); D.rect(x + 1, y + 1, 14, 14, 'd'); D.rect(x + 2, y + 2, 12, 12, 'c');
        D.rect(x + 2, y + 7, 12, 2, 'd'); for (let k = 2; k < 14; k++) D.px(x + k, y + k, 'd'); D.frame(x + 1, y + 1, 14, 14, 'G');
        D.rect(x + 5, y + 4, 6, 2, '7'); D.text('', 0, 0);   // the label strip
        if (hp < 3) { D.px(x + 4, y + 11, 'f'); D.px(x + 5, y + 12, 'f'); D.px(x + 11, y + 3, 'f'); }
        if (hp < 2) { D.rect(x + 9, y + 9, 1, 4, 'f'); D.rect(x + 6, y + 5, 3, 1, 'f'); }
      }
    }
  },
  drawChecks() {
    const S = this.S;
    for (const k of this.L.checks) {
      const on = S.chk && S.chk.x >= k.x, x = k.x - 6, y = k.y;
      D.rect(x, y - 30, 2, 30, '8'); D.rect(x - 2, y - 2, 6, 2, '9');
      const fy = on ? y - 30 : y - 12, wave = (S.frame >> 3) & 1;
      D.rect(x + 2, fy, 10, 6, on ? 'C' : '9'); D.rect(x + 2, fy, 10, 1, on ? 'B' : '8'); if (wave) D.px(x + 11, fy + 5, on ? 'C' : '9');
    }
  },
  drawDrop(d) {
    const S = this.S, bob = d.fall ? 0 : Math.round(Math.sin((S.frame + d.x) / 12) * 1.5);
    if (d.id == null && d.t > 480 && (d.t >> 2) % 2) return;
    if (d.type === 'can') { D.spr('pickcan', d.x - 4, d.y - 14 + bob); if ((S.frame + d.x) % 40 < 6) D.px(d.x + 3, d.y - 13 + bob, '7'); }
    else if (d.type === 'cap') D.spr('cap', d.x - 4, d.y - 12 + bob);
    else if (d.type === 'gold') D.spr('gold', d.x - 5, d.y - 14 + bob);
    else if (d.type === 'heart') D.spr('heart', d.x - 4, d.y - 12 + bob);
    else if (d.type === 'oneup') D.spr('oneup', d.x - 6, d.y - 15 + bob);
  },
  drawPress(pr) {
    const y = Math.round(this.pressY(pr)), c = this.pressCycle(pr), x = pr.x;
    const shake = c >= 80 && c < 92 ? ((c >> 1) % 2) : 0;
    D.rect(x - 4, pr.top, 24, 8, '2'); D.rect(x - 4, pr.top + 7, 24, 1, '1'); D.rect(x - 2, pr.top + 1, 20, 2, '3');
    D.rect(x + 6, pr.top + 8, 4, y - 14 - pr.top - 8, '9'); D.rect(x + 6, pr.top + 8, 1, y - 14 - pr.top - 8, '8');
    D.rect(x + shake, y - 14, 16, 14, '1'); D.rect(x + 1 + shake, y - 13, 14, 12, '9'); D.rect(x + 1 + shake, y - 13, 14, 2, '8');
    for (let k = 1; k < 15; k += 4) { D.rect(x + k + shake, y - 4, 2, 3, 'm'); D.rect(x + k + 2 + shake, y - 4, 2, 3, '1'); }
    // the warning light
    D.rect(x + 6, pr.top + 2, 4, 3, c >= 70 && c < 100 && (c >> 2) % 2 ? 'p' : 'r');
  },
  drawEnemy(e) {
    const S = this.S, f = S.frame, flip = e.dir < 0, fl = e.flash > 0 && (e.flash & 1);
    const tint = e.bal ? (fl ? { 9: '7', 8: '7' } : { 9: 't', 8: 's', 2: 'u', 3: 'u' }) : fl ? '7' : null;
    const o = { flip, tint }, d = EN[e.type];
    // swelling: drawn scaled about its middle; a balloon gets a string and a shine
    const k = e.bal ? 1.7 + Math.sin(e.t / 9) * 0.05 : 1 + (e.puff / d.cap) * 0.5;
    if (k !== 1) { const g = D.g, cy = e.y - d.h / 2; g.save(); g.translate(e.x, cy); g.scale(k, k * (e.bal ? 0.95 : 1)); g.translate(-e.x, -cy);
      if (e.bal) { D.px(e.x, e.y + 2, '8'); D.px(e.x + 1, e.y + 4, '8'); D.px(e.x, e.y + 6, '8'); } }
    this.drawBot(e, o, f);
    if (k !== 1) { D.g.restore(); if (e.bal) { const r = d.h * 0.85; D.rect(e.x - r * 0.45, e.y - d.h * 1.25, 2, 2, '7'); D.px(e.x - r * 0.45 + 2, e.y - d.h * 1.25 + 2, '7'); } }
    if (e.puff > 0 && !e.bal && (f >> 2) % 2) D.px(e.x + ((f >> 1) % 5) - 2, e.y - d.h * (1 + e.puff / d.cap * 0.5) - 2, 'B');
  },
  drawBot(e, o, f) {
    const tint = o.tint;
    if (e.type === 'walker') D.spr('walker' + ((e.t >> 3) & 1), e.x - 8, e.y - 16, o);
    else if (e.type === 'hopper') D.spr(e.st === 'air' ? 'hopper1' : 'hopper0', e.x - 8, e.y - 16 + (e.st === 'crouch' ? 2 : 0), o);
    else if (e.type === 'drone') D.spr('drone' + ((f >> 1) & 1), e.x - 8, e.y - 12, o);
    else if (e.type === 'turret') { D.spr('turret', e.x - 8, e.y - 16, { flip: e.dir < 0, tint: tint || (e.warn && (f >> 2) & 1 ? { q: 'm', p: 'l' } : null) }); }
    else if (e.type === 'tank') D.spr('tank' + ((e.t >> 3) & 1), e.x - 12 - (e.recoil > 4 ? e.dir : 0), e.y - 20, { flip: e.dir < 0, tint });
    else if (e.type === 'bomber') D.spr('bomber' + ((f >> 2) & 1), e.x - 8, e.y - 12, o);
    else if (e.type === 'spinner') D.spr('spinner' + ((f >> 2) & 1), e.x - 8, e.y - 16, o);
  },
  drawEShot(e) {
    const S = this.S, f = S.frame;
    if (e.k === 'pellet') D.spr('pellet', e.x - 2, e.y - 2);
    else if (e.k === 'shell') { D.rect(e.x - 4, e.y - 2, 8, 4, '1'); D.rect(e.x - 3, e.y - 1, 6, 2, (f >> 2) & 1 ? 'n' : 'm'); }
    else if (e.k === 'bomb') D.spr('bomb', e.x - 3, e.y - 3);
    else if (e.k === 'can') { D.spr('can', e.x - 2, e.y - 4, { rot: e.t / 4 }); }
    else if (e.k === 'coin') { const w = [5, 3, 1, 3][(f >> 2) % 4]; D.rect(e.x - w / 2 - 1, e.y - 4, w + 2, 8, '1'); D.rect(e.x - w / 2, e.y - 3, w, 6, 'm'); if (w > 2) D.px(e.x - 1, e.y - 2, 'l'); }
    else if (e.k === 'puddle') { const a = e.life - e.t; if (a > 10 || (f >> 1) & 1) { D.rect(e.x - 12, e.y - 3, 24, 3, 'C'); D.rect(e.x - 9, e.y - 4, 18, 1, 'B'); for (let i = 0; i < 3; i++) D.px(e.x - 8 + i * 8, e.y - 5 - ((f + i * 7) % 10) / 3, 'B'); } }
    else if (e.k === 'blast') { const r = 4 + e.t; D.g.fillStyle = BB.PAL[e.t < 6 ? 'l' : 'n']; D.g.beginPath(); D.g.arc(e.x, e.y - 4, Math.min(14, r), Math.PI, 0); D.g.fill(); }
    else if (e.k === 'wave') { const h = e.hgt || 10, c = e.frost ? ['7', 'x', 'y'] : ['l', 'n', 'o']; for (let i = 0; i < 3; i++) D.rect(e.x - 5 + i * 3 - (e.vx > 0 ? 6 : -6) * (i / 2), e.y - h + i * 3 + ((f >> 1) % 2), 4, h - i * 3, c[i]); D.rect(e.x - 6, e.y - 2, 12, 2, c[0]); }
    else if (e.k === 'shadow') { const w = e.w || 14, k = e.t / e.life; if ((f >> 1) & 1 || k > 0.5) { D.rect(e.x - w * (0.5 + k * 0.5), e.y - 2, w * (1 + k), 2, '1'); D.rect(e.x - 2, e.y - 3, 4, 1, 'p'); } }
    else if (e.k === 'ice') { D.rect(e.x - 1, e.y - 3, 3, 6, 'x'); D.px(e.x, e.y - 3, '7'); D.px(e.x, e.y + 3, 'y'); }
    else if (e.k === 'cube') { D.rect(e.x - 3, e.y - 3, 6, 6, '1'); D.rect(e.x - 2, e.y - 2, 4, 4, 'D'); D.px(e.x - 2, e.y - 2, '7'); }
    else if (e.k === 'roller') { const g = D.g; g.fillStyle = BB.PAL['1']; g.beginPath(); g.arc(e.x, e.y, 12, 0, 7); g.fill(); g.fillStyle = BB.PAL['9']; g.beginPath(); g.arc(e.x, e.y, 10, 0, 7); g.fill(); const a = e.t / 5; for (let i = 0; i < 4; i++) D.rect(e.x + Math.cos(a + i * Math.PI / 2) * 6 - 1, e.y + Math.sin(a + i * Math.PI / 2) * 6 - 1, 3, 3, '8'); D.rect(e.x - 2, e.y - 2, 4, 4, 'q'); }
    else if (e.k === 'missile') { const a = Math.atan2(e.vy, e.vx); D.g.save(); D.g.translate(e.x, e.y); D.g.rotate(a); D.rect(-6, -2, 10, 4, '8'); D.rect(-6, -2, 10, 1, '7'); D.rect(4, -1, 2, 2, 'q'); D.rect(-8, -3, 2, 6, '9'); D.rect(-10 - (f & 1) * 2, -1, 3, 2, 'n'); D.g.restore(); }
  },
  drawShot(s) { D.spr('bubble', s.x - 2, s.y - 2); },
  drawSpray() {
    const S = this.S, g = D.g;
    for (const s of S.sprays) { const k = s.t / s.life, r = 1.5 + k * 2.5; g.fillStyle = BB.PAL[k < 0.3 ? '7' : k < 0.7 ? 'B' : 'x']; g.beginPath(); g.arc(s.x, s.y, r, 0, 7); g.fill(); }
    // the geyser: a column of foam under Pip while it lasts
    if (S.geyT > 0) { const P = S.P; S.geyT--; for (let i = 0; i < 6; i++) { const y = P.y + i * 18 + ((S.frame * 4) % 18), w = 6 + i * 3 + ((S.frame + i) % 3); g.fillStyle = BB.PAL[i % 2 ? 'B' : '7']; g.beginPath(); g.arc(P.x + Math.sin(S.frame / 3 + i) * 2, y, w, 0, 7); g.fill(); } }
  },
  drawBursts() {
    const g = D.g;
    for (const b of this.S.bursts) { const a = 1 - b.r / b.rMax; g.globalAlpha = Math.max(0.15, a); g.strokeStyle = BB.PAL[b.gey ? 'm' : 'x']; g.lineWidth = b.gey ? 3 : 2; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.stroke(); g.lineWidth = 1; g.globalAlpha = 1; }
  },
  drawBlock(k) {
    const x = k.x - 12, y = k.y - 16, fl = k.t > 280 && (k.t >> 2) % 2;
    if (fl) return;
    D.rect(x, y, 24, 16, 'z'); D.rect(x + 1, y + 1, 22, 14, 'x'); D.rect(x + 2, y + 2, 20, 3, '7'); D.rect(x + 3, y + 7, 2, 5, '7'); D.rect(x + 1, y + 13, 22, 2, 'y');
  },
  drawPlayer() {
    const S = this.S, P = S.P; if (!P) return;
    if (S.mode === 'dying' && S.how === 'fall') return;
    if (P.inv > 0 && P.inv < 900 && S.mode === 'play' && !S.geyT && (P.inv >> 2) % 2) return;
    const f = S.frame, flip = P.face < 0, x = Math.round(P.x - 8), y = Math.round(P.y - 24);
    let name = 'pip_stand';
    const shaking = P.shake > 0, spraying = P.spray > 0 && S.mode === 'play';
    if (S.mode === 'dying') name = 'pip_hurt';
    else if (S.mode === 'clear') name = S.t > 60 ? 'pip_run' + ((S.t >> 3) % 3) : 'pip_cheer';
    else if (P.hurt > 0) name = 'pip_hurt';
    else if (shaking) name = 'pip_shake';
    else if (spraying) name = P.st !== 'ground' ? (P.ay > 0.3 ? 'pip_jump' : 'pip_fall') : P.ay < -0.3 ? 'pip_shake' : 'pip_stand';
    else if (P.st !== 'ground') name = P.vy < 0 ? 'pip_jump' : 'pip_fall';
    else if (Math.abs(P.vx) > 0.2) name = 'pip_run' + ((P.t >> 3) % 3);
    else if ((f % 200) < 6) name = 'pip_blink';
    const bob = name.startsWith('pip_run') && ((P.t >> 3) % 3) === 1 ? -1 : 0;
    D.spr(name, x, y + bob, { flip });
    // the can: in the hand, waggled while shaking, pointed along the spray; hot and swelling past full
    const hot = S.fz >= PMAX && ((f >> 2) & 1 || S.over);
    if (S.mode === 'dying' || name === 'pip_hurt') return;
    const can = S.over ? ((f >> (S.fuse < 50 ? 1 : 2)) & 1 ? 'can_hot' : 'can') : hot ? 'can_hot' : 'can';
    if (spraying) {
      if (P.ay > 0.5 && Math.abs(P.ax) < 0.5) { D.spr('can_d', flip ? x + 1 : x + 6, y + 20, { flip }); return; }
      const rot = Math.atan2(P.ay, Math.abs(P.ax)) * (flip ? -1 : 1);
      D.spr(can, flip ? x + 1 : x + 10, y + 9 + P.ay * 6, { flip, rot: rot + (flip ? -Math.PI / 2 : Math.PI / 2) });
      return;
    }
    if (shaking || name === 'pip_cheer') {
      const k = (P.t >> 1) % 3, sw = S.over ? 1 + (S.over / OVER_MAX) * 0.6 : 1;
      if (sw > 1) { const cx2 = flip ? x + 5 : x + 10, cy2 = y + 8 - k * 2; D.g.save(); D.g.translate(cx2, cy2); D.g.scale(sw, sw); D.g.translate(-cx2, -cy2); }
      D.spr(can, flip ? x + 3 - (k === 1 ? 1 : 0) : x + 8 + (k === 1 ? 1 : 0), y + 4 - k * 2, { flip, rot: (k - 1) * 0.35 * (flip ? -1 : 1) });
      if (sw > 1) D.g.restore();
      return;
    }
    if (S.over) { const sw = 1 + (S.over / OVER_MAX) * 0.6, cx2 = flip ? x + 5 : x + 10, cy2 = y + 15; D.g.save(); D.g.translate(cx2, cy2); D.g.scale(sw, sw); D.g.translate(-cx2, -cy2); D.spr(can, flip ? x + 3 : x + 8, y + 11 + bob, { flip }); D.g.restore(); return; }
    D.spr(can, flip ? x + 3 : x + 8, y + 11 + bob, { flip });
  },
  drawFx() {
    for (const f of this.S.fx) {
      if (f.k === 'foam') { D.px(f.x, f.y, f.t > 12 ? '7' : f.t > 6 ? 'B' : 'x'); if (f.t > 14) D.px(f.x + 1, f.y, '7'); }
      else if (f.k === 'drop') D.px(f.x, f.y, f.t > 12 ? 'B' : 'C');
      else if (f.k === 'suck') D.px(f.x, f.y, f.t > 8 ? '6' : '5');
      else if (f.k === 'dust') D.px(f.x, f.y, f.t > 8 ? '8' : '9');
      else if (f.k === 'spark') D.px(f.x, f.y, f.t & 2 ? 'l' : '7');
      else if (f.k === 'chip') D.rect(f.x, f.y, 2, 2, f.c);
      else if (f.k === 'sugar') D.px(f.x, f.y, f.t > 12 ? '7' : 'D');
      else if (f.k === 'bolt') D.spr('bolt', f.x - 2, f.y - 2);
      else if (f.k === 'ring') { D.g.strokeStyle = BB.PAL.x; D.g.beginPath(); D.g.arc(f.x, f.y, f.r + (12 - f.t) * 0.6, 0, 7); D.g.stroke(); }
      else if (f.k === 'boom') { const n = f.t < 6 ? 0 : f.t < 14 ? 1 : 2, s = f.big ? 2 : 1; D.spr('boom' + n, f.x - 4 * s - (n === 2 ? s : 0), f.y - 4 * s, { s }); }
    }
  },
  // the boss swells as fizz goes in (and wobbles near bursting); after a POP it sags for a moment
  drawBoss() {
    const S = this.S, b = S.boss, f = S.frame;
    if (b.dieT && (b.dieT >> 2) % 2) return;
    if (b.type === 'grinder') { const rx = this.L.boss.x, R = D.rect; R(rx, 8, 320, 6, '1'); R(rx, 9, 320, 3, 'F'); for (let k = 0; k < 320; k += 16) R(rx + k, 9, 2, 3, 'e'); }
    const k = b.cap ? clamp(b.puff / b.cap, 0, 1) : 0, st = b.stun > 0 ? Math.min(1, b.stun / 20) : 0;
    let sx = 1 + 0.16 * k, sy = 1 + 0.12 * k;
    if (k > 0.7) { const w = Math.sin(f * 0.9) * 0.025 * (k - 0.7) / 0.3; sx += w; sy -= w; }
    sx += 0.12 * st; sy -= 0.16 * st;
    const bx = this.bossBoxes()[0], g = D.g;
    if (!bx || (sx === 1 && sy === 1)) return this.drawBossBody();
    // anchor: the floor for the ones standing on it, the middle for the flyers
    const ax = (bx.x0 + bx.x1) / 2, ay = b.type === 'vendo' || (b.type === 'baron' && b.y >= 11 * TS - 1) ? bx.y1 + (b.type === 'baron' ? 8 : 0) : (bx.y0 + bx.y1) / 2;
    g.save(); g.translate(ax, ay); g.scale(sx, sy); g.translate(-ax, -ay); this.drawBossBody(); g.restore();
    // near bursting: fizz leaks out of the seams
    if (k > 0.75 && f % 3 === 0) S.fx.push({ k: 'foam', x: bx.x0 + rr(S) * (bx.x1 - bx.x0), y: bx.y0 + rr(S) * (bx.y1 - bx.y0), vx: (rr(S) - 0.5) * 1.5, vy: -0.6, t: 16 });
  },
  drawBossBody() {
    const S = this.S, b = S.boss, f = S.frame, fl = b.flash > 0 && (b.flash & 1), fy = 11 * TS;
    const R = (x, y, w, h, c) => D.rect(x, y, w, h, fl ? '7' : c);
    if (b.type === 'vendo') {
      const x = Math.round(b.x - 28), y = Math.round(b.y - 96 + (b.hopY || 0)), angry = b.ph > 0;
      R(x - 1, y - 1, 58, 98, '1'); R(x, y, 56, 96, angry ? 'q' : 'p'); R(x, y, 56, 3, 's'); R(x + 53, y, 3, 96, 'r');
      // the window with cans on shelves
      R(x + 4, y + 8, 32, 52, '1'); R(x + 5, y + 9, 30, 50, 'A');
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const cc = ['C', 'm', 'y', 'p'][(r + c) % 4]; R(x + 7 + c * 7, y + 11 + r * 12, 5, 9, cc); R(x + 7 + c * 7, y + 11 + r * 12, 5, 2, '8'); }
      R(x + 5, y + 9, 2, 50, '6'); R(x + 9, y + 9, 1, 50, '5');
      // the face: two lit buttons (eyes) and the coin slot (mouth)
      const blink = (f % 90) < 4;
      R(x + 40, y + 10, 12, 30, '2'); R(x + 41, y + 13, 10, 4, blink ? '2' : (b.st === 'coins' && (f >> 2) & 1 ? 'l' : 'm')); R(x + 41, y + 20, 10, 4, blink ? '2' : 'l');
      R(x + 43, y + 28, 6, 2, '1'); R(x + 43, y + 32, 6, 6, '9');
      R(x + 4, y + 66, 48, 14, '1'); const open = b.st === 'toss' && b.t > 20 || b.st === 'coins'; R(x + 6, y + 68, 44, 10, open ? '0' : '9'); if (open) for (let i = 0; i < 5; i++) R(x + 8 + i * 9, y + 70, 2, 6, 'n');
      R(x + 6, y + 84, 44, 8, 'r'); D.text('VENDO', x + 8, y + 85, fl ? '1' : 'l', { sh: false });
      R(x + 2, y + 96, 8, 3, '1'); R(x + 46, y + 96, 8, 3, '1');
      if (b.st === 'hop' && b.t < 30) for (let i = 0; i < 3; i++) D.px(x + 10 + i * 16, y + 98, '8');
    } else if (b.type === 'chiller') {
      const x = Math.round(b.x - 24), y = Math.round(b.y - 20);
      R(x - 1, y - 1, 50, 42, '1'); R(x, y, 48, 40, '6'); R(x, y, 48, 2, '7'); R(x + 46, y, 2, 40, '5'); R(x, y + 18, 48, 2, '5');
      if (b.st === 'vent' && b.t > 20) { R(x + 2, y + 20, 44, 18, '1'); R(x + 4, y + 22, 40, 14, 'C'); for (let i = 0; i < 4; i++) R(x + 7 + i * 10, y + 24, 6, 10, (f >> 3) + i & 1 ? '7' : 'A'); R(x - 10, y + 20, 10, 18, '6'); R(x - 10, y + 20, 10, 1, '7'); }
      R(x + 6, y + 4, 36, 12, '1'); const eye = b.st === 'wave' && b.t < 30 ? 'p' : 'y'; R(x + 8, y + 6, 12, 8, eye); R(x + 28, y + 6, 12, 8, eye); R(x + 10 + Math.round(Math.sin(f / 20) * 2), y + 8, 4, 4, '1'); R(x + 30 + Math.round(Math.sin(f / 20) * 2), y + 8, 4, 4, '1');
      R(x + 40, y + 22, 3, 12, '8');
      for (let i = 0; i < 6; i++) R(x + 4 + i * 8, y + 40, 4, 3 + (i % 2) * 3, 'x');
      // the fans that keep it up
      const sp = (f >> 1) % 3; R(x - 8, y + 4 + sp, 8, 2, '8'); R(x + 48, y + 4 + (2 - sp), 8, 2, '8');
      if (f % 3 === 0) S.fx.push({ k: 'foam', x: b.x + (rr(S) - 0.5) * 40, y: b.y + 22, vx: 0, vy: 0.6, t: 20 });
    } else if (b.type === 'grinder') {
      const rx = this.L.boss.x, x = Math.round(b.x), cy = Math.round(b.cy);
      R(x - 12, 4, 24, 12, '1'); R(x - 11, 5, 22, 10, 'F'); R(x - 9, 6, 18, 2, 'E');
      R(x - 2, 16, 4, cy - 16, '9'); R(x - 1, 16, 1, cy - 16, '8');
      // the core: a jar of glowing syrup
      R(x - 14, cy - 10, 28, 22, '1'); R(x - 13, cy - 9, 26, 20, 'n'); R(x - 11, cy - 7, 22, 16, (f >> 3) & 1 ? 'm' : 'l'); R(x - 9, cy - 5, 4, 10, '7');
      R(x - 14, cy - 12, 28, 3, '9'); R(x - 14, cy + 11, 28, 3, '9');
      // the jaws
      const open = b.st === 'track' || b.st === 'aim' ? 4 : 0, gr = b.st === 'grind' ? ((f >> 1) % 2) : 0;
      R(x - 16 - open, cy + 14, 8, 12, '8'); R(x + 8 + open, cy + 14, 8, 12, '8');
      for (let k = 0; k < 3; k++) { R(x - 16 - open + k * 3, cy + 24 + gr, 2, 3, '7'); R(x + 9 + open + k * 3, cy + 24 - gr, 2, 3, '7'); }
    } else if (b.type === 'baron') {
      const x = Math.round(b.x), y = Math.round(b.y), air = b.ph >= 2 && b.st !== 'idle' && b.st !== 'roll' && b.st !== 'missiles' && b.st !== 'land';
      if (!air) {
        // the roller he rides
        const g = D.g; g.fillStyle = BB.PAL['1']; g.beginPath(); g.arc(x, y - 12, 13, 0, 7); g.fill(); g.fillStyle = BB.PAL['9']; g.beginPath(); g.arc(x, y - 12, 11, 0, 7); g.fill();
        R(x - 30, y - 22, 60, 12, '2'); R(x - 30, y - 22, 60, 2, '3');
      } else { for (let i = 0; i < 4; i++) D.px(x - 20 + i * 13, y + 16 + ((f + i) % 4), (f >> 1) & 1 ? 'n' : 'm'); R(x - 26, y + 6, 52, 8, '9'); R(x - 22, y + 14, 8, 3, 'n'); R(x + 14, y + 14, 8, 3, 'n'); }
      const by = air ? y - 30 : y - 70;
      R(x - 27, by - 1, 54, 50, '1'); R(x - 26, by, 52, 48, '9'); R(x - 26, by, 52, 3, '8');
      // the Baron in his flat top hat behind the glass
      R(x - 16, by + 6, 32, 22, '1'); R(x - 15, by + 7, 30, 20, 'A');
      R(x - 9, by + 4, 18, 4, '1'); R(x - 13, by + 8, 26, 2, '1');   // the flat hat
      R(x - 7, by + 12, 14, 12, 'b'); R(x - 5, by + 15, 3, 2, '1'); R(x + 2, by + 15, 3, 2, '1'); R(x - 6, by + 20, 12, 2, 'e');   // face, eyes, moustache
      if (b.ph) { R(x - 6, by + 13, 4, 1, '1'); R(x + 2, by + 13, 4, 1, '1'); }
      R(x - 15, by + 7, 3, 20, '5');
      R(x - 26, by + 32, 52, 10, '2'); for (let i = 0; i < 6; i++) R(x - 22 + i * 8, by + 34, 5, 6, ((f >> 3) + i) % 3 ? 'q' : 'p');
      R(x - 34, by + 10, 8, 20, '9'); R(x + 26, by + 10, 8, 20, '9'); R(x - 36, by + 30, 12, 6, '8'); R(x + 24, by + 30, 12, 6, '8');   // arms
      // the hose: out and drinking in 'suck' (the mouth swells red as Pip blows back into it)
      if (b.st === 'suck' && !b.stun) {
        const nz = this.nozzle(), ext = Math.min(1, b.t / 30), hx = x - 30, hy = by + 30, mx = Math.round(hx + (nz.x - hx) * ext), my = Math.round(hy + (nz.y - hy) * ext);
        for (let i = 0; i <= 8; i++) { const k = i / 8, px = hx + (mx - hx) * k, py = hy + (my - hy) * k + Math.sin(k * Math.PI) * 6 + Math.sin(f / 3 + i) * (b.t > 40 ? 1 : 0); R(Math.round(px) - 3, Math.round(py) - 3, 6, 6, '1'); R(Math.round(px) - 2, Math.round(py) - 2, 4, 4, i % 2 ? 'e' : 'F'); }
        const tg = clamp((b.tug || 0) / TUG, 0, 1), sw = Math.round(tg * 4), mc = tg > 0.6 && (f >> 1) & 1 ? 'p' : tg > 0.3 ? 'q' : '9';
        R(mx - 7 - sw, my - 8 - sw, 9 + sw, 16 + sw * 2, '1'); R(mx - 6 - sw, my - 7 - sw, 7 + sw, 14 + sw * 2, mc); R(mx - 6 - sw, my - 4, 3, 8, '0'); R(mx - 2, my - 5, 3, 10, '8');
      }
      R(x + 20, by - 8, 6, 8, '8'); if (b.st === 'missiles') R(x + 21, by - 10, 4, 2, (f >> 2) & 1 ? 'p' : 'n');
    }
  },
  drawHud() {
    const S = this.S;
    D.rect(0, 0, 320, 16, '0'); D.rect(0, 224, 320, 16, '0'); D.rect(0, 224, 320, 1, '2');
    D.text('1UP', 8, 0, 'p'); D.text(D.num(S.score), 8, 8, '7');
    if (((S.frame - (S.stageF || 0)) / 180 | 0) % 2 === 0) { D.text('STAGE ' + (S.round > 1 ? S.round + '-' : '') + (S.stage + 1), 160, 0, 'm', { a: 'c' }); D.text(this.def().name, 160, 8, '7', { a: 'c' }); }
    else { D.text('HI-SCORE', 160, 0, 'x', { a: 'c' }); D.text(D.num(Math.max(S.score, this.hi())), 160, 8, '7', { a: 'c' }); }
    // life (hearts) on the right
    const mh = this.maxHp(); D.text('LIFE', 312, 0, 'p', { a: 'r' });
    for (let i = 0; i < mh; i++) { const x = 312 - (mh - i) * 10, on = i < S.hp; D.spr('heart', x, 8, { tint: on ? null : { p: '2', q: '1', '7': '3' } }); }
    for (let i = 0; i < Math.min(5, S.lives - 1); i++) D.spr('life', 64 + i * 9, 0);
    // the FIZZ gauge (bottom): four segments that fill as the can is shaken
    const f = S.frame, full = S.fz >= PMAX;
    D.text('FIZZ', 6, 229, full && (f >> 3) & 1 ? 'p' : 'C');
    for (let i = 0; i < 4; i++) {
      const x = 42 + i * 30, k = clamp((S.fz - i * SEG) / SEG, 0, 1), ready = k >= 1;
      D.rect(x, 228, 27, 9, '1'); D.rect(x + 1, 229, 25, 7, '2');
      if (k > 0) D.rect(x + 1, 229, Math.round(25 * k), 7, full ? ((f >> 2) & 1 ? 'p' : 'n') : ready ? 'C' : 'i');
      if (ready && !full) { D.rect(x + 1, 229, Math.round(25 * k), 1, 'B'); for (let j = 0; j < 3; j++) D.px(x + 4 + ((f / 2 + j * 9) % 22), 234 - ((f + j * 5) % 5), '7'); }
    }
    // the hot can: the geyser's multiplier and the fuse burning down
    if (S.over) { D.text('HOT x' + this.overMul(), 162, 229, (f >> 2) & 1 ? 'p' : 'l'); D.rect(162, 237, Math.round(48 * clamp(S.fuse / FUSE, 0, 1)), 2, S.fuse < 50 ? 'p' : 'n'); }
    else if (S.geyT > 0) D.text('GEYSER!', 162, 229, (f >> 1) & 1 ? 'm' : '7');
    else if (S.chain > 1) D.text('CHAIN ' + S.chain, 162, 229, 'x');
    // the boss: its POPS left (bubbles), and how full it is
    if (S.boss) { const b = S.boss; for (let i = 0; i < b.maxPops; i++) { const on = i < b.pops; D.g.fillStyle = BB.PAL[on ? 'x' : '2']; D.g.beginPath(); D.g.arc(222 + i * 8, 232, 3, 0, 7); D.g.fill(); if (on) D.px(221 + i * 8, 231, '7'); }
      const bx = 224 + b.maxPops * 8; D.rect(bx, 229, 312 - bx, 7, '1'); D.rect(bx + 1, 230, Math.round((310 - bx) * Math.min(1, b.puff / b.cap)), 5, b.puff > b.cap * 0.75 && (f >> 2) & 1 ? 'm' : 'C'); }
    else if (S.mode === 'play') { const pct = Math.min(1, S.cam / Math.max(1, (this.L.boss ? this.L.boss.x : this.L.W * TS - SW))); D.text('>>', 218, 229, '9'); D.rect(236, 232, 76, 1, '2'); D.rect(236 + Math.round(72 * pct), 230, 4, 5, 'C'); D.rect(310, 230, 2, 5, 'p'); }
  },
  banner(txt, c, dy) { const w = D.tw(txt, 2) + 24; D.rect(160 - w / 2, 104 + (dy || 0), w, 26, '0'); D.frame(160 - w / 2, 104 + (dy || 0), w, 26, c); D.text(txt, 160, 110 + (dy || 0), c, { a: 'c', s: 2 }); },
  // the stage card (こあ 2026-12-11「STAGE1とかのUIをゲームのデザインに合わせて凝ったグラフィックに」): a pop-art comic panel
  // drops in: speed lines, a red starburst with Ben-Day dots, the stage number in fat yellow comic letters that pop up one
  // by one, a FIZZ! sound effect, the stage's name in a yellow caption box and Pip shouting the stage's line in a balloon
  drawIntro() {
    const S = this.S, def = this.def(), t = S.t, C = BBCard, g = D.g;
    const X0 = 22, X1 = 298, Y0 = 52, Y1 = 178, cx = 160, cy = 96;
    const dy = Math.round(-(1 - C.bounce(C.k(t, 0, 18))) * 150 - C.inn(C.k(t, 104, 120)) * 200);
    if (Y1 + dy < 0) return;
    g.save(); g.translate(0, dy);
    D.rect(X0 + 4, Y0 + 4, X1 - X0, Y1 - Y0, '0');   // the panel's drop shadow
    g.drawImage(this.cardPanel(X1 - X0, Y1 - Y0, cx - X0, cy - Y0), X0, Y0);
    // the burst grows with a pop
    const bk = C.back(C.k(t, 8, 20)); if (bk > 0.02) g.drawImage(this.cardBurst(Math.round(bk * 20) / 20), 0, 0, 260, 110, cx - 130, cy - 55, 260, 110);
    // the stage number
    const sty = { s: 3, fill: ['l', 'l', 'm', 'm', 'm', 'n', 'n'], hi: 'D', ol: '0', ow: 2, sh: '0', sd: 3, a: 'c' };
    const head = 'STAGE ' + (S.round > 1 ? S.round + '-' : '') + (S.stage + 1), by = cy - 11;
    C.big(head, cx, by, Object.assign(sty, { sp: head.length > 7 ? -1 : 0, fx: i => { const k = C.k(t, 16 + i * 3, 26 + i * 3); return k <= 0 ? { hide: 1 } : { dy: -(C.back(k) - 1) * 10 - (1 - k) * 8 }; } }));
    // FIZZ! in the top right corner
    if (t > 40) { const k = C.back(C.k(t, 40, 50)); C.big('FIZZ!', X1 - 12, Y0 + 8 - (1 - k) * 6, { s: 2, ital: 4, fill: ['7', 'x', 'x', 'y', 'y', 'z', 'z'], ol: '0', ow: 1, sh: '0', sd: 2, a: 'r', fx: i => ({ dy: Math.round(Math.sin(t / 5 + i) * 1.5) }) }); }
    // the caption box with the stage's name
    if (t > 26) {
      const k = C.out(C.k(t, 26, 36)), w = D.tw(def.name) + 14, x = X0 - 6, y = Y0 - 8 + Math.round((k - 1) * 20);
      D.rect(x + 2, y + 2, w, 15, '0'); D.rect(x, y, w, 15, 'l'); D.frame(x, y, w, 15, '0'); D.text(def.name, x + 7, y + 4, '0', { sh: false });
    }
    // Pip and the balloon
    if (t > 34) {
      const k = C.back(C.k(t, 34, 44)), px = X0 + 10, py = Y1 - 38 + Math.round((1 - k) * 30);
      g.save(); g.beginPath(); g.rect(X0 + 3, Y0 + 3, X1 - X0 - 6, Y1 - Y0 - 6); g.clip();
      D.spr((t >> 3) & 1 ? 'pip_cheer' : 'pip_stand', px, py, { s: 2 }); g.restore();
      const q = S.round > 1 && S.stage === 0 ? 'ROUND ' + S.round + ' - MORE FIZZ!' : INTRO_Q[S.stage] || 'SHAKE IT UP!';
      if (t > 46) {
        const tx = C.type(q, t - 46, 1.2), bw = D.tw(q) + 16, bx = Math.min(X1 - 10 - bw, px + 46), byy = Y1 - 34;
        D.rect(bx - 1, byy - 1, bw + 2, 21, '0'); D.rect(bx, byy, bw, 19, 'D'); D.rect(bx + 1, byy - 1, bw - 2, 1, '0');
        for (let i = 0; i < 6; i++) { D.rect(bx - 6 + i, byy + 12 - (i >> 1), 7 - i, 1, '0'); if (i > 0 && i < 5) D.rect(bx - 5 + i, byy + 12 - (i >> 1), 5 - i, 1, 'D'); }   // the tail, pointing at Pip
        D.text(tx, bx + 8, byy + 6, '0', { sh: false });
      }
    }
    g.restore();
  },
  // the comic panel: white with speed lines aimed at the burst, a thick black border (drawn once)
  cardPanel(w, h, cx, cy) {
    if (this._panel) return this._panel;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const prev = D.use(c.getContext('2d'));
    D.rect(0, 0, w, h, 'D');
    for (let i = 0; i < 64; i++) {
      const a = i / 64 * Math.PI * 2 + (i % 3) * 0.02, r0 = 70 + (i * 37 % 30), len = 220;
      for (let r = r0; r < len; r++) { const x = cx + Math.cos(a) * r * 1.4, y = cy + Math.sin(a) * r * 0.75; if (x < 0 || y < 0 || x >= w || y >= h) break; D.px(x, y, i % 4 === 0 ? '8' : 'E'); }
    }
    D.rect(0, 0, w, 3, '0'); D.rect(0, h - 3, w, 3, '0'); D.rect(0, 0, 3, h, '0'); D.rect(w - 3, 0, 3, h, '0');
    D.use(prev); return (this._panel = c);
  },
  // the starburst at a size (0..1+): black rim, red with Ben-Day dots
  cardBurst(k) {
    this._burst = this._burst || {}; if (this._burst[k]) return this._burst[k];
    const c = document.createElement('canvas'); c.width = 260; c.height = 110; const g = c.getContext('2d'), prev = D.use(g);
    const N = 16, rad = a => { const f = (a / (Math.PI * 2) * N) % 1, tri = Math.abs(f - 0.5) * 2; return (0.62 + 0.38 * tri) * k; };
    for (let y = 0; y < 110; y++) for (let x = 0; x < 260; x++) {
      const dx = (x - 130) / 128, dy = (y - 55) / 54, d = Math.hypot(dx, dy), r = rad(Math.atan2(dy, dx) + Math.PI);
      if (d > r) continue;
      if (d > r - 0.045) { D.px(x, y, '0'); continue; }
      D.px(x, y, (x % 6 < 2 && y % 6 < 2) || ((x + 3) % 6 < 2 && (y + 3) % 6 < 2) ? 'q' : 'p');
    }
    D.use(prev); return (this._burst[k] = c);
  },



  // ---- the screens between stages (こあ 2026-12-12「コンティニューやゲームオーバーやクリアの画面をいい感じにデザインされた画面に」):
  // comic-book pages like the stage card — white panels with speed lines and fat black borders, red Ben-Day starbursts,
  // yellow caption boxes, speech balloons and sound effects
  // a panel's paper (speed lines aimed at cx, cy) in a fat black border; kept per size. o.tone: a halftone tint instead
  pagePanel(x, y, w, h, cx, cy, tone) {
    const key = [w, h, cx, cy, tone].join(','); this._pp = this._pp || {};
    let c = this._pp[key];
    if (!c) {
      c = document.createElement('canvas'); c.width = w; c.height = h; const prev = D.use(c.getContext('2d'));
      D.rect(0, 0, w, h, tone ? tone[0] : 'D');
      if (tone) { for (let yy = 0; yy < h; yy++) for (let xx = (yy % 4 < 2 ? 0 : 2); xx < w; xx += 4) if (yy % 2 === 0) D.px(xx, yy, tone[1]); }
      for (let i = 0; i < 64; i++) {
        const a = i / 64 * Math.PI * 2 + (i % 3) * 0.02, r0 = Math.min(w, h) * 0.45 + (i * 37 % 30);
        for (let r = r0; r < 300; r++) { const xx = cx + Math.cos(a) * r * 1.4, yy = cy + Math.sin(a) * r * 0.75; if (xx < 0 || yy < 0 || xx >= w || yy >= h) break; D.px(xx, yy, tone ? tone[2] : i % 4 === 0 ? '8' : 'E'); }
      }
      D.rect(0, 0, w, 3, '0'); D.rect(0, h - 3, w, 3, '0'); D.rect(0, 0, 3, h, '0'); D.rect(w - 3, 0, 3, h, '0');
      D.use(prev); this._pp[key] = c;
    }
    D.rect(x + 4, y + 4, w, h, '0'); D.g.drawImage(c, x, y);
  },
  caption(x, y, txt, c, bg) { const w = D.tw(txt) + 14; D.rect(x + 2, y + 2, w, 15, '0'); D.rect(x, y, w, 15, bg || 'l'); D.frame(x, y, w, 15, '0'); D.text(txt, x + 7, y + 4, c || '0', { sh: false }); return w; },
  // a speech balloon with its tail pointing down-left (tail: 'l') or down-right ('r')
  // a balloon that floats in and fades out (q frames since it appeared, life its length) — no blinking (こあ2 2026-12-13)
  balloonIn(q, life, x, y, txt, tail, hot) { const C = BBCard; if (q < 0 || q >= life) return; C.alpha(Math.min(1, q / 8, (life - q) / 8), () => this.balloon(x, y + (1 - C.out(C.k(q, 0, 10))) * 6, txt, tail, hot)); },
  balloon(x, y, txt, tail, hot) {
    const bw = D.tw(txt) + 16, h = 19;
    D.rect(x - 1, y - 1, bw + 2, h + 2, '0'); D.rect(x, y, bw, h, hot ? 'l' : 'D'); D.rect(x + 1, y - 1, bw - 2, 1, '0');
    const tx = tail === 'r' ? x + bw - 14 : x + 8;
    for (let i = 0; i < 6; i++) { const d = tail === 'r' ? i : -i; D.rect(tx + d, y + h + i, 3, 1, '0'); if (i < 5) D.rect(tx + d + (tail === 'r' ? 0 : 1), y + h - 1 + i, 2, 1, hot ? 'l' : 'D'); }
    D.text(txt, x + 8, y + 6, '0', { sh: false });
  },
  fat(s, c) { return c === 'red' ? { s, fill: ['s', 'p', 'p', 'p', 'q', 'q', 'r'], hi: 'D', ol: '0', ow: 2, sh: '0', sd: s, a: 'c' } : c === 'grey' ? { s, fill: ['7', '6', '8', '8', '9', '9', '2'], ol: '0', ow: 2, sh: '0', sd: s, a: 'c' } : { s, fill: ['l', 'l', 'm', 'm', 'm', 'n', 'n'], hi: 'D', ol: '0', ow: 2, sh: '0', sd: s, a: 'c' }; },
  // STAGE CLEAR: a splash panel drops in — the red burst, STAGE CLEAR! in fat yellow letters, a KA-POW! — and under it three
  // small panels add up the bonuses: the life left, the fizz in the can, and how much of the town got fizzed
  // ---- the little story in the panels (bitbox-spec §2「幕間は物語を演じる」): a Flatbot fizzed up into a balloon (they swell
  // when sprayed and pop) — a grey dome with worried eyes and its little legs dangling; pk 0..1 is the pop (a ring of drops)
  bloatBot(x, y, r, t, pk) {
    const C = BBCard; x = Math.round(x); y = Math.round(y);
    if (pk > 0) { for (let i = 0; i < 10; i++) { const a = i * 0.628, d = r * 0.6 + pk * 22; D.rect(x + Math.cos(a) * d, y + Math.sin(a) * d + pk * pk * 8, 2, 2, i & 1 ? 'C' : 'x'); } if (pk < 0.7) C.big('POP!', x, y - 6 - pk * 6, { s: 1, ital: 2, fill: ['7', 'x', 'y'], ol: '0', a: 'c' }); return; }
    D.rect(x - 1, y + r, 2, 5, '0'); D.rect(x - 5, y + r + 4, 10, 4, '0'); D.rect(x - 4, y + r + 5, 8, 2, '8'); D.rect(x - 4, y + r + 8, 2, 3, '0'); D.rect(x + 2, y + r + 8 + ((t >> 3) & 1), 2, 3, '0');
    C.disc(x, y, r + 1, '0'); C.disc(x, y, r, '8'); C.disc(x - 2, y - 2, r - 3, '6'); C.disc(x - r * 0.4, y - r * 0.45, Math.max(1, r * 0.2), '7');
    for (const dx of [-4, 3]) { D.rect(x + dx, y - 1, 3, 3, '0'); D.px(x + dx + 1, y, 'l'); }
    D.rect(x - 2, y + 4, 5, 1, '0'); if ((t >> 4) & 1) D.rect(x + r - 2, y - r + 2, 2, 3, 'C');
  },
  drawClear() {
    const S = this.S, t = S.t, C = BBCard, g = D.g;
    C.dim(SW, SH, '0', Math.min(9, t / 2), OY, OY + FH);
    if (t < 16) return;
    const X0 = 18, X1 = 302, Y0 = 26, Y1 = 118, cx = 160, cy = 72;
    const dy = Math.round(-(1 - C.bounce(C.k(t, 16, 34))) * 150);
    g.save(); g.translate(0, dy);
    this.pagePanel(X0, Y0, X1 - X0, Y1 - Y0, cx - X0, cy - Y0);
    const bk = C.back(C.k(t, 22, 34)); if (bk > 0.02) g.drawImage(this.cardBurst(Math.round(Math.min(1, bk * 0.86) * 20) / 20), 0, 0, 260, 110, cx - 130, cy - 55, 260, 110);
    C.big('STAGE CLEAR!', cx, cy - 10, Object.assign(this.fat(2), { fx: i => { const k = C.k(t, 30 + i * 2, 40 + i * 2); return k <= 0 ? { hide: 1 } : { dy: -(C.back(k) - 1) * 10 - (1 - k) * 8 }; } }));
    if (t > 50) { const k = C.back(C.k(t, 50, 60)); C.big('KA-POW!', X1 - 10, Y0 + 8 - (1 - k) * 6, { s: 2, ital: 4, fill: ['7', 'x', 'x', 'y', 'y', 'z', 'z'], ol: '0', ow: 1, sh: '0', sd: 2, a: 'r', fx: i => ({ dy: Math.round(Math.sin(t / 5 + i) * 1.5) }) }); }
    if (t > 40) { const k = C.out(C.k(t, 40, 50)); this.caption(X0 - 6, Y0 - 8 + Math.round((k - 1) * 20), this.def().name); }
    if (t > 56) { g.save(); g.beginPath(); g.rect(X0 + 3, Y0 + 3, X1 - X0 - 6, Y1 - Y0 - 6); g.clip(); D.spr((t >> 3) & 1 ? 'pip_cheer' : 'pip_stand', X0 + 12, Y1 - 36 + Math.round((1 - C.back(C.k(t, 56, 66))) * 30), { s: 2 }); g.restore(); }
    // the stage's last Flatbots, fizzed up into balloons, float up past the corner of the panel and pop one by one
    if (t > 40) { g.save(); g.beginPath(); g.rect(X0 + 3, Y0 + 3, X1 - X0 - 6, Y1 - Y0 - 6); g.clip();
      for (let i = 0; i < 3; i++) { const t0 = 40 + i * 26, pt = t0 + 44, x = X1 - 22 - i * 22 + Math.sin(t / 11 + i) * 3, y = Y1 + 20 - (Math.min(t, pt) - t0) * 1.6; this.bloatBot(x, y, 9 - i, t, t >= pt ? C.k(t, pt, pt + 18) : 0); }
      g.restore(); }
    g.restore();
    // the three bonus panels
    const pw = 92, py = 128, ph = 72;
    const box = (i, a, head, draw) => {
      if (t < a) return; const k = C.back(C.k(t, a, a + 10)), x = 18 + i * (pw + 4), y = py + Math.round((1 - k) * 120);
      this.pagePanel(x, y, pw, ph, pw >> 1, ph >> 1);
      D.rect(x + 3, y + 3, pw - 6, 13, 'l'); D.rect(x + 3, y + 16, pw - 6, 1, '0'); D.text(head, x + pw / 2, y + 6, '0', { a: 'c', sh: false });
      draw(x, y);
    };
    box(0, 120, 'LIFE BONUS', (x, y) => {
      const n = S.hpBonus || 0, left = S.hp || 0; for (let i = 0; i < n + left; i++) D.spr(i < n ? 'heart' : 'heart', x + 8 + (i % 7) * 11, y + 22 + ((i / 7) | 0) * 10, i < n ? {} : { a: 0.35 });
      C.big(String(n * 1000), x + pw / 2, y + 48, { s: 1, fill: ['q'], ol: 'D', a: 'c' });
    });
    box(1, 150, 'FIZZ BONUS', (x, y) => {
      D.spr(S.t > 150 && S.fz >= 20 ? 'can_hot' : 'can', x + 12, y + 26, { s: 2 });
      const f = Math.min(1, (S.fz || 0) / 100); D.rect(x + 30, y + 30, 52, 8, '0'); D.rect(x + 31, y + 31, Math.round(50 * f), 6, 'C'); for (let i = 0; i < 4; i++) D.px(x + 34 + i * 12, y + 28 - ((t + i * 7) % 8), 'x');
      D.text('FIZZ', x + 56, y + 44, '0', { a: 'c', sh: false });
    });
    box(2, 200, 'TOWN FIZZED', (x, y) => {
      const p = this.flatN ? (S.townPct || 0) : null;
      if (p == null) { D.text('---', x + pw / 2, y + 34, '9', { a: 'c', sh: false }); return; }
      C.big(p + '%', x + pw / 2, y + 24, Object.assign(this.fat(2, p >= 100 ? 'y' : 'red'), { sd: 1 }));
      D.text('+' + p * 100, x + pw / 2, y + 52, '0', { a: 'c', sh: false });
      if (p >= 100 && t > 214) { const k = C.k(t, 214, 220), sc = 1 + (1 - k) * 1.3; g.save(); g.translate(x + pw / 2, y + ph - 6); g.rotate(-0.15); g.scale(sc, sc); D.rect(-34, -7, 68, 13, 'q'); D.frame(-34, -7, 68, 13, '0'); D.text('PERFECT!', 0, -4, 'l', { a: 'c', sh: '0' }); g.restore(); }
    });
  },
  // CONTINUE?: a dark halftone panel — Pip is seeing stars — with TO BE CONTINUED...? in a caption and the count in the red
  // burst, shrinking a little every second; YES! / NO... are two speech balloons
  drawContinue() {
    const S = this.S, t = S.t, C = BBCard, n = Math.max(0, 9 - Math.floor(t / 60)), f = (t % 60) / 60, cs = S.cs || 0, g = D.g;
    C.dim(SW, SH, '0', Math.min(10, t / 2), OY, OY + FH);
    const X0 = 30, X1 = 290, Y0 = 32, Y1 = 186, dy = Math.round(-(1 - C.bounce(C.k(t, 0, 18))) * 180);
    g.save(); g.translate(0, dy);
    this.pagePanel(X0, Y0, X1 - X0, Y1 - Y0, 190 - X0, 92 - Y0, ['2', '3', '1']);
    // the burst with the count
    const pulse = f < 0.12 ? 1 + (1 - f / 0.12) * 0.15 : 1, bk = C.back(C.k(t, 6, 18)) * (0.55 + 0.04 * n) * pulse;
    if (bk > 0.02) g.drawImage(this.cardBurst(Math.round(Math.min(1.2, bk) * 20) / 20), 0, 0, 260, 110, 190 - 130, 86 - 55, 260, 110);
    C.big(String(n), 190, 86 - 17, Object.assign(this.fat(5, n <= 3 ? 'grey' : 'y'), { sd: 3 }));
    // Pip, dazed, with stars going round
    g.save(); g.beginPath(); g.rect(X0 + 3, Y0 + 3, X1 - X0 - 6, Y1 - Y0 - 6); g.clip();
    D.spr('pip_hurt', X0 + 16, Y1 - 50, { s: 2 });
    for (let i = 0; i < 3; i++) { const a = t / 10 + i * 2.1, x = X0 + 32 + Math.cos(a) * 14, y = Y1 - 54 + Math.sin(a) * 4; C.spark(x, y, 2, 'l', 'm'); }
    // his can lies beside him — and the Flatbots have come for its fizz: a tank rolls in and sticks its hose in the can,
    // the bubbles run up the hose (SLURRRP), walkers line up behind it one after another, and the can goes flat and crumples
    const kx = X0 + 58, ky = Y1 - 22, flat = n <= 2;
    if (flat) D.spr('can_d', kx - 4, ky + 8, { s: 2 }); else D.spr('can', kx, ky - 2, { s: 2 });
    const tk = C.out(C.k(t, 50, 90)), tx = Math.round(X1 - 64 + (1 - tk) * 90), ty = Y1 - 44;
    const walkers = () => { for (let i = 0; i < 3; i++) { const at = 150 + i * 120; if (t < at) continue; const k = C.out(C.k(t, at, at + 40)), [wx, wy] = [[tx + 22, ty - 12], [tx - 18, Y1 - 22], [X1 - 22, Y1 - 22]][i]; D.spr((t >> 3) + i & 1 ? 'walker1' : 'walker0', Math.round(wx + (1 - k) * 90), wy - (k < 1 ? Math.abs(Math.sin(t / 4)) * 6 : 0), { flip: true }); } };
    if (t > 50) {
      D.spr((t >> 2) & 1 ? 'tank1' : 'tank0', tx, ty, { s: 2, flip: true });
      if (tk >= 1) {
        const hx0 = tx + 4, hy0 = ty + 14, hx1 = kx + 5, hy1 = ky + (flat ? 10 : 0), N = 30, pts = [];
        for (let i = 0; i <= N; i++) { const u = i / N; pts.push([hx0 + (hx1 - hx0) * u, hy0 + (hy1 - hy0) * u - Math.sin(u * Math.PI) * 26 + Math.sin(u * 9 + t / 4) * 1.5]); }
        for (const [x, y] of pts) { D.rect(x - 1, y - 1, 3, 3, '0'); }
        for (const [x, y] of pts) D.px(x, y, '9');
        if (!flat) for (let j = 0; j < 4; j++) { const u = 1 - (((t * 0.02) + j / 4) % 1), q = pts[Math.round(u * N)]; D.rect(q[0] - 1, q[1] - 1, 2, 2, 'C'); }
        walkers();
        if ((t >> 4) & 1 && n > 0) C.big(flat ? 'SHLURP!' : 'SLURRRP', (hx0 + hx1) / 2, hy0 - 40, { s: 1, ital: 2, fill: ['7', '8', '9'], ol: '0', a: 'c' });
      }
    }
    g.restore();
    this.caption(X0 - 8, Y0 - 9, 'TO BE CONTINUED...?');
    this.caption(X1 - 66, Y0 - 9, 'CREDIT ' + BB.contN(S), '0', 'D');
    // the balloons
    [['YES!', X0 + 64, 'l'], ['NO...', X0 + 140, 'l']].forEach(([w, x, tl], i) => {
      const on = cs === i, y = Y1 - 56 - (on ? 2 + Math.round(Math.sin(t / 5)) : 0);
      this.balloon(x, y, w, tl, on);
      if (on && (t >> 3) & 1) D.text('>', x - 10, y + 6, 'l', { sh: '0' });
    });
    g.restore();
  },
  // GAME OVER: the last panel — grey halftone, the can knocked over and its fizz running out in a puddle, GAME OVER in fat grey
  // letters and FIZZLED OUT... in the caption
  drawOver() {
    const S = this.S, t = S.t, C = BBCard, g = D.g;
    C.dim(SW, SH, '0', Math.min(12, t / 2), OY, OY + FH);
    const X0 = 40, X1 = 280, Y0 = 50, Y1 = 176, dy = Math.round(-(1 - C.bounce(C.k(t, 4, 24))) * 180);
    g.save(); g.translate(0, dy);
    this.pagePanel(X0, Y0, X1 - X0, Y1 - Y0, 160 - X0, 90 - Y0, ['E', '8', '8']);
    g.save(); g.beginPath(); g.rect(X0 + 3, Y0 + 3, X1 - X0 - 6, Y1 - Y0 - 6); g.clip();
    // the Flatbots' answer to everything: a FLAT press. It drops on Pip — KA-RUNCH! — rises again, and Pip is flat as a sheet
    // of paper, eyes spinning; his crumpled can rolls away leaking the last of its fizz; at last he springs back up — BOING —
    // and wobbles there, dazed
    const px = X0 + 52, fy = Y1 - 4, slam = 26, up = C.inn(C.k(t, 50, 74)), dn = C.inn(C.k(t, 8, slam));
    const pressY = Math.round(Y0 - 60 + (fy - (Y0 - 60)) * dn - up * (fy - Y0 + 40)), shake = t >= slam && t < slam + 8 ? ((t & 2) ? 2 : -2) : 0;
    const flat = t >= slam, boing = C.k(t, 150, 160), sy = flat ? (boing > 0 ? 1 + Math.sin(boing * Math.PI * 3) * 0.3 * (1 - boing) : 0.14) : 1;
    if (flat && boing <= 0) {
      // Pip as a pancake lying on the floor: cap, face with spiral eyes, shirt, jeans, shoes, all 6 px thick
      const x0 = px - 6 + shake, y0 = fy - 7, band = (x, w, c) => D.rect(x0 + x, y0 + 1, w, 5, c);
      D.rect(x0 - 1, y0, 50, 7, '1'); band(0, 9, 'q'); D.rect(x0 + 1, y0 + 1, 3, 1, '7'); band(9, 10, 'b'); band(19, 13, 'm'); band(32, 11, 'z'); band(43, 5, '7');
      for (let i = 0; i < 2; i++) { const ex = x0 + 11 + i * 5, a = (t >> 2) + i * 2; D.px(ex + 1, y0 + 2, '1'); D.px(ex + ((a & 1) ? 2 : 0), y0 + 3 + ((a >> 1) & 1) - 1, '1'); D.px(ex + 1, y0 + 4, '1'); }
      D.rect(x0 + 14, y0 + 5, 3, 1, '1');
    } else { g.save(); g.translate(px + 16 + shake, fy); g.scale(2, 2 * (boing > 0 ? Math.min(1.2, boing * 1.6 + 0.14) * sy : sy)); D.spr('pip_hurt', -8, -24); g.restore(); }
    if (boing > 0 && boing < 1) C.big('BOING', px + 16, fy - 66, { s: 1, ital: 2, fill: ['7', '6', '8'], ol: '0', a: 'c' });
    if (boing >= 1) for (let i = 0; i < 3; i++) { const a = t / 10 + i * 2.1; C.spark(px + 16 + Math.cos(a) * 12, fy - 52 + Math.sin(a) * 3, 2, '7', '8'); }
    // the press itself: a steel block with hazard stripes, FLAT stamped on its face, on a shaft from the top of the panel
    if (pressY > Y0 - 58) {
      const bx = px - 14 + shake, bw = 60, bh = 34, by = pressY - bh;
      D.rect(bx + bw / 2 - 5, Y0, 10, Math.max(0, by - Y0), '9'); D.rect(bx + bw / 2 - 5, Y0, 2, Math.max(0, by - Y0), '8');
      D.rect(bx, by, bw, bh, '0'); D.rect(bx + 2, by + 2, bw - 4, bh - 4, '8'); D.rect(bx + 2, by + 2, bw - 4, 3, '6');
      for (let x = 0; x < bw - 4; x += 8) { D.rect(bx + 2 + x, by + bh - 9, 4, 6, 'm'); D.rect(bx + 6 + x, by + bh - 9, 4, 6, '0'); }
      D.text('FLAT', bx + bw / 2, by + 10, 'q', { a: 'c', sh: '0' });
    }
    if (t >= slam && t < slam + 30) { const k = C.k(t, slam, slam + 8); C.big('KA-RUNCH!', px + 60, fy - 40 - Math.round(C.back(k) * 6), { s: 2, ital: 4, fill: ['7', '6', '8', '9'], ol: '0', sh: '0', sd: 2, a: 'c' }); for (let i = 0; i < 8; i++) { const a = Math.PI + i * 0.45, d = 18 + (t - slam) * 2; D.rect(px + 16 + Math.cos(a) * d * 1.6, fy - 2 + Math.sin(a) * d * 0.3, 3, 2, '7'); } }
    // the can, crumpled, rolling away and leaking into a puddle
    if (t > slam) {
      const rk = C.out(C.k(t, slam, slam + 50)), cx = px + 50 + rk * 70, cy = Y1 - 14;
      const pw = Math.round(C.k(t, slam + 30, slam + 150) * 50); if (pw > 0) { D.rect(cx - pw + 4, cy + 6, pw, 3, 'y'); D.rect(cx - pw + 6, cy + 6, pw - 4, 1, 'x'); }
      g.save(); g.translate(cx, cy); g.rotate((1 - rk) * 7); D.spr('can_d', -9, -5, { s: 2 }); g.restore();
      for (let i = 0; i < 4; i++) { const ph = (t + i * 13) % 50; if (ph < 30) D.px(cx + 4 + i * 3, cy - 4 - ph * 0.4, ph < 15 ? 'x' : '9'); }
    }
    g.restore();
    if (t > 70) C.big('GAME OVER', 160, Y0 + 20, Object.assign(this.fat(3, 'grey'), { fx: i => { const k = C.k(t, 70 + i * 3, 80 + i * 3); return k <= 0 ? { hide: 1 } : { dy: -(C.back(k) - 1) * 10 - (1 - k) * 8 }; } }));
    if (t > 50) this.caption(X0 - 8, Y0 - 9, t > 110 ? 'FIZZLED OUT...' : 'FLATTENED!');
    if (t > 90) { const k = C.back(C.k(t, 90, 100)); C.big('PSSSH...', X1 - 66, Y1 - 38 - (1 - k) * 6, { s: 1, ital: 2, fill: ['7', '6', '8'], ol: '0' }); }
    g.restore();
    if (S.score > 0 && t > 60) D.text('SCORE ' + D.num(S.score), 160, 196, '7', { a: 'c', sh: '0' });
  },
  // THE END: the back cover — a sunburst of halftone rays, THE END in the burst, Pip with a can held high, and the score
  // in a caption box
  drawTheEnd() {
    const S = this.S, t = S.t, C = BBCard, g = D.g;
    D.clear('C');
    for (let i = 0; i < 16; i++) { const a0 = i * Math.PI / 8 + t * 0.004, a1 = a0 + Math.PI / 16; g.fillStyle = BB.PAL.B; g.beginPath(); g.moveTo(160, 100); g.lineTo(160 + Math.cos(a0) * 400, 100 + Math.sin(a0) * 400); g.lineTo(160 + Math.cos(a1) * 400, 100 + Math.sin(a1) * 400); g.closePath(); g.fill(); }
    for (let y = 0; y < 240; y += 6) for (let x = (y % 12 ? 3 : 0); x < 320; x += 6) { const d = Math.hypot(x - 160, y - 100); if (d > 130) D.rect(x, y, d > 170 ? 2 : 1, d > 170 ? 2 : 1, 'h'); }
    D.rect(0, 0, 320, 5, '0'); D.rect(0, 235, 320, 5, '0'); D.rect(0, 0, 5, 240, '0'); D.rect(315, 0, 5, 240, '0');
    const bk = C.back(C.k(t, 6, 20)); if (bk > 0.02) g.drawImage(this.cardBurst(Math.round(Math.min(1, bk) * 20) / 20), 0, 0, 260, 110, 30, 18, 260, 110);
    C.big('THE END', 160, 58, Object.assign(this.fat(4), { fx: i => { const k = C.k(t, 18 + i * 3, 28 + i * 3); return k <= 0 ? { hide: 1 } : { dy: -(C.back(k) - 1) * 10 - (1 - k) * 8 }; } }));
    // the last Flatbots, fizzed up, drift up off the page and pop
    for (let i = 0; i < 4; i++) { const per = 150 + i * 23, ph = (t + i * 47) % per, x = [40, 280, 70, 250][i] + Math.sin(t / 13 + i) * 5, y = 250 - ph * 1.3; this.bloatBot(x, y, 8 + (i & 1) * 2, t, y < 110 + i * 10 ? Math.min(1, (110 + i * 10 - y) / 26) : 0); }
    const hop = Math.abs(Math.sin(t / 10)) * 6;
    D.spr('pip_cheer', 132, 136 - hop, { s: 3 }); D.spr('can_hot', 176, 128 - hop, { s: 3 });
    for (let i = 0; i < 8; i++) { const ph = (t * 1.5 + i * 11) % 60; D.rect(184 + Math.sin(ph / 6 + i) * 6, 126 - hop - ph, 2, 2, ph < 30 ? 'D' : 'x'); }
    if (t > 40) { const k = C.out(C.k(t, 40, 50)); this.caption(16, 12 + Math.round((k - 1) * 20), 'THANK YOU FOR PLAYING!'); }
    if (t > 50) { const w = D.tw('SCORE ' + D.num(S.score)) + 14; this.caption(304 - w, 210, 'SCORE ' + D.num(S.score)); }
    if (t > 60) { const k = C.back(C.k(t, 60, 70)); C.big('FIZZ!', 300, 26 - (1 - k) * 6, { s: 2, ital: 4, fill: ['7', 'x', 'x', 'y', 'y', 'z', 'z'], ol: '0', ow: 1, sh: '0', sd: 2, a: 'r', fx: i => ({ dy: Math.round(Math.sin(t / 5 + i) * 1.5) }) }); }
  },
  drawSelect() {
    const S = this.S, t = S.t; D.clear('0'); this.bubblesBg(t);
    D.text('SELECT MODE', 160, 22, 'C', { a: 'c', s: 2 });
    const rows = [['EASY', 'CONTINUE x 2', 'LIFE x 5 - 1 ROUND'], ['NORMAL', 'CONTINUE x ' + this.contStock(), 'LIFE x 3'], ['ARCADE', 'NO CONTINUE', 'FASTER FLATBOTS']];
    rows.forEach((r, i) => {
      const y = 48 + i * 52, on = S.sel === i;
      D.rect(48, y, 224, 46, on ? '2' : '0'); D.frame(48, y, 224, 46, on ? 'C' : '9');
      if (on) { D.spr((t >> 4) & 1 ? 'pip_shake' : 'pip_stand', 58, y + 11); D.spr((t >> 4) & 1 ? 'can_hot' : 'can', 66 + ((t >> 4) & 1), y + 22 - ((t >> 4) & 1) * 8); }
      D.text(r[0], 86, y + 5, on ? 'C' : '8', { s: 2 }); D.text(r[1], 86, y + 23, on ? 'x' : '9'); D.text(r[2], 86, y + 34, on ? '7' : '9');
    });
    D.text('A / START = GO', 160, 214, '8', { a: 'c' });
  },
  bubblesBg(t) { for (let i = 0; i < 40; i++) { const x = (i * 83 + 11) % 320, y = 240 - ((t * (0.3 + (i % 4) * 0.15) + i * 41) % 260); D.px(x, y, i % 3 ? '3' : 'z'); if (i % 5 === 0) { D.px(x + 1, y, '3'); D.px(x, y - 1, '3'); } } },
  drawStory() {
    const S = this.S, pages = S.mode === 'opening' ? STORY.open : STORY.end, pg = pages[Math.min(S.sp, pages.length - 1)], t = S.t, f = S.t;
    D.clear('0'); this.bubblesBg(t + S.sp * 100);
    // a picture per page
    const k = S.mode === 'opening' ? S.sp : 3 + S.sp;
    if (S.mode === 'opening') this.openArt(k, t);
    else {
      D.rect(40, 24, 240, 120, '1'); D.frame(40, 24, 240, 120, 'C');
      D.g.save(); D.g.beginPath(); D.g.rect(41, 25, 238, 118); D.g.clip();
      this.storyPic(k, t);
      D.g.restore();
    }
    const n = Math.min(99, Math.floor(t / 2));
    let used = 0;
    pg.forEach((line, i) => { const s = line.slice(0, Math.max(0, n - used)); used += line.length; D.text(s, 160, 160 + i * 14, i === 1 && S.mode === 'opening' && S.sp === 2 ? 'm' : '7', { a: 'c' }); });
    if (t > 40 && (t >> 4) & 1) D.text(S.mode === 'opening' ? 'A NEXT   START SKIP' : 'A NEXT', 160, 214, '8', { a: 'c' });
  },
  /* ---- the opening, played out (こあ2 2026-12-12「オープニングのアニメーションをもっとリッチに（全ゲーム）」, bitbox-spec §2):
     a wide comic panel per page. 0 BUBBLE TOWN: the camera pans along the bright street to the fountain in the square; bubbles
     everywhere, POP!, Pip runs by and hops with a can. 1 the sky goes dark, the Baron's machine looms in at the top, his hose
     drops — SLURRRRP! — the bubbles spiral up into it, the town drains to grey and the Flatbots march in. 2 the flat grey
     town: Flatbots close in on Pip from both sides; ?!, then SHAKE! SHAKE! — the can goes hot — KA-POW! the burst knocks them
     flying and Pip shoots up on a jet of fizz. */
  opTown(cam, grey, t) {
    // a row of shop fronts along a 520-wide street, coloured or drained (grey 0..1: buildings go grey from the left)
    const R = D.rect, cols = ['5', '4', 'w', 's', 'C', 'm'], gcol = ['8', '9', '6', '9', '8', '6'];
    for (let i = 0; i < 20; i++) {
      const w = 22 + (i * 7) % 12, x = i * 28 - cam, h = 40 + (i * 37) % 44;
      if (x > SW || x + w < 0) continue;
      const gr = grey > (i / 20), c = gr ? gcol[i % 6] : cols[i % 6], y = 130 - h;
      R(x - 1, y - 1, w + 2, h + 1, '0'); R(x, y, w, h, c); R(x, y, w, 3, gr ? '7' : 'D');
      for (let yy = y + 7; yy < 124; yy += 9) for (let xx = x + 4; xx < x + w - 5; xx += 8) R(xx, yy, 4, 4, gr ? '2' : ((xx + yy + i) % 5 ? 'l' : 'D'));
      if (!gr && i % 3 === 0) { R(x + 2, y + h - 18, w - 4, 4, 'p'); for (let k = 0; k < w - 4; k += 4) R(x + 2 + k, y + h - 18, 2, 4, 'D'); }   // the awnings
      if (gr && i % 4 === 1) { R(x + 2, y - 4, w - 4, 2, '9'); }   // squashed flat
    }
    R(0, 130, SW, 20, grey >= 1 ? '9' : '2'); R(0, 130, SW, 2, grey >= 1 ? '6' : 'E');
  },
  storyBaron(x, y, t, sneer) {
    // the Baron's machine: a grey hull, him behind the glass in his flat hat, red lights along the bottom
    const R = D.rect; x = Math.round(x); y = Math.round(y);
    R(x - 31, y - 1, 62, 46, '0'); R(x - 30, y, 60, 44, '9'); R(x - 30, y, 60, 3, '8');
    R(x - 18, y + 6, 36, 22, '0'); R(x - 17, y + 7, 34, 20, 'A');
    R(x - 9, y + 4, 18, 4, '0'); R(x - 13, y + 8, 26, 2, '0');
    R(x - 7, y + 12, 14, 12, 'b'); R(x - 5, y + 15, 3, 2, '0'); R(x + 2, y + 15, 3, 2, '0'); R(x - 6, y + 20, 12, 2, 'e');
    if (sneer) { R(x - 6, y + 13, 4, 1, '0'); R(x + 2, y + 13, 4, 1, '0'); R(x - 3, y + 23, 6, 1, '0'); }
    R(x - 30, y + 32, 60, 10, '2'); for (let i = 0; i < 7; i++) R(x - 26 + i * 8, y + 34, 5, 6, ((t >> 3) + i) % 3 ? 'q' : 'p');
    for (let i = 0; i < 3; i++) R(x - 20 + i * 18, y - 6, 4, 6, '8');
  },
  openArt(k, t) {
    const C = BBCard, g = D.g, R = D.rect, X0 = 16, Y0 = 14, W = 288, H = 136;
    R(X0 + 4, Y0 + 4, W, H, '0'); R(X0, Y0, W, H, '0');
    g.save(); g.beginPath(); g.rect(X0 + 3, Y0 + 3, W - 6, H - 6); g.clip();
    if (k === 0) {
      const cam = Math.round(C.inn(C.k(t, 0, 200)) * 200);
      R(0, 0, SW, 150, 'B'); for (let y = 17; y < 70; y += 4) for (let x = (y % 8 ? 0 : 2); x < SW; x += 4) D.px(x, y, 'C');
      C.disc(260 - cam * 0.2, 40, 14, 'l'); C.disc(260 - cam * 0.2, 40, 10, 'm');
      this.opTown(cam, 0, t);
      // the fountain in the square, spouting
      const fx = 470 - cam;
      if (fx > -50 && fx < 370) {
        R(fx - 30, 116, 60, 14, '0'); R(fx - 29, 117, 58, 12, 'E'); R(fx - 29, 117, 58, 3, 'D'); R(fx - 26, 120, 52, 4, 'B');
        R(fx - 5, 88, 10, 30, '0'); R(fx - 4, 89, 8, 29, 'E'); R(fx - 14, 86, 28, 6, '0'); R(fx - 13, 87, 26, 4, 'E'); R(fx - 13, 87, 26, 1, 'D');
        for (let i = 0; i < 16; i++) { const ph = (t * 1.2 + i * 5) % 30, side = i & 1 ? 1 : -1, d = ph * (0.8 + (i % 4) * 0.25); D.rect(fx + side * d, 84 - ph * 1.6 + ph * ph * 0.07, 2, 2, i % 3 ? 'C' : 'D'); }
        for (let i = 0; i < 5; i++) { const ph = (t + i * 13) % 60; C.ring(fx + Math.sin(ph / 7 + i) * 6, 80 - ph, 2, 'D'); }
      }
      // bubbles rising all over, some popping
      for (let i = 0; i < 36; i++) { const bx = (i * 53 + 7) % 300 + 10, by = 140 - ((t * (0.5 + (i % 3) * 0.3) + i * 31) % 130), r = 1 + (i % 3); if ((i + (t >> 5)) % 9 === 0 && by < 60) { C.pop('POP', bx, by + 3, 'p', t % 32, 28, { rise: 6 }); continue; } C.ring(bx, by, r, i & 1 ? 'D' : 'C'); D.px(bx - (r > 1 ? 1 : 0), by - (r > 1 ? 1 : 0), 'D'); }
      // Pip runs along the street with a can, hops at 150
      const px = Math.round(-20 + t * 1.1), hop = t > 150 && t < 180 ? Math.sin((t - 150) / 30 * Math.PI) * 20 : 0;
      if (px < 330) D.spr(hop ? 'pip_jump' : ['pip_run0', 'pip_run1', 'pip_run2', 'pip_run1'][(t >> 2) % 4], px, 114 - hop);
      if (t > 150) this.balloonIn(t - 150, 56, px - 4, 76 - hop, 'FIZZ!', 'l', true);
      g.restore();
      this.caption(X0 - 6, Y0 - 6, 'MEANWHILE, IN BUBBLE TOWN...');
    } else if (k === 1) {
      const dark = C.k(t, 0, 40), grey = C.k(t, 110, 230);
      R(0, 0, SW, 150, 'B'); C.dim(SW, 150, 'I', dark * 14);
      this.opTown(60, grey, t);
      // the machine looms in at the top, the hose drops
      const by = Math.round(-60 + C.out(C.k(t, 20, 60)) * 76), bx = 200, sneer = t > 80;
      const hk = C.out(C.k(t, 60, 90)), hx = 160, hy = Math.round(by + 40 + hk * 50);
      for (let i = 0; i <= 10; i++) { const q = i / 10, px = bx - 30 + (hx - bx + 30) * q + Math.sin(q * Math.PI) * -12, py = by + 34 + (hy - by - 34) * q + Math.sin(t / 4 + i) * (t > 90 ? 1 : 0); R(Math.round(px) - 4, Math.round(py) - 4, 8, 8, '0'); R(Math.round(px) - 3, Math.round(py) - 3, 6, 6, i % 2 ? 'e' : 'F'); }
      if (hk > 0) { R(hx - 9, hy, 18, 10, '0'); R(hx - 8, hy + 1, 16, 8, '9'); R(hx - 6, hy + 6, 12, 3, '0'); }
      this.storyBaron(bx, by, t, sneer);
      // the bubbles swirl up into the hose mouth
      const nb = Math.max(0, 40 - Math.floor(Math.max(0, t - 90) / 4));
      for (let i = 0; i < nb; i++) {
        const bx0 = (i * 53 + 7) % 300 + 10, by0 = 140 - ((i * 31) % 100);
        const q = t > 90 ? C.inn(Math.min(1, ((t - 90) / 120) * (1 + (i % 5) * 0.4))) : 0, a = q * 6 + i;
        const x = bx0 + (hx - bx0) * q + Math.cos(a) * 12 * q * (1 - q) * 4, y = by0 + (hy + 12 - by0) * q + Math.sin(a) * 6 * q * (1 - q) * 4;
        if (q < 0.98) C.ring(x, y, 1 + (i % 3), i & 1 ? 'D' : 'C');
      }
      if (t > 90 && t < 240) { const sh = Math.sin(t * 1.2); C.big('SLURRRRP!', 92 + sh, 30, { s: 2, ital: 4, fill: ['7', 'x', 'x', 'y', 'y', 'z', 'z'], ol: '0', ow: 1, sh: '0', sd: 2, a: 'c', fx: i => ({ dy: Math.round(Math.sin(t / 4 + i) * 2) }) }); }
      if (sneer && t < 300) this.balloonIn((t - 80) % 80, 56, bx - 130, by + 14, 'HEH HEH HEH', 'r');
      // the Flatbots march in along the street
      if (t > 160) for (let i = 0; i < 5; i++) { const wx = Math.round(330 - (t - 160 - i * 14) * 0.9); if (wx < 330 && wx > -20) D.spr(i === 2 ? 'tank' + ((t >> 3) & 1) : 'walker' + ((t >> 3) & 1), wx + i * 4, i === 2 ? 112 : 118, { flip: true }); }
      g.restore();
      this.caption(X0 - 6, Y0 - 6, 'BARON FLAT STRIKES!', 'D', 'p');
    } else {
      // the drained town; Pip in the middle at 2x; Flatbots close in from both sides
      R(0, 0, SW, 150, '2'); for (let y = 17; y < 130; y += 4) for (let x = (y % 8 ? 0 : 2); x < SW; x += 4) D.px(x, y, '1');
      this.opTown(60, 1, t);
      const boom = t >= 200, bk = boom ? C.k(t, 200, 210) : 0;
      if (boom) g.drawImage(this.cardBurst(Math.round(Math.min(1, C.back(bk) * 0.9) * 20) / 20), 0, 0, 260, 110, 30, 30, 260, 110);
      const close = C.out(C.k(t, 0, 120)) * 50;
      for (let i = 0; i < 4; i++) {
        const side = i & 1 ? 1 : -1, row = i >> 1, base = 160 + side * (130 - close - row * 18);
        if (boom) { const q = (t - 200) * 3; g.save(); g.translate(base + side * q, 116 - row * 4 - q * 0.8 + q * q * 0.004); g.rotate(side * q * 0.05); D.spr('walker' + ((t >> 3) & 1), -8, -12, { flip: side > 0 }); g.restore(); continue; }
        D.spr(row ? 'hopper' + ((t >> 3) & 1) : 'walker' + ((t >> 3) & 1), Math.round(base) - 8, 116 - row * 4, { flip: side > 0 });
      }
      const shaking = t >= 90 && t < 200, ph = shaking ? Math.sin((t - 90) * 0.75) : 0, sh = ph > 0;   // (a smooth fast shake, not a two-place flicker)
      if (!boom) {
        const jx = ph * 1.5;
        D.spr(shaking ? 'pip_shake' : 'pip_stand', 144 + jx, 92, { s: 2 });
        D.spr(shaking && (t > 140 || sh) ? 'can_hot' : 'can', 160 + jx + (shaking ? ph * 3 - 1 : -4), 96 + (shaking ? -4 - ph * 8 : 4), { s: 2 });
        if (shaking) { for (let i = 0; i < 8; i++) D.px(170 + i * 3 + (t % 3), 88 - (i % 3) * 3 - (t % 5), 'x'); for (let j = 0; j < 3; j++) { R(130 - j * 4, 100 + j * 8, 8, 1, '7'); R(190 + j * 4, 100 + j * 8, 8, 1, '7'); } }
        if (t > 40 && t < 90) { const q = t - 40; C.alpha(Math.min(1, q / 6, (50 - q) / 8), () => C.big('?!', 160, 64 - (1 - C.out(C.k(q, 0, 12))) * 10 + C.bob(t, 20, 1), Object.assign(this.fat(2, 'red'), {}))); }
        if (shaking) C.big('SHAKE! SHAKE!', 160, 30, { s: 2, ital: 4, fill: ['7', 'x', 'x', 'y', 'y', 'z', 'z'], ol: '0', ow: 1, sh: '0', sd: 2, a: 'c', fx: i => ({ dx: Math.round(Math.sin(t * 0.75 + i * 1.3) * 1.5), dy: Math.round(Math.cos(t * 0.6 + i) * 1) }) });
      } else {
        // the jet: Pip shoots up on a column of fizz
        const q = t - 200, py = Math.round(92 - C.out(Math.min(1, q / 40)) * 30 + Math.sin(t / 6) * 2);
        for (let i = 0; i < 18; i++) { const yy = py + 34 + i * 6, xx = 160 + Math.sin(i + t / 2) * (2 + i * 0.4); C.disc(xx, yy, 3 + i * 0.3, i & 1 ? 'C' : 'D'); }
        D.spr('pip_rush', 144, py, { s: 2 });
        C.big('KA-POW!', 160, 30, { s: 3, ital: 5, fill: ['7', 'x', 'x', 'y', 'y', 'z', 'z'], ol: '0', ow: 2, sh: '0', sd: 2, a: 'c', fx: i => { const kk = C.back(C.k(t, 200 + i * 2, 210 + i * 2)); return kk <= 0 ? { hide: 1 } : { dy: (1 - kk) * -12 }; } });
      }
      g.restore();
      this.caption(X0 - 6, Y0 - 6, 'THE LAST CAN IN TOWN...', '0', 'l');
    }
  },
  storyPic(k, t) {
    const R = D.rect, cx = 160;
    if (k === 0 || k === 4) {   // the town, sparkling (and again at the end)
      R(41, 25, 238, 118, 'A'); for (let i = 0; i < 9; i++) { const h = 30 + (i * 37) % 40; R(48 + i * 26, 143 - h, 20, h, ['5', '4', 'w', 's'][i % 4]); for (let y = 143 - h + 5; y < 140; y += 8) R(52 + i * 26, y, 4, 3, 'l'); }
      for (let i = 0; i < 30; i++) { const x = 45 + (i * 53) % 230, y = 140 - ((t * (0.5 + (i % 3) * 0.3) + i * 31) % 120); D.px(x, y, '7'); D.px(x + 1, y, 'x'); }
      if (k === 4) { D.spr('pip_cheer', cx - 16, 100, { s: 2 }); D.spr('can_hot', cx + 4, 92, { s: 2 }); }
    } else if (k === 1) {   // the Flatbots' factory pipes sucking up the bubbles
      R(41, 25, 238, 118, 'I'); R(41, 110, 238, 33, '2'); R(140, 25, 40, 60, '9'); R(130, 80, 60, 10, '8');
      for (let i = 0; i < 16; i++) { const y = 140 - ((t * 1.6 + i * 15) % 60); const x = cx + Math.sin((t + i * 20) / 8) * (y - 80) * 0.3; D.px(x, y, '7'); }
      D.spr('walker0', 70, 118, { s: 1 }); D.spr('walker1', 236, 118, { flip: true }); D.spr('drone0', 90, 50); D.spr('tank0', 200, 112, { flip: true });
      D.text('FLATBOTS', cx, 32, 'p', { a: 'c' });
    } else if (k === 2) {   // Pip and the last can
      R(41, 25, 238, 118, 'H'); R(41, 120, 238, 23, '2');
      const sh = (t >> 2) & 1; D.spr(sh ? 'pip_shake' : 'pip_stand', cx - 16, 72, { s: 2 }); D.spr(sh ? 'can_hot' : 'can', cx + (sh ? 2 : -4), 76 + (sh ? -12 : 4), { s: 2 });
      if (sh) for (let i = 0; i < 6; i++) D.px(cx + 10 + i * 3, 70 - (i % 3) * 3, 'x');
    } else if (k === 3) {   // the Baron fizzles
      R(41, 25, 238, 118, '0'); for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, r = (t * 1.2 + i * 7) % 90; D.px(cx + Math.cos(a) * r, 84 + Math.sin(a) * r * 0.6, i % 2 ? 'l' : 'n'); }
      D.spr('boom2', cx - 18, 66, { s: 4 });
    }
  },

  drawAttract() {
    const S = this.S, t = S.t;
    D.clear('0'); this.bubblesBg(t);
    if (S.mode === 'title') {
      this.logo(160, 40);
      D.spr((t >> 4) & 1 ? 'pip_shake' : 'pip_stand', 120, 104, { s: 2 }); D.spr((t >> 4) & 1 ? 'can_hot' : 'can', 136 + ((t >> 4) & 1) * 2, 124 - ((t >> 4) & 1) * 12, { s: 2 });
      D.spr('walker' + ((t >> 3) & 1), 200, 128, { s: 2, flip: true });
      if ((t >> 4) & 1) for (let i = 0; i < 6; i++) D.px(150 + i * 4, 118 - (i % 3) * 4, 'x');
      if ((t >> 5) % 2 === 0) D.text(BB.startTxt(), 160, 178, 'C', { a: 'c' });
      D.text('NORMAL ' + D.num(this.hi('normal')) + '  ARCADE ' + D.num(this.hi('arcade')), 160, 196, 'x', { a: 'c' });
      D.text('© 2026 CALMDUST', 160, 222, '8', { a: 'c' });
      D.text(BB.coinTxt(), 312, 222, '9', { a: 'r', sh: false });
    } else if (S.mode === 'cast') {
      D.text('- CAST -', 160, 12, 'C', { a: 'c', s: 2 });
      CAST.forEach((r, i) => { if (t < 20 + i * 30) return; const y = 40 + i * 28; const big = r[0].startsWith('tank'); D.spr(r[0], big ? 36 : 40, y - (r[0].startsWith('pip') ? 8 : big ? 4 : 0), { flip: false }); D.text(r[1], 76, y + 1, r[3]); D.text(r[2], 76, y + 10, '8'); });
      if (t > 220) { D.text('RUN TO FIZZ UP  SHAKE ← → FOR MORE', 160, 212, 'C', { a: 'c' }); D.text('HOLD SHOT TO SPRAY  POP THE BALLOONS', 160, 224, '7', { a: 'c' }); }
    } else {
      const bd = S.board || 'normal';
      D.text('BEST 10', 160, 8, 'C', { a: 'c', s: 2 }); D.text(bd.toUpperCase(), 160, 28, bd === 'arcade' ? 'p' : bd === 'easy' ? 'm' : 'x', { a: 'c' });
      this.scores(bd).forEach((r, i) => { const y = 44 + i * 17, c = S.hl === r.n + r.s ? ((t >> 3) & 1 ? 'm' : '7') : i < 3 ? ['m', 'E', 'n'][i] : '6'; D.text(String(i + 1).padStart(2, ' ') + '.', 76, y, c); D.text(r.n, 116, y, c); D.text(D.num(r.s, 7), 244, y, c, { a: 'r' }); });
    }
  },
  // the logo: FIZZ in big bubbly letters, FORCE under it in a band
  logo(cx, y) {
    const g = D.g, t = this.S ? this.S.t : 0;
    const txt = 'FIZZ', s = 4, w = D.tw(txt, s), x = Math.round(cx - w / 2);
    D._t(txt, x + 4, y + 4, '1', s); D._t(txt, x + 2, y + 2, 'i', s); D._t(txt, x, y, 'C', s);
    g.save(); g.beginPath(); g.rect(x, y, w, 10); g.clip(); D._t(txt, x, y, 'B', s); g.restore();
    g.save(); g.beginPath(); g.rect(x, y, w, 3); g.clip(); D._t(txt, x, y, '7', s); g.restore();
    // bubbles rising out of the letters
    for (let i = 0; i < 8; i++) { const bx = x + 8 + i * 15, by = y - 4 - ((t * 0.6 + i * 9) % 18); D.px(bx, by, '7'); if (i % 2) { D.px(bx + 1, by, 'x'); D.px(bx, by - 1, 'x'); } }
    D.rect(cx - 62, y + 32, 124, 16, '1'); D.rect(cx - 60, y + 33, 120, 14, 'p'); D.rect(cx - 60, y + 33, 120, 2, 's');
    D.text('FORCE', cx, y + 36, 'l', { a: 'c', s: 1, sh: '1' });
    D.text('★', cx - 50, y + 36, 'm'); D.text('★', cx + 44, y + 36, 'm');
  },
  drawEntry() {
    const S = this.S, t = S.t; D.clear('0'); this.bubblesBg(t);
    D.text('CONGRATULATIONS!', 160, 38, 'C', { a: 'c', s: 2 });
    D.text('ENTER YOUR NAME', 160, 66, '7', { a: 'c' });
    D.text('SCORE ' + D.num(S.score), 160, 84, 'x', { a: 'c' });
    for (let i = 0; i < 3; i++) { const x = 136 + i * 20, on = i === S.ni; D.text(S.name[i], x, 116, on && (t >> 3) & 1 ? 'm' : '7', { s: 2 }); D.rect(x, 134, 14, 2, on ? 'm' : '9'); }
    D.text('↑↓ SELECT   A NEXT   B BACK', 160, 164, '8', { a: 'c' }); D.text('START = DONE', 160, 176, '8', { a: 'c' });
    D.spr('pip_cheer', 152, 190); D.spr('can_hot', 160, 186);
    BBSel.entryClock(this);   // the 20 s to enter it (js/modesel.js)
  },
  // ---- save support: a save resumes the stage from its last checkpoint ----
  snapshot() { const S = this.S; return JSON.parse(JSON.stringify({ stage: S.stage, round: S.round, score: S.score, lives: S.lives, nextLife: S.nextLife, seed: S.seed, sid: S.sid, gm: S.gm, cont: S.cont, conts: S.conts, fz: S.fz, taken: S.taken, chk: S.chk, crates: S.crates, fizzed: S.fizzed, hp: S.hp, frame: S.frame })); },
  restore(o) {
    this.S = Object.assign({ mode: 'ready', t: 0 }, o);
    const hp = this.S.hp; this.layKey = ''; this.loadStage(false); this.S.hp = hp; this.S.mode = 'ready'; this.S.t = 0;
  },
  resumeSong(S) { return STAGES[S.stage].music; },
  saveLabel(S) { return 'STAGE ' + (S.stage + 1) + (S.round > 1 ? ' / ROUND ' + S.round : ''); },
  canSave() { const S = this.S, m = S && S.mode; return (m === 'play' || m === 'ready') && !S.lock; },
  playing() { const m = this.S && this.S.mode; return !!m && !['title', 'cast', 'scores'].includes(m); },
};
G.music = window.FizzMusic;
G.i18n = window.FizzI18n;
// the printed cabinet art (cab/cabinet.js loads after this file)
Object.defineProperty(G, 'cab', { get() { return window.FIZZ_CAB || null; } });
BB.add(G);
})();
