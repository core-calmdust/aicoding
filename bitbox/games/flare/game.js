/* FLARE DIVE (id 'flare') — a descent into the dark for the BITBOX cabinet (TATE 240×320, scrolling down).
   claude/bitbox-flare-spec.md is the spec.
   Flint dives down the Abyss under Lantern Hollow to relight the Heartlight the Gloom swallowed. The shaft is black:
   only light shows it — GLIM the firefly's small glow around Flint, glow fungus, lanterns once lit, and the flares he
   drops. A flare falls ahead of him and lights what is below; it burns the webs, cracks crumbling rock, scorches what
   it hits, and the creatures of the dark are drawn to it. Thrown in the air it kicks him up a little — the one way to
   slow a fall. Landing on rock refills the flares. Each shaft ends at a beacon brazier; land by it to light it.
   Game state S is plain JSON (seeded RNG in S.seed): a saved game resumes exactly. */
(function () {
'use strict';
const { D, IN, rng } = BB;
const Ph = window.FlarePhys, STAGES = window.FlareStages, TUT = window.FlareTutorial || [], CHUNKS = window.FlareChunks, SPR = window.FlareSprites;
const T = Ph.T, K = Ph.K, TS = 8;
const SW = 240, SH = 320, FY = 16, FH = 292;   // the field: under the 16px HUD, over the 12px bar
BB.defSprites(SPR);

/* ---------------- tuning ---------------- */
const FL = {
  MAX0: 4, MAXMAX: 6,          // flares carried (a pouch adds one)
  LIFE: 330, FADE: 70,         // a flare burns this long; it dims over the last FADE frames
  R_FLY: 46, R_STICK: 56,      // its light falling / lying
  DROP_VY: 1.7, G: 0.2, MAXV: 5.6,
  LOB_VX: 2.1, LOB_VY: 2.8,    // thrown from the ground: forward and up
  CD: 9,                       // frames between throws
  HIT_COST: 45,                // burning a foe costs the flare this much life
};
const SENSE_R = 60;   // what is this close to Flint is felt, if not seen: its outline is remembered
const GLIM_R = 25, LANTERN_R = 44, FUNGUS_R = 15, CRYSTAL_R = 30, BEACON_R = 130;
const PTS = { gem: 100, biggem: 500, lantern: 500, stomp: 100, burn: 200, crumble: 10, web: 20, heart: 1000 };
const HEARTS0 = 3, HEARTS_MAX = 5, INV = 100;
const IDLE_T = 1500;          // dawdling this long (25 s) without going deeper stirs a shade from above

/* ---------------- the look of each shaft ---------------- */
const THEMES = {
  well: { back: ['1', '2'], rock: ['8', '9', '2', '1'], ledge: ['c', 'd', 'e'], crumb: ['8', '9', '2'], memo: '2', fog: 'I' },
  mine: { back: ['1', 'f'], rock: ['c', 'd', 'e', 'f'], ledge: ['n', 'c', 'd'], crumb: ['c', 'd', 'e'], memo: 'f', fog: 'f', timber: true },
  web: { back: ['1', 'I'], rock: ['5', '4', '3', '2'], ledge: ['6', '5', '4'], crumb: ['5', '4', '3'], memo: '2', fog: 'I', silk: true },
  lake: { back: ['1', 'A'], rock: ['y', 'z', 'A', '1'], ledge: ['x', 'y', 'z'], crumb: ['z', 'A', '1'], memo: 'A', fog: 'A', wet: true },
  maw: { back: ['0', 'f'], rock: ['9', '2', '1', '0'], ledge: ['d', 'e', 'f'], crumb: ['e', 'f', '1'], memo: 'f', fog: 'f', basalt: true },
};
// the story: Lantern Hollow lives on the rim of the Abyss, warmed by the Heartlight at its bottom
const OPENING = [
  { sc: 'town', l: ['LANTERN HOLLOW HANGS ON THE RIM', 'OF THE ABYSS, WARMED BY THE', 'HEARTLIGHT FAR BELOW.'] },
  { sc: 'gloom', l: ['ONE NIGHT THE GLOOM ROSE UP', 'AND SWALLOWED IT. EVERY LAMP', 'IN TOWN WENT OUT.'] },
  { sc: 'flint', l: ['FLINT PACKED HIS FLARES.', 'GLIM CAME ALONG TO LIGHT THE WAY.', 'DOWN, THEN. ALL THE WAY DOWN.'] },
];
const ENDING = [
  { sc: 'relit', l: ['THE HEARTLIGHT BURNS AGAIN.', 'ITS GLOW CLIMBS THE SHAFT,', 'LANTERN BY LANTERN.'] },
  { sc: 'dawn', l: ['ON THE RIM, THE TOWN WAKES', 'TO A WARM LIGHT FROM BELOW.', 'FLINT IS HOME.'] },
];

/* ---------------- light: the darkness is a black sheet with holes cut by the lights ---------------- */
// a hole of radius r: solid in the middle, a half-dither ring, a quarter-dither rim. Dithers follow the screen's pixel
// grid (the parity of where the hole is drawn), so overlapping lights mesh. Cached per radius and parity
const HOLES = new Map();
function hole(r, px, py) {
  const key = r * 4 + (px & 1) * 2 + (py & 1); let c = HOLES.get(key); if (c) return c;
  const n = r * 2 + 1; c = document.createElement('canvas'); c.width = n; c.height = n;
  const g = c.getContext('2d'), im = g.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const d = Math.hypot(x - r, y - r) / r, X = x + px, Y = y + py;
    const on = d < 0.6 || (d < 0.8 && ((X + Y) & 1) === 0) || (d < 1 && (X & 1) === 0 && (Y & 1) === 0 && ((X + Y) & 3) === 0);
    if (on) im.data[(y * n + x) * 4 + 3] = 255;
  }
  g.putImageData(im, 0, 0); HOLES.set(key, c); return c;
}
const hsh = (i, k) => { let x = (Math.imul(i + 1, 374761393) + Math.imul(k + 7, 668265263)) >>> 0; x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const disc = (g, cx, cy, r, c) => { g.fillStyle = BB.PAL[c]; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); g.fillRect(Math.round(cx) - w, Math.round(cy) + y, w * 2 + 1, 1); } };

/* ---------------- the shaft, baked once per stage (and patched when rock crumbles or webs burn) ---------------- */
function paintBack(g, th, c, r) {
  const x = c * TS, y = r * TS, P = (k, px, py, w, h) => { g.fillStyle = BB.PAL[k]; g.fillRect(x + px, y + py, w || 1, h || 1); };
  P(th.back[0], 0, 0, 8, 8);
  if (th.timber) { if (c % 6 === 2) P('f', 2, 0, 4, 8); if (r % 10 === 3) P('f', 0, 2, 8, 3); if (c % 6 === 2 && r % 10 === 3) P('e', 3, 2, 2, 3); return; }
  if (th.wet) { if ((c * 5 + r * 11) % 13 === 0) P('z', 3, 2, 1, 4); if ((c * 3 + r * 7) % 17 === 0) { P('z', 1, 6, 6, 1); P('A', 2, 7, 4, 1); } return; }
  if (th.basalt) { if ((c + (r >> 1)) % 4 === 0) P('1', 0, 0, 1, 8); if (r % 3 === 0) P('1', 0, 7, 8, 1); if ((c * 7 + r * 5) % 23 === 0) { P('e', 2, 3, 3, 1); P('o', 3, 3, 1, 1); } return; }
  if (th.silk) { if ((c * 7 + r * 3) % 11 === 0) { P('2', 0, 7, 8, 1); P('2', 3, 0, 1, 7); } return; }
  // stone courses (the well), fading to rough rock lower down
  const off = (r & 1) * 4; P(th.back[1], 0, 7, 8, 1); P(th.back[1], (off + 3) & 7, 0, 1, 7);
}
function paintTile(g, L, th, c, r) {
  const v = Ph.tile(L, c, r), x = c * TS, y = r * TS;
  const P = (k, px, py, w, h) => { g.fillStyle = BB.PAL[k]; g.fillRect(x + px, y + py, w || 1, h || 1); };
  g.clearRect(x, y, 8, 8); paintBack(g, th, c, r);
  const open = (dc, dr) => { const u = Ph.tile(L, c + dc, r + dr); return !(Ph.solid(u)) && u !== T.SPIKE; };
  if (v === T.SOLID || v === T.BEACON) {
    const [hi, mid, dk, deep] = th.rock;
    const inside = !open(0, -1) && !open(0, 1) && !open(-1, 0) && !open(1, 0);
    P(inside ? dk : mid, 0, 0, 8, 8);
    // texture: a couple of cracks / pebbles
    const h1 = hsh(c, r * 3), h2 = hsh(c * 5, r);
    P(inside ? deep : dk, (h1 * 6) | 0, (h2 * 6) | 0, 2, 1); if (h1 > 0.5) P(inside ? deep : dk, (h2 * 7) | 0, 3 + ((h1 * 4) | 0), 1, 2);
    if (!inside && h2 > 0.6) P(hi, (h1 * 7) | 0, (h2 * 3) | 0 + 2, 1, 1);
    if (open(0, -1)) { P(hi, 0, 0, 8, 1); P(mid, 0, 1, 8, 1); if (c & 1) P(hi, 2, 1, 2, 1); }
    if (open(0, 1)) { P(deep, 0, 7, 8, 1); P('1', ((c * 3) & 7), 7, 2, 1); }
    if (open(-1, 0)) P(hi, 0, 0, 1, 8);
    if (open(1, 0)) P(deep, 7, 0, 1, 8);
    if (v === T.BEACON) { P('F', 0, 0, 8, 2); P('m', 0, 0, 8, 1); if (c & 1) P('n', 3, 1, 2, 1); }
  } else if (v === T.PLAT) {
    const [a, b, d] = th.ledge;
    if (th.silk) { P(a, 0, 0, 8, 1); P(b, 0, 1, 8, 1); P(d, 0, 2, 8, 1); if (c & 1) P(a, 3, 3, 1, 2); return; }
    P('1', 0, 0, 8, 4); P(a, 0, 0, 8, 1); P(b, 0, 1, 8, 2); P(d, 0, 3, 8, 1); P('1', 7, 1, 1, 2);
    if (!(Ph.tile(L, c - 1, r) === T.PLAT)) P('9', 1, 4, 1, 3);
    if (!(Ph.tile(L, c + 1, r) === T.PLAT)) P('9', 6, 4, 1, 3);
  } else if (v === T.CRUMB) {
    const [a, b, d] = th.crumb;
    if (th.timber) {   // a mine crate
      P('1', 0, 0, 8, 8); P('c', 1, 1, 6, 6); P('d', 1, 3, 6, 1); P('d', 1, 5, 6, 1); P('n', 1, 1, 6, 1); P('e', 2, 2, 1, 4); P('e', 5, 2, 1, 4); return;
    }
    P('1', 0, 0, 8, 8); P(b, 1, 1, 6, 6); P(a, 1, 1, 6, 1); P(a, 1, 1, 1, 5); P(d, 4, 1, 1, 3); P(d, 2, 4, 3, 1); P(d, 5, 5, 1, 2);
  } else if (v === T.WEB) {
    P('9', 0, (c + r) & 1 ? 3 : 4, 8, 1); P('9', (c * 3 + r) & 7, 0, 1, 8);
    P('6', ((c + r * 3) & 3) + 1, 1, 1, 1); P('8', 0, 0, 1, 1); P('8', 7, 7, 1, 1); P('8', 3, 6, 2, 1); P('8', 5, 2, 1, 1);
  } else if (v === T.SPIKE) {
    for (let i = 0; i < 8; i += 4) { P('9', i + 1, 4, 2, 4); P('8', i + 1, 2, 2, 2); P('7', i + 1, 1, 1, 1); P('6', i + 2, 3, 1, 2); }
  } else if (v === T.WATER) {
    P('A', 0, 0, 8, 8); if ((c * 3 + r) % 5 === 0) P('z', (c * 7) & 7, 3, 2, 1);
    if (!(Ph.tile(L, c, r - 1) === T.WATER)) { P('x', 0, 0, 8, 1); P('y', 0, 1, 8, 1); P('z', 0, 2, 8, 1); }
  } else if (v === T.LAVA) {
    P('o', 0, 0, 8, 8); P('q', 0, 5, 8, 3); if ((c + r) & 1) P('n', 2, 3, 3, 1); else P('n', 5, 4, 2, 1);
    if (!(Ph.tile(L, c, r - 1) === T.LAVA)) { P('l', 0, 0, 8, 1); P('m', 0, 1, 8, 1); P('n', 0, 2, 8, 1); P('l', (c * 5) & 7, 1, 2, 1); }
  }
}
// the remembered outline: a lit tile's open edges, kept faint on the black after the light has gone
function paintMemo(g, L, th, c, r) {
  const v = Ph.tile(L, c, r), x = c * TS, y = r * TS; if (!(Ph.top(v)) && v !== T.SPIKE) return;
  g.fillStyle = BB.PAL[th.memo];
  const open = (dc, dr) => { const u = Ph.tile(L, c + dc, r + dr); return !Ph.top(u) && u !== T.SPIKE; };
  if (v === T.SPIKE) { g.fillRect(x + 1, y + 3, 1, 1); g.fillRect(x + 5, y + 3, 1, 1); return; }
  if (open(0, -1)) g.fillRect(x, y, 8, 1);
  if (v === T.PLAT || v === T.WEB) return;
  if (open(0, 1)) g.fillRect(x, y + 7, 8, 1);
  if (open(-1, 0)) g.fillRect(x, y, 1, 8);
  if (open(1, 0)) g.fillRect(x + 7, y, 1, 8);
}

/* ---------------- the game ---------------- */
const RECKEY = 'flare';
const G = {
  id: 'flare', name: 'FLARE DIVE', screen: 'tate', w: SW, h: SH, color: '#f29b1d',
  music: window.FlareMusic,
  get cab() { return window.FLARE_CAB || null; },
  resumeSong(S) { return this.def().music; },
  saveLabel(S) { return 'STAGE ' + (S.stage + 1) + ' ' + Math.floor(this.depthOf(S.P ? S.P.y : 0)) + 'M'; },
  padLabels: { a: 'jump', b: 'flFlare' },
  howKeys(touch) {
    return touch ? [['← →', 'flkMove'], ['A', 'flkJump'], ['B', 'flkFlare'], ['↓', 'flkDive']]
      : [['← → / A D', 'flkMove'], ['Z / Space', 'flkJump'], ['X / Shift', 'flkFlare'], ['↓', 'flkDive']];
  },
  i18n: window.FlareI18n || {},
  S: null, L: null, terr: null, memo: null, dark: null, bakedFor: null,

  boot() { this.S = this.attractState(); },
  // a stage as it is played: as made (STORY, EASY), or a layout drawn from the pool (NORMAL, DAILY: gen.js, spec §12)
  def() {
    const S = this.S; if (S.tut) return TUT[S.tut.i];
    const base = STAGES[S.stage], code = S.lay && S.lay[S.stage]; if (!code || !window.FlareGen) return base;
    const c = this._lay; if (c && c.stage === S.stage && c.code === code) return c.def;
    const def = Object.assign({}, base, { chunks: window.FlareGen.build(base, code) }); this._lay = { stage: S.stage, code, def }; return def;
  },
  // the mode as the player knows it (the boards and the stage card): gm 'normal' is STORY, 'gen' is NORMAL
  modeName(gm, day) { return gm === 'gen' ? 'NORMAL' : gm === 'daily' ? 'DAILY ' + this.dayText(day) : 'STORY'; },
  dayText(day) { day = day || (window.FlareGen ? window.FlareGen.today() : ''); return day.slice(0, 4) + '.' + day.slice(4, 6) + '.' + day.slice(6); },
  tutNote: 'flNote',
  attractState() { return { mode: 'title', t: 0 }; },
  // DAILY keeps a board for the day (the day the dive began, UTC); the boards of days gone are dropped when one is written
  boardKey(gm, day) { return gm === 'gen' ? RECKEY + '-gen' : gm === 'daily' ? RECKEY + '-daily-' + (day || (window.FlareGen ? window.FlareGen.today() : '')) : RECKEY; },
  scores(gm, day) { if (gm == null) { gm = this.S && this.S.gm || 'normal'; if (day == null && this.S) day = this.S.day; } const r = BB.load(); return (r.scores && r.scores[this.boardKey(gm, day)]) || [{ n: 'FLT', s: 50000 }, { n: 'GLM', s: 40000 }, { n: 'DIV', s: 30000 }, { n: 'LMP', s: 25000 }, { n: 'ABY', s: 20000 }, { n: 'EMB', s: 15000 }, { n: 'WCK', s: 10000 }, { n: 'BAT', s: 7000 }, { n: 'BIT', s: 4000 }, { n: 'BOX', s: 2000 }]; },
  hi(gm) { return this.scores(gm)[0].s; },
  MODES: ['normal', 'gen', 'daily'],   // STORY, NORMAL, DAILY (EASY and ARCADE were taken off the select, 2026-12-13)
  contStock() { const r = BB.load(), n = (r.plays && r.plays[RECKEY]) || 0; return Math.min(3, 2 + Math.floor(n / 4)); },
  selectMode() { const r = BB.load(), g = r.gm && r.gm[RECKEY], fresh = !(r.plays && r.plays[RECKEY]) && !(r.tut && r.tut[RECKEY]); this.S = { mode: 'select', t: 0, sel: fresh ? this.MODES.length : Math.max(0, this.MODES.indexOf(g)) }; },
  // the DEBUG MENU (js/debug.js, F3 in a build still being made): any depth, any round; the ending
  dbg: {
    stages() { return STAGES.map(s => s.name); }, rounds: 9, hold: { lives: 'hearts' },
    jump(i, o) { const S = this.S; S.tut = null; S.stage = i; S.beaconT = 0; if (o.round) S.round = o.round; this.loadStage(true); },
    extra: [{ l: 'ENDING', run(o) { this.newGame(o.mode); const S = this.S; S.stage = STAGES.length - 1; this.loadStage(true); S.mode = 'ending'; S.t = 0; S.sp = 0; Chip.stop(); Chip.play('story'); } }],
  },
  newGame(gm) {
    gm = gm === 'gen' || gm === 'daily' ? gm : 'normal';
    // NORMAL draws a layout of every stage for this game; DAILY draws today's (UTC), the same for everyone, and its seed too
    const FG = window.FlareGen, day = gm === 'daily' && FG ? FG.today() : null;
    const seed = day ? FG.daySeed(day) : (Math.random() * 2 ** 32) >>> 0;
    const lay = FG && (gm === 'gen' || day) ? FG.pick(day ? seed : (Math.random() * 2 ** 32) >>> 0, STAGES.length) : null;
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    this.S = { mode: 'opening', t: 0, sp: 0, stage: 0, score: 0, hearts: HEARTS0, maxF: FL.MAX0, nextLife: 30000, seed, sid: Date.now(), gm, cont: gm === 'daily' ? 0 : this.contStock(), conts: 0, depth0: 0 }; BB.dipRun(this.S, this.id); this.S.hearts = Math.min(HEARTS_MAX, this.S.lv0);   // the operator's DIP settings (core.js)
    if (lay) this.S.lay = lay; if (day) this.S.day = day;
    Chip.stop(); Chip.play('story');
  },
  // depth in metres: a tile is a metre, counted from the rim across the stages
  depthOf(y) { const S = this.S; return (S.depth0 || 0) + Math.max(0, y) / TS; },
  loadStage(fresh) {
    const S = this.S, def = this.def();
    this.L = Ph.makeLevel(def, CHUNKS);
    if (fresh) {
      S.gone = []; S.got = this.L.things.map(() => 0); S.lit = this.L.things.map(t => t.pre ? 1 : 0);
      S.fl = []; S.boss = null; S.lanterns = this.L.things.filter(t => t.k === 'lantern' && !t.pre).length; S.litN = 0; S.gems = 0;
      S.flares = S.maxF; S.frame = 0;
      S.en = this.L.spawns.map((s, i) => this.mkFoe(s, i));
    }
    for (const i of S.gone) this.L.g[i] = T.E;
    this.lavaLights();
    this.resetPlayer();
    this.bake();
    if (S.tut) { S.hearts = HEARTS0; S.beaconT = 0; S.tut.retry = 0; S.mode = 'ready'; S.t = 0; Chip.stop(); if (this.onTut) this.onTut(); return; }
    S.mode = 'intro'; S.t = 0;
    Chip.stop(); Chip.play('start');
  },
  // the lava's own glow: a light every few tiles along each pool's surface
  lavaLights() {
    const L = this.L; L.lava = [];
    for (let r = 0; r < L.H; r++) for (let c = 0; c < L.W; c++) if (Ph.tile(L, c, r) === T.LAVA && Ph.tile(L, c, r - 1) !== T.LAVA && c % 3 === 1) L.lava.push({ x: c * TS + 4, y: r * TS + 2 });
  },
  resetPlayer(at) {
    const S = this.S, L = this.L;
    S.P = Ph.newPlayer(L); S.P.inv = INV; S.P.hurt = 0;
    if (at) { S.P.x = at.x; S.P.y = at.y; }
    S.cam = Math.max(0, Math.min(S.P.y - 100, L.H * TS - FH)); S.camMax = S.cam; S.idle = 0;
    S.fx = S.fx || []; S.pops = S.pops || []; S.chain = 0; S.cd = 0; S.burn = S.burn || []; S.crumb = S.crumb || {}; S.shake = 0;
    S.safe = { x: S.P.x, y: S.P.y };
  },
  mkFoe(s, i) {
    const e = { id: i, type: s.type, x: s.x, y: s.y, x0: s.x, y0: s.y, dir: (s.c * 7 + s.r) % 2 ? 1 : -1, st: 'idle', t: 0, vx: 0, vy: 0, hp: 1 };
    if (s.type === 'bat') e.st = 'hang';
    if (s.type === 'shade') e.hp = 40;
    if (s.type === 'dangler') { e.ph = (s.c * 13 + s.r * 7) % 100 / 100; e.len = 40 + (s.c * 5) % 24; }
    if (s.type === 'eel') {   // its pool: the water to either side on its row
      const L = this.L; let a = s.c, b = s.c; while (Ph.tile(L, a - 1, s.r) === T.WATER) a--; while (Ph.tile(L, b + 1, s.r) === T.WATER) b++;
      e.xa = a * TS + 7; e.xb = (b + 1) * TS - 7; e.y = s.y - 2; e.y0 = e.y; e.st = 'swim';
    }
    if (s.type === 'ember') { e.st = 'sink'; e.t = (s.c * 37) % 90; e.y = s.y + 6; e.y0 = e.y; }
    return e;
  },

  /* ---------------- the baked shaft ---------------- */
  bake() {
    const L = this.L, th = THEMES[this.def().theme], H = L.H * TS;
    for (const k of ['terr', 'memo']) { if (!this[k]) this[k] = document.createElement('canvas'); this[k].width = SW; this[k].height = H; }
    const g = this.terr.getContext('2d'); g.imageSmoothingEnabled = false;
    for (let r = 0; r < L.H; r++) for (let c = 0; c < L.W; c++) paintTile(g, L, th, c, r);
    this.memo.getContext('2d').clearRect(0, 0, SW, H);
    this.seen = new Uint8Array(L.W * L.H);
    if (!this.dark) { this.dark = document.createElement('canvas'); this.dark.width = SW; this.dark.height = FH; }
    this.bakedFor = this.S.sid + ':' + this.S.stage;
  },
  // a tile changed (crumbled, burned): repaint it and its neighbours, forget its outline
  patch(c, r) {
    const L = this.L, th = THEMES[this.def().theme], g = this.terr.getContext('2d'), m = this.memo.getContext('2d');
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const cc = c + dc, rr = r + dr; if (cc < 0 || cc >= L.W || rr < 0 || rr >= L.H) continue;
      paintTile(g, L, th, cc, rr); m.clearRect(cc * TS, rr * TS, TS, TS); if (this.seen[rr * L.W + cc]) paintMemo(m, L, th, cc, rr);
    }
  },
  remove(idx) {
    const L = this.L; if (L.g[idx] === T.E) return; L.g[idx] = T.E; this.S.gone.push(idx); this.patch(idx % L.W, Math.floor(idx / L.W));
  },

  /* ---------------- lights ---------------- */
  lights() {
    const S = this.S, L = this.L, out = [], f = S.frame;
    if (S.P && S.mode !== 'dying') out.push({ x: S.P.x, y: S.P.y - 8, r: GLIM_R + ((f >> 3) % 3 === 0 ? 1 : 0), k: 'glim' });
    for (const fl of S.fl) { const r = this.flareR(fl); if (r > 3) out.push({ x: fl.x, y: fl.y - 3, r, k: 'flare' }); }
    L.things.forEach((t, i) => {
      if (t.k === 'lantern' && S.lit[i]) out.push({ x: t.x, y: t.y - 6, r: LANTERN_R + ((f + i * 7) >> 4) % 2, k: 'lantern' });
      else if (t.k === 'fungus') out.push({ x: t.x, y: t.y - 3, r: FUNGUS_R, k: 'fungus' });
      else if (t.k === 'crystal' && S.glow && S.glow[i] > 0) out.push({ x: t.x, y: t.y - 4, r: Math.round(CRYSTAL_R * Math.min(1, S.glow[i] / 120)), k: 'crystal' });
    });
    if (L.lava) for (const l of L.lava) if (l.y > S.cam - 30 && l.y < S.cam + FH + 30) out.push({ x: l.x, y: l.y, r: 22 + ((f + l.x) >> 4) % 2, k: 'lava' });
    for (const e of S.en) if (e.type === 'ember' && e.st === 'leap' && e.y > S.cam - 20 && e.y < S.cam + FH + 20) out.push({ x: e.x, y: e.y - 4, r: 20, k: 'fire' });
    for (const b of S.burn) out.push({ x: (b % L.W) * TS + 4, y: Math.floor(b / L.W) * TS + 4, r: 14, k: 'fire' });
    if (S.beaconT) out.push({ x: L.beacon.x, y: L.beacon.y - 16, r: Math.min(BEACON_R, 20 + S.beaconT * 2), k: 'beacon' });
    if (this.bossLights) this.bossLights(out);
    return out;
  },
  flareR(fl) {
    if (fl.st === 'dead') return 0;
    const base = fl.st === 'stick' ? FL.R_STICK : FL.R_FLY, left = fl.life - fl.t;
    let r = base * Math.min(1, left / FL.FADE); if (fl.wet) r *= 0.8;
    return Math.max(0, Math.round(r + ((fl.t >> 2) % 3 === 0 ? 1 : 0) - (left < FL.FADE && (fl.t >> 1) & 1 ? 2 : 0)));
  },
  // lit by something other than GLIM's own little glow (lanterns, flares, fires...)
  litBy(x, y, lights, glim) { for (const l of lights) { if (!glim && l.k === 'glim') continue; const dx = x - l.x, dy = y - l.y; if (dx * dx + dy * dy < (l.r * 0.8) ** 2) return true; } return false; },

  addScore(n, x, y, c) {
    const S = this.S; S.score += n; if (x != null) S.pops.push({ x, y, t: 50, n: String(n), c: c || '7' });
    if (S.score >= S.nextLife * BB.ext(S)) { S.nextLife += 50000; if (S.hearts < HEARTS_MAX) { S.hearts++; Chip.sfx('heart'); S.pops.push({ x: S.P.x, y: S.P.y - 30, t: 80, n: 'HEART UP!', c: 'p' }); } }
  },

  /* ================= step ================= */
  step() {
    const S = this.S; S.t++;
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores') return this.stepAttract();
    if (S.mode === 'entry') return this.stepEntry();
    if (S.mode === 'select') return this.stepSelect();
    if (S.mode === 'continue') return this.stepContinue();
    if (S.mode === 'gameover') { if (S.t > (S.fin ? 900 : 320) || (S.t > (S.fin ? 150 : 70) && (IN.p('a') || IN.p('st')))) this.afterGame(); return; }
    if (S.mode === 'opening' || S.mode === 'ending') return this.stepStory();
    S.frame++;
    if (S.mode === 'intro') { this.stepFx(); if (S.t > 150 || (S.t > 40 && IN.p('a'))) { S.mode = 'ready'; S.t = 0; } return; }
    if (S.mode === 'ready') { if (S.t === 1) Chip.play(this.def().music); this.stepFx(); this.mark(); if (S.t > 50) { S.mode = 'play'; S.t = 0; } return; }
    if (S.mode === 'dying') return this.stepDying();
    if (S.mode === 'clear') return this.stepClear();
    if (S.mode === 'tutdone') { this.stepFx(); if (S.t === 20) Chip.play('clear'); if (S.t > 260 || (S.t > 60 && (IN.p('a') || IN.p('st')))) this.endTutorial(true); return; }
    this.stepPlay();
    if (S.tut) this.stepTut();
  },
  stepPlay() {
    const S = this.S, L = this.L, P = S.P;
    const lights = this.lights();
    // ---- Flint ----
    const inp = { l: IN.h('l'), r: IN.h('r'), d: IN.h('d'), jp: IN.p('a'), jh: IN.h('a'), stall: false };
    if (P.hurt > 0) { P.hurt--; inp.l = inp.r = false; inp.jp = false; }
    // a flare
    if (S.cd > 0) S.cd--;
    if (IN.p('b') && S.cd === 0) {
      if (S.flares > 0) { this.throwFlare(inp); if (!P.gnd) inp.stall = true; }
      else { Chip.sfx('empty'); S.cd = 12; S.pops.push({ x: P.x, y: P.y - 22, t: 30, n: 'EMPTY', c: '8' }); }
    }
    const wasG = P.gnd, oy = P.y, vy0 = P.vy;
    const ev = Ph.step(P, inp, L);
    for (const e of ev) {
      if (e === 'jump') Chip.sfx('jump');
      else if (e === 'land') this.landed(vy0);
      else if (e === 'drop') Chip.sfx('drop');
      else if (e === 'swim') Chip.sfx('swim');
      else if (e === 'splash') { Chip.sfx('splash'); this.splash(P.x, Math.floor(P.y / TS) * TS); }
    }
    if (P.inv > 0) P.inv--;
    // the top of the view is a lid: there is no climbing back up the shaft
    if (P.y - K.BODY < S.cam + 2) { P.y = S.cam + 2 + K.BODY; if (P.vy < 0) P.vy = 0; }
    // crumbling rock under the feet
    if (P.gnd && P.stand >= 0 && L.g[P.stand] === T.CRUMB) { S.crumb[P.stand] = (S.crumb[P.stand] || 0) + 1; if (S.crumb[P.stand] === 2) Chip.sfx('creak'); }
    for (const k in S.crumb) { const i = +k; if (L.g[i] !== T.CRUMB) { delete S.crumb[k]; continue; } if (S.crumb[k] > 0 && !(P.gnd && P.stand === i)) S.crumb[k]++; if (S.crumb[k] > 16) { delete S.crumb[k]; this.crumble(i); } }
    // the camera follows him down, never up
    const want = Math.min(L.H * TS - FH, P.y - 104);
    if (want > S.cam) S.cam = Math.min(want, S.cam + Math.max(1, (want - S.cam) * 0.25));
    if (this.bossCam) this.bossCam();
    if (S.cam > S.camMax + 8) { S.camMax = S.cam; S.idle = 0; } else S.idle++;
    if (!S.tut && S.idle === IDLE_T || (!S.tut && S.idle > IDLE_T && (S.idle - IDLE_T) % 600 === 0)) this.stir();
    // pick-ups
    this.takeThings();
    // hazards
    if (!P.inv) { const hz = Ph.hazard(L, P); if (hz) { this.hurt(hz === 'lava' ? 2 : 1); P.vy = -3; P.gnd = false; } }
    this.stepFlares(lights);
    this.stepFoes(lights);
    if (this.bossStep) this.bossStep(lights);
    this.stepBurn();
    this.stepFx();
    this.mark(lights);
    if (S.mode !== 'play') return;
    // the beacon: land on its floor to light it
    if (L.beacon && P.gnd && P.stand >= 0 && L.g[P.stand] === T.BEACON) this.reachBeacon();
  },
  throwFlare(inp) {
    const S = this.S, P = S.P;
    S.flares--; S.cd = FL.CD;
    const dir = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
    const f = { x: P.x, y: P.y - 4, vx: 0, vy: 0, st: 'fly', t: 0, life: FL.LIFE, hit: [], wet: 0 };
    if (P.gnd) { f.vx = P.face * FL.LOB_VX; f.vy = -FL.LOB_VY; f.y = P.y - 10; }
    else { f.vx = dir * 0.9 + P.vx * 0.2; f.vy = Math.max(P.vy, 0) + FL.DROP_VY; f.y = P.y + 1; P.throwT = 10; }
    S.fl.push(f); Chip.sfx('throw');
    for (let i = 0; i < 4; i++) S.fx.push({ k: 'spark', x: f.x, y: f.y, vx: (i - 1.5) * 0.6, vy: -0.6 - i * 0.2, t: 12 });
  },
  landed(vy) {
    const S = this.S, P = S.P;
    Chip.sfx(vy > 4 ? 'thud' : 'land'); this.dust(P.x, P.y, vy > 4 ? 6 : 3);
    if (vy > 4.2) S.shake = 4;
    if (S.chain >= 3) { const b = S.chain * 100; this.addScore(b, P.x, P.y - 34, 'm'); S.pops.push({ x: P.x, y: P.y - 44, t: 70, n: S.chain + ' CHAIN', c: 'l' }); Chip.sfx('chain'); }
    S.chain = 0;
    const v = this.L.g[P.stand];
    if (v !== T.WEB && S.flares < S.maxF) { S.flares = S.maxF; Chip.sfx('refill'); }
    if (v === T.SOLID || v === T.PLAT || v === T.BEACON) S.safe = { x: P.x, y: P.y };
  },
  crumble(i) {
    const L = this.L, S = this.S, x = (i % L.W) * TS + 4, y = Math.floor(i / L.W) * TS + 4;
    this.remove(i); Chip.sfx('crumble'); this.addScore(PTS.crumble);
    const th = THEMES[this.def().theme];
    for (let k = 0; k < 6; k++) S.fx.push({ k: 'rock', x: x + (k - 3), y, vx: (k - 2.5) * 0.4, vy: -1 - (k % 3) * 0.4, t: 30, c: th.crumb[k % 3] });
  },
  ignite(i) {
    const S = this.S, L = this.L; if (L.g[i] !== T.WEB || S.burn.includes(i)) return;
    S.burn.push(i); (S.burnT = S.burnT || {})[i] = 0; Chip.sfx('ignite');
  },
  stepBurn() {
    const S = this.S, L = this.L; if (!S.burn.length) return;
    const next = [];
    for (const i of S.burn) {
      const t = ++S.burnT[i];
      if (t === 5) for (const d of [-1, 1, -L.W, L.W]) { const j = i + d; if (j >= 0 && j < L.g.length && L.g[j] === T.WEB && !S.burn.includes(j) && !next.includes(j) && Math.abs((j % L.W) - (i % L.W)) <= 1) next.push(j); }
      if (t === 18) { this.remove(i); this.addScore(PTS.web); }
      if ((t & 3) === 0) S.fx.push({ k: 'ember', x: (i % L.W) * TS + 2 + (t * 3) % 5, y: Math.floor(i / L.W) * TS + 6, vx: 0, vy: -0.5, t: 16 });
    }
    for (const j of next) { S.burn.push(j); S.burnT[j] = 0; }
    S.burn = S.burn.filter(i => S.burnT[i] < 18 || L.g[i] === T.WEB);
    S.burn = S.burn.filter(i => S.burnT[i] < 18);
    if (!S.burn.length) S.burnT = {};
  },
  takeThings() {
    const S = this.S, L = this.L, P = S.P;
    L.things.forEach((t, i) => {
      if (S.got[i]) return;
      if (!(Math.abs(t.x - P.x) < 8 && t.y - 4 > P.y - 18 && t.y - 6 < P.y + 2)) return;
      if (t.k === 'gem' || t.k === 'biggem') { S.got[i] = 1; S.gems++; this.addScore(PTS[t.k], t.x, t.y - 14, t.k === 'biggem' ? 'm' : 'x'); Chip.sfx(t.k === 'biggem' ? 'biggem' : 'gem'); this.sparkle(t.x, t.y - 4, t.k === 'biggem' ? 10 : 5); }
      else if (t.k === 'heart') { S.got[i] = 1; if (S.hearts < HEARTS_MAX) { S.hearts++; S.pops.push({ x: t.x, y: t.y - 14, t: 60, n: 'HEART!', c: 'p' }); } else this.addScore(PTS.heart, t.x, t.y - 14, 'p'); Chip.sfx('heart'); this.sparkle(t.x, t.y - 4, 8); }
      else if (t.k === 'pouch') { S.got[i] = 1; if (S.maxF < FL.MAXMAX) S.maxF++; S.flares = S.maxF; S.pops.push({ x: t.x, y: t.y - 14, t: 70, n: 'FLARE +1', c: 'n' }); Chip.sfx('heart'); this.sparkle(t.x, t.y - 4, 8); }
    });
  },
  hurt(n) {
    const S = this.S, P = S.P; if (P.inv || S.mode !== 'play') return;
    S.hearts -= n || 1; P.inv = INV; P.hurt = 14; S.shake = 8; S.chain = 0;
    Chip.sfx('hurt'); this.sparkle(P.x, P.y - 8, 8);
    if (S.hearts <= 0) { S.hearts = 0; this.die(); }
  },
  // push Flint sideways (knocked back) without pushing him into rock
  shove(dx) {
    const P = this.S.P, L = this.L, s = Math.sign(dx);
    for (let i = 0; i < Math.abs(dx); i++) { const nx = P.x + s; if ([1, 7, 13].some(h => Ph.solid(Ph.at(L, nx + s * K.HALFW, P.y - h)))) break; P.x = nx; }
  },
  die() { const S = this.S; S.mode = 'dying'; S.t = 0; Chip.stop(); Chip.sfx('die'); S.P.vy = -3; S.shake = 12; },
  stepDying() {
    const S = this.S, P = S.P;
    if (S.t > 30) { P.vy = Math.min(4, P.vy + 0.18); P.y += P.vy; }
    if (S.t === 40) Chip.play('miss');
    this.stepFx();
    if (S.tut && S.t > 120) { this.loadStage(true); return; }
    if (S.t > 190) {
      if (S.cont > 0) { S.mode = 'continue'; S.t = 0; Chip.stop(); Chip.play('cont'); }
      else { S.mode = 'gameover'; S.t = 0; Chip.play('over'); }
    }
  },
  // the dark stirs: a shade seeps out of the rock above Flint if he dawdles
  stir() {
    const S = this.S, P = S.P;
    const e = this.mkFoe({ type: 'shade', x: P.x < 120 ? 200 : 40, y: S.cam + 10, c: 0, r: 0 }, 1000 + S.frame); e.st = 'seep'; e.hunt = 1;
    S.en.push(e); Chip.sfx('stir'); S.pops.push({ x: 120, y: S.cam + 60, t: 100, n: 'THE DARK STIRS...', c: 'w' });
  },

  /* ---- flares ---- */
  stepFlares(lights) {
    const S = this.S, L = this.L;
    for (const f of S.fl) {
      f.t++;
      if (f.st === 'dead') continue;
      if (f.t >= f.life) { f.st = 'dead'; f.t = 0; continue; }
      if (f.st === 'fly') {
        const wet = Ph.at(L, f.x, f.y) === T.WATER;
        if (wet && !f.wet) { f.wet = 1; f.vy *= 0.4; Chip.sfx('fizz'); }
        f.vy = Math.min(wet ? 1.0 : FL.MAXV, f.vy + (wet ? 0.04 : FL.G));
        // x: walls bounce it back
        const nx = f.x + f.vx;
        if (Ph.solid(Ph.at(L, nx, f.y - 2))) { f.vx = -f.vx * 0.4; } else f.x = nx;
        // y: it lands on floors (rock and ledges); webs catch fire, crumbling rock cracks
        const ny = f.y + f.vy;
        if (f.vy > 0) {
          for (let r = Math.floor(f.y / TS) + 1; r * TS <= ny; r++) {
            const c = Math.floor(f.x / TS), v = Ph.tile(L, c, r), i = r * L.W + c;
            if (v === T.WEB) { this.ignite(i); continue; }
            if (v === T.CRUMB) { this.crumble(i); f.vy *= 0.5; continue; }
            if (Ph.top(v)) { f.y = r * TS; f.st = 'stick'; f.vx = 0; f.vy = 0; Chip.sfx('clank'); break; }
            if (v === T.LAVA) { f.st = 'dead'; f.t = 0; Chip.sfx('fizz'); break; }
          }
          if (f.st === 'fly') f.y = ny;
        } else { f.y = ny; if (Ph.solid(Ph.at(L, f.x, f.y - 6))) { f.vy = 0.5; } }
        if (f.y > L.H * TS + 20) f.st = 'dead';
        if ((f.t & 1) === 0) S.fx.push({ k: 'smoke', x: f.x + Math.sin(f.t * 0.7), y: f.y - 8, vx: 0, vy: -0.15, t: 26 });
      }
      // what the fire touches
      const c = Math.floor(f.x / TS), r = Math.floor((f.y - 2) / TS);
      for (const [dc, dr] of [[0, 0], [-1, 0], [1, 0], [0, 1]]) { const i = (r + dr) * L.W + c + dc; if (Ph.tile(L, c + dc, r + dr) === T.WEB) this.ignite(i); }
      L.things.forEach((t, i) => { if (t.k === 'lantern' && !S.lit[i] && Math.abs(t.x - f.x) < 14 && Math.abs(t.y - 6 - f.y) < 16) this.lightLantern(i); });
    }
    S.fl = S.fl.filter(f => !(f.st === 'dead' && f.t > 50) && f.y < S.cam + FH + 200);
    if (S.fl.length > 12) S.fl.splice(0, S.fl.length - 12);
    // crystals keep the light that touches them
    if (L.things.some(t => t.k === 'crystal')) { S.glow = S.glow || {}; L.things.forEach((t, i) => { if (t.k !== 'crystal') return; if (this.litBy(t.x, t.y - 4, lights, false)) S.glow[i] = 420; else if (S.glow[i] > 0) S.glow[i]--; }); }
  },
  lightLantern(i) {
    const S = this.S, t = this.L.things[i]; S.lit[i] = 1; S.litN++; if (S.tut) S.tut.lantern = 1;
    this.addScore(PTS.lantern, t.x, t.y - 22, 'm'); Chip.sfx('lantern'); this.sparkle(t.x, t.y - 6, 10);
    if (S.litN === S.lanterns && S.lanterns > 1) { S.pops.push({ x: 120, y: t.y - 40, t: 100, n: 'ALL LANTERNS LIT!', c: 'l' }); }
  },

  /* ---- the creatures of the dark ---- */
  box(e) {
    const B = { bat: [6, 7], slug: [5, 7], spine: [5, 8], moth: [6, 7], dangler: [4, 6], shade: [6, 10], eel: [6, 5], crab: [6, 6], ember: [3, 6] }[e.type] || [5, 8];
    const yb = e.type === 'bat' && e.st === 'hang' ? e.y : e.type === 'dangler' ? e.y + 2 : e.type === 'shade' || e.type === 'moth' || e.type === 'bat' ? e.y + 2 : e.y;
    return { x0: e.x - B[0], x1: e.x + B[0], y0: yb - B[1], y1: yb };
  },
  stepFoes(lights) {
    const S = this.S, L = this.L, P = S.P;
    const flares = S.fl.filter(f => f.st !== 'dead' && f.life - f.t > 20);
    const nearFlare = (x, y, rad) => { let best = null, bd = rad * rad; for (const f of flares) { const d = (f.x - x) ** 2 + (f.y - y) ** 2; if (d < bd) { bd = d; best = f; } } return best; };
    const spd = BB.rk(S, 0.08);   // one speed for every mode (EASY's slower foes went with EASY, 2026-12-13); the DIP rank moves it (core.js BB.rk)
    for (const e of S.en) {
      if (e.st === 'dead') continue;
      // asleep until the view is near: nothing stirs far below the screen
      if (e.y > S.cam + FH + 40 && e.st !== 'fly') continue;
      if (e.y < S.cam - 60 && e.type !== 'shade') { e.st = 'dead'; continue; }
      e.t++;
      if (e.st === 'burnt' || e.st === 'squash') { e.vy += 0.2; e.y += e.vy; e.x += e.vx; if (e.t > 50) e.st = 'dead'; continue; }
      if (e.stun > 0) e.stun--;
      if (e.type === 'slug' || e.type === 'spine') {
        const sp = (e.type === 'slug' ? 0.32 : 0.22) * spd, nx = e.x + e.dir * sp;
        const ahead = Ph.top(Ph.at(L, nx + e.dir * 5, e.y + 1)), wall = Ph.solid(Ph.at(L, nx + e.dir * 6, e.y - 4));
        if (!ahead || wall) e.dir = -e.dir; else e.x = nx;
        if (!Ph.top(Ph.at(L, e.x, e.y + 1))) { e.vy = Math.min(3, e.vy + 0.2); e.y += e.vy; for (let r = Math.floor((e.y - e.vy) / TS) + 1; r * TS <= e.y; r++) if (Ph.top(Ph.at(L, e.x, r * TS + 1))) { e.y = r * TS; e.vy = 0; break; } } else e.vy = 0;
      } else if (e.type === 'bat') {
        if (e.st === 'hang') {
          if (this.litBy(e.x, e.y - 4, lights, false) || (Math.abs(P.x - e.x) < 44 && P.y > e.y - 20 && P.y < e.y + 70)) { e.st = 'fly'; e.t = 0; e.vy = 0.6; Chip.sfx('bat'); }
          continue;
        }
        const f = nearFlare(e.x, e.y, 120), tx = f ? f.x + Math.cos(e.t / 9) * 12 : P.x, ty = f ? f.y - 8 + Math.sin(e.t / 9) * 8 : P.y - 8;
        const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1, top = (f ? 1.5 : 1.05) * spd;
        e.vx += dx / d * 0.08; e.vy += dy / d * 0.08 + Math.sin(e.t / 6) * 0.03;
        const v = Math.hypot(e.vx, e.vy); if (v > top) { e.vx *= top / v; e.vy *= top / v; }
        e.x += e.vx; e.y += e.vy; e.dir = e.vx > 0 ? 1 : -1; e.lured = !!f;
        if (Ph.solid(Ph.at(L, e.x, e.y))) { e.x -= e.vx * 2; e.vx = -e.vx; }
      } else if (e.type === 'moth') {
        // drawn to any flare in sight; on one, it smothers it (it burns out three times as fast)
        const f = nearFlare(e.x, e.y, 160);
        if (f) {
          const dx = f.x - e.x, dy = f.y - 8 - e.y, d = Math.hypot(dx, dy) || 1;
          if (d < 6) { e.x = f.x + Math.sin(e.t / 3) * 2; e.y = f.y - 7; f.t += 2; e.on = 1; if (e.t % 20 === 0) Chip.sfx('flutter'); }
          else { e.on = 0; e.x += dx / d * 1.3 * spd; e.y += dy / d * 1.3 * spd + Math.sin(e.t / 5) * 0.5; }
        } else { e.on = 0; const dx = P.x - e.x, dy = P.y - 10 - e.y, d = Math.hypot(dx, dy) || 1; const wake = d < 110; if (wake) { e.x += dx / d * 0.5 * spd + Math.sin(e.t / 13) * 0.6; e.y += dy / d * 0.5 * spd + Math.cos(e.t / 9) * 0.5; } else { e.x = e.x0 + Math.sin(e.t / 40) * 20; e.y = e.y0 + Math.sin(e.t / 23) * 6; } }
        e.dir = Math.sin(e.t / 8) > 0 ? 1 : -1;
      } else if (e.type === 'dangler') {
        const k = ((S.frame / 150 + e.ph) % 1 + 1) % 1, s = Math.max(0, Math.min(1, 0.5 - 0.65 * Math.cos(k * Math.PI * 2)));
        e.y = Math.round(e.y0 - e.len + e.len * s);
      } else if (e.type === 'crab') {
        // a light close by makes it pull its crystal back in for a while: then it can be stomped
        if (e.hide > 0) e.hide--;
        if (this.litBy(e.x, e.y - 4, lights.filter(l => l.k === 'flare' && Math.hypot(l.x - e.x, l.y - e.y) < 30), false)) { if (!e.hide) Chip.sfx('clank'); e.hide = 150; }
        if (!e.hide) {
          const sp = 0.5 * spd * (Math.abs(P.y - e.y) < 20 ? 1.6 : 1), nx = e.x + e.dir * sp;   // it scuttles at Flint on its own floor
          if (Math.abs(P.y - e.y) < 20 && Math.abs(P.x - e.x) < 80 && (P.x - e.x) * e.dir < 0 && e.t % 40 === 0) e.dir = -e.dir;
          const ahead = Ph.top(Ph.at(L, nx + e.dir * 6, e.y + 1)), wall = Ph.solid(Ph.at(L, nx + e.dir * 7, e.y - 4));
          if (!ahead || wall) e.dir = -e.dir; else e.x = nx;
        }
      } else if (e.type === 'eel') {
        // patrols its pool; a swimmer in reach gets lunged at
        const inPool = Ph.inWater(L, P.x, P.y) && Math.abs(P.y - e.y) < 40 && P.x > e.xa - 20 && P.x < e.xb + 20;
        if (e.st === 'swim') {
          e.x += e.dir * 0.45 * spd; if (e.x < e.xa) { e.x = e.xa; e.dir = 1; } if (e.x > e.xb) { e.x = e.xb; e.dir = -1; }
          e.y = e.y0 + Math.sin(e.t / 12) * 2;
          if (inPool && e.t > 40 && Math.abs(P.x - e.x) < 64) { e.st = 'lunge'; e.t = 0; e.dir = P.x > e.x ? 1 : -1; Chip.sfx('splash'); }
        } else {
          if (e.t < 14) e.x -= e.dir * 0.3;   // coils back
          else { e.x += e.dir * 2.2 * spd; e.y += Math.sign(P.y - 6 - e.y) * 0.5; }
          e.x = Math.max(e.xa, Math.min(e.xb, e.x)); e.y = Math.max(e.y0 - 10, Math.min(e.y0 + 12, e.y));
          if (e.t > 50) { e.st = 'swim'; e.t = 0; }
        }
      } else if (e.type === 'ember') {
        // under the lava, then a leap up and a fall back in
        if (e.st === 'sink') { e.y = e.y0; if (e.t > 110 && Math.abs(P.x - e.x) < 140) { e.st = 'leap'; e.t = 0; e.vy = -(4.6 + (e.id % 3) * 0.35); Chip.sfx('fizz'); } }
        else { e.vy += 0.12; e.y += e.vy; if (e.t % 3 === 0) S.fx.push({ k: 'ember', x: e.x + ((e.t * 7) % 5) - 2, y: e.y - 2, vx: 0, vy: 0.2, t: 14 }); if (e.vy > 0 && e.y >= e.y0) { e.y = e.y0; e.st = 'sink'; e.t = 0; this.splash(e.x, e.y - 6); } }
      } else if (e.type === 'shade') {
        const lit = this.litBy(e.x, e.y - 6, lights, true);
        if (e.st === 'seep') { e.y += 0.5; if (e.t > 40) e.st = 'idle'; }
        if (lit) { e.hp--; e.fade = 1; if (e.hp <= 0) { this.kill(e, 'light'); continue; } if (e.t % 10 === 0) Chip.sfx('hiss'); }
        else {
          e.fade = 0; e.hp = Math.min(40, e.hp + 0.25);
          const near = Math.hypot(P.x - e.x, P.y - e.y) < 150 || e.hunt;
          if (near) { const dx = P.x - e.x, dy = P.y - 8 - e.y, d = Math.hypot(dx, dy) || 1, v = (e.hunt ? 0.75 : 0.55) * spd; e.x += dx / d * v; e.y += dy / d * v + Math.sin(e.t / 11) * 0.2; }
        }
      }
    }
    // flares scorch what they hit
    for (const f of S.fl) {
      if (f.st === 'dead') continue;
      for (const e of S.en) {
        if (e.st === 'dead' || e.st === 'burnt' || e.st === 'squash' || f.hit.includes(e.id)) continue;
        if (e.type === 'bat' && e.st === 'hang' && f.st === 'stick') continue;
        const b = this.box(e);
        if (f.x > b.x0 - 2 && f.x < b.x1 + 2 && f.y > b.y0 && f.y - 6 < b.y1) {
          f.hit.push(e.id); f.t = Math.min(f.life - 1, f.t + FL.HIT_COST);
          if (e.type === 'moth' && f.st === 'stick') continue;   // a moth on a lying flare smothers it instead
          if (e.type === 'crab') { e.hide = 150; f.vx = -f.vx; Chip.sfx('clank'); continue; }   // its crystal turns a flare
          if (e.type === 'ember' || (e.type === 'eel' && e.st === 'swim' && f.st === 'stick')) continue;
          this.kill(e, 'flare', lights);
        }
      }
    }
    // Flint against them
    if (S.mode !== 'play') return;
    const pb = { x0: P.x - 4, x1: P.x + 4, y0: P.y - 13, y1: P.y };
    for (const e of S.en) {
      if (e.st === 'dead' || e.st === 'burnt' || e.st === 'squash') continue;
      if (e.y > S.cam + FH + 40) continue;
      if (e.type === 'ember' && e.st === 'sink') continue;
      const b = this.box(e);
      if (pb.x1 <= b.x0 || pb.x0 >= b.x1 || pb.y1 <= b.y0 || pb.y0 >= b.y1) continue;
      const fromAbove = P.vy > 0.2 && P.y - P.vy <= b.y0 + 4;
      if (fromAbove && e.type !== 'shade') {
        if (e.type === 'spine' || e.type === 'ember' || (e.type === 'crab' && !e.hide)) { P.vy = -K.BOUNCE * 0.8; P.gnd = false; this.hurt(e.type === 'ember' ? 2 : 1); continue; }
        P.vy = -K.BOUNCE; P.gnd = false; P.jumping = 0;
        this.kill(e, 'stomp', lights);
        if (S.flares < S.maxF) S.flares++;
        continue;
      }
      if (!P.inv) { this.hurt(1); P.vx = 0; P.vy = -2.2; P.gnd = false; }
    }
  },
  kill(e, how, lights) {
    const S = this.S;
    if (S.tut) { if (how === 'stomp') S.tut.stomp = 1; else if (how === 'flare') S.tut.burn = 1; }
    if (how === 'stomp') S.chain++;
    else if (!S.P.gnd) S.chain++;
    // a foe taken in the dark (lit only by GLIM, or not at all) is worth double
    const blind = how === 'stomp' && lights && !this.litBy(e.x, e.y - 4, lights, false);
    const base = how === 'flare' ? PTS.burn : how === 'light' ? 300 : PTS.stomp * Math.min(8, Math.max(1, S.chain));
    const pts = base * (blind ? 2 : 1);
    this.addScore(pts, e.x, e.y - 16, blind ? 'l' : how === 'flare' ? 'n' : '7');
    if (blind) S.pops.push({ x: e.x, y: e.y - 26, t: 50, n: 'BLIND!', c: 'w' });
    if (how === 'light') { e.st = 'dead'; Chip.sfx('banish'); for (let i = 0; i < 10; i++) S.fx.push({ k: 'wisp', x: e.x + (i - 5), y: e.y - 6 + (i % 3), vx: (i - 5) * 0.15, vy: -0.4 - (i % 4) * 0.2, t: 30 }); return; }
    e.st = how === 'flare' ? 'burnt' : 'squash'; e.t = 0; e.vy = how === 'flare' ? -1.5 : -2; e.vx = (e.x < S.P.x ? -0.6 : 0.6);
    Chip.sfx(how === 'flare' ? 'burn' : 'stomp');
    this.sparkle(e.x, e.y - 4, 6);
  },
  reachBeacon() {
    const S = this.S; if (S.mode !== 'play') return;
    if (S.tut) { if (!S.beaconT) { S.beaconT = 1; Chip.sfx('beacon'); } S.tut.beacon = 1; return; }
    S.mode = 'clear'; S.t = 0; S.beaconT = 1; Chip.stop(); Chip.sfx('beacon');
    S.bonus = { lan: S.litN, of: S.lanterns, all: S.litN === S.lanterns && S.lanterns > 0, flares: S.flares };
  },
  stepClear() {
    const S = this.S, B = S.bonus;
    S.beaconT++; this.stepFx(); this.mark();
    if (S.t === 60) Chip.play('clear');
    if (S.t === 130) this.addScore(B.lan * 500);
    if (S.t === 170 && B.all) { this.addScore(3000); Chip.sfx('chain'); }
    if (S.t === 210) this.addScore(B.flares * 200);
    if (S.t > 330) {
      S.depth0 = this.depthOf(this.L.H * TS);
      if (S.stage === STAGES.length - 1) { S.mode = 'ending'; S.t = 0; S.sp = 0; Chip.play('story'); return; }
      S.stage++; S.beaconT = 0; this.loadStage(true);
    }
  },

  /* ---- particles ---- */
  dust(x, y, n) { for (let i = 0; i < n; i++) this.S.fx.push({ k: 'dust', x: x + (i - n / 2) * 3, y: y - 1, vx: (i - n / 2) * 0.3, vy: -0.3 - (i % 2) * 0.2, t: 16 }); },
  sparkle(x, y, n) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; this.S.fx.push({ k: 'spark', x, y, vx: Math.cos(a) * 1.2, vy: Math.sin(a) * 1.2, t: 18 }); } },
  splash(x, y) { for (let i = 0; i < 8; i++) { const a = Math.PI * (0.15 + 0.7 * i / 7); this.S.fx.push({ k: 'drop', x, y, vx: Math.cos(a) * 1.1, vy: -Math.sin(a) * 2, t: 24 }); } },
  stepFx() {
    const S = this.S; if (!S.fx) return;
    for (const f of S.fx) { f.x += f.vx; f.y += f.vy; f.vy += f.k === 'drop' || f.k === 'rock' ? 0.15 : f.k === 'smoke' || f.k === 'ember' || f.k === 'wisp' ? 0 : 0.03; f.t--; }
    S.fx = S.fx.filter(f => f.t > 0); if (S.fx.length > 160) S.fx.splice(0, S.fx.length - 160);
    for (const p of S.pops) { p.t--; if (p.t > 30) p.y -= 0.4; }
    S.pops = S.pops.filter(p => p.t > 0);
    if (S.shake > 0) S.shake--;
  },
  // what the lights touch is remembered: its outline stays, faint, on the black
  mark(lights) {
    const S = this.S, L = this.L; if (!L || !this.seen || BB.ahead) return;   // (not from the frame worked out ahead, app.js presentAhead)
    lights = lights || this.lights();
    const m = this.memo.getContext('2d'), th = THEMES[this.def().theme];
    for (const l of lights) {
      if (l.k === 'fungus' && S.frame % 30) continue;
      const rr = l.k === 'glim' ? SENSE_R : l.r * 0.85, c0 = Math.max(0, Math.floor((l.x - rr) / TS)), c1 = Math.min(L.W - 1, Math.floor((l.x + rr) / TS)), r0 = Math.max(0, Math.floor((l.y - rr) / TS)), r1 = Math.min(L.H - 1, Math.floor((l.y + rr) / TS));
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const i = r * L.W + c; if (this.seen[i]) continue;
        const dx = c * TS + 4 - l.x, dy = r * TS + 4 - l.y; if (dx * dx + dy * dy > rr * rr) continue;
        this.seen[i] = 1; paintMemo(m, L, th, c, r);
      }
    }
  },

  /* ---- the tutorial: short shafts, one thing each (stages.js TUT); the line comes from the hall's words ---- */
  startTutorial() {
    this.S = { mode: 'ready', t: 0, stage: 0, score: 0, hearts: HEARTS0, maxF: FL.MAX0, nextLife: 1e9, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm: 'normal', cont: 0, conts: 0, depth0: 0, tut: { i: 0, ok: 0 } };
    this.loadStage(true); Chip.hold(this.def().music, () => this.S.tut);
  },
  tutInfo() { const S = this.S; return S && S.tut ? { key: TUT[S.tut.i].key, n: S.tut.i + 1, of: TUT.length, ok: !!S.tut.ok } : null; },
  tutLines() {   // the line set in the arcade font, when every letter is in it (else in the hall's dot letters, { u: 1 })
    const S = this.S; if (!S || !S.tut) return null;
    const k = (this.tutKeys && this.tutKeys()) || { J: 'Z', F: 'X' }, sub = s => s.replace(/\{J\}/g, k.J).replace(/\{F\}/g, k.F);
    const t = this.tutStr && this.tutStr(TUT[S.tut.i].key); if (!t) return null;
    const u = sub(t).replace(/[‘’]/g, "'").toUpperCase();
    // letters the arcade font lacks (kana, kanji, hangul, devanagari, arabic) or too long: the hall's dot letters (js/tutfont.js)
    for (const ch of u) if (ch !== ' ' && !BB.FONT[ch]) return BB.TF.lines(sub(t), 216);
    const l = []; let cur = '';
    for (const w of u.split(' ')) { const n = cur ? cur + ' ' + w : w; if (n.length > 27 && cur) { l.push(cur); cur = w; } else cur = n; }
    if (cur) l.push(cur);
    return l.length > 4 ? BB.TF.lines(sub(t), 216) : { l };
  },
  drawTutCap() {
    const S = this.S, TL = this.tutLines(); if (!TL || S.mode === 'tutdone') return;
    const g = D.g, lh = TL.u ? 18 : 10, h = TL.l.length * lh + (TL.u ? 6 : 8), w = Math.min(236, Math.max(...TL.l.map(s => TL.u ? BB.TF.w(s) : D.tw(s))) + 16), x = 120 - (w >> 1), y = FY + 4;
    g.globalAlpha = 0.85; D.rect(x, y, w, h, '0'); g.globalAlpha = 1;
    D.frame(x, y, w, h, S.tut.ok ? 'C' : 'n');
    TL.l.forEach((s, i) => TL.u ? BB.TF.text(s, 120, y + 3 + i * lh, S.tut.ok ? 'C' : '7', { a: 'c' }) : D.text(s, 120, y + 5 + i * 10, S.tut.ok ? 'C' : '7', { a: 'c' }));
  },
  stepTut() {
    const S = this.S, Tt = S.tut, goal = this.def().goal;
    if (S.beaconT) S.beaconT++;
    if (!Tt.ok && Tt[goal]) { Tt.ok = 1; Tt.okT = 0; Chip.sfx('lantern'); S.pops.push({ x: S.P.x, y: S.P.y - 30, t: 70, n: 'OK!', c: 'C' }); if (this.onTut) this.onTut(); }
    // at the beacon with the lesson's own thing not done yet: show what is missing and go again
    if (!Tt.ok && Tt.beacon && !Tt.retry) { Tt.retry = 1; S.pops.push({ x: 120, y: S.P.y - 40, t: 90, n: goal === 'burn' ? 'BURN ONE FIRST!' : goal === 'stomp' ? 'STOMP ONE FIRST!' : 'LIGHT ONE FIRST!', c: 'p' }); Chip.sfx('empty'); }
    if (Tt.retry && ++Tt.retry > 100) { this.loadStage(true); return; }
    if (Tt.ok && ++Tt.okT > 90) {
      Tt.i++; Tt.ok = 0; Tt.beacon = Tt.burn = Tt.stomp = Tt.lantern = 0;
      if (Tt.i >= TUT.length) { Tt.i = TUT.length - 1; S.mode = 'tutdone'; S.t = 0; Chip.release(); Chip.stop(); if (this.onTut) this.onTut(); return; }
      this.loadStage(true);
    }
  },
  endTutorial(done) {
    if (done) { const r = BB.load(); r.tut = r.tut || {}; r.tut[RECKEY] = 1; BB.save(r); }
    this.selectMode(); if (done) this.S.sel = 1; Chip.stop(); Chip.play('title'); if (this.onTut) this.onTut();
  },

  /* ---- between the stages ---- */
  stepSelect() {
    const S = this.S;
    const n = this.MODES.length + 1;
    if (IN.p('u') || IN.p('l')) { S.sel = (S.sel + n - 1) % n; Chip.sfx('move'); }
    if (IN.p('d') || IN.p('r')) { S.sel = (S.sel + 1) % n; Chip.sfx('move'); }
    if ((IN.p('a') || IN.p('st')) && S.t > 6) { Chip.sfx('select'); if (S.sel === n - 1) { this.startTutorial(); if (this.onStart) this.onStart(); return; } this.newGame(this.MODES[S.sel]); if (this.onStart) this.onStart(); }
  },
  stepContinue() {
    const S = this.S, n = 9 - Math.floor(S.t / 60);
    if (S.cs == null) S.cs = 0;
    if (S.t > 20 && (IN.p('l') || IN.p('r') || IN.p('u') || IN.p('d'))) { S.cs ^= 1; Chip.sfx('move'); }
    if (S.t > 30 && (IN.p('a') || IN.p('st'))) {
      if (S.cs === 0) { S.cont--; S.conts++; S.hearts = S.lv0 ? Math.min(HEARTS_MAX, S.lv0) : HEARTS0; S.score = 0; S.nextLife = 30000; S.cs = null; Chip.sfx('coin'); this.respawn(); return; }
      S.cs = null; S.cont = 0; S.mode = 'gameover'; S.t = 0; Chip.sfx('select'); Chip.stop(); Chip.play('over'); return;
    }
    if (n < 0) { S.cs = null; S.cont = 0; S.mode = 'gameover'; S.t = 0; Chip.stop(); Chip.play('over'); return; }
    if (S.t % 60 === 0 && S.t > 0) Chip.sfx('tick');
  },
  // back on the last rock he stood on (the shaft around him as it was)
  respawn() {
    const S = this.S, at = S.safe || this.L.start; const cam = S.cam;
    this.resetPlayer(at); S.cam = Math.max(0, Math.min(cam, S.P.y - 60)); S.camMax = S.cam;
    S.flares = S.maxF; S.mode = 'ready'; S.t = 0;
    for (const e of S.en) if (e.st !== 'dead' && Math.hypot(e.x - S.P.x, e.y - S.P.y) < 50) { e.x += e.x < S.P.x ? -40 : 40; }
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
    if (S.gm === 'daily') for (const k of Object.keys(r.scores)) if (k.startsWith(RECKEY + '-daily-') && k !== this.boardKey('daily', S.day)) delete r.scores[k];
    r.scores[this.boardKey(S.gm, S.day)] = sc.map(x => ({ n: x.n, s: x.s })); r.name = S.name.join(''); BB.save(r);
    this.S = this.attractState(); this.S.mode = 'scores'; this.S.board = S.gm; this.S.bday = S.day; this.S.hl = S.name.join('') + S.score;
    Chip.play('title'); if (this.onEnd) this.onEnd();
  },
  stepAttract() {
    const S = this.S, len = S.mode === 'title' ? 600 : 420;
    if (S.t > len) { S.mode = S.mode === 'title' ? 'cast' : S.mode === 'cast' ? 'scores' : 'title'; S.t = 0; if (S.mode === 'scores') S.board = this.MODES[(this.boardTurn = (this.boardTurn || 0) + 1) % this.MODES.length]; }
  },
  storyPanel() { const S = this.S; return S.mode === 'opening' ? OPENING[S.sp] : ENDING[S.sp]; },
  stepStory() {
    const S = this.S, pn = this.storyPanel(), full = pn.l.join('').length * 2 + 20, a = IN.p('a');
    const list = S.mode === 'opening' ? OPENING : ENDING;
    const done = () => { if (S.mode === 'opening') { S.stage = 0; this.loadStage(true); } else { S.mode = 'gameover'; S.fin = 1; S.t = 0; Chip.play('allclear'); } };
    if (IN.p('st') && S.t > 10) return done();
    if ((a && S.t > full) || S.t > full + 220) { S.sp++; S.t = 0; if (S.sp >= list.length) done(); return; }
    if (a && S.t < full) S.t = full;
  },

  /* ================= draw ================= */
  draw(ctx) {
    const S = this.S; D.use(ctx);
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores') return this.drawAttract();
    if (S.mode === 'entry') return this.drawEntry();
    if (S.mode === 'select') return this.drawSelect();
    if (S.mode === 'opening' || S.mode === 'ending') return this.drawStory();
    if (S.mode === 'gameover' && S.fin) { this.drawTheEnd(); return; }
    this.drawField(ctx);
    this.drawHud();
    if (S.mode === 'intro') this.drawIntro();
    if (S.mode === 'ready' && !S.tut && (S.t >> 3) % 4 !== 3) this.banner('READY!', 'm');
    if (S.tut) this.drawTutCap();
    if (S.mode === 'tutdone') { this.banner('TUTORIAL CLEAR!', 'C', 130); D.text('GOOD LUCK, FLINT!', 120, 164, '7', { a: 'c' }); }
    if (S.mode === 'clear') this.drawClear();
    if (S.mode === 'gameover') this.drawOver();
    if (S.mode === 'continue') this.drawContinue();
  },
  drawField(ctx) {
    const S = this.S, L = this.L, P = S.P, cam = Math.round(S.cam), g = ctx, f = S.frame;
    if (!this.terr || this.bakedFor !== S.sid + ':' + S.stage) this.bake();
    const sh = S.shake ? [((f * 7) % 5) - 2, ((f * 3) % 5) - 2] : [0, 0];
    D.clear('0');
    g.save(); g.beginPath(); g.rect(0, FY, SW, FH); g.clip();
    g.translate(sh[0], FY - cam + sh[1]);
    g.drawImage(this.terr, 0, cam, SW, FH, 0, cam, SW, FH);
    // burning webs
    for (const i of S.burn) { const x = (i % L.W) * TS, y = Math.floor(i / L.W) * TS, k = S.burnT[i]; D.rect(x + 1, y + 2 + (k >> 3), 6, 6 - (k >> 3), (k + f) & 2 ? 'n' : 'o'); D.rect(x + 2 + ((f >> 1) & 1), y + 1 + (k >> 3), 3, 3, 'l'); }
    // things
    L.things.forEach((t, i) => {
      if (t.y < cam - 16 || t.y > cam + FH + 16) return;
      if (t.k === 'lantern') D.spr(S.lit[i] ? 'lantern_on' : 'lantern_off', t.x - 4, t.y - 14);
      else if (t.k === 'crystal') { const on = S.glow && S.glow[i] > 0, x = t.x - 4, y = t.y - 8, c1 = on ? '7' : 'x', c2 = on ? 'x' : 'y', c3 = on ? 'y' : 'z';
        D.rect(x, y, 8, 8, '1'); D.rect(x + 1, y + 2, 6, 6, c3); D.rect(x + 2, y + 1, 4, 6, c2); D.rect(x + 3, y, 2, 4, c1); D.px(x + 1, y + 3, c1); D.px(x + 6, y + 4, c2); if (on && ((f + i * 11) >> 3) & 1) D.px(x + 4, y + 1, 'l'); }
      else if (t.k === 'fungus') { D.rect(t.x - 3, t.y - 3, 6, 3, 'C'); D.rect(t.x - 2, t.y - 4, 4, 1, 'B'); D.px(t.x - 1, t.y - 2, '7'); D.rect(t.x - 1, t.y, 2, 1, 'i'); }
      else if (!S.got[i] && (t.k === 'gem' || t.k === 'biggem' || t.k === 'heart' || t.k === 'pouch')) { const b = Math.sin((f + i * 9) / 14) > 0.5 ? 1 : 0, sp = t.k, w = sp === 'biggem' ? 9 : sp === 'pouch' ? 8 : 7; D.spr(sp, t.x - (w >> 1), t.y - w - 1 + b); }
    });
    // flares
    for (const fl of S.fl) {
      if (fl.st === 'dead') { if (fl.t < 50) D.spr('flare_dead', fl.x - 1, fl.y - 8); continue; }
      D.spr((fl.t >> 2) & 1 ? 'flare1' : 'flare0', fl.x - 1, fl.y - 8);
      const left = fl.life - fl.t;
      if (left > FL.FADE || (fl.t & 2)) { D.px(fl.x, fl.y - 9, '7'); D.px(fl.x + ((fl.t >> 1) % 3) - 1, fl.y - 10, 'l'); }
    }
    // foes (their bodies: the dark hides them unless lit)
    for (const e of S.en) if (e.st !== 'dead' && e.y > cam - 20 && e.y < cam + FH + 20) this.drawFoe(e, f);
    if (this.bossDraw) this.bossDraw();
    // fx under the dark
    for (const p of S.fx) {
      if (p.k === 'smoke') { if ((p.t >> 2) & 1) D.px(p.x, p.y, p.t > 14 ? '9' : '2'); }
      else if (p.k === 'rock') D.rect(p.x, p.y, 2, 2, p.c);
      else if (p.k === 'dust') D.px(p.x, p.y, p.t > 8 ? 'E' : '8');
      else if (p.k === 'drop') D.px(p.x, p.y, 'x');
    }
    g.restore();
    // ---- the dark ----
    const lights = this.lights(), dg = this.dark.getContext('2d');
    dg.globalCompositeOperation = 'source-over'; dg.fillStyle = '#000'; dg.fillRect(0, 0, SW, FH);
    dg.drawImage(this.memo, 0, cam, SW, FH, 0, 0, SW, FH);
    dg.globalCompositeOperation = 'destination-out';
    for (const l of lights) { const x = Math.round(l.x - l.r + sh[0]), y = Math.round(l.y - cam - l.r + sh[1]); if (y > FH || y + l.r * 2 < 0) continue; dg.drawImage(hole(l.r, x, y), x, y); }
    dg.globalCompositeOperation = 'source-over';
    g.drawImage(this.dark, 0, FY);
    // ---- over the dark: what can be seen in it ----
    g.save(); g.beginPath(); g.rect(0, FY, SW, FH); g.clip(); g.translate(sh[0], FY - cam + sh[1]);
    // warm embers in a flare's glow
    for (const fl of S.fl) { if (fl.st === 'dead') continue; const r = this.flareR(fl) * 0.55; for (let k = 0; k < 5; k++) { const a = hsh(k, f >> 2) * 6.28, d = hsh(k + 9, f >> 2) * r; D.px(fl.x + Math.cos(a) * d, fl.y - 3 + Math.sin(a) * d, k & 1 ? 'n' : 'l'); } }
    // glints: gems and spikes catch the eye now and then
    L.things.forEach((t, i) => {
      if (S.got[i] || t.y < cam - 10 || t.y > cam + FH + 10) return;
      if ((t.k === 'gem' || t.k === 'biggem') && ((f + i * 37) % 90) < 8 && !this.litBy(t.x, t.y - 4, lights, true)) { const y = t.y - 5; D.px(t.x, y, '7'); if (((f + i * 37) % 90) > 2 && ((f + i * 37) % 90) < 6) { D.px(t.x - 1, y, 'x'); D.px(t.x + 1, y, 'x'); D.px(t.x, y - 1, 'x'); D.px(t.x, y + 1, 'x'); } }
      if (t.k === 'lantern' && S.lit[i]) { D.px(t.x - 1, t.y - 8, (f >> 2) & 1 ? '7' : 'l'); }
      if (t.k === 'fungus' && ((f + i * 13) >> 4) & 1) D.px(t.x, t.y - 4, 'B');
      if (t.k === 'crystal' && !(S.glow && S.glow[i] > 0) && ((f + i * 29) % 120) < 6) D.px(t.x, t.y - 7, 'x');
    });
    // eyes in the dark
    for (const e of S.en) { if (e.st === 'dead' || e.st === 'burnt' || e.st === 'squash' || e.y < cam - 10 || e.y > cam + FH + 10) continue; if (!this.litBy(e.x, e.y - 4, lights, true)) this.drawEyes(e, f); }
    if (this.bossEyes) this.bossEyes(lights);
    // Flint and GLIM (always seen: GLIM lights him)
    if (S.mode !== 'clear' || S.t < 400) this.drawFlint(f);
    // the fx that glow
    for (const p of S.fx) {
      if (p.k === 'spark') D.px(p.x, p.y, p.t & 2 ? 'l' : '7');
      else if (p.k === 'ember') D.px(p.x, p.y, p.t > 8 ? 'l' : 'n');
      else if (p.k === 'wisp') D.px(p.x, p.y, p.t > 15 ? 'w' : '3');
    }
    if (S.beaconT) this.drawBeaconFire();
    else if (L.beacon && L.beacon.y > cam - 40 && L.beacon.y < cam + FH + 40) this.drawBeacon(false);
    for (const p of S.pops) D.text(p.n, Math.max(4 + D.tw(p.n) / 2, Math.min(236 - D.tw(p.n) / 2, p.x)), p.y - 8, p.c, { a: 'c' });
    g.restore();
  },
  drawFlint(f) {
    const S = this.S, P = S.P;
    if (P.inv && S.mode === 'play' && (P.inv >> 2) & 1) return;
    let sp = 'fl_stand';
    if (S.mode === 'dying') sp = 'fl_hurt';
    else if (S.mode === 'clear') sp = (S.t >> 4) & 1 ? 'fl_cheer' : 'fl_stand';
    else if (P.hurt > 0) sp = 'fl_hurt';
    else if (P.throwT > 0) { sp = 'fl_throw'; P.throwT--; }
    else if (!P.gnd) sp = IN.h('d') && P.vy > 2 ? 'fl_dive' : P.vy < 0 ? 'fl_jump' : 'fl_fall';
    else if (P.vx) sp = (f >> 3) & 1 ? 'fl_run0' : 'fl_run1';
    D.spr(sp, P.x - 7, P.y - 16, { flip: P.face < 0 });
    // GLIM hovers by his shoulder
    if (S.mode !== 'dying') { const gx = P.x - P.face * 8 + Math.sin(f / 9) * 2, gy = P.y - 18 + Math.sin(f / 6) * 2; D.spr((f >> 2) & 1 ? 'glim0' : 'glim1', gx - 2, gy - 2); }
  },
  drawFoe(e, f) {
    const fl = e.dir < 0, k = (f >> 3) & 1;
    if (e.st === 'burnt') { D.spr(e.type === 'bat' ? 'bat1' : e.type === 'moth' ? 'moth1' : e.type === 'slug' ? 'slug0' : e.type === 'spine' ? 'spine0' : e.type === 'eel' ? 'eel1' : 'dangler', e.x - 6, e.y - 8, { tint: e.t & 4 ? 'o' : '1' }); return; }
    if (e.st === 'squash') { D.rect(e.x - 6, e.y - 2, 12, 2, e.type === 'slug' ? 'h' : e.type === 'bat' ? 'v' : e.type === 'crab' ? 'c' : e.type === 'eel' ? 'y' : '8'); return; }
    if (e.type === 'slug') D.spr(k ? 'slug0' : 'slug1', e.x - 6, e.y - 8, { flip: fl });
    else if (e.type === 'spine') D.spr(k ? 'spine0' : 'spine1', e.x - 6, e.y - 8, { flip: fl });
    else if (e.type === 'bat') { if (e.st === 'hang') D.spr('bat_hang', e.x - 5, e.y - 8); else D.spr((f >> 2) & 1 ? 'bat0' : 'bat1', e.x - 6, e.y - 6, { flip: fl }); }
    else if (e.type === 'moth') D.spr((f >> 1) & 1 ? 'moth0' : 'moth1', e.x - 6, e.y - 6);
    else if (e.type === 'dangler') { for (let y = e.y0 - e.len - 80; y < e.y - 5; y += 2) D.px(e.x, y, '8'); D.spr(k ? 'dangler' : 'dangler1', e.x - 5, e.y - 5); }
    else if (e.type === 'shade') this.drawShade(e, f);
    else if (e.type === 'eel') D.spr(e.st === 'lunge' && e.t >= 14 ? 'eel1' : ((f >> 3) & 1 ? 'eel0' : 'eel1'), e.x - 7, e.y - 6, { flip: fl });
    else if (e.type === 'crab') D.spr(e.hide ? 'crab_in' : k ? 'crab0' : 'crab1', e.x - 7, e.y - 8, { flip: fl });
    else if (e.type === 'ember') { if (e.st === 'leap') D.spr((f >> 2) & 1 ? 'ember0' : 'ember1', e.x - 4, e.y - 8, { flip: e.vy > 0 }); }
  },
  drawShade(e, f) {
    const g = D.g, a = e.fade ? 0.55 + 0.4 * Math.sin(f) : 1;
    g.globalAlpha = a;
    for (let i = 0; i < 7; i++) { const yy = e.y - 12 + i * 2, w = [4, 6, 7, 7, 6, 5, 3][i], wob = Math.round(Math.sin((f + i * 5) / 5)); D.rect(e.x - w + wob, yy, w * 2, 2, i < 2 ? 'H' : 'I'); }
    for (let i = 0; i < 3; i++) D.px(e.x - 3 + i * 3 + Math.round(Math.sin((f + i * 9) / 4)), e.y + 2, 'H');
    g.globalAlpha = 1;
  },
  drawEyes(e, f) {
    if (e.type === 'bat' && e.st === 'hang') { if (((f + e.id * 31) % 200) < 6) { D.px(e.x - 2, e.y - 3, 'r'); D.px(e.x + 1, e.y - 3, 'r'); } return; }
    const blink = ((f + e.id * 53) % 170) < 5; if (blink) return;
    if (e.type === 'ember') return;   // it glows: always seen when out
    const c = e.type === 'shade' ? '7' : e.type === 'moth' ? 'l' : e.type === 'spine' ? 'm' : e.type === 'slug' ? 'g' : e.type === 'eel' ? 'B' : e.type === 'crab' ? 'x' : 'p';
    if (e.type === 'crab' && !e.hide && ((f + e.id * 17) % 60) < 20) { for (let i = 0; i < 3; i++) D.px(e.x - 4 + i * 4, e.y - 8, 'x'); }
    const ey = e.type === 'slug' ? e.y - 6 : e.type === 'spine' ? e.y - 5 : e.type === 'dangler' ? e.y - 2 : e.type === 'shade' ? e.y - 8 : e.y - 3;
    const s = e.dir < 0 ? -1 : 1;
    if (e.type === 'shade') { D.rect(e.x - 3, ey, 2, 1, c); D.rect(e.x + 1, ey, 2, 1, c); return; }
    D.px(e.x - 2 + (s > 0 ? 1 : 0), ey, c); D.px(e.x + 1 + (s > 0 ? 1 : 0), ey, c);
  },
  drawBeacon(lit) {
    const L = this.L, b = L.beacon, x = b.x, y = b.y;
    // an iron brazier on a stone foot
    D.rect(x - 10, y - 4, 20, 4, '9'); D.rect(x - 10, y - 4, 20, 1, '8');
    D.rect(x - 4, y - 14, 8, 10, '2'); D.rect(x - 3, y - 14, 1, 10, '9');
    D.rect(x - 14, y - 22, 28, 8, '1'); D.rect(x - 13, y - 21, 26, 6, '2'); D.rect(x - 13, y - 21, 26, 1, '9');
    for (let i = -12; i <= 12; i += 6) D.rect(x + i, y - 20, 1, 4, '1');
    D.rect(x - 16, y - 23, 32, 2, '9'); D.rect(x - 16, y - 23, 32, 1, '8');
  },
  drawBeaconFire() {
    const S = this.S, L = this.L, b = L.beacon, x = b.x, y = b.y - 23, t = S.beaconT, f = S.frame;
    this.drawBeacon(true);
    const h = Math.min(26, t * 0.6);
    for (let i = 0; i < 14; i++) { const fx = x - 12 + (i * 23) % 25, ph = (f * 0.3 + i * 1.7), fh = h * (0.5 + 0.5 * Math.abs(Math.sin(ph))); D.rect(fx, y - fh, 3, fh, i % 3 ? 'n' : 'o'); D.rect(fx + 1, y - fh * 0.7, 1, fh * 0.7, 'l'); }
    D.rect(x - 6, y - h * 0.5, 12, h * 0.5, 'l'); D.rect(x - 3, y - h * 0.35, 6, h * 0.35, '7');
    for (let i = 0; i < 6; i++) { const yy = y - h - ((f * 1.5 + i * 13) % 40), xx = x - 8 + (i * 29) % 17 + Math.sin(f / 7 + i) * 3; D.px(xx, yy, i & 1 ? 'l' : 'n'); }
  },
  drawHud() {
    const S = this.S;
    D.rect(0, 0, SW, FY, '0');
    D.text('1UP', 4, 0, 'p'); D.text(D.num(S.score), 4, 8, '7');
    D.text('HI-SCORE', 236, 0, 'x', { a: 'r' }); D.text(D.num(Math.max(S.score, this.hi())), 236, 8, '7', { a: 'r' });
    if (S.tut) { D.text('TUTORIAL ' + (S.tut.i + 1) + '/' + TUT.length, 120, 0, 'C', { a: 'c' }); D.text(S.tut.ok ? 'OK!' : 'LESSON', 120, 8, S.tut.ok ? 'C' : '8', { a: 'c' }); return; }
    D.text('STAGE ' + (S.stage + 1), 120, 0, 'n', { a: 'c' });
    if (S.boss && S.boss.hp > 0 && S.boss.on) { for (let i = 0; i < S.boss.max; i++) D.rect(120 - S.boss.max * 3 + i * 6, 10, 4, 4, i < S.boss.hp ? 'p' : '2'); }
    else D.text(Math.floor(this.depthOf(S.P ? S.P.y : 0)) + 'M', 120, 8, 'E', { a: 'c' });
    // the bottom bar: flares, lanterns, hearts
    const by = SH - 12; D.rect(0, by, SW, 12, '0'); D.rect(0, by, SW, 1, '2');
    D.text('FLARE', 4, by + 3, 'n');
    for (let i = 0; i < S.maxF; i++) D.spr(i < S.flares ? 'fl_ico' : 'fl_ico_off', 48 + i * 6, by + 4);
    D.spr('lantern_on', 102, by + 1, { s: 1 });
    D.text((S.litN || 0) + '/' + (S.lanterns || 0), 112, by + 3, 'm');
    for (let i = 0; i < HEARTS_MAX; i++) if (i < S.hearts) D.spr('heart', 236 - (HEARTS_MAX - i) * 9, by + 3); else if (i < HEARTS0) D.rect(236 - (HEARTS_MAX - i) * 9 + 2, by + 6, 3, 2, '2');
  },
  banner(txt, c, y) { y = y || 150; const w = D.tw(txt, 2) + 20; D.rect(120 - w / 2, y, w, 24, '0'); D.frame(120 - w / 2, y, w, 24, c); D.text(txt, 120, y + 5, c, { a: 'c', s: 2 }); },
  // drawIntro / drawClear / drawContinue / drawOver / drawTheEnd: screens.js
  drawSelect() {
    const S = this.S, t = S.t; D.clear('0');
    D.text('SELECT MODE', 120, 30, 'n', { a: 'c', s: 2 });
    const rows = [['STORY', 'CONTINUE x ' + this.contStock(), 'THE ABYSS AS IT IS'], ['NORMAL', 'CONTINUE x ' + this.contStock(), 'NEW SHAFT EACH DIVE'], ['DAILY', 'NO CONTINUE', 'TODAY ' + this.dayText()], ['TUTORIAL', TUT.length + ' LESSONS', 'LEARN TO DIVE']];
    rows.forEach((r, i) => {
      const y = 56 + i * 52, on = S.sel === i;
      D.rect(16, y, 208, 46, on ? '2' : '0'); D.frame(16, y, 208, 46, on ? (i === 3 ? 'C' : 'n') : '9');
      D.spr(on ? ((t >> 4) & 1 ? 'fl_fall' : 'fl_dive') : 'fl_stand', 26, y + 14);
      D.text(r[0], 52, y + 5, on ? (i === 3 ? 'C' : 'l') : '8', { s: 2 }); D.text(r[1], 52, y + 24, on ? 'x' : '9'); D.text(r[2], 52, y + 34, on ? '7' : '9');
    });
    D.text('A / START = GO', 120, 278, '8', { a: 'c' });
  },
  drawStory() {
    const S = this.S, pn = this.storyPanel(), t = S.t, f = t;
    D.clear('0');
    // the panel's picture
    const g = D.g;
    if (S.mode === 'opening' && this.openArt) this.openArt(pn.sc, t);
    else if (pn.sc === 'town' || pn.sc === 'dawn') {
      for (let i = 0; i < 40; i++) D.px((i * 97) % 240, (i * 61) % 90, i % 3 ? '3' : '5');
      for (let x = 0; x < 240; x++) { const h = 40 + Math.sin(x / 17) * 6; D.rect(x, 170 - h, 1, h, '1'); }
      for (let i = 0; i < 9; i++) { const x = 14 + i * 25, h = 20 + (i * 13) % 24; D.rect(x, 130 - h, 16, h, '2'); D.rect(x + 4, 136 - h, 4, 4, pn.sc === 'dawn' || (i % 3) ? 'm' : '1'); }
      D.rect(0, 170, 240, 10, '1'); D.rect(90, 170, 60, 10, '0');
      if (pn.sc === 'dawn') disc(g, 120, 178, 18, 'n');
    } else if (pn.sc === 'gloom') {
      for (let i = 0; i < 30; i++) { const a = i * 0.7 + t / 40, r = 30 + (i * 7) % 50; disc(g, 120 + Math.cos(a) * r, 100 + Math.sin(a) * r * 0.6, 8 + i % 5, i % 2 ? 'I' : '1'); }
      for (let i = 0; i < 8; i++) { const x = 60 + (i * 37) % 120, y = 60 + (i * 23) % 80; if (((t >> 4) + i) % 6) { D.px(x, y, 'p'); D.px(x + 4, y, 'p'); } }
    } else if (pn.sc === 'flint') {
      D.spr('fl_stand', 112, 100, { s: 2 });
      D.spr((t >> 2) & 1 ? 'glim0' : 'glim1', 150, 96 + Math.sin(t / 8) * 3, { s: 2 });
    } else if (pn.sc === 'relit') {
      disc(g, 120, 110, 30 + Math.sin(t / 10) * 2, 'n'); disc(g, 120, 110, 20, 'l'); disc(g, 120, 110, 10, '7');
    }
    D.rect(4, 200, 232, 72, '0'); D.frame(4, 200, 232, 72, pn.sc === 'gloom' ? 'w' : 'n');
    let n = Math.floor(t / 2);
    // the lines re-wrapped to fit the box (27 characters: a 32-character line ran off the 240-wide screen)
    const wr = pn._wr || (pn._wr = pn.l.join(' ').split(' ').reduce((a, w) => { const L = a[a.length - 1]; if (L !== undefined && (L + ' ' + w).length <= 27) a[a.length - 1] = L ? L + ' ' + w : w; else a.push(w); return a; }, ['']).filter(Boolean));
    wr.forEach((ln, i) => { const v = ln.slice(0, Math.max(0, n)); n -= ln.length; if (v) D.text(v, 12, 208 + i * 13, '7'); });
    D.text('START = SKIP', 236, 290, '9', { a: 'r', sh: false });
  },
  drawAttract() {
    const S = this.S, t = S.t, g = D.g;
    D.clear('0');
    if (S.mode === 'title' && this.drawTitle) this.drawTitle();
    else if (S.mode === 'title') {
      // a flare falling down the dark shaft behind the logo
      const fy = (t * 1.6) % 420 - 60, r = 52;
      for (let y = 0; y < 320; y += 8) for (let x = 0; x < 240; x += 8) { const d = Math.hypot(x + 4 - 120, y + 4 - fy); if (d < r && (x < 40 || x > 192)) D.rect(x, y, 8, 8, d < r * 0.6 ? 'd' : 'e'); }
      D.spr((t >> 2) & 1 ? 'flare0' : 'flare1', 119, fy - 8);
      this.logo(120, 92);
      D.spr('fl_fall', 112, 150 + Math.sin(t / 20) * 4);
      if ((t >> 5) % 2 === 0) D.text(BB.startTxt(), 120, 212, 'l', { a: 'c' });
      D.text('NORMAL ' + D.num(this.hi('normal')), 120, 236, 'x', { a: 'c' });
      D.text('© 2026 CALMDUST', 120, 300, '8', { a: 'c' }); D.text(BB.coinTxt(), 236, 310, '9', { a: 'r', sh: false });
    } else if (S.mode === 'cast') {
      D.text('- CAST -', 120, 14, 'n', { a: 'c', s: 2 });
      const rows = [['fl_stand', 'FLINT', 'THE DIVER - DROPS FLARES', 'n'], ['glim0', 'GLIM', 'HIS FIREFLY - HIS LIGHT', 'l'], ['bat0', 'BLINKER', 'BAT - CHASES THE LIGHT', 'v'], ['slug0', 'GLOOP', 'SLUG - STOMP IT', 'h'], ['spine0', 'SPINE', 'DON\'T STOMP - BURN IT', 'n'], ['moth0', 'WICK MOTH', 'SMOTHERS YOUR FLARES', 'E'], ['dangler', 'DANGLER', 'SPIDER ON A THREAD', 'w'], ['eel0', 'GULPER', 'EEL - MIND THE POOLS', 'x'], ['crab0', 'GLASSBACK', 'LIGHT IT, THEN STOMP IT', 'c'], ['ember0', 'CINDERWORM', 'LEAPS FROM THE LAVA', 'o']];
      rows.forEach((r, i) => { if (t < 20 + i * 18) return; const y = 40 + i * 24; D.spr(r[0], 18, y - 4); D.text(r[1], 50, y, r[3]); D.text(r[2], 50, y + 10, '8'); });
      if (t > 220) D.text('LIGHT THE WAY DOWN!', 120, 292, 'l', { a: 'c' });
    } else {
      const bd = S.board || 'normal';
      D.text('BEST 10', 120, 16, 'n', { a: 'c', s: 2 }); const bdy = bd === 'daily' ? S.bday : null;
      D.text(this.modeName(bd, bdy), 120, 38, bd === 'daily' ? 'p' : bd === 'gen' ? 'l' : 'x', { a: 'c' });
      this.scores(bd, bdy).forEach((r, i) => { const y = 60 + i * 22, c = S.hl === r.n + r.s ? ((t >> 3) & 1 ? 'm' : '7') : i < 3 ? ['l', 'E', 'n'][i] : '6'; D.text(String(i + 1).padStart(2, ' ') + '.', 30, y, c); D.text(r.n, 70, y, c); D.text(D.num(r.s, 7), 210, y, c, { a: 'r' }); });
    }
  },
  logo(cx, y) {
    const txt1 = 'FLARE', txt2 = 'DIVE', s = 4;
    for (const [txt, yy, c1, c2, c3] of [[txt1, y - 40, 'l', 'n', 'o'], [txt2, y, 'n', 'o', 'q']]) {
      const w = D.tw(txt, s), x = Math.round(cx - w / 2);
      D._t(txt, x + 3, yy + 3, '1', s); D._t(txt, x + 2, yy + 2, 'r', s); D._t(txt, x, yy, c2, s);
      const g = D.g; g.save(); g.beginPath(); g.rect(x, yy, w, 10); g.clip(); D._t(txt, x, yy, c1, s); g.restore();
      g.save(); g.beginPath(); g.rect(x, yy + 20, w, 10); g.clip(); D._t(txt, x, yy, c3, s); g.restore();
    }
  },
  drawEntry() {
    const S = this.S, t = S.t; D.clear('0');
    D.text('CONGRATULATIONS!', 120, 50, 'l', { a: 'c' });
    D.text('ENTER YOUR NAME', 120, 86, '7', { a: 'c' });
    D.text('SCORE ' + D.num(S.score), 120, 104, 'x', { a: 'c' });
    for (let i = 0; i < 3; i++) { const x = 96 + i * 20, on = i === S.ni; D.text(S.name[i], x, 140, on && (t >> 3) & 1 ? 'l' : '7', { s: 2 }); D.rect(x, 158, 14, 2, on ? 'l' : '9'); }
    D.text('↑↓ SELECT  A NEXT', 120, 190, '8', { a: 'c' }); D.text('B BACK  START DONE', 120, 202, '8', { a: 'c' });
    D.spr('fl_cheer', 113, 230);
    BBSel.entryClock(this);   // the 20 s to enter it (js/modesel.js)
  },
  // ---- save support ----
  snapshot() { return JSON.parse(JSON.stringify(this.S)); },
  restore(S) { this.S = S; this.L = Ph.makeLevel(this.def(), CHUNKS); for (const i of S.gone) this.L.g[i] = T.E; this.lavaLights(); this.bake(); S.mode = 'ready'; S.t = 0; },
  canSave() { const m = this.S && this.S.mode; return !this.S.tut && (m === 'play' || m === 'ready'); },
  playing() { const m = this.S && this.S.mode; return !!m && !['title', 'cast', 'scores'].includes(m); },
};
window.FlareGame = G;
BB.add(G);
})();
