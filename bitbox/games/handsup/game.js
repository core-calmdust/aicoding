/* HANDS UP! — BITBOX YOKO (320×240) run-and-gun. claude/bitbox-handsup-spec.md is the spec.
   Nico, an ex-pickpocket, takes on Baron Hoard's private army with a cap pistol and a spring-loaded glove: get close
   and the shot button becomes a SNATCH that steals the guard's own weapon. A guard who has lost his weapon gives up
   (HANDS UP!) — run into him to cuff him (ARREST bonus, chained), or he runs off. Stolen weapons have ammo; at 0 she is
   back to the cap pistol. One hit is a life (EASY: three hits).
   This title draws with its own palette (PNG sprite sheets from tools/handsup/build.py, art.js), not BB.PAL: spec §Art.
   State S is plain JSON (seeded RNG); the level L is rebuilt from stages.js. */
(function () {
'use strict';
const { D, IN, rng } = BB;
const ART = window.HandsupArt, STAGES = window.HandsupStages, GROUND = window.HandsupGround;
const SW = 320, SH = 240;
const RECKEY = 'handsup';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ---------------- the sheets: loaded once, a mirrored copy and a white copy (hit flash) ---------------- */
const SHEETS = {}, LAYERS = {};
let loaded = 0, needed = 0;
const base = 'games/handsup/art/', AV = '?v=3';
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

/* ---------------- weapons ---------------- */
const WPN = {
  pistol: { cd: 9, auto: 12, ammo: -1, name: 'CAP PISTOL', icon: 'P' },
  gatling: { cd: 4, auto: 4, ammo: 150, name: 'GATLING', icon: 'G' },
  blunder: { cd: 22, auto: 24, ammo: 20, name: 'BLUNDERBUSS', icon: 'S' },
  rocket: { cd: 30, auto: 34, ammo: 10, name: 'ROCKET', icon: 'R' },
};
const KIND = {   // the guards: what they carry, how tough, what they are worth
  musket: { hp: 2, wpn: 'blunder', pts: 200, w: 7, h: 34 },
  heavy: { hp: 14, wpn: 'gatling', pts: 1000, w: 9, h: 38 },
  grenadier: { hp: 4, wpn: 'rocket', pts: 500, w: 7, h: 34 },
};
const SNATCH_REACH = 44;

/* ---------------- the game ---------------- */
const G = {
  id: 'handsup', name: 'HANDS UP!', screen: 'yoko', w: SW, h: SH, color: '#2c9a90',
  music: window.HandsupMusic,
  get cab() { return window.HANDSUP_CAB || null; },
  resumeSong(S) { return S.B ? 'boss' : this.def().music; },
  saveLabel(S) { return 'STAGE ' + (S.stage + 1); },
  padLabels: { a: 'huJump', b: 'huShoot' },
  howKeys(touch) {
    return touch ? [['✚', 'huMove'], ['A', 'huJumpK'], ['B', 'huShootK'], ['B (CLOSE)', 'huSnatchK']]
      : [['← → / A D', 'huMove'], ['↑ ↓', 'huAim'], ['Z / Space', 'huJumpK'], ['X / Shift', 'huShootK'], ['X (CLOSE)', 'huSnatchK']];
  },
  i18n: window.HandsupI18n || {},
  logoAt: [160, 64],
  glow: 0.8,
  S: null, L: null,
  boot() { this.S = this.attractState(); },
  def() { return STAGES[this.S.stage || 0]; },
  attractState() { return { mode: 'title', t: 0 }; },
  boardKey(gm) { return gm === 'arcade' ? RECKEY + '-arcade' : gm === 'easy' ? RECKEY + '-easy' : RECKEY; },
  scores(gm) { if (gm == null) gm = this.S && this.S.gm || 'normal'; const r = BB.load(); return (r.scores && r.scores[this.boardKey(gm)]) || [{ n: 'NCO', s: 80000 }, { n: 'HRD', s: 60000 }, { n: 'DCH', s: 50000 }, { n: 'GRD', s: 40000 }, { n: 'PKT', s: 30000 }, { n: 'CUF', s: 20000 }, { n: 'FSH', s: 15000 }, { n: 'GUL', s: 10000 }, { n: 'BIT', s: 5000 }, { n: 'BOX', s: 2000 }]; },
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
      S.cam = 0; S.si = 0; S.en = []; S.broke = {}; S.arrests = 0; S.kills = 0; S.chain = 0; S.chainT = 0; S.B = null; S.lock = 0; S.nid = 1;
      S.stolen = 0; S.time = 0;
    }
    this.resetPlayer(true);
    S.mode = 'intro'; S.t = 0; Chip.stop(); Chip.play('start');
  },
  makeLevel(def) {
    const props = def.props.map((p, i) => {
      const f = FR[p.anim ? p.k + '0' : p.k] || [0, 0, 0, 16, 16, 0, 16];
      const q = Object.assign({ id: i, w: f[3], h: f[4] }, p);
      if (p.solid) q.top = [0, f[3], f[4]];
      return q;
    });
    return { def, props, len: def.len, spawns: def.spawns.slice().sort((a, b) => a.at - b.at) };
  },
  resetPlayer(fresh) {
    const S = this.S;
    const x = fresh ? 48 : S.cam + 60;
    S.P = { x, y: fresh ? GROUND : 40, vx: 0, vy: 0, dir: 1, on: fresh ? 1 : 0, wpn: 'pistol', ammo: -1, cd: 0, held: 0, run: 0, sn: null, inv: fresh ? 0 : 150,
      hp: S.gm === 'easy' ? 3 : 1, crouch: 0, aim: 'f', fire: 0, land: 0, blink: 0, drop: fresh ? 0 : 1 };
    S.sh = []; S.es = []; S.fx = []; S.pops = []; S.shake = 0;
  },
  addScore(n, x, y, c) {
    const S = this.S; S.score += n; if (x != null) S.pops.push({ x, y, t: 50, n: String(n), c: c || '#fff6c0' });
    if (S.score >= S.nextLife) { S.lives++; S.nextLife += 80000; Chip.sfx('oneup'); S.pops.push({ x: S.P.x, y: S.P.y - 50, t: 80, n: '1UP!', c: '#7ef0a0' }); }
  },
  R() { return rng(this.S); },

  /* ================= step ================= */
  step() {
    const S = this.S; S.t++;
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores') return this.stepAttract();
    if (S.mode === 'entry') return this.stepEntry();
    if (S.mode === 'select') return this.stepSelect();
    if (S.mode === 'continue') return this.stepContinue();
    if (S.mode === 'gameover') {
      if (S.t > (S.fin ? 900 : 420) || (S.t > (S.fin ? 150 : 60) && (IN.p('a') || IN.p('st') || IN.p('b')))) this.afterGame();
      return;
    }
    if (S.mode === 'intro') { this.stepFx(); if (S.t > 210 || (S.t > 50 && (IN.p('a') || IN.p('st')))) { S.mode = 'play'; S.t = 0; Chip.play(this.def().music); } return; }
    if (S.mode === 'clear') return this.stepClear();
    if (S.mode === 'dying') { this.stepDying(); this.world(); return; }
    // play
    S.time++;
    this.stepPlayer();
    this.world();
  },
  world() {
    const S = this.S;
    this.spawn();
    this.stepEnemies();
    if (S.B) this.stepBoss();
    this.stepShots();
    this.stepFx();
    this.camera();
    if (S.chainT > 0 && --S.chainT === 0) S.chain = 0;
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
      if (S.gm === 'easy' && s.k === 'musket' && S.si % 3 === 0) continue;
      this.addEnemy(s.k, s.x != null ? s.x : (s.from === 'l' ? S.cam - 24 : S.cam + SW + 24), s.y != null ? s.y : GROUND, s);
    }
  },
  addEnemy(k, x, y, s) {
    const S = this.S, K = KIND[k];
    const e = { id: S.nid++, k, x, y, vx: 0, vy: 0, dir: -1, st: 'walk', t: 0, hp: K.hp, cd: 60 + Math.floor(this.R() * 60), armed: 1, hold: s && s.hold ? 1 : 0, on: 1, hit: 0, want: 90 + Math.floor(this.R() * 90) };
    if (s && s.from === 'l') e.dir = 1;
    S.en.push(e); return e;
  },

  /* ---------------- Nico ---------------- */
  solidAt(x, yPrev, yNow) {
    // the highest one-way top crossed between yPrev and yNow at x (props still standing), else the street
    const S = this.S; let best = GROUND;
    if (yNow < GROUND) best = Infinity;
    for (const p of this.L.props) {
      if (!p.top || S.broke[p.id]) continue;
      if (x < p.x + p.top[0] || x > p.x + p.top[1]) continue;
      const ty = p.y - p.top[2];
      if (yPrev <= ty + 0.5 && yNow >= ty && ty < best) best = ty;
    }
    if (best === Infinity) return null;
    return yNow >= best ? best : null;
  },
  standing(x, y) {
    if (y >= GROUND) return true;
    const S = this.S;
    for (const p of this.L.props) { if (!p.top || S.broke[p.id]) continue; if (x >= p.x + p.top[0] && x <= p.x + p.top[1] && Math.abs(p.y - p.top[2] - y) < 0.6) return true; }
    return false;
  },
  stepPlayer() {
    const S = this.S, P = S.P;
    if (P.inv > 0) P.inv--;
    if (P.drop) { P.vy = Math.min(P.vy + 0.3, 5); P.y += P.vy; if (P.y >= GROUND) { P.y = GROUND; P.drop = 0; P.on = 1; P.vy = 0; this.dust(P.x, P.y, 4); } return; }
    // the snatch locks her in place while the glove flies
    if (P.sn) return this.stepSnatch();
    const l = IN.h('l'), r = IN.h('r'), u = IN.h('u'), d = IN.h('d');
    P.crouch = P.on && d ? 1 : 0;
    const spd = P.crouch ? 0.7 : (P.wpn === 'gatling' || P.wpn === 'rocket') ? 1.35 : 1.6;
    let mv = 0;
    if (l && !r) { mv = -1; P.dir = -1; } else if (r && !l) { mv = 1; P.dir = 1; }
    P.vx = mv * spd;
    P.aim = u ? 'u' : (!P.on && d) ? 'd' : 'f';
    if (IN.p('a') && P.on) {
      if (d && P.y < GROUND) { P.y += 2; P.on = 0; P.vy = 0.5; P.fall = 1; }     // drop through a platform
      else { P.vy = -5.2; P.on = 0; Chip.sfx('jump'); }
      P.crouch = 0;
    }
    if (!P.on && IN.r('a') && P.vy < -1.6) P.vy = -1.6;                           // short hop
    // move
    const nx = clamp(P.x + P.vx, S.cam + 10, Math.min(S.cam + SW - 10, this.L.len - 10));
    P.x = nx;
    if (P.on && !this.standing(P.x, P.y)) { P.on = 0; P.vy = 0; }
    if (!P.on) {
      const y0 = P.y; P.vy = Math.min(P.vy + 0.22, 5.5); P.y += P.vy;
      if (P.vy > 0) { const land = this.solidAt(P.x, y0, P.y); if (land != null) { P.y = land; P.vy = 0; P.on = 1; P.land = 6; this.dust(P.x, P.y, 3); Chip.sfx('land'); } }
    }
    if (P.land > 0) P.land--;
    if (mv && P.on) P.run++; else if (P.on) P.run = 0;
    // fire / snatch
    if (P.cd > 0) P.cd--;
    if (P.fire > 0) P.fire--;
    const W = WPN[P.wpn];
    const want = IN.p('b') || (IN.h('b') && P.held >= W.auto);
    if (IN.h('b')) P.held++; else P.held = 0;
    if (IN.p('b')) P.held = 0;
    if (want && P.cd <= 0) {
      const tgt = P.aim === 'f' ? this.snatchTarget() : null;
      if (tgt && IN.p('b')) this.startSnatch(tgt);
      else this.fire();
    }
    P.blink = (S.t % 200) < 6 ? 1 : 0;
    this.touchEnemies();
  },
  snatchTarget() {
    const S = this.S, P = S.P; let best = null, bd = 1e9;
    for (const e of S.en) {
      if (!e.armed || e.st === 'dead' || e.st === 'fly') continue;
      const dx = (e.x - P.x) * P.dir, dy = Math.abs((e.y - 18) - (P.y - (P.crouch ? 14 : 22)));
      if (dx > 0 && dx < SNATCH_REACH && dy < 22 && dx < bd) { bd = dx; best = e; }
    }
    return best;
  },
  startSnatch(e) {
    const P = this.S.P;
    P.sn = { t: 0, id: e.id, got: 0, reach: clamp((e.x - P.x) * P.dir - 10, 8, 34) };
    P.crouch = 0; P.vx = 0; Chip.sfx('snatch');
  },
  stepSnatch() {
    const S = this.S, P = S.P, n = P.sn; n.t++;
    if (!P.on) { const y0 = P.y; P.vy = Math.min(P.vy + 0.22, 5.5); P.y += P.vy; const land = P.vy > 0 && this.solidAt(P.x, y0, P.y); if (land != null && land !== false) { P.y = land; P.vy = 0; P.on = 1; } }
    if (n.t === 6) {
      const e = S.en.find(q => q.id === n.id);
      if (e && e.armed && e.st !== 'dead' && e.st !== 'fly' && Math.abs(e.x - P.x) < SNATCH_REACH + 8) {
        n.got = e.k; e.armed = 0; e.st = 'shock'; e.t = 0; e.vx = 0; e.dir = P.x < e.x ? -1 : 1;
        S.stolen++;
        const W = KIND[e.k].wpn;
        if (P.wpn === W) P.ammo = Math.min(P.ammo + WPN[W].ammo, WPN[W].ammo * 2); else { P.wpn = W; P.ammo = WPN[W].ammo; }
        Chip.sfx('steal'); this.addScore(500, e.x, e.y - 48, '#7ef0ff');
        S.pops.push({ x: e.x, y: e.y - 60, t: 70, n: WPN[W].name + '!', c: '#ffd23f' });
        for (let i = 0; i < 6; i++) this.fxAdd('spark0', e.x - P.dir * 6, e.y - 22, (this.R() - .5) * 3, -this.R() * 2.5, 12);
      } else Chip.sfx('whiff');
    }
    if (n.t >= 20) { P.sn = null; P.cd = 6; }
    this.touchEnemies();
  },
  fire() {
    const S = this.S, P = S.P, W = WPN[P.wpn];
    P.cd = W.cd; P.fire = 4;
    const k = this.upperKey(); const m = META[k] && META[k].mz || [10, -4];
    const hip = this.hip();
    const mx = P.x + (hip[0] + m[0]) * P.dir, my = P.y + hip[1] + m[1];
    const ang = P.aim === 'u' ? -Math.PI / 2 : P.aim === 'd' ? Math.PI / 2 : (P.dir > 0 ? 0 : Math.PI);
    const shot = (kind, sp, a, dmg, life, o) => S.sh.push(Object.assign({ k: kind, x: mx, y: my, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, dmg, t: 0, life }, o || {}));
    if (P.wpn === 'pistol') { shot('pistol', 6, ang, 1, 60); Chip.sfx('pop'); }
    else if (P.wpn === 'gatling') { const j = (this.R() - .5) * 0.12; shot('tracer', 7.5, ang + j, 1, 50); Chip.sfx('gat'); this.fxAdd('d.shellc' + (S.t & 3), P.x, my, -P.dir * (0.8 + this.R()), -1.8 - this.R(), 30, { g: 0.2 }); }
    else if (P.wpn === 'blunder') { for (let i = -2; i <= 2; i++) shot('pellet', 5.2 + this.R() * 0.8, ang + i * 0.09, 1, 26 + Math.floor(this.R() * 6)); Chip.sfx('boom1'); S.shake = 3; }
    else if (P.wpn === 'rocket') { shot('rocket', 1.5, ang, 8, 120, { acc: 0.18, boom: 1 }); Chip.sfx('rocket'); this.fxAdd('smoke1', mx - Math.cos(ang) * 14, my - Math.sin(ang) * 14, -Math.cos(ang), -Math.sin(ang), 20); }
    if (P.ammo >= 0) { P.ammo--; if (P.ammo <= 0) { P.wpn = 'pistol'; P.ammo = -1; S.pops.push({ x: P.x, y: P.y - 54, t: 50, n: 'EMPTY', c: '#c8c4d8' }); Chip.sfx('empty'); } }
    this.fxAdd('flash' + (P.wpn === 'pistol' ? 6 : 10) + '.' + (S.t & 1), mx, my, 0, 0, 3, { rot: ang, follow: 1 });
  },
  hip() {
    const P = this.S.P; const k = this.lowerKey(); const m = META['n.lo.' + k]; return m ? m.hip : [0, -24];
  },
  lowerKey() {
    const P = this.S.P;
    if (P.crouch) return P.vx ? 'cwalk' + ((P.run >> 3) & 3) : 'crouch';
    if (!P.on) return P.vy < -1.5 ? 'jump0' : P.vy < 1 ? 'jump1' : P.vy < 2.6 ? 'fall0' : 'fall1';
    if (P.land > 0) return P.land > 3 ? 'land' : 'land1';
    if (P.vx) return 'run' + (Math.floor(P.run / 3) % 12);
    return 'idle' + (Math.floor(this.S.t / 9) % 6);
  },
  upperKey() {
    const P = this.S.P, w = P.wpn;
    const aim = P.crouch ? 'f' : P.aim;
    if (w === 'gatling') return 'n.up.gatling.' + aim + '.' + (P.fire ? (this.S.t >> 1) % 3 : 0);
    const fire = P.fire > 2 ? 1 : P.fire > 0 ? 2 : 0;
    if (aim === 'f' && !fire) return P.blink ? 'n.up.' + w + '.f.0.b' : 'n.up.' + w + '.f.s' + ((this.S.t >> 3) & 3);
    return 'n.up.' + w + '.' + aim + '.' + fire;
  },
  touchEnemies() {
    const S = this.S, P = S.P;
    for (const e of S.en) {
      if (e.st !== 'up' && e.st !== 'shock') continue;
      if (Math.abs(e.x - P.x) < 12 && Math.abs(e.y - P.y) < 24) this.arrest(e);
    }
  },
  arrest(e) {
    const S = this.S;
    e.st = 'cuffed'; e.t = 0; S.arrests++;
    S.chain = Math.min(5, S.chain + 1); S.chainT = 200;
    const pts = 1000 * S.chain;
    this.addScore(pts, e.x, e.y - 50, '#ffd23f');
    S.pops.push({ x: e.x, y: e.y - 62, t: 60, n: S.chain > 1 ? 'ARREST x' + S.chain : 'ARREST!', c: '#7ef0ff' });
    Chip.sfx('cuff');
  },
  hurt() {
    const S = this.S, P = S.P;
    if (P.inv > 0 || S.mode !== 'play') return;
    if (--P.hp > 0) { P.inv = 90; Chip.sfx('ouch'); S.shake = 6; return; }
    S.mode = 'dying'; S.t = 0; P.sn = null; P.vy = -3.2; P.vx = -P.dir * 1.2; P.on = 0;
    Chip.stop(); Chip.sfx('die'); S.shake = 10;
  },
  stepDying() {
    const S = this.S, P = S.P;
    if (S.t < 60) { P.x += P.vx; P.vy = Math.min(P.vy + 0.18, 4); P.y += P.vy; if (P.y >= GROUND && P.vy > 0) { P.y = GROUND; P.vy = -P.vy * 0.35; P.vx *= 0.5; if (Math.abs(P.vy) < 0.6) P.vy = 0; } }
    if (S.t === 40) Chip.play('miss');
    if (S.t > 130) {
      S.lives--;
      if (S.lives <= 0) {
        if (S.cont > 0) { S.mode = 'continue'; S.t = 0; S.cs = 0; Chip.play('cont'); }
        else { S.mode = 'gameover'; S.t = 0; Chip.play('over'); }
        return;
      }
      const keep = { wpn: 'pistol' };
      this.resetPlayer(false); S.mode = 'play'; S.t = 0; Chip.play(this.resumeSong(S));
    }
  },

  /* ---------------- the guards ---------------- */
  stepEnemies() {
    const S = this.S, P = S.P;
    for (const e of S.en) {
      e.t++; if (e.hit > 0) e.hit--;
      const K = KIND[e.k];
      if (e.st === 'fly') { if (!e.down) { e.x += e.vx; e.vy += 0.22; e.y += e.vy; const g = this.solidAt(e.x, e.y - e.vy, e.y); if (e.vy > 0 && g != null) { e.y = g; if (e.vy > 2) { e.vy = -e.vy * 0.3; e.vx *= 0.5; this.dust(e.x, e.y, 3); } else { e.down = 1; e.t = 0; } } } else if (e.t > 70) e.gone = 1; continue; }
      if (e.st === 'cuffed') { if (e.t > 400 || e.x < S.cam - 60) e.gone = 1; continue; }
      if (e.st === 'shock') { if (e.t > 26) { e.st = 'up'; e.t = 0; Chip.sfx('handsup'); S.pops.push({ x: e.x, y: e.y - 56, t: 60, n: 'HANDS UP!', c: '#ffffff' }); } continue; }
      if (e.st === 'up') { if (e.t > 170) { e.st = 'flee'; e.t = 0; e.dir = P.x < e.x ? 1 : -1; } continue; }
      if (e.st === 'flee') { e.x += e.dir * 2.2; if (e.x < S.cam - 40 || e.x > S.cam + SW + 40) e.gone = 1; continue; }
      // gravity for guards who walk off a ledge
      if (!this.standing(e.x, e.y)) { const y0 = e.y; e.vy = Math.min((e.vy || 0) + 0.25, 5); e.y += e.vy; const land = this.solidAt(e.x, y0, e.y); if (land != null) { e.y = land; e.vy = 0; } }
      if (e.x < S.cam - 80 || e.x > S.cam + SW + 120) { if (e.t > 120) e.gone = 1; continue; }
      e.dir = P.x < e.x ? -1 : 1;
      const dx = Math.abs(P.x - e.x);
      if (e.st === 'walk') {
        if (!e.hold) {
          const sp = e.k === 'heavy' ? 0.45 : 0.75;
          if (dx > e.want + 10) e.x += e.dir * sp; else if (dx < e.want - 30 && e.k !== 'heavy') e.x -= e.dir * sp * 0.8;
        }
        if (--e.cd <= 0 && e.x > S.cam + 4 && e.x < S.cam + SW - 4) { e.st = 'aim'; e.t = 0; }
      } else if (e.st === 'aim') {
        const tell = e.k === 'heavy' ? 40 : e.k === 'grenadier' ? 36 : 30;
        if (e.t >= tell) { this.enemyFire(e); e.st = 'fire'; e.t = 0; e.burst = e.k === 'heavy' ? 6 : 1; }
      } else if (e.st === 'fire') {
        if (e.k === 'heavy' && e.t % 7 === 0 && e.burst > 1) { e.burst--; this.enemyFire(e); }
        if (e.t > (e.k === 'heavy' ? 46 : 18)) { e.st = 'walk'; e.t = 0; e.cd = (e.k === 'heavy' ? 120 : 100) + Math.floor(this.R() * 80) * (S.gm === 'easy' ? 1.6 : S.gm === 'arcade' ? 0.75 : 1); }
      }
    }
    S.en = S.en.filter(e => !e.gone);
  },
  enemyFire(e) {
    const S = this.S, P = S.P;
    const key = 'e.' + e.k + '.fire', m = META[key] && META[key].mz || [14, -20];
    const mx = e.x + m[0] * e.dir, my = e.y + m[1];
    if (e.k === 'musket') {
      const a = Math.atan2(clamp(P.y - 18 - my, -60, 60), (P.x - mx));
      const sp = S.gm === 'easy' ? 1.4 : S.gm === 'arcade' ? 2.2 : 1.7;
      S.es.push({ k: 'enemy', x: mx, y: my, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0 }); Chip.sfx('epop');
    } else if (e.k === 'heavy') {
      S.es.push({ k: 'enemy', x: mx, y: my, vx: e.dir * 2.6, vy: (this.R() - 0.5) * 0.3, t: 0 }); Chip.sfx('egat');
    } else {
      S.es.push({ k: 'rocket', x: mx, y: my, vx: e.dir * 1.2, vy: 0, t: 0, acc: e.dir * 0.05, hp: 1 }); Chip.sfx('rocket');
    }
    this.fxAdd('flash6.' + (S.t & 1), mx, my, 0, 0, 3, { rot: e.dir > 0 ? 0 : Math.PI });
  },
  hitEnemy(e, dmg, sx) {
    const S = this.S;
    if (e.st === 'fly' || e.st === 'cuffed') return false;
    if (e.st === 'up' || e.st === 'shock' || e.st === 'flee') {   // shooting a man with his hands up: no arrest bonus
      e.st = 'fly'; e.t = 0; e.vx = Math.sign(e.x - sx) * 1.6; e.vy = -3; this.addScore(100, e.x, e.y - 40, '#c8c4d8'); Chip.sfx('ehurt'); return true;
    }
    e.hp -= dmg; e.hit = 4;
    if (e.hp <= 0) {
      e.st = 'fly'; e.t = 0; e.vx = Math.sign(e.x - sx) * (1.4 + this.R()); e.vy = -3.2; S.kills++;
      this.addScore(KIND[e.k].pts, e.x, e.y - 40); Chip.sfx('ehurt');
      if (e.k === 'heavy') this.boom(e.x, e.y - 18, 0);
    } else Chip.sfx('tink');
    return true;
  },

  /* ---------------- shots ---------------- */
  stepShots() {
    const S = this.S, P = S.P, L = this.L;
    for (const s of S.sh) {
      s.t++;
      if (s.acc) { const sp = Math.hypot(s.vx, s.vy), a = Math.atan2(s.vy, s.vx); const n = Math.min(sp + s.acc, 7); s.vx = Math.cos(a) * n; s.vy = Math.sin(a) * n; if (s.t % 3 === 0) this.fxAdd('smoke0', s.x - s.vx * 2, s.y - s.vy * 2, 0, -0.2, 16); }
      s.x += s.vx; s.y += s.vy;
      if (s.t > s.life || s.x < S.cam - 20 || s.x > S.cam + SW + 20 || s.y < -20 || s.y > SH) { s.gone = 1; continue; }
      if (s.y >= GROUND && s.vy > 0) { s.gone = 1; if (s.boom) this.boom(s.x, GROUND - 6, 1); else this.fxAdd('spark2', s.x, GROUND - 1, 0, 0, 6); continue; }
      // guards
      for (const e of S.en) {
        if (e.st === 'fly' || e.st === 'cuffed') continue;
        const K = KIND[e.k];
        if (Math.abs(s.x - e.x) < K.w + 2 && s.y > e.y - K.h && s.y < e.y) {
          if (this.hitEnemy(e, s.dmg, s.x - s.vx)) { s.gone = 1; if (s.boom) this.boom(s.x, s.y, 1); else this.fxAdd('spark' + (S.t % 2), s.x, s.y, 0, 0, 5); break; }
        }
      }
      if (s.gone) continue;
      // enemy rockets can be shot down
      for (const q of S.es) if (q.k === 'rocket' && !q.gone && Math.abs(q.x - s.x) < 8 && Math.abs(q.y - s.y) < 6) { q.gone = 1; s.gone = s.boom ? 0 : 1; this.boom(q.x, q.y, 1); this.addScore(100, q.x, q.y - 10); }
      if (s.gone) continue;
      // props
      for (const p of L.props) {
        if (!p.hp || S.broke[p.id]) continue;
        if (s.x > p.x && s.x < p.x + p.w && s.y > p.y - p.h && s.y < p.y) {
          s.gone = 1; p.dmg = (S['pd' + p.id] = (S['pd' + p.id] || 0) + s.dmg);
          this.fxAdd('spark2', s.x, s.y, 0, 0, 5);
          if (S['pd' + p.id] >= p.hp) this.breakProp(p);
          else Chip.sfx('thunk');
          if (s.boom) this.boom(s.x, s.y, 1);
          break;
        }
      }
      if (s.gone) continue;
      if (S.B && this.bossHitTest(s)) { s.gone = 1; if (s.boom) this.boom(s.x, s.y, 1); else this.fxAdd('spark' + (S.t % 2), s.x, s.y, 0, 0, 5); }
    }
    S.sh = S.sh.filter(s => !s.gone);
    for (const q of S.es) {
      q.t++;
      if (q.acc) q.vx += q.acc;
      if (q.g) q.vy += q.g;
      q.x += q.vx; q.y += q.vy;
      if (q.k === 'rocket' && q.t % 4 === 0) this.fxAdd('smoke0', q.x - q.vx * 3, q.y, 0, -0.2, 14);
      if (q.x < S.cam - 30 || q.x > S.cam + SW + 30 || q.y > SH + 10 || q.t > 400) { q.gone = 1; continue; }
      if ((q.k === 'shell' || q.k === 'coal') && q.y >= GROUND - 3 && q.vy >= 0) { if (q.k === 'shell') { q.gone = 1; this.boom(q.x, GROUND - 6, 1); } else { q.vy = q.bounce ? 0 : -q.vy * 0.4; q.y = GROUND - 3; q.bounce = 1; if (Math.abs(q.vx) < 0.2) q.gone = 1; } }
      const ph = P.crouch ? 16 : 30;
      if (S.mode === 'play' && !P.drop && Math.abs(q.x - P.x) < (q.k === 'shell' ? 9 : 6) && q.y > P.y - ph && q.y < P.y + 2) {
        q.gone = 1; if (q.k === 'rocket' || q.k === 'shell') this.boom(q.x, q.y, 1); this.hurt();
      }
    }
    S.es = S.es.filter(q => !q.gone);
  },
  breakProp(p) {
    const S = this.S; S.broke[p.id] = 1;
    Chip.sfx('crash'); this.addScore(p.pts || 100, p.x + p.w / 2, p.y - p.h);
    for (let i = 0; i < 9; i++) this.fxAdd('d.' + (p.bits || 'wood') + (i & 3), p.x + p.w * this.R(), p.y - p.h * this.R(), (this.R() - .5) * 4, -1.5 - this.R() * 3, 50, { g: 0.2, spin: 1 });
    if (p.boom) { this.boom(p.x + p.w / 2, p.y - 12, 0); for (const e of S.en) if (Math.abs(e.x - (p.x + p.w / 2)) < 40 && Math.abs(e.y - p.y) < 40) this.hitEnemy(e, 6, p.x); }
    // anything standing on it drops
  },

  /* ---------------- effects ---------------- */
  fxAdd(k, x, y, vx, vy, life, o) { const S = this.S; if (S.fx.length > 140) S.fx.shift(); S.fx.push(Object.assign({ k, x, y, vx, vy, t: 0, life }, o || {})); },
  stepFx() {
    const S = this.S, P = S.P;
    // gulls take off when Nico runs up, or at a shot nearby (only dressing: they never touch play)
    for (const p of this.L.props) if (p.gull && !S.broke[p.id] && Math.abs(P.x - p.x) < 56) {
      S.broke[p.id] = 1; const d = P.x < p.x ? 1 : -1;
      this.fxAdd('gfly' + (p.id & 3), p.x, p.y - 8, d * (1.2 + (p.id % 3) * 0.3), -1.6, 120, { spin: 1, g: -0.012 });
      Chip.sfx('gull');
    }
    for (const f of S.fx) { f.t++; f.x += f.vx; f.y += f.vy; if (f.g) { f.vy += f.g; if (f.y > GROUND + 4 && f.vy > 0) { f.vy *= -0.3; f.vx *= 0.6; f.y = GROUND + 4; } } }
    S.fx = S.fx.filter(f => f.t < f.life);
    for (const p of S.pops) { p.t--; p.y -= 0.4; } S.pops = S.pops.filter(p => p.t > 0);
  },
  boom(x, y, small) {
    const S = this.S;
    this.fxAdd(small ? 'pop' : 'boom', x, y, 0, small ? -0.1 : -0.2, small ? 33 : 54, { anim: small ? 11 : 18, rate: 3 });
    if (!small) { S.shake = Math.max(S.shake, 8); for (let i = 0; i < 6; i++) this.fxAdd('d.metal' + (i & 3), x, y, (this.R() - .5) * 5, -2 - this.R() * 3, 50, { g: 0.2 }); }
    Chip.sfx(small ? 'boom1' : 'boom2');
    // explosions hurt guards nearby
    for (const e of S.en) if (Math.abs(e.x - x) < (small ? 18 : 30) && Math.abs(e.y - 18 - y) < 30 && e.st !== 'fly') this.hitEnemy(e, small ? 3 : 6, x);
  },
  dust(x, y, n) { for (let i = 0; i < n; i++) this.fxAdd('dust', x + (i - n / 2) * 4, y - 3, (i - n / 2) * 0.3, -0.2, 16, { anim: 4, rate: 4 }); },

  /* ---------------- stage clear ---------------- */
  stageClear() {
    const S = this.S; S.mode = 'clear'; S.t = 0; Chip.stop(); Chip.play('clear');
    S.bonus = { arrests: S.arrests * 2000, stolen: S.stolen * 300, life: S.lives * 1000 };
    S.bonusPaid = 0;
  },
  stepClear() {
    const S = this.S; this.stepFx();
    const b = S.bonus, total = b.arrests + b.stolen + b.life;
    if (S.t > 90 && S.bonusPaid < total) { const k = Math.min(total - S.bonusPaid, 500); S.bonusPaid += k; this.addScore(k); if (S.t % 4 === 0) Chip.sfx('count'); }
    if (S.t > 520 || (S.t > 200 && S.bonusPaid >= total && (IN.p('a') || IN.p('st')))) {
      if (S.bonusPaid < total) this.addScore(total - S.bonusPaid);
      // stage 1 is all there is for now: THE END screen, then the score table
      S.mode = 'gameover'; S.fin = 1; S.t = 0; Chip.play('allclear');
    }
  },

  /* ---------------- continue / game over / entry / attract ---------------- */
  stepSelect() {
    const S = this.S;
    if (IN.p('u') || IN.p('l')) { S.sel = (S.sel + 2) % 3; Chip.sfx('move'); }
    if (IN.p('d') || IN.p('r')) { S.sel = (S.sel + 1) % 3; Chip.sfx('move'); }
    if ((IN.p('a') || IN.p('st')) && S.t > 6) { Chip.sfx('select'); this.newGame(['easy', 'normal', 'arcade'][S.sel]); if (this.onStart) this.onStart(); }
  },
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
    const S = this.S, len = S.mode === 'title' ? 660 : 480;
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
      if (m === 'clear') this.drawClear();
    }
    D.use(prev);
  },
  _spr: spr,
  _drawLayers(names, cam) {
    const g = D.g, [l0, l1, l2] = names;
    g.drawImage(LAYERS[l0], 0, 0);
    const far = LAYERS[l1], mid = LAYERS[l2];
    const fx = -Math.round(cam * 0.2) % far.width; g.drawImage(far, fx, 0); g.drawImage(far, fx + far.width, 0);
    const mx = -Math.round(cam * 0.5) % mid.width; g.drawImage(mid, mx, GROUND - mid.height + 6); g.drawImage(mid, mx + mid.width, GROUND - mid.height + 6);
  },
  drawWorld() {
    const S = this.S, L = this.L, g = D.g, cam = Math.round(S.cam);
    const sx = S.shake ? ((S.t & 1) ? 1 : -1) * Math.min(3, S.shake >> 1) : 0, sy = S.shake ? ((S.t & 2) ? 1 : -1) * Math.min(2, S.shake >> 2) : 0;
    g.save(); g.translate(sx, sy);
    this._drawLayers(L.def.layers, cam);
    // back props
    // a prop's frame: animated dressing (gulls, steam, the crane hook, lanterns) cycles on S.t; ph offsets its phase
    const pk = p => p.anim ? p.k + (Math.floor((S.t + (p.ph || 0)) / p.rate) % p.anim) : p.k;
    for (const p of L.props) if (p.z === 0 && !S.broke[p.id] && p.x + p.w > cam - 4 && p.x < cam + SW + 4) spr(pk(p), p.x - cam, p.y);
    // the street (the cobble tile is 128 wide, drawn as two 64 halves so the rail yard can start on any 64)
    for (let x = -(cam % 64); x < SW; x += 64) {
      if (cam + x >= L.def.track) { spr('track', x, GROUND); spr('track', x + 32, GROUND); } else spr('ground' + (Math.floor((cam + x) / 64) & 1), x, GROUND);
    }
    for (const p of L.props) if (p.z === 1 && !S.broke[p.id] && p.x + p.w > cam - 4 && p.x < cam + SW + 4) {
      spr(pk(p), p.x - cam, p.y, false, S['pd' + p.id] && (S.t & 2) && S.t - (p.hitT || 0) < 4 ? { w: 1 } : null);
    }
    if (S.B) this.drawBoss(cam);
    // the guards
    for (const e of S.en) this.drawEnemy(e, cam);
    if (S.mode !== 'clear' || S.t < 400) this.drawNico(cam);
    // shots
    for (const s of S.sh) spr('x.b.' + s.k, s.x - cam, s.y, s.vx < 0);
    for (const q of S.es) spr('x.b.' + q.k, q.x - cam, q.y, q.vx < 0);
    // effects
    for (const f of S.fx) {
      let key = f.k;
      if (f.anim) key = 'x.' + f.k + Math.min(f.anim - 1, Math.floor(f.t / f.rate));
      else if (f.spin) key = 'x.' + f.k.slice(0, -1) + ((f.k.slice(-1) | 0) + (f.t >> 2)) % 4;
      else key = 'x.' + f.k;
      if (f.k.startsWith('flash')) {
        g.save(); g.translate(Math.round(f.x - cam), Math.round(f.y)); g.rotate(f.rot || 0); spr(key, 0, 0); g.restore();
      } else spr(key, f.x - cam, f.y);
    }
    for (const p of L.props) if (p.z === 2 && !S.broke[p.id] && p.x + p.w > cam - 4 && p.x < cam + SW + 4) spr(pk(p), p.x - cam, p.y);
    for (const p of S.pops) D.text(p.n, p.x - cam, p.y, p.c, { a: 'c' });
    g.restore();
  },
  drawNico(cam) {
    const S = this.S, P = S.P, flip = P.dir < 0, x = P.x - cam, y = P.y;
    if (P.inv > 0 && (S.t & 2) && S.mode === 'play') return;
    if (S.mode === 'dying') { const k = S.t < 20 ? 'n.hurt' : S.t < 40 ? 'n.die0' : S.t < 60 && P.y < GROUND ? 'n.die1' : S.t < 80 ? 'n.die2' : 'n.die3'; spr(k, x, y, flip); return; }
    if (S.mode === 'clear') { spr('n.win' + ((S.t >> 4) & 1), x, y, flip); return; }
    if (P.sn) {
      const n = P.sn, fi = n.t < 2 ? 0 : n.t < 4 ? 1 : n.t < 6 ? 2 : n.t < 8 ? 3 : n.t < 12 ? 4 : n.t < 16 ? 5 : 6;
      const f = n.got ? fi : Math.min(fi, 3) - (n.t > 10 ? Math.min(3, (n.t - 10) >> 1) : 0);
      spr('n.sn' + clamp(n.got ? fi : f, 0, 6), x, y, flip);
      return;
    }
    const lk = this.lowerKey(), hip = META['n.lo.' + lk].hip;
    spr('n.lo.' + lk, x, y, flip);
    spr(this.upperKey(), x + hip[0] * P.dir, y + hip[1], flip);
  },
  drawEnemy(e, cam) {
    const S = this.S, flip = e.dir > 0 ? false : true, x = e.x - cam;
    let pose;
    if (e.st === 'fly') pose = e.down ? 'down' + ((e.t >> 3) & 1 && e.t < 40 ? 1 : 0) : 'fly' + Math.min(5, e.t >> 3);
    else if (e.st === 'cuffed') pose = 'cuffed';
    else if (e.st === 'shock') pose = 'shock';
    else if (e.st === 'up') pose = 'up' + ((e.t >> 2) & 1);
    else if (e.st === 'flee') pose = 'shock';
    else if (e.st === 'aim') pose = 'aim';
    else if (e.st === 'fire') pose = e.t < 6 ? 'fire' : 'aim';
    else pose = e.hold || (Math.abs(this.S.P.x - e.x) <= e.want + 10 && e.k !== 'heavy') ? 'aim' : 'walk' + ((e.t >> 3) % 6);
    const key = 'e.' + e.k + '.' + pose;
    if (e.down && e.t > 50 && (e.t & 2)) return;
    spr(key, x, e.y + (e.st === 'flee' ? -((e.t >> 2) & 1) * 2 : 0), flip, e.hit && ((S.t >> 1) & 1) ? { w: 1 } : null);
    if (e.st === 'aim' && (e.t >> 2) & 1) {   // the tell: a glint at the muzzle before he fires
      const m = META['e.' + e.k + '.fire'] && META['e.' + e.k + '.fire'].mz; if (m) spr('x.spark1', x + m[0] * e.dir, e.y + m[1]);
    }
    if (e.st === 'cuffed') spr('x.cuffs', x - e.dir * 4, e.y - 18);
    if (e.st === 'up' && e.t > 110 && (e.t & 4)) D.text('!', x + 6, e.y - 54, '#ff6a5a');
  },
  drawHud() {
    const S = this.S, P = S.P;
    D.text('1UP', 8, 4, '#ff6a8a'); D.text(D.num(S.score, 7), 36, 4, '#ffffff');
    D.text('HI', 140, 4, '#ff6a8a'); D.text(D.num(Math.max(S.score, this.hi()), 7), 160, 4, '#ffffff');
    for (let i = 0; i < Math.min(S.lives - 1, 5); i++) spr('n.icon', 300 - i * 13, 14);
    // the weapon plate
    const W = WPN[P.wpn];
    D.rect(6, 222, 108, 13, 'rgba(20,10,30,0.72)'); D.frame(6, 222, 108, 13, '#c89a40');
    D.text(W.name, 10, 225, P.wpn === 'pistol' ? '#c8c4d8' : '#ffd23f', { sh: false });
    D.text(P.ammo < 0 ? '--' : String(P.ammo), 110, 225, '#ffffff', { a: 'r', sh: false });
    // arrests
    D.rect(232, 222, 82, 13, 'rgba(20,10,30,0.72)'); D.frame(232, 222, 82, 13, '#7ef0ff');
    spr('x.cuffs', 244, 228); D.text('x' + S.arrests, 256, 225, '#7ef0ff', { sh: false });
    if (S.chain > 1) D.text('CHAIN ' + S.chain, 312, 225, '#ffd23f', { a: 'r', sh: false });
    if (P.hp > 1 || S.gm === 'easy') for (let i = 0; i < P.hp; i++) D.rect(122 + i * 9, 225, 7, 7, '#ff4a6a');
  },
  snapshot() { return JSON.parse(JSON.stringify(this.S)); },
  restore(S) { this.S = S; this.L = this.makeLevel(this.def()); S.mode = 'play'; S.t = 0; },
  canSave() { const m = this.S && this.S.mode; return !this.S.B && !this.S.lock && m === 'play'; },
  playing() { const m = this.S && this.S.mode; return !!m && !['title', 'cast', 'scores'].includes(m); },
};
window.HandsupGame = G;
BB.add(G);
})();
