/* ZERO LINE — BITBOX YOKO (320×240) run-and-gun. claude/bitbox-zeroline-spec.md is the spec.
   The space elevator's top station has been taken by the Skyjack gang. Naira, an orbital trooper in magnetic boots,
   fights her way down the line. Her suit flips the gravity: jump, then A again in the air, and up is down — she lands
   on the ceiling, and every goon without magnetic boots (and every loose crate) falls with her: a long fall flattens
   them. Three flips in the G gauge, refilling.
   The run-and-gun format (claude/bitbox-rungun-style.md): one hit is a life (EASY three), a TIME count, ARMS (a blaster
   with no end of shots; H/S/L heavy guns from the crew you cut loose) and BOMB (grenades: A+B together), a knife when a
   goon is close, the crew as the prisoners to rescue, the gang a comedy of loungers, screamers and fliers.
   This title draws with its own palette (PNG sheets from tools/zeroline/build.py, art.js), not BB.PAL.
   State S is plain JSON (seeded RNG); the level L is rebuilt from stages.js. Every bit of play lives in S (run-ahead,
   bitbox-runahead): draw() only reads it. */
(function () {
'use strict';
const { D, IN, rng } = BB;
const ART = window.ZerolineArt, STAGES = window.ZerolineStages;
const { CEIL, FLOOR } = window.ZerolineGeom;
const SW = 320, SH = 240;
const RECKEY = 'zeroline';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const MID = (CEIL + FLOOR) / 2;

/* ---------------- the sheets: loaded once, a mirrored copy and a white copy (hit flash) ---------------- */
const SHEETS = {}, LAYERS = {};
let loaded = 0, needed = 0;
const base = 'games/zeroline/art/', AV = '?v=5';
function prep(img) {
  const n = BB.cv(img.width, img.height); n.getContext('2d').drawImage(img, 0, 0);
  const f = BB.cv(img.width, img.height); const gf = f.getContext('2d'); gf.translate(img.width, 0); gf.scale(-1, 1); gf.drawImage(img, 0, 0);
  const wht = c => { const w = BB.cv(c.width, c.height), g = w.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); return w; };
  return { n, f, w: wht(n), wf: wht(f), W: img.width };
}
function load(src, cb) { needed++; const im = new Image(); im.onload = () => { cb(im); loaded++; }; im.onerror = () => { loaded++; }; im.src = base + src + AV; }
for (const k in ART.sheets) load(ART.sheets[k], im => { SHEETS[k] = prep(im); });
for (const k in ART.layers) load(ART.layers[k], im => { const c = BB.cv(im.width, im.height); c.getContext('2d').drawImage(im, 0, 0); LAYERS[k] = c; });
const ready = () => loaded >= needed;
const FR = ART.frames, META = ART.meta;
// spr: a frame with its anchor at (x, y); flip mirrors it (facing left); o.w = flash white; o.a = alpha
function spr(key, x, y, flip, o) {
  const f = FR[key]; if (!f) return; const sh = SHEETS[f[0]]; if (!sh) return;
  const g = D.g, [, sx, sy, w, h, ax, ay] = f;
  const wh = o && o.w;
  if (o && o.a != null) g.globalAlpha = o.a;
  if (!flip) g.drawImage(wh ? sh.w : sh.n, sx, sy, w, h, Math.round(x - ax), Math.round(y - ay), w, h);
  else g.drawImage(wh ? sh.wf : sh.f, sh.W - sx - w, sy, w, h, Math.round(x - (w - ax)), Math.round(y - ay), w, h);
  if (o && o.a != null) g.globalAlpha = 1;
}
const fw = key => (FR[key] ? FR[key][3] : 0), fh = key => (FR[key] ? FR[key][4] : 0);
const up = (key, g) => g < 0 ? key + '^' : key;     // the ceiling twin of a figure frame

/* ---------------- weapons ---------------- */
const WPN = {
  pistol: { cd: 7, auto: 11, ammo: -1, name: 'BLASTER' },
  H: { cd: 4, auto: 4, ammo: 200, name: 'HEAVY RAIL' },
  S: { cd: 22, auto: 24, ammo: 30, name: 'SCATTER' },
  L: { cd: 1, auto: 1, ammo: 160, name: 'LANCE' },
};
const KIND = {
  goon: { hp: 1, pts: 100, w: 7, h: 32 },
  bruiser: { hp: 16, pts: 1500, w: 11, h: 40 },
  drone: { hp: 2, pts: 300, w: 10, h: 10 },
  crew: { hp: 99, pts: 0, w: 8, h: 30 },
};
const PH = 34, PHC = 22;   // Naira's height standing / crouching

/* ---------------- the game ---------------- */
const G = {
  id: 'zeroline', name: 'ZERO LINE', screen: 'yoko', w: SW, h: SH, color: '#3ab0f0',
  music: window.ZerolineMusic,
  get cab() { return window.ZEROLINE_CAB || null; },
  resumeSong(S) { return S.B ? 'boss' : this.def().music; },
  saveLabel(S) { return 'STAGE ' + (S.stage + 1); },
  padLabels: { a: 'zlJump', b: 'zlShoot' },
  howKeys(touch) {
    return touch ? [['✚', 'zlMove'], ['A', 'zlJumpK'], ['A (AIR)', 'zlFlipK'], ['B', 'zlShootK'], ['A+B', 'zlBombK']]
      : [['← → / A D', 'zlMove'], ['↑ ↓', 'zlAim'], ['Z / Space', 'zlJumpK'], ['Z (AIR)', 'zlFlipK'], ['X / Shift', 'zlShootK'], ['Z+X', 'zlBombK']];
  },
  i18n: window.ZerolineI18n || {},
  logoAt: [160, 60],
  glow: 0.8,
  S: null, L: null,
  boot() { this.S = this.attractState(); },
  def() { return STAGES[this.S.stage || 0]; },
  attractState() { return { mode: 'title', t: 0 }; },
  boardKey(gm) { return gm === 'arcade' ? RECKEY + '-arcade' : gm === 'easy' ? RECKEY + '-easy' : RECKEY; },
  scores(gm) { if (gm == null) gm = this.S && this.S.gm || 'normal'; const r = BB.load(); return (r.scores && r.scores[this.boardKey(gm)]) || [{ n: 'NRA', s: 80000 }, { n: 'ZRO', s: 60000 }, { n: 'LNE', s: 50000 }, { n: 'ORB', s: 40000 }, { n: 'MAG', s: 30000 }, { n: 'SKY', s: 20000 }, { n: 'JCK', s: 15000 }, { n: 'CRW', s: 10000 }, { n: 'BIT', s: 5000 }, { n: 'BOX', s: 2000 }]; },
  hi(gm) { return this.scores(gm)[0].s; },
  contStock() { const r = BB.load(), n = (r.plays && r.plays[RECKEY]) || 0; return Math.min(3, 1 + Math.floor(n / 3)); },
  selectMode() { const r = BB.load(), g = r.gm && r.gm[RECKEY]; this.S = { mode: 'select', t: 0, sel: g === 'easy' ? 0 : g === 'arcade' ? 2 : 1 }; },
  // the DEBUG MENU (js/debug.js, F3 in a build still being made): any stage
  dbg: {
    stages() { return STAGES.map(s => s.name); }, modes: ['easy', 'normal', 'arcade'],
  },
  newGame(gm) {
    gm = gm === 'arcade' || gm === 'easy' ? gm : 'normal';
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    this.S = { mode: 'intro', t: 0, stage: 0, score: 0, lives: 3, nextLife: 50000, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm,
      cont: gm === 'arcade' ? 0 : gm === 'easy' ? 3 : this.contStock(), conts: 0 };
    this.loadStage(true);
  },
  loadStage(fresh) {
    const S = this.S, def = this.def();
    this.L = this.makeLevel(def);
    if (fresh) {
      S.cam = 0; S.si = 0; S.en = []; S.it = []; S.broke = {}; S.pd = {}; S.lp = {}; S.kills = 0; S.saved = 0; S.B = null; S.lock = 0; S.nid = 1;
      S.g = 1; S.pips = 3; S.pipT = 0; S.bossDone = 0; S.flips = 0; S.slams = 0;
      for (const p of this.L.props) if (p.loose) S.lp[p.id] = { y: p.y0, vy: 0, side: p.s === 'c' ? -1 : 1 };
    }
    this.resetPlayer(true);
    S.mode = 'intro'; S.t = 0; Chip.stop(); Chip.play('start');
  },
  makeLevel(def) {
    const props = def.props.map((p, i) => {
      const f = FR[p.k] || [0, 0, 0, 16, 16, 0, 16];
      const w = f[3], h = f[4];
      const q = Object.assign({ id: i, w, h }, p);
      if (p.s === 'c') { q.y0 = CEIL - (p.y || 0); q.y1 = q.y0 + h; } else { q.y1 = FLOOR + (p.y || 0); q.y0 = q.y1 - h; }
      return q;
    });
    return { def, props, len: def.len, spawns: def.spawns.slice().sort((a, b) => a.at - b.at) };
  },
  resetPlayer(fresh) {
    const S = this.S;
    let x = fresh ? 48 : S.cam + 70;
    const g = fresh ? 1 : S.g;
    // never drop her in over a hole in the deck she is falling towards
    if (!fresh && this.L) { const side = g > 0 ? 'f' : 'c'; let n = 0; while (this.gap(x, side) || this.gap(x - 8, side) || this.gap(x + 8, side)) { x += 8; if (++n > 30) break; } }
    S.P = { x, y: fresh ? FLOOR : (g > 0 ? CEIL + 6 : FLOOR - 6), vx: 0, vy: 0, dir: 1, on: fresh ? 1 : 0, wpn: 'pistol', ammo: -1, cd: 0, fire: 0, held: 0, run: 0,
      inv: fresh ? 0 : 150, hp: this.hpMax(), hitT: 0, kb: 0, crouch: 0, aim: 'f', land: 0, blink: 0, flip: 0, air: 0, knife: 0, throwT: 0, aT: -99, bT: -99, idle: 0, turn: 0, drop: fresh ? 0 : 1 };
    S.bombs = 10; S.time = 60; S.timeT = 0;
    S.sh = []; S.es = []; S.fx = []; S.pops = []; S.shake = 0; S.beam = null;
  },
  // a life bar instead of one hit and gone (こあ2 2026-12-14「今この手のゲームを出すならHP制にした方がいいかも」):
  // easy 8, normal 6, arcade 4 cells; a shot takes 1, a blast or THE CLAMP's body 2; holes and TIME OVER still take the life
  hpMax() { const gm = this.S.gm; return gm === 'easy' ? 8 : gm === 'arcade' ? 4 : 6; },
  heal(n, x, y) {
    const S = this.S, P = S.P, m = this.hpMax();
    if (P.hp >= m) return false;
    P.hp = Math.min(m, P.hp + n); S.healT = 30;
    S.pops.push({ x, y, t: 60, n: 'LIFE +' + n, c: '#ff8aa0' }); Chip.sfx('pickup');
    return true;
  },
  addScore(n, x, y, c) {
    const S = this.S; S.score += n; if (x != null) S.pops.push({ x, y, t: 50, n: String(n), c: c || '#fff6c0' });
    if (S.score >= S.nextLife) { S.lives++; S.nextLife += 80000; Chip.sfx('oneup'); S.pops.push({ x: S.P.x, y: S.P.y - S.g * 50, t: 80, n: '1UP!', c: '#7ef0a0' }); }
  },
  R() { return rng(this.S); },

  /* ================= the two surfaces, the gaps, the blocks ================= */
  gap(x, s) { const gs = this.L.def.gaps[s]; for (const [a, b] of gs) if (x >= a && x < b) return true; return false; },
  // the y of each face an actor can stand on at x under gravity g: the floor or the ceiling (unless a gap), the faces of
  // the solid props (top when g = 1, bottom when g = -1), the settled loose props
  faces(x, g) {
    const S = this.S, out = [];
    if (g > 0) { if (!this.gap(x, 'f')) out.push(FLOOR); } else if (!this.gap(x, 'c')) out.push(CEIL);
    for (const p of this.L.props) {
      if (!(p.solid || p.loose) || S.broke[p.id]) continue;
      if (x < p.x + 1 || x > p.x + p.w - 1) continue;
      let y0 = p.y0, y1 = p.y1;
      if (p.loose) { const l = S.lp[p.id]; if (!l || l.vy) continue; y0 = l.y; y1 = l.y + p.h; }
      out.push(g > 0 ? y0 : y1);
    }
    return out;
  },
  landAt(x, yPrev, yNow, g) {
    let best = null;
    for (const c of this.faces(x, g)) {
      if (g > 0 ? (yPrev <= c + 0.5 && yNow >= c) : (yPrev >= c - 0.5 && yNow <= c)) if (best == null || (g > 0 ? c < best : c > best)) best = c;
    }
    return best;
  },
  standing(x, y, g) { for (const c of this.faces(x, g)) if (Math.abs(c - y) < 0.6) return true; return false; },
  blockAt(x, y, g, hgt) {   // a solid prop's side in the way of a body standing at (x, y) of height hgt
    const S = this.S, top = g > 0 ? y - hgt : y, bot = g > 0 ? y : y + hgt;
    for (const p of this.L.props) {
      if (!(p.solid || p.loose) || S.broke[p.id]) continue;
      let y0 = p.y0, y1 = p.y1;
      if (p.loose) { const l = S.lp[p.id]; if (!l) continue; y0 = l.y; y1 = l.y + p.h; }
      if (x > p.x - 5 && x < p.x + p.w + 5 && bot > y0 + 1.5 && top < y1 - 1.5) return p;
    }
    return null;
  },
  propY(p) { if (p.loose) { const l = this.S.lp[p.id]; return l ? [l.y, l.y + p.h] : [p.y0, p.y1]; } return [p.y0, p.y1]; },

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
    if (S.mode === 'intro') { this.stepFx(); if (S.t > 230 || (S.t > 60 && (IN.p('a') || IN.p('st')))) { S.mode = 'play'; S.t = 0; Chip.play(this.def().music); } return; }
    if (S.mode === 'clear') return this.stepClear();
    if (S.mode === 'dying') { this.stepDying(); this.world(); return; }
    // play
    this.stepPlayer();
    this.world();
    this.stepTime();
  },
  stepTime() {
    const S = this.S;
    if (S.B && S.B.dead) return;
    if (++S.timeT >= 150) { S.timeT = 0; S.time--; if (S.time <= 10 && S.time > 0) Chip.sfx('tick'); if (S.time <= 0) { S.time = 0; S.P.inv = 0; S.P.hp = 1; this.hurt(true); } }
  },
  world() {
    const S = this.S;
    this.spawn();
    this.stepLoose();
    this.stepEnemies();
    this.stepItems();
    if (S.B) this.stepBoss();
    this.stepShots();
    this.stepFx();
    this.camera();
    if (S.pips < 3 && ++S.pipT >= (S.gm === 'easy' ? 120 : 170)) { S.pipT = 0; S.pips++; Chip.sfx('pip'); }
    if (S.shake > 0) S.shake--;
  },
  camera() {
    const S = this.S, P = S.P, L = this.L;
    if (S.lock) { S.cam += (L.def.lock - S.cam) * 0.1; if (Math.abs(S.cam - L.def.lock) < 0.5) S.cam = L.def.lock; return; }
    const want = P.x - 130;
    if (want > S.cam) S.cam = Math.min(want, S.cam + 3.2);
    S.cam = clamp(S.cam, 0, L.len - SW);
    if (S.cam >= L.def.lock - 1 && !S.B && !S.bossDone) this.startBoss();
  },
  spawn() {
    const S = this.S, L = this.L;
    while (S.si < L.spawns.length && L.spawns[S.si].at <= S.cam) {
      const s = L.spawns[S.si++];
      if (S.gm === 'easy' && s.k === 'goon' && S.si % 4 === 0) continue;
      const x = s.x != null ? s.x : (s.from === 'l' ? S.cam - 24 : S.cam + SW + 24);
      this.addEnemy(s.k, x, s);
    }
  },
  addEnemy(k, x, s) {
    const S = this.S, K = KIND[k];
    const side = s && s.s === 'c' ? -1 : 1;
    let y = side > 0 ? FLOOR : CEIL;
    if (s && s.y) y += s.y * side;   // standing on a crate (y: -30 = 30 above the floor)
    const e = { id: S.nid++, k, x, y, vx: 0, vy: 0, g: side, dir: -1, st: 'walk', t: 0, hp: K.hp, cd: 50 + Math.floor(this.R() * 70), hit: 0,
      want: 70 + Math.floor(this.R() * 90), mag: k === 'bruiser' ? 1 : 0 };
    if (s && s.from === 'l') e.dir = 1;
    if (s && s.face) e.dir = s.face;
    if (k === 'goon' && s && s.act === 'idle') { e.st = 'idle'; e.dir = s.face || -1; e.act = s.lounge || ['yawn', 'chat', 'sleep', 'clean', 'chat'][Math.floor(this.R() * 5)]; e.ph = Math.floor(this.R() * 120); }
    if (k === 'drone') { e.y = s && s.y || 110; e.hy = e.y; e.ph = this.R() * 6; e.g = 0; e.st = 'fly'; e.hx = x - S.cam; }
    if (k === 'crew') { e.st = 'tied'; e.item = (s && s.item) || 'B'; e.dir = -1; }
    if (k === 'bruiser') e.hp = S.gm === 'easy' ? 12 : S.gm === 'arcade' ? 20 : 16;
    S.en.push(e); return e;
  },

  /* ---------------- the gravity flip ---------------- */
  flipGravity() {
    const S = this.S;
    S.g = -S.g; S.pips--; S.pipT = 0; S.flips++;
    Chip.sfx('flip'); S.shake = Math.max(S.shake, 4);
    // everything loose lets go: goons without magnetic boots (screaming), loose crates, items on the deck
    for (const e of S.en) {
      if (e.k !== 'goon' || e.mag) continue;
      if (e.dead || e.gone) continue;
      e.g = S.g; e.st = 'fall'; e.t = 0; e.vy = 0; e.from = e.y; e.vx = (this.R() - 0.5) * 0.4;
    }
    for (const id in S.lp) { const l = S.lp[id]; if (S.broke[id]) continue; l.side = S.g; l.vy = S.g * 0.4; l.from = l.y; }
    for (const it of S.it) { it.on = 0; }
    S.pops.push({ x: S.P.x, y: S.P.y - S.g * 46, t: 30, n: S.g > 0 ? 'G-DOWN' : 'G-UP', c: '#7ae8ff' });
  },
  stepLoose() {
    const S = this.S;
    for (const p of this.L.props) {
      if (!p.loose || S.broke[p.id]) continue;
      const l = S.lp[p.id]; if (!l || !l.vy) continue;
      l.vy = clamp(l.vy + l.side * 0.26, -6, 6);
      const y0 = l.y; l.y += l.vy;
      const cx = p.x + p.w / 2;
      // crush what it falls on (goons; Naira too, if she stands under it)
      const lead = l.side > 0 ? l.y + p.h : l.y;
      for (const e of S.en) {
        if (e.dead || e.gone || e.k === 'drone' || e.k === 'crew') continue;
        if (e.x > p.x - 4 && e.x < p.x + p.w + 4 && Math.abs(lead - e.y) < 6 + Math.abs(l.vy) && Math.abs(l.vy) > 2) this.hitEnemy(e, 8, cx, 'crush');
      }
      // land on the floor / the ceiling (unless a gap: then it tumbles away into space)
      if (l.side > 0) { const c = this.gap(cx, 'f') ? null : FLOOR; if (c != null && l.y + p.h >= c) { l.y = c - p.h; this.thump(p, l); } else if (l.y > SH + 40) S.broke[p.id] = 1; }
      else { const c = this.gap(cx, 'c') ? null : CEIL; if (c != null && l.y <= c) { l.y = c; this.thump(p, l); } else if (l.y + p.h < -40) S.broke[p.id] = 1; }
    }
  },
  thump(p, l) {
    const S = this.S, far = Math.abs(l.y - (l.from == null ? l.y : l.from)) > 60;
    l.vy = 0; Chip.sfx('thump'); if (far) S.shake = Math.max(S.shake, 5);
    for (let i = 0; i < 4; i++) this.fxAdd('dust', p.x + p.w * (i + 0.5) / 4, l.side > 0 ? FLOOR - 2 : CEIL + 2, (i - 1.5) * 0.4, -l.side * 0.2, 16, { anim: 4, rate: 4 });
    if (p.boom && far) this.breakProp(p);
  },

  /* ---------------- Naira ---------------- */
  stepPlayer() {
    const S = this.S, P = S.P, g = S.g;
    if (P.inv > 0) P.inv--;
    if (P.hitT > 0) P.hitT--;
    if (S.dmgT > 0) S.dmgT--;
    if (S.healT > 0) S.healT--;
    if (P.drop) {   // respawn: she drops in from the other side, blinking
      P.vy = clamp(P.vy + g * 0.3, -5, 5); P.y += P.vy;
      const land = this.landAt(P.x, P.y - P.vy, P.y, g);
      if (land != null) { P.y = land; P.drop = 0; P.on = 1; P.vy = 0; this.dust(P.x, P.y, 4); }
      if (P.y > SH + 30 || P.y < -30) { P.drop = 0; P.inv = 0; P.hp = 1; this.hurt(true); }
      return;
    }
    const away = g > 0 ? 'u' : 'd', toward = g > 0 ? 'd' : 'u';
    const l = IN.h('l'), r = IN.h('r'), hu = IN.h(away), hd = IN.h(toward);
    if (P.knife > 0) { if (++P.knife > 14) P.knife = 0; if (P.knife === 4) this.knifeHit(); }
    if (P.throwT > 0 && ++P.throwT > 12) P.throwT = 0;
    P.crouch = P.on && hd ? 1 : 0;
    const spd = P.crouch ? 0.65 : 1.5;
    let mv = 0;
    const d0 = P.dir;
    if (l && !r) { mv = -1; P.dir = -1; } else if (r && !l) { mv = 1; P.dir = 1; }
    if (P.dir !== d0 && P.on) P.turn = 6; else if (P.turn > 0) P.turn--;
    if (P.knife > 0 && P.on) mv = 0;
    P.vx = mv * spd;
    if (P.kb) { P.vx += P.kb; P.kb *= 0.8; if (Math.abs(P.kb) < 0.2) P.kb = 0; }
    if (P.hitT > 10) P.vx = P.kb;
    // 8 ways (こあ2 2026-12-13「8方向入力に対応」): head-ward + a way = up on the slant, and in the air feet-ward + a way =
    // down on the slant; head-ward alone straight up, feet-ward alone in the air straight down (on the deck: crouch)
    P.aim = hu ? (mv ? 'fu' : 'u') : (!P.on && hd) ? (mv ? 'fd' : 'd') : 'f';
    // A and B together within 3 frames: a grenade (the jump or shot that went first stays)
    const t = S.t;
    if (IN.p('a')) P.aT = t;
    if (IN.p('b')) P.bT = t;
    const chord = (IN.p('a') && t - P.bT <= 3) || (IN.p('b') && t - P.aT <= 3);
    if (chord && P.throwT === 0 && P.knife === 0) this.throwNade();
    else if (IN.p('a')) {
      if (P.on) { P.vy = -g * 4.5; P.on = 0; P.air = 0; Chip.sfx('jump'); P.crouch = 0; }
      else if (S.pips > 0 && P.flip === 0 && P.air > 3) { this.flipGravity(); P.flip = 1; P.vy *= 0.25; }
      else if (P.air > 3 && S.pips <= 0) { Chip.sfx('nope'); }
    }
    // move, with the solid crates in the way
    const ox = P.x;
    P.x = clamp(P.x + P.vx, S.cam + 10, Math.min(S.cam + SW - 10, this.L.len - 10));
    if (this.blockAt(P.x, P.y, g, P.crouch ? PHC : PH) && !this.blockAt(ox, P.y, g, P.crouch ? PHC : PH)) P.x = ox;
    if (P.on && !this.standing(P.x, P.y, g)) { P.on = 0; P.vy = 0; P.air = 4; }
    if (!P.on) {
      P.air++;
      if (P.flip) { if (++P.flip > 16) P.flip = 0; }
      const y0 = P.y; P.vy = clamp(P.vy + g * 0.24, -5.5, 5.5); P.y += P.vy;
      if (P.vy * g > 0) {
        const land = this.landAt(P.x, y0, P.y, g);
        if (land != null) { P.y = land; P.vy = 0; P.on = 1; P.land = 6; P.flip = 0; this.dust(P.x, P.y, 3); Chip.sfx('land'); }
      }
      // lost in space: fell through a hole in the deck
      if (P.y > SH + 30 || P.y < -30) { P.inv = 0; P.hp = 1; this.hurt(true); return; }
    }
    if (P.land > 0) P.land--;
    if (mv && P.on) P.run++; else if (P.on) P.run = 0;
    if (!mv && P.on && !IN.h('b')) P.idle++; else P.idle = 0;
    // fire / knife
    if (P.cd > 0) P.cd--;
    if (P.fire > 0) P.fire--;
    const W = WPN[P.wpn];
    if (P.wpn === 'L') { if (IN.h('b') && P.knife === 0 && !chord) this.lance(); else S.beam = null; }
    else {
      const want = IN.p('b') || (IN.h('b') && P.held >= W.auto);
      if (IN.h('b')) P.held++; else P.held = 0;
      if (IN.p('b')) P.held = 0;
      if (want && P.cd <= 0 && P.knife === 0 && !chord) {
        if (IN.p('b') && this.knifeTarget()) { P.knife = 1; Chip.sfx('knife'); }
        else this.fire();
      }
    }
    P.blink = (S.t % 220) < 6 ? 1 : 0;
    this.touchStuff();
  },
  hip() { const k = this.lowerKey(); const m = META[up('n.lo.' + k, this.S.g)]; return m ? m.hip : [0, -16 * this.S.g]; },
  lowerKey() {
    const P = this.S.P, g = this.S.g;
    if (P.crouch) return P.vx ? 'cwalk' + ((P.run >> 2) % 6) : 'crouch';
    if (!P.on) { const v = P.vy * g; return v < -2.4 ? 'jump0' : v < -0.6 ? 'jump1' : v < 0.8 ? 'jump2' : v < 2.4 ? 'fall0' : 'fall1'; }
    if (P.land > 3) return 'land';
    if (P.land > 0) return 'land1';
    if (P.vx) return 'run' + ((P.run >> 2) % 12);
    const ph = (this.S.t >> 3) % 6; return 'idle' + [0, 1, 2, 2, 1, 0][ph];
  },
  upperKey() {
    const P = this.S.P, w = P.wpn;
    if (P.knife > 0) return 'n.up.knife.' + (P.knife < 4 ? 0 : P.knife < 9 ? 1 : 2);
    if (P.throwT > 0) return 'n.up.throw.' + (P.throwT < 5 ? 0 : 1);
    if (P.turn > 0 && !P.fire && !P.crouch) return 'n.up.turn.' + (P.turn > 3 ? 0 : 1);
    // bored: after ~4 s standing still she looks around, taps her dome, grins (loops every 6 s)
    if (P.idle > 240 && !P.crouch && P.on && !P.fire) {
      const t = (P.idle - 240) % 360;
      if (t < 300) return 'n.up.bored.' + (t < 40 ? 0 : t < 110 ? 1 : t < 170 ? 2 : t < 200 ? 3 : t < 230 ? 4 : t < 250 ? 3 : 5);
    }
    const aim = P.crouch ? 'f' : P.aim;
    const fire = P.fire >= 3 ? 1 : P.fire > 0 ? 2 : 0;
    if (aim === 'f' && !fire && P.blink) return 'n.up.' + w + '.f.0.b';
    return 'n.up.' + w + '.' + aim + '.' + fire;
  },
  muzzle() {
    const S = this.S, P = S.P, k = up(this.upperKey(), S.g); const m = META[k] && META[k].mz || [12, -2];
    const hip = this.hip();
    return [P.x + (hip[0] + m[0]) * P.dir, P.y + hip[1] + m[1]];
  },
  shotAngle() {
    const S = this.S, P = S.P;
    if (P.aim === 'u' && !P.crouch) return S.g > 0 ? -Math.PI / 2 : Math.PI / 2;
    if (P.aim === 'd') return S.g > 0 ? Math.PI / 2 : -Math.PI / 2;
    if ((P.aim === 'fu' || P.aim === 'fd') && !P.crouch) {   // the slants: 45° off the way she faces, turned over with the gravity
      const v = (P.aim === 'fu' ? -1 : 1) * (S.g > 0 ? 1 : -1);
      return Math.atan2(v, P.dir);
    }
    return P.dir > 0 ? 0 : Math.PI;
  },
  fire() {
    const S = this.S, P = S.P, W = WPN[P.wpn];
    P.cd = W.cd; P.fire = 4;
    const [mx, my] = this.muzzle(), ang = this.shotAngle();
    const shot = (kind, sp, a, dmg, life, o) => S.sh.push(Object.assign({ k: kind, x: mx, y: my, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, dmg, t: 0, life }, o || {}));
    if (P.wpn === 'pistol') { shot('bolt', 6.5, ang, 1, 60); Chip.sfx('blast'); this.fxAdd('cflash6.' + (S.t & 1), mx, my, 0, 0, 3, { rot: ang }); }
    else if (P.wpn === 'H') {
      const j = (this.R() - .5) * 0.1; shot('rail', 8, ang + j, 1.2, 50); Chip.sfx('rail');
      this.fxAdd('cflash10.' + (S.t & 1), mx, my, 0, 0, 3, { rot: ang });
      this.fxAdd('d.shellc' + (S.t & 3), P.x, my, -P.dir * (0.8 + this.R()), -S.g * (1.6 + this.R()), 34, { g: 0.18 * S.g, spin: 1 });
    } else if (P.wpn === 'S') {
      // a short wide blast: hits everything in a cone at once, and throws pellets for the look
      for (let i = -3; i <= 3; i++) shot('pellet', 5 + this.R(), ang + i * 0.08, 0, 14 + Math.floor(this.R() * 6), { vis: 1 });
      this.blastCone(mx, my, ang); Chip.sfx('scatter'); S.shake = Math.max(S.shake, 3);
      this.fxAdd('flash10.' + (S.t & 1), mx, my, 0, 0, 4, { rot: ang });
    }
    if (P.ammo >= 0) { P.ammo--; if (P.ammo <= 0) this.emptyGun(); }
  },
  emptyGun() { const S = this.S, P = S.P; P.wpn = 'pistol'; P.ammo = -1; S.beam = null; S.pops.push({ x: P.x, y: P.y - S.g * 50, t: 50, n: 'EMPTY', c: '#c8c4d8' }); Chip.sfx('empty'); },
  blastCone(mx, my, ang) {
    const S = this.S, ca = Math.cos(ang), sa = Math.sin(ang);
    const inCone = (x, y) => { const dx = x - mx, dy = y - my, u = dx * ca + dy * sa, v = -dx * sa + dy * ca; return u > -4 && u < 74 && Math.abs(v) < 8 + u * 0.32; };
    for (const e of S.en) { if (e.dead || e.gone || e.k === 'crew') continue; const cy = this.bodyMid(e); if (inCone(e.x, cy)) this.hitEnemy(e, 4, mx); }
    for (const p of this.L.props) { if (!p.hp || S.broke[p.id]) continue; const [y0, y1] = this.propY(p); if (inCone(p.x + p.w / 2, (y0 + y1) / 2)) this.damageProp(p, 4); }
    if (S.B) this.bossConeHit(inCone, 4);
  },
  lance() {
    // a beam that goes through everything in its line, burning a little each frame (the ammo is its energy)
    const S = this.S, P = S.P;
    P.fire = 3;
    const [mx, my] = this.muzzle(), ang = this.shotAngle(), ca = Math.cos(ang), sa = Math.sin(ang);
    let len = 0;
    // to the edge of the screen or the deck, whichever it meets first (a slant reaches both)
    len = 1e9;
    if (Math.abs(ca) > 0.05) len = Math.min(len, (ca > 0 ? S.cam + SW - mx : mx - S.cam) / Math.abs(ca));
    if (Math.abs(sa) > 0.05) len = Math.min(len, (sa > 0 ? FLOOR - my : my - CEIL) / Math.abs(sa));
    len = Math.max(0, len);
    S.beam = { x: mx, y: my, a: ang, len, t: S.t };
    if (S.t % 2 === 0) {
      for (const e of S.en) {
        if (e.dead || e.gone || e.k === 'crew') continue;
        const cy = this.bodyMid(e), dx = e.x - mx, dy = cy - my, u = dx * ca + dy * sa, v = Math.abs(-dx * sa + dy * ca);
        if (u > 0 && u < len && v < KIND[e.k].w + 4) this.hitEnemy(e, 0.5, mx);
      }
      for (const p of this.L.props) { if (!p.hp || S.broke[p.id]) continue; const [y0, y1] = this.propY(p); const cx = p.x + p.w / 2, cy = (y0 + y1) / 2, dx = cx - mx, dy = cy - my, u = dx * ca + dy * sa, v = Math.abs(-dx * sa + dy * ca); if (u > 0 && u < len && v < Math.max(p.w, p.h) / 2) this.damageProp(p, 0.5); }
      if (S.B) this.bossBeamHit(mx, my, ca, sa, len, 0.5);
      P.ammo--; if (S.t % 8 === 0) Chip.sfx('lance');
      if (P.ammo <= 0) this.emptyGun();
    }
  },
  knifeTarget() {
    const S = this.S, P = S.P;
    for (const e of S.en) {
      if (e.dead || e.gone || e.k === 'drone' || e.k === 'crew' || e.st === 'fall') continue;
      if (e.g !== S.g) continue;
      const dx = (e.x - P.x) * P.dir;
      if (dx > -4 && dx < 24 && Math.abs(e.y - P.y) < 20) return e;
    }
    return null;
  },
  knifeHit() {
    const S = this.S, P = S.P, e = this.knifeTarget();
    if (e) { this.hitEnemy(e, 3, P.x, 'knife'); this.fxAdd('spark1', e.x - P.dir * 4, e.y - S.g * 18, 0, 0, 6); }
    else Chip.sfx('whiff');
  },
  throwNade() {
    const S = this.S, P = S.P;
    if (S.bombs <= 0) { Chip.sfx('nope'); return; }
    S.bombs--; P.throwT = 1;
    S.sh.push({ k: 'nade', x: P.x + P.dir * 6, y: P.y - S.g * 30, vx: P.dir * 2.4 + P.vx * 0.4, vy: -S.g * 2.8, dmg: 0, t: 0, life: 200, nade: 1 });
    Chip.sfx('throw');
  },
  touchStuff() {
    const S = this.S, P = S.P;
    const pc = P.y - S.g * 16;
    for (const e of S.en) {
      if (e.k === 'crew' && e.st === 'tied' && Math.abs(e.x - P.x) < 14 && Math.abs(this.bodyMid(e) - pc) < 26) this.freeCrew(e);
    }
    for (const it of S.it) {
      if (it.gone) continue;
      if (Math.abs(it.x - P.x) < 12 && Math.abs((it.y - it.side * 7) - pc) < 22) this.collect(it);
    }
  },
  collect(it) {
    const S = this.S, P = S.P; it.gone = 1;
    if (it.k === 'B') { S.bombs = Math.min(99, S.bombs + 10); S.pops.push({ x: it.x, y: it.y - it.side * 26, t: 60, n: 'BOMB +10', c: '#c8e070' }); Chip.sfx('pickup'); return; }
    // a ration: life back first, points when the bar is full
    if (it.k === 'F') { if (this.heal(2, it.x, it.y - it.side * 34)) this.addScore(200, it.x, it.y - it.side * 24, '#ffd040'); else { this.addScore(1000, it.x, it.y - it.side * 24, '#ffd040'); Chip.sfx('pickup'); } return; }
    const W = WPN[it.k];
    if (P.wpn === it.k) P.ammo = Math.min(999, P.ammo + W.ammo); else { P.wpn = it.k; P.ammo = W.ammo; }
    S.pops.push({ x: it.x, y: it.y - it.side * 28, t: 70, n: W.name + '!', c: '#7ae8ff' });
    Chip.sfx('weapon');
  },
  freeCrew(e) {
    const S = this.S;
    e.st = 'cheer'; e.t = 0; S.saved++;
    Chip.sfx('rescue'); this.addScore(500, e.x, e.y - e.g * 44, '#7ef0a0');
    S.pops.push({ x: e.x, y: e.y - e.g * 56, t: 70, n: 'THANK YOU!', c: '#ffffff' });
    this.heal(1, e.x, e.y - e.g * 68);
  },
  hurt(force, dmg, fromX) {
    const S = this.S, P = S.P;
    if ((P.inv > 0 && !force) || S.mode !== 'play') return;
    if (!force) {
      P.hp = Math.max(0, P.hp - (dmg || 1));
      if (P.hp > 0) {
        // knocked back a step, a white flash and the red edge, then a blinking grace
        P.inv = 80; P.hitT = 18; P.kb = (fromX == null ? -P.dir : (P.x >= fromX ? 1 : -1)) * 2.4; P.knife = 0; S.dmgT = 14;
        Chip.sfx('ouch'); S.shake = dmg > 1 ? 8 : 5; return;
      }
    }
    P.hp = 0;
    S.mode = 'dying'; S.t = 0; P.knife = 0; P.vy = -S.g * 3.2; P.vx = -P.dir * 1.1; P.on = 0; S.beam = null;
    Chip.stop(); Chip.sfx('die'); S.shake = 10;
  },
  stepDying() {
    const S = this.S, P = S.P, g = S.g;
    if (S.t < 70) {
      P.x += P.vx; P.vy = clamp(P.vy + g * 0.18, -5, 5); const y0 = P.y; P.y += P.vy;
      const land = P.vy * g > 0 ? this.landAt(P.x, y0, P.y, g) : null;
      if (land != null) { P.y = land; P.vy = -P.vy * 0.35; P.vx *= 0.5; if (Math.abs(P.vy) < 0.6) P.vy = 0; }
    }
    if (S.t === 40) Chip.play('miss');
    if (S.t > 140) {
      S.lives--;
      if (S.lives <= 0) {
        if (S.cont > 0) { S.mode = 'continue'; S.t = 0; S.cs = 0; Chip.play('cont'); }
        else { S.mode = 'gameover'; S.t = 0; Chip.play('over'); }
        return;
      }
      this.resetPlayer(false); S.mode = 'play'; S.t = 0; Chip.play(this.resumeSong(S));
    }
  },

  /* ---------------- the gang, the crew, the drones ---------------- */
  bodyMid(e) { return e.k === 'drone' ? e.y : e.y - e.g * (e.k === 'bruiser' ? 22 : 16); },
  stepEnemies() {
    const S = this.S, P = S.P;
    for (const e of S.en) {
      e.t++; if (e.hit > 0) e.hit--;
      if (e.k === 'drone') { this.stepDrone(e); continue; }
      if (e.k === 'crew') { this.stepCrew(e); continue; }
      if (e.st === 'fly') { e.x += e.vx; e.vy += 0.16 * e.g; e.y += e.vy; if (e.t > 60) e.gone = 1; continue; }
      if (e.st === 'flat') { if (e.t > 80) e.gone = 1; continue; }
      if (e.st === 'burn') { if (e.t % 9 === 0 && e.t < 50) this.fxAdd('smoke' + ((e.t / 9) & 3), e.x + (this.R() - .5) * 8, e.y - e.g * (20 + this.R() * 14), 0, -0.5 * e.g, 30); if (e.t > 100) e.gone = 1; continue; }
      if (e.st === 'kdie') { if (e.t > 96) e.gone = 1; continue; }
      if (e.st === 'flee') {   // a comrade went down next to him: he runs off screaming, then thinks better of it
        const nx = e.x + e.dir * 1.7;
        if (!this.blockAt(nx, e.y, e.g, 30) && this.standing(nx, e.y, e.g)) e.x = nx; else e.dir = -e.dir;
        if (e.t > 56) { e.st = 'walk'; e.t = 0; e.cd = 30; }
        continue;
      }
      if (e.st === 'fall') {
        e.vy = clamp(e.vy + e.g * 0.24, -5.5, 5.5); const y0 = e.y; e.y += e.vy; e.x += e.vx;
        const land = this.landAt(e.x, y0, e.y, e.g);
        if (land != null) {
          e.y = land; const dist = Math.abs(land - e.from);
          if (dist > 96) { this.hitEnemy(e, 9, e.x, 'slam'); }
          else { e.st = 'stun'; e.t = 0; e.vy = 0; this.dust(e.x, e.y, 2); }
        } else if (e.y > SH + 40 || e.y < -40) { e.gone = 1; e.dead = 1; S.kills++; this.addScore(300); }
        continue;
      }
      if (e.st === 'stun') { if (e.t > 34) { e.st = 'walk'; e.t = 0; } continue; }
      // walked off a ledge or the crate under him broke
      if (!this.standing(e.x, e.y, e.g) && !e.mag) { e.st = 'fall'; e.t = 0; e.vy = 0; e.from = e.y; continue; }
      if (e.x < S.cam - 90 || e.x > S.cam + SW + 140) { if (e.t > 150) e.gone = 1; continue; }
      const dx = Math.abs(P.x - e.x);
      if (e.st === 'idle') {   // lounging: until he sees her (or she is shooting near him)
        if (dx < (e.act === 'sleep' ? 64 : 150) || e.hit) { e.st = 'alert'; e.t = 0; e.dir = P.x < e.x ? -1 : 1; Chip.sfx('huh'); }
        continue;
      }
      if (e.st === 'alert') { if (e.t > 34) { e.st = 'walk'; e.t = 0; e.cd = 20 + Math.floor(this.R() * 40); } continue; }
      e.dir = P.x < e.x ? -1 : 1;
      const sp = e.k === 'bruiser' ? 0.4 : 0.7;
      if (e.st === 'walk') {
        let mvx = 0;
        if (dx > e.want + 10) mvx = e.dir * sp; else if (dx < e.want - 30 && e.k !== 'bruiser') mvx = -e.dir * sp * 0.8;
        if (mvx) { const nx = e.x + mvx; if (!this.blockAt(nx, e.y, e.g, 30) && (this.standing(nx, e.y, e.g) || e.mag)) e.x = nx; }
        e.walking = mvx ? 1 : 0;
        if (--e.cd <= 0 && e.x > S.cam + 6 && e.x < S.cam + SW - 6) {
          const nade = e.k === 'goon' && e.g === S.g && dx > 60 && dx < 170 && this.R() < 0.25;
          e.st = nade ? 'throw' : 'aim'; e.t = 0;
        }
      } else if (e.st === 'aim') {
        const tell = e.k === 'bruiser' ? 36 : 26;
        if (e.t >= tell) { this.enemyFire(e); e.st = 'fire'; e.t = 0; e.burst = e.k === 'bruiser' ? 5 : 1; }
      } else if (e.st === 'fire') {
        if (e.k === 'bruiser' && e.t % 6 === 0 && e.burst > 1) { e.burst--; this.enemyFire(e); }
        if (e.t > (e.k === 'bruiser' ? 40 : 16)) { e.st = 'walk'; e.t = 0; e.cd = Math.floor(((e.k === 'bruiser' ? 110 : 90) + this.R() * 80) * (S.gm === 'easy' ? 1.5 : S.gm === 'arcade' ? 0.75 : 1)); }
      } else if (e.st === 'throw') {
        if (e.t === 10) S.es.push({ k: 'nade', x: e.x + e.dir * 6, y: e.y - e.g * 30, vx: e.dir * Math.min(2.6, dx / 60), vy: -e.g * 2.6, g: e.g * 0.16, t: 0 });
        if (e.t > 22) { e.st = 'walk'; e.t = 0; e.cd = 100 + Math.floor(this.R() * 60); }
      }
    }
    S.en = S.en.filter(e => !e.gone);
  },
  stepDrone(e) {
    const S = this.S, P = S.P;
    if (e.st === 'fly2') { e.x += e.vx; e.y += e.vy; e.vy += 0.1; if (e.t > 40) { e.gone = 1; } return; }
    // after a while (or once the boss is on) a stage drone gives up and flies off
    if (!e.boss && (e.t > 960 || S.B)) { e.x += 2.2; e.y -= 1.2; if (e.y < -30 || e.x > S.cam + SW + 40) e.gone = 1; return; }
    // hover around a point that drifts with the camera; now and then swoop at her and fire
    if (e.t < 60) e.hx = Math.min(e.hx, SW - 50);
    const tx = S.cam + clamp(e.hx, 40, SW - 30), ty = e.hy + Math.sin(e.t / 22 + e.ph) * 16;
    if (e.t % 260 > 200) { e.x += (P.x - e.x) * 0.02; e.y += ((P.y - S.g * 30) - e.y) * 0.025; }
    else { e.x += (tx + Math.cos(e.t / 40 + e.ph) * 30 - e.x) * 0.04; e.y += (ty - e.y) * 0.05; }
    e.dir = P.x < e.x ? -1 : 1;
    if (e.t % 130 === 70 && e.x > S.cam + 10 && e.x < S.cam + SW - 10) {
      const a = Math.atan2((P.y - S.g * 16) - e.y, P.x - e.x), sp = S.gm === 'easy' ? 1.3 : S.gm === 'arcade' ? 2.1 : 1.7;
      S.es.push({ k: 'ebolt', x: e.x, y: e.y + 2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0 }); Chip.sfx('ezap'); e.fl = 6;
    }
    if (e.fl > 0) e.fl--;
    if (e.x < S.cam - 60) e.gone = 1;
  },
  stepCrew(e) {
    const S = this.S;
    if (e.st === 'tied') return;
    if (e.st === 'cheer' && e.t > 30) { e.st = 'give'; e.t = 0; S.it.push({ k: e.item, x: e.x + 14, y: e.y - e.g * 20, vy: -e.g * 1.6, side: S.g, on: 0, t: 0 }); Chip.sfx('pop'); }
    else if (e.st === 'give' && e.t > 24) { e.st = 'salute'; e.t = 0; }
    else if (e.st === 'salute' && e.t > 36) { e.st = 'run'; e.t = 0; }
    else if (e.st === 'run') { e.x -= 2.2; if (e.x < S.cam - 40) e.gone = 1; }
  },
  enemyFire(e) {
    const S = this.S, P = S.P;
    const key = up(e.k === 'bruiser' ? 'b.fire0' : 'g.fire0', e.g), m = META[key] && META[key].mz || [14, -16 * e.g];
    const mx = e.x + m[0] * e.dir, my = e.y + m[1];
    if (e.k === 'goon') {
      const ty = P.y - S.g * 16;
      const a = Math.atan2(clamp(ty - my, -50, 50), (P.x - mx));
      const sp = S.gm === 'easy' ? 1.5 : S.gm === 'arcade' ? 2.3 : 1.8;
      S.es.push({ k: 'ebolt', x: mx, y: my, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0 }); Chip.sfx('epew');
    } else {
      S.es.push({ k: 'ebolt', x: mx, y: my, vx: e.dir * 2.6, vy: (this.R() - 0.5) * 0.3, t: 0 }); Chip.sfx('egat');
    }
    this.fxAdd('flash6.' + (S.t & 1), mx, my, 0, 0, 3, { rot: e.dir > 0 ? 0 : Math.PI });
  },
  hitEnemy(e, dmg, sx, how) {
    const S = this.S;
    if (e.dead || e.gone || e.k === 'crew') return false;
    if (e.st === 'idle') { e.st = 'alert'; e.t = 0; }
    e.hp -= dmg; e.hit = 4;
    if (e.hp > 0) { Chip.sfx('tink'); return true; }
    S.kills++; e.dead = 1;
    // the others near him may lose their nerve and run
    if (e.k === 'goon') for (const o of S.en) if (o !== e && o.k === 'goon' && !o.dead && o.g === e.g && (o.st === 'walk' || o.st === 'aim') && Math.abs(o.x - e.x) < 64 && this.R() < 0.35) { o.st = 'flee'; o.t = 0; o.dir = o.x < S.P.x ? -1 : 1; }
    if (e.k === 'drone') { e.st = 'fly2'; e.t = 0; e.vx = Math.sign(e.x - sx) * 1.2; e.vy = -1.4; this.boom(e.x, e.y, 1); this.addScore(KIND.drone.pts, e.x, e.y - 14); return true; }
    if (e.k === 'bruiser') {
      e.st = 'fly'; e.t = 0; e.vx = Math.sign(e.x - sx) * 1.0; e.vy = -e.g * 2.4;
      this.boom(e.x, e.y - e.g * 22, 0); this.addScore(KIND.bruiser.pts, e.x, e.y - e.g * 50); return true;
    }
    // goons: a shot sends him flying, screaming; a long fall (or a crate) flattens him
    if (how === 'slam' || how === 'crush') {
      e.st = 'flat'; e.t = 0; e.vy = 0; S.slams++;
      this.addScore(how === 'crush' ? 500 : 300, e.x, e.y - e.g * 26, '#ffd040');
      S.pops.push({ x: e.x, y: e.y - e.g * 38, t: 40, n: how === 'crush' ? 'CRUSH!' : 'SLAM!', c: '#ff8a4a' });
      Chip.sfx('splat'); this.dust(e.x, e.y, 4); S.shake = Math.max(S.shake, 3);
      return true;
    }
    // goons die three ways: knifed (doubles up and falls on his face), blown up (charred to soot), shot (screams and flies)
    if (how === 'knife') { e.st = 'kdie'; e.t = 0; this.addScore(200, e.x, e.y - e.g * 36); Chip.sfx('slash'); return true; }
    if (how === 'boom') { e.st = 'burn'; e.t = 0; this.addScore(KIND.goon.pts, e.x, e.y - e.g * 36); Chip.sfx('scream'); return true; }
    e.st = 'fly'; e.t = 0; e.vx = Math.sign(e.x - sx || 1) * (1.2 + this.R()); e.vy = -e.g * (2.4 + this.R());
    this.addScore(KIND.goon.pts, e.x, e.y - e.g * 36);
    Chip.sfx('scream');
    return true;
  },

  /* ---------------- shots ---------------- */
  stepShots() {
    const S = this.S, P = S.P, L = this.L;
    for (const s of S.sh) {
      s.t++;
      if (s.nade) {
        s.vy += S.g * 0.17; s.x += s.vx; s.y += s.vy;
        let hit = false;
        for (const e of S.en) { if (e.dead || e.gone || e.k === 'crew') continue; if (Math.abs(e.x - s.x) < KIND[e.k].w + 3 && Math.abs(this.bodyMid(e) - s.y) < KIND[e.k].h / 2 + 3) { hit = true; break; } }
        if (!hit && S.B && this.bossPointIn(s.x, s.y)) hit = true;
        const land = this.landAt(s.x, s.y - s.vy, s.y, S.g);
        if (hit || land != null || s.t > s.life) { s.gone = 1; this.bigBoom(s.x, land != null ? land - S.g * 8 : s.y, 7, 34); }
        if (s.y > SH + 20 || s.y < -20) s.gone = 1;
        continue;
      }
      s.x += s.vx; s.y += s.vy;
      if (s.t > s.life || s.x < S.cam - 20 || s.x > S.cam + SW + 20 || s.y < CEIL - 30 || s.y > FLOOR + 30) { s.gone = 1; continue; }
      if (s.vis) continue;   // scatter pellets are only for the look (the cone already hit)
      // the decks: a shot that hits the floor or the ceiling sparks
      if ((s.y >= FLOOR && s.vy > 0 && !this.gap(s.x, 'f')) || (s.y <= CEIL && s.vy < 0 && !this.gap(s.x, 'c'))) { s.gone = 1; this.fxAdd('spark2', s.x, clamp(s.y, CEIL + 1, FLOOR - 1), 0, 0, 6); continue; }
      for (const e of S.en) {
        if (e.dead || e.gone) continue;
        const K = KIND[e.k], my = this.bodyMid(e);
        if (Math.abs(s.x - e.x) < K.w + 2 && Math.abs(s.y - my) < K.h / 2 + 1) {
          if (e.k === 'crew') { if (e.st === 'tied') { this.freeCrew(e); s.gone = 1; break; } continue; }
          if (this.hitEnemy(e, s.dmg, s.x - s.vx)) { s.gone = 1; this.fxAdd('spark' + (S.t % 2), s.x, s.y, 0, 0, 5); break; }
        }
      }
      if (s.gone) continue;
      for (const q of S.es) if ((q.k === 'nade' || q.k === 'mine') && !q.gone && Math.abs(q.x - s.x) < 8 && Math.abs(q.y - s.y) < 8) { s.gone = 1; if (q.k === 'mine' && (q.hp = (q.hp || 1) - s.dmg) > 0) { Chip.sfx('tink'); break; } q.gone = 1; this.boom(q.x, q.y, 1); this.addScore(100, q.x, q.y - 10); break; }
      if (s.gone) continue;
      for (const p of L.props) {
        if (!p.hp || S.broke[p.id]) continue;
        const [y0, y1] = this.propY(p);
        if (s.x > p.x && s.x < p.x + p.w && s.y > y0 && s.y < y1) { s.gone = 1; this.fxAdd('spark2', s.x, s.y, 0, 0, 5); this.damageProp(p, s.dmg); break; }
      }
      if (s.gone) continue;
      if (S.B && this.bossHitTest(s)) { s.gone = 1; this.fxAdd('spark' + (S.t % 2), s.x, s.y, 0, 0, 5); }
    }
    S.sh = S.sh.filter(s => !s.gone);
    const pTop = P.y - S.g * (P.crouch ? PHC : PH);
    for (const q of S.es) {
      q.t++;
      if (q.g) q.vy += q.g;
      if (q.acc) { q.vx *= q.acc; q.vy *= q.acc; }
      q.x += q.vx; q.y += q.vy;
      if (q.k === 'mine') { q.vy += Math.sin(q.t / 10) * 0.02; }
      if (q.x < S.cam - 30 || q.x > S.cam + SW + 30 || q.y > SH + 10 || q.y < -10 || q.t > 500) { q.gone = 1; continue; }
      if (q.k === 'nade') {
        const land = this.landAt(q.x, q.y - q.vy, q.y, Math.sign(q.g) || 1);
        if (land != null || q.t > 160) { q.gone = 1; this.bigBoom(q.x, land != null ? land - Math.sign(q.g) * 8 : q.y, 0, 26, true); continue; }
      }
      const hw = q.k === 'mine' ? 7 : 5;
      if (S.mode === 'play' && !P.drop && Math.abs(q.x - P.x) < hw && q.y > Math.min(P.y, pTop) - 2 && q.y < Math.max(P.y, pTop) + 2) {
        q.gone = 1; if (q.k === 'nade' || q.k === 'mine') this.boom(q.x, q.y, 1); this.hurt(false, q.k === 'nade' || q.k === 'mine' ? 2 : 1, q.x - q.vx * 8);
      }
    }
    S.es = S.es.filter(q => !q.gone);
  },
  damageProp(p, dmg) {
    const S = this.S;
    S.pd[p.id] = (S.pd[p.id] || 0) + dmg; p.hitT = S.t;
    if (S.pd[p.id] >= p.hp) this.breakProp(p); else if (S.t % 3 === 0) Chip.sfx('thunk');
  },
  breakProp(p) {
    const S = this.S; if (S.broke[p.id]) return; S.broke[p.id] = 1;
    const [y0, y1] = this.propY(p), cx = p.x + p.w / 2, cy = (y0 + y1) / 2;
    Chip.sfx('crash'); this.addScore(p.pts || 100, cx, y0 - 4);
    for (let i = 0; i < 9; i++) this.fxAdd('d.metal' + (i & 3), p.x + p.w * this.R(), y0 + p.h * this.R(), (this.R() - .5) * 4, -S.g * (1.5 + this.R() * 3), 50, { g: 0.2 * S.g, spin: 1 });
    if (p.boom) this.bigBoom(cx, cy, 8, 40);
    // some crates hold a ration
    if (!p.boom && p.id % 3 === 0) S.it.push({ k: 'F', x: cx, y: cy, vy: 0, side: S.g, on: 0, t: 0 });
  },
  stepItems() {
    const S = this.S;
    for (const it of S.it) {
      it.t++; it.side = S.g;
      if (!it.on) {
        it.vy = clamp(it.vy + S.g * 0.2, -4, 4); const y0 = it.y; it.y += it.vy;
        const land = it.vy * S.g > 0 ? this.landAt(it.x, y0, it.y, S.g) : null;
        if (land != null) { it.y = land; it.vy = 0; it.on = 1; }
        if (it.y > SH + 20 || it.y < -20) it.gone = 1;
      } else if (!this.standing(it.x, it.y, S.g)) it.on = 0;
      if (it.x < S.cam - 30 || it.t > 1200) it.gone = 1;
    }
    S.it = S.it.filter(i => !i.gone);
  },

  /* ---------------- effects ---------------- */
  fxAdd(k, x, y, vx, vy, life, o) { const S = this.S; if (S.fx.length > 160) S.fx.shift(); S.fx.push(Object.assign({ k, x, y, vx, vy, t: 0, life }, o || {})); },
  stepFx() {
    const S = this.S;
    for (const f of S.fx) { f.t++; f.x += f.vx; f.y += f.vy; if (f.g) { f.vy += f.g; if ((f.y > FLOOR - 2 && f.vy > 0) || (f.y < CEIL + 2 && f.vy < 0)) { f.vy *= -0.3; f.vx *= 0.6; f.y = clamp(f.y, CEIL + 2, FLOOR - 2); } } }
    S.fx = S.fx.filter(f => f.t < f.life);
    for (const p of S.pops) { p.t--; p.y -= 0.4; } S.pops = S.pops.filter(p => p.t > 0);
  },
  boom(x, y, small) {
    const S = this.S;
    this.fxAdd(small ? 'pop' : 'boom', x, y, 0, small ? -0.1 : -0.25, small ? 24 : 54, { anim: small ? 12 : 18, rate: small ? 2 : 3 });
    if (!small) { S.shake = Math.max(S.shake, 8); for (let i = 0; i < 6; i++) this.fxAdd('d.metal' + (i & 3), x, y, (this.R() - .5) * 5, -2 - this.R() * 3, 50, { g: 0.2 * S.g, spin: 1 }); }
    Chip.sfx(small ? 'boom1' : 'boom2');
  },
  bigBoom(x, y, dmg, r, enemyOwned) {
    // a blast that hurts what is near: the gang (and the crates); an enemy grenade hurts Naira instead
    const S = this.S, P = S.P;
    this.boom(x, y, r < 30 ? 1 : 0);
    if (enemyOwned) { if (S.mode === 'play' && Math.abs(P.x - x) < r * 0.7 && Math.abs((P.y - S.g * 16) - y) < r * 0.8) this.hurt(false, 2, x); return; }
    for (const e of S.en) { if (e.k === 'crew' || e.dead || e.gone) continue; if (Math.abs(e.x - x) < r && Math.abs(this.bodyMid(e) - y) < r) this.hitEnemy(e, dmg, x, 'boom'); }
    for (const p of this.L.props) { if (!p.hp || S.broke[p.id]) continue; const [y0, y1] = this.propY(p); if (Math.abs(p.x + p.w / 2 - x) < r && Math.abs((y0 + y1) / 2 - y) < r) this.damageProp(p, dmg); }
    if (S.B) this.bossBlast(x, y, r, dmg);
  },
  dust(x, y, n) { const g = this.S.g; for (let i = 0; i < n; i++) this.fxAdd('dust', x + (i - n / 2) * 4, y - g * 3, (i - n / 2) * 0.3, -g * 0.2, 16, { anim: 4, rate: 4 }); },

  /* ---------------- stage clear ---------------- */
  stageClear() {
    const S = this.S; S.mode = 'clear'; S.t = 0; Chip.stop(); Chip.play('clear');
    S.bonus = { crew: S.saved * 2000, time: S.time * 100, life: S.lives * 1000 };
    S.bonusPaid = 0;
  },
  stepClear() {
    const S = this.S; this.stepFx();
    const b = S.bonus, total = b.crew + b.time + b.life;
    if (S.t > 110 && S.bonusPaid < total) { const k = Math.min(total - S.bonusPaid, 500); S.bonusPaid += k; this.addScore(k); if (S.t % 4 === 0) Chip.sfx('count'); }
    if (S.t > 560 || (S.t > 220 && S.bonusPaid >= total && (IN.p('a') || IN.p('st')))) {
      if (S.bonusPaid < total) this.addScore(total - S.bonusPaid);
      S.mode = 'gameover'; S.fin = 1; S.t = 0; Chip.play('allclear');   // stage 1 is all there is for now
    }
  },

  /* ---------------- continue / game over / entry / attract ---------------- */
  stepContinue() {
    const S = this.S, n = 9 - Math.floor(S.t / 60);
    if (S.t > 20 && (IN.p('l') || IN.p('r') || IN.p('u') || IN.p('d'))) { S.cs ^= 1; Chip.sfx('move'); }
    if (S.t > 30 && (IN.p('a') || IN.p('st'))) {
      if (S.cs === 0) { S.cont--; S.conts++; S.lives = 3; S.score = 0; S.nextLife = 50000; Chip.sfx('coin'); this.resetPlayer(false); S.mode = 'play'; S.t = 0; Chip.play(this.resumeSong(S)); return; }
      S.cont = 0; S.mode = 'gameover'; S.t = 0; Chip.play('over'); return;
    }
    if (n < 0) { S.cont = 0; S.mode = 'gameover'; S.t = 0; Chip.play('over'); return; }
    if (S.t % 60 === 0 && S.t > 0) Chip.sfx('tick');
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
    const S = this.S, len = S.mode === 'title' ? 720 : 480;
    if (S.t > len) { S.mode = S.mode === 'title' ? 'cast' : S.mode === 'cast' ? 'scores' : 'title'; S.t = 0; if (S.mode === 'scores') S.board = ['normal', 'arcade', 'easy'][(S.bt = (S.bt || 0) + 1) % 3]; }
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
      if (S.dmgT > 0) this.drawDamage();
      this.drawHud();
      if (m === 'intro') this.drawIntro();
      if (m === 'clear') this.drawClear();
    }
    D.use(prev);
  },
  drawDamage() {
    // the red edge of a hit: four bands that fade in from the frame
    const g = D.g, a = this.S.dmgT / 14;
    for (let i = 0; i < 4; i++) {
      g.globalAlpha = a * (0.42 - i * 0.1);
      D.rect(0, i * 3, SW, 3, '#ff2a3a'); D.rect(0, SH - 3 - i * 3, SW, 3, '#ff2a3a');
      D.rect(i * 3, 0, 3, SH, '#ff2a3a'); D.rect(SW - 3 - i * 3, 0, 3, SH, '#ff2a3a');
    }
    g.globalAlpha = 1;
  },
  _spr: spr, _up: up, _layers: LAYERS, _fr: FR,
  secAt(x) { for (const s of this.L.def.sec) if (x >= s[0] && x < s[1]) return s[2]; return 'in'; },
  drawBack(cam) {
    const g = D.g, L = this.L, S = this.S, t = S.t, sp = LAYERS[L.def.layers[0]], far = LAYERS[L.def.layers[1]];
    g.drawImage(sp, -Math.round(Math.min(cam * 0.035, sp.width - SW)), 0);
    // far off in space: a shuttle crosses now and then, a meteor streaks (seen through the windows too)
    { const k = t % 1400; if (k < 700) spr('shuttle', -30 + k * 0.55, 74 + Math.sin(k / 60) * 3); if (k < 700 && (k & 8)) D.rect(Math.round(-42 + k * 0.55), 74, 2, 1, '#ffb070'); }
    { const k = t % 530; if (k < 26) { const mx = 250 - k * 7, my = 30 + k * 3; g.globalAlpha = 1 - k / 26; for (let i = 0; i < 8; i++) D.rect(mx + i * 3, my - i, 2, 1, i ? '#a8c8ff' : '#ffffff'); g.globalAlpha = 1; } }
    g.drawImage(far, -Math.round(Math.min(cam * 0.24, far.width - SW)), 0);
    // the back wall of the corridor and the bay, tile by tile (window glass lets the space show through)
    const WALLS = { in: ['w.win', 'w.locker', 'w.panel', 'w.win', 'w.pipe', 'w.door', 'w.win', 'w.vent', 'w.locker', 'w.win', 'w.panel', 'w.pipe'], bay: ['w.bay', 'w.bay', 'w.pipe', 'w.bay', 'w.panel', 'w.bay'] };
    for (let wx = Math.floor(cam / 64) * 64; wx < cam + SW; wx += 64) {
      const k = this.secAt(wx + 32); if (k === 'out') continue;
      const set = WALLS[k], i = ((wx / 64) | 0), key = set[(i * 7 + (i >> 2)) % set.length], x = wx - cam;
      spr(key, x, CEIL);
      this.wallLife(key, x, i);
    }
    this.outside(cam);
  },
  // the moving bits of a wall tile, all from S.t (draw only reads the state: run-ahead safe)
  wallLife(key, x, i) {
    const t = this.S.t, g = D.g, y = CEIL;
    const h = n => { n = (n ^ 61) ^ (n >>> 16); n = (n + (n << 3)) | 0; n ^= n >>> 4; n = Math.imul(n, 0x27d4eb2d); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; };
    if (key === 'w.vent') { spr('w.fan' + ((t >> 1) & 3), x + 20, y + 60); spr('w.fan' + (3 - ((t >> 2) & 3)), x + 44, y + 60); }
    else if (key === 'w.panel') {
      // the monitor: a scrolling readout, a sweeping trace and a blinking cursor
      const mx = x + 17, my = y + 43;
      for (let j = 0; j < 5; j++) { const w = 4 + Math.floor(h(i * 31 + j + (t >> 4)) * 22); D.rect(mx + 2, my + 2 + j * 3, w, 1, j === 4 && (t & 16) ? '#a8ffd0' : '#3affa0'); }
      const sx = (t >> 1) % 30; D.rect(mx + sx, my + 1, 1, 16, 'rgba(58,255,160,0.35)');
      if ((t >> 4) & 1) D.rect(mx + 26, my + 14, 2, 2, '#3affa0');
    } else if (key === 'w.locker') {
      const mx = x + 37, my = y + 47;
      for (let j = 0; j < 3; j++) D.rect(mx + 1, my + 1 + j * 3, 3 + Math.floor(h(i * 7 + j + (t >> 5)) * 12), 1, '#a8c8e8');
    } else if (key === 'w.door') {
      D.rect(x + 25, y + 93, 14, 3, (t >> 5) % 4 === 0 ? '#3aff6a' : '#1a6a2a');
      if ((t >> 3) & 1) D.px(x + 55, y + 128, '#3affa0');
    } else if (key === 'w.pipe') {
      // a leaking joint: puffs of steam every so often; the gauge needle trembles
      const ph = (t + i * 47) % 150;
      if (ph < 48) for (let k = 0; k < 3; k++) { const q = ph - k * 10; if (q < 0 || q > 30) continue; spr('x.smoke' + ((q >> 3) & 3), x + 32 + q * 0.5 + k * 2, y + 110 - q * 0.9, false, { a: 0.55 * (1 - q / 30) }); }
      const a = Math.sin(t / 7 + i) * 0.3 - 0.6; g.strokeStyle = '#c8281e'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 18.5, y + 116.5); g.lineTo(x + 18.5 + Math.cos(a) * 4, y + 116.5 + Math.sin(a) * 4); g.stroke();
    }
    // lamps: now and then one flickers
    if ((key === 'w.panel' || key === 'w.pipe' || key === 'w.locker') && h(i * 13 + (t >> 6)) < 0.12 && (t & 4)) { g.globalAlpha = 0.7; D.rect(x + 28, y + 9, 8, 7, '#262c3e'); g.globalAlpha = 1; }
  },
  // outside the truss: debris drifting and tumbling past; in the bay, cargo pods swinging from the crane
  outside(cam) {
    const S = this.S, t = S.t, g = D.g;
    const out = this.secAt(cam + 160) === 'out', bay = this.secAt(cam + 160) === 'bay';
    if (out) for (let i = 0; i < 7; i++) {
      const v = 0.18 + (i % 3) * 0.12, x = ((i * 137 - cam * 0.4 - t * v) % (SW + 60) + SW + 60) % (SW + 60) - 30, y = 60 + ((i * 53) % 120);
      g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(t * 0.01 * (i % 2 ? 1 : -1) + i); spr('x.d.metal' + (i & 3), 0, 0, false, { a: 0.8 }); g.restore();
    }
    if (bay) for (let px = Math.floor(cam / 200) * 200 + 60; px < cam + SW + 40; px += 200) {
      if (this.secAt(px) !== 'bay') continue;
      const a = Math.sin(t / 55 + px) * 0.12;
      g.save(); g.translate(Math.round(px - cam), CEIL + 8); g.rotate(a); spr('cargo', 0, 0); g.restore();
      D.rect(Math.round(px - cam) - 16, CEIL + 4, 32, 4, '#3a4458');
    }
  },
  drawDecks(cam) {
    const S = this.S;
    for (let x = Math.floor(cam / 32) * 32; x < cam + SW; x += 32) {
      const k = this.secAt(x + 16) === 'out' ? 'out' : 'in', i = (x / 32) | 0, n = k === 'out' ? 2 : 4;
      if (!this.gap(x + 16, 'f')) spr('fl.' + k + (i % n), x - cam, FLOOR);
      if (!this.gap(x + 16, 'c')) spr('ce.' + k + (i % n), x - cam, CEIL);
    }
    const t = S.t, sparkAt = (x, y, n) => { const k = (t + n * 37) % 70; if (k < 8) spr('x.spark' + (k >> 2), x, y + (k >> 1)); else if (k < 20) D.px(x + (k & 1), y + (k - 6) * 1.5 * (y > 120 ? 1 : -1), '#ffd040'); };
    for (const [a, b] of this.L.def.gaps.f) { if (b > cam && a < cam + SW) { spr('edge.fl', a - cam - 12, FLOOR); spr('edge.fl', b - cam + 12, FLOOR, true); sparkAt(a - cam + 2, FLOOR + 28, a); sparkAt(b - cam - 2, FLOOR + 28, b); } }
    for (const [a, b] of this.L.def.gaps.c) { if (b > cam && a < cam + SW) { spr('edge.ce', a - cam - 12, CEIL); spr('edge.ce', b - cam + 12, CEIL, true); sparkAt(a - cam + 2, CEIL - 28, a); sparkAt(b - cam - 2, CEIL - 28, b); } }
  },
  drawProp(p, cam) {
    const S = this.S, [y0] = this.propY(p);
    const fl = S.pd[p.id] && S.t - (p.hitT || 0) < 3;
    const f = FR[p.k]; if (!f) return;
    // shot up in stages: dented, then split open (the art is drawn for each)
    const r = p.hp ? (S.pd[p.id] || 0) / p.hp : 0;
    let k = p.k;
    if (r >= 0.6 && FR[p.k + '.d2']) k = p.k + '.d2'; else if (r >= 0.25 && FR[p.k + '.d1']) k = p.k + '.d1';
    // a hit knocks it a pixel aside
    const kx = S.t - (p.hitT || 0) < 2 ? ((S.t & 1) ? 1 : -1) : 0;
    // props are anchored at the bottom left (their art); place by the top
    spr(k, p.x - cam + kx, y0 + p.h, false, fl ? { w: 1 } : null);
    const cx = p.x - cam + p.w / 2, t = S.t + p.id * 31, side = p.s === 'c' ? -1 : 1, top = side > 0 ? y0 : y0 + p.h;
    if (p.boom && r > 0) {   // a holed canister hisses out white gas
      const q = t % 24; D.px(cx + 3 + q * 0.5, top + 8 - q * 0.3 * side, 'rgba(240,244,255,' + (1 - q / 24).toFixed(2) + ')');
      D.px(cx + 4 + q * 0.7, top + 9 - q * 0.1 * side, 'rgba(240,244,255,' + (0.7 - q / 36).toFixed(2) + ')');
    } else if (r >= 0.6) {   // split open: a thread of smoke, and now and then a spark from inside
      for (let j = 0; j < 3; j++) { const q = (t + j * 22) % 66; D.rect(cx - 2 + Math.sin((t + j * 22) / 9) * 2 + q * 0.12, top - q * 0.5 * side, 2, 2, 'rgba(90,90,104,' + (0.6 - q / 110).toFixed(2) + ')'); }
      if (p.k === 'console' && t % 50 < 6) spr('x.spark' + ((t % 50) >> 1) % 3, cx + 6, top + 8 * side);
    }
  },
  drawWreck(p, cam) {   // what is left of a broken box stays on the deck
    const w = p.k + '.w'; if (!FR[w] || p.loose || p.boom) return;
    const x = p.x - cam, g = D.g, t = this.S.t + p.id * 17;
    if (p.s === 'c') { g.save(); g.translate(0, p.y0 * 2); g.scale(1, -1); spr(w, x, p.y0); g.restore(); }
    else spr(w, x, p.y1);
    const q = t % 80; if (q < 40) D.rect(x + p.w / 2 + Math.sin(t / 11) * 2, (p.s === 'c' ? p.y0 + 4 + q * 0.4 : p.y1 - 4 - q * 0.4), 2, 2, 'rgba(80,80,92,' + (0.5 - q / 80).toFixed(2) + ')');
  },
  drawWorld() {
    const S = this.S, L = this.L, g = D.g, cam = Math.round(S.cam);
    const sx = S.shake ? ((S.t & 1) ? 1 : -1) * Math.min(3, S.shake >> 1) : 0, sy = S.shake ? ((S.t & 2) ? 1 : -1) * Math.min(2, S.shake >> 2) : 0;
    g.save(); g.translate(sx, sy);
    this.drawBack(cam);
    for (const p of L.props) if (p.z === 0 && !S.broke[p.id] && p.x + p.w > cam - 4 && p.x < cam + SW + 4) {
      if (p.k.startsWith('cable')) {   // loose cables sway and spit sparks from their cut ends
        const a = Math.sin(S.t / 38 + p.id) * 0.07; g.save(); g.translate(Math.round(p.x - cam + 6), CEIL); g.rotate(a); spr(p.k, -6, 0); g.restore();
        const k = (S.t + p.id * 29) % 90, ex = p.x - cam + 6 - Math.sin(a) * p.h, ey = CEIL + p.h;
        if (k < 6) spr('x.spark' + (k >> 1) % 3, ex, ey); else if (k < 24) D.px(ex + (k & 3) - 1, ey + (k - 6) * 1.4, '#ffd040');
      } else this.drawProp(p, cam);
    }
    this.drawDecks(cam);
    for (const p of L.props) if (p.z === 1 && p.x + p.w > cam - 4 && p.x < cam + SW + 4) { if (S.broke[p.id]) this.drawWreck(p, cam); else this.drawProp(p, cam); }
    if (S.B) this.drawBoss(cam);
    for (const it of S.it) { const bob = it.on ? 0 : 0; spr('x.item' + it.k, it.x - cam, it.side > 0 ? it.y + bob : it.y + 16 + bob); }
    for (const e of S.en) this.drawEnemy(e, cam);
    if (S.mode !== 'clear' || S.t < 400) this.drawNaira(cam);
    // shots
    if (S.beam && S.t - S.beam.t < 2) this.drawBeam(S.beam, cam);
    for (const s of S.sh) {
      if (s.nade) { spr('x.b.nade', s.x - cam, s.y); continue; }
      const ax = Math.abs(s.vx), ay = Math.abs(s.vy);
      if (ax > ay * 0.4 && ay > ax * 0.4) { g.save(); g.translate(Math.round(s.x - cam), Math.round(s.y)); g.rotate(Math.atan2(s.vy, s.vx)); spr('x.b.' + s.k, 0, 0); g.restore(); }   // a slant
      else if (ay > ax) { g.save(); g.translate(Math.round(s.x - cam), Math.round(s.y)); g.rotate(Math.PI / 2); spr('x.b.' + s.k, 0, 0, s.vy < 0); g.restore(); }
      else spr('x.b.' + s.k, s.x - cam, s.y, s.vx < 0);
    }
    for (const q of S.es) spr('x.b.' + q.k, q.x - cam, q.y, q.vx < 0);
    // effects
    for (const f of S.fx) {
      let key;
      if (f.anim) key = 'x.' + f.k + Math.min(f.anim - 1, Math.floor(f.t / f.rate));
      else if (f.spin) key = 'x.' + f.k.slice(0, -1) + ((f.k.slice(-1) | 0) + (f.t >> 2)) % 4;
      else key = 'x.' + f.k;
      if (f.rot != null) { g.save(); g.translate(Math.round(f.x - cam), Math.round(f.y)); g.rotate(f.rot); spr(key, 0, 0); g.restore(); }
      else spr(key, f.x - cam, f.y);
    }
    for (const p of L.props) if (p.z === 2 && p.x + 12 > cam && p.x < cam + SW) spr(p.k, p.x - cam, CEIL);
    for (const p of S.pops) D.text(p.n, p.x - cam, p.y, p.c, { a: 'c' });
    g.restore();
  },
  drawBeam(b, cam) {
    const g = D.g, segs = Math.ceil(b.len / 16);
    g.save(); g.translate(Math.round(b.x - cam), Math.round(b.y)); g.rotate(b.a);
    for (let i = 0; i < segs; i++) spr('x.b.beam', i * 16 + 8, 0, false, { a: 0.75 + 0.25 * Math.sin((this.S.t + i) * 1.3) });
    g.restore();
  },
  drawNaira(cam) {
    const S = this.S, P = S.P, flip = P.dir < 0, x = P.x - cam, y = P.y, gg = S.g;
    if (S.mode === 'play' && P.hitT > 10) { spr(up('n.hurt', gg), x, y, flip); return; }
    if (P.inv > 0 && (S.t & 2) && S.mode === 'play') return;
    if (S.mode === 'dying') {
      const k = S.t < 16 ? 'n.hurt' : S.t < 32 ? 'n.die1' : S.t < 70 && !P.on ? 'n.die2' : S.t < 90 ? 'n.die2' : 'n.die3';
      spr(up(k, gg), x, y, flip); return;
    }
    if (S.mode === 'clear') { spr(up('n.win' + ((S.t >> 4) & 1), gg), x, y, flip); return; }
    if (P.flip && P.flip < 16) {
      // the somersault: half a turn from the old side to the new one, about the middle of her body
      const k = Math.min(4, P.flip >> 2), set = gg < 0 ? '' : '^';
      spr('n.flip' + k + set, x, y + gg * 20 * 0 , flip); return;
    }
    const lk = this.lowerKey(), lkey = up('n.lo.' + lk, gg), hip = META[lkey].hip;
    const uk = up(this.upperKey(), gg);
    spr(lkey, x, y, flip);
    spr(uk, x + hip[0] * P.dir, y + hip[1], flip);
    // the magnetic soles glow when they are clamped
    if (P.on && (S.t & 8)) { D.g.globalAlpha = 0.5; D.rect(Math.round(x - 6), gg > 0 ? y : y - 1, 12, 1, '#7ae8ff'); D.g.globalAlpha = 1; }
  },
  drawEnemy(e, cam) {
    const S = this.S, x = e.x - cam, flip = e.dir < 0;
    if (e.k === 'drone') {
      if (e.st === 'fly2') { spr('d.' + ((e.t >> 1) & 3), x, e.y, flip, { a: Math.max(0, 1 - e.t / 40) }); return; }
      spr(e.fl ? 'd.fire' : 'd.' + ((e.t >> 2) & 3), x, e.y + Math.round(Math.sin(e.t / 8)), flip, e.hit ? { w: 1 } : null); return;
    }
    let key;
    if (e.k === 'crew') {
      const st = e.st;
      key = st === 'tied' ? 'c.tied' + ((e.t >> 4) & 1) : st === 'cheer' ? 'c.cheer' + ((e.t >> 3) & 1) : st === 'give' ? 'c.give0' : st === 'salute' ? 'c.salute0' : 'c.run' + ((e.t >> 2) & 7);
      spr(up(key, e.g), x, e.y, st === 'run' ? true : flip);
      if (st === 'tied' && (e.t >> 5) % 3 === 0) D.text('HELP!', x, e.y - e.g * 46, '#ffffff', { a: 'c' });
      return;
    }
    const b = e.k === 'bruiser';
    if (b) {
      key = e.st === 'fly' ? 'b.hit0' : e.st === 'fire' ? 'b.fire' + ((e.t >> 1) & 1) : e.walking ? 'b.walk' + ((e.t >> 3) % 8) : 'b.idle' + ((e.t >> 4) & 1);
      if (e.st === 'aim') key = 'b.fire0';
      const o = e.hit ? { w: 1 } : e.st === 'fly' ? { a: Math.max(0, 1 - e.t / 60) } : null;
      spr(up(key, e.g), x, e.y, flip, o);
      if (e.st === 'aim' && (e.t >> 2) & 1) { const m = META[up('b.fire0', e.g)].mz; spr('x.spark1', x + m[0] * e.dir, e.y + m[1]); }
      return;
    }
    switch (e.st) {
      case 'idle': {
        // lounging: each goon has his own bit of business
        const t = e.t + (e.ph || 0), a = e.act;
        if (a === 'yawn') key = (t % 160) > 120 ? 'g.yawn' + ((t % 160) > 140 ? 1 : 0) : 'g.idle' + ((t >> 5) & 1);
        else if (a === 'chat') key = 'g.chat' + ((t >> 4) % 3 === 0 ? 1 : 0);
        else if (a === 'sleep') key = 'g.sleep' + ((t >> 5) & 1);
        else if (a === 'clean') key = 'g.clean' + ((t >> 3) & 1);
        else key = 'g.idle' + ((t >> 5) & 1);
        break;
      }
      case 'flee': key = 'g.flee' + ((e.t >> 2) & 7); break;
      case 'kdie': key = 'g.kdie' + Math.min(5, e.t < 60 ? Math.floor(e.t / 8) : 4 + ((e.t >> 3) & 1)); break;
      case 'burn': key = 'g.burn' + (e.t < 30 ? (e.t >> 2) % 3 : Math.min(5, 3 + Math.floor((e.t - 30) / 8))); break;
      case 'alert': key = 'g.alert' + (e.t < 12 ? 0 : 1); break;
      case 'fall': key = 'g.panic' + ((e.t >> 2) & 1); break;
      case 'stun': key = 'g.hit0'; break;
      case 'flat': key = 'g.flat' + (e.t < 40 && (e.t >> 2) & 1 ? 1 : 0); break;
      case 'fly': key = 'g.fly' + ((e.t >> 2) & 7); break;
      case 'aim': key = 'g.aim0'; break;
      case 'fire': key = e.t < 6 ? 'g.fire0' : 'g.aim0'; break;
      case 'throw': key = 'g.throw' + (e.t < 10 ? 0 : 1); break;
      default: key = e.walking ? 'g.walk' + ((e.t >> 3) & 7) : 'g.aim0';
    }
    if ((e.st === 'flat' || e.st === 'kdie' || e.st === 'burn') && e.t > (e.st === 'flat' ? 60 : 80) && (e.t & 2)) return;
    spr(up(key, e.g), x, e.y + (e.st === 'flat' ? e.g * 2 : 0), flip, e.hit ? { w: 1 } : null);
    if (e.st === 'alert' && e.t < 30) D.text('!?', x + 4 * e.dir, e.y - e.g * 50, '#ffffff', { a: 'c' });
    if (e.st === 'idle' && e.act === 'sleep') { const z = ((e.t + (e.ph || 0)) % 90) / 90; D.text('Z', x + 8 + z * 8, e.y - e.g * (44 + z * 14), 'rgba(255,255,255,' + (1 - z).toFixed(2) + ')', { a: 'c' }); }
    if (e.st === 'flee' && (e.t >> 3) & 1) D.text('WAAH!', x, e.y - e.g * 48, '#ffd0a0', { a: 'c' });
    if (e.st === 'fall' && (e.t >> 3) & 1) D.text('AAH!', x, e.y - e.g * 46, '#ffd0a0', { a: 'c' });
    if (e.st === 'aim' && (e.t >> 2) & 1) { const m = META[up('g.fire0', e.g)].mz; spr('x.spark1', x + m[0] * e.dir, e.y + m[1]); }
  },
  drawHud() {
    // the run-and-gun format: score and lives top left, the ARMS / BOMB box under it, TIME in the middle, the G gauge
    const S = this.S, P = S.P;
    D.text('1UP', 6, 3, '#ffd040'); D.text(D.num(S.score, 7), 34, 3, '#ffffff');
    spr('n.icon', 100, 7); D.text('=' + Math.max(0, S.lives - 1), 108, 3, '#ffffff');
    const g = D.g;
    g.globalAlpha = 0.8; D.rect(6, 13, 86, 17, '#0c1428'); g.globalAlpha = 1; D.frame(6, 13, 86, 17, '#3a6aa8');
    D.text('ARMS', 10, 15, '#7ae8ff', { sh: false }); D.text('BOMB', 52, 15, '#c8e070', { sh: false });
    D.text(P.ammo < 0 ? '--' : String(P.ammo), 10, 22, '#ffffff', { sh: false }); D.text(String(S.bombs), 52, 22, '#ffffff', { sh: false });
    // TIME
    D.text('TIME', 160, 2, '#ffd040', { a: 'c' });
    D.text(String(S.time).padStart(2, '0'), 160, 11, S.time <= 10 && (S.t & 16) ? '#ff5a4a' : '#ffffff', { a: 'c', s: 2 });
    // the G gauge: three arrows, lit when charged (pointing the way the next flip will take her)
    D.text('G', 248, 3, '#7ae8ff');
    for (let i = 0; i < 3; i++) {
      const lit = i < S.pips, cx = 266 + i * 16, cy = 7, d = -S.g;
      const col = lit ? '#7ae8ff' : '#2a3a5a';
      for (let r = 0; r < 5; r++) D.rect(cx - r, cy + d * (r - 2), r * 2 + 1, 1, col);
    }
    if (S.saved) { D.text('CREW', 248, 16, '#7ef0a0', { sh: false }); D.text('x' + S.saved, 286, 16, '#ffffff', { sh: false }); }
    // LIFE (bottom left, こあ2 2026-12-14「ライフは左下の方がいいかも」): one cell per hit point, the last one throbs;
    // cells flash white when life comes back
    const m = this.hpMax(), cw = m > 6 ? 7 : 9, sp = cw + 2, bx = 6, by = 222, bw = 47 + m * sp, low1 = P.hp <= 1;
    g.globalAlpha = 0.8; D.rect(bx, by, bw, 13, '#0c1428'); g.globalAlpha = 1; D.frame(bx, by, bw, 13, low1 && (S.t & 16) ? '#c83a4a' : '#3a6aa8');
    D.text('LIFE', bx + 4, by + 3, '#ff8aa0', { sh: false });
    for (let i = 0; i < m; i++) {
      const on = i < P.hp, x0 = bx + 44 + i * sp;
      D.rect(x0, by + 3, cw, 7, '#1a1020');
      if (on) {
        D.rect(x0, by + 3, cw, 7, S.healT > 0 && (S.t & 4) ? '#ffffff' : low1 && (S.t & 8) ? '#ff9a3a' : P.hp <= 2 ? '#ff3a4a' : '#ff4a6a');
        D.rect(x0, by + 3, cw, 2, '#ffb4c0'); D.rect(x0, by + 9, cw, 1, '#a8203a');
      }
    }
  },
  snapshot() { return JSON.parse(JSON.stringify(this.S)); },
  restore(S) { this.S = S; this.L = this.makeLevel(this.def()); S.mode = 'play'; S.t = 0; },
  canSave() { const m = this.S && this.S.mode; return !this.S.B && !this.S.lock && m === 'play'; },
  playing() { const m = this.S && this.S.mode; return !!m && !['title', 'cast', 'scores'].includes(m); },
};
window.ZerolineGame = G;
BB.add(G);
})();
