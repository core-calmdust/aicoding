/* PUFFER RISE — BITBOX TATE (240×320). claude/bitbox-puffer-spec.md is the spec.
   POPO the pufferfish climbs from the floor of a deep trench to the sunlit sea. A (or ↑) puffs her up — she floats,
   and her spikes stand, so a puffed Popo pokes the jellyfish, fry and morays she bumps — B (or ↓) lets the water out
   and she sinks, small enough for a narrow slot and too small for a current to throw about. AIR (the hearts) runs down
   as she swims and with every sting; the air pockets under the rock fill it up again and mark where she starts after a
   miss. At the top waits LANTERN JAW, the anglerfish: its lure pulls a puffed fish into its jaws; its soft belly is the
   one place spikes can hurt it, so come up at it from below.
   State S is plain JSON (seeded RNG); the level L and the baked rock are rebuilt from stages.js. The screens between
   play (title, intro, clear, continue, game over, entry) are in screens.js, the mode select in select.js. */
(function () {
'use strict';
const { D, IN, rng } = BB;
const K = BBCard, PH = window.PufferPhys, STAGES = window.PufferStages, SPR = window.PufferSpr;
const SW = 240, SH = 320, T = PH.T;
const RECKEY = 'puffer';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lvOf = sz => sz < 0.2 ? 0 : sz < 0.5 ? 1 : sz < 0.8 ? 2 : 3;

/* ---------------- the rock, baked once per stage ---------------- */
const BAKE = {};
const hash = (c, r, k) => { let h = (c * 374761393 + r * 668265263 + (k || 0) * 2246822519) >>> 0; h = (h ^ (h >>> 13)) * 1274126177 >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function bake(si) {
  if (BAKE[si]) return BAKE[si];
  const L = PH.level(STAGES[si]), H = L.H, cv = BB.cv(SW, H * T), prev = D.use(cv.getContext('2d'));
  const rock = (c, r) => { const ch = PH.tile(L, c, r); return ch === '#' || ch === '%' || ch === 'E' || ch === 'e'; };
  for (let r = 0; r < H; r++) for (let c = 0; c < PH.COLS; c++) {
    const ch = L.rows[r][c], x = c * T, y = r * T;
    if (!rock(c, r)) continue;
    const up = !rock(c, r - 1), dn = !rock(c, r + 1), lf = !rock(c - 1, r), rt = !rock(c + 1, r);
    const deep = !up && !dn && !lf && !rt && rock(c - 1, r - 1) && rock(c + 1, r - 1) && rock(c - 1, r + 1) && rock(c + 1, r + 1);
    const far = deep && rock(c, r - 2) && rock(c, r + 2) && rock(c - 2, r) && rock(c + 2, r);
    D.rect(x, y, T, T, far ? '1' : deep ? '2' : ch === '%' ? 'u' : '3');
    // grain
    for (let k = 0; k < 3; k++) { const h = hash(c, r, k); D.px(x + Math.floor(h * 8), y + Math.floor(hash(r, c, k + 7) * 8), far ? '2' : deep ? (h < 0.5 ? '1' : '3') : (h < 0.5 ? '2' : '4')); }
    if (!deep) {
      if (up) { D.rect(x, y, T, 1, '5'); D.rect(x, y + 1, T, 1, '4'); }
      if (lf) D.rect(x, y, 1, T, '4');
      if (rt) D.rect(x + T - 1, y, 1, T, '2');
      if (dn) { D.rect(x, y + T - 1, T, 1, '1'); D.rect(x, y + T - 2, T, 1, '2'); }
      // rounded corners: the corner dots cut away to the water
      const g = D.g;
      if (up && lf) { g.clearRect(x, y, 2, 1); g.clearRect(x, y + 1, 1, 1); }
      if (up && rt) { g.clearRect(x + 6, y, 2, 1); g.clearRect(x + 7, y + 1, 1, 1); }
      if (dn && lf) { g.clearRect(x, y + 7, 2, 1); g.clearRect(x, y + 6, 1, 1); }
      if (dn && rt) { g.clearRect(x + 6, y + 7, 2, 1); g.clearRect(x + 7, y + 6, 1, 1); }
      // coral and sponges growing into the water
      const h = hash(c, r, 9);
      if (up && h < 0.22 && PH.tile(L, c, r - 1) !== '^') {
        const col = h < 0.08 ? 't' : h < 0.15 ? 'u' : 'C';
        for (let k = 0; k < 3; k++) { const hx = x + 1 + k * 3, hh = 2 + Math.floor(hash(c, r, k + 3) * 4); D.rect(hx, y - hh, 1, hh, col); D.px(hx - 1, y - hh, col); D.px(hx + 1, y - hh + 1, col); }
      } else if ((lf || rt) && h > 0.85) { const sx = lf ? x - 1 : x + T - 2; D.rect(sx, y + 2, 3, 3, 'w'); D.px(sx + 1, y + 3, 'v'); }
      else if (up && h > 0.7) { D.px(x + 3, y - 1, 'F'); D.px(x + 4, y - 1, 'E'); }
    }
    if (ch === 'E' || ch === 'e') {   // a moray's hole: a dark mouth in the rock face
      const fx = ch === 'E' ? x + 3 : x;
      D.rect(fx, y + 1, 5, 6, '0'); D.rect(fx + 1, y, 3, 8, '0'); D.rect(ch === 'E' ? x + 2 : x + 5, y + 1, 1, 6, '4');
    }
  }
  D.use(prev);
  return (BAKE[si] = { L, cv });
}
// the far rock behind the water (parallax), baked once: dark spires and arches
let FAR = null;
function far() {
  if (FAR) return FAR;
  const c = BB.cv(SW, 640), prev = D.use(c.getContext('2d'));
  for (let i = 0; i < 9; i++) {
    const x = Math.floor(hash(i, 1) * 220), w = 14 + Math.floor(hash(i, 2) * 26), y = Math.floor(hash(i, 3) * 600);
    for (let k = 0; k < 160; k += 4) { const ww = Math.round(w * (0.6 + 0.4 * Math.sin((k + i * 13) / 22))); D.rect(x - ww / 2, (y + k) % 640, ww, 4, 'I'); }
  }
  D.use(prev); return (FAR = c);
}

/* ---------------- the game ---------------- */
const G = {
  id: 'puffer', name: 'PUFFER RISE', screen: 'tate', w: SW, h: SH, color: '#ffd23f',
  music: window.PufferMusic,
  resumeSong(S) { return S.B && S.B.st !== 'defeat' ? 'boss' : this.def().music; },
  saveLabel(S) { return 'STAGE ' + (S.stage + 1); },
  padLabels: { a: 'pfPuff', b: 'pfSink' },
  howKeys(touch) {
    return touch ? [['✚', 'pfMove'], ['A', 'pfPuffK'], ['B', 'pfSinkK'], ['★', 'pfSpikeK'], ['♥', 'pfAirK']]
      : [['← → / A D', 'pfMove'], ['Z / Space / ↑', 'pfPuffK'], ['X / Shift / ↓', 'pfSinkK'], ['★', 'pfSpikeK'], ['♥', 'pfAirK']];
  },
  i18n: window.PufferI18n || {},
  logoAt: [120, 70],
  glow: 0.7,
  S: null, L: null,
  boot() { this.S = this.attractState(); },
  def() { return STAGES[this.S.stage || 0]; },
  attractState() { return { mode: 'title', t: 0 }; },
  boardKey(gm) { return gm === 'arcade' ? RECKEY + '-arcade' : gm === 'easy' ? RECKEY + '-easy' : RECKEY; },
  scores(gm) { if (gm == null) gm = this.S && this.S.gm || 'normal'; const r = BB.load(); return (r.scores && r.scores[this.boardKey(gm)]) || [{ n: 'POP', s: 60000 }, { n: 'FUG', s: 50000 }, { n: 'JEL', s: 40000 }, { n: 'EEL', s: 30000 }, { n: 'FRY', s: 25000 }, { n: 'URC', s: 20000 }, { n: 'CLM', s: 15000 }, { n: 'AIR', s: 10000 }, { n: 'BIT', s: 5000 }, { n: 'BOX', s: 2000 }]; },
  hi(gm) { return this.scores(gm)[0].s; },
  contStock() { const r = BB.load(), n = (r.plays && r.plays[RECKEY]) || 0; return Math.min(3, 1 + Math.floor(n / 3)); },
  selectMode() { const r = BB.load(), g = r.gm && r.gm[RECKEY]; this.S = { mode: 'select', t: 0, sel: g === 'easy' ? 0 : g === 'arcade' ? 2 : 1 }; },
  airMax(gm) { return gm === 'easy' ? 5 : gm === 'arcade' ? 3 : 4; },
  // the DEBUG MENU (js/debug.js, F3 in a build still being made): any stage
  dbg: {
    stages() { return STAGES.map(s => s.name); },
    jump(i) { this.S.stage = i; this.loadStage(); },
  },
  newGame(gm) {
    gm = gm === 'arcade' || gm === 'easy' ? gm : 'normal';
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    this.S = { mode: 'intro', t: 0, stage: 0, score: 0, lives: 3, nextLife: 30000, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm,
      cont: gm === 'arcade' ? 0 : gm === 'easy' ? 3 : this.contStock(), conts: 0 };
    BB.dipRun(this.S, this.id);   // the operator's DIP settings (core.js)
    this.loadStage();
  },
  loadStage() {
    const S = this.S, B = bake(S.stage);
    this.L = B.L;
    S.got = {}; S.en = []; S.nid = 1; S.pearls = 0; S.kills = 0; S.chain = 0; S.time = 0; S.B = null; S.gate = 0; S.bossDone = 0;
    S.fb = []; S.fx = []; S.pops = []; S.shake = 0;
    for (const e of this.L.ents) this.addEnt(e);
    const st = this.L.ents.find(e => e.k === 'S');
    S.start = { x: st.x + 4, y: st.y - 2 }; S.cp = { x: S.start.x, y: S.start.y };
    S.airMax = this.airMax(S.gm); S.air = S.airMax; S.airT = 0;
    this.resetPopo(true);
    S.cam = clamp(S.P.y - 200, 0, this.L.H * T - SH);
    S.mode = 'intro'; S.t = 0; Chip.stop(); Chip.play('start');
  },
  addEnt(e) {
    const S = this.S;
    if (e.k === 'J') S.en.push({ id: S.nid++, k: 'jel', x0: e.x, y0: e.y, x: e.x, y: e.y, ph: e.i * 37, t: 0 });
    else if (e.k === 'F') for (let i = 0; i < 3; i++) S.en.push({ id: S.nid++, k: 'fry', x: e.x - 10 + i * 10, y: e.y + (i === 1 ? -6 : 0), x0: e.x, vx: (e.i & 1 ? 0.7 : -0.7) * (1 + i * 0.08), ph: i * 20, t: 0 });
    else if (e.k === 'E' || e.k === 'e') {
      const dir = e.k === 'E' ? 1 : -1; let n = 0;
      while (n < 6 && !PH.solid(this.L, e.c + dir * (n + 1), e.r)) n++;
      S.en.push({ id: S.nid++, k: 'eel', hx: e.x + dir * 4, hy: e.y, dir, ext: 0, max: Math.max(10, n * T - 6), st: 'hide', t: 0, cd: 60 + (e.i % 4) * 30 });
    }
  },
  resetPopo(fresh) {
    const S = this.S, p = fresh ? S.start : S.cp;
    S.P = { x: p.x, y: p.y, vx: 0, vy: 0, sz: fresh ? 0 : 0.3, dir: 1, inv: fresh ? 0 : 120, ground: 0, fin: 0, hurt: 0, blink: 0, full: 0 };
    S.chain = 0;
  },
  R() { return rng(this.S); },
  addScore(n, x, y, c) {
    const S = this.S; S.score += n; if (x != null) S.pops.push({ x, y, t: 0, life: 50, n: String(n), c: c || 'l' });
    if (S.score >= S.nextLife * BB.ext(S)) { S.lives++; S.nextLife += S.nextLife === 30000 ? 50000 : 80000; Chip.sfx('oneup'); S.pops.push({ x: S.P.x, y: S.P.y - 24, t: 0, life: 80, n: '1UP!', c: 'C' }); }
  },
  pop(n, x, y, c, life) { this.S.pops.push({ x, y, t: 0, life: life || 50, n, c: c || '7' }); },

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
    S.time++;
    this.stepPopo();
    this.world();
  },
  world() {
    const S = this.S;
    this.stepEnemies();
    if (S.B) this.stepBoss();
    this.stepItems();
    this.stepFx();
    this.camera();
    if (S.shake > 0) S.shake--;
  },
  camera() {
    const S = this.S, P = S.P, maxC = this.L.H * T - SH;
    if (S.B) { S.cam += (0 - S.cam) * 0.15; if (S.cam < 0.5) S.cam = 0; return; }
    const want = clamp(P.y - 170, 0, maxC);
    S.cam += (want - S.cam) * 0.12;
    S.cam = clamp(S.cam, 0, maxC);
    if (!S.bossDone && P.y < this.def().gateRow * T - 14 && P.y > 0) this.startBoss();
  },
  input() {
    const S = this.S;
    if (S.demo) return S.demo;
    return { l: IN.h('l'), r: IN.h('r'), puff: IN.h('a') || IN.h('u'), sink: IN.h('b') || IN.h('d'), sinkP: IN.p('b') || IN.p('d'), puffP: IN.p('a') || IN.p('u') };
  },

  /* ---------------- Popo ---------------- */
  stepPopo() {
    const S = this.S, P = S.P, L = this.L, inp = this.input();
    if (P.inv > 0) P.inv--;
    if (P.hurt > 0) P.hurt--;
    if (inp.puffP && P.sz < 0.95) Chip.sfx('puff');
    const ev = PH.step(P, inp, L, { gate: S.gate });
    if (ev.full) { if (!P.full) { this.pop('PUFF!', P.x, P.y - 20, 'm', 40); Chip.sfx('full'); } P.full = 1; }
    if (P.sz < 0.6) P.full = 0;
    if (ev.spurt) { Chip.sfx('deflate'); for (let i = 0; i < 4; i++) this.fxAdd('b', P.x + (this.R() - .5) * 6, P.y - 6, (this.R() - .5) * 0.8, -0.6 - this.R() * 0.8, 40); }
    if (ev.squeeze && (S.t & 15) === 0) Chip.sfx('squeeze');
    if ((ev.bumpX || ev.bumpY) && P.sz > 0.4) Chip.sfx('bump');
    P.fin += (inp.l || inp.r ? 2 : 1) + (inp.puff ? 1 : 0);
    if ((S.t % 190) < 5) P.blink = 1; else P.blink = 0;
    if (P.sz < 0.5) S.chain = 0;
    // a trail of little bubbles when puffing up
    if (inp.puff && P.sz < 1 && (S.t & 7) === 0) this.fxAdd('b', P.x - P.dir * PH.rad(P.sz), P.y, -P.dir * 0.3, -0.5, 30);
    // urchins sting whatever her size
    const u = PH.urchin(L, P.x, P.y, PH.rad(P.sz) - 1);
    if (u) this.hurt(1, u.x, u.y);
    // the air: it runs down as she swims; an air pocket fills it again and is where she comes back after a miss
    const inAir = PH.at(L, P.x, P.y - 2) === 'o' || PH.at(L, P.x, P.y - PH.rad(P.sz)) === 'o';
    if (inAir) {
      if (S.air < S.airMax && (S.t % 14) === 0) { S.air++; Chip.sfx('gulp'); this.pop('AIR', P.x, P.y - 18, 'x', 30); }
      S.airT = 0;
      const cx = Math.floor(P.x / T) * T + 4;
      if (!S.B && (Math.abs(S.cp.x - P.x) > 24 || Math.abs(S.cp.y - P.y) > 24)) { S.cp = { x: P.x, y: P.y }; if (!S.cpN || S.cpN !== Math.round(P.y / 40)) { S.cpN = Math.round(P.y / 40); this.pop('CHECK!', cx, P.y - 26, 'B', 50); } }
    } else {
      const per = (S.gm === 'easy' ? 720 : S.gm === 'arcade' ? 480 : 600) / BB.rk(S, 0.08);
      if (++S.airT >= per) { S.airT = 0; S.air--; Chip.sfx('airout'); if (S.air <= 0) return this.die('air'); }
      if (S.air === 1 && S.airT % 60 === 0) Chip.sfx('alarm');
    }
    // the edges of the map
    if (P.y > L.H * T) P.y = L.H * T - 12;
  },
  hurt(n, sx, sy) {
    const S = this.S, P = S.P;
    if (P.inv > 0 || S.mode !== 'play') return;
    S.air -= n; P.inv = 100; P.hurt = 30; S.chain = 0;
    const dx = P.x - sx, dy = P.y - sy, d = Math.hypot(dx, dy) || 1;
    P.vx = dx / d * 2.2; P.vy = dy / d * 2.2 - 0.4; P.sz *= 0.6;
    S.shake = 6; Chip.sfx(n > 1 ? 'chomped' : 'hurt');
    this.pop(n > 1 ? 'OUCH!!' : 'OUCH!', P.x, P.y - 22, 'p', 40);
    for (let i = 0; i < 6; i++) this.fxAdd('b', P.x, P.y, (this.R() - .5) * 2.5, (this.R() - .5) * 2.5 - 0.5, 36);
    if (S.air <= 0) { S.air = 0; this.die('hit'); }
  },
  die(why) {
    const S = this.S, P = S.P;
    S.mode = 'dying'; S.t = 0; S.why = why; P.vx *= 0.3; P.vy = -0.6; Chip.stop(); Chip.sfx('die'); S.shake = 8;
  },
  stepDying() {
    const S = this.S, P = S.P;
    // she faints, turns belly up and drifts down, letting her air out
    P.sz = Math.max(0, P.sz - 0.02); P.vx *= 0.95; P.vy = Math.min(P.vy + 0.02, 0.6);
    P.x += P.vx; P.y += P.vy;
    if (PH.boxHit(this.L, P.x, P.y, PH.rad(P.sz) - 1, S.gate)) { P.y -= P.vy; P.vy = 0; }
    if (S.t % 9 === 0) this.fxAdd('b', P.x, P.y - 4, (this.R() - .5) * 0.6, -0.7, 40);
    if (S.t === 50) Chip.play('miss');
    if (S.t > 170) {
      S.lives--;
      if (S.lives <= 0) {
        if (S.cont > 0) { S.mode = 'continue'; S.t = 0; S.cs = 0; Chip.play('cont'); }
        else { S.mode = 'gameover'; S.t = 0; Chip.play('over'); }
        return;
      }
      this.respawn();
    }
  },
  respawn() {
    const S = this.S;
    S.air = S.airMax; S.airT = 0;
    this.resetPopo(false);
    S.mode = 'play'; S.t = 0; Chip.play(this.resumeSong(S));
  },

  /* ---------------- the sea folk ---------------- */
  near(y) { const c = this.S.cam; return y > c - 200 && y < c + SH + 200; },
  stepEnemies() {
    const S = this.S, P = S.P, L = this.L, r = PH.rad(P.sz), spiky = PH.spiky(P.sz), play = S.mode === 'play';
    const pace = BB.rk(S, 0.08) * (S.gm === 'easy' ? 0.8 : S.gm === 'arcade' ? 1.2 : 1);
    for (const e of S.en) {
      if (e.dead) { e.t++; if (e.k === 'eel') { e.ext = Math.max(0, e.ext - 1.5); } continue; }
      if (!this.near(e.y != null ? e.y : e.hy)) continue;
      e.t++;
      if (e.k === 'jel') {
        e.y = e.y0 + Math.sin((e.t + e.ph) / 55) * 14; e.x = e.x0 + Math.sin((e.t + e.ph) / 140) * 10;
        if (play) this.contact(e, 7, 200);
      } else if (e.k === 'fry') {
        if (e.home) {   // spat out by LANTERN JAW: they swim at Popo for a while
          const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1;
          e.vx += dx / d * 0.03 * pace; e.vy = (e.vy || 0) + dy / d * 0.03 * pace; e.vx *= 0.97; e.vy *= 0.97;
          e.x += e.vx; e.y += e.vy; if (e.t > 420) { e.dead = 1; e.gone = 1; continue; }
        } else {
          const nx = e.x + e.vx * pace;
          if (PH.solid(L, Math.floor((nx + Math.sign(e.vx) * 4) / T), Math.floor(e.y / T)) || Math.abs(nx - e.x0) > 56) e.vx = -e.vx; else e.x = nx;
          e.y += Math.sin((e.t + e.ph) / 18) * 0.25;
        }
        if (play) this.contact(e, 4, 100);
      } else if (e.k === 'eel') this.stepEel(e, pace);
    }
    S.en = S.en.filter(e => !e.gone);
  },
  stepEel(e, pace) {
    const S = this.S, P = S.P;
    const dx = (P.x - e.hx) * e.dir, dy = Math.abs(P.y - e.hy);
    if (e.st === 'hide') { e.ext = Math.max(0, e.ext - 1); if (--e.cd <= 0 && dx > -4 && dx < e.max + 40 && dy < 40 && S.mode === 'play') { e.st = 'peek'; e.t = 0; } }
    else if (e.st === 'peek') { e.ext = Math.min(9, e.ext + 0.5); if (e.t > 34 / pace) { e.st = 'lunge'; e.t = 0; Chip.sfx('eel'); } }
    else if (e.st === 'lunge') { e.ext = Math.min(e.max, e.ext + 3.2 * pace); if (e.ext >= e.max) { e.st = 'hold'; e.t = 0; } }
    else if (e.st === 'hold') { if (e.t > 30) { e.st = 'back'; e.t = 0; } }
    else if (e.st === 'back') { e.ext = Math.max(0, e.ext - 1.2); if (e.ext <= 0) { e.st = 'hide'; e.cd = 80 + Math.floor(this.R() * 60); } }
    e.x = e.hx + e.dir * (e.ext + 4); e.y = e.hy;
    if (e.ext > 6 && S.mode === 'play') this.contact(e, 6, 500, true);
  },
  // Popo touches a sea creature: puffed, her spikes poke it; flat, it stings her
  contact(e, er, pts, eel) {
    const S = this.S, P = S.P, r = PH.rad(P.sz);
    const dx = P.x - e.x, dy = P.y - e.y; if (dx * dx + dy * dy > (r + er) * (r + er)) return;
    if (PH.spiky(P.sz)) {
      e.dead = 1; e.t = 0; S.kills++;
      S.chain = Math.min(8, S.chain + 1);
      const n = pts * S.chain;
      this.addScore(n, e.x, e.y - 10, S.chain > 1 ? 'm' : 'l');
      if (S.chain > 1) this.pop('POKE x' + S.chain, e.x, e.y - 22, 'x', 50); else this.pop('POKE!', e.x, e.y - 22, 'x', 40);
      Chip.sfx(eel ? 'pokeBig' : 'poke');
      const d = Math.hypot(dx, dy) || 1; P.vx += dx / d * 1.2; P.vy += dy / d * 1.2;
      for (let i = 0; i < 5; i++) this.fxAdd('s', e.x, e.y, (this.R() - .5) * 2.4, (this.R() - .5) * 2.4, 18);
      if (!eel) e.gone = 1;
      else e.st = 'ko';
    } else this.hurt(1, e.x, e.y);
  },

  /* ---------------- pearls, bubbles, vents ---------------- */
  stepItems() {
    const S = this.S, P = S.P, r = PH.rad(P.sz), play = S.mode === 'play';
    for (const e of this.L.ents) {
      if (S.got[e.i]) continue;
      if (e.k === 'V') {   // a vent breathes out a bubble now and then
        if (this.near(e.y) && (S.t + e.i * 53) % (S.B ? 170 : 260) === 0) S.fb.push({ x: e.x + (this.R() - .5) * 4, y: e.y - 4, t: 0, ph: e.i });
        continue;
      }
      if (e.k !== '*' && e.k !== 'b') continue;
      if (!play) continue;
      const y = e.k === 'b' ? e.y + Math.sin((S.t + e.i * 20) / 30) * 2 : e.y;
      if (Math.abs(P.x - e.x) < r + 4 && Math.abs(P.y - y) < r + 4) {
        S.got[e.i] = 1;
        if (e.k === '*') { S.pearls++; this.addScore(100, e.x, e.y - 8, 'D'); Chip.sfx('pearl'); }
        else this.gulp(e.x, y);
      }
    }
    for (const b of S.fb) {
      b.t++; b.y -= 0.45 + (PH.at(this.L, b.x, b.y) === '!' ? 0.9 : 0); b.x += Math.sin((b.t + b.ph * 9) / 14) * 0.3;
      if (PH.solid(this.L, Math.floor(b.x / T), Math.floor((b.y - 4) / T), S.gate) || b.t > 900) { b.gone = 1; this.fxAdd('b', b.x, b.y, 0, -0.3, 16); continue; }
      if (play && Math.abs(P.x - b.x) < r + 4 && Math.abs(P.y - b.y) < r + 4) { b.gone = 1; this.gulp(b.x, b.y); }
    }
    S.fb = S.fb.filter(b => !b.gone);
  },
  gulp(x, y) {
    const S = this.S;
    if (S.air < S.airMax) { S.air++; S.airT = 0; this.pop('AIR +1', x, y - 10, 'x', 40); }
    else this.addScore(500, x, y - 10, 'x');
    Chip.sfx('gulp');
    for (let i = 0; i < 4; i++) this.fxAdd('b', x, y, (this.R() - .5) * 1.5, -this.R() * 1.2, 24);
  },

  /* ---------------- LANTERN JAW ---------------- */
  startBoss() {
    const S = this.S, d = this.L.ents.find(e => e.k === 'B');
    S.gate = 1; S.cp = { x: 120, y: (this.def().gateRow - 3) * T };
    const hp = S.gm === 'easy' ? 6 : S.gm === 'arcade' ? 10 : 8;
    S.B = { x: d.x, y: d.y + 20, vx: 0, vy: 0, dir: -1, hp, max: hp, st: 'wake', t: 0, inv: 0, open: 0, next: 0, flip: 0, sc: 1, rot: 0 };
    Chip.stop(); Chip.sfx('gate'); S.shake = 12;
  },
  lurePos() {
    const B = this.S.B, t = this.S.t;
    const reach = B.st === 'lure' ? 34 + Math.sin(B.t / 9) * 5 : 24 + Math.sin(t / 20) * 3;
    return { x: B.x + B.dir * reach, y: B.y - 30 + Math.cos(t / 17) * 3 + (B.st === 'lure' ? 6 : 0) };
  },
  stepBoss() {
    const S = this.S, B = S.B, P = S.P, play = S.mode === 'play';
    const pace = BB.rk(S, 0.08) * (S.gm === 'easy' ? 0.85 : S.gm === 'arcade' ? 1.15 : 1) * (B.hp <= B.max / 2 ? 1.15 : 1);
    B.t++; if (B.inv > 0) B.inv--;
    const face = () => { const want = P.x < B.x ? -1 : 1; if (want !== B.dir && Math.abs(P.x - B.x) > 18) B.dir = want; };
    const to = (k) => { B.st = k; B.t = 0; };
    if (B.st === 'wake') {   // the lure lights first, then the body, then the roar
      if (B.t === 40) Chip.sfx('lure');
      if (B.t === 110) { Chip.play('boss'); Chip.sfx('roar'); S.shake = 16; this.pop(this.def().boss.name, 120, 60, 'm', 120); }
      if (B.t > 170) to('swim');
      B.y += Math.sin(B.t / 20) * 0.2;
      return;
    }
    if (B.st === 'defeat') {
      // it gulps, swells up round, rolls belly up and floats away, the lure going dark
      if (B.t < 60) { B.sc = 1 + K.out(B.t / 60) * 0.25; B.x += Math.sin(B.t) * 0.8; if (B.t % 10 === 0) this.fxAdd('s', B.x + (this.R() - .5) * 40, B.y + (this.R() - .5) * 30, 0, 0, 16); }
      else if (B.t < 110) { { const q = (B.t - 60) / 50; B.rot = q * q * (3 - 2 * q) * Math.PI; } }
      else { B.y -= 0.9; B.x += Math.sin(B.t / 30) * 0.4; if (B.t % 12 === 0) this.fxAdd('b', B.x, B.y + 10, 0, -0.5, 40); }
      if (B.t === 60) Chip.sfx('flip');
      if (B.t > 300) { S.B = null; S.bossDone = 1; this.stageClear(); }
      return;
    }
    // bob
    const by = B.st === 'dive' ? null : 110 + Math.sin(S.t / 50) * 10;
    if (B.st === 'swim') {
      face();
      const tx = clamp(P.x, 56, 184); B.vx += Math.sign(tx - B.x) * 0.03 * pace; B.vx = clamp(B.vx, -0.8 * pace, 0.8 * pace); B.vx *= 0.97;
      B.x += B.vx; B.y += (by - B.y) * 0.04; B.open = Math.max(0, B.open - 0.1);
      if (B.t > 140 / pace) {
        B.next++;
        if (B.hp <= B.max / 2 && B.next % 3 === 0) to('dive');
        else if (B.next % 2) to('lure'); else to('spit');
      }
    } else if (B.st === 'lure') {
      // it hangs still and dangles the lure: the light pulls at Popo (harder the bigger she is), then CHOMP
      B.vx *= 0.9; B.x += B.vx; B.y += (by - B.y) * 0.04; face();
      if (B.t === 1) Chip.sfx('lure');
      const lp = this.lurePos(), dx = lp.x - P.x, dy = lp.y - P.y, d = Math.hypot(dx, dy) || 1;
      if (play && d < 150) { const k = (0.02 + 0.07 * P.sz) * pace; P.vx += dx / d * k; P.vy += dy / d * k; }
      if (B.t > 130) { to('chomp'); Chip.sfx('chomp'); }
    } else if (B.st === 'chomp') {
      B.open = Math.min(1, B.open + 0.25);
      if (B.t < 22) B.x += B.dir * 3.2 * pace;
      if (B.t > 22) B.open = Math.max(0, B.open - 0.15);
      if (play && B.open > 0.5) { const mx = B.x + B.dir * 28, my = B.y + 6; if (Math.hypot(P.x - mx, P.y - my) < PH.rad(P.sz) + 12) this.hurt(2, mx, my); }
      if (B.t > 50) to('swim');
    } else if (B.st === 'spit') {
      face(); B.y += (by - B.y) * 0.04;
      B.open = B.t < 50 ? Math.min(1, B.open + 0.08) : Math.max(0, B.open - 0.1);
      if (B.t === 30 || B.t === 40 || B.t === 50) {
        const S2 = this.S; S2.en.push({ id: S2.nid++, k: 'fry', home: 1, x: B.x + B.dir * 28, y: B.y + 4, vx: B.dir * 1.6, vy: (this.R() - .5), ph: 0, t: 0 });
        Chip.sfx('spit');
      }
      if (B.t > 80) to('swim');
    } else if (B.st === 'dive') {
      // it rises, sinks back to aim at Popo, and rams straight down
      if (B.t < 40) { B.y = Math.max(60, B.y - 1); B.x += (clamp(P.x, 50, 190) - B.x) * 0.04; }
      else if (B.t < 90) { B.y += 2.6 * pace; B.open = 1; if (B.t === 40) Chip.sfx('dive'); }
      else { B.open = Math.max(0, B.open - 0.05); B.y += (110 - B.y) * 0.03; }
      if (B.y > 250) B.y = 250;
      if (B.t > 170) to('swim');
    }
    B.x = clamp(B.x, 40, 200); B.y = clamp(B.y, 50, 250);
    if (play && S.B) this.bossTouch();
  },
  bossTouch() {
    const S = this.S, B = S.B, P = S.P, r = PH.rad(P.sz);
    const ex = (P.x - B.x) / (24 + r), ey = (P.y - B.y) / (16 + r);
    if (ex * ex + ey * ey > 1) return;
    const belly = PH.spiky(P.sz) && Math.abs(P.x - B.x) < 24 && P.y > B.y + 6 && P.vy < 0.8;
    if (belly && B.inv <= 0 && B.st !== 'wake') {
      B.hp--; B.inv = 50; S.shake = 10;
      P.vy = 3; P.vx = (P.x - B.x) * 0.05; P.sz = Math.max(0.35, P.sz * 0.7);
      B.vy = -1; B.y -= 6;
      this.addScore(1000, B.x, B.y + 26, 'm'); this.pop('POKE!!', B.x, B.y + 12, 'x', 40); Chip.sfx('bossHit');
      for (let i = 0; i < 8; i++) this.fxAdd('s', P.x, P.y - r, (this.R() - .5) * 3, (this.R() - .5) * 3, 20);
      if (B.hp <= 0) { B.st = 'defeat'; B.t = 0; B.open = 1; Chip.stop(); Chip.sfx('bossDie'); this.addScore(20000, B.x, B.y - 20, 'm'); S.en.forEach(e => { if (e.home) e.gone = 1; }); }
      else if (B.st === 'lure' || B.st === 'spit') { B.st = 'swim'; B.t = 0; }
      return;
    }
    const front = (P.x - B.x) * B.dir > 6;
    if (front || B.st === 'dive' || B.st === 'chomp') this.hurt(B.st === 'chomp' ? 2 : 1, B.x, B.y);
    else { const d = Math.hypot(P.x - B.x, P.y - B.y) || 1; P.vx = (P.x - B.x) / d * 1.8; P.vy = (P.y - B.y) / d * 1.8; if ((S.t & 7) === 0) Chip.sfx('bump'); }
  },

  /* ---------------- effects ---------------- */
  fxAdd(k, x, y, vx, vy, life) { const S = this.S; if (S.fx.length > 120) S.fx.shift(); S.fx.push({ k, x, y, vx, vy, t: 0, life }); },
  stepFx() {
    const S = this.S;
    for (const f of S.fx) { f.t++; f.x += f.vx; f.y += f.vy; if (f.k === 'b') { f.vy -= 0.01; f.x += Math.sin((f.t + f.x) / 6) * 0.15; } else { f.vx *= 0.9; f.vy *= 0.9; } }
    S.fx = S.fx.filter(f => f.t < f.life);
    for (const p of S.pops) p.t++; S.pops = S.pops.filter(p => p.t < p.life);
  },

  /* ---------------- stage clear ---------------- */
  stageClear() {
    const S = this.S; S.mode = 'clear'; S.t = 0; Chip.stop(); Chip.play('clear');
    S.bonus = { pearls: S.pearls * 300, air: S.air * 2000, time: Math.max(0, 300 - Math.floor(S.time / 60)) * 50 };
    S.bonusPaid = 0;
  },
  stepClear() {
    const S = this.S; this.stepFx();
    const b = S.bonus, total = b.pearls + b.air + b.time;
    if (S.t > 120 && S.bonusPaid < total) { const k = Math.min(total - S.bonusPaid, 400); S.bonusPaid += k; this.addScore(k); if (S.t % 4 === 0) Chip.sfx('count'); }
    if (S.t > 600 || (S.t > 240 && S.bonusPaid >= total && (IN.p('a') || IN.p('st')))) {
      if (S.bonusPaid < total) { this.addScore(total - S.bonusPaid); S.bonusPaid = total; }
      // stage 1 is all there is for now: THE END (TO BE CONTINUED), then the score table
      S.mode = 'gameover'; S.fin = 1; S.t = 0; Chip.play('allclear');
    }
  },

  /* ---------------- continue / game over / entry / attract ---------------- */
  stepSelect() {   // (replaced by BBSel in select.js)
    const S = this.S;
    if (IN.p('u') || IN.p('l')) { S.sel = (S.sel + 2) % 3; Chip.sfx('move'); }
    if (IN.p('d') || IN.p('r')) { S.sel = (S.sel + 1) % 3; Chip.sfx('move'); }
    if ((IN.p('a') || IN.p('st')) && S.t > 6) { Chip.sfx('select'); this.newGame(['easy', 'normal', 'arcade'][S.sel]); if (this.onStart) this.onStart(); }
  },
  stepContinue() {
    const S = this.S, n = 9 - Math.floor(S.t / 60);
    if (S.t > 20 && (IN.p('l') || IN.p('r') || IN.p('u') || IN.p('d'))) { S.cs ^= 1; Chip.sfx('move'); }
    if (S.t > 30 && (IN.p('a') || IN.p('st'))) {
      if (S.cs === 0) { if (!S.contAll) S.cont--; S.conts++; S.lives = S.lv0 || 3; S.score = 0; S.nextLife = 30000; Chip.sfx('coin'); this.respawn(); return; }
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
    const S = this.S, len = S.mode === 'title' ? 660 : S.mode === 'cast' ? 600 : 480;
    if (S.t > len) { S.mode = S.mode === 'title' ? 'cast' : S.mode === 'cast' ? 'scores' : 'title'; S.t = 0; if (S.mode === 'scores') S.board = ['normal', 'arcade', 'easy'][(this.boardTurn = (this.boardTurn || 0) + 1) % 3]; }
  },

  /* ================= draw ================= */
  draw(ctx) {
    const prev = D.use(ctx), S = this.S, m = S.mode;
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
  // the water: darker the deeper (dithered bands), the far rock, the marine snow
  drawWater(cam, Ht, dark) {
    // blue all the way down (the rock is purple, so the two never run together), only a veil of dark at the very bottom
    const g = D.g, cols = ['y', 'z', 'A'];
    for (let y = 0; y < SH; y += 16) {
      const q = clamp((cam + y) / Ht, 0, 1), f = Math.min(1, q * 1.6) * (cols.length - 1), i = Math.min(cols.length - 1, Math.floor(f)), j = Math.min(cols.length - 1, i + 1), k = f - i;
      D.rect(0, y, SW, 16, cols[i]); if (j !== i) K.alpha(k, () => D.rect(0, y, SW, 16, cols[j]));
      const dk = clamp((q - 0.55) / 0.45, 0, 1) * 7 + (dark || 0) * 8; if (dk > 0) K.alpha(dk / 16, () => D.rect(0, y, SW, 16, 'I'));
    }
    const fc = far(), fy = -Math.round(cam * 0.4) % fc.height;
    K.alpha(0.55, () => { g.drawImage(fc, 0, fy); g.drawImage(fc, 0, fy + fc.height); });
    const t = this.S.t;
    for (let i = 0; i < 34; i++) {
      const x = (i * 67 + Math.sin((t + i * 40) / 90) * 6 + 240) % 240, y = ((i * 131 + t * (0.15 + (i % 3) * 0.08) - cam * 0.6) % SH + SH) % SH;
      D.px(x, y, i % 4 ? '9' : '6');
    }
  },
  drawWorld() {
    const S = this.S, L = this.L, g = D.g, cam = Math.round(S.cam), B = bake(S.stage);
    const sx = S.shake ? ((S.t & 1) ? 1 : -1) * Math.min(3, S.shake >> 1) : 0, sy = S.shake ? ((S.t & 2) ? 1 : -1) * Math.min(2, S.shake >> 2) : 0;
    g.save(); g.translate(sx, sy);
    this.drawWater(cam, L.H * T, S.B || cam < 300 ? 0.6 * clamp(1 - cam / 300, 0, 1) * 0 : 0);
    if (cam < SH && (S.B || S.bossDone || this.S.mode === 'clear')) this.drawLair(cam);
    // things in the water behind the rock: currents, air pockets, seaweed, vents
    const r0 = Math.floor(cam / T), r1 = Math.min(L.H - 1, r0 + 41);
    for (let r = r0; r <= r1; r++) for (let c = 0; c < PH.COLS; c++) {
      const ch = L.rows[r][c]; if ('.#'.includes(ch)) continue;
      const x = c * T, y = r * T - cam;
      if (PH.CUR[ch]) {
        const d = PH.CUR[ch], ph = (S.t * 1.3 + (c * 7 + r * 13) % 16) % 16;
        if (((c + r) & 1) === 0) { if (d[0]) D.rect(x + (d[0] > 0 ? ph * 0.5 : 8 - ph * 0.5), y + 3, 3, 1, ch === '>' || ch === '<' ? 'y' : 'x'); else D.rect(x + 3, y + (d[1] > 0 ? ph * 0.5 : 8 - ph * 0.5), 1, 3, 'x'); }
      } else if (ch === 'o') {
        D.rect(x, y, T, T, 'y'); K.alpha((6 + Math.sin((S.t + c * 9) / 20) * 3) / 16, () => D.rect(x, y, T, T, 'x'));
        D.rect(x, y + 6 + Math.round(Math.sin((S.t + c * 11) / 16)), T, 1, '6'); D.rect(x, y + 7, T, 1, 'z');
      } else if (ch === 'w') {
        for (let k = 0; k < 2; k++) { const bx = x + 2 + k * 4; for (let j = 0; j < 4; j++) { const sw = Math.round(Math.sin((S.t + c * 30 + k * 20) / 30 + j * 0.6) * (j * 0.6)); D.rect(bx + sw, y + 6 - j * 4, 2, 4, j & 1 ? 'h' : 'i'); } }
      } else if (ch === 'V') {
        D.rect(x, y + 5, T, 3, '2'); D.rect(x + 2, y + 4, 4, 1, '3'); D.px(x + 3 + ((S.t >> 3) & 1), y + 3 - ((S.t >> 2) & 3), '6');
      } else if (ch === '=' && S.gate) {
        D.rect(x, y, T, T, '2'); D.rect(x, y, T, 2, '4'); D.rect(x + 3, y + 2, 2, 6, '1');
      }
    }
    g.drawImage(B.cv, 0, cam, SW, SH, 0, 0, SW, SH);
    // urchins (their spines wave)
    for (let r = r0; r <= r1; r++) for (let c = 0; c < PH.COLS; c++) if (L.rows[r][c] === '^') D.spr(((S.t >> 4) + c + r) & 1 ? 'urc1' : 'urc0', c * T, r * T - cam);
    // items
    for (const e of L.ents) {
      if (S.got[e.i] || e.y < cam - 16 || e.y > cam + SH + 16) continue;
      if (e.k === '*') { D.spr('pearl', e.x - 2, e.y - 2 - cam); if (((S.t + e.i * 13) % 90) < 8) K.spark(e.x, e.y - 2 - cam, 2, '7'); }
      else if (e.k === 'b') D.spr('bub', e.x - 4, e.y - 4 - cam + Math.round(Math.sin((S.t + e.i * 20) / 30) * 2));
      else if (e.k === 'S' && S.mode === 'intro') { /* the clam is drawn by the intro */ }
      else if (e.k === 'S') D.spr('clam1', e.x - 8, e.y - 8 - cam + 2);
    }
    for (const b of S.fb) D.spr('bub', b.x - 4, b.y - 4 - cam);
    // the sea folk
    for (const e of S.en) this.drawEnemy(e, cam);
    if (S.B) this.drawBoss(cam);
    // Popo
    if (S.mode !== 'clear' && S.mode !== 'intro') this.drawPopoNow(cam);   // (the intro draws her in her clam)
    // effects
    for (const f of S.fx) {
      const y = f.y - cam, a = 1 - f.t / f.life;
      if (f.k === 'b') { if (f.t < f.life * 0.7) D.spr('bubS', f.x - 2, y - 2); else D.px(f.x, y, '6'); }
      else if (f.k === 's') K.spark(f.x, y, a > 0.5 ? 2 : 1, a > 0.5 ? '7' : 'l');
    }
    for (const p of S.pops) K.pop(p.n, p.x, p.y - cam, p.c, p.t, p.life, { rise: 14 });
    g.restore();
  },
  // the master's cave: dark, a little light from the lure
  drawLair(cam) {
    const S = this.S, B = S.B;
    K.alpha(0.5, () => D.rect(0, 0, SW, Math.max(0, 300 - cam), '1'));
    if (B && B.st !== 'defeat') { const lp = this.lurePos(), a = K.pulse(S.t, 40, 0.6); K.alpha(0.35 * a, () => K.disc(lp.x, lp.y - cam, 26, 'H')); K.alpha(0.3 * a, () => K.disc(lp.x, lp.y - cam, 16, 'w')); }
  },
  drawPopoNow(cam) {
    const S = this.S, P = S.P;
    if (P.inv > 0 && S.mode === 'play' && P.hurt <= 0 && ((S.t >> 2) & 1)) { K.alpha(0.45, () => this.drawPopo(P.x, P.y - cam, P.sz, P.dir, { fin: P.fin, eye: 'o' })); return; }
    const dying = S.mode === 'dying';
    this.drawPopo(P.x, P.y - cam, P.sz, P.dir, { fin: P.fin, eye: dying || P.hurt > 0 ? 'x' : P.blink ? 'c' : 'o', rot: dying ? Math.min(Math.PI, S.t / 40 * Math.PI) : 0 });
  },
  // Popo at centre (x, y): her sprite for her size; o: fin (a counter for the tail beat), eye ('o' / 'c' / 'x'), rot, s
  drawPopo(x, y, sz, dir, o) {
    o = o || {}; const L = lvOf(sz), R = SPR.PR[L], sp = SPR.SPK[L], W = 5 + R * 2 + 1 + (sp + 2) + 1, H = R * 2 + 1 + (sp + 2) * 2;
    const f = o.eye === 'x' ? 'x' : o.eye === 'c' ? 'c' : ((o.fin || 0) >> 3) & 1 ? 'b' : 'a';
    const name = 'pp' + L + f, cx = dir < 0 ? W - 1 - (5 + R) : 5 + R, cy = sp + 2 + R;
    if (o.rot || (o.s && o.s !== 1)) K.zspr(name, x - cx * (o.s || 1), y - cy * (o.s || 1), o.s || 1, { flip: dir < 0, rot: o.rot, ax: cx / W, ay: cy / H, a: o.a });
    else D.spr(name, Math.round(x - cx), Math.round(y - cy), { flip: dir < 0, a: o.a });
  },
  drawEnemy(e, cam) {
    const S = this.S;
    if (e.k === 'eel') {
      if (e.ext <= 0.5) { if (e.st === 'hide' && e.cd < 40 && !e.dead) D.px(e.hx + e.dir * 1, e.hy - 1 - cam, 'm'); return; }
      const hy = e.hy - cam, n = Math.floor(e.ext / 4);
      for (let k = 0; k <= n; k++) { const bx = e.hx + e.dir * k * 4, wob = Math.round(Math.sin((S.t + k * 8) / 7) * (e.st === 'hold' ? 1 : 0)); K.disc(bx, hy + 1 + wob, 3, 'j'); D.px(bx, hy - 1 + wob, 'h'); D.px(bx, hy + 3 + wob, 'k'); }
      const hx = e.hx + e.dir * e.ext, open = e.st === 'lunge' || e.st === 'hold';
      D.spr(e.dead ? 'eelH0' : open ? 'eelH1' : 'eelH0', hx + (e.dir > 0 ? -6 : -10), hy - 5, { flip: e.dir < 0 });
      if (e.dead) D.text('Z', hx, hy - 14 - (e.t >> 4) % 4, '6', { sh: false });
      return;
    }
    if (e.y < cam - 20 || e.y > cam + SH + 20) return;
    if (e.k === 'jel') D.spr(((e.t + e.ph) >> 4) & 1 ? 'jel1' : 'jel0', e.x - 6, e.y - 8 - cam);
    else if (e.k === 'fry') {
      const dir = e.vx < 0 ? -1 : 1;
      D.spr(((e.t + e.ph) >> 3) & 1 ? 'fry1' : 'fry0', e.x - 4, e.y - 3 - cam, { flip: dir < 0 });
      if (((e.t + e.ph) % 40) < 20) D.px(e.x + dir * 3, e.y - 5 - cam, 'l');
    }
  },
  drawBoss(cam) {
    const S = this.S, B = S.B, t = S.t;
    if (B.st === 'wake') {
      // first only the lure in the dark, then the body fades in
      const lp = this.lurePos(), a = K.k(B.t, 40, 110);
      K.disc(lp.x, lp.y - cam, 3 + K.pulse(t, 30, 0.4), 'l');
      if (a > 0) K.alpha(a, () => this.drawAngler(B, cam));
      return;
    }
    this.drawAngler(B, cam);
  },
  drawAngler(B, cam) {
    const S = this.S, t = S.t, hurt = B.inv > 0 && ((B.inv >> 2) & 1), open = B.open > 0.5;
    const name = (hurt ? (open ? 'angH1' : 'angH') : (open ? 'ang1' : 'ang0'));
    const cx = B.dir > 0 ? 30 : 33, cy = 21;
    // the lure on its stalk
    if (B.st !== 'defeat' || B.t < 60) {
      const lp = this.lurePos(), hx = B.x + B.dir * 10, hy = B.y - 18;
      for (let k = 1; k < 8; k++) { const q = k / 8, x = hx + (lp.x - hx) * q, y = hy + (lp.y - hy) * q - Math.sin(q * Math.PI) * 8; D.px(x, y - cam, '9'); }
      const glow = B.st === 'lure' ? 1 : 0.6;
      K.alpha(0.5 * glow * K.pulse(t, 24, 0.5), () => K.disc(lp.x, lp.y - cam, 6, 'm'));
      K.disc(lp.x, lp.y - cam, 3, 'l'); D.px(lp.x - 1, lp.y - 1 - cam, '7');
    }
    const s = B.sc || 1;
    if (B.rot || s !== 1) K.zspr(name, B.x - cx * s, B.y - cy * s - cam, s, { flip: B.dir < 0, rot: B.rot, ax: cx / 64, ay: cy / 46 });
    else D.spr(name, Math.round(B.x - cx), Math.round(B.y - cy - cam), { flip: B.dir < 0 });
    // the soft belly: a glint marks the place to poke
    if (B.st !== 'defeat' && B.st !== 'wake') { const a = K.pulse(t, 50, 0.2); K.alpha(a * 0.8, () => { D.rect(B.x - 6, B.y + 14 - cam, 12, 1, 's'); D.px(B.x, B.y + 15 - cam, '7'); }); }
  },
  drawHud() {
    const S = this.S, hi = Math.max(S.score, this.hi());
    D.text('1UP', 4, 3, 'p'); D.text(D.num(S.score, 7), 30, 3, '7');
    D.text('HI', 146, 3, 'p'); D.text(D.num(hi, 7), 164, 3, '7');
    // AIR: hearts of air, the next to go fading as it runs low
    D.text('AIR', 4, 13, 'x');
    const per = (S.gm === 'easy' ? 720 : S.gm === 'arcade' ? 480 : 600);
    for (let i = 0; i < S.airMax; i++) {
      const x = 30 + i * 9;
      if (i < S.air) {
        if (i === S.air - 1 && S.mode === 'play') { const left = 1 - (S.airT || 0) * BB.rk(S, 0.08) / per; K.alpha(0.35 + 0.65 * left, () => D.spr('air', x, 13)); if (S.air === 1) K.alpha(0.6 * K.pulse(S.t, 30, 0), () => D.frame(x - 1, 12, 9, 8, 'p')); }
        else D.spr('air', x, 13);
      } else D.spr('air0', x, 13);
    }
    for (let i = 0; i < Math.min(S.lives - 1, 4); i++) D.spr('mini', 226 - i * 11, 13);
    // the depth: a gauge down the right side, and the metres in the corner
    const H = this.L.H * T, f = clamp(S.P.y / H, 0, 1), d = this.def(), m = Math.round(d.top + f * (d.bottom - d.top));
    D.rect(233, 30, 3, 262, '1'); D.rect(234, 31, 1, 260, '3');
    for (let k = 0; k <= 4; k++) D.rect(231, 31 + k * 65, 2, 1, '5');
    D.rect(230, 31 + Math.round(f * 258) - 1, 8, 3, 'm'); D.px(229, 31 + Math.round(f * 258), 'l');
    D.text('DEPTH ' + m + 'M', 4, 309, '6', { sh: '1' });
    if (S.chain > 1) D.text('CHAIN x' + S.chain, 236, 309, 'm', { a: 'r', sh: '1' });
    if (S.B && S.B.st !== 'wake') {   // the master's strength
      const B = S.B; D.text('JAW', 58, 24, 'w', { sh: '1' });
      D.rect(84, 25, 102, 6, '1'); D.rect(85, 26, Math.round(100 * Math.max(0, B.hp) / B.max), 4, B.hp <= B.max / 2 ? 'p' : 'w');
    }
  },
  snapshot() { return JSON.parse(JSON.stringify(this.S)); },
  restore(S) { this.S = S; this.L = bake(S.stage).L; S.mode = 'play'; S.t = 0; },
  canSave() { const m = this.S && this.S.mode; return !this.S.B && m === 'play'; },
  playing() { const m = this.S && this.S.mode; return !!m && !['title', 'cast', 'scores'].includes(m); },
  _bake: bake, _lv: lvOf,
};
window.PufferGame = G;
BB.add(G);
})();
