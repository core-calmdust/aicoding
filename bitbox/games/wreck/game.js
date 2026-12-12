/* DEMOLITION DROP (internal id 'wreck') — BITBOX TATE (240×320). claude/bitbox-wreck-spec.md is the spec.
   Hanna, a rookie demolition hand, escapes Mr. Krush's collapsing towers from the roof down: she drives her sledgehammer
   through the floor (POUND), one room at a time, while the collapse comes down behind her. Crushing a goon on the way
   down keeps the pound going through the next floor too (FLOOR ×N). Tenants left inside can be saved on the way.
   Game state S is plain JSON (seeded RNG in S.seed; broken tiles in S.mods). */
(function () {
'use strict';
const { D, IN, rng } = BB;
const Ph = window.WreckPhys, ROOMS = window.WreckRooms, STAGES = window.WreckStages, TUT = window.WreckTutorial || [], SPR = window.WreckSprites;
const K = Ph.K, TS = Ph.TS, FH = Ph.FH, C = Ph.C, W = Ph.W;
const SW = 240, SH = 320, VY = 16, VH = 292;   // the playfield: 292 px tall under the 16 px HUD, over the 12 px status bar
BB.defSprites(SPR);
const RECKEY = 'wreck';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ---------------- looks per building ---------------- */
// wall: the room's back wall (two tones), trim: skirting and the slab's face, win: window glass, lit: lit windows outside
const THEMES = {
  hotel: { wall: ['r', 'q'], pat: 'damask', trim: 'm', slab: ['E', '8', '9'], win: 'A', lit: 'm', sky: ['I', 'H'], furn: ['G', 'c', 'd'] },
  mart: { wall: ['5', '4'], pat: 'tiles', trim: 's', slab: ['D', 'E', '8'], win: 'z', lit: 'x', sky: ['I', '2'], furn: ['s', 't', 'u'] },
  steel: { wall: ['2', '1'], pat: 'bare', trim: 'm', slab: ['8', '9', '1'], win: 'I', lit: 'n', sky: ['v', 'H'], furn: ['n', 'o', 'e'] },
  tv: { wall: ['H', 'I'], pat: 'grid', trim: 'y', slab: ['8', '9', '2'], win: 'I', lit: 'p', sky: ['I', '1'], furn: ['5', '4', '3'] },
  krush: { wall: ['F', 'e'], pat: 'panel', trim: 'm', slab: ['E', 'F', '9'], win: 'A', lit: 'l', sky: ['I', 'H'], furn: ['m', 'n', 'F'] },
};
const TENANTS = { robe: { s: 's', d: 'D' }, shopper: { s: 'w', d: 'd' }, worker: { s: 'n', d: 'f' }, anchor: { s: 'y', d: 'm' }, clerk: { s: '8', d: 'e' } };
const CRATE_LOOT = ['cash', 'cash', 'helmet', 'cash', 'jack', 'cash', 'mega', 'cash'];
const CASH = [200, 500, 1000];
const STORY_OPEN = [
  { sc: 'city', l: ['1987. MR. KRUSH IS BUYING', 'THE WHOLE CITY - AND BLOWING', 'IT UP TO BUILD HIS MEGA-MALL.'] },
  { sc: 'krush', l: ['MR. KRUSH: WHO CARES WHO IS', 'STILL INSIDE? THE CHARGES', 'GO OFF AT MIDNIGHT!'] },
  { sc: 'hanna', l: ['ROOKIE WRECKER HANNA GRABS', 'HER HAMMER, BIG BETTY.', 'THE ONLY WAY OUT IS DOWN!'] },
];
const STORY_END = [
  { sc: 'boom', l: ['THE KRUSHER BLEW ITS GASKETS.', 'MR. KRUSH WAS HAULED AWAY', 'IN A CEMENT MIXER.'] },
  { sc: 'dawn', l: ['THE CITY WOKE UP STILL STANDING.', 'AND HANNA? ANOTHER DAY,', 'ANOTHER FLOOR TO DROP THROUGH.'] },
];

/* ---------------- the game ---------------- */
const G = {
  id: 'wreck', name: 'DEMOLITION DROP', screen: 'tate', w: SW, h: SH, color: '#ffd23f',
  music: window.WreckMusic,
  get cab() { return window.WRECK_CAB || null; },
  resumeSong(S) { return S.boss ? (this.def().boss === 'krusher' ? 'final' : 'boss') : this.def().music; },
  saveLabel(S) { return 'STAGE ' + (S.stage + 1) + ' ' + this.flLabel(Ph.floorOf(S.P ? S.P.y - 1 : 0)) + (S.round > 1 ? ' / ROUND ' + S.round : ''); },
  padLabels: { a: 'ddJump', b: 'ddHammer' },
  howKeys(touch) {
    return touch ? [['✚', 'ddMove'], ['A', 'ddJumpK'], ['A A / ↓', 'ddPoundK'], ['B', 'ddHammerK']]
      : [['← → / A D', 'ddMove'], ['Z / Space', 'ddJumpK'], ['Z Z / ↓', 'ddPoundK'], ['X / Shift', 'ddHammerK']];
  },
  i18n: window.WreckI18n || {},
  tutNote: 'ddNote',
  logoAt: [120, 70],
  S: null, L: null, bakes: null,
  boot() { this.S = this.attractState(); },
  def() { const S = this.S; return S.tut ? TUT[S.tut.i] : STAGES[S.stage]; },
  attractState() { return { mode: 'title', t: 0 }; },
  boardKey(gm) { return gm === 'arcade' ? RECKEY + '-arcade' : gm === 'easy' ? RECKEY + '-easy' : RECKEY; },
  scores(gm) { if (gm == null) gm = this.S && this.S.gm || 'normal'; const r = BB.load(); return (r.scores && r.scores[this.boardKey(gm)]) || [{ n: 'HAN', s: 60000 }, { n: 'BTY', s: 50000 }, { n: 'KRU', s: 40000 }, { n: 'BRU', s: 32000 }, { n: 'DRP', s: 25000 }, { n: 'POW', s: 20000 }, { n: 'TNT', s: 15000 }, { n: 'HAT', s: 10000 }, { n: 'BIT', s: 5000 }, { n: 'BOX', s: 2000 }]; },
  hi(gm) { return this.scores(gm)[0].s; },
  contStock() { const r = BB.load(), n = (r.plays && r.plays[RECKEY]) || 0; return Math.min(2, 1 + Math.floor(n / 3)); },
  selectMode() { const r = BB.load(), g = r.gm && r.gm[RECKEY], fresh = !(r.plays && r.plays[RECKEY]) && !(r.tut && r.tut[RECKEY]); this.S = { mode: 'select', t: 0, sel: fresh ? 3 : g === 'easy' ? 0 : g === 'arcade' ? 2 : 1 }; },
  newGame(gm) {
    gm = gm === 'arcade' || gm === 'easy' ? gm : 'normal';
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    this.S = { mode: 'opening', t: 0, sp: 0, stage: 0, round: 1, score: 0, lives: 3, nextLife: 30000, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm, cont: gm === 'arcade' ? 0 : gm === 'easy' ? 2 : this.contStock(), conts: 0 };
    this.loadStage(true); this.S.mode = 'opening'; this.S.t = 0; Chip.stop(); Chip.play('story');
  },
  // the building of the current stage (or lesson)
  loadStage(fresh) {
    const S = this.S, def = this.def();
    this.L = Ph.makeLevel(ROOMS, def.floors); this.bakes = {};
    if (fresh) {
      S.mods = []; S.frame = 0; S.col = def.colAt != null ? def.colAt : -FH * 1.6; S.jack = 0; S.gauge = def.mega ? 100 : 0; S.saved = 0; S.lost = 0; S.best = 0; S.boss = null; S.bossDone = 0;
      S.cash = 0; S.crates = {}; S.camY = 0; S.done = 0;
      // what each crate holds: a fixed share of the loot, dealt from the stage's seed
      let k = S.stage * 3 + (S.round - 1);
      this.L.spawns.forEach((sp, i) => { if (sp.type === 'crate') S.crates[i] = def.crate || CRATE_LOOT[(k++) % CRATE_LOOT.length]; });
      S.en = this.L.spawns.map((sp, i) => this.mkEnt(sp, i)).filter(Boolean);
      S.tenants = S.en.filter(e => e.k === 'tenant' || e.k === 'cat').length;
      if (S.gm === 'easy') S.en = S.en.filter((e, i) => !(['goon', 'rat', 'tinbot'].includes(e.k) && i % 3 === 1));
      this.extraRound();
    }
    for (const [i, k] of S.mods) this.L.g[i] = k;
    this.resetPlayer(fresh);
    if (S.tut) { S.mode = 'ready'; S.t = 40; if (this.onTut) this.onTut(); return; }
    S.mode = 'intro'; S.t = 0; Chip.stop(); Chip.play('start');
  },
  // later rounds: more of the crew (a goon or a rat on floors that had none)
  extraRound() {
    const S = this.S; if (S.round < 2 || S.tut) return;
    const L = this.L, has = new Set(S.en.map(e => e.fl));
    for (let fi = 2; fi < L.n - 2; fi += Math.max(1, 4 - S.round)) if (!has.has(fi)) S.en.push(this.mkEnt({ type: fi % 2 ? 'rat' : 'goon', x: 60 + (fi * 37) % 120, y: fi * FH + 56, floor: fi }, 900 + fi));
  },
  mkEnt(sp, i) {
    const e = { id: i, k: sp.type, x: sp.x, y: sp.y, vx: 0, vy: 0, dir: (sp.x < 120) ? 1 : -1, st: 'idle', t: 0, fl: sp.floor, act: 0 };
    if (e.k === 'crate') { e.c = sp.c; e.r = sp.r; e.loot = this.S.crates[i]; }
    if (e.k === 'bomb') { e.fuse = this.S.gm === 'easy' ? 420 : 300; }
    if (e.k === 'welder') e.cd = 90 + (i * 37) % 60;
    if (e.k === 'tinbot') e.cd = 40;
    return e;
  },
  resetPlayer(fresh) {
    const S = this.S, L = this.L;
    if (fresh || !S.P) { S.P = Ph.newPlayer(40, 56); Object.assign(S.P, { sw: 0, hit: {}, M: 0, wind: 0, lad: 0, inv: 0 }); S.P.helm = 1; S.camY = 0; }
    else { const P = S.P; Object.assign(P, { vx: 0, vy: 0, st: 'air', M: 0, wind: 0, sw: 0, lad: 0 }); P.helm = 1; P.inv = 120; }
    S.fx = []; S.pops = []; S.deb = []; S.shots = []; S.crum = []; S.shake = 0; S.chain = 0; S.chainT = 0;
  },
  spd() { const S = this.S; return (S.gm === 'easy' ? 0.8 : 1) * Math.min(1.6, 1 + (S.round - 1) * 0.2); },
  colSpd() { const S = this.S, d = this.def(); return (d.col || 0) * (S.gm === 'easy' ? 0.75 : S.gm === 'arcade' ? 1.15 : 1) * Math.min(1.5, 1 + (S.round - 1) * 0.15); },
  flLabel(fi) { const L = this.L; if (!L) return ''; fi = Math.min(fi, L.n - 1); const d = this.def(); const bossPit = d.boss && fi === L.n - 1; return bossPit ? 'B1' : (fi === 0 ? 'RF' : (L.n - fi - (d.boss ? 1 : 0)) + 'F'); },
  addScore(n, x, y, c) {
    const S = this.S; S.score += n; if (x != null) S.pops.push({ x, y, t: 50, n: String(n), c: c || '7' });
    if (S.score >= S.nextLife && !S.tut) { S.lives++; S.nextLife += S.nextLife === 30000 ? 50000 : 80000; Chip.sfx('oneup'); S.pops.push({ x: S.P.x, y: S.P.y - 30, t: 80, n: '1UP!', c: 'm' }); }
  },
  setTile(c, r, k) { const i = r * W + c; if (this.L.g[i] === k) return; this.L.g[i] = k; this.S.mods.push([i, k]); },
  tile(c, r) { return Ph.tileAt(this.L, c, r); },

  /* ================= step ================= */
  step() {
    const S = this.S; S.t++;
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores') return this.stepAttract();
    if (S.mode === 'entry') return this.stepEntry();
    if (S.mode === 'select') return this.stepSelect();
    if (S.mode === 'continue') return this.stepContinue();
    if (S.mode === 'gameover') {
      if (S.t > (S.fin ? 900 : 300) || (S.t > (S.fin ? 150 : 60) && (IN.p('a') || IN.p('st')))) {
        if (S.fin && S.loopNext) { S.fin = 0; S.loopNext = 0; S.round++; S.stage = 0; S.mode = 'intro'; S.t = 0; Chip.stop(); Chip.play('start'); this.loadStage(true); S.mode = 'intro'; S.t = 0; }
        else this.afterGame();
      }
      return;
    }
    if (S.mode === 'opening' || S.mode === 'ending') return this.stepStory();
    if (S.mode === 'intro') { if (S.t > 230 || (S.t > 40 && (IN.p('a') || IN.p('st')))) { S.mode = 'ready'; S.t = 0; Chip.play(this.def().music); } this.camera(true); return; }
    if (S.mode === 'ready') { this.camera(true); if (S.t > 70) { S.mode = 'play'; S.t = 0; } return; }
    if (S.mode === 'dying') return this.stepDying();
    if (S.mode === 'clear') return this.stepClear();
    if (S.mode === 'bossdie') return this.stepBossDie();
    // play
    S.frame++;
    this.stepPlayer();
    if (S.mode !== 'play') return;
    this.stepEnts();
    this.stepCollapse();
    this.stepBoss();
    this.stepFx();
    this.camera(false);
    if (S.chainT > 0 && --S.chainT === 0) S.chain = 0;
    if (S.tut) this.stepTut();
  },
  camera(snap) {
    const S = this.S, P = S.P, L = this.L;
    let want = P.y - 118;
    if (S.boss) want = L.bottom - VH;                                   // the boss pit: the camera holds on the whole pit
    want = clamp(want, 0, L.bottom - VH);
    if (snap) S.camY = Math.max(S.camY, want);
    else if (want > S.camY) S.camY += Math.min(P.st === 'pound' ? 9 : 6, Math.max(0.5, (want - S.camY) * 0.2));
    S.camY = Math.min(S.camY, L.bottom - VH);
  },

  /* ---------------- Hanna ---------------- */
  stepPlayer() {
    const S = this.S, P = S.P, L = this.L;
    if (P.inv > 0) P.inv--;
    if (P.sw > 0) P.sw--;
    const l = IN.h('l'), r = IN.h('r'), dir = (r ? 1 : 0) - (l ? 1 : 0);
    // the ladder (the boss pits only)
    const onLad = Ph.at(L, P.x, P.y - 4) === K.LADDER || Ph.at(L, P.x, P.y + 1) === K.LADDER && IN.h('d');
    if (P.st !== 'climb' && P.st !== 'pound' && Ph.at(L, P.x, P.y - 4) === K.LADDER && IN.p('u')) { P.st = 'climb'; P.x = Math.floor(P.x / TS) * TS + 4; P.vx = P.vy = 0; }
    if (P.st === 'climb') {
      const v = (IN.h('u') ? -C.CLIMB : 0) + (IN.h('d') ? C.CLIMB : 0);
      if (v < 0 && Ph.at(L, P.x, P.y - 2) !== K.LADDER) { P.st = 'ground'; P.ground = 1; }
      else P.y += v;
      if (v > 0) { const u = Ph.under(L, P, P.y + 1); if (u && u.k !== K.ONE) { P.st = 'ground'; } }
      if (!onLad && Ph.at(L, P.x, P.y - 4) !== K.LADDER) P.st = 'air';
      if (IN.p('a') && dir) { P.st = 'air'; P.vy = -2.6; P.vx = dir * 1.2; Chip.sfx('jump'); }
      if (P.st === 'climb') { this.hits(); return; }
    }
    if (P.st === 'pound') return this.stepPound();
    const ground = P.st === 'ground';
    // walk
    const acc = ground ? C.ACC : C.AIR_ACC;
    if (dir) { P.vx = clamp(P.vx + dir * acc, -C.WALK, C.WALK); P.face = dir; }
    else if (ground) P.vx = Math.abs(P.vx) < 0.3 ? 0 : P.vx * 0.6;
    else P.vx *= 0.96;
    if (P.vx) Ph.moveX(L, P, P.vx);
    // hammer
    if (IN.p('b') && !(P.sw > 0)) { P.sw = 16; P.hit = {}; Chip.sfx('swing'); }
    if (P.sw > 4 && P.sw < 12) this.hammerHits();
    // jump / pound
    if (ground) {
      P.coyote = 6;
      if (IN.p('a')) {
        if (IN.h('d')) { P.st = 'air'; P.vy = -2.4; P.hop = 8; P.jumpT = 0; Chip.sfx('jump'); }
        else { P.st = 'air'; P.vy = -C.JUMP; P.hold = 1; P.jumpT = 0; Chip.sfx('jump'); }
      }
    } else if (P.coyote > 0) { P.coyote--; if (IN.p('a') && P.vy >= 0) { P.st = 'air'; P.vy = -C.JUMP; P.hold = 1; P.jumpT = 0; P.coyote = 0; Chip.sfx('jump'); } }
    if (P.st === 'air') {
      P.jumpT = (P.jumpT || 0) + 1;
      if (P.hop && --P.hop === 0) return this.startPound();
      if ((IN.p('a') && P.jumpT > 1) || IN.p('d')) return this.startPound();
      if (!IN.h('a')) P.hold = 0;
      const g = P.vy < 0 ? (P.hold ? C.GRAV_HOLD : C.GRAV_CUT) : C.GRAV;
      P.vy = Math.min(C.FALL, P.vy + g);
    } else P.vy = 0.5;
    // the down move (also checks the ground under a standing Hanna)
    const wasAir = P.st === 'air', vy0 = P.vy;
    const res = Ph.moveY(L, P, P.vy, IN.h('d') && !wasAir);
    if (res && res.land) {
      if (wasAir) { if (vy0 > 2) { Chip.sfx('land'); this.dust(P.x, P.y, 3); } }
      P.st = 'ground'; P.vy = 0; this.standOn(res.land);
      // landing on a goon's head is handled in hits(); here only the floor
    } else if (res && res.head) { P.hold = 0; }
    else if (P.st === 'ground') { P.st = 'air'; P.jumpT = 9; }
    this.hits();
  },
  standOn(u) {
    const S = this.S, L = this.L;
    if (u.k === K.GLASS) { this.shatter(u.r); return; }
    if (u.k === K.CRACK) { if (!S.crum.some(c => c.r === u.r && c.c0 <= u.c && c.c1 >= u.c)) { let c0 = u.c, c1 = u.c; while (this.tile(c0 - 1, u.r) === K.CRACK) c0--; while (this.tile(c1 + 1, u.r) === K.CRACK) c1++; S.crum.push({ r: u.r, c0, c1, t: 22 }); Chip.sfx('creak'); } }
    void L;
  },
  // glass gives way at once: the whole pane in that row
  shatter(r, c) {
    const S = this.S; const P = S.P; c = c == null ? Math.floor(P.x / TS) : c;
    let c0 = c, c1 = c; while (this.tile(c0 - 1, r) === K.GLASS) c0--; while (this.tile(c1 + 1, r) === K.GLASS) c1++;
    if (this.tile(c, r) !== K.GLASS) return;
    for (let k = c0; k <= c1; k++) { this.setTile(k, r, K.AIR); if (k % 2 === 0) S.fx.push({ k: 'glass', x: k * TS + 4, y: r * TS + 2, vx: (Math.random() - 0.5) * 2, vy: -1 - Math.random(), t: 40 }); }
    Chip.sfx('glass'); if (P.st === 'ground') { P.st = 'air'; P.jumpT = 9; }
  },
  startPound() {
    const S = this.S, P = S.P;
    P.st = 'pound'; P.wind = C.POUND_WIND; P.vx = 0; P.vy = 0; P.M = S.gauge >= 100 ? 4 : 1; P.mega = S.gauge >= 100; P.broke = 0; P.hit = {};
    if (P.mega) { S.gauge = 0; Chip.sfx('mega'); } else Chip.sfx('wind');
  },
  stepPound() {
    const S = this.S, P = S.P, L = this.L;
    if (P.wind > 0) { P.wind--; P.y -= P.wind > 3 ? 0.6 : 0; if (P.wind === 0) { P.vy = C.POUND_V; Chip.sfx('dive'); } this.hits(); return; }
    // slight steering while diving
    const dir = (IN.h('r') ? 1 : 0) - (IN.h('l') ? 1 : 0); if (dir) { Ph.moveX(L, P, dir * 0.5); P.face = dir; }
    if (P.mega && S.frame % 2 === 0) S.fx.push({ k: 'flame', x: P.x + (Math.random() - 0.5) * 8, y: P.y - 10, vx: 0, vy: -0.8, t: 14 });
    else if (S.frame % 3 === 0) S.fx.push({ k: 'trail', x: P.x, y: P.y - 18, t: 8 });
    const res = Ph.moveY(L, P, P.vy, true);
    this.hits();
    if (S.mode !== 'play' || P.st !== 'pound') return;
    if (!res || !res.land) return;
    const u = res.land, k = u.k, r = u.r;
    const slab = Ph.isSlabRow(r);
    if (k === K.CRATE) { this.breakCrate(u.c, r); P.vy = C.POUND_V; return; }
    if (slab && k === K.REBAR && P.M < 2 && !P.mega) {   // bend the rebar: one more pound breaks it
      for (let c = Math.floor((P.x - 15) / TS); c <= Math.floor((P.x + 15) / TS); c++) if (this.tile(c, r) === K.REBAR) this.setTile(c, r, K.REBAR2);
      Chip.sfx('clang'); this.sparks(P.x, P.y, 6); return this.endPound(true);
    }
    if (slab && Ph.breakable(k, P.mega) && P.M > 0) {
      this.breakSlab(P.x, r, P.mega);
      P.M--; P.broke++; P.vy = C.POUND_V; P.y += 1;
      if (P.broke >= 2) { const n = P.broke; S.pops.push({ x: P.x, y: P.y - 26, t: 60, n: 'FLOOR x' + n, c: 'l' }); }
      if (P.broke > S.best) S.best = P.broke;
      if (S.tut && P.broke >= 2) S.tut.chain = 1;
      return;
    }
    if (k === K.STEEL && !P.mega) { Chip.sfx('clang'); this.sparks(P.x, P.y, 10); P.st = 'air'; P.vy = -3.2; P.jumpT = 9; this.scoreBroke(); return; }
    this.endPound(false, u);
  },
  scoreBroke() { const S = this.S, P = S.P, n = P.broke; if (n >= 1) this.addScore(100 * n * n, P.x, P.y - 34, n >= 3 ? 'p' : 'm'); S.gauge = Math.min(100, S.gauge + n * 4); P.broke = 0; },
  endPound(bend, u) {
    const S = this.S, P = S.P;
    P.st = bend ? 'air' : 'ground'; if (bend) { P.vy = -2.2; P.jumpT = 9; }
    P.M = 0; P.mega = 0; this.scoreBroke();
    S.shake = 8; Chip.sfx('thud'); this.dust(P.x, P.y, 8);
    // the shock: goons on this floor near the impact reel
    for (const e of S.en) if (e.act && Math.abs(e.y - P.y) < 6 && Math.abs(e.x - P.x) < 44 && ['goon', 'welder', 'tinbot'].includes(e.k) && e.st !== 'daze') { e.st = 'daze'; e.t = 0; e.vy = -2; }
    if (u && !bend) this.standOn(u);
  },
  breakSlab(x, r, mega) {
    const S = this.S, c0 = Math.floor((x - 15) / TS), c1 = Math.floor((x + 15) / TS);
    let n = 0;
    for (let c = c0; c <= c1; c++) {
      const k = this.tile(c, r); if (!Ph.breakable(k, mega)) continue;
      this.setTile(c, r, K.AIR); n++;
      for (let j = 0; j < 2; j++) S.fx.push({ k: 'rock', x: c * TS + 2 + j * 4, y: r * TS + 2, vx: (c - (c0 + c1) / 2) * 0.4 + (Math.random() - 0.5), vy: -1.5 - Math.random() * 1.5, t: 50, c: this.slabCol(k) });
    }
    // a hole leaves no one-tile ledges: crumble a lone tile at the edge
    for (const c of [c0 - 1, c1 + 1]) if (Ph.breakable(this.tile(c, r), false) && !Ph.SOLID[this.tile(c + (c < c0 ? -1 : 1), r)]) this.setTile(c, r, K.AIR);
    if (n) { Chip.sfx('crash'); S.shake = Math.max(S.shake, 6); this.addScore(10 * n); S.gauge = Math.min(100, S.gauge + 2); }
    // what stood on the broken part falls
    for (const e of S.en) if (e.act && Math.abs(e.y - r * TS) < 2 && e.x > c0 * TS - 6 && e.x < (c1 + 1) * TS + 6) { e.fall = 1; }
  },
  slabCol(k) { return k === K.GLASS ? 'x' : k === K.STEEL ? '8' : k === K.REBAR || k === K.REBAR2 ? 'd' : 'E'; },
  breakCrate(c, r) {
    const S = this.S; const L = this.L;
    // find the crate's 2×2: its top-left
    const e = S.en.find(e => e.k === 'crate' && !e.gone && c >= e.c && c <= e.c + 1 && r >= e.r - 1 && r <= e.r);
    if (!e) return;
    for (const [dr, dc] of [[0, 0], [0, 1], [-1, 0], [-1, 1]]) this.setTile(e.c + dc, e.r + dr, K.AIR);
    e.gone = 1; Chip.sfx('crate'); this.addScore(50, e.x, e.y - 18);
    for (let i = 0; i < 8; i++) S.fx.push({ k: 'plank', x: e.x + (i % 4 - 2) * 4, y: e.y - 8 - (i >> 2) * 6, vx: (i % 4 - 1.5) * 0.8, vy: -1.5 - Math.random() * 1.5, t: 40 });
    S.en.push({ id: 5000 + e.id, k: e.loot, x: e.x, y: e.y, vx: 0, vy: -2.5, st: 'pop', t: 0, fl: e.fl, act: 1, val: CASH[(e.id + S.stage) % 3] });
    if (S.tut) S.tut.crate = 1;
    void L;
  },
  hammerHits() {
    const S = this.S, P = S.P, L = this.L, fx = P.x + P.face * 14;
    // crates in reach
    for (const y of [P.y - 4, P.y - 12]) { const c = Math.floor(fx / TS), r = Math.floor(y / TS); if (this.tile(c, r) === K.CRATE) this.breakCrate(c, r); }
    for (const e of S.en) {
      if (!e.act || P.hit[e.id] || e.dead) continue;
      if (Math.abs(e.x - fx) > 13 || e.y < P.y - 22 || e.y - this.eh(e) > P.y + 2) continue;
      P.hit[e.id] = 1;
      if (e.k === 'goon' || e.k === 'rat' || e.k === 'welder' || e.k === 'tinbot') this.knock(e, P.face, e.k === 'rat' ? 100 : 300);
      else if (e.k === 'dozy') { e.dir = P.face; e.t = 0; Chip.sfx('clang'); this.sparks(e.x, e.y - 10, 5); }
      else if (e.k === 'bomb' && e.st !== 'boom') this.defuse(e);
    }
    for (const s of S.shots) if (Math.abs(s.x - fx) < 10 && Math.abs(s.y - (P.y - 8)) < 10) { s.dead = 1; this.sparks(s.x, s.y, 4); }
    void L;
  },
  knock(e, dir, pts) { const S = this.S; e.dead = 1; e.st = 'fly'; e.vx = dir * 2.6; e.vy = -3; e.t = 0; Chip.sfx('bonk'); this.addScore(pts, e.x, e.y - 20); S.gauge = Math.min(100, S.gauge + 8); },
  defuse(e) { const S = this.S; e.dead = 1; e.st = 'defused'; e.t = 0; Chip.sfx('defuse'); this.addScore(1000, e.x, e.y - 20, 'x'); S.gauge = Math.min(100, S.gauge + 10); },
  eh(e) { return { goon: 18, rat: 6, welder: 17, tinbot: 13, dozy: 13, tenant: 18, cat: 9, bomb: 10, cash: 8, helmet: 6, jack: 9, mega: 9 }[e.k] || 10; },
  ew(e) { return { goon: 6, rat: 5, welder: 6, tinbot: 5, dozy: 9, tenant: 5, cat: 5, bomb: 5, cash: 4, helmet: 5, jack: 4, mega: 4 }[e.k] || 5; },
  // contact between Hanna and the things in the building
  hits() {
    const S = this.S, P = S.P;
    for (const e of S.en) {
      if (!e.act || e.dead || e.gone || e.k === 'crate') continue;
      const w = this.ew(e), h = this.eh(e);
      if (Math.abs(e.x - P.x) > w + C.PW - 1 || P.y <= e.y - h || P.y - C.PH >= e.y) continue;
      const fromAbove = P.vy > 0 && P.y - P.vy <= e.y - h + 3;
      switch (e.k) {
        case 'tenant': case 'cat': if (e.st === 'idle' || e.st === 'fall') this.rescue(e); break;
        case 'cash': e.dead = 1; this.addScore(e.val || 200, e.x, e.y - 12, 'm'); S.cash++; Chip.sfx('cash'); break;
        case 'helmet': e.dead = 1; if (P.helm) this.addScore(1000, e.x, e.y - 12); P.helm = 1; Chip.sfx('item'); break;
        case 'jack': e.dead = 1; S.jack = 300; Chip.sfx('item'); S.pops.push({ x: P.x, y: P.y - 28, t: 70, n: 'JACK!', c: 'n' }); break;
        case 'mega': e.dead = 1; S.gauge = 100; Chip.sfx('item'); S.pops.push({ x: P.x, y: P.y - 28, t: 70, n: 'MEGA!', c: 'p' }); break;
        case 'bomb': if (P.st === 'pound' && fromAbove && e.st !== 'boom') this.defuse(e); break;
        case 'dozy':
          if (fromAbove) { P.y = e.y - h; P.vy = P.st === 'pound' ? -3.6 : -3; P.st = 'air'; P.jumpT = 9; P.M = 0; P.mega = 0; this.scoreBroke(); Chip.sfx('clang'); this.sparks(P.x, P.y, 4); }
          else this.hurt(e);
          break;
        default:   // goon, rat, welder, tinbot
          if (P.st === 'pound' && P.wind <= 0 && fromAbove) { this.crush(e); break; }
          if (fromAbove && e.k !== 'tinbot' || (fromAbove && e.k === 'tinbot')) {
            if (e.k === 'rat') { this.crush(e, true); P.vy = -2.6; P.st = 'air'; P.jumpT = 9; break; }
            if (e.st !== 'daze') { e.st = 'daze'; e.t = 0; Chip.sfx('boing'); this.addScore(100, e.x, e.y - 22); }
            P.y = e.y - h; P.vy = IN.h('a') ? -4.4 : -3.2; P.hold = IN.h('a') ? 1 : 0; P.st = 'air'; P.jumpT = 9; break;
          }
          if (e.st !== 'daze' && e.st !== 'fly') this.hurt(e);
      }
      if (S.mode !== 'play') return;
    }
    for (const s of S.shots) if (!s.dead && Math.abs(s.x - P.x) < 6 && s.y > P.y - C.PH && s.y < P.y) { s.dead = 1; this.hurt(s); }
    for (const d of S.deb) if (d.st === 'fall' && Math.abs(d.x - P.x) < 8 && d.y > P.y - C.PH && d.y - 6 < P.y) { d.st = 'gone'; this.hurt(d, true); }
  },
  crush(e, soft) {
    const S = this.S, P = S.P;
    e.dead = 1; e.st = 'flat'; e.t = 0;
    S.chain = Math.min(8, S.chain + 1); S.chainT = 90;
    const pts = [200, 400, 800, 1600, 3200, 6400, 6400, 6400][S.chain - 1];
    this.addScore(soft ? 100 : pts, e.x, e.y - 20, S.chain > 2 ? 'p' : '7');
    S.gauge = Math.min(100, S.gauge + 12);
    if (P.st === 'pound' && !soft) { P.M++; this.sparks(e.x, e.y - 6, 8); S.shake = 5; Chip.sfx('crush'); } else Chip.sfx('squash');
  },
  rescue(e) {
    const S = this.S; e.st = 'joy'; e.t = 0; e.dead = 1; S.saved++;
    this.addScore(500, e.x, e.y - 24, 'B'); S.gauge = Math.min(100, S.gauge + 10); Chip.sfx('rescue');
    S.pops.push({ x: e.x, y: e.y - 34, t: 60, n: e.k === 'cat' ? 'MEOW!' : 'THANKS!', c: 'B' });
    if (S.tut) S.tut.saved = 1;
  },
  hurt(src, fromSky) {
    const S = this.S, P = S.P;
    if (P.inv > 0 || S.tut && S.tut.ok) return;
    if (P.helm) {
      P.helm = 0; P.inv = 90; Chip.sfx('helm');
      S.fx.push({ k: 'hat', x: P.x, y: P.y - 18, vx: -P.face * 1.2, vy: -3, t: 60 });
      if (!fromSky && src && src.x != null) { P.vx = (P.x < src.x ? -1 : 1) * 2.2; P.vy = -2.4; P.st = 'air'; P.jumpT = 9; }
      return;
    }
    this.die();
  },
  die(crushed) {
    const S = this.S; S.mode = 'dying'; S.t = 0; S.crushed = crushed ? 1 : 0; if (!S.tut) Chip.stop(); Chip.sfx('die'); S.P.vy = -3; S.shake = 14; S.P.st = 'hurt';
  },
  stepDying() {
    const S = this.S, P = S.P;
    if (S.t > 30) { P.vy = Math.min(4, P.vy + 0.2); P.y += P.vy; }
    if (S.t === 50 && !S.tut) Chip.play('miss');
    this.stepFx();
    if (S.tut && S.t > 120) { S.got = null; this.loadStage(true); return; }
    if (S.t > 200) {
      S.lives--;
      if (S.lives <= 0) { if (S.cont > 0) { S.mode = 'continue'; S.t = 0; Chip.stop(); } else { S.mode = 'gameover'; S.t = 0; Chip.play('over'); } return; }
      this.respawn(); S.mode = 'ready'; S.t = 0; Chip.play(this.resumeSong(S));
    }
  },
  // back on the floor where she fell, on solid ground; the collapse is pushed back up two floors
  respawn() {
    const S = this.S, L = this.L, P = S.P;
    let fi = Ph.floorOf(Math.max(0, Math.min(L.bottom - 1, P.y - 30)));
    if (S.boss) fi = L.n - 1;
    const y = fi * FH + 56; let x = 40;
    for (const cx of [40, 120, 200, 60, 180, 100, 140, 24, 216]) { const p = { x: cx, y }; if (Ph.under(L, p, y + 1) && !Ph.solid(L, cx, y - 4) && !Ph.solid(L, cx, y - 16)) { x = cx; break; } }
    P.x = x; P.y = y;
    this.resetPlayer(false);
    if (!S.boss || S.boss.k === 'krusher') S.col = Math.min(S.col, y - FH * 2.4);
    S.camY = clamp(y - 118, 0, L.bottom - VH);
  },

  /* ---------------- the collapse ---------------- */
  stepCollapse() {
    const S = this.S, P = S.P, L = this.L;
    if (S.tut && !this.def().col) return;
    if (S.boss && !S.boss.ceil) { S.col = Math.min(S.col, L.bottom - FH * 2 - 8); return; }
    let v = S.tut ? this.def().col : this.colSpd();
    const dist = P.y - S.col;
    if (dist > FH * 2.5) v *= 1.6; else if (dist < FH) v *= 0.85;
    if (S.boss && S.boss.ceil) v = 0.22;
    if (S.jack > 0) { S.jack--; v = 0; }
    S.col = Math.min(S.col + v, L.bottom - 8);
    // the front: everything it reaches is gone
    if (P.y - C.PH + 3 < S.col) return this.die(true);
    for (const e of S.en) if (!e.gone && e.y < S.col - 2) { if ((e.k === 'tenant' || e.k === 'cat') && !e.dead) S.lost++; e.gone = 1; }
    // falling chunks just under the front (a trickle of dust first)
    if (v > 0 && S.frame % (S.boss ? 50 : 64) === 0 && dist < FH * 3) {
      const x = 20 + rng(S) * 200; S.deb.push({ x, y: Math.max(S.col + 4, S.camY - 10), st: 'warn', t: 0 });
    }
    for (const d of S.deb) {
      d.t++;
      if (d.st === 'warn') { if (d.t > 34) { d.st = 'fall'; d.vy = 1; } continue; }
      if (d.st !== 'fall') continue;
      d.vy = Math.min(4, d.vy + 0.2); d.y += d.vy;
      if (Ph.solid(L, d.x, d.y)) { d.st = 'gone'; for (let i = 0; i < 4; i++) S.fx.push({ k: 'rock', x: d.x, y: d.y - 2, vx: (i - 1.5) * 0.7, vy: -1.2, t: 30, c: '9' }); Chip.sfx('pebble'); }
      if (d.y > S.camY + VH + 40) d.st = 'gone';
    }
    S.deb = S.deb.filter(d => d.st !== 'gone');
    // a warning when it is near
    if (dist < FH * 1.3 && S.frame % 40 === 0) Chip.sfx('rumble');
  },

  /* ---------------- the crew, the tenants, the things ---------------- */
  stepEnts() {
    const S = this.S, L = this.L, P = S.P, sp = this.spd();
    // crumbling cracked floors
    for (const c of S.crum) { if (--c.t <= 0) { for (let k = c.c0; k <= c.c1; k++) if (this.tile(k, c.r) === K.CRACK) { this.setTile(k, c.r, K.AIR); S.fx.push({ k: 'rock', x: k * TS + 4, y: c.r * TS + 3, vx: (Math.random() - 0.5), vy: -0.5, t: 40, c: 'E' }); } Chip.sfx('crumble'); for (const e of S.en) if (e.act && Math.abs(e.y - c.r * TS) < 2 && e.x > c.c0 * TS - 4 && e.x < (c.c1 + 1) * TS + 4) e.fall = 1; } }
    S.crum = S.crum.filter(c => c.t > 0);
    for (const e of S.en) {
      if (e.gone) continue;
      if (!e.act) { if (e.y < S.camY + VH + 24) e.act = 1; else continue; }
      e.t++;
      if (e.k === 'crate') continue;
      if (e.st === 'fly') { e.x += e.vx; e.y += e.vy; e.vy += 0.25; if (e.t > 90) e.gone = 1; continue; }
      if (e.st === 'flat') { if (e.t > 40) e.gone = 1; continue; }
      if (e.st === 'joy') { if (e.t > 36) { e.st = 'run'; e.dir = e.x < 120 ? -1 : 1; } continue; }
      if (e.st === 'run') { e.x += e.dir * 2; if (e.x < 6 || e.x > 234) e.gone = 1; if (e.t % 6 === 0) this.dust(e.x, e.y, 1); continue; }
      if (e.st === 'defused') { if (e.t > 60) e.gone = 1; continue; }
      if (e.st === 'boom') { if (e.t > 40) e.gone = 1; continue; }
      if (e.st === 'pop') { e.vy += 0.25; e.y += e.vy; const u = e.vy > 0 && Ph.under(L, { x: e.x, w: 3 }, e.y + 1); if (u) { e.vy = 0; e.st = 'idle'; } if (e.y > L.bottom) e.gone = 1; continue; }
      // gravity for everyone standing on something that went away
      const body = { x: e.x, y: e.y, w: this.ew(e) - 1, h: this.eh(e), vx: 0, vy: 0 };
      const u = Ph.under(L, body, e.y + 1);
      if (!u || e.fall) {
        e.fall = 0; e.vy = Math.min(5, (e.vy || 0) + 0.3);
        const r = Ph.moveY(L, body, e.vy, false); e.y = body.y;
        if (r && r.land) { e.vy = 0; if (e.st === 'fall') e.st = 'idle'; } else if (e.k !== 'cash' && e.k !== 'helmet' && e.k !== 'jack' && e.k !== 'mega' && e.k !== 'bomb') e.st = e.st === 'daze' ? 'daze' : 'fall';
        e.fl = Ph.floorOf(e.y - 1);
        if (e.y > L.bottom) e.gone = 1;
        if (e.st === 'fall') continue;
      }
      const walk = (v) => {
        const nx = e.x + e.dir * v, ahead = { x: nx + e.dir * (this.ew(e) - 1), w: 1 };
        const wall = Ph.solid(L, nx + e.dir * this.ew(e), e.y - 3) || Ph.solid(L, nx + e.dir * this.ew(e), e.y - this.eh(e) + 2);
        const edge = !Ph.under(L, ahead, e.y + 1);
        if (wall || edge) { e.dir = -e.dir; return false; }
        e.x = nx; return true;
      };
      switch (e.k) {
        case 'goon':
          if (e.st === 'daze') { if (e.t > 110) { e.st = 'idle'; e.t = 0; } break; }
          walk(0.5 * sp);
          if (Math.abs(P.y - e.y) < 4 && Math.abs(P.x - e.x) < 70 && e.t % 50 === 0) e.dir = P.x < e.x ? -1 : 1;
          break;
        case 'rat': walk(1.4 * sp); break;
        case 'welder':
          if (e.st === 'daze') { if (e.t > 110) { e.st = 'idle'; e.t = 0; } break; }
          if (Math.abs(P.y - e.y) < 30) e.dir = P.x < e.x ? -1 : 1;
          if (--e.cd === 30) { e.st = 'hot'; Chip.sfx('weld'); }
          if (e.cd <= 0) { e.st = 'idle'; e.cd = Math.round(160 / sp); S.shots.push({ x: e.x + e.dir * 8, y: e.y - 7, vx: e.dir * 2.1 * sp, t: 0 }); Chip.sfx('zap'); }
          break;
        case 'tinbot':
          if (e.st === 'daze') { if (e.t > 90) { e.st = 'idle'; e.t = 0; } break; }
          if (e.hopV) { e.x += e.hopV; if (Ph.solid(L, e.x + Math.sign(e.hopV) * 6, e.y - 6)) { e.x -= e.hopV; e.hopV = -e.hopV; } e.vy += 0.25; e.y += e.vy; const b2 = { x: e.x, y: e.y, w: 5 }; if (e.vy > 0 && Ph.under(L, b2, e.y + 1)) { e.y = Math.floor(e.y / TS) * TS; e.vy = 0; e.hopV = 0; Chip.sfx('tink'); } break; }
          if (--e.cd <= 0) { e.cd = Math.round(56 / sp); e.dir = P.x < e.x ? -1 : 1; if (Math.abs(P.y - e.y) < 40) { e.vy = -3; e.hopV = e.dir * 1.1 * sp; e.y -= 1; } }
          break;
        case 'dozy': walk(0.75 * sp); if (e.t % 8 === 0) S.fx.push({ k: 'smoke', x: e.x - e.dir * 8, y: e.y - 14, vx: -e.dir * 0.2, vy: -0.4, t: 24 }); break;
        case 'bomb':
          if (e.st === 'idle' && Math.abs(P.y - e.y) < FH - 8 && P.y <= e.y + 2) { e.st = 'tick'; e.t = 0; }
          if (e.st === 'tick') {
            e.fuse--; if (e.fuse % 60 === 0) Chip.sfx('tick');
            if (e.fuse <= 0) this.explode(e);
          }
          break;
        case 'tenant': case 'cat':
          if (e.st === 'idle' && e.t % 120 === 0) e.dir = -e.dir;
          break;
      }
    }
    // the welders' sparks
    for (const s of S.shots) { s.t++; s.x += s.vx; if (s.x < 8 || s.x > 232 || Ph.solid(L, s.x, s.y) || s.t > 200) s.dead = 1; }
    S.shots = S.shots.filter(s => !s.dead);
    if (S.en.length > 80) S.en = S.en.filter(e => !e.gone);
  },
  explode(e) {
    const S = this.S, P = S.P, r = Math.floor(e.y / TS);
    e.st = 'boom'; e.t = 0; e.dead = 1; Chip.sfx('boom'); S.shake = 16;
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; S.fx.push({ k: 'fire', x: e.x, y: e.y - 6, vx: Math.cos(a) * 2, vy: Math.sin(a) * 2 - 0.5, t: 26 }); }
    this.breakSlab(e.x - 12, r, false); this.breakSlab(e.x + 12, r, false);
    for (const o of S.en) if (o !== e && o.act && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) < 40) { if (o.k === 'tenant' || o.k === 'cat') { o.dead = 1; o.st = 'fly'; o.vx = Math.sign(o.x - e.x) * 2; o.vy = -3; S.lost++; } else if (o.k !== 'crate' && o.k !== 'cash') this.knock(o, Math.sign(o.x - e.x) || 1, 0); }
    if (Math.hypot(P.x - e.x, (P.y - 8) - (e.y - 6)) < 40) this.hurt(e);
  },

  /* ---------------- bosses ---------------- */
  stepBoss() {
    const S = this.S, L = this.L, P = S.P, d = this.def();
    if (!d.boss || S.tut || S.bossDone) return;
    if (!S.boss) {
      if (P.y < L.bottom - FH + 4) return;      // she has dropped into the pit
      const hp = (d.boss === 'bruno' ? 3 : 6) + (S.round - 1) * (d.boss === 'bruno' ? 1 : 2);
      S.boss = { k: d.boss, hp, max: hp, st: 'enter', t: 0, x: d.boss === 'bruno' ? 260 : 120, dir: -1, inv: 0, ceil: 0 };
      S.col = Math.min(S.col, L.bottom - FH * 2 - 8);
      Chip.stop(); Chip.play(d.boss === 'krusher' ? 'final' : 'boss');
      return;
    }
    const B = S.boss; B.t++; if (B.inv > 0) B.inv--;
    if (B.k === 'bruno') this.stepBruno(B); else this.stepKrusher(B);
  },
  // BIG BRUNO in THE BULL: charges the floor of the pit; pound the cab roof as it passes under a ledge
  bullBox(B) { const y = this.L.bottom - 8; return { x0: B.x - 30, x1: B.x + 30, y0: y - 40, y1: y, cx0: B.x - 12 * B.dir - 12, cx1: B.x - 12 * B.dir + 12, cy: y - 40 }; },
  stepBruno(B) {
    const S = this.S, P = S.P, L = this.L, floorY = L.bottom - 8, sp = 1 + (B.max - B.hp) * 0.18 + (S.round - 1) * 0.15;
    if (B.st === 'enter') { B.x -= 1.2; if (B.t % 6 === 0) this.dust(B.x + 30, floorY, 2); if (B.x <= 190) { B.st = 'drive'; B.t = 0; B.dir = -1; } }
    else if (B.st === 'drive') {
      B.x += B.dir * 1.6 * sp; if (B.t % 5 === 0) this.dust(B.x - B.dir * 30, floorY, 1);
      if (B.x < 54 || B.x > 186) { B.x = clamp(B.x, 54, 186); B.st = 'crash'; B.t = 0; S.shake = 14; Chip.sfx('boom');
        // the wall shakes loose material from the ledges' height
        for (let i = 0; i < 2 + (B.max - B.hp > 1 ? 1 : 0); i++) S.deb.push({ x: 50 + rng(S) * 140, y: floorY - 64 - 4, st: 'warn', t: 10 * i });
      }
    } else if (B.st === 'crash') { if (B.t > 50) { B.dir = -B.dir; B.st = B.max - B.hp >= 2 && rng(S) < 0.6 ? 'throw' : 'drive'; B.t = 0; } }
    else if (B.st === 'throw') {
      if (B.t === 30 || B.t === 60) { const tx = P.x, dx = tx - B.x; S.shots.push({ k: 'brick', x: B.x, y: floorY - 44, vx: clamp(dx / 50, -2.5, 2.5), vy: -3.5, t: 0, arc: 1 }); Chip.sfx('throw'); }
      if (B.t > 80) { B.st = 'drive'; B.t = 0; }
    } else if (B.st === 'hurt') { if (B.t > 50) { B.st = 'drive'; B.t = 0; } }
    // the bricks fly in arcs
    for (const s of S.shots) if (s.arc) { s.vy += 0.12; s.y += s.vy; s.x -= s.vx * 0; if (s.y > floorY) s.dead = 1; }
    // contact
    const bx = this.bullBox(B);
    if (P.x + C.PW > bx.x0 && P.x - C.PW < bx.x1 && P.y > bx.y0 && P.y - C.PH < bx.y1 && B.st !== 'enter') {
      const fromAbove = P.vy > 0 && P.y - P.vy <= bx.y0 + 4;
      if (fromAbove) {
        const onCab = P.x > bx.cx0 - 4 && P.x < bx.cx1 + 4;
        if (P.st === 'pound' && P.wind <= 0 && onCab && B.inv <= 0) this.bossHit(B);
        else { Chip.sfx('clang'); }
        P.y = bx.y0; P.vy = -4; P.st = 'air'; P.jumpT = 9; P.M = 0; P.mega = 0; P.broke = 0;
      } else this.hurt({ x: B.x });
    }
  },
  // THE KRUSHER: a drill that comes up through the garage floor under her; pound the dome while it is open
  krBox(B) { const y = this.L.bottom - 8, h = B.h || 0; return { x0: B.x - 14, x1: B.x + 14, y0: y - h, y1: y, dome: B.st === 'open' }; },
  stepKrusher(B) {
    const S = this.S, P = S.P, L = this.L, floorY = L.bottom - 8, sp = 1 + (B.max - B.hp) * 0.08 + (S.round - 1) * 0.12;
    B.h = B.h || 0;
    if (B.st === 'enter') { if (B.t > 60) { B.st = 'seek'; B.t = 0; } }
    else if (B.st === 'seek') {
      if (B.t === 1) { B.x = clamp(P.x, 36, 204); Chip.sfx('rumble'); }
      if (B.t < 40) B.x += clamp(P.x - B.x, -1, 1) * 0.6;
      if (B.t % 6 === 0) this.dust(B.x + (rng(S) - 0.5) * 20, floorY, 1);
      S.shake = Math.max(S.shake, 2);
      if (B.t > 70 / sp) { B.st = 'rise'; B.t = 0; Chip.sfx('drill'); S.shake = 12; for (let i = 0; i < 10; i++) S.fx.push({ k: 'rock', x: B.x + (i - 5) * 3, y: floorY - 2, vx: (i - 5) * 0.4, vy: -2.5 - rng(S) * 2, t: 50, c: '8' }); }
    } else if (B.st === 'rise') { B.h = Math.min(46, B.h + 2.5); if (B.h >= 46) { B.st = 'open'; B.t = 0; Chip.sfx('hiss'); } }
    else if (B.st === 'open') {
      // Krush shows himself; after a while he fires rivets both ways and goes down again
      if (B.t === 50 && B.max - B.hp >= 2) { for (const dd of [-1, 1]) S.shots.push({ x: B.x + dd * 14, y: floorY - 6, vx: dd * 1.8, t: 0 }); Chip.sfx('zap'); }
      if (B.t > 140 / sp) { B.st = 'sink'; B.t = 0; }
    } else if (B.st === 'sink' || B.st === 'hurt') { B.h = Math.max(0, B.h - (B.st === 'hurt' ? 2 : 3)); if (B.h <= 0) { B.st = 'seek'; B.t = 0; } }
    // the ceiling gives way in the second half
    if (!B.ceil && B.hp <= B.max / 2) { B.ceil = 1; S.col = L.bottom - FH * 3; S.pops.push({ x: 120, y: L.bottom - 120, t: 90, n: 'THE ROOF!', c: 'p' }); Chip.sfx('rumble'); }
    if (B.ceil && S.col > L.bottom - FH - 40) S.col = L.bottom - FH - 40;   // it stops above the cars
    const bx = this.krBox(B);
    if (B.h > 4 && P.x + C.PW > bx.x0 && P.x - C.PW < bx.x1 && P.y > bx.y0 && P.y - C.PH < bx.y1) {
      const fromAbove = P.vy > 0 && P.y - P.vy <= bx.y0 + 5;
      if (fromAbove) {
        if (P.st === 'pound' && P.wind <= 0 && bx.dome && B.inv <= 0) this.bossHit(B);
        else Chip.sfx('clang');
        P.y = bx.y0; P.vy = -4.2; P.st = 'air'; P.jumpT = 9; P.M = 0; P.mega = 0; P.broke = 0;
      } else if (B.st === 'rise') this.hurt({ x: B.x });
      else { P.x = P.x < B.x ? bx.x0 - C.PW : bx.x1 + C.PW; P.vx = 0; }   // the shaft itself only blocks
    }
  },
  bossHit(B) {
    const S = this.S;
    B.hp--; B.inv = 60; S.shake = 14; Chip.sfx('bosshit'); this.addScore(2000, B.x, this.L.bottom - 60, 'p'); this.sparks(B.x, this.L.bottom - 50, 14);
    if (B.k === 'bruno') { B.st = 'hurt'; B.t = 0; } else { B.st = 'hurt'; B.t = 0; }
    if (B.hp <= 0) { S.mode = 'bossdie'; S.t = 0; Chip.stop(); Chip.sfx('boom'); S.shots = []; S.deb = []; }
  },
  stepBossDie() {
    const S = this.S, B = S.boss, L = this.L;
    if (S.t % 8 === 0) { const x = B.x + (rng(S) - 0.5) * 50, y = L.bottom - 10 - rng(S) * 40; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; S.fx.push({ k: 'fire', x, y, vx: Math.cos(a) * 1.6, vy: Math.sin(a) * 1.6, t: 22 }); } Chip.sfx('boom'); S.shake = 10; }
    this.stepFx();
    if (S.t === 150) { this.addScore(B.k === 'bruno' ? 10000 : 30000, B.x, L.bottom - 70, 'l'); B.st = 'dead'; S.bossDone = 1; }
    if (S.t > 200) { S.boss = null; this.stageClear(); }
  },

  /* ---------------- clearing a stage ---------------- */
  stageClear() {
    const S = this.S, P = S.P;
    S.mode = 'clear'; S.t = 0; Chip.stop();
    const dist = Math.max(0, P.y - S.col);
    S.tally = { saved: S.saved, of: S.tenants, best: S.best, time: Math.min(9990, Math.round(dist / 8) * 30), perfect: S.saved >= S.tenants && S.tenants > 0 ? 10000 : 0 };
    S.tallied = 0;
  },
  stepClear() {
    const S = this.S, T0 = S.tally;
    if (S.tut) { if (S.t === 30) Chip.play('clear'); if (S.t > 240) this.endTutorial(true); this.stepFx(); return; }
    if (S.t === 20) Chip.play('clear');
    if (S.t === 120) this.addScore(T0.time);
    if (S.t === 170 && T0.perfect) { this.addScore(T0.perfect); Chip.sfx('oneup'); }
    if (S.t > 330 || (S.t > 200 && (IN.p('a') || IN.p('st')))) {
      if (S.stage === STAGES.length - 1) { S.mode = 'ending'; S.t = 0; S.sp = 0; Chip.play('story'); return; }
      S.stage++; this.loadStage(true);
    }
    this.stepFx();
  },

  /* ---------------- the tutorial ---------------- */
  startTutorial() {
    this.S = { mode: 'ready', t: 0, stage: 0, round: 1, score: 0, lives: 3, nextLife: 1e9, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm: 'normal', cont: 0, conts: 0, tut: { i: 0, ok: 0 } };
    this.loadStage(true); Chip.stop(); Chip.play('st1');
  },
  tutInfo() { const S = this.S; return S && S.tut ? { key: TUT[S.tut.i].key, n: S.tut.i + 1, of: TUT.length, ok: !!S.tut.ok } : null; },
  tutLines() {
    const S = this.S; if (!S || !S.tut) return null;
    const k = (this.tutKeys && this.tutKeys()) || { J: 'Z', F: 'X' }, sub = s => s.replace(/\{J\}/g, k.J).replace(/\{F\}/g, k.F);
    const t = this.tutStr && this.tutStr(TUT[S.tut.i].key); if (!t) return null;
    const u = sub(t).replace(/[‘’]/g, "'").toUpperCase();
    for (const ch of u) if (ch !== ' ' && !BB.FONT[ch]) return null;
    const l = []; let cur = '';
    for (const w of u.split(' ')) { const n = cur ? cur + ' ' + w : w; if (n.length > 27 && cur) { l.push(cur); cur = w; } else cur = n; }
    if (cur) l.push(cur);
    return l.length > 4 ? null : { l };
  },
  drawTutCap() {
    const S = this.S, TL = this.tutLines(); if (!TL || S.mode === 'clear') return;
    const g = D.g, h = TL.l.length * 10 + 8, w = Math.min(232, Math.max(...TL.l.map(s => D.tw(s))) + 16), x = 120 - (w >> 1), y = SH - 14 - h;
    g.globalAlpha = 0.85; D.rect(x, y, w, h, '0'); g.globalAlpha = 1;
    const bc = S.tut.ok ? 'C' : 'm'; D.frame(x, y, w, h, bc);
    TL.l.forEach((s, i) => D.text(s, 120, y + 5 + i * 10, S.tut.ok ? 'C' : '7', { a: 'c' }));
  },
  stepTut() {
    const S = this.S, Tt = S.tut, goal = this.def().goal;
    if (!Tt.ok && ((goal === 'rescue' && Tt.saved) || (goal === 'chain' && Tt.chain) || (goal === 'crate' && Tt.crate) || (goal === 'exit' && Tt.exit))) {
      Tt.ok = 1; Tt.okT = 0; Chip.sfx('oneup'); S.pops.push({ x: S.P.x, y: S.P.y - 30, t: 70, n: 'OK!', c: 'C' }); if (this.onTut) this.onTut();
    }
    if (Tt.ok && ++Tt.okT > 80) { Tt.i++; Tt.ok = 0; Tt.saved = Tt.chain = Tt.crate = Tt.exit = 0; if (Tt.i >= TUT.length) { Tt.i = TUT.length - 1; S.mode = 'clear'; S.t = 0; return; } this.loadStage(true); Chip.play('st1'); }
  },
  endTutorial(done) {
    if (done) { const r = BB.load(); r.tut = r.tut || {}; r.tut[RECKEY] = 1; BB.save(r); }
    this.selectMode(); if (done) this.S.sel = 1; Chip.stop(); Chip.play('title'); if (this.onTut) this.onTut();
  },

  /* ---------------- menus and the attract ---------------- */
  stepSelect() {
    const S = this.S;
    if (IN.p('u') || IN.p('l')) { S.sel = (S.sel + 3) % 4; Chip.sfx('move'); }
    if (IN.p('d') || IN.p('r')) { S.sel = (S.sel + 1) % 4; Chip.sfx('move'); }
    if ((IN.p('a') || IN.p('st')) && S.t > 6) { Chip.sfx('select'); if (S.sel === 3) { this.startTutorial(); return; } this.newGame(['easy', 'normal', 'arcade'][S.sel]); if (this.onStart) this.onStart(); }
  },
  stepContinue() {
    const S = this.S, n = 9 - Math.floor(S.t / 60);
    if (S.cs == null) S.cs = 0;
    if (S.t > 20 && (IN.p('l') || IN.p('r') || IN.p('u') || IN.p('d'))) { S.cs ^= 1; Chip.sfx('move'); }
    if (S.t > 30 && (IN.p('a') || IN.p('st'))) {
      if (S.cs === 0) { S.cont--; S.conts++; S.lives = 3; S.score = 0; S.nextLife = 30000; S.cs = null; Chip.sfx('coin'); this.respawn(); S.mode = 'ready'; S.t = 0; Chip.play(this.resumeSong(S)); return; }
      S.cs = null; S.cont = 0; S.mode = 'gameover'; S.t = 0; Chip.sfx('select'); Chip.stop(); Chip.play('over'); return;
    }
    if (n < 0) { S.cs = null; S.cont = 0; S.mode = 'gameover'; S.t = 0; Chip.stop(); Chip.play('over'); return; }
    if (S.t % 60 === 0 && S.t > 0) Chip.sfx('tick');
  },
  nextRound() { const S = this.S; if (S.gm === 'easy') { S.mode = 'gameover'; S.fin = 1; S.t = 0; Chip.play('allclear'); return; } S.round++; S.stage = 0; this.loadStage(true); },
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
    if (S.t > 3600) this.commitEntry();
  },
  commitEntry() {
    const S = this.S, r = BB.load(); r.scores = r.scores || {};
    const sc = this.scores().concat([{ n: S.name.join(''), s: S.score, me: 1 }]).sort((a, b) => b.s - a.s).slice(0, 10);
    r.scores[this.boardKey(S.gm)] = sc.map(x => ({ n: x.n, s: x.s })); r.name = S.name.join(''); BB.save(r);
    this.S = this.attractState(); this.S.mode = 'scores'; this.S.board = S.gm; this.S.hl = S.name.join('') + S.score;
    Chip.play('title'); if (this.onEnd) this.onEnd();
  },
  stepAttract() {
    const S = this.S, len = S.mode === 'title' ? 600 : 420;
    if (S.t > len) { S.mode = S.mode === 'title' ? 'cast' : S.mode === 'cast' ? 'scores' : 'title'; S.t = 0; if (S.mode === 'scores') S.board = ['normal', 'arcade', 'easy'][(this.boardTurn = (this.boardTurn || 0) + 1) % 3]; }
  },
  stepStory() {
    const S = this.S, list = S.mode === 'opening' ? STORY_OPEN : STORY_END;
    if (S.t > 330 || (S.t > 40 && (IN.p('a') || IN.p('st')))) {
      S.sp++; S.t = 0;
      if (S.sp >= list.length) {
        if (S.mode === 'opening') { S.mode = 'intro'; S.t = 0; Chip.stop(); Chip.play('start'); }
        else { S.mode = 'theend'; this.nextRoundAfterEnd(); }
      }
    }
  },
  // THE END is shown as the finished game-over screen; on NORMAL/ARCADE it then rolls into the next round
  nextRoundAfterEnd() { const S = this.S; S.mode = 'gameover'; S.fin = 1; S.t = 0; Chip.stop(); Chip.play('allclear'); S.loopNext = S.gm !== 'easy'; },

  /* ---------------- effects ---------------- */
  dust(x, y, n) { for (let i = 0; i < n; i++) this.S.fx.push({ k: 'dust', x: x + (i - n / 2) * 3, y: y - 2, vx: (i - n / 2) * 0.3, vy: -0.3 - Math.random() * 0.4, t: 18 + (i % 3) * 4 }); },
  sparks(x, y, n) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2; this.S.fx.push({ k: 'spark', x, y, vx: Math.cos(a) * 2, vy: Math.sin(a) * 2 - 1, t: 14 + (i % 4) * 3 }); } },
  stepFx() {
    const S = this.S;
    for (const f of S.fx) {
      f.t--; f.x += f.vx || 0; f.y += f.vy || 0;
      if (f.k === 'rock' || f.k === 'plank' || f.k === 'glass' || f.k === 'hat' || f.k === 'spark') f.vy = (f.vy || 0) + 0.2;
      if (f.k === 'dust' || f.k === 'smoke') { f.vx *= 0.94; f.vy *= 0.97; }
    }
    S.fx = S.fx.filter(f => f.t > 0);
    if (S.fx.length > 160) S.fx.splice(0, S.fx.length - 160);
    for (const p of S.pops) { p.t--; p.y -= 0.4; }
    S.pops = S.pops.filter(p => p.t > 0);
    if (S.shake > 0) S.shake--;
  },

  /* ================= drawing ================= */
  sy(y) { return Math.round(y - this.S.camY + VY); },
  draw(ctx) {
    const S = this.S; D.use(ctx);
    BB.useSprites('wreck');
    const m = S.mode;
    if (m === 'title' || m === 'cast' || m === 'scores') return this.drawAttract();
    if (m === 'select') return this.drawSelect();
    if (m === 'entry') return this.drawEntry();
    if (m === 'opening' || m === 'ending') return this.drawStory();
    if (m === 'gameover') return S.fin ? this.drawTheEnd() : this.drawOver();
    if (m === 'continue') return this.drawContinue();
    const g = ctx;
    g.save();
    if (S.shake) g.translate(0, (S.shake % 2 ? 1 : -1) * Math.min(3, S.shake >> 2 || 1));
    this.drawWorld();
    g.restore();
    this.drawHud();
    if (m === 'intro') this.drawIntro();
    if (m === 'ready' && !S.tut) { if ((S.t >> 3) % 2 === 0) D.text('READY!', 120, 150, 'l', { a: 'c', s: 2 }); }
    if (m === 'clear') this.drawClear();
    if (S.tut) this.drawTutCap();
  },
  drawWorld() {
    const S = this.S, L = this.L, cam = S.camY;
    D.rect(0, VY, SW, VH, '0');
    const f0 = Math.max(0, Ph.floorOf(cam)), f1 = Math.min(L.n - 1, Ph.floorOf(cam + VH));
    for (let fi = f0; fi <= f1; fi++) this.drawFloor(fi);
    // things
    for (const e of S.en) if (!e.gone && e.act && e.y > cam - 30 && e.y - 30 < cam + VH) this.drawEnt(e);
    if (S.boss) this.drawBoss(S.boss);
    for (const s of S.shots) this.drawShot(s);
    if (S.mode !== 'intro') this.drawPlayer();
    for (const d of S.deb) this.drawDebris(d);
    this.drawFx();
    this.drawCollapse();
    this.drawColGauge();
    for (const p of S.pops) D.text(p.n, clamp(p.x, 4 + D.tw(p.n) / 2, 236 - D.tw(p.n) / 2), this.sy(p.y), p.c, { a: 'c' });
  },
  // a floor's still parts (the back wall, the windows, the furniture) are painted once and kept
  floorBake(fi) {
    let c = this.bakes[fi]; if (c) return c;
    const keys = Object.keys(this.bakes); if (keys.length > 10) delete this.bakes[keys[0]];
    c = this.bakes[fi] = document.createElement('canvas'); c.width = SW; c.height = FH;
    const g = c.getContext('2d'), prev = D.use(g), F = this.L.floors[fi], th = THEMES[F.theme], R = rngLocal(fi * 131 + this.S.stage * 7 + 3);
    // back wall
    D.rect(0, 0, SW, 56, th.wall[0]);
    this.wallPattern(th, F, R);
    // windows to the night city
    const isPit = this.def().boss && fi >= this.L.n - 2;
    if (!isPit) for (let x = 20 + (fi % 3) * 6; x < 220; x += 44) this.window(x, 8, th, fi, R);
    else this.pitWall(th, F);
    // furniture (one-way tops) and solid blocks
    const r0 = fi * Ph.FR;
    for (let r = 0; r < 7; r++) for (let cc = 1; cc < 29; cc++) {
      const k = this.L.g[(r0 + r) * W + cc];
      if (k === K.ONE) { const left = this.L.g[(r0 + r) * W + cc - 1] !== K.ONE, right = this.L.g[(r0 + r) * W + cc + 1] !== K.ONE; this.furn(cc * TS, r * TS, th, F.f, left, right, r); }
      else if (k === K.BLOCK) { D.rect(cc * TS, r * TS, 8, 8, th.slab[1]); D.rect(cc * TS, r * TS, 8, 1, th.slab[0]); D.rect(cc * TS + 7, r * TS, 1, 8, th.slab[2]); if ((cc + r) % 2) D.px(cc * TS + 3, r * TS + 4, th.slab[2]); }
      else if (k === K.LADDER) { D.rect(cc * TS + 1, r * TS, 1, 8, 'n'); D.rect(cc * TS + 6, r * TS, 1, 8, 'n'); D.rect(cc * TS + 1, r * TS + 3, 6, 1, 'm'); D.rect(cc * TS + 1, r * TS + 7, 6, 1, 'o'); }
    }
    // the floor number, painted on the wall
    const lab = this.flLabel(fi); D.rect(196, 34, 30, 13, '1'); D.rect(197, 35, 28, 11, th.trim); D.rect(198, 36, 26, 9, '1'); D.text(lab, 211, 37, th.trim, { a: 'c', sh: false });
    // the outer walls: the building's frame
    for (const x of [0, 232]) { D.rect(x, 0, 8, FH, '9'); D.rect(x + (x ? 0 : 6), 0, 2, FH, '1'); D.rect(x + (x ? 2 : 1), 0, 1, FH, '8'); for (let y = 6; y < FH; y += 16) D.rect(x + 2, y, 4, 2, '1'); }
    D.use(prev);
    return c;
  },
  wallPattern(th, F, R) {
    const c2 = th.wall[1];
    if (th.pat === 'damask') { for (let y = 2; y < 50; y += 10) for (let x = 8 + (y % 20 ? 5 : 0); x < 232; x += 10) { D.px(x, y, c2); D.px(x - 1, y + 1, c2); D.px(x + 1, y + 1, c2); D.px(x, y + 2, c2); } D.rect(8, 44, 224, 1, 'm'); D.rect(8, 45, 224, 11, c2); D.rect(8, 45, 224, 1, 'r'); }
    else if (th.pat === 'tiles') { for (let y = 0; y < 56; y += 8) for (let x = 8; x < 232; x += 8) { D.rect(x, y, 8, 1, c2); D.rect(x, y, 1, 8, c2); } D.rect(8, 0, 224, 4, '6'); for (let x = 12; x < 232; x += 24) D.rect(x, 0, 12, 3, '7'); }
    else if (th.pat === 'bare') { for (let x = 8; x < 232; x += 48) { D.rect(x + 20, 0, 6, 56, '9'); D.rect(x + 21, 0, 1, 56, '8'); for (let y = 4; y < 56; y += 12) D.px(x + 23, y, '1'); } D.rect(8, 2, 224, 3, 'n'); D.rect(8, 3, 224, 1, 'o'); }
    else if (th.pat === 'grid') { for (let y = 0; y < 56; y += 7) D.rect(8, y, 224, 1, c2); for (let x = 8; x < 232; x += 14) D.rect(x, 0, 1, 56, c2); D.rect(8, 50, 224, 1, 'y'); }
    else if (th.pat === 'panel') { for (let x = 8; x < 232; x += 28) { D.rect(x, 0, 1, 56, c2); D.rect(x + 1, 0, 1, 56, 'F'); } D.rect(8, 40, 224, 2, 'm'); D.rect(8, 42, 224, 14, c2); }
    void R; void F;
  },
  window(x, y, th, fi, R) {
    const w = 18, h = 24;
    D.rect(x - 1, y - 1, w + 2, h + 2, '1'); D.rect(x, y, w, h, th.sky[0]);
    // the city outside, a little lower each floor (the view sinks as she goes down)
    const S = this.S, sink = Math.min(18, fi * 1.2);
    for (let k = 0; k < 4; k++) { const bx = x + ((k * 7 + fi * 3) % 18), bh = 6 + ((k * 5 + fi) % 7) + sink, bw = 3 + (k % 2) * 2; D.rect(bx, y + h - Math.min(h, bh), Math.min(bw, x + w - bx), Math.min(h, bh), th.sky[1]); for (let yy = y + h - Math.min(h, bh) + 2; yy < y + h - 1; yy += 3) if (R() < 0.45 && bx + 1 < x + w) D.px(bx + 1, yy, th.lit); }
    if (fi < 4 && R() < 0.8) D.px(x + 3 + (fi * 5) % 12, y + 3, '7');
    D.rect(x + w / 2 - 1, y, 1, h, '1'); D.rect(x, y + h / 2, w, 1, '1');
    D.rect(x - 2, y + h + 1, w + 4, 2, th.trim);
    void S;
  },
  pitWall(th, F) {
    // the pits under the towers: bare concrete, hazard stripes, lamps
    D.rect(8, 0, 224, 56, '2'); for (let x = 8; x < 232; x += 32) { D.rect(x, 0, 2, 56, '1'); }
    for (let x = 8; x < 232; x += 8) { D.rect(x, 50, 4, 6, 'm'); D.rect(x + 4, 50, 4, 6, '1'); }
    for (const x of [40, 120, 200]) { D.rect(x - 4, 4, 9, 3, '9'); D.rect(x - 3, 7, 7, 2, 'l'); }
    if (F.name === 'garage') for (let x = 24; x < 232; x += 56) { D.rect(x, 22, 2, 16, '7'); D.text('P', x + 6, 24, 'x', { sh: false }); }
  },
  furn(x, y, th, f, left, right, row) {
    const [a, b, c] = th.furn;
    switch (f) {
      case 'bed': D.rect(x, y, 8, 8, '7'); D.rect(x, y, 8, 2, 'D'); D.rect(x, y + 4, 8, 4, th.wall[1]); if (left) { D.rect(x, y - 3, 2, 11, 'd'); D.rect(x + 2, y + 1, 4, 3, 'D'); } if (right) D.rect(x + 6, y - 1, 2, 9, 'd'); break;
      case 'counter': case 'bar': D.rect(x, y, 8, 2, f === 'bar' ? 'd' : '8'); D.rect(x, y + 2, 8, 6, f === 'bar' ? 'e' : '9'); D.rect(x + 3, y + 3, 2, 3, f === 'bar' ? 'd' : '8'); break;
      case 'shelf': case 'rack': D.rect(x, y, 8, 2, c); D.rect(x, y + 2, 8, 1, '1'); if (left || right) D.rect(x + (left ? 0 : 6), y + 2, 2, 54 - y, c); if ((x >> 3) % 2) { D.rect(x + 1, y - 5, 3, 5, a); D.rect(x + 4, y - 4, 3, 4, b); } break;
      case 'table': D.rect(x, y, 8, 2, 'D'); D.rect(x, y + 2, 8, 2, 'E'); if (left || right) D.rect(x + 3, y + 4, 2, 52 - y, 'e'); if ((x >> 3) % 3 === 0) { D.rect(x + 2, y - 3, 3, 3, 'm'); D.px(x + 3, y - 4, 'l'); } break;
      case 'balcony': case 'rail': D.rect(x, y, 8, 2, th.trim); D.rect(x, y + 2, 8, 1, '1'); for (let k = 1; k < 8; k += 3) D.rect(x + k, y - 6, 1, 6, th.trim); D.rect(x, y - 7, 8, 1, th.trim); break;
      case 'girder': case 'scaffold': D.rect(x, y, 8, 3, 'o'); D.rect(x, y + 1, 8, 1, 'n'); D.rect(x, y + 3, 8, 1, '1'); if ((x >> 3) % 2) D.px(x + 4, y + 1, '1'); if (f === 'scaffold' && (left || right)) D.rect(x + 3, y + 4, 2, 52 - y, '8'); break;
      case 'desk': D.rect(x, y, 8, 2, 'd'); D.rect(x, y + 2, 8, 6, 'e'); if (left) D.rect(x + 2, y - 7, 6, 6, '9'); if (left) D.rect(x + 3, y - 6, 4, 4, 'C'); break;
      case 'stage': D.rect(x, y, 8, 3, 'u'); D.rect(x, y + 3, 8, 5, 'v'); D.px(x + 3, y + 1, 'l'); break;
      case 'neon': D.rect(x, y, 8, 2, 'p'); D.rect(x, y + 2, 8, 1, 'u'); break;
      case 'tv': D.rect(x, y, 8, 2, '9'); D.rect(x + 1, y - 6, 6, 6, '1'); D.rect(x + 2, y - 5, 4, 4, ((x >> 3) % 3) ? 'y' : 'p'); break;
      case 'piano': D.rect(x, y, 8, 3, '1'); D.rect(x, y + 3, 8, 2, '7'); for (let k = 1; k < 8; k += 2) D.px(x + k, y + 3, '1'); break;
      case 'tub': D.rect(x, y, 8, 6, '7'); D.rect(x, y + 1, 8, 2, 'x'); D.rect(x, y + 6, 8, 2, '6'); break;
      case 'lounger': D.rect(x, y, 8, 2, 'x'); D.rect(x, y + 2, 8, 1, '7'); if (left) D.rect(x, y - 4, 2, 4, 'x'); D.rect(x + 3, y + 3, 1, 5, '8'); break;
      case 'sign': D.rect(x, y, 8, 3, 'm'); D.rect(x, y + 3, 8, 1, '1'); D.rect(x + 3, y + 4, 2, 52 - y, '9'); break;
      case 'mirror': D.rect(x, y, 8, 2, 's'); D.rect(x, y + 2, 8, 6, 'u'); if (left) { D.rect(x + 1, y - 9, 6, 8, '6'); D.rect(x, y - 10, 8, 1, 'm'); } break;
      case 'coil': D.rect(x, y, 8, 3, '8'); D.rect(x + 2, y + 3, 4, 53 - y, '9'); for (let yy = y + 5; yy < 54; yy += 3) D.rect(x + 1, yy, 6, 1, 'n'); break;
      case 'dish': D.rect(x, y, 8, 2, '8'); D.rect(x + 3, y + 2, 2, 54 - y, '9'); break;
      case 'sofa': D.rect(x, y, 8, 5, 'q'); D.rect(x, y, 8, 1, 'p'); D.rect(x, y + 5, 8, 3, 'r'); break;
      case 'gold': D.rect(x, y, 8, 2, 'm'); D.rect(x, y + 2, 8, 6, 'n'); D.rect(x + 1, y + 3, 6, 1, 'l'); break;
      case 'statue': D.rect(x, y, 8, 8, 'E'); D.rect(x, y, 8, 1, 'D'); if (left) { D.rect(x + 2, y - 12, 5, 12, 'm'); D.rect(x + 3, y - 15, 3, 3, 'm'); } break;
      case 'model': D.rect(x, y, 8, 2, '6'); D.rect(x, y + 2, 8, 1, '1'); D.rect(x + 1 + (x >> 3) % 3, y - 8 + (x >> 3) % 4, 3, 8 - (x >> 3) % 4, '5'); break;
      case 'monitor': D.rect(x, y, 8, 2, '9'); D.rect(x + 1, y - 6, 6, 6, '1'); D.rect(x + 2, y - 5, 4, 4, 'C'); break;
      case 'bench': D.rect(x, y, 8, 2, '1'); D.rect(x, y + 2, 8, 2, '9'); if (left) D.rect(x + 1, y - 6, 1, 6, '8'); break;
      case 'car': {
        D.rect(x, y, 8, 3, a); D.rect(x, y + 3, 8, 5, b); D.rect(x, y + 8 - 1, 8, 1, '1');
        if (left) { D.rect(x, y + 6, 8, 6, '1'); D.rect(x + 2, y + 8, 4, 4, '9'); }
        if (right) { D.rect(x, y + 6, 8, 6, '1'); D.rect(x + 2, y + 8, 4, 4, '9'); D.rect(x + 6, y + 3, 2, 2, 'l'); }
        if (!left && !right) { D.rect(x, y + 1, 8, 2, 'x'); D.rect(x, y + 8, 8, 4, b); }
        D.rect(x, y + 12, 8, 44 - y - 12 > 0 ? 0 : 0, '1');
        break;
      }
      case 'crane': D.rect(x, y, 8, 3, 'm'); D.rect(x, y + 3, 8, 1, '1'); for (let k = 0; k < 8; k += 4) D.px(x + k + (row % 2), y + 1, '1'); break;
      case 'mixer': D.rect(x, y, 8, 8, '8'); D.rect(x, y, 8, 2, '9'); D.rect(x + 3, y + 3, 2, 2, 'n'); break;
      case 'pipe': D.rect(x, y, 8, 4, '8'); D.rect(x, y, 8, 1, '7'); D.rect(x, y + 3, 8, 1, '9'); if ((x >> 3) % 4 === 0) D.rect(x + 3, y - 1, 2, 6, 'q'); break;
      default: D.rect(x, y, 8, 2, a); D.rect(x, y + 2, 8, 2, b);
    }
  },
  drawFloor(fi) {
    const S = this.S, L = this.L, y = this.sy(fi * FH);
    D.g.drawImage(this.floorBake(fi), 0, y);
    // the slab (and crates, which change) from the tiles
    const th = THEMES[L.floors[fi].theme], r = fi * Ph.FR + 7, yy = y + 56;
    for (let c = 1; c < 29; c++) {
      const k = L.g[r * W + c], x = c * TS;
      if (k === K.AIR) { D.rect(x, yy, 8, 8, '0'); if (L.g[r * W + c - 1] !== K.AIR) D.rect(x, yy, 1, 8, '9'); if (L.g[r * W + c + 1] !== K.AIR) D.rect(x + 7, yy, 1, 8, '9'); continue; }
      this.slabTile(x, yy, k, th, c, S.crum.find(q => q.r === r && c >= q.c0 && c <= q.c1));
    }
    for (let rr = 0; rr < 7; rr++) for (let c = 1; c < 29; c++) if (L.g[(fi * Ph.FR + rr) * W + c] === K.CRATE) this.crateTile(c, fi * Ph.FR + rr, y + rr * TS);
  },
  slabTile(x, y, k, th, c, crum) {
    const sh = crum ? ((crum.t >> 1) % 2 ? 1 : -1) * (crum.t < 12 ? 1 : 0) : 0; x += sh;
    switch (k) {
      case K.CON: D.rect(x, y, 8, 8, th.slab[1]); D.rect(x, y, 8, 2, th.slab[0]); D.rect(x, y + 7, 8, 1, th.slab[2]); if (c % 3 === 0) D.px(x + 2, y + 4, th.slab[2]); break;
      case K.CRACK: D.rect(x, y, 8, 8, th.slab[1]); D.rect(x, y, 8, 2, th.slab[0]); D.rect(x, y + 7, 8, 1, th.slab[2]); D.px(x + 1 + c % 3, y + 2, '1'); D.px(x + 2 + c % 3, y + 3, '1'); D.px(x + 2 + c % 3, y + 4, '1'); D.px(x + 3 + c % 3, y + 5, '1'); D.px(x + 5, y + 3 + c % 2, '1'); D.px(x + 6, y + 2 + c % 2, '1'); break;
      case K.STEEL: D.rect(x, y, 8, 8, '9'); D.rect(x, y, 8, 2, '8'); D.rect(x, y + 6, 8, 2, '1'); D.rect(x, y + 3, 8, 2, '2'); if (c % 2) { D.px(x + 3, y + 1, '7'); D.px(x + 3, y + 6, '9'); } break;
      case K.GLASS: D.rect(x, y, 8, 8, 'A'); D.rect(x, y, 8, 1, 'x'); D.rect(x, y + 7, 8, 1, 'z'); D.px(x + (c * 3) % 6 + 1, y + 2, '7'); D.px(x + (c * 3) % 6 + 2, y + 3, 'x'); break;
      case K.REBAR: case K.REBAR2: D.rect(x, y, 8, 8, th.slab[1]); D.rect(x, y, 8, 2, th.slab[0]); for (let k2 = 1; k2 < 8; k2 += 3) D.rect(x, y + k2 + 1, 8, 1, k === K.REBAR2 ? 'c' : 'd'); if (k === K.REBAR2) { D.px(x + 3, y + 1, '1'); D.px(x + 4, y + 2, '1'); } break;
      case K.FOUND: D.rect(x, y, 8, 8, '9'); D.rect(x, y, 8, 2, th.slab[0]); D.rect(x, y + 2, 8, 1, '8'); D.rect(x + (c % 2) * 4, y + 4, 4, 1, '1'); break;
      case K.LADDER: D.rect(x, y, 8, 8, '1'); D.rect(x + 1, y, 1, 8, 'n'); D.rect(x + 6, y, 1, 8, 'n'); D.rect(x + 1, y + 3, 6, 1, 'm'); break;
      default: D.rect(x, y, 8, 8, '9');
    }
  },
  crateTile(c, r, y) {
    // the crate's top-left tile draws the whole 16×16 crate
    if (this.L.g[r * W + c - 1] === K.CRATE && !this.crateEdge(c, r)) return;
    if (this.L.g[(r - 1) * W + c] === K.CRATE) return;
    const x = c * TS;
    D.rect(x, y, 16, 16, '1'); D.rect(x + 1, y + 1, 14, 14, 'c'); D.rect(x + 1, y + 1, 14, 2, 'G'); D.rect(x + 2, y + 7, 12, 2, 'd');
    for (let k = 0; k < 10; k++) { D.px(x + 3 + k, y + 3 + k, 'd'); D.px(x + 3 + k, y + 4 + k, 'd'); }
    D.rect(x + 1, y + 13, 14, 2, 'd');
  },
  // crates are 2 wide: a tile whose left neighbour is also a crate is the crate's right half — unless crates stand side by side
  crateEdge(c, r) { const S = this.S; return S.en.some(e => e.k === 'crate' && !e.gone && e.c === c && (e.r === r || e.r - 1 === r)); },
  drawEnt(e) {
    const S = this.S, x = Math.round(e.x), y = this.sy(e.y), fl = e.dir < 0;
    const ts = TENANTS[this.def().tenant || 'robe'] || TENANTS.robe;
    switch (e.k) {
      case 'goon': {
        if (e.st === 'flat') { D.spr('goon_flat', x - 8, y - 6); break; }
        if (e.st === 'fly') { D.spr('goon_fly', x - 7, y - 14, { flip: fl }); break; }
        if (e.st === 'daze') { D.spr('goon_daze', x - 7, y - 18, { flip: fl }); for (let k = 0; k < 3; k++) { const a = S.frame / 8 + k * 2.1; D.spr('star', x - 2 + Math.cos(a) * 7, y - 24 + Math.sin(a) * 2); } break; }
        D.spr((e.t >> 3) % 2 ? 'goon2' : 'goon1', x - 7, y - 18, { flip: fl }); break;
      }
      case 'rat': if (e.st === 'flat') D.spr('rat_flat', x - 5, y - 6); else if (e.st === 'fly') D.spr('rat1', x - 5, y - 6, { flip: fl }); else D.spr((e.t >> 2) % 2 ? 'rat2' : 'rat1', x - 5, y - 6, { flip: fl }); break;
      case 'welder': if (e.st === 'flat') D.spr('goon_flat', x - 8, y - 6, { tint: { o: 'F', n: '9', b: 'F' } }); else if (e.st === 'fly') D.spr('welder', x - 7, y - 17, { flip: fl, rot: e.t / 4 }); else { D.spr(e.st === 'hot' && (e.t >> 1) % 2 ? 'welder_hot' : 'welder', x - 7, y - 17, { flip: fl }); if (e.st === 'daze') D.spr('star', x - 2, y - 23); } break;
      case 'tinbot': if (e.st === 'flat') D.spr('rat_flat', x - 5, y - 6, { tint: { 9: '8', s: 'p' } }); else D.spr(e.hopV ? 'tinbot2' : 'tinbot1', x - 5, y - 13, { flip: fl, rot: e.st === 'fly' ? e.t / 4 : 0 }); if (e.st === 'daze') D.spr('star', x - 2, y - 19); break;
      case 'dozy': D.spr((e.t >> 2) % 2 ? 'dozy2' : 'dozy1', x - 10, y - 13, { flip: e.dir > 0 }); break;
      case 'tenant': {
        const tint = { s: ts.s, d: ts.d };
        if (e.st === 'joy') D.spr('tenant_joy', x - 6, y - 18 - (e.t % 12 < 6 ? 2 : 0), { tint });
        else if (e.st === 'run') D.spr((e.t >> 2) % 2 ? 'tenant_run' : 'tenant', x - 6, y - 18, { tint, flip: e.dir < 0 });
        else if (e.st === 'fly') D.spr('tenant', x - 6, y - 18, { tint, rot: e.t / 4 });
        else { D.spr('tenant', x - 6, y - 18, { tint, flip: e.dir < 0 }); if ((S.frame >> 4) % 4 === 0) { D.text('HELP', x, y - 30, 'l', { a: 'c' }); } }
        break;
      }
      case 'cat': if (e.st === 'joy') D.spr('cat1', x - 5, y - 9 - (e.t % 12 < 6 ? 3 : 0)); else if (e.st === 'run') D.spr('cat2', x - 5, y - 9, { flip: e.dir < 0 }); else { D.spr((S.frame >> 5) % 2 ? 'cat2' : 'cat1', x - 5, y - 9, { flip: e.dir < 0 }); if ((S.frame >> 4) % 4 === 1) D.text('MEW', x, y - 20, 'l', { a: 'c' }); } break;
      case 'cash': D.spr('cash', x - 4, y - 8 - ((S.frame >> 3) % 2)); break;
      case 'helmet': D.spr('hat', x - 5, y - 5 - ((S.frame >> 3) % 2)); break;
      case 'jack': D.spr('jack', x - 4, y - 9); break;
      case 'mega': D.spr('mega', x - 4, y - 9 - ((S.frame >> 3) % 2)); break;
      case 'bomb':
        if (e.st === 'defused') { D.spr('bomb', x - 5, y - 10, { tint: { q: '9', 7: '8' } }); D.text('SAFE', x, y - 20 + Math.min(0, -e.t / 6), 'C', { a: 'c' }); break; }
        if (e.st === 'boom') { BBCardSafe('disc', x, y - 6, Math.min(36, e.t * 3), e.t % 4 < 2 ? 'l' : 'n'); break; }
        D.spr('bomb', x - 5, y - 10); D.rect(x - 7, y - 20, 15, 8, '1'); D.text(String(Math.max(0, Math.ceil((e.fuse || 0) / 60))), x, y - 19, e.st === 'tick' && (e.fuse >> 2) % 2 ? 'p' : 'l', { a: 'c', sh: false });
        if (e.st === 'tick' && (S.frame >> 2) % 2) D.px(x + 1, y - 11, 'l');
        break;
    }
  },
  drawShot(s) {
    const x = Math.round(s.x), y = this.sy(s.y);
    if (s.k === 'brick') { D.spr('brick', x - 4, y - 3); return; }
    D.spr('spark', x - 1, y - 1); D.px(x - Math.sign(s.vx) * 3, y, 'n'); D.px(x - Math.sign(s.vx) * 5, y, 'o');
  },
  drawDebris(d) {
    const x = Math.round(d.x), y = this.sy(d.y);
    if (d.st === 'warn') { if ((d.t >> 1) % 2) for (let k = 0; k < 3; k++) D.px(x - 1 + k, y + (d.t + k * 5) % 12, '8'); return; }
    D.spr('chunk', x - 3, y - 4);
  },
  drawPlayer() {
    const S = this.S, P = S.P, x = Math.round(P.x), y = this.sy(P.y), fl = P.face < 0;
    if (P.inv > 0 && S.mode === 'play' && (P.inv >> 2) % 2) return;
    const bare = !P.helm;
    let name, ham = null;
    if (S.mode === 'dying' || P.st === 'hurt') name = 'h_hurt';
    else if (P.st === 'pound') { name = P.wind > 0 ? 'h_wind' : (bare ? 'h_bareP' : 'h_pound'); ham = P.wind > 0 ? 'up' : 'down'; }
    else if (P.sw > 0) { name = bare ? 'h_bareS' : (P.st === 'ground' ? 'h_swing' : 'h_swingA'); ham = P.sw > 11 ? 'up' : 'side'; }
    else if (P.st === 'air' || P.st === 'climb') name = P.vy < 0 ? (bare ? 'h_bareJ' : 'h_jump') : (bare ? 'h_bareF' : 'h_fall');
    else if (Math.abs(P.vx) > 0.2) name = (S.frame >> 3) % 2 ? (bare ? 'h_bare1' : 'h_run1') : (bare ? 'h_bare2' : 'h_run2');
    else name = bare ? 'h_bare' : 'h_stand';
    if (S.mode === 'clear' && !S.boss) name = 'h_joy';
    const sx = x - 8, syy = y - 20;
    if (ham === 'up') D.spr('ham_up', fl ? sx + 9 : sx - 1, syy - 11, { flip: fl });
    if (S.mode === 'dying') { D.spr(name, sx, syy, { flip: fl, rot: S.t > 30 ? S.t / 6 : 0 }); return; }
    D.spr(name, sx, syy, { flip: fl });
    if (ham === 'down') D.spr('ham_down', sx + 4, y - 4);
    if (ham === 'side') D.spr('ham_side', fl ? sx - 12 : sx + 12, syy + 9, { flip: fl });
    if (P.st === 'pound' && P.mega && P.wind <= 0) { D.g.globalAlpha = 0.6; D.spr('ham_down', sx + 4, y - 4, { tint: 'n' }); D.g.globalAlpha = 1; }
  },
  drawBoss(B) {
    const S = this.S, L = this.L, fy = this.sy(L.bottom - 8);
    const flash = B.inv > 0 && (B.inv >> 2) % 2;
    if (B.k === 'bruno') {
      const x = Math.round(B.x), d = B.dir, bob = (B.t >> 2) % 2;
      // THE BULL: a big yellow dozer, the blade in front, Bruno in the cab behind it
      const body = flash ? '7' : 'm', dark = flash ? '6' : 'n';
      D.rect(x - 30, fy - 12, 60, 12, '1'); for (let k = -28; k < 28; k += 6) D.rect(x + k, fy - 10, 4, 8, (k + (B.t >> 1)) % 12 < 6 ? '9' : '8');   // treads
      D.rect(x - 26, fy - 26 - bob, 52, 14, '1'); D.rect(x - 25, fy - 25 - bob, 50, 12, body); D.rect(x - 25, fy - 15 - bob, 50, 2, dark);
      for (let k = -20; k < 20; k += 8) D.rect(x + k, fy - 22 - bob, 4, 4, '1');
      // the blade
      const bx = x + d * 30; D.rect(bx - (d > 0 ? 0 : 6), fy - 30, 6, 28, '1'); D.rect(bx - (d > 0 ? -1 : 5), fy - 29, 4, 26, '8'); D.rect(bx - (d > 0 ? -1 : 5), fy - 29, 4, 2, '7');
      // the cab: the roof is the target
      const cx = x - d * 12; D.rect(cx - 13, fy - 42 - bob, 26, 18, '1'); D.rect(cx - 12, fy - 41 - bob, 24, 16, body); D.rect(cx - 9, fy - 38 - bob, 18, 9, 'A'); D.rect(cx - 13, fy - 43 - bob, 26, 3, flash ? 'p' : 'q');
      // Bruno: hardhat, moustache
      D.rect(cx - 4, fy - 37 - bob, 9, 7, 'b'); D.rect(cx - 5, fy - 39 - bob, 11, 3, 'o'); D.rect(cx - 3, fy - 33 - bob, 7, 1, 'e'); D.px(cx + d * 2, fy - 35 - bob, '0');
      // exhaust stack
      D.rect(x + d * 4 - 2, fy - 36 - bob, 4, 10, '9'); if (B.t % 6 === 0) S.fx.push({ k: 'smoke', x: B.x + d * 4, y: L.bottom - 46, vx: -d * 0.3, vy: -0.6, t: 26 });
      if (B.inv > 0 || B.st === 'hurt') { for (let k = 0; k < 3; k++) { const a = S.t / 6 + k * 2.1; D.spr('star', cx - 2 + Math.cos(a) * 9, fy - 50 + Math.sin(a) * 3); } }
      // the life meter
      this.bossBar('BIG BRUNO', B);
    } else {
      const x = Math.round(B.x), h = Math.round(B.h || 0);
      if (B.st === 'seek') { for (let k = -2; k <= 2; k++) if ((S.t >> 2) % 2 || Math.abs(k) < 2) { D.px(x + k * 5, fy - 1, '1'); D.px(x + k * 5 + 1, fy - 2, '1'); } }
      if (h > 0) {
        const top = fy - h;
        // the column: a shaft of plates
        D.rect(x - 14, top + 12, 28, h - 12, '1'); for (let yy = top + 13; yy < fy; yy += 6) { D.rect(x - 13, yy, 26, 5, flash ? '7' : '8'); D.rect(x - 13, yy, 26, 1, '7'); D.rect(x - 2, yy + 1, 4, 3, 'q'); }
        if (B.st === 'open' || B.st === 'hurt' || B.st === 'sink') {
          // the dome open: Mr. Krush inside, shaking his fist
          D.rect(x - 15, top + 8, 30, 6, '1'); D.rect(x - 14, top + 9, 28, 4, 'm');
          D.rect(x - 11, top - 2, 22, 11, '1'); D.rect(x - 10, top - 1, 20, 10, flash ? '7' : 'x'); D.rect(x - 9, top, 6, 2, '7');
          D.rect(x - 4, top + 1, 9, 8, 'b'); D.rect(x - 5, top, 11, 2, '1'); D.rect(x - 3, top + 3, 2, 1, '0'); D.rect(x + 2, top + 3, 2, 1, '0'); D.rect(x - 2, top + 6, 5, 1, 'q');
          D.rect(x + 6 + ((S.t >> 3) % 2), top + 1, 3, 3, 'b');
        } else {
          // the drill bit, turning
          for (let k = 0; k < 14; k++) { const w = 14 - k; D.rect(x - w, top + 12 - k, w * 2, 1, (k + (S.t >> 1)) % 4 < 2 ? '8' : '9'); }
          D.px(x, top - 2, '7');
        }
      }
      this.bossBar('MR. KRUSH', B);
    }
  },
  bossBar(name, B) {
    D.rect(20, VY + 4, 200, 10, '0'); D.text(name, 24, VY + 5, 'l', { sh: false });
    const w = 90, x = 126; D.rect(x - 1, VY + 5, w + 2, 7, '7'); D.rect(x, VY + 6, w, 5, '1'); D.rect(x, VY + 6, Math.round(w * Math.max(0, B.hp) / B.max), 5, 'p');
  },
  drawCollapse() {
    const S = this.S, y = this.sy(S.col);
    if (y < VY - 40) return;
    const g = D.g, top = VY, bot = Math.min(SH, y);
    if (bot > top) {
      D.rect(0, top, SW, bot - top, '1');
      for (let yy = top; yy < bot; yy += 6) for (let x = ((yy * 7) % 12); x < SW; x += 12) D.rect(x, yy, 5, 3, (x + yy) % 3 ? '2' : '9');
    }
    // the ragged front, rolling dust
    for (let x = 0; x < SW; x += 4) { const h = 3 + ((x * 13 + (S.frame >> 2) * 5) % 7); D.rect(x, y - 2, 4, h, (x >> 2) % 3 ? '9' : '8'); }
    for (let k = 0; k < 10; k++) { const x = (k * 29 + S.frame * (k % 2 ? 0.7 : -0.5)) % 260 - 10, r = 5 + (k * 3) % 5; g.globalAlpha = 0.7; BBCardSafe('disc', x, y + 3 + (k % 3), r, k % 2 ? 'E' : '8'); g.globalAlpha = 1; }
    if (S.jack > 0) { for (const x of [40, 120, 200]) { D.rect(x - 2, y, 4, 10, '9'); D.rect(x - 5, y + 9, 10, 3, 'n'); } }
  },
  drawColGauge() {
    // the strip on the right wall: the tower, Hanna, and the front
    const S = this.S, L = this.L, x = 234, y0 = VY + 6, h = VH - 12, k = h / L.bottom;
    D.rect(x - 1, y0 - 1, 6, h + 2, '1'); D.rect(x, y0, 4, h, '2');
    const cy = Math.max(0, S.col) * k; D.rect(x, y0, 4, cy, '9');
    const py = S.P.y * k; D.rect(x - 1, y0 + py - 2, 6, 3, 'm');
    const near = S.P.y - S.col < FH * 1.3;
    if (near && (S.frame >> 3) % 2 && S.mode === 'play') D.text('DANGER', 120, VY + 4, 'p', { a: 'c' });
  },
  drawFx() {
    const S = this.S;
    for (const f of S.fx) {
      const x = Math.round(f.x), y = this.sy(f.y);
      switch (f.k) {
        case 'dust': D.rect(x - 1, y - 1, f.t > 10 ? 3 : 2, f.t > 10 ? 3 : 2, f.t > 12 ? 'E' : '8'); break;
        case 'smoke': D.rect(x - 2, y - 2, f.t > 14 ? 4 : 3, f.t > 14 ? 4 : 3, f.t > 16 ? '8' : '9'); break;
        case 'rock': D.rect(x - 1, y - 1, 3, 3, f.c || '9'); D.px(x - 1, y - 1, '1'); break;
        case 'plank': D.rect(x - 2, y, 5, 2, 'c'); D.px(x - 2, y, 'd'); break;
        case 'glass': D.px(x, y, 'x'); D.px(x + 1, y + 1, '7'); break;
        case 'spark': D.px(x, y, f.t > 8 ? 'l' : 'n'); break;
        case 'fire': D.rect(x - 2, y - 2, f.t > 14 ? 5 : 3, f.t > 14 ? 5 : 3, f.t > 18 ? 'l' : f.t > 10 ? 'n' : 'o'); break;
        case 'flame': D.rect(x - 1, y - 1, 3, 3, f.t > 8 ? 'l' : 'n'); break;
        case 'trail': D.g.globalAlpha = 0.4; D.rect(x - 4, y, 8, 14, '6'); D.g.globalAlpha = 1; break;
        case 'hat': D.spr('hat', x - 5, y - 3); break;
      }
    }
  },
  drawHud() {
    const S = this.S;
    D.rect(0, 0, SW, VY, '0');
    D.text('1UP', 4, 4, 'p'); D.text(D.num(S.score, 7), 32, 4, '7');
    D.text('HI', 132, 4, 'p'); D.text(D.num(Math.max(S.score, this.hi()), 7), 152, 4, 'l');
    // bottom: the floor, the POUND gauge, the lives
    const by = VY + VH; D.rect(0, by, SW, SH - by, '0');
    if (S.tut) { D.text('TUTORIAL ' + (S.tut.i + 1) + '/' + TUT.length, 4, by + 3, 'C'); return; }
    const fl = this.flLabel(Ph.floorOf(Math.max(0, S.P.y - 1)));
    D.text('FL', 4, by + 3, 'm'); D.text(fl, 24, by + 3, '7');
    D.text('POUND', 64, by + 3, 'p');
    const gx = 106, gw = 56, full = S.gauge >= 100; D.rect(gx - 1, by + 2, gw + 2, 9, '9'); D.rect(gx, by + 3, gw, 7, '1'); D.rect(gx, by + 3, Math.round(gw * S.gauge / 100), 7, full ? ((S.frame >> 2) % 2 ? 'l' : 'p') : 'q');
    if (full) D.text('MEGA', gx + gw / 2, by + 3, '0', { a: 'c', sh: false });
    for (let i = 0; i < Math.min(5, S.lives - 1); i++) D.spr('hat', 230 - i * 12 - 10, by + 4);
  },

  /* ---------------- the stage card: a blueprint, a hazard sign on crane chains, the elevator counting down ---------------- */
  drawIntro() {
    const S = this.S, t = S.t, Cd = window.BBCard, def = this.def(), n = S.stage + 1;
    const k = Cd.k, out = Cd.out;
    // the blueprint unrolls from the top
    const unroll = out(k(t, 0, 26)), bh = Math.round(226 * unroll), bx = 16, by = 34;
    Cd.dim(SW, SH, '0', 10);
    D.rect(bx - 2, by - 2, 208 + 4, bh + 4, '1'); D.rect(bx, by, 208, bh, 'A');
    const g = D.g; g.save(); g.beginPath(); g.rect(bx, by, 208, bh); g.clip();
    for (let x = bx; x < bx + 208; x += 8) D.rect(x, by, 1, 226, 'z'); for (let y = by; y < by + 226; y += 8) D.rect(bx, y, 208, 1, 'z');
    // the tower in section
    const tx = 74, tw = 92, floors = def.floors.length, fh = Math.min(10, Math.floor(176 / floors)), th = floors * fh, ty = by + 206 - th;
    for (let i = 0; i < floors; i++) { const yy = ty + i * fh; D.frame(tx, yy, tw, fh + 1, 'x'); if (i % 3 === 0) D.text(String(floors - i - (def.boss ? 1 : 0)), tx - 4, yy + Math.max(0, fh / 2 - 4), 'x', { a: 'r', sh: false }); }
    D.rect(tx - 10, by + 206, tw + 20, 2, 'x');
    // the red X and the arrow down, drawn on
    const kx = k(t, 30, 54);
    for (let i = 0; i < 30 * kx; i++) { D.rect(tx + i * tw / 30, ty + i * th / 30, 3, 3, 'p'); D.rect(tx + tw - i * tw / 30 - 3, ty + i * th / 30, 3, 3, 'p'); }
    const ka = k(t, 56, 80); if (ka > 0) { const ay = ty + 8 + (th - 24) * ka; D.rect(tx + tw + 10, ty + 4, 2, ay - ty - 4, 'l'); for (let j = 0; j < 5; j++) D.rect(tx + tw + 11 - j, ay + j, j * 2 + 1, 1, 'l'); }
    D.text(def.name, bx + 104, by + 8, 'x', { a: 'c', sh: false }); D.text('SEC. A-A', bx + 6, by + 214, '5', { sh: false }); D.text('KRUSH DEV.', bx + 202, by + 214, '5', { a: 'r', sh: false });
    g.restore();
    // the hazard sign comes down on two chains and swings
    const drop = Cd.bounce(k(t, 40, 76)), sw = t > 76 ? Cd.swing(t - 76, 50, 40) * 3 : 0, sgY = Math.round(-70 + 170 * drop), sgX = 120 + Math.round(sw);
    for (const cx of [sgX - 50, sgX + 50]) for (let yy = 0; yy < sgY; yy += 4) { D.rect(cx - 1, yy, 3, 3, '8'); D.px(cx, yy + 1, '1'); }
    D.rect(sgX - 78, sgY, 156, 52, '1'); D.rect(sgX - 76, sgY + 2, 152, 48, 'm');
    for (let x = 0; x < 152; x += 12) { g.save(); g.beginPath(); g.rect(sgX - 76, sgY + 2, 152, 48); g.clip(); for (let j = 0; j < 6; j++) D.rect(sgX - 76 + x + j, sgY + 2 + (j < 3 ? 0 : 43), 6, 5, '1'); g.restore(); }
    D.rect(sgX - 70, sgY + 9, 140, 34, '1'); D.rect(sgX - 69, sgY + 10, 138, 32, 'm');
    Cd.big('STAGE ' + Cd.num(S), sgX, sgY + 13, { s: 2, fill: ['1', '1'], sh: 'n', a: 'c' });
    D.text(def.name, sgX, sgY + 32, '1', { a: 'c', sh: false });
    // the elevator's floor display counts down from the top
    const ke = k(t, 90, 170), top = floors - (def.boss ? 1 : 0), cur = Math.max(1, Math.round(top - (top - 1) * ke));
    if (t > 86) { const ex = 120, ey = 268; D.rect(ex - 30, ey, 60, 22, '1'); D.rect(ex - 28, ey + 2, 56, 18, '0'); D.text('▼', ex - 18, ey + 7, (t >> 3) % 2 ? 'p' : 'q', { sh: false }); BBCardSafe('seg', ex + 10, ey + 5, String(cur).padStart(2, ' ') + 'F', 'p'); }
    if (t > 150 && (t >> 3) % 2) D.text('GO DOWN!', 120, 300, 'l', { a: 'c' });
    void n;
  },

  /* ---------------- between the stages ---------------- */
  drawClear() {
    const S = this.S, t = S.t, T0 = S.tally || {}, Cd = window.BBCard;
    if (S.tut) { D.rect(0, 130, SW, 40, '0'); D.text('TUTORIAL CLEAR!', 120, 140, 'C', { a: 'c' }); D.text('GOOD LUCK, HANNA!', 120, 154, '7', { a: 'c' }); return; }
    const k = Cd.out(Cd.k(t, 0, 24));
    Cd.dim(SW, SH, '0', Math.round(10 * k));
    // a blueprint sheet with the tally, then the ESCAPED stamp
    const x = 20, y = 40 + Math.round((1 - k) * 280), w = 200, h = 230;
    D.rect(x - 2, y - 2, w + 4, h + 4, '1'); D.rect(x, y, w, h, 'A');
    for (let xx = x; xx < x + w; xx += 8) D.rect(xx, y, 1, h, 'z'); for (let yy = y; yy < y + h; yy += 8) D.rect(x, yy, w, 1, 'z');
    D.text(this.def().name, 120, y + 10, 'x', { a: 'c', sh: false });
    D.rect(x + 10, y + 22, w - 20, 1, 'x');
    const row = (i, label, val, c) => { if (t < 50 + i * 30) return; D.text(label, x + 14, y + 40 + i * 24, '6', { sh: false }); D.text(val, x + w - 14, y + 40 + i * 24, c || '7', { a: 'r', sh: false }); };
    row(0, 'RESCUED', (T0.saved || 0) + '/' + (T0.of || 0), 'B');
    row(1, 'BEST DROP', 'FLOOR x' + Math.max(1, T0.best || 0), 'l');
    row(2, 'TIME BONUS', String(T0.time || 0), 'm');
    if (T0.perfect) row(3, 'ALL SAVED!', String(T0.perfect), 'p');
    D.text('SCORE', x + 14, y + 150, '6', { sh: false }); D.text(D.num(S.score, 7), x + w - 14, y + 150, '7', { a: 'r', sh: false });
    // the stamp slams down
    if (t > 190) {
      const ks = Cd.k(t, 190, 200), sc = 1 + (1 - ks) * 1.5, cx = 120, cy = y + 196;
      const g = D.g; g.save(); g.translate(cx, cy); g.rotate(-0.18); g.scale(sc, sc);
      D.rect(-62, -15, 124, 30, 'p'); D.rect(-60, -13, 120, 26, 'A'); D.rect(-58, -11, 116, 22, 'p'); D.rect(-56, -9, 112, 18, 'A');
      Cd.big('ESCAPED', 0, -7, { s: 2, fill: ['p', 'p'], a: 'c' });
      g.restore();
      if (t === 191) Chip.sfx('stamp');
    }
  },
  drawContinue() {
    const S = this.S, t = S.t, n = Math.max(0, 9 - Math.floor(t / 60)), Cd = window.BBCard;
    D.rect(0, 0, SW, SH, '0');
    for (let y = 0; y < SH; y += 6) for (let x = (y * 3) % 10; x < SW; x += 10) D.px(x, y, '1');
    Cd.big('CONTINUE?', 120, 30, { s: 2, fill: ['l', 'n'], ol: '1', sh: 'q', a: 'c' });
    // the detonator: a T-handle plunger, pushed a little further each second
    const push = (9 - n + (t % 60) / 60) / 10, bx = 120, by = 190;
    D.rect(bx - 40, by, 80, 50, '1'); D.rect(bx - 38, by + 2, 76, 46, 'q'); D.rect(bx - 38, by + 2, 76, 4, 'p'); D.rect(bx - 30, by + 14, 60, 20, 'r');
    D.text('TNT', bx, by + 20, 'l', { a: 'c', sh: false });
    const hy = by - 60 + Math.round(push * 56);
    D.rect(bx - 3, hy, 6, by - hy, '8'); D.rect(bx - 2, hy, 1, by - hy, '7');
    D.rect(bx - 34, hy - 8, 68, 10, '1'); D.rect(bx - 33, hy - 7, 66, 8, 'e'); D.rect(bx - 33, hy - 7, 66, 2, 'd');
    // the wire to the tower and the number
    for (let x = bx + 40; x < 230; x += 2) D.px(x, by + 40 + Math.round(Math.sin(x / 9) * 2), 'n');
    Cd.big(String(n), 120, 90, { s: 6, fill: ['l', 'm', 'n'], ol: '1', ow: 2, sh: 'q', a: 'c' });
    const yes = S.cs !== 1;
    D.text('YES', 80, 270, yes ? 'l' : '9', { a: 'c', s: 2 }); D.text('NO', 160, 270, !yes ? 'l' : '9', { a: 'c', s: 2 });
    D.text('▶', (yes ? 80 : 160) - 34, 274, 'p');
    D.text('CREDIT ' + S.cont, 120, 300, '7', { a: 'c' });
  },
  drawOver() {
    const S = this.S, t = S.t, Cd = window.BBCard;
    D.rect(0, 0, SW, SH, '0');
    // dust settling over a heap of rubble, the hardhat rolling to a stop on top
    const settle = Cd.out(Cd.k(t, 0, 120));
    for (let i = 0; i < 40; i++) { const x = (i * 53) % 240, y = 210 + ((i * 17) % 40); D.rect(x, y, 10 + i % 7, 6 + i % 5, i % 3 ? '9' : '8'); }
    D.rect(0, 250, SW, 70, '9'); for (let x = 0; x < SW; x += 6) D.rect(x, 250 - ((x * 7) % 11), 6, 12, x % 12 ? '8' : '9');
    const hx = 40 + Math.round(80 * settle), hy = 236 - Math.abs(Math.sin(t / 8)) * 10 * (1 - settle);
    D.spr('hat', hx - 5, Math.round(hy), {});
    { D.g.globalAlpha = 0.5 * (1 - settle); for (let i = 0; i < 12; i++) BBCardSafe('disc', (i * 41) % 240, 200 + (i % 4) * 12 - t * 0.2, 14, '8'); D.g.globalAlpha = 1; }
    if (t > 40) Cd.big('GAME OVER', 120, 110, { s: 3, fill: ['8', '9'], ol: '1', sh: '0', a: 'c' });
    if (t > 90) D.text('THE DUST SETTLES...', 120, 150, '8', { a: 'c' });
  },
  drawTheEnd() {
    const S = this.S, t = S.t, Cd = window.BBCard;
    // dawn over the city that is still standing; the tenants Hanna saved wave from the street
    const sky = ['I', 'H', 'v', 'u', 't', 'n', 'm', 'l'];
    for (let i = 0; i < 8; i++) D.rect(0, i * 26, SW, 26, sky[i]);
    BBCardSafe('disc', 120, 210, 34, 'l'); BBCardSafe('disc', 120, 210, 28, '7');
    for (let x = 0; x < SW; x += 18) { const h = 40 + ((x * 37) % 70); D.rect(x, 230 - h, 16, h, '2'); for (let y = 236 - h; y < 226; y += 6) for (let k = 2; k < 14; k += 5) if ((x + y + k) % 3) D.px(x + k, y, 'm'); }
    D.rect(0, 230, SW, 90, '1'); D.rect(0, 230, SW, 2, '9');
    for (let i = 0; i < 6; i++) { const x = 30 + i * 36, j = (t + i * 7) % 24 < 12 ? 2 : 0; D.spr('tenant_joy', x - 6, 248 - j, { tint: { s: 'swnyk8'[i], d: 'DdfmeD'[i] } }); }
    D.spr('h_joy', 112, 270 - ((t >> 3) % 2) * 2); D.spr('ham_up', 104, 259);
    Cd.big('THE END', 120, 40, { s: 3, fill: ['l', 'm', 'n'], ol: '1', sh: 'q', a: 'c' });
    if (t > 60) D.text('THANK YOU FOR PLAYING', 120, 78, '7', { a: 'c' });
    if (t > 120) D.text('SCORE ' + D.num(S.score, 7), 120, 94, 'l', { a: 'c' });
  },
  drawSelect() {
    const S = this.S;
    this.drawBackdropTitle(S.t);
    D.text('SELECT MODE', 120, 120, 'l', { a: 'c', s: 2 });
    const items = [['EASY', 'GENTLE COLLAPSE'], ['NORMAL', 'THE REAL DEAL'], ['ARCADE', 'NO CONTINUES'], ['TUTORIAL', 'LEARN TO DROP']];
    items.forEach(([a, b], i) => { const y = 154 + i * 30, on = S.sel === i; D.rect(36, y - 4, 168, 24, on ? '1' : '0'); if (on) D.frame(36, y - 4, 168, 24, 'm'); D.text(a, 120, y, on ? 'l' : '8', { a: 'c' }); D.text(b, 120, y + 10, on ? '6' : '9', { a: 'c', sh: false }); });
  },

  /* ---------------- attract ---------------- */
  drawBackdropTitle(t) {
    // the night skyline, the KRUSH tower lit, cracks running down it
    D.rect(0, 0, SW, SH, 'I');
    for (let i = 0; i < 50; i++) D.px((i * 97) % 240, (i * 41) % 140, i % 4 ? '5' : '7');
    for (let x = 0; x < SW; x += 14) { const h = 70 + ((x * 31) % 90); D.rect(x, SH - h, 13, h, '1'); for (let y = SH - h + 4; y < SH; y += 7) if (((x + y) >> 2) % 3) D.px(x + 4, y, '3'); }
    const tx = 92, tw = 56; D.rect(tx, 120, tw, 200, '2'); D.rect(tx + 2, 122, tw - 4, 198, '3');
    for (let y = 128; y < SH; y += 10) for (let x = tx + 6; x < tx + tw - 6; x += 9) D.rect(x, y, 5, 6, ((x + y + (t >> 4)) % 5) ? 'm' : '2');
    for (let k = 0; k < 12; k++) D.px(tx + 20 + Math.round(Math.sin(k) * 4), 124 + k * 6, '1');
    D.rect(tx - 4, 112, tw + 8, 10, '1'); D.text('KRUSH', 120, 113, 'q', { a: 'c', sh: false });
  },
  logo(cx, y) {
    // DEMOLITION over DROP: chunky letters with cracks, a falling hammer between
    const Cd = window.BBCard; if (!Cd) { D.text('DEMOLITION DROP', cx, y, 'm', { a: 'c' }); return; }
    Cd.big('DEMOLITION', cx, y - 18, { s: 2, fill: ['l', 'm', 'n'], ol: '1', ow: 1, ol2: 'q', sh: '0', a: 'c' });
    Cd.big('DROP', cx, y + 4, { s: 4, fill: ['p', 'q', 'r'], ol: '1', ow: 2, sh: '0', sd: 2, a: 'c' });
    // cracks across DROP
    D.rect(cx - 36, y + 18, 3, 1, '1'); D.rect(cx - 33, y + 19, 4, 1, '1'); D.rect(cx + 10, y + 12, 1, 4, '1'); D.rect(cx + 11, y + 16, 1, 5, '1');
    D.spr('ham_down', cx + 52, y - 2);
  },
  drawAttract() {
    const S = this.S, t = S.t;
    if (S.mode === 'title') {
      this.drawBackdropTitle(t);
      this.logo(120, 70);
      if ((t >> 5) % 2 === 0) D.text('PUSH START', 120, 140, '7', { a: 'c' });
      D.text('© 2026 CALMDUST', 120, 300, '6', { a: 'c' });
      // a little demo: Hanna dropping through the tower's floors
      const k = (t % 240) / 240, hy = 150 + Math.round(k * 150);
      D.spr(k * 8 % 1 < 0.5 ? 'h_pound' : 'h_fall', 112, hy - 20); D.spr('ham_down', 116, hy - 4);
      return;
    }
    if (S.mode === 'cast') {
      D.rect(0, 0, SW, SH, '0');
      D.text('- THE CAST -', 120, 16, 'l', { a: 'c' });
      const rows = [['h_stand', 'HANNA', 'ROOKIE WRECKER', 'm'], ['goon1', 'BRICK', 'KRUSH CREW', 'n'], ['rat1', 'RATTY', 'BASEMENT RAT', '8'], ['welder', 'SPARKY', 'WELDER', 'F'], ['tinbot1', 'TINBOT', 'SURVEY ROBOT', '8'], ['dozy1', 'DOZY', 'MINI DOZER', 'm'], ['tenant', 'TENANTS', 'SAVE THEM!', 'B']];
      rows.forEach(([sp, n, d, c], i) => { if (t < i * 30) return; const y = 40 + i * 36; D.spr(sp, 40 - SPR[sp][0].length / 2, y); D.text(n, 76, y + 2, c); D.text(d, 76, y + 12, '8', { sh: false }); });
      if (t > 230) { D.text('BOSS', 120, 292, 'p', { a: 'c' }); D.text('BIG BRUNO  -  MR. KRUSH', 120, 304, '7', { a: 'c' }); }
      return;
    }
    // best 10
    D.rect(0, 0, SW, SH, '0');
    const gm = S.board || 'normal', sc = this.scores(gm);
    D.text('BEST 10', 120, 20, 'l', { a: 'c', s: 2 }); D.text(gm.toUpperCase(), 120, 42, '6', { a: 'c' });
    sc.forEach((e, i) => { const y = 66 + i * 22, hl = S.hl && e.n + e.s === S.hl; const c = hl && (t >> 3) % 2 ? 'l' : i === 0 ? 'm' : '7'; D.text(String(i + 1).padStart(2, ' '), 36, y, c); D.text(e.n, 70, y, c); D.text(D.num(e.s, 7), 204, y, c, { a: 'r' }); });
  },
  drawEntry() {
    const S = this.S;
    D.rect(0, 0, SW, SH, '0');
    D.text('NAME ENTRY', 120, 40, 'l', { a: 'c', s: 2 });
    D.text('SCORE ' + D.num(S.score, 7), 120, 80, '7', { a: 'c' });
    S.name.forEach((ch, i) => { const x = 84 + i * 36, on = S.ni === i; D.rect(x - 12, 120, 24, 30, on ? '1' : '0'); D.frame(x - 12, 120, 24, 30, on && (S.t >> 3) % 2 ? 'm' : '9'); D.text(ch, x, 128, on ? 'l' : '7', { a: 'c', s: 2 }); });
    D.text('↑↓ LETTER  A NEXT  B BACK', 120, 180, '8', { a: 'c' });
  },
  drawStory() {
    const S = this.S, list = S.mode === 'opening' ? STORY_OPEN : STORY_END, pn = list[Math.min(S.sp, list.length - 1)], t = S.t;
    D.rect(0, 0, SW, SH, '0');
    // a picture per panel
    const px = 20, py = 30, pw = 200, ph = 160;
    D.rect(px - 2, py - 2, pw + 4, ph + 4, '7'); D.rect(px, py, pw, ph, 'I');
    const g = D.g; g.save(); g.beginPath(); g.rect(px, py, pw, ph); g.clip();
    this.storyPic(pn.sc, px, py, pw, ph, t);
    g.restore();
    pn.l.forEach((s, i) => { const shown = window.BBCard ? window.BBCard.type(s, t - i * 30, 1.2) : s; D.text(shown, 120, 214 + i * 14, '7', { a: 'c' }); });
    if (t > 60 && (t >> 4) % 2) D.text('A: NEXT', 120, 300, '9', { a: 'c' });
  },
  storyPic(sc, x, y, w, h, t) {
    const cx = x + w / 2;
    if (sc === 'city' || sc === 'dawn') {
      const dawn = sc === 'dawn';
      D.rect(x, y, w, h, dawn ? 'n' : 'I'); if (dawn) { D.rect(x, y, w, 40, 'u'); D.rect(x, y + 40, w, 40, 't'); BBCardSafe('disc', cx, y + 120, 26, 'l'); }
      for (let i = 0; i < 9; i++) { const bx = x + i * 24, bh = 40 + (i * 29) % 60; D.rect(bx, y + h - bh, 22, bh, dawn ? '2' : '1'); for (let yy = y + h - bh + 4; yy < y + h; yy += 6) D.px(bx + 6 + (yy % 3) * 4, yy, 'm'); }
      if (!dawn) { const k = (t % 90) / 90; BBCardSafe('disc', cx + 50, y + h - 40, 10 + k * 20, k < 0.5 ? 'l' : 'n'); D.text('BOOM!', cx + 50, y + 30, 'p', { a: 'c' }); }
      return;
    }
    if (sc === 'krush' || sc === 'boom') {
      D.rect(x, y, w, h, sc === 'boom' ? 'v' : 'H');
      // Mr. Krush: a fat man in a gold suit with a cigar and a detonator
      const by = y + 40;
      D.rect(cx - 30, by + 50, 60, 80, 'm'); D.rect(cx - 30, by + 50, 60, 6, 'n'); D.rect(cx - 4, by + 56, 8, 30, 'q');
      D.rect(cx - 20, by, 40, 48, 'b'); D.rect(cx - 22, by - 6, 44, 10, '1'); D.rect(cx - 12, by + 14, 8, 4, '0'); D.rect(cx + 6, by + 14, 8, 4, '0'); D.rect(cx - 14, by + 10, 10, 2, '1'); D.rect(cx + 4, by + 10, 10, 2, '1');
      D.rect(cx - 10, by + 32, 22, 4, 'q'); D.rect(cx + 12, by + 30, 18, 4, 'e'); D.px(cx + 30, by + 31, (t >> 3) % 2 ? 'n' : 'l');
      if (sc === 'boom') { for (let i = 0; i < 8; i++) BBCardSafe('disc', x + (i * 37) % w, y + 10 + (i * 23) % 40, 12, i % 2 ? 'l' : 'n'); }
      else { D.rect(cx + 34, by + 70, 20, 16, 'q'); D.rect(cx + 42, by + 56, 4, 14, '8'); D.rect(cx + 36, by + 54, 16, 4, 'e'); }
      return;
    }
    // Hanna with Big Betty on a rooftop at night
    D.rect(x, y, w, h, 'I'); for (let i = 0; i < 30; i++) D.px(x + (i * 67) % w, y + (i * 31) % 80, '7');
    D.rect(x, y + h - 30, w, 30, '9'); D.rect(x, y + h - 30, w, 2, '8');
    D.g.save(); D.g.translate(cx - 32, y + h - 30 - 80); D.g.scale(4, 4); D.spr('h_stand', 0, 0); D.spr('ham_up', -1, -11); D.g.restore();
  },
  // a Japanese dot-font hook is added with the i18n pass; the arcade text stays English
  ja() { return false; },
  snapshot() { return JSON.parse(JSON.stringify(this.S)); },
  restore(S) { this.S = S; this.L = Ph.makeLevel(ROOMS, this.def().floors); this.bakes = {}; for (const [i, k] of S.mods || []) this.L.g[i] = k; S.mode = 'ready'; S.t = 0; },
  canSave() { const m = this.S && this.S.mode; return !this.S.tut && !this.S.boss && (m === 'play' || m === 'ready'); },
  playing() { const m = this.S && this.S.mode; return !!m && !['title', 'cast', 'scores'].includes(m); },
};
// the exit door of the lobby: walking into it clears the stage
const stepPlayer0 = G.stepPlayer;
G.stepPlayer = function () {
  stepPlayer0.call(this);
  const S = this.S, L = this.L, P = S.P;
  if (S.mode === 'play' && L.exit && Math.abs(P.x - L.exit.x) < 8 && Math.abs(P.y - L.exit.y) < 4) {
    if (S.tut) { if (!S.tut.exit) S.tut.exit = 1; return; }
    Chip.sfx('door'); this.stageClear();
  }
};
// the exit door is painted in the lobby's bake
const floorBake0 = G.floorBake;
G.floorBake = function (fi) {
  const had = this.bakes[fi]; const c = floorBake0.call(this, fi);
  if (!had && this.L.exit && this.L.exit.floor === fi) {
    const g = c.getContext('2d'), prev = D.use(g), x = this.L.exit.x;
    D.rect(x - 12, 22, 24, 34, '1'); D.rect(x - 11, 23, 22, 33, 'C'); D.rect(x - 9, 25, 8, 31, 'B'); D.rect(x + 1, 25, 8, 31, 'B'); D.rect(x - 10, 14, 20, 8, 'i'); D.text('EXIT', x, 15, '7', { a: 'c', sh: false });
    D.use(prev);
  }
  return c;
};
function rngLocal(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
// BBCard helpers that may not exist (disc / seven-segment numbers)
function BBCardSafe(what, x, y, a, b) {
  const Cd = window.BBCard;
  if (what === 'disc') { if (Cd && Cd.disc) return Cd.disc(Math.round(x), Math.round(y), Math.round(a), b); const r = Math.round(a); for (let yy = -r; yy <= r; yy++) { const w = Math.floor(Math.sqrt(r * r - yy * yy)); D.rect(x - w, y + yy, w * 2 + 1, 1, b); } return; }
  if (what === 'seg') { D.text(a, x, y + 1, b, { sh: false }); }
}
BB.add(G);
})();
