/* FIZZ FORCE — BITBOX ARCADE (YOKO 320×240). A side-scrolling run-and-gun: Pip shakes his soda can (waggle the lever
   left-right) to build pressure, then spends it on a jet jump, a piercing POP shot or a FIZZ RUSH through the Flatbots'
   factory. claude/bitbox-fizz-spec.md is the design; physics.js the movement; stages.js the maps. */
(function () {
'use strict';
const { D, IN } = BB;
const Ph = window.FizzPhys, STAGES = window.FizzStages, T = Ph.T, TS = Ph.TS, K = Ph.K;
const SW = 320, SH = 240, OY = 16, FH = 208;          // playfield: y 16..224 on screen, 13 rows of 16
const PMAX = Ph.PRESS_MAX, SEG = Ph.SEG;
const RECKEY = 'fizz';
const SHAKE_ADD = 15;                                   // pressure per lever reversal (about 7 reversals a segment)
const OVER_BURST = 7;                                   // reversals past full before the can bursts
const CHARGE0 = 18, CHARGE_STEP = 20;                   // B held: first POP level after 18 frames, then one more every 20
const RUSH_T = 26, RUSH_V = 5.2, RUSH_COST = 200;
const INV_T = 100;
const MAXB = 3;                                         // bubbles on screen at once

/* ---------------- enemies ---------------- */
// w,h: hit box (feet at y, centred on x); hp; pts; fly: no gravity
const EN = {
  walker: { w: 14, h: 13, hp: 2, pts: 100 },
  hopper: { w: 12, h: 14, hp: 2, pts: 200 },
  drone: { w: 14, h: 10, hp: 1, pts: 200, fly: true },
  turret: { w: 14, h: 15, hp: 4, pts: 300 },
  tank: { w: 22, h: 18, hp: 12, pts: 1000 },
  bomber: { w: 14, h: 8, hp: 2, pts: 300, fly: true },
  spinner: { w: 14, h: 14, hp: 3, pts: 300 },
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

/* ---------------- the game object ---------------- */
const G = {
  id: 'fizz', name: 'FIZZ FORCE', screen: 'yoko', w: SW, h: SH, color: '#45d6a0',
  S: null, L: null, lay: null, strip: null, layKey: '',
  padLabels: { a: 'fzJump', b: 'fzShot' },
  noPause: ['entry', 'select', 'continue', 'opening', 'ending'],
  howKeys(touch) {
    return touch
      ? [['✚', 'fzMove'], ['← → ← →', 'fzShake'], ['A', 'fzJump'], ['A … A', 'fzJet'], ['B', 'fzShot'], ['↑ + B', 'fzAim'], ['B ———', 'fzPop'], ['↓ + B', 'fzRush'], ['↓ + A', 'fzDrop']]
      : [['← → / A D', 'fzMove'], ['← → ← →', 'fzShake'], ['Z / Space', 'fzJump'], ['Z … Z', 'fzJet'], ['X / Shift', 'fzShot'], ['↑ + X', 'fzAim'], ['X ———', 'fzPop'], ['↓ + X', 'fzRush'], ['↓ + Z', 'fzDrop']];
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
  newGame(gm) {
    gm = gm === 'arcade' || gm === 'easy' ? gm : 'normal';
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    const fresh = !((r.seen || {})[RECKEY]);
    this.S = { mode: 'opening', t: 0, sp: 0, stage: 0, round: 1, score: 0, lives: 3, nextLife: 30000, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm,
      cont: gm === 'arcade' ? 0 : gm === 'easy' ? 2 : this.contStock(), conts: 0, fz: 0, signsOn: fresh };
    Chip.stop(); Chip.play('story');
  },
  maxHp() { return this.S.gm === 'easy' ? 5 : 3; },
  // later rounds: quicker bots, more bullets
  spd() { const S = this.S; return (S.gm === 'easy' ? 0.85 : 1) * Math.min(1.6, 1 + (S.round - 1) * 0.2) * (S.gm === 'arcade' ? 1.1 : 1); },
  fireMul() { const S = this.S; return (S.gm === 'easy' ? 1.45 : S.gm === 'arcade' ? 0.8 : 1) / Math.min(1.7, 1 + (S.round - 1) * 0.25); },
  loadStage(fresh) {
    const S = this.S, def = this.def();
    this.L = Ph.makeLevel(def);
    if (fresh) { S.taken = {}; S.chk = null; S.crates = {}; S.hp = this.maxHp(); S.signN = 0; }
    for (const k in S.crates) this.L.hp[k] = 0, this.L.g[k] = T.E;
    const key = S.stage + '|' + def.theme;
    if (this.layKey !== key) { this.lay = bakeLayers(def.theme); this.strip = bakeTiles(this.L, def.theme); this.layKey = key; }
    this.respawn();
    S.mode = 'intro'; S.t = 0; S.stageF = S.frame || 0;
    Chip.stop(); Chip.play('start');
  },
  // a life starts at the stage start or the last checkpoint passed
  respawn() {
    const S = this.S, L = this.L;
    const P = Ph.newPlayer(L);
    if (S.chk) { P.x = S.chk.x; P.y = S.chk.y; }
    P.inv = 90; P.hurt = 0; P.rush = 0;
    S.P = P; S.cam = clamp(P.x - 96, 0, L.W * TS - SW); P.minX = S.cam;
    S.en = []; S.shots = []; S.esh = []; S.fx = []; S.pops = []; S.chg = 0; S.over = 0; S.burst = 0; S.drops = [];
    S.spawned = {}; S.boss = null; S.lock = null; S.bossT = 0; S.frame = S.frame || 0; S.dieT = 0; S.clearT = 0; S.warnT = 0;
    S.hp = this.maxHp();
    if (S.fz < SEG) S.fz = SEG;     // every life starts with one segment in the can
    // anything that was on screen before the checkpoint stays behind
    L.ents.forEach((e, i) => { if (e.x < S.cam - 16) S.spawned[i] = 1; });
  },
  addScore(n, x, y, c) {
    const S = this.S; S.score += n; if (x != null) S.pops.push({ x, y, t: 50, n: String(n), c: c || '7' });
    if (S.score >= S.nextLife) { S.lives++; S.nextLife += 50000; Chip.sfx('oneup'); S.pops.push({ x: S.P.x, y: S.P.y - 40, t: 80, n: '1UP!', c: 'm' }); }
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
    const ctl = P.hurt <= 0 && P.rush <= 0;
    const inp = ctl ? { l: IN.h('l'), r: IN.h('r'), u: IN.h('u'), d: IN.h('d'), jp: IN.p('a'), jh: IN.h('a'), jet: S.fz >= SEG } : { jh: P.rush > 0 };
    P.minX = S.cam;
    // ---- the rush: straight ahead, no gravity
    if (P.rush > 0) {
      P.rush--; P.vy = 0; P.vx = P.face * RUSH_V;
      const ox = P.x; let left = RUSH_V;
      while (left > 0) { const nx = P.x + P.face * Math.min(1, left); if (Ph.boxHitsSolid(L, nx, P.y) || nx - 5 < P.minX) { this.rushCrate(nx); break; } P.x = nx; left -= 1; }
      if (P.x === ox && P.rush > 4) { P.rush = 4; S.shake = 6; Chip.sfx('crate'); }
      if (S.frame % 2 === 0) this.foam(P.x - P.face * 8, P.y - 10, 2, -P.face);
      if (P.rush === 0) { P.inv = Math.max(P.inv, 24); P.vx = P.face * 1.2; P.st = Ph.floorAt(L, P.x, P.y) != null ? 'ground' : 'air'; }
    } else {
      if (P.hurt > 0) P.hurt--;
      if (P.aimT > 0) P.aimT--;
      const ev = Ph.step(P, inp, L);
      for (const e of ev) {
        if (e === 'jump') { Chip.sfx('jump'); this.dust(P.x, P.y, 3); }
        else if (e === 'land') { Chip.sfx('land'); this.dust(P.x, P.y, 4); }
        else if (e === 'jet') { S.fz -= SEG; Chip.sfx('jet'); for (let i = 0; i < 10; i++) this.foam(P.x + (i - 5), P.y, 1, 0, 2 + i % 3); }
        else if (e === 'rev') this.shook();
      }
      if (P.jetT > 0 && S.frame % 2 === 0) this.foam(P.x + (rr(S) * 6 - 3), P.y + 2, 1, 0, 2.2);
    }
    if (P.inv > 0) P.inv--;
    // over-shaking: the can is full and still going → it bursts and loses half
    if (S.over > 0 && P.shake <= 0) S.over = Math.max(0, S.over - 0.1);
    if (S.burst > 0) S.burst--;
    // ---- buttons: B = bubble (and charge), ↓+B = rush
    if (ctl) {
      if (IN.p('b')) {
        if (IN.h('d') && S.fz >= RUSH_COST) { S.fz -= RUSH_COST; P.rush = RUSH_T; P.inv = RUSH_T + 4; P.shake = 0; S.chg = 0; P.hits = {}; Chip.sfx('rush'); S.shake = 4; }
        else if (IN.h('d') && S.fz < RUSH_COST) { Chip.sfx('dud'); S.pops.push({ x: P.x, y: P.y - 34, t: 40, n: 'NEED 2!', c: 'p' }); }
        else this.fire();
      }
      if (IN.h('b') && !IN.h('d') && P.rush <= 0) {
        S.chg++;
        const lv = this.chargeLv();
        if (lv > (S.chgLv || 0)) { S.chgLv = lv; Chip.sfx('charge' + lv); }
      } else {
        if (S.chg && IN.r('b')) { const lv = this.chargeLv(); if (lv > 0) this.popShot(lv); }
        S.chg = 0; S.chgLv = 0;
      }
    }
    // ---- camera: only forward; locks on the boss room
    const room = L.boss;
    if (!S.lock && room && P.x > room.x + 40) { S.lock = room.x; S.bossT = 0; Chip.stop(); Chip.sfx('warn'); S.warnT = 150; }
    const target = S.lock != null ? S.lock : Math.min(L.W * TS - SW, Math.max(S.cam, P.x - 140));
    S.cam = S.lock != null ? Math.min(S.lock, S.cam + 3) : target;
    if (S.lock != null && S.cam >= S.lock) { S.cam = S.lock; P.minX = S.lock; if (!S.boss && S.warnT <= 0) this.startBoss(); }
    if (S.warnT > 0) { S.warnT--; if (S.warnT % 30 === 0 && S.warnT > 0) Chip.sfx('warn'); }
    if (P.x + 5 > L.W * TS) P.x = L.W * TS - 5;
    // ---- checkpoints and signs
    for (const k of L.checks) if (P.x >= k.x && (!S.chk || S.chk.x < k.x)) { S.chk = { x: k.x, y: k.y }; Chip.sfx('check'); S.pops.push({ x: k.x, y: k.y - 40, t: 70, n: 'CHECK!', c: 'C' }); }
    // ---- spawn what comes into view
    L.ents.forEach((e, i) => {
      if (S.spawned[i] || e.x > S.cam + SW + 24) return;
      S.spawned[i] = 1;
      if (EN[e.type]) { const d = EN[e.type]; S.en.push({ type: e.type, x: e.x, y: e.y, vx: 0, vy: 0, dir: e.x > P.x ? -1 : 1, hp: d.hp * (S.round > 2 ? 1.5 : 1) | 0, t: (rr(S) * 60) | 0, st: 'go', home: e.y, flash: 0, id: i }); }
      else if (!S.taken[i]) S.drops.push({ type: e.type, x: e.x, y: e.y, id: i, t: 0 });
    });
    this.stepEnemies();
    this.stepShots();
    if (S.boss) this.stepBoss();
    this.stepPickups();
    this.stepFx();
    if (S.shake > 0) S.shake--;
    // ---- hazards
    if (P.y > FH + 24) return this.die('fall');
    if (this.touchTile(P, T.SYRUP)) return this.die('sink');
    if (this.touchTile(P, T.SPIKE) && P.rush <= 0) { this.hurt(P.x + P.face, true); P.vy = -4.2; P.st = 'air'; }
    for (const pr of L.presses) { const b = this.pressBox(pr); if (b && P.rush <= 0 && hit(this.pbox(), b)) this.hurt(pr.x + 8); }
  },
  touchTile(P, kind) {
    const L = this.L, c0 = Math.floor((P.x - 4) / TS), c1 = Math.floor((P.x + 4) / TS), r0 = Math.floor((P.y - 14) / TS), r1 = Math.floor((P.y - 1) / TS);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (Ph.tile(this.L, c, r) === kind) return true;
    return false;
  },
  pbox() { const P = this.S.P; return { x0: P.x - 4, x1: P.x + 4, y0: P.y - 18, y1: P.y - 1 }; },
  shook() {
    const S = this.S, P = S.P;
    if (S.fz < PMAX) {
      const was = Math.floor(S.fz / SEG); S.fz = Math.min(PMAX, S.fz + SHAKE_ADD);
      Chip.sfx(S.fz >= PMAX ? 'full' : Math.floor(S.fz / SEG) > was ? 'seg' : 'shk');
      if (Math.floor(S.fz / SEG) > was) S.pops.push({ x: P.x, y: P.y - 34, t: 30, n: S.fz >= PMAX ? 'MAX!' : Math.floor(S.fz / SEG) + '!', c: S.fz >= PMAX ? 'p' : 'C' });
    } else {
      S.over += 1; Chip.sfx('over');
      if (S.over >= OVER_BURST) {   // the can blows: half of it sprays out, Pip is pushed back
        S.over = 0; S.fz = PMAX / 2; S.burst = 40; P.vx = -P.face * 2.2; P.shake = 0;
        Chip.sfx('burst'); S.pops.push({ x: P.x, y: P.y - 36, t: 60, n: 'PSSHH!', c: 'x' });
        for (let i = 0; i < 24; i++) { const a = -Math.PI / 2 + (i / 23 - 0.5) * 2.2; S.fx.push({ k: 'foam', x: P.x + P.face * 6, y: P.y - 14, vx: Math.cos(a) * (1.5 + (i % 4)), vy: Math.sin(a) * (2 + (i % 3)), t: 40 }); }
      }
    }
    for (let i = 0; i < 2; i++) S.fx.push({ k: 'drop', x: P.x + P.face * 5 + (rr(S) * 6 - 3), y: P.y - 22, vx: (rr(S) - 0.5) * 1.6, vy: -1 - rr(S) * 1.2, t: 26 });
  },
  // ↑ aims: straight up, or up and forward while a direction is held too (the flying bosses, drones)
  aim() { const P = this.S.P; if (!IN.h('u')) return { x: P.face, y: 0 }; if (IN.h('l') || IN.h('r')) return { x: P.face * 0.72, y: -0.72 }; return { x: 0, y: -1 }; },
  chargeLv() { const S = this.S; if (S.chg < CHARGE0) return 0; return Math.min(4, Math.floor(S.fz / SEG), 1 + Math.floor((S.chg - CHARGE0) / CHARGE_STEP)); },
  canPos() { const P = this.S.P; return IN.h('u') ? { x: P.x + P.face * 4, y: P.y - 20 } : { x: P.x + P.face * 6, y: P.y - 10 }; },
  fire() {
    const S = this.S, P = S.P;
    if (S.shots.filter(s => !s.pop).length >= MAXB) return;
    const c = this.canPos(), a = this.aim();
    S.shots.push({ x: c.x + a.x * 3, y: c.y - 2 + a.y * 6, vx: a.x * 4.8 + (a.y ? 0 : P.vx * 0.3), vy: a.y * 4.8, t: 0, life: 42, dmg: 1, r: 2, w: S.frame });
    Chip.sfx('shot'); if (a.y) P.aimT = 14;
  },
  popShot(lv) {
    const S = this.S, P = S.P, c = this.canPos();
    S.fz -= lv * SEG;
    const a = this.aim(), sp = 4.2 + lv * 0.4;
    S.shots.push({ x: c.x + a.x * 6, y: c.y - 2 + a.y * 8, vx: a.x * sp, vy: a.y * sp, t: 0, life: 70, dmg: 2 + lv * 3, r: 4 + lv * 2, pop: lv, pierce: [], chain: 0, w: S.frame });
    if (a.y) P.aimT = 20;
    Chip.sfx('pop' + lv); S.shake = 2 + lv;
    if (!a.y) P.vx -= P.face * (0.6 + lv * 0.4);   // a little kick back
    for (let i = 0; i < 6 + lv * 3; i++) this.foam(c.x, c.y, 1, P.face, 1 + rr(S) * 2);
  },
  rushCrate(nx) { const L = this.L, P = this.S.P; const c = Math.floor((nx + P.face * 5) / TS); for (const r of [Math.floor((P.y - 4) / TS), Math.floor((P.y - 16) / TS)]) if (Ph.tile(L, c, r) === T.CRATE) this.breakCrate(c, r); },
  breakCrate(c, r) {
    const S = this.S, L = this.L, k = r * L.W + c;
    L.g[k] = T.E; L.hp[k] = 0; S.crates[k] = 1; Chip.sfx('crate'); this.addScore(50, c * TS + 8, r * TS + 4);
    for (let i = 0; i < 8; i++) S.fx.push({ k: 'chip', x: c * TS + 8, y: r * TS + 8, vx: (rr(S) - 0.5) * 3, vy: -1 - rr(S) * 2.5, t: 30, c: i % 2 ? 'd' : 'c' });
    if (rr(S) < 0.3) S.drops.push({ type: rr(S) < 0.5 ? 'can' : 'cap', x: c * TS + 8, y: (r + 1) * TS, t: 0, fall: true, vy: -2 });
  },
  stepShots() {
    const S = this.S, L = this.L;
    for (const s of S.shots) {
      s.t++; s.x += s.vx; s.y += s.vy;
      if (!s.pop) s.y += Math.sin((s.t + s.w) / 3) * 0.35;
      if (s.t > s.life || s.x < S.cam - 20 || s.x > S.cam + SW + 20) { s.dead = 1; continue; }
      // walls: bubbles pop, POP shots smash crates and stop on metal
      const c = Math.floor(s.x / TS), r = Math.floor(s.y / TS), v = Ph.tile(L, c, r);
      if (v === T.CRATE) { if (s.pop) { this.breakCrate(c, r); } else { const k = r * L.W + c; L.hp[k]--; Chip.sfx('tink'); if (L.hp[k] <= 0) this.breakCrate(c, r); s.dead = 1; this.popFx(s.x, s.y, 0); continue; } }
      else if (Ph.isSolid(v)) { s.dead = 1; this.popFx(s.x, s.y, s.pop || 0); continue; }
      const sb = { x0: s.x - s.r, x1: s.x + s.r, y0: s.y - s.r, y1: s.y + s.r };
      for (const e of S.en) {
        if (e.dead || (s.pierce && s.pierce.includes(e))) continue;
        if (!hit(sb, this.ebox(e))) continue;
        let dmg = s.dmg;
        if (e.type === 'tank' && !s.pop && Math.sign(s.vx) === -e.dir && s.y > e.y - 14) { dmg = 0; Chip.sfx('tink'); this.spark(s.x, s.y); }   // the shield
        if (dmg) this.damage(e, dmg, s);
        if (s.pop) { s.pierce.push(e); s.chain++; } else { s.dead = 1; break; }
      }
      if (!s.dead && S.boss && S.boss.vul) {
        for (const b of this.bossBoxes()) if (hit(sb, b)) { this.hitBoss(s.dmg, s.x, s.y, s); if (!s.pop) s.dead = 1; else s.life = Math.min(s.life, s.t + 2); break; }
      }
      // enemy bullets can be shot down
      for (const e of S.esh) if (!e.dead && e.shootable && Math.abs(e.x - s.x) < s.r + 4 && Math.abs(e.y - s.y) < s.r + 4) { e.dead = 1; this.boom(e.x, e.y, 0); this.addScore(50, e.x, e.y - 8); if (!s.pop) s.dead = 1; }
    }
    S.shots = S.shots.filter(s => !s.dead);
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
      if (e.dead || P.inv > 0 || P.rush > 0) continue;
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
  ebox(e) { const d = EN[e.type]; return { x0: e.x - d.w / 2, x1: e.x + d.w / 2, y0: e.y - d.h, y1: e.y }; },
  damage(e, n, src) {
    const S = this.S;
    e.hp -= n; e.flash = 6;
    if (e.hp <= 0) {
      e.dead = 1; const d = EN[e.type];
      const chain = src && src.pop ? Math.min(8, 1 << src.chain) : 1;
      this.addScore(d.pts * chain, e.x, e.y - d.h - 6, chain > 1 ? 'm' : '7');
      this.boom(e.x, e.y - d.h / 2, e.type === 'tank' ? 2 : 1); Chip.sfx(e.type === 'tank' ? 'bigboom' : 'boom');
      for (let i = 0; i < 4; i++) S.fx.push({ k: 'bolt', x: e.x, y: e.y - d.h / 2, vx: (rr(S) - 0.5) * 3, vy: -1.5 - rr(S) * 2, t: 40 });
      // drops: tanks always leave a can; others sometimes a cap, rarely a can
      const q = rr(S);
      if (e.type === 'tank' || q < 0.12) S.drops.push({ type: 'can', x: e.x, y: e.y - 4, t: 0, fall: true, vy: -2.5 });
      else if (q < 0.35) S.drops.push({ type: 'cap', x: e.x, y: e.y - 4, t: 0, fall: true, vy: -2.5 });
    } else Chip.sfx('hit');
  },
  hurt(fromX, soft) {
    const S = this.S, P = S.P;
    if (P.inv > 0 || P.rush > 0 || S.mode !== 'play') return;
    S.hp--; S.chg = 0;
    if (S.hp <= 0) return this.die('hit');
    P.inv = INV_T; P.hurt = 18; P.vx = (P.x < fromX ? -1 : 1) * 1.8; P.vy = -3; P.st = 'air'; P.shake = 0;
    Chip.sfx('hurt'); S.shake = 6;
  },
  die(how) {
    const S = this.S, P = S.P;
    S.mode = 'dying'; S.t = 0; S.how = how; P.vy = how === 'fall' ? 0 : -3.5; S.chg = 0;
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
      if (S.cs === 0) { S.cont--; S.conts++; S.lives = 3; S.score = 0; S.nextLife = 30000; Chip.sfx('coin'); this.respawn(); S.mode = 'ready'; S.t = 0; return; }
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
      if (P.rush > 0 && hit(pb, this.ebox(e))) { if (!P.hits[e.id]) { P.hits[e.id] = 1; this.damage(e, 10, null); S.shake = 4; } continue; }
      if (hit(pb, this.ebox(e))) this.hurt(e.x);
    }
    S.en = S.en.filter(e => !e.dead);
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
    const HP = { vendo: 80, chiller: 90, grinder: 100, baron: 150 }[def.boss];
    base.hp = base.max = Math.round(HP * (1 + (S.round - 1) * 0.3) * (S.gm === 'easy' ? 0.75 : 1));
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
  hitBoss(n, x, y, src) {
    const S = this.S, b = S.boss; if (!b || !b.vul || b.dieT) return;
    if (src && src.pop) { b.popHit = b.popHit || {}; if (b.popHit[src.w || src.t + ':' + src.x | 0]) return; }
    if (b.type === 'grinder' && b.st === 'grind') n = Math.round(n * 1.5);   // the core is low and open while it grinds
    b.hp -= n; b.flash = 5; this.addScore(10 * n);
    Chip.sfx('bhit'); this.spark(x, y);
    if (b.hp <= b.max / 2 && !b.half) { b.half = 1; b.ph = Math.max(b.ph, 1); S.pops.push({ x: b.x, y: 40, t: 60, n: 'ANGRY!', c: 'p' }); if (b.type === 'baron') { b.st = 'lift'; b.t = 0; b.ph = 2; } }
    if (b.hp <= 0) { b.hp = 0; b.dieT = 1; b.vul = false; Chip.stop(); Chip.sfx('bossdie'); S.esh = []; this.addScore(20000 * (S.round), b.x, 60, 'm'); }
  },
  stepBoss() {
    const S = this.S, b = S.boss, P = S.P, rx = this.L.boss.x, fy = 11 * TS, fm = this.fireMul(), sp = this.spd();
    b.t++; if (b.flash > 0) b.flash--;
    if (b.dieT) {
      b.dieT++;
      if (b.dieT % 6 === 0) { const bx = this.bossBoxes()[0] || { x0: b.x - 20, x1: b.x + 20, y0: b.y - 40, y1: b.y }; this.boom(bx.x0 + rr(S) * (bx.x1 - bx.x0), bx.y0 + rr(S) * (bx.y1 - bx.y0), 2); Chip.sfx('bigboom'); S.shake = 4; }
      if (b.dieT > 160) { S.boss = null; S.mode = 'clear'; S.t = 0; P.inv = 999; }
      return;
    }
    const pb = this.pbox();
    const touch = box => { if (P.rush > 0) { if (!P.hits.boss) { P.hits.boss = 1; this.hitBoss(10, P.x, P.y - 10, null); } return; } if (hit(pb, box)) this.hurt(b.x); };
    if (b.type === 'vendo') {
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
      b.x += Math.sin(b.t / 50) * 0.8; b.x = clamp(b.x, rx + 40, rx + 280); b.y = 56 + Math.sin(b.t / 23) * 6;
      if (b.st === 'in') { if (b.t > 60) { b.st = 'idle'; b.t = 0; b.vul = true; } }
      else if (b.st === 'idle') { if (b.t > (b.ph ? 40 : 70)) { b.st = ['blocks', 'wave', 'icicles'][b.n = ((b.n || 0) + 1) % 3]; b.t = 0; } }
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
      else if (b.st === 'idle') { b.y = fy; if (b.t > (b.ph ? 40 : 60)) { b.st = b.ph >= 2 ? ['stamp', 'missiles', 'stamp', 'roll'][b.n = ((b.n || 0) + 1) % 4] : ['roll', 'missiles'][b.n = ((b.n || 0) + 1) % 2]; b.t = 0; if (b.st === 'stamp' && b.ph >= 2) b.st = 'lift'; } }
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
      if (P.x > k.x - 14 && P.x < k.x + 14 && P.vy >= 0 && P.y >= top && P.y <= top + 5 && P.st !== 'ground') { P.y = top; P.vy = 0; P.st = 'ground'; P.onFloor = T.ICE; P.jetUsed = false; P.jetT = 0; P.coyote = 0; P.onBlock = k; }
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
    this.drawFx();
    for (const p of S.pops) D.text(p.n, p.x, p.y - 8, p.c, { a: 'c' });
    ctx.restore();
    this.drawHud();
    if (S.warnT > 0 && (S.warnT >> 3) % 2) { D.rect(0, 92, SW, 34, 'r'); D.rect(0, 94, SW, 30, 'q'); D.text('WARNING!', 160, 98, 'l', { a: 'c', s: 2 }); D.text('A HUGE FLATBOT IS COMING', 160, 115, '7', { a: 'c' }); }
    if (S.mode === 'intro') this.drawIntro();
    if (S.mode === 'ready' && (S.t >> 3) % 4 !== 3) this.banner('READY!', 'm');
    if (S.mode === 'clear') this.drawClear();
    if (S.mode === 'gameover') this.banner('GAME OVER', 'p');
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
        const ph = (f >> 3) & 1; D.text(ph ? '←' : '→', cx - 12, y + 6, 'm'); D.text(ph ? '→' : '←', cx + 4, y + 6, 'm');
        D.spr(ph ? 'pip_shake' : 'pip_stand', cx - 8, cy - 8 + 0, { s: 1 }); D.spr(ph ? 'can_hot' : 'can', cx + (ph ? 1 : -2), cy - 6 + (ph ? -6 : 2));
        D.text('SHAKE!', x + 44, y + 8, 'C'); D.text('= FIZZ', x + 44, y + 20, '7');
        for (let i = 0; i < 4; i++) D.rect(x + 44 + i * 13, y + 32, 11, 6, i <= (f >> 5) % 4 ? 'C' : '2');
      } else if (kind === 'shot') {
        D.spr('pip_stand', cx - 8, cy - 8); D.spr('can', cx - 2, cy + 2);
        const bx = cx + 6 + ((f * 2) % 30); D.spr('bubble', bx, cy + 4);
        D.text(k.B + ' SHOT', x + 44, y + 10, 'm'); D.text('BUBBLES', x + 44, y + 24, '7');
      } else if (kind === 'jet') {
        const ph = (f % 90), up = ph < 30 ? ph : ph < 60 ? 30 : 90 - ph;
        D.spr(up > 10 ? 'pip_jump' : 'pip_stand', cx - 8, cy - 4 - up * 0.5); if (up > 16 && up < 30) for (let i = 0; i < 3; i++) D.px(cx + i - 1, cy + 22 - up * 0.5 + i * 2, 'x');
        D.text(k.A + ' ' + k.A, x + 44, y + 8, 'm'); D.text('FIZZ JET', x + 44, y + 20, '7'); D.text('USES 1', x + 44, y + 32, 'C');
      } else if (kind === 'pop') {
        const ph = f % 100, lv = Math.min(3, ph / 25 | 0);
        D.spr('pip_stand', cx - 8, cy - 8); D.spr(lv ? 'can_hot' : 'can', cx - 2, cy + 2);
        if (ph > 80) { const r = 6 + (ph - 80); D.g.strokeStyle = BB.PAL.x; D.g.beginPath(); D.g.arc(cx + 10 + (ph - 80) * 2, cy + 6, 4 + 3, 0, 7); D.g.stroke(); }
        D.text('HOLD ' + k.B, x + 44, y + 8, 'm'); D.text('POP SHOT', x + 44, y + 20, '7'); D.text('PIERCES', x + 44, y + 32, 'C');
      } else if (kind === 'rush') {
        const ph = f % 80; D.spr(ph > 30 && ph < 56 ? 'pip_rush' : 'pip_stand', cx - 12 + (ph > 30 && ph < 56 ? (ph - 30) : 0) * 0.5, cy - 8);
        D.text('↓ + ' + k.B, x + 44, y + 8, 'm'); D.text('FIZZ RUSH', x + 44, y + 20, '7'); D.text('USES 2', x + 44, y + 32, 'C');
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
    const S = this.S, f = S.frame, flip = e.dir < 0, tint = e.flash > 0 && (e.flash & 1) ? '7' : null;
    const o = { flip, tint };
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
  drawShot(s) {
    if (!s.pop) { D.spr('bubble', s.x - 2, s.y - 2); return; }
    const g = D.g, r = s.r, f = this.S.frame;
    g.fillStyle = BB.PAL.y; g.beginPath(); g.arc(s.x, s.y, r + 1, 0, 7); g.fill();
    g.fillStyle = BB.PAL.x; g.beginPath(); g.arc(s.x, s.y, r, 0, 7); g.fill();
    g.fillStyle = BB.PAL.B; g.beginPath(); g.arc(s.x - r * 0.3, s.y - r * 0.3, r * 0.55, 0, 7); g.fill();
    D.rect(s.x - r * 0.5, s.y - r * 0.6, 2, 2, '7');
    const m = Math.hypot(s.vx, s.vy) || 1, ux = s.vx / m, uy = s.vy / m;
    for (let i = 0; i < s.pop + 1; i++) { const a = f / 4 + i * 2.1, k = r + 3 + i * 3, w = Math.sin(a) * r * 0.7; D.px(s.x - ux * k - uy * w, s.y - uy * k + ux * w, i % 2 ? '7' : 'x'); }
  },
  drawBlock(k) {
    const x = k.x - 12, y = k.y - 16, fl = k.t > 280 && (k.t >> 2) % 2;
    if (fl) return;
    D.rect(x, y, 24, 16, 'z'); D.rect(x + 1, y + 1, 22, 14, 'x'); D.rect(x + 2, y + 2, 20, 3, '7'); D.rect(x + 3, y + 7, 2, 5, '7'); D.rect(x + 1, y + 13, 22, 2, 'y');
  },
  drawPlayer() {
    const S = this.S, P = S.P; if (!P) return;
    if (S.mode === 'dying' && S.how === 'fall') return;
    if (P.inv > 0 && P.inv < 900 && S.mode === 'play' && P.rush <= 0 && (P.inv >> 2) % 2) return;
    const f = S.frame, flip = P.face < 0, x = Math.round(P.x - 8), y = Math.round(P.y - 24);
    let name = 'pip_stand';
    const shaking = P.shake > 0 && P.st === 'ground';
    if (S.mode === 'dying') name = 'pip_hurt';
    else if (S.mode === 'clear') name = S.t > 60 ? 'pip_run' + ((S.t >> 3) % 3) : 'pip_cheer';
    else if (P.rush > 0) name = 'pip_rush';
    else if (P.hurt > 0) name = 'pip_hurt';
    else if (shaking || (P.aimT > 0 || IN.h('u')) && S.mode === 'play') name = 'pip_shake';
    else if (P.st !== 'ground') name = P.vy < 0 ? 'pip_jump' : 'pip_fall';
    else if (Math.abs(P.vx) > 0.2) name = 'pip_run' + ((P.t >> 3) % 3);
    else if ((f % 200) < 6) name = 'pip_blink';
    const bob = name.startsWith('pip_run') && ((P.t >> 3) % 3) === 1 ? -1 : 0;
    D.spr(name, x, y + bob, { flip });
    // the can: in the hand, waggled while shaking, nozzle down for the jet, behind for the rush
    const hot = S.fz >= PMAX || S.chg >= CHARGE0 && (f >> 2) & 1;
    if (S.mode === 'dying' || name === 'pip_hurt') return;
    if (P.rush > 0) { D.spr('can', flip ? x + 14 : x - 3, y + 13, { flip, rot: flip ? -Math.PI / 2 : Math.PI / 2 }); return; }
    if (P.jetT > 0 || (P.st !== 'ground' && P.jetUsed && P.vy < 0)) { D.spr('can_d', flip ? x + 1 : x + 6, y + 20, { flip }); return; }
    if (!shaking && name === 'pip_shake') { const dia = IN.h('l') || IN.h('r'); D.spr(hot ? 'can_hot' : 'can', flip ? x + 2 - (dia ? 2 : 0) : x + 9 + (dia ? 2 : 0), y + 2, { flip, rot: dia ? (flip ? -0.6 : 0.6) : 0 }); return; }
    if (shaking || name === 'pip_cheer') { const k = (P.t >> 1) % 3; D.spr(hot ? 'can_hot' : 'can', flip ? x + 3 - (k === 1 ? 1 : 0) : x + 8 + (k === 1 ? 1 : 0), y + 4 - k * 2, { flip, rot: (k - 1) * 0.35 * (flip ? -1 : 1) }); return; }
    D.spr(hot ? 'can_hot' : 'can', flip ? x + 3 : x + 8, y + 11 + bob, { flip });
    if (S.chg >= CHARGE0) { const lv = this.chargeLv(), c = this.canPos(); for (let i = 0; i < 3 + lv; i++) { const a = f / 3 + i * 2.1, r = 9 - ((f + i * 5) % 9); D.px(c.x + Math.cos(a) * r, c.y - 2 + Math.sin(a) * r, lv >= 3 ? 'm' : 'x'); } }
  },
  drawFx() {
    for (const f of this.S.fx) {
      if (f.k === 'foam') { D.px(f.x, f.y, f.t > 12 ? '7' : f.t > 6 ? 'B' : 'x'); if (f.t > 14) D.px(f.x + 1, f.y, '7'); }
      else if (f.k === 'drop') D.px(f.x, f.y, f.t > 12 ? 'B' : 'C');
      else if (f.k === 'dust') D.px(f.x, f.y, f.t > 8 ? '8' : '9');
      else if (f.k === 'spark') D.px(f.x, f.y, f.t & 2 ? 'l' : '7');
      else if (f.k === 'chip') D.rect(f.x, f.y, 2, 2, f.c);
      else if (f.k === 'sugar') D.px(f.x, f.y, f.t > 12 ? '7' : 'D');
      else if (f.k === 'bolt') D.spr('bolt', f.x - 2, f.y - 2);
      else if (f.k === 'ring') { D.g.strokeStyle = BB.PAL.x; D.g.beginPath(); D.g.arc(f.x, f.y, f.r + (12 - f.t) * 0.6, 0, 7); D.g.stroke(); }
      else if (f.k === 'boom') { const n = f.t < 6 ? 0 : f.t < 14 ? 1 : 2, s = f.big ? 2 : 1; D.spr('boom' + n, f.x - 4 * s - (n === 2 ? s : 0), f.y - 4 * s, { s }); }
    }
  },
  drawBoss() {
    const S = this.S, b = S.boss, f = S.frame, fl = b.flash > 0 && (b.flash & 1), fy = 11 * TS;
    const R = (x, y, w, h, c) => D.rect(x, y, w, h, fl ? '7' : c);
    if (b.dieT && (b.dieT >> 2) % 2) return;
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
      R(x + 6, y + 4, 36, 12, '1'); const eye = b.st === 'wave' && b.t < 30 ? 'p' : 'y'; R(x + 8, y + 6, 12, 8, eye); R(x + 28, y + 6, 12, 8, eye); R(x + 10 + Math.round(Math.sin(f / 20) * 2), y + 8, 4, 4, '1'); R(x + 30 + Math.round(Math.sin(f / 20) * 2), y + 8, 4, 4, '1');
      R(x + 40, y + 22, 3, 12, '8');
      for (let i = 0; i < 6; i++) R(x + 4 + i * 8, y + 40, 4, 3 + (i % 2) * 3, 'x');
      // the fans that keep it up
      const sp = (f >> 1) % 3; R(x - 8, y + 4 + sp, 8, 2, '8'); R(x + 48, y + 4 + (2 - sp), 8, 2, '8');
      if (f % 3 === 0) S.fx.push({ k: 'foam', x: b.x + (rr(S) - 0.5) * 40, y: b.y + 22, vx: 0, vy: 0.6, t: 20 });
    } else if (b.type === 'grinder') {
      const rx = this.L.boss.x, x = Math.round(b.x), cy = Math.round(b.cy);
      R(rx, 8, 320, 6, '1'); R(rx, 9, 320, 3, 'F'); for (let k = 0; k < 320; k += 16) R(rx + k, 9, 2, 3, 'e');   // the rail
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
    if (S.chg >= CHARGE0) { const lv = this.chargeLv(); D.text('POP ' + lv, 168, 229, (f >> 2) & 1 ? 'x' : '7'); }
    else if (S.over > 2) D.text('STOP!', 168, 229, (f >> 2) & 1 ? 'p' : 'l');
    else if (S.burst > 0) D.text('PSSHH', 168, 229, 'x');
    if (S.boss) { D.text('BOSS', 218, 229, 'p'); D.rect(252, 229, 62, 7, '1'); D.rect(253, 230, Math.round(60 * S.boss.hp / S.boss.max), 5, S.boss.hp < S.boss.max / 2 && (f >> 3) & 1 ? 'n' : 'p'); }
    else if (S.mode === 'play') { const pct = Math.min(1, S.cam / Math.max(1, (this.L.boss ? this.L.boss.x : this.L.W * TS - SW))); D.text('>>', 218, 229, '9'); D.rect(236, 232, 76, 1, '2'); D.rect(236 + Math.round(72 * pct), 230, 4, 5, 'C'); D.rect(310, 230, 2, 5, 'p'); }
  },
  banner(txt, c, dy) { const w = D.tw(txt, 2) + 24; D.rect(160 - w / 2, 104 + (dy || 0), w, 26, '0'); D.frame(160 - w / 2, 104 + (dy || 0), w, 26, c); D.text(txt, 160, 110 + (dy || 0), c, { a: 'c', s: 2 }); },
  drawIntro() {
    const S = this.S, def = this.def(), k = Math.min(1, S.t / 16);
    D.rect(0, 82, 320, 60 * k, '0'); D.rect(0, 82, 320, 1, 'C'); D.rect(0, 82 + 60 * k - 1, 320, 1, 'C');
    if (S.t > 16) { D.text((S.round > 1 ? 'ROUND ' + S.round + '  ' : '') + 'STAGE ' + (S.stage + 1), 160, 92, 'C', { a: 'c', s: 2 }); D.text(def.name, 160, 114, '7', { a: 'c' }); }
    if (S.t > 40 && S.stage === 0 && S.round === 1) D.text('SHAKE THE CAN!  ← → ← →', 160, 128, 'm', { a: 'c' });
  },
  drawClear() {
    const S = this.S;
    if (S.t > 20) this.banner('STAGE CLEAR!', 'C', -30);
    if (S.t > 140) D.text('LIFE BONUS  1000 x ' + (S.hpBonus || 0), 160, 116, '7', { a: 'c' });
    if (S.t > 150) D.text('FIZZ BONUS', 160, 128, 'x', { a: 'c' });
  },
  drawContinue() {
    const S = this.S, n = Math.max(0, 9 - Math.floor(S.t / 60));
    D.rect(80, 76, 160, 84, '0'); D.frame(80, 76, 160, 84, 'C');
    D.text('CONTINUE?', 160, 84, 'C', { a: 'c', s: 2 });
    D.text(String(n), 160, 106, (S.t % 60) < 40 ? '7' : 'p', { a: 'c', s: 3 });
    D.text('CREDIT ' + S.cont, 160, 132, 'x', { a: 'c' });
    [['YES', 124], ['NO', 196]].forEach(([w, x], i) => { const on = (S.cs || 0) === i; D.text(w, x, 146, on ? 'm' : '8', { a: 'c' }); if (on && (S.t >> 3) & 1) D.text('>', x - D.tw(w) / 2 - 10, 146, 'm'); });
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
    D.rect(40, 24, 240, 120, '1'); D.frame(40, 24, 240, 120, 'C');
    D.g.save(); D.g.beginPath(); D.g.rect(41, 25, 238, 118); D.g.clip();
    this.storyPic(k, t);
    D.g.restore();
    const n = Math.min(99, Math.floor(t / 2));
    let used = 0;
    pg.forEach((line, i) => { const s = line.slice(0, Math.max(0, n - used)); used += line.length; D.text(s, 160, 160 + i * 14, i === 1 && S.mode === 'opening' && S.sp === 2 ? 'm' : '7', { a: 'c' }); });
    if (t > 40 && (t >> 4) & 1) D.text(S.mode === 'opening' ? 'A NEXT   START SKIP' : 'A NEXT', 160, 214, '8', { a: 'c' });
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
  drawTheEnd() {
    const S = this.S, t = S.t; D.clear('0'); this.bubblesBg(t);
    D.spr('pip_cheer', 144, 70, { s: 2 }); D.spr('can_hot', 164, 62, { s: 2 });
    this.banner('THE END', 'C', 20);
    D.text('THANK YOU FOR PLAYING!', 160, 170, 'x', { a: 'c' }); D.text('SCORE ' + D.num(S.score), 160, 186, '7', { a: 'c' });
  },
  drawAttract() {
    const S = this.S, t = S.t;
    D.clear('0'); this.bubblesBg(t);
    if (S.mode === 'title') {
      this.logo(160, 40);
      D.spr((t >> 4) & 1 ? 'pip_shake' : 'pip_stand', 120, 104, { s: 2 }); D.spr((t >> 4) & 1 ? 'can_hot' : 'can', 136 + ((t >> 4) & 1) * 2, 124 - ((t >> 4) & 1) * 12, { s: 2 });
      D.spr('walker' + ((t >> 3) & 1), 200, 128, { s: 2, flip: true });
      if ((t >> 4) & 1) for (let i = 0; i < 6; i++) D.px(150 + i * 4, 118 - (i % 3) * 4, 'x');
      if ((t >> 5) % 2 === 0) D.text('PUSH START', 160, 178, 'C', { a: 'c' });
      D.text('NORMAL ' + D.num(this.hi('normal')) + '  ARCADE ' + D.num(this.hi('arcade')), 160, 196, 'x', { a: 'c' });
      D.text('© 2026 CALMDUST', 160, 222, '8', { a: 'c' });
      D.text('FREE PLAY', 312, 222, '9', { a: 'r', sh: false });
    } else if (S.mode === 'cast') {
      D.text('- CAST -', 160, 12, 'C', { a: 'c', s: 2 });
      CAST.forEach((r, i) => { if (t < 20 + i * 30) return; const y = 40 + i * 28; const big = r[0].startsWith('tank'); D.spr(r[0], big ? 36 : 40, y - (r[0].startsWith('pip') ? 8 : big ? 4 : 0), { flip: false }); D.text(r[1], 76, y + 1, r[3]); D.text(r[2], 76, y + 10, '8'); });
      if (t > 220) { D.text('SHAKE ← → TO FILL THE FIZZ', 160, 212, 'C', { a: 'c' }); D.text('JET  POP SHOT  RUSH', 160, 224, '7', { a: 'c' }); }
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
    D.text('CONGRATULATIONS!', 160, 30, 'C', { a: 'c', s: 2 });
    D.text('ENTER YOUR NAME', 160, 66, '7', { a: 'c' });
    D.text('SCORE ' + D.num(S.score), 160, 84, 'x', { a: 'c' });
    for (let i = 0; i < 3; i++) { const x = 136 + i * 20, on = i === S.ni; D.text(S.name[i], x, 116, on && (t >> 3) & 1 ? 'm' : '7', { s: 2 }); D.rect(x, 134, 14, 2, on ? 'm' : '9'); }
    D.text('↑↓ SELECT   A NEXT   B BACK', 160, 164, '8', { a: 'c' }); D.text('START = DONE', 160, 176, '8', { a: 'c' });
    D.spr('pip_cheer', 152, 190); D.spr('can_hot', 160, 186);
  },
  // ---- save support: a save resumes the stage from its last checkpoint ----
  snapshot() { const S = this.S; return JSON.parse(JSON.stringify({ stage: S.stage, round: S.round, score: S.score, lives: S.lives, nextLife: S.nextLife, seed: S.seed, sid: S.sid, gm: S.gm, cont: S.cont, conts: S.conts, fz: S.fz, taken: S.taken, chk: S.chk, crates: S.crates, hp: S.hp, frame: S.frame })); },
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
