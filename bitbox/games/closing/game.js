/* CLOSING TIME — BITBOX YOKO (320×240) one-screen bar brawl. claude/bitbox-closing-spec.md is the spec.
   It is a minute to midnight at THE RUSTY ANCHOR and Belle, the young bouncer, has to empty the bar before the clock
   strikes twelve. Knocking customers down is not the job: picking them up and throwing them OUT is. A thrown customer
   flies along his lane and bowls over anyone in the way; every one that leaves through the swing doors in one throw
   counts up the CHAIN. Under the back window, ↑ + throw puts him through the glass (WINDOW, double points).
   A: grab (in front of a customer) / throw (facing way). B: shove — staggers and dazes; the BIG LUG can only be lifted
   once he is dazed. Belle takes three hits (EASY five); the clock running out costs a life too.
   This title draws with its own palette (PNG sheets from tools/closing/build.py, art.js), not BB.PAL.
   State S is plain JSON (seeded RNG). */
(function () {
'use strict';
const { D, IN, rng } = BB;
const ART = window.ClosingArt, ROUNDS = window.ClosingRounds;
const SW = 320, SH = 240;
const RECKEY = 'closing';
const TOP = 160, BOT = 222;          // where feet can be (the floor's depth band)
const OUTX = 4, RIGHTX = 314;        // the swing doors at the left; the far wall
const [WX, WY, WW, WH] = ART.win;
const LANE = 9;                       // how close in depth two people must be to touch
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ---------------- the sheets: loaded once, a mirrored copy and a white copy (hit flash) ---------------- */
const SHEETS = {}, LAYERS = {};
let loaded = 0, needed = 0;
const base = 'games/closing/art/', AV = '?v=1';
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
function spr(key, x, y, flip, o) {
  const f = FR[key]; if (!f) return; const sh = SHEETS[f[0]]; if (!sh) return;
  const g = D.g, [, sx, sy, w, h, ax, ay] = f;
  const wh = o && o.w;
  if (o && o.a != null) g.globalAlpha = o.a;
  if (!flip) g.drawImage(wh ? sh.w : sh.n, sx, sy, w, h, Math.round(x - ax), Math.round(y - ay), w, h);
  else g.drawImage(wh ? sh.wf : sh.f, sh.W - sx - w, sy, w, h, Math.round(x - (w - ax)), Math.round(y - ay), w, h);
  if (o && o.a != null) g.globalAlpha = 1;
}

/* ---------------- the customers ---------------- */
const KIND = {
  sot: { pts: 100, spd: 0.45, hp: 0, name: 'SOT' },
  rowdy: { pts: 200, spd: 0.7, hp: 0, name: 'ROWDY' },
  slinger: { pts: 300, spd: 0.6, hp: 0, name: 'SLINGER' },
  lug: { pts: 500, spd: 0.4, hp: 2, name: 'BIG LUG' },
};
const HEARTS = 3, HEARTS_EASY = 5;

const G = {
  id: 'closing', name: 'CLOSING TIME', screen: 'yoko', w: SW, h: SH, color: '#ff5a9a',
  music: window.ClosingMusic,
  resumeSong(S) { return S && S.hurry ? 'hurry' : 'st1'; },
  saveLabel(S) { return 'ROUND ' + (S.round + 1); },
  padLabels: { a: 'ctGrab', b: 'ctShove' },
  howKeys(touch) {
    return touch ? [['✚', 'ctMove'], ['A', 'ctGrabK'], ['↑ + A', 'ctWinK'], ['B', 'ctShoveK']]
      : [['← → ↑ ↓', 'ctMove'], ['Z / Space', 'ctGrabK'], ['↑ + Z', 'ctWinK'], ['X / Shift', 'ctShoveK']];
  },
  i18n: window.ClosingI18n || {},
  logoAt: [160, 62],
  glow: 0.8,
  S: null,
  boot() { this.S = this.attractState(); },
  def() { return ROUNDS[Math.min(ROUNDS.length - 1, this.S.round || 0)]; },
  attractState() { return { mode: 'title', t: 0 }; },
  boardKey(gm) { return gm === 'arcade' ? RECKEY + '-arcade' : gm === 'easy' ? RECKEY + '-easy' : RECKEY; },
  scores(gm) { if (gm == null) gm = this.S && this.S.gm || 'normal'; const r = BB.load(); return (r.scores && r.scores[this.boardKey(gm)]) || [{ n: 'BEL', s: 60000 }, { n: 'MOE', s: 45000 }, { n: 'LUG', s: 35000 }, { n: 'SOT', s: 28000 }, { n: 'MUG', s: 22000 }, { n: 'ALE', s: 16000 }, { n: 'RUM', s: 12000 }, { n: 'OUT', s: 8000 }, { n: 'BIT', s: 5000 }, { n: 'BOX', s: 2000 }]; },
  hi(gm) { return this.scores(gm)[0].s; },
  contStock() { const r = BB.load(), n = (r.plays && r.plays[RECKEY]) || 0; return Math.min(3, 1 + Math.floor(n / 3)); },
  selectMode() { const r = BB.load(), g = r.gm && r.gm[RECKEY]; this.S = { mode: 'select', t: 0, sel: g === 'easy' ? 0 : g === 'arcade' ? 2 : 1 }; },
  // the DEBUG MENU (js/debug.js, F3 in a build still being made): any round
  dbg: {
    stages() { return ROUNDS.map(r => r.name + ' ' + (r.sub || '')); }, modes: ['easy', 'normal', 'arcade'],
    cur(S) { return S.round || 0; },
    jump(i) { this.S.round = i; this.loadRound(); },
  },
  newGame(gm) {
    gm = gm === 'arcade' || gm === 'easy' ? gm : 'normal';
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    this.S = { mode: 'intro', t: 0, round: 0, score: 0, lives: 3, nextLife: 30000, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm,
      cont: gm === 'arcade' ? 0 : gm === 'easy' ? 3 : this.contStock(), conts: 0 };
    BB.dipRun(this.S, this.id);   // the operator's DIP settings (core.js)
    this.loadRound();
  },
  R() { return rng(this.S); },
  // the game's pace: the operator's rank (BB.rk) and ARCADE make the customers quicker and the clock shorter
  pace(k) { const S = this.S; return BB.rk(S, k) * (S.gm === 'arcade' ? 1.25 : S.gm === 'easy' ? 0.85 : 1); },
  loadRound() {
    const S = this.S, def = this.def();
    S.cu = []; S.nid = 1; S.q = def.queue.slice(); S.qt = 120; S.outs = 0; S.total = def.start.length + def.queue.length;
    S.fx = []; S.pops = []; S.mugs = []; S.grp = {}; S.best = 0; S.shake = 0; S.win = 0; S.hurry = 0;
    S.tables = [{ x: 112, y: 188, b: 0 }, { x: 214, y: 208, b: 0 }];
    S.clock = Math.round(def.time * 60 / this.pace(0.06)); S.clock0 = S.clock; S.dmg = 0;
    for (const [k, x, y] of def.start) this.addCust(k, x, y, 'idle');
    this.resetBelle(true);
    S.mode = 'intro'; S.t = 0; Chip.stop(); Chip.play('start'); Chip.sfx('bell');
  },
  resetBelle(fresh) {
    const S = this.S;
    S.P = { x: fresh ? 40 : 60, y: 192, dir: 1, st: 'free', t: 0, hold: 0, inv: fresh ? 0 : 120, hp: S.gm === 'easy' ? HEARTS_EASY : HEARTS, walk: 0, cd: 0 };
  },
  addCust(k, x, y, st) {
    const S = this.S, R = this.R();
    const c = { id: S.nid++, k, x, y, z: 0, vx: 0, vy: 0, vz: 0, st: st || 'idle', t: Math.floor(R * 60), dir: R < 0.5 ? -1 : 1, walk: 0, cd: 60 + Math.floor(R * 90), stun: 0, tx: x, ty: y, g: 0, spin: 0, angry: 0 };
    S.cu.push(c); return c;
  },
  addScore(n, x, y, c) {
    const S = this.S; S.score += n; if (x != null) S.pops.push({ x, y, t: 50, n: String(n), c: c || '#fff6c0' });
    if (S.score >= S.nextLife * BB.ext(S)) { S.lives++; S.nextLife += 50000; Chip.sfx('oneup'); S.pops.push({ x: S.P.x, y: S.P.y - 54, t: 80, n: '1UP!', c: '#7ef0a0' }); }
  },
  live(p) { return !!p && p.t > 0 && this.S.pops.indexOf(p) >= 0; },   // a popup still on screen (one kept across a saved game is a copy, so not)
  pop(x, y, n, c, t) { this.S.pops.push({ x, y, t: t || 50, n, c: c || '#fff6c0' }); },
  fx(k, x, y, o) { this.S.fx.push(Object.assign({ k, x, y, t: 0, vx: 0, vy: 0 }, o || {})); },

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
    if (S.mode === 'intro') { this.stepCusts(true); if (S.t > 200 || (S.t > 50 && (IN.p('a') || IN.p('st')))) { S.mode = 'play'; S.t = 0; Chip.play('st1'); } return; }
    if (S.mode === 'clear') return this.stepClear();
    if (S.mode === 'dying') { this.stepDying(); this.stepCusts(); this.stepFx(); return; }
    // play
    this.stepBelle();
    this.stepCusts();
    this.stepMugs();
    this.stepFx();
    this.spawn();
    if (S.clock > 0) S.clock--;
    if (S.clock === 15 * 60 && !S.hurry) { S.hurry = 1; Chip.play('hurry'); this.pop(160, 90, 'HURRY!', '#ff6a8a', 90); }
    if (S.clock <= 0) this.timeUp();
    if (S.outs >= S.total && !S.cu.some(c => c.st === 'fly')) this.roundClear();
  },
  spawn() {
    const S = this.S, def = this.def();
    if (!S.q.length) return;
    const on = S.cu.filter(c => c.st !== 'out').length;
    if (--S.qt > 0 || on >= def.cap) return;
    S.qt = Math.round(def.every / this.pace(0.08));
    const k = S.q.shift();
    const c = this.addCust(k, ART.backdoor[0] + 15, TOP, 'enter'); c.t = 0; c.dir = -1;
    S.door2 = 40; Chip.sfx('creak');
  },

  /* ---------------- Belle ---------------- */
  stepBelle() {
    const S = this.S, P = S.P;
    P.t++; if (P.inv > 0) P.inv--; if (P.cd > 0) P.cd--;
    const held = P.hold ? S.cu.find(c => c.id === P.hold) : null;
    if (P.st === 'hurt') { P.x = clamp(P.x - P.dir * 1.2 * Math.max(0, 1 - P.t / 14), 10, RIGHTX); if (P.t > 22) { P.st = 'free'; P.t = 0; } return; }
    if (P.st === 'grab') {   // reaching: the customer does a double take, then up he goes
      if (P.t >= 8) { P.st = 'lift'; P.t = 0; }
      return;
    }
    if (P.st === 'lift') { if (P.t >= 10) { P.st = 'carry'; P.t = 0; if (held) held.st = 'held'; } return; }
    if (P.st === 'throw') { if (P.t === 5 && held) this.release(held); if (P.t >= 16) { P.st = 'free'; P.t = 0; } return; }
    if (P.st === 'shove') {
      if (P.t < 8) P.x = clamp(P.x + P.dir * 2.2, 10, RIGHTX);
      if (P.t >= 3 && P.t <= 9) for (const c of S.cu) {
        if (c.hitBy === P.sid || !this.touchable(c)) continue;
        const dx = (c.x - P.x) * P.dir;
        if (dx > 0 && dx < 24 && Math.abs(c.y - P.y) < LANE + 2) { c.hitBy = P.sid; this.shoved(c, P.dir); }
      }
      if (P.t >= 18) { P.st = 'free'; P.t = 0; }
      return;
    }
    // free or carrying: walk
    const carry = P.st === 'carry';
    const sx = carry ? (held && held.k === 'lug' ? 0.7 : 0.95) : 1.35, sy = carry ? 0.6 : 0.9;
    let mx = 0, my = 0;
    if (IN.h('l')) mx = -1; else if (IN.h('r')) mx = 1;
    if (IN.h('u')) my = -1; else if (IN.h('d')) my = 1;
    if (mx) P.dir = mx;
    P.x = clamp(P.x + mx * sx, 12, RIGHTX - 4); P.y = clamp(P.y + my * sy, TOP, BOT);
    P.walk = mx || my ? P.walk + 1 : 0;
    if (carry && held) {
      held.x = P.x; held.y = P.y; held.z = 44 + ((P.t >> 3) & 1);
      held.struggle = (held.struggle || 0) + (held.k === 'rowdy' || held.k === 'lug' ? 1 : 0);
      const limit = Math.round((held.k === 'lug' ? 200 : 300) / this.pace(0.1));
      if (held.struggle > limit) { this.dropHeld(held, true); return; }
      if (IN.p('a')) { P.st = 'throw'; P.t = 0; P.up = IN.h('u') && this.underWindow(); Chip.sfx('heave'); }
      return;
    }
    if (IN.p('a')) {
      const c = this.grabTarget();
      if (c) {
        if (c.k === 'lug' && c.st !== 'dazed') { this.pop(c.x, c.y - 56, 'TOO HEAVY!', '#ffb03a'); Chip.sfx('ugh'); P.st = 'hurt'; P.t = 8; c.angry = 1; return; }
        P.st = 'grab'; P.t = 0; P.hold = c.id; c.st = 'shock'; c.t = 0; c.dir = -P.dir; c.struggle = 0; c.stars = 0; Chip.sfx('grab');
      } else { P.st = 'shove'; P.t = 6; P.sid = (P.sid || 0) + 1; Chip.sfx('whiff'); }
      return;
    }
    if (IN.p('b') && P.cd <= 0) { P.st = 'shove'; P.t = 0; P.sid = (P.sid || 0) + 1; P.cd = 10; Chip.sfx('shove'); }
  },
  underWindow() { const P = this.S.P; return P.y <= TOP + 10 && P.x > WX - 10 && P.x < WX + WW + 10; },
  touchable(c) { return c.st !== 'out' && c.st !== 'fly' && c.st !== 'held' && c.st !== 'shock' && c.st !== 'enter' && c.st !== 'win' && c.z === 0; },
  grabTarget() {
    const S = this.S, P = S.P; let best = null, bd = 1e9;
    for (const c of S.cu) {
      if (!this.touchable(c) && c.st !== 'enter') continue;
      if (c.st === 'enter' && c.t < 30) continue;
      const dx = (c.x - P.x) * P.dir, dy = Math.abs(c.y - P.y);
      if (dx < -4 || dx > 26 || dy > LANE) continue;
      const d = Math.abs(dx) + dy * 2; if (d < bd) { bd = d; best = c; }
    }
    return best;
  },
  shoved(c, dir) {
    const S = this.S;
    c.vx = dir * 2.6; c.dir = -dir; c.t = 0; Chip.sfx('thump');
    this.fx('bang', c.x - dir * 4, c.y - 26, { s: 1 });
    if (c.k === 'lug') { c.stun++; if (c.stun < KIND.lug.hp) { c.st = 'stagger'; this.pop(c.x, c.y - 56, 'HNNGH', '#ffb03a', 30); return; } }
    c.st = 'hit';
  },
  release(c) {
    const S = this.S, P = S.P;
    const g = (S.gid = (S.gid || 0) + 1); S.grp[g] = { n: 0 };
    P.hold = 0; c.g = g; c.struggle = 0;
    if (P.up) {   // through the back window
      c.st = 'fly'; c.win = 1; c.t = 0; c.sx = c.x; c.sy = c.y; c.z = 44; c.vx = 0; c.vz = 0;
      Chip.sfx('throw'); return;
    }
    c.st = 'fly'; c.t = 0; c.z = 40; c.vz = 0.9; c.vx = P.dir * (c.k === 'lug' ? 5.0 : 6.0); c.dir = P.dir;
    Chip.sfx('throw');
  },
  dropHeld(c, broke) {
    const S = this.S, P = S.P;
    P.hold = 0; P.st = 'free'; P.t = 0;
    c.st = broke ? 'land' : 'down'; c.t = 0; c.z = 30; c.vz = 0.5; c.vx = -P.dir * 0.8; c.struggle = 0;
    if (broke) { this.pop(c.x, c.y - 60, 'LET GO!', '#ff6a8a', 40); c.angry = 1; Chip.sfx('ugh'); }
  },
  hurtBelle(from) {
    const S = this.S, P = S.P;
    if (P.inv > 0 || S.mode !== 'play' || P.st === 'hurt') return false;
    if (P.hold) { const h = S.cu.find(c => c.id === P.hold); if (h) this.dropHeld(h, false); }
    P.hp--; S.dmg++; P.inv = 80; S.shake = 6;
    if (from != null) P.dir = from > P.x ? 1 : -1;
    this.fx('bang', P.x, P.y - 30, { s: 1 });
    if (P.hp <= 0) { this.die(); return true; }
    P.st = 'hurt'; P.t = 0; Chip.sfx('ouch'); return true;
  },
  die() {
    const S = this.S, P = S.P;
    S.mode = 'dying'; S.t = 0; P.st = 'ko'; P.t = 0; P.hold = 0; Chip.stop(); Chip.sfx('ko'); S.shake = 10;
  },
  timeUp() {
    const S = this.S;
    this.pop(160, 100, 'TIME UP!', '#ff6a8a', 120);
    S.timeUp = 1; this.die();
  },
  stepDying() {
    const S = this.S, P = S.P;
    P.t++;
    if (S.t === 40) Chip.play('miss');
    if (S.t > 150) {
      S.lives--;
      if (S.lives <= 0) {
        if (S.cont > 0) { S.mode = 'continue'; S.t = 0; S.cs = 0; Chip.play('cont'); }
        else { S.mode = 'gameover'; S.t = 0; Chip.play('over'); }
        return;
      }
      this.afterMiss();
    }
  },
  afterMiss() {
    const S = this.S;
    if (S.timeUp) { S.clock = Math.round(S.clock0 * 0.5); S.timeUp = 0; S.hurry = 0; this.pop(160, 100, 'OVERTIME!', '#ffd23f', 100); }
    this.resetBelle(false); S.mode = 'play'; S.t = 0; Chip.play(this.resumeSong(S));
    // the ones still flying land; nobody stays held
    for (const c of S.cu) if (c.st === 'held' || c.st === 'shock') { c.st = 'down'; c.t = 0; c.z = 0; }
  },

  /* ---------------- the customers ---------------- */
  stepCusts(frozen) {
    const S = this.S, P = S.P, R = () => this.R();
    for (const c of S.cu) {
      c.t++;
      if (c.st === 'out') continue;
      if (c.st === 'fly') { this.stepFly(c); continue; }
      if (c.st === 'held') continue;
      if (c.st === 'shock') { const h = P.hold === c.id; if (!h && P.st !== 'grab' && P.st !== 'lift') { c.st = 'idle'; } else { c.x = P.x + P.dir * (P.st === 'lift' ? 2 : 14); c.y = P.y; if (P.st === 'lift') c.z = Math.min(44, P.t * 4.4); } continue; }
      if (c.st === 'land' || c.st === 'down') {   // falling back to the floor, a bounce, a slide
        if (c.z > 0 || c.vz) { c.vz -= 0.18; c.z += c.vz; c.x = clamp(c.x + c.vx, OUTX + 6, RIGHTX); if (c.z <= 0) { c.z = 0; c.vz = 0; c.vx *= 0.5; Chip.sfx('thud'); this.fx('dust', c.x, c.y); } }
        else { c.x = clamp(c.x + c.vx, OUTX + 6, RIGHTX); c.vx *= 0.85; }
        if (c.x <= OUTX + 6 && c.vx < -0.8 && c.k !== 'lug') { this.goOut(c, 'door'); continue; }   // skidded out of the door
        if (c.st === 'land' && c.z === 0 && c.t > 12) { c.st = 'idle'; c.t = 0; }
        if (c.st === 'down' && c.t > 50 && c.z === 0) { c.st = 'dazed'; c.t = 0; }
        continue;
      }
      if (c.st === 'hit' || c.st === 'stagger') {
        c.x = clamp(c.x + c.vx, OUTX + 8, RIGHTX); c.vx *= 0.86;
        if (c.x <= OUTX + 8 && c.vx < -0.5 && c.st === 'hit' && c.k !== 'lug') { this.goOut(c, null); continue; }   // shoved straight out the door
        if (c.t > 18) { if (c.st === 'hit') { c.st = 'dazed'; c.t = 0; } else { c.st = 'walk'; c.t = 0; } }
        continue;
      }
      if (c.st === 'dazed') { if (c.t > Math.round(150 / this.pace(0.1))) { c.st = 'walk'; c.t = 0; c.angry = 1; if (c.k === 'lug') c.stun = 0; } continue; }
      if (c.st === 'enter') {   // out of the back room and down onto the floor
        if (c.t < 30) continue;
        c.y += 0.6; c.walk++; if (c.y >= TOP + 12) { c.st = 'walk'; c.t = 0; }
        continue;
      }
      if (frozen) continue;
      const K = KIND[c.k], sp = K.spd * this.pace(0.08);
      const dx = P.x - c.x, dy = P.y - c.y, adx = Math.abs(dx);
      if (c.cd > 0) c.cd--;
      // attacks in progress
      if (c.st === 'wind') {
        c.dir = dx > 0 ? 1 : -1;
        if (c.t >= Math.round((c.k === 'lug' ? 34 : c.k === 'slinger' ? 30 : 24) / this.pace(0.08))) {
          c.st = 'swing'; c.t = 0;
          if (c.k === 'slinger') { S.mugs.push({ x: c.x + c.dir * 10, y: c.y, z: 30, vx: c.dir * 2.6 * this.pace(0.06), vz: 0.6, t: 0, by: c.id }); Chip.sfx('toss'); }
          else Chip.sfx('swing');
        }
        continue;
      }
      if (c.st === 'swing') {
        if (c.k !== 'slinger' && c.t === 2) {
          const ddx = (P.x - c.x) * c.dir;
          if (ddx > 2 && ddx < (c.k === 'lug' ? 30 : 26) && Math.abs(P.y - c.y) < LANE) {
            if (this.hurtBelle(c.x) && c.k === 'lug') P.x = clamp(P.x + c.dir * 10, 12, RIGHTX);
          }
        }
        if (c.t > 16) { c.st = 'walk'; c.t = 0; c.cd = Math.round((c.k === 'slinger' ? 110 : 80) / this.pace(0.1)); }
        continue;
      }
      // walking about
      if (c.st === 'idle' && c.t > 60 + (c.id * 37) % 90) { c.st = 'walk'; c.t = 0; }
      let gx = c.tx, gy = c.ty;
      const busy = P.st !== 'ko';
      if (c.k === 'rowdy' || (c.k === 'lug') || (c.angry && c.k !== 'sot' && c.k !== 'slinger')) {
        if (busy && (adx < 120 || c.angry)) { gx = P.x - Math.sign(dx || 1) * 18; gy = P.y; }
        if (busy && adx < 26 && adx > 8 && Math.abs(dy) < LANE - 2 && c.cd <= 0 && P.inv <= 0 && S.mode === 'play') { c.st = 'wind'; c.t = 0; continue; }
      } else if (c.k === 'slinger') {
        const want = P.x > 160 ? P.x - 100 : P.x + 100;
        gx = clamp(want, 30, RIGHTX - 10); gy = P.y;
        if (busy && Math.abs(dy) < 5 && adx > 50 && c.cd <= 0 && S.mode === 'play') { c.st = 'wind'; c.t = 0; c.dir = dx > 0 ? 1 : -1; continue; }
      }
      if (c.k === 'sot' || (c.k === 'slinger' && !busy)) {
        if (c.st === 'walk' && (Math.abs(c.x - c.tx) < 3 && Math.abs(c.y - c.ty) < 3 || c.t > 400)) { c.st = 'idle'; c.t = 0; c.tx = clamp(40 + R() * 260, 30, RIGHTX - 10); c.ty = TOP + R() * (BOT - TOP); }
        gx = c.tx; gy = c.ty;
      }
      if (c.st !== 'walk') continue;
      const mx = gx - c.x, my = gy - c.y;
      const sway = c.k === 'sot' ? Math.sin(c.t / 18 + c.id) * 0.35 : 0;
      if (Math.abs(mx) > 1) { c.x += Math.sign(mx) * Math.min(sp, Math.abs(mx)); c.dir = Math.sign(mx); }
      if (Math.abs(my) > 1) c.y += Math.sign(my) * Math.min(sp * 0.7, Math.abs(my));
      c.y = clamp(c.y + sway, TOP, BOT); c.x = clamp(c.x, OUTX + 14, RIGHTX - 4);
      if (Math.abs(mx) > 1 || Math.abs(my) > 1) c.walk++;
      if (c.k !== 'sot' && c.k !== 'slinger' && adx < 40) c.dir = dx > 0 ? 1 : -1;
    }
  },
  stepFly(c) {
    const S = this.S;
    c.spin++;
    if (c.win) {   // up and through the glass
      const k = Math.min(1, c.t / 22), tx = WX + WW / 2, ty = WY + WH / 2 + 18;
      c.x = c.sx + (tx - c.sx) * k; c.z = 44 + (c.sy - ty - 44) * k;
      if (c.t === 22) {
        S.winBroke = 1; Chip.sfx('glass'); S.shake = 6;
        for (let i = 0; i < 10; i++) this.fx('shard', tx + (this.R() - 0.5) * WW, ty - 18 + (this.R() - 0.5) * WH, { vx: (this.R() - 0.5) * 3, vy: -1 - this.R() * 2, z: 1 });
        this.goOut(c, 'win');
      }
      return;
    }
    c.x += c.vx; c.vz -= 0.075; c.z += c.vz;
    // bowling: anyone in the lane goes too
    // (only a body still going at speed knocks anyone, and nobody is knocked twice by one throw: no endless pile-up)
    if (Math.abs(c.vx) >= 2) for (const o of S.cu) {
      if (o === c || o.g === c.g || !this.touchable(o) && o.st !== 'enter') continue;
      if (Math.abs(o.x - c.x) < 13 && Math.abs(o.y - c.y) < LANE + 1 && c.z < 52) {
        if (o.k === 'lug' && c.k !== 'lug' && o.st !== 'dazed') {   // the big lug stops a flying body dead (and is dazed by it); the body drops back
          o.st = 'dazed'; o.t = 0; o.stun = KIND.lug.hp; c.vx = -Math.sign(c.vx) * 1.2; c.vz = Math.min(c.vz, 0); this.fx('bang', o.x, o.y - 30); Chip.sfx('thump'); this.pop(o.x, o.y - 56, 'OOF', '#ffb03a', 30);
          break;
        }
        // bowled: he goes with the body at its speed, so a chain carries on to the door
        o.st = 'fly'; o.g = c.g; o.t = 0; o.z = 14; o.vz = 1.8; o.vx = c.vx; o.dir = Math.sign(c.vx); o.win = 0;
        this.fx('bang', (o.x + c.x) / 2, o.y - 26); Chip.sfx('bowl'); S.shake = 3;
        const gr = S.grp[c.g] || (S.grp[c.g] = { n: 0 });
        gr.hits = (gr.hits || 0) + 1;
        // one running "+N" for the whole throw instead of a "50" per body
        this.addScore(50);
        if (this.live(gr.bp)) { gr.bp.n = '+' + gr.hits * 50; gr.bp.x = o.x; gr.bp.y = o.y - 50; gr.bp.t = 50; }
        else { gr.bp = { x: o.x, y: o.y - 50, t: 50, n: '+50', c: '#c8e0ff' }; S.pops.push(gr.bp); }
      }
    }
    for (const tb of S.tables) {
      if (!tb.b && Math.abs(tb.x - c.x) < 18 && Math.abs(tb.y - c.y) < 12 && c.z < 26) {
        tb.b = 1; c.vx *= 0.9; Chip.sfx('crash'); this.addScore(100, tb.x, tb.y - 30, '#ffd23f');
        for (let i = 0; i < 6; i++) this.fx('splinter', tb.x, tb.y - 12, { vx: (this.R() - 0.5) * 4 + c.vx * 0.3, vy: -1.5 - this.R() * 2, z: 1, r: i });
      }
    }
    if (c.x <= OUTX) { this.goOut(c, 'door'); return; }
    if (c.x >= RIGHTX) {   // the far wall: a slam, he slides down it
      c.x = RIGHTX - 2; c.st = 'down'; c.t = 0; c.vx = -0.6; c.vz = 0; S.shake = 5; Chip.sfx('slam');
      this.fx('bang', RIGHTX - 4, c.y - c.z - 8); this.addScore(50, c.x - 10, c.y - 50); return;
    }
    if (c.z <= 0) {   // landed short: he skids on his back
      c.z = 0; c.vz = 0; c.st = 'down'; c.t = 0; c.vx *= 0.55; this.fx('dust', c.x, c.y); Chip.sfx('thud');
    }
  },
  goOut(c, how) {
    const S = this.S;
    c.st = 'out'; c.t = 0; S.outs++;
    const g = S.grp[c.g] || (S.grp[c.g] = { n: 0 });
    g.n++; S.best = Math.max(S.best, g.n);
    const mul = how === 'win' ? 2 : 1;
    const pts = KIND[c.k].pts * g.n * mul;
    const y = how === 'win' ? WY + WH / 2 : c.y - 40;
    const x = how === 'win' ? WX + WW / 2 : 30;
    this.addScore(pts);
    // one set of popups per throw: a chain updates its own total and count instead of stacking new ones
    g.pts = (g.pts || 0) + pts;
    if (this.live(g.op) && this.live(g.ow)) { g.op.n = String(g.pts); g.op.t = 50; g.ow.t = 60; }
    else {
      g.op = { x, y: y + 12, t: 50, n: String(g.pts), c: '#fff6c0' }; S.pops.push(g.op);
      g.ow = { x, y: y - 4, t: 60, n: how === 'win' ? 'WINDOW!' : 'OUT!', c: how === 'win' ? '#5af0e0' : '#ff5a9a' }; S.pops.push(g.ow);
    }
    if (g.n > 1) {
      if (this.live(g.cp)) { g.cp.n = 'X' + g.n + ' CHAIN'; g.cp.t = 70; }
      else { g.cp = { x: g.op.x + 4, y: g.ow.y - 12, t: 70, n: 'X' + g.n + ' CHAIN', c: '#ffd23f' }; S.pops.push(g.cp); }
    }
    if (how !== 'win') { S.doorT = 30; this.fx('dust', 10, c.y); Chip.sfx('out'); }
    S.moCheer = 50;
  },
  stepMugs() {
    const S = this.S, P = S.P;
    for (const m of S.mugs) {
      m.t++; m.x += m.vx; m.vz -= 0.03; m.z += m.vz;
      if (Math.abs(m.x - P.x) < 9 && Math.abs(m.y - P.y) < LANE && m.z > 6 && m.z < 44) {
        if (P.st === 'shove' && Math.sign(m.vx) === -P.dir) { m.vx = -m.vx * 1.2; m.vz = 0.8; m.back = 1; this.addScore(100, P.x, P.y - 54, '#c8e0ff'); Chip.sfx('clink'); continue; }
        if (!m.back && this.hurtBelle(m.x)) { m.dead = 1; this.fx('shard', m.x, m.y - m.z, { vx: -m.vx * 0.3, vy: -1, z: 1 }); Chip.sfx('glass'); continue; }
      }
      if (m.back) for (const c of S.cu) if (this.touchable(c) && Math.abs(c.x - m.x) < 9 && Math.abs(c.y - m.y) < LANE) { this.shoved(c, Math.sign(m.vx)); m.dead = 1; break; }
      if (m.z <= 0 || m.x < -10 || m.x > SW + 10) { m.dead = 1; if (m.z <= 0) { Chip.sfx('clink'); for (let i = 0; i < 3; i++) this.fx('shard', m.x, m.y - 2, { vx: (this.R() - 0.5) * 2, vy: -1 - this.R(), z: 1 }); } }
    }
    S.mugs = S.mugs.filter(m => !m.dead);
  },
  stepFx() {
    const S = this.S;
    for (const f of S.fx) { f.t++; if (f.z) { f.x += f.vx; f.y += f.vy; f.vy += 0.18; } }
    S.fx = S.fx.filter(f => f.t < (f.k === 'bang' ? 9 : f.k === 'dust' ? 16 : 40));
    for (const p of S.pops) p.t--;
    S.pops = S.pops.filter(p => p.t > 0);
    if (S.shake > 0) S.shake--;
    if (S.doorT > 0) S.doorT--;
    if (S.door2 > 0) S.door2--;
    if (S.moCheer > 0) S.moCheer--;
  },

  /* ---------------- round clear ---------------- */
  roundClear() {
    const S = this.S, P = S.P;
    S.mode = 'clear'; S.t = 0; Chip.stop(); Chip.play('clear');
    if (P.hold) P.hold = 0;
    const secs = Math.ceil(S.clock / 60);
    S.bonus = { time: secs * 100, chain: S.best > 1 ? S.best * 1000 : 0, clean: S.dmg === 0 ? 5000 : 0 };
    S.bonusPaid = 0;
  },
  stepClear() {
    const S = this.S; this.stepFx();
    const b = S.bonus, total = b.time + b.chain + b.clean;
    if (S.t > 120 && S.bonusPaid < total) { const k = Math.min(total - S.bonusPaid, 200); S.bonusPaid += k; this.addScore(k); if (S.t % 4 === 0) Chip.sfx('count'); }
    if (S.t > 600 || (S.t > 240 && S.bonusPaid >= total && (IN.p('a') || IN.p('st')))) {
      if (S.bonusPaid < total) this.addScore(total - S.bonusPaid);
      if (S.round + 1 >= ROUNDS.length) { S.mode = 'gameover'; S.fin = 1; S.t = 0; Chip.play('allclear'); return; }
      S.round++; this.loadRound();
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
      if (S.cs === 0) {
        S.cont--; S.conts++; S.lives = S.lv0 || 3; S.score = 0; S.nextLife = 30000; Chip.sfx('coin'); this.afterMiss(); return;
      }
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
    if (S.t > len) { S.mode = S.mode === 'title' ? 'cast' : S.mode === 'cast' ? 'scores' : 'title'; S.t = 0; if (S.mode === 'scores') S.board = ['normal', 'arcade', 'easy'][(this.boardTurn = (this.boardTurn || 0) + 1) % 3]; }
  },

  /* ================= draw ================= */
  draw(ctx) {
    const prev = D.use(ctx), S = this.S;
    if (!ready()) { D.rect(0, 0, SW, SH, '#000'); D.text('LOADING', 160, 116, '#fff', { a: 'c' }); D.use(prev); return; }
    const m = S.mode;
    if (m === 'title' || m === 'cast' || m === 'scores') this.drawAttract();
    else if (m === 'select') this.drawSelect();
    else if (m === 'entry') this.drawEntry();
    else if (m === 'continue') this.drawContinue();
    else if (m === 'gameover') { if (S.fin) this.drawTheEnd(); else this.drawOver(); }
    else {
      const g = D.g, sh = S.shake ? ((S.t & 1) ? S.shake / 2 : -S.shake / 2) : 0;
      g.save(); g.translate(Math.round(sh), 0);
      this.drawWorld();
      g.restore();
      this.drawHud();
      if (m === 'intro') this.drawIntro();
      if (m === 'clear') this.drawClear();
      if (m === 'dying' && S.t > 30) this.drawMiss();
    }
    D.use(prev);
  },
  _spr: spr,
  _layer(k) { return LAYERS[k]; },
  // the room: the bar picture, the clock's hands, the sign, the doors, the window
  drawRoom(o) {
    const S = this.S || {}, g = D.g;
    o = o || {};
    g.drawImage(LAYERS.bar, 0, 0);
    // the clock: from 11:58:30 to midnight as the round runs out
    const frac = o.clock != null ? o.clock : (S.clock0 ? 1 - S.clock / S.clock0 : 0);
    const mins = 58.5 + frac * 1.5, [cx, cy] = ART.clock;
    const ma = mins / 60 * Math.PI * 2, ha = (11 + mins / 60) / 12 * Math.PI * 2;
    g.strokeStyle = '#2a1418'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(ha) * 5.5, cy - Math.cos(ha) * 5.5); g.stroke();
    g.lineWidth = 1; g.beginPath(); g.moveTo(cx + 0.5, cy + 0.5); g.lineTo(cx + 0.5 + Math.sin(ma) * 8.5, cy + 0.5 - Math.cos(ma) * 8.5); g.stroke();
    D.rect(cx - 1, cy - 1, 2, 2, '#c03a3a');
    // the pendulum swings
    const pa = Math.sin((S.t || 0) / 30) * 0.25;
    D.rect(Math.round(cx + Math.sin(pa) * 16) - 2, cy + 32, 5, 5, (S.t >> 4) & 1 ? '#ffd860' : '#e6b23a');
    // LAST CALL: lit; it flickers when time is short
    const lit = !S.hurry || ((S.t >> 2) % 5 !== 0 && (S.t >> 3) % 7 !== 3);
    if (!o.nosign && S.mode !== 'clear') spr(lit ? 'ui.lastcall1' : 'ui.lastcall0', 150, 22);
    // the window (broken once someone has gone through it)
    if (S.winBroke) { D.rect(WX, WY, WW, WH, '#0e1430'); spr('p.window', WX, WY); }
    // the swing doors at the way out (they fly open as a customer goes through)
    const k = S.doorT > 0 ? (S.doorT > 22 ? 3 : S.doorT > 14 ? 2 : S.doorT > 6 ? 1 : (S.doorT & 1)) : 0;
    spr('p.door' + k, 2, 112);
    // the back door opens to let a customer out
    if (S.door2 > 0) { const [bx, by, bw, bh] = ART.backdoor; D.rect(bx, by, bw, bh, '#140a10'); D.rect(bx, by, 4, bh, '#3a5a4a'); }
    // Mo behind the bar
    const mo = S.moCheer > 0 ? 'm.mo2' : 'm.mo' + (((S.t || 0) >> 4) & 1);
    g.save(); g.beginPath(); g.rect(0, 0, SW, 124); g.clip(); spr(mo, 268, 150, true); g.restore();
    spr('p.stool', 232, 160); spr('p.stool', 276, 160);
  },
  drawWorld() {
    const S = this.S, P = S.P;
    this.drawRoom();
    // everything on the floor, back to front
    const list = [];
    for (const tb of S.tables) list.push({ y: tb.y, d: () => spr(tb.b ? 'p.table.broken' : 'p.table.whole', tb.x, tb.y) });
    for (const c of S.cu) if (c.st !== 'out' && c.st !== 'held') list.push({ y: c.y + (c.st === 'fly' ? 0.5 : 0), d: () => this.drawCust(c) });
    list.push({ y: P.y + 0.2, d: () => this.drawBelle() });
    for (const m of S.mugs) list.push({ y: m.y + 0.3, d: () => { spr('x.shadow', m.x, m.y, false, { a: 0.5 }); spr('x.mug' + ((m.t >> 2) & 3), m.x, m.y - m.z); } });
    list.sort((a, b) => a.y - b.y).forEach(o => o.d());
    // the one being carried, over Belle's head
    if (P.hold) { const c = S.cu.find(q => q.id === P.hold); if (c && c.st === 'held') this.drawHeld(c); }
    for (const f of S.fx) {
      if (f.k === 'bang') spr('x.bang' + Math.min(2, f.t / 3 | 0), f.x, f.y);
      else if (f.k === 'dust') { spr('x.dust' + Math.min(3, f.t >> 2), f.x - 6, f.y); spr('x.dust' + Math.min(3, f.t >> 2), f.x + 8, f.y, true); }
      else if (f.k === 'shard') spr('x.shard' + (f.r || 0) % 3, f.x, f.y);
      else if (f.k === 'splinter') spr('x.splinter' + ((f.r || 0) + (f.t >> 2)) % 4, f.x, f.y);
    }
    for (const p of S.pops) D.text(p.n, p.x, p.y - (50 - p.t) * 0.3, p.c, { a: 'c' });
  },
  belleKey() {
    const S = this.S, P = S.P;
    if (P.st === 'ko' || S.mode === 'dying') return P.t < 20 ? 'b.hurt' : 'b.sit';
    if (P.st === 'hurt') return 'b.hurt';
    if (P.st === 'grab') return 'b.grab';
    if (P.st === 'lift') return 'b.lift';
    if (P.st === 'throw') return P.t < 5 ? 'b.throw0' : 'b.throw1';
    if (P.st === 'shove') return P.t < 3 ? 'b.shove0' : P.t < 12 ? 'b.shove1' : 'b.shove0';
    if (P.st === 'carry') return P.walk ? 'b.cwalk' + (Math.floor(P.walk / 6) % 6) : 'b.carry' + ((P.t >> 4) & 1 ? '1' : '');
    if (S.mode === 'clear') return 'b.dust' + ((S.t >> 3) & 1);
    return P.walk ? 'b.walk' + (Math.floor(P.walk / 4) % 8) : 'b.idle' + ((S.t >> 3) & 3);
  },
  drawBelle() {
    const S = this.S, P = S.P;
    spr('x.shadow', P.x, P.y);
    if (P.inv > 0 && (P.inv >> 2) & 1 && S.mode === 'play') return;
    const key = this.belleKey();
    spr(key, P.x, P.y, P.dir < 0, { w: P.st === 'hurt' && P.t < 3 });
    if ((P.st === 'ko' || S.mode === 'dying') && P.t > 20) this.stars(P.x - 2, P.y - 36, S.t);
  },
  drawHeld(c) {
    const S = this.S, P = S.P;
    const hf = META['b.' + this.belleKey()] && META['b.' + this.belleKey()].hf;
    const wob = c.struggle > 120 ? ((S.t >> 1) & 1) * 2 - 1 : 0;
    const y = P.y + (hf ? hf[1] : -44) - 8;
    spr('c.' + c.k + '.held' + ((S.t >> 3) & 1), P.x + wob, y, P.dir > 0);
    if (c.struggle > 120 && (S.t >> 3) & 1) D.text('!', P.x + 14, y - 18, '#ff6a8a', { a: 'c' });
  },
  custKey(c) {
    const k = 'c.' + c.k + '.';
    switch (c.st) {
      case 'fly': return c.win ? k + 'fly' + ((c.spin >> 2) & 3) : k + 'fly' + ((c.spin >> 2) & 3);
      case 'shock': return k + (c.t < 10 ? 'shock' : 'held0');
      case 'down': return c.z > 0 ? k + 'fly0' : k + 'down';
      case 'land': return c.z > 0 ? k + 'hit' : k + 'hit';
      case 'hit': case 'stagger': return k + 'hit';
      case 'dazed': return k + 'sit' + ((c.t >> 4) & 1);
      case 'wind': return k + (c.k === 'slinger' ? 'toss0' : 'punch0');
      case 'swing': return k + (c.k === 'slinger' ? 'toss1' : 'punch1');
      case 'walk': case 'enter': return k + 'walk' + (Math.floor(c.walk / 6) % 6);
      default: return k + 'idle' + (((c.t + c.id * 13) >> 5) & 1);
    }
  },
  drawCust(c) {
    const S = this.S;
    if (c.st === 'enter' && c.t < 30) return;
    if (c.st !== 'enter') spr(c.k === 'lug' ? 'x.shadowL' : 'x.shadow', c.x, c.y, false, { a: c.z > 0 ? 0.5 : 1 });
    const key = this.custKey(c);
    const flip = c.st === 'fly' ? c.vx < 0 : c.dir < 0;
    const yy = c.y - c.z + (c.st === 'fly' ? -12 : 0);
    spr(key, c.x, yy, flip, { w: c.st === 'wind' && (c.t >> 2) & 1 && c.t > 10 });
    if (c.st === 'dazed') this.stars(c.x - 2, c.y - 34, S.t + c.id * 7);
    if (c.st === 'wind' && c.k !== 'slinger' && c.t > 6) D.text('!', c.x + c.dir * 2, c.y - 52, '#ff6a6a', { a: 'c' });
  },
  stars(x, y, t) {
    for (let i = 0; i < 3; i++) { const a = t / 10 + i * 2.09; spr('x.star' + (i & 1), x + Math.cos(a) * 9, y + Math.sin(a) * 3); }
  },
  drawHud() {
    const S = this.S, P = S.P;
    D.rect(0, 0, SW, 13, 'rgba(14,6,14,0.82)');
    D.text('1UP', 6, 3, '#ff5a9a'); D.text(D.num(S.score, 7), 30, 3, '#ffffff');
    D.text('HI', 96, 3, '#ff5a9a'); D.text(D.num(Math.max(S.score, this.hi()), 7), 112, 3, '#ffffff');
    const secs = Math.ceil(S.clock / 60), low = secs <= 15;
    D.text('TIME', 178, 3, '#5af0e0'); D.text(Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0'), 214, 3, low && (S.t >> 3) & 1 ? '#ff6a6a' : '#ffffff');
    const left = Math.max(0, S.total - S.outs);
    D.text('LEFT ' + left, 314, 3, '#ffd23f', { a: 'r' });
    // hearts and lives at the bottom
    D.rect(0, 228, SW, 12, 'rgba(14,6,14,0.7)');
    const max = S.gm === 'easy' ? HEARTS_EASY : HEARTS;
    for (let i = 0; i < max; i++) spr('ui.heart' + (i < P.hp ? 1 : 0), 6 + i * 11, 230);
    for (let i = 0; i < Math.min(S.lives - 1, 5); i++) spr('b.icon', 300 - i * 18, 234);
    D.text(this.def().name, 160, 230, '#c8c4d8', { a: 'c' });
  },
  snapshot() { return JSON.parse(JSON.stringify(this.S)); },
  restore(S) { this.S = S; S.mode = 'play'; S.t = 0; },
  canSave() { const S = this.S, m = S && S.mode; return m === 'play' && !S.P.hold && !S.cu.some(c => c.st === 'fly'); },
  playing() { const m = this.S && this.S.mode; return !!m && !['title', 'cast', 'scores'].includes(m); },
};
window.ClosingGame = G;
BB.add(G);
})();
