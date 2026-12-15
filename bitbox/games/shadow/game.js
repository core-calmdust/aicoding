/* SHADOWPLAY (internal id 'shadow') — a side-scrolling shadow-play action game for the BITBOX cabinet (YOKO 320×240).
   claude/bitbox-shadow-spec.md. Kage is a little girl's shadow, left awake on the wall of a sleeping house. The Night's
   ink is creeping in to put out every lamp — and with the light gone, every shadow goes too.
   ←→ walk, A jumps. Hold B and the pad swings the room's lamp instead: every shadow on the wall moves with it (the nearer
   the lamp a thing stands, the further its shadow swings), and the shadows are the ground Kage walks on.
   The Night's creatures live in the dark: the two bright rings round the lamp burn them away.
   Game state S is plain JSON (seeded RNG in S.seed), so a game can be saved and resumed exactly. */
(function () {
'use strict';
const { D, IN, rng } = BB;
const Ph = window.ShadowPhys, ST = window.ShadowStages;
BB.defSprites(window.ShadowSprites);
const SW = 320, SH = 240, PY = 16, WH = 224, FY = 160;   // FY: the floor line of the opening's scenes (above the text box)
const PAL = BB.PAL, RGB = BB.RGB;
const RECKEY = 'shadow';
const P32 = {}; for (const k in RGB) { const [r, g, b] = RGB[k]; P32[k] = (255 << 24) | (b << 16) | (g << 8) | r; }
const MON = {
  cat: { pts: 200, burn: 22, w: 12, h: 9 },
  blob: { pts: 100, burn: 10, w: 8, h: 6 },
  spider: { pts: 300, burn: 16, w: 10, h: 8 },
  eel: { pts: 500, burn: 18, w: 16, h: 6 },
};
const ITEM_PTS = { star: 0, marble: 1000 };
const OPENING = [
  { sc: 'room', l: ['IN A SLEEPING HOUSE, A LAMP', 'WAS LEFT ON IN THE NURSERY.', 'MIO SLEPT. HER SHADOW DID NOT.'] },
  { sc: 'night', l: ['FROM THE CRACKS CAME THE NIGHT:', 'INK THAT DRINKS EVERY LIGHT -', 'AND EVERY SHADOW WITH IT.'] },
  { sc: 'kage', l: ['"NOT TONIGHT," SAID KAGE.', 'HE TOOK THE LAMP\'S LIGHT IN HAND', 'AND STEPPED ONTO THE WALL.'] },
];
const ENDING = [
  { sc: 'dawn', l: ['THE INK DRAINED AWAY WITH A SIGH.', 'ONE BY ONE THE LAMPS GLOWED', 'WARM AGAIN ALL OVER THE HOUSE.'] },
  { sc: 'mio', l: ['WHEN MIO WOKE, HER SHADOW', 'WAS RIGHT THERE BESIDE HER -', 'A LITTLE TIRED, AND SMILING.'] },
];
const INTRO_Q = ['MOVE THE LAMP - MOVE THE WORLD!', 'MIND THE INK IN THE DARK...', 'SOMETHING STIRS IN THE STOVE!', 'THE SHOW BEGINS AT MIDNIGHT!', 'THE CLOCK IS STRIKING...'];
/* JA */
// the Japanese lines (game.lang === 'ja'): drawn in the 16×16 glyphs of jpfont.js (tools/bitbox-jpfont.py shadow keeps only these characters)
const JA = {
  room: ['ねむる家の子ども部屋に、', 'ランプがひとつ、ついたまま。', 'ミオはねむった。影はねむらない。'],
  night: ['すきまから夜がしみ出してきた。', 'あかりを飲みこむ夜のインク。', 'あかりが消えれば、影も消える。'],
  kage: ['「そうはさせない」とカゲは言った。', 'ランプのあかりを手にとって、', 'カゲは壁へふみ出した。'],
  dawn: ['夜のインクはためいきをついて引いた。', '家じゅうのランプが、ひとつずつ', 'あたたかくともっていく。'],
  mio: ['目をさましたミオのとなりには、', 'ちゃんと影がいた。', 'ちょっと眠そうに、わらって。'],
  intro: ['ランプを動かせば、世界が動く！', '暗がりのインクに気をつけて…', 'かまどの中に何かいる！', '真夜中の影絵芝居がはじまる！', '時計が鳴りはじめた…'],
  again: 'もう一度！',
  king: 'スス大王',
  cast: { KAGE: 'カゲ', INKCAT: 'スミネコ', DRIPLET: 'ポタリ', HANGSPIDER: 'ツリグモ', 'GLOOM EEL': 'ヤミウナギ' },
};
/* /JA */

/* ---------------- drawing helpers ---------------- */
function fill(g, c) { g.fillStyle = PAL[c] || c; }
function R(g, x, y, w, h, c) { fill(g, c); g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function disc(g, x, y, r, c) { fill(g, c); for (let dy = -r; dy <= r; dy++) { const w = Math.floor(Math.sqrt(r * r - dy * dy)); g.fillRect(Math.round(x - w), Math.round(y + dy), w * 2 + 1, 1); } }
function line(g, x0, y0, x1, y1, c, w) { fill(g, c); const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; w = w || 1; for (let i = 0; i <= n; i++) { const t = n ? i / n : 0; g.fillRect(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), w, w); } }
function dither(g, x, y, w, h, c, ph) { fill(g, c); for (let yy = 0; yy < h; yy++) for (let xx = ((yy + (ph || 0)) & 1); xx < w; xx += 2) g.fillRect(x + xx, y + yy, 1, 1); }
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; }
const hsh = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/* ---------------- rooms: the light on the wall ---------------- */
// rings: the lamp's light from the hot centre out ([main, wallpaper print] per ring), then the far wall; sh = shadow,
// fr = the soft fringe round a shadow, deco = thin strings (not solid), wood = shelves and the skirting board
const KING_HP = 8, KING_BURN = 44, KW = 28, KH = 22;
const THEMES = {
  nursery: { rings: [['D', 'a'], ['G', 'a'], ['c', 'G'], ['d', 'c'], ['e', 'd']], sh: 'f', fr: 'e', deco: 'f', wood: ['c', 'd', 'e', 'f'], paper: 'stars', ceil: ['e', 'd'] },
  // the study: a green-shaded desk lamp on old striped paper, ink-green shadows
  study: { rings: [['D', 'E'], ['E', 'D'], ['F', 'E'], ['e', 'F'], ['f', 'e']], sh: 'k', fr: 'k', deco: 'j', wood: ['F', 'e', 'f', 'k'], paper: 'stripes', ceil: ['k', 'j'], shade: ['j', 'i', 'g', 'dome'] },
  // the kitchen: blue tiles in a cold light, a steel pendant lamp
  kitchen: { rings: [['7', 'D'], ['6', 'D'], ['4', '5'], ['3', '4'], ['2', '3']], sh: '1', fr: '2', deco: '2', wood: ['8', '9', '2', '1'], paper: 'tiles', ceil: ['1', '2'], shade: ['9', '8', '7'] },
};
function paper(kind, x, y) {
  if (kind === 'stars') { const cx = ((x % 32) + 32) % 32, cy = ((y + (Math.floor(x / 32) & 1) * 16) % 32 + 32) % 32; return (cx === 8 && cy >= 6 && cy <= 10) || (cy === 8 && cx >= 6 && cx <= 10) || (cx === 24 && cy === 24); }
  if (kind === 'tiles') return (x & 15) === 0 || (y & 15) === 0;
  if (kind === 'stripes') return (x % 12) === 0 || ((x % 12) === 6 && (y & 3) === 0);
  return false;
}

/* ================= the game ================= */
const G = {
  id: 'shadow', name: 'SHADOWPLAY', screen: 'yoko', w: SW, h: SH, color: '#ffcf9e',
  music: window.ShadowMusic,
  padLabels: { a: 'jump', b: 'sLamp' },
  get cab() { return window.SHADOW_CAB || null; },
  i18n: {
    ja: { sLamp: 'ランプ', sLampMove: 'B を押しながら ✚：ランプを動かす', sWalk: '歩く' },
    en: { sLamp: 'Lamp', sLampMove: 'Hold B + ✚: move the lamp', sWalk: 'Walk' },
  },
  howKeys(touch) {
    return touch ? [['✚ ← →', 'sWalk'], ['A', 'jump'], ['B + ✚', 'sLampMove']]
      : [['← → / A D', 'sWalk'], ['Z / Space', 'jump'], ['X / Shift + ✚', 'sLampMove'], ['Enter / P / Esc', 'kPause'], ['F', 'kFull']];
  },
  S: null, L: null, Wd: null,
  aheadKeys: ['S', 'L', 'Wd'],   // the world (Wd) is played too: copied with the state for run-ahead (app.js presentAhead)
  boot() { this.S = this.attractState(); },
  attractState() { return { mode: 'title', t: 0 }; },
  boardKey(gm) { return gm === 'arcade' ? RECKEY + '-arcade' : gm === 'easy' ? RECKEY + '-easy' : RECKEY; },
  scores(gm) { if (gm == null) gm = this.S && this.S.gm || 'normal'; const r = BB.load(); return (r.scores && r.scores[this.boardKey(gm)]) || [{ n: 'KGE', s: 50000 }, { n: 'MIO', s: 40000 }, { n: 'INK', s: 30000 }, { n: 'CAT', s: 25000 }, { n: 'LMP', s: 20000 }, { n: 'STR', s: 15000 }, { n: 'NIT', s: 10000 }, { n: 'OWL', s: 8000 }, { n: 'BIT', s: 5000 }, { n: 'BOX', s: 3000 }]; },
  hi(gm) { return this.scores(gm)[0].s; },
  contStock() { const r = BB.load(), n = (r.plays && r.plays[RECKEY]) || 0; return Math.min(2, 1 + Math.floor(n / 3)); },
  selectMode() { const r = BB.load(), g = r.gm && r.gm[RECKEY]; this.S = { mode: 'select', t: 0, sel: g === 'easy' ? 0 : g === 'arcade' ? 2 : 1 }; },
  // the DEBUG MENU (js/debug.js, F3 in a build still being made): any stage, any round; the ending
  dbg: {
    stages() { return ST.DEFS.map(d => d.name); }, rounds: 9,
    jump(i, o) { const S = this.S; S.stage = i; if (o.round) S.round = o.round; this.loadStage(true); },
    invOf() { return this.Wd && this.Wd.P; },
    extra: [{ l: 'ENDING', run(o) { this.newGame(o.mode); const S = this.S; S.stage = ST.count - 1; this.loadStage(true); S.mode = 'ending'; S.t = 0; S.sp = 0; Chip.stop(); Chip.play('ending'); } }],
  },
  newGame(gm) {
    gm = gm === 'arcade' || gm === 'easy' ? gm : 'normal';
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    this.S = { mode: 'opening', t: 0, sp: 0, stage: 0, round: 1, score: 0, lives: 3, nextLife: 20000, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm, cont: gm === 'arcade' ? 0 : gm === 'easy' ? 2 : this.contStock(), conts: 0, frame: 0 }; BB.dipRun(this.S, this.id);   // the operator's DIP settings (core.js)
    Chip.stop(); Chip.play('story');
    if (this.onStart) this.onStart();
  },
  easy() { return this.S.gm === 'easy'; },
  monSpd() { return (this.easy() ? 0.75 : Math.min(1.8, 1 + (this.S.round - 1) * 0.2)) * BB.rk(this.S, 0.08); },   // (× the DIP rank, core.js BB.rk)
  def() { return ST.DEFS[this.S.stage]; },
  theme() { return THEMES[this.L.theme] || THEMES.nursery; },
  loadStage(fresh) {
    const S = this.S;
    this.L = ST.build(S.stage);
    if (fresh) { S.bossDone = 0; S.got = this.L.items.map(() => 0); S.killed = this.L.mons.map(() => 0); S.cpi = -1; S.stars = 0; S.kills = 0; S.miss = 0; S.tPlay = 0; S.chain = 0; }
    this.spawn();
    S.mode = 'intro'; S.t = 0; S.stageF = S.frame;
    Chip.stop(); Chip.play('start');
  },
  // Kage at the start or the last candle lit; every lamp back where it hung; the creatures not yet burnt back home
  spawn() {
    const S = this.S, L = this.L;
    this.Wd = Ph.world(L);
    const x = S.cpi >= 0 ? L.cps[S.cpi] : L.start[0];
    const P = this.Wd.P; P.x = x; P.y = ST.FLOOR; P.inv = 90; P.face = 1;
    this.Wd.st.t = S.frame;
    S.W = { st: this.Wd.st, P, lv: this.Wd.lv };
    S.cam = { x: Math.max(0, Math.min(L.W - SW, x - 120)) };
    S.mon = L.mons.map((m, i) => S.killed[i] ? null : this.newMon(m, i)).filter(Boolean);
    S.fx = []; S.pops = []; S.blobs = []; S.soot = []; S.time = this.timeLimit() * 60; S.hurry = 0; S.spawnT = 420; S.cracks = []; S.stop = 0; S.flash = 0; S.go = 0; S.boss = null; S.lock = null; S.shake = 0; S.cast = 0; S.castT = 0; S.dead = 0; S.lampUsed = S.lampUsed || 0; S.squeeze = 0;
    Ph.mask(this.Wd, S.cam.x);
  },
  newMon(m, i) {
    if (m.k === 'cat') return { k: 'cat', i, x: m.x, y: m.y, ox: m.x, oy: m.y, d: -1, vy: 0, st: 'walk', t: 0, lit: 0, on: 0 };
    if (m.k === 'drip') return { k: 'drip', i, x: m.x, t: (m.ph || 0), on: 0, n: 0 };
    if (m.k === 'spider') return { k: 'spider', i, x: m.x, top: m.top || 6, rest: m.len || 50, y: (m.top || 6) + (m.len || 50), st: 'hang', t: 0, lit: 0, on: 0, d: 1 };
    if (m.k === 'eel') return { k: 'eel', i, x: m.x, y: m.y, ox: m.x, oy: m.y, span: m.span || 40, d: 1, vx: 0, vy: 0, st: 'swim', t: 0, lit: 0, on: 0, cd: 60 };
    return null;
  },
  addScore(n, x, y, c) {
    const S = this.S; S.score += n; if (x != null) S.pops.push({ x, y, t: 50, n: String(n), c: c || '7' });
    if (S.score >= S.nextLife * BB.ext(S)) { S.lives++; S.nextLife += S.nextLife === 20000 ? 40000 : 60000; Chip.sfx('oneup'); S.pops.push({ x: S.cam.x + 160, y: 90, t: 80, n: '1UP!', c: 'm' }); }
  },
  sfx(n) { if (!this.S.demo) Chip.sfx(n); },
  live() { const m = this.S.mode; return m === 'play' || m === 'demo'; },
  resumeSong(S) { return ST.DEFS[S.stage].music; },
  saveLabel(S) { return 'STAGE ' + (S.stage + 1) + (S.round > 1 ? ' / ROUND ' + S.round : ''); },

  /* ================= step ================= */
  step() {
    const S = this.S; S.t++;
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores' || S.mode === 'demo') return this.stepAttract();
    if (S.mode === 'entry') return this.stepEntry();
    if (S.mode === 'select') return this.stepSelect();
    if (S.mode === 'continue') return this.stepContinue();
    if (S.mode === 'opening' || S.mode === 'ending') return this.stepStory();
    if (S.mode === 'gameover') { if (S.t > (S.fin ? 900 : 300) || (S.t > (S.fin ? 150 : 60) && (IN.p('a') || IN.p('st')))) this.afterGame(); return; }
    S.frame++;
    this.stepFx();
    if (S.mode === 'intro') { this.world({}); this.stepCam(); if (S.t > 90) { S.mode = 'play'; S.t = 0; S.go = 50; Chip.play(this.L.music); } return; }
    if (S.mode === 'dying') return this.stepDying();
    if (S.mode === 'clear') return this.stepClear();
    this.stepPlay();
  },
  // one frame of the wall (the lamp, the toys, Kage)
  world(inp) {
    const Wd = this.Wd, S = this.S;
    const ev = Ph.tick(Wd, inp, S.cam.x);
    S.W.st = Wd.st;
    return ev;
  },
  stepPlay() {
    const S = this.S, L = this.L, Wd = this.Wd, P = Wd.P;
    if (S.go > 0) S.go--; if (S.flash > 0) S.flash--;
    if (S.stop > 0) { S.stop--; return; }   // hit-stop: the world holds its breath for a few frames
    S.tPlay++;
    // the clock runs down (arcade time): HURRY UP at 30, a miss at 0
    if (!S.demo && !(S.lock != null && S.bossDone)) {
      S.time--;
      if (S.time === 30 * 60) { S.hurry = 1; this.sfx('hurry'); S.pops.push({ x: S.cam.x + 160, y: 70, t: 120, n: 'HURRY UP!', c: 'p' }); }
      if (S.time <= 0) { S.time = 0; return this.die('time'); }
    }
    this.stepNight();
    if (!this.live()) return;
    let inp;
    if (S.demo) { try { inp = this.pl(this.Wd); } catch (e) { inp = null; } if (!inp) { S.demoEnd = 1; inp = {}; } }
    else inp = { l: IN.h('l'), r: IN.h('r'), u: IN.h('u'), d: IN.h('d'), jp: IN.p('a'), jh: IN.h('a'), lamp: IN.h('b') };
    const lamp = !!inp.lamp;
    const ev = this.world(inp);
    if (P.inv > 0) P.inv--;
    if (lamp) { S.castT++; if ((inp.l || inp.r || inp.u || inp.d) && !S.lampUsed) S.lampUsed = 1; } else S.castT = 0;
    S.cast = lamp ? 1 : 0;
    if (ev.jump) this.sfx('jump');
    if (ev.land != null && ev.land > 6) this.sfx('land');
    if (ev.lampMoved && (S.frame & 7) === 0) this.sfx('creak');
    if (ev.edge) this.sfx('clink');
    if (ev.blocked && (S.frame & 15) === 0) this.sfx('clink');
    // squeezed by a moving toy: pushed clear if at all possible; caught for a moment = a miss
    if (P.squeezed) { if (++S.squeeze > 8) return this.die('hit'); } else S.squeeze = 0;
    if (ev.fall || P.y > WH + 12) return this.die('fall');
    if (L.boss && !S.bossDone) { this.stepArena(); if (!this.live()) return; }
    else if (S.lock != null) this.clampArena();
    this.stepCam();
    this.stepMons();
    if (!this.live()) return;
    this.stepItems();
    // candles (checkpoints) and the goal
    L.cps.forEach((x, i) => { if (i > S.cpi && P.x >= x && P.gnd) { S.cpi = i; this.sfx('cp'); this.sparks(x, ST.FLOOR - 14, 10, 'm'); S.pops.push({ x, y: ST.FLOOR - 30, t: 60, n: 'CANDLE LIT', c: 'm' }); } });
    const [gx, gy] = L.goal;
    if (Math.abs(P.x - gx) < 12 && Math.abs(P.y - gy) < 6 && P.gnd && !S.demo && (!L.boss || S.bossDone)) { S.mode = 'clear'; S.t = 0; Chip.stop(); Chip.play('clear'); S.tally = this.tally(); this.sparks(gx, gy - 20, 24, 'l'); }
    if (S.chainT > 0 && --S.chainT === 0) S.chain = 0;
  },
  timeLimit() { return this.L.par + (this.easy() ? 120 : 90); },
  // the Night does not wait: now and then a crack opens in the ceiling ahead and an inkcat drops out of it (more often
  // when time is short, and as the rounds go by); never in the boss's room, never near the goal
  stepNight() {
    const S = this.S, L = this.L, P = this.Wd.P;
    for (const c of S.cracks) {
      c.t++;
      if (c.t === 48) { const m = this.newMon({ k: 'cat', x: c.x, y: 18 }, null); m.on = 1; m.vy = 0; m.night = 1; S.mon.push(m); this.sfx('plop'); for (let i = 0; i < 5; i++) this.smoke(c.x - 4 + i * 2, 8); }
    }
    S.cracks = S.cracks.filter(c => c.t < 60);
    if (S.lock != null || P.x > L.goal[0] - 260 || P.x < 200) return;
    const rate = (S.hurry ? 2 : 1) * (1 + (S.round - 1) * 0.3) * (this.easy() ? 0.6 : 1) * BB.rk(S, 0.08);
    S.spawnT -= rate;
    if (S.spawnT > 0) return;
    S.spawnT = 520 - Math.min(160, S.stage * 60);
    if (S.mon.filter(m => m.night && !m.dead).length >= 2) return;
    // ahead of Kage, just off the edge of the screen's middle, over something to land on
    const M = this.Wd.M;
    for (const dx of [150, 120, 170, 100]) {
      const x = Math.round(P.x + P.face * dx); if (x < S.cam.x + 16 || x > S.cam.x + SW - 16) continue;
      let floor = -1; for (let y = 30; y < WH; y++) if (Ph.at(M, x, y)) { floor = y; break; }
      if (floor < 60 || this.band(x, floor - 6) <= 1) continue;
      S.cracks.push({ x, t: 0 }); this.sfx('creak'); return;
    }
  },
  stepCam() {
    const S = this.S, L = this.L, P = this.Wd.P, Wd = this.Wd;
    if (S.lock != null) { const d = S.lock - S.cam.x; S.cam.x += Math.abs(d) < 0.5 ? d : d * 0.12; if (S.shake > 0) S.shake--; return; }
    let tx = P.x - 140 + P.face * 16;
    if (S.cast) {   // keep the lamp in view while it is being moved
      const lp = Wd.st.lamps[Ph.zoneAt(L, P.x)];
      if (lp[0] < tx + 24) tx = Math.max(lp[0] - 24, P.x - 290);
      if (lp[0] > tx + 296) tx = Math.min(lp[0] - 296, P.x - 30);
    }
    tx = Math.max(0, Math.min(L.W - SW, tx));
    const d = tx - S.cam.x; S.cam.x += Math.abs(d) < 0.5 ? d : d * 0.1;
  },
  // how bright the wall is at a point: 0 = the hot centre, 1 = the bright ring (both burn the Night's creatures),
  // 2 = the soft ring, 3 = dim wall, 4 = dark, 9 = in a shadow
  band(x, y) {
    const M = this.Wd.M; if (Ph.at(M, x, y) || (M.e && (() => { const i = Math.floor(x) - M.x0; return i >= 0 && i < M.w && y >= 0 && y < WH && M.e[Math.floor(y) * M.w + i]; })())) return 9;
    const L = this.L, zi = Ph.zoneAt(L, x), z = L.zones[zi], lp = this.Wd.st.lamps[zi], d = Math.hypot(x - lp[0], y - lp[1]);
    return d < z.R[0] ? 0 : d < z.R[1] ? 1 : d < z.R[2] ? 2 : d < z.R[2] + 70 ? 3 : 4;
  },
  /* ---------------- the Night's creatures ---------------- */
  stepMons() {
    const S = this.S, L = this.L, P = this.Wd.P, M = this.Wd.M, sp = this.monSpd();
    const x0 = M.x0 + 4, x1 = M.x0 + M.w - 4;
    for (const m of S.mon) {
      if (m.dead) continue;
      if (!m.on) { if (m.x > x0 + 12 && m.x < x1 - 12) m.on = 1; else continue; }
      if (m.x < x0 - 40 || m.x > x1 + 40) { continue; }
      if (m.k === 'cat') this.stepCat(m, sp);
      else if (m.k === 'drip') this.stepDrip(m);
      else if (m.k === 'spider') this.stepSpider(m, sp);
      else if (m.k === 'eel') this.stepEel(m, sp);
      if (!this.live()) return;
    }
    for (const b of S.blobs) { if (!b.dead) this.stepBlob(b, sp); if (!this.live()) return; }
    S.mon = S.mon.filter(m => !m.dead || m.burnT > 0); S.blobs = S.blobs.filter(b => !b.dead || b.burnT > 0);
  },
  solidAt(x, y) { return Ph.at(this.Wd.M, x, y); },
  // stand a creature on whatever is under it (box w×h, feet at y); falls when the shadow under it slides away
  ground(m, w, h) {
    m.vy = Math.min(4, (m.vy || 0) + 0.3);
    let y = m.y, steps = Math.ceil(m.vy);
    // pushed up out of a shadow that moved onto it
    for (let u = 0; u < 10 && this.solidAt(m.x, y - 1); u++) y--;
    let g = false;
    for (let k = 0; k < steps; k++) { if (this.solidAt(m.x - w / 2 + 1, y) || this.solidAt(m.x, y) || this.solidAt(m.x + w / 2 - 1, y)) { g = true; break; } y++; }
    if (!g && (this.solidAt(m.x - w / 2 + 1, y) || this.solidAt(m.x, y) || this.solidAt(m.x + w / 2 - 1, y))) g = true;
    if (g) m.vy = 0;
    m.y = y; m.gnd = g;
    if (m.y > WH + 20) m.dead = 1;
    return g;
  },
  // light: two bright rings burn them (a few frames of light first, so a passing flicker does not)
  burnCheck(m, w, h, cy) {
    const b = Math.min(this.band(m.x, cy), this.band(m.x - w / 3, cy), this.band(m.x + w / 3, cy));
    if (b <= 1) { if (++m.lit >= 4) { m.st = 'burn'; m.t = 0; m.burnT = MON[m.k === 'blob' ? 'blob' : m.k].burn - (b === 0 ? 6 : 0); this.sfx('sizzle'); } }
    else m.lit = 0;
  },
  stepCat(m, sp) {
    const S = this.S, P = this.Wd.P, C = MON.cat;
    m.t++;
    if (m.st === 'burn') { if (m.t >= m.burnT) this.kill(m, C.pts); else if (m.t % 3 === 0) this.smoke(m.x + (m.t % 7) - 3, m.y - 6); return; }
    const g = this.ground(m, C.w, C.h); if (m.dead) return;
    this.burnCheck(m, C.w, C.h, m.y - 5); if (m.st === 'burn') return;
    if (m.st === 'stun') { if (m.t > 150) { m.st = 'walk'; m.t = 0; } return; }
    if (m.st === 'pounce') {
      m.x += m.vx; if (this.solidAt(m.x + Math.sign(m.vx) * 6, m.y - 5)) { m.x -= m.vx; m.vx = 0; }
      if (g && m.t > 6) { m.st = 'walk'; m.t = -40; }
    } else if (m.st === 'crouch') {
      if (m.t > 26) { m.st = 'pounce'; m.t = 0; m.vy = -3.1; m.y -= 1; m.vx = m.d * 2.3 * Math.min(1.3, sp); this.sfx('hiss'); }
    } else if (g) {
      const ax = m.x + m.d * 8;
      const wall = this.solidAt(ax, m.y - 4) && this.solidAt(ax, m.y - 7);
      const edge = !this.solidAt(ax, m.y) && !this.solidAt(ax, m.y + 1) && !this.solidAt(ax, m.y + 2);
      const bright = this.band(m.x + m.d * 22, m.y - 5) <= 1;
      if (wall || edge || bright) m.d = -m.d;
      else {
        let ny = m.y; for (let u = 0; u < 4 && this.solidAt(m.x + m.d, ny - 1); u++) ny--;
        m.x += m.d * 0.55 * sp; m.y = ny;
      }
      // Kage ahead, close and level: it crouches, then springs
      const dx = P.x - m.x;
      if (m.t > 0 && Math.abs(dx) < 70 && Math.abs(P.y - m.y) < 26 && Math.sign(dx) === m.d && !P.dead) { m.st = 'crouch'; m.t = 0; }
    }
    this.touch(m, C.w, C.h);
  },
  stepDrip(m) {
    const S = this.S, per = 170;
    m.t++;
    const ph = m.t % per;
    if (ph === 40) { m.drop = { x: m.x, y: 4, vy: 0 }; }
    if (m.drop) {
      const d = m.drop; d.vy = Math.min(4, d.vy + 0.18); d.y += d.vy;
      const P = this.Wd.P;
      if (Math.abs(P.x - d.x) < 6 && d.y > P.y - 16 && d.y < P.y + 2 && !P.inv && !S.demo) { m.drop = null; return this.die('hit'); }
      if (this.solidAt(d.x, d.y) || d.y > WH) {
        if (d.y < WH && this.band(d.x, d.y - 3) > 1 && S.blobs.filter(b => !b.dead).length < 3) { S.blobs.push({ k: 'blob', x: d.x, y: Math.floor(d.y), vy: 0, vx: 0, t: 0, st: 'walk', lit: 0, d: 1 }); this.sfx('plop'); }
        else { this.smoke(d.x, d.y - 2); this.sfx('plop'); }
        m.drop = null;
      }
    }
  },
  // HANGSPIDER: bobs on its thread in the dark; drops when Kage passes under, waits, climbs back
  stepSpider(m, sp) {
    const P = this.Wd.P, C = MON.spider;
    m.t++;
    if (m.st === 'burn') { if (m.t >= m.burnT) this.kill(m, C.pts); else if (m.t % 3 === 0) this.smoke(m.x, m.y - 4); return; }
    this.burnCheck(m, C.w, C.h, m.y - 4); if (m.st === 'burn') return;
    if (m.st === 'hang') {
      m.y = m.top + m.rest + Math.round(Math.sin(m.t / 30) * 3);
      if (Math.abs(P.x - m.x) < 22 && P.y > m.y + 4 && m.t > 30 && !P.dead) { m.st = 'drop'; m.t = 0; m.vy = 0.5; this.sfx('hiss'); }
    } else if (m.st === 'drop') {
      m.vy = Math.min(3.2 * Math.min(1.3, sp), m.vy + 0.25); m.y += m.vy;
      if (this.solidAt(m.x, m.y + 1) || m.y > m.top + 170) { m.st = 'wait'; m.t = 0; }
    } else if (m.st === 'wait') { if (m.t > 45) { m.st = 'climb'; m.t = 0; } }
    else if (m.st === 'climb') { m.y -= 0.8; if (m.y <= m.top + m.rest) { m.st = 'hang'; m.t = 0; } }
    // the thread is cut by a shadow sweeping through it? no: threads are the Night's own, they pass through shadows
    this.touch(m, C.w, C.h);
  },
  // GLOOM EEL: swims inside whatever shadow covers it (only its eyes show); leaps out at Kage walking above;
  // a shadow sliding away leaves it in the open: in the bright rings it burns, elsewhere it falls till a shadow takes it
  stepEel(m, sp) {
    const P = this.Wd.P, C = MON.eel;
    m.t++; if (m.cd > 0) m.cd--;
    if (m.st === 'burn') { if (m.t >= m.burnT) this.kill(m, C.pts); else if (m.t % 3 === 0) this.smoke(m.x + (m.t % 9) - 4, m.y - 3); return; }
    const cov = !!this.solidAt(m.x, m.y - 3);
    if (m.st === 'swim') {
      if (!cov) { m.st = 'open'; m.vy = 0; m.t = 0; }
      else {
        const ax = m.x + m.d * 10;
        if (!this.solidAt(ax, m.y - 3) || Math.abs(ax - m.ox) > m.span) m.d = -m.d; else m.x += m.d * 0.45 * sp;
        if (m.y > m.oy && this.solidAt(m.x, m.y - 4)) m.y -= 0.5; else if (m.y < m.oy && this.solidAt(m.x, m.y - 2)) m.y += 0.5;
        if (!m.cd && P.gnd && !P.dead && Math.abs(P.x - m.x) < 28 && P.y < m.y && m.y - P.y < 80) { m.st = 'leap'; m.t = 0; m.vy = -4.4 - Math.min(1.2, (m.y - P.y) / 60); m.vx = Math.sign(P.x - m.x) * 0.5; m.d = Math.sign(P.x - m.x) || 1; this.sfx('splash'); }
      }
    } else if (m.st === 'leap' || m.st === 'open') {
      m.vy = Math.min(4, m.vy + (m.st === 'leap' ? 0.17 : 0.25)); m.y += m.vy; m.x += m.vx;
      if (m.vy > 0 && cov && m.t > 6) { m.st = 'swim'; m.cd = 90; m.vx = 0; m.oy = Math.max(m.oy, m.y); }
      else if (!cov) { this.burnCheck(m, C.w, C.h, m.y - 3); if (m.st === 'burn') return; }
      if (m.y > WH + 10) { m.dead = 1; return; }
    }
    if (!cov && m.st !== 'burn') this.touch(m, C.w, C.h);
  },
  stepBlob(b, sp) {
    const S = this.S, P = this.Wd.P, C = MON.blob;
    b.t++;
    if (b.st === 'burn') { if (b.t >= b.burnT) this.kill(b, C.pts); else if (b.t % 3 === 0) this.smoke(b.x, b.y - 3); return; }
    const g = this.ground(b, C.w, C.h); if (b.dead) return;
    this.burnCheck(b, C.w, C.h, b.y - 3); if (b.st === 'burn') return;
    if (!g) { b.x += b.vx; if (this.solidAt(b.x + Math.sign(b.vx) * 4, b.y - 3)) { b.x -= b.vx; b.vx = 0; } }
    else { b.vx = 0; if (b.t % 56 === 0) { b.d = P.x > b.x ? 1 : -1; b.vy = -2.4; b.y -= 1; b.vx = b.d * 0.9 * sp; } }
    this.touch(b, C.w, C.h);
  },
  /* ---------------- the boss: SOOT KING (the kitchen's stove) ----------------
     claude/bitbox-shadow-spec.md §5. The arena is one screen; the lamp's two bright rings scorch him (a bar of soot
     burns off), so he keeps to the dark and runs from the light when hurt. Stomp his head: stunned, he cannot run. */
  clampArena() { const P = this.Wd.P, a = this.S.lock; if (P.x < a + 6) { P.x = a + 6; P.vx = Math.max(0, P.vx); } if (P.x > a + SW - 6) { P.x = a + SW - 6; P.vx = Math.min(0, P.vx); } },
  stepArena() {
    const S = this.S, L = this.L, P = this.Wd.P, B = L.boss;
    if (!S.boss && S.lock == null && P.x >= B.arena + 30 && P.gnd) {
      S.lock = B.arena; S.boss = { k: 'king', x: B.x, y: -10, vy: 0, d: -1, st: 'enter', t: 0, hp: KING_HP, lit: 0, hurt: 0, guard: 0, cd: 90, ph: 1, gnd: 0 };
      S.bossT = 0; Chip.stop(); Chip.play('boss'); this.sfx('hiss');
    }
    if (S.lock != null) this.clampArena();
    if (S.boss) { S.bossT++; this.stepKing(S.boss); }
    // soot balls
    for (const b of S.soot) {
      b.vy = Math.min(4, b.vy + 0.13); b.x += b.vx; b.y += b.vy; b.t++;
      if (!P.inv && !P.dead && Math.abs(P.x - b.x) < 6 && b.y > P.y - 15 && b.y < P.y + 2) { b.dead = 1; this.die('hit'); return; }
      if (b.y > WH || this.solidAt(b.x, b.y + 2)) {
        b.dead = 1;
        if (b.y < WH && this.band(b.x, b.y - 3) > 1 && S.blobs.filter(q => !q.dead).length < 3) { S.blobs.push({ k: 'blob', x: b.x, y: Math.floor(b.y + 2), vy: 0, vx: 0, t: 0, st: 'walk', lit: 0, d: 1 }); this.sfx('plop'); }
        else { this.smoke(b.x, b.y); this.smoke(b.x + 2, b.y - 2); this.sfx('sizzle'); }
      } else if (this.band(b.x, b.y) === 0) { b.dead = 1; this.smoke(b.x, b.y); this.sfx('sizzle'); }   // the hot centre burns them in the air
    }
    S.soot = S.soot.filter(b => !b.dead);
  },
  kingBand(m) { return Math.min(this.band(m.x - 9, m.y - 10), this.band(m.x, m.y - 12), this.band(m.x + 9, m.y - 10)); },
  // the darkest place on the floor of the arena (away from Kage a little)
  kingHide(m) {
    const a = this.S.lock, P = this.Wd.P; let best = m.x, bs = -1e9;
    for (let x = a + 24; x <= a + SW - 24; x += 16) {
      const lp = this.Wd.st.lamps[Ph.zoneAt(this.L, x)], d = Math.hypot(x - lp[0], ST.FLOOR - 10 - lp[1]);
      const sc = d - Math.max(0, 70 - Math.abs(x - P.x)) * 0.8 - Math.abs(x - m.x) * 0.15;
      if (sc > bs) { bs = sc; best = x; }
    }
    return best;
  },
  stepKing(m) {
    const S = this.S, P = this.Wd.P, a = S.lock, sp = this.monSpd() * (m.ph === 2 ? 1.3 : 1);
    m.t++; if (m.hurt > 0) m.hurt--;
    if (m.st === 'enter') {
      m.vy = Math.min(5, m.vy + 0.25); m.y += m.vy;
      if (m.y > 40 && this.ground(m, KW, KH)) { m.st = 'prowl'; m.t = 0; S.shake = 18; this.sfx('stomp'); for (let i = 0; i < 10; i++) this.smoke(m.x - 14 + i * 3, m.y - 2); }
      return;
    }
    if (m.st === 'die') {
      if (m.t % 4 === 0) { this.smoke(m.x + ((m.t * 7) % 30) - 15, m.y - 4 - ((m.t * 3) % 20)); this.sfx('sizzle'); }
      if (m.t === 150) {
        S.shake = 24; this.sparks(m.x, m.y - 14, 30, 'l'); this.sparks(m.x, m.y - 14, 20, 'm'); this.sfx('poof4');
        this.addScore(10000, m.x, m.y - 30, 'm'); S.kills++; S.boss = null; S.bossDone = 1; S.soot.length = 0;
        for (const b of S.blobs) if (!b.dead) { b.st = 'burn'; b.t = 0; b.burnT = 12; }
        Chip.stop(); Chip.play('entry');
      }
      return;
    }
    const g = this.ground(m, KW, KH);
    // the light: the two bright rings scorch him
    const b = this.kingBand(m);
    // his coat of soot shields him; knocked loose by a stomp (stunned), the two bright rings burn it off
    if (m.guard > 0) m.guard--;
    if (b <= 1 && m.st === 'stun' && !m.guard) {
      m.lit += b === 0 ? 2 : 1;
      if (m.t % 3 === 0) this.smoke(m.x + ((m.t * 5) % 24) - 12, m.y - 18 - (m.t % 6));
      if (m.lit >= KING_BURN) {
        m.lit = 0; m.hp--; m.hurt = 16; m.guard = 40; this.sfx('sizzle'); this.addScore(500, m.x, m.y - 30);
        for (let i = 0; i < 6; i++) this.smoke(m.x - 10 + i * 4, m.y - 20);
        if (m.hp <= 0) { m.st = 'die'; m.t = 0; S.shake = 30; Chip.stop(); this.sfx('hurt'); return; }
        if (m.hp === KING_HP >> 1 && m.ph === 1) { m.ph = 2; S.shake = 20; this.sfx('hiss'); m.st = 'flee'; m.t = 0; }
      }
    } else if (b <= 1 && m.st === 'prowl' && m.t > 30 && m.t % 2 === 0 && m.t % 20 === 0) { /* he shies from it: prowl already heads for the dark */ }
    else if (m.lit > 0 && m.st !== 'stun') m.lit = 0;
    const walk = (dir, v) => {
      const ax = m.x + dir * (KW / 2 + 2);
      if (ax < a + 14 || ax > a + SW - 14) return false;
      if (this.solidAt(ax, m.y - 6) && this.solidAt(ax, m.y - 12)) { if (g) { m.vy = -3.6; m.y -= 1; } return false; }   // a toy's shadow in the way: over it
      let ny = m.y; for (let u = 0; u < 4 && this.solidAt(m.x + dir, ny - 1); u++) ny--;
      m.x += dir * v; m.y = ny; return true;
    };
    if (m.st === 'stun') { if (m.t > (m.ph === 2 ? 80 : 110)) { m.st = 'flee'; m.t = 0; } }
    else if (m.st === 'flee') {
      const lp = this.Wd.st.lamps[Ph.zoneAt(this.L, m.x)]; const dir = m.x < lp[0] ? -1 : 1; m.d = dir;
      // cornered against the wall: a great leap back over the room (over Kage, if he is in the way)
      if (!walk(dir, 1.7 * sp) && g) { m.st = 'pounce'; m.t = 0; m.d = -dir; m.vy = -4.6; m.y -= 1; m.vx = -dir * 2.6; this.sfx('hiss'); return; }
      if (m.t > 60) { m.st = 'prowl'; m.t = 0; }
    } else if (m.st === 'crouch') {
      if (m.t > (m.ph === 2 ? 22 : 32)) { m.st = 'pounce'; m.t = 0; m.vy = -3.9; m.y -= 1; m.vx = m.d * 2.5 * Math.min(1.3, sp); this.sfx('hiss'); }
    } else if (m.st === 'pounce') {
      const nx = m.x + m.vx; if (nx > a + 16 && nx < a + SW - 16 && !this.solidAt(nx + Math.sign(m.vx) * KW / 2, m.y - 8)) m.x = nx; else m.vx = 0;
      if (g && m.t > 6) { m.st = 'prowl'; m.t = 0; S.shake = 6; this.sfx('land'); }
    } else if (m.st === 'spit') {
      m.d = P.x > m.x ? 1 : -1;
      if (m.t === 18) {
        const n = m.ph === 2 ? 5 : 3, tt = 52;
        for (let k = 0; k < n; k++) { const tx = P.x + (k - (n - 1) / 2) * 26; const y0 = m.y - 18; S.soot.push({ x: m.x + m.d * 12, y: y0, vx: (tx - m.x - m.d * 12) / tt, vy: (P.y - 2 - y0 - 0.5 * 0.13 * tt * tt) / tt, t: 0 }); }
        this.sfx('plop');
      }
      if (m.t > 40) { m.st = 'prowl'; m.t = 0; }
    } else {   // prowl: to the darkest spot, then (now and then) pounce or spit
      if (g) {
        const tx = this.kingHide(m), dx = tx - m.x;
        if (Math.abs(dx) > 4) { m.d = Math.sign(dx); walk(m.d, 0.8 * sp); } else m.d = P.x > m.x ? 1 : -1;
        if (--m.cd <= 0) {
          const near = Math.abs(P.x - m.x) < 110 && Math.abs(P.y - m.y) < 40 && !P.dead;
          m.d = P.x > m.x ? 1 : -1; m.st = near ? 'crouch' : 'spit'; m.t = 0; m.cd = m.ph === 2 ? 95 : 140;
        }
      }
    }
    // Kage and the king: from above, a stomp (stunned); otherwise lost, unless he is stunned (then he is only soot)
    if (!P.inv && !P.dead && m.st !== 'stun' && Math.abs(P.x - m.x) < KW / 2 + 3 && P.y > m.y - KH - 1 && P.y - 14 < m.y) {
      if (P.vy > 0.4 && P.y < m.y - KH + 8) { P.vy = -3.6; P.jumping = false; P.gnd = 0; this.sfx('stomp'); m.st = 'stun'; m.t = 0; m.vx = 0; this.addScore(100, m.x, m.y - 30); S.shake = 4; }
      else if (!S.demo) this.die('hit');
    }
  },
  // Kage meets a creature: from above it is squashed flat (cats: stunned, blobs: gone), otherwise he is lost
  touch(m, w, h) {
    const P = this.Wd.P; if (P.inv || m.st === 'burn' || m.st === 'stun') return;
    if (Math.abs(P.x - m.x) < (w / 2 + 3) && P.y > m.y - h - 1 && P.y - 14 < m.y) {
      if (P.vy > 0.4 && P.y < m.y - h + 5) {
        P.vy = -3.2; P.jumping = false; P.gnd = 0; this.sfx('stomp'); this.S.stop = 3;
        if (m.k === 'cat') { m.st = 'stun'; m.t = 0; this.addScore(50, m.x, m.y - 14); }
        else this.kill(m, MON.blob.pts);
        return;
      }
      if (!this.S.demo) this.die('hit');
    }
  },
  kill(m, pts) {
    const S = this.S; m.dead = 1; m.burnT = 0; if (m.i != null) S.killed[m.i] = 1;
    S.kills++; S.chain = Math.min(5, (S.chainT > 0 ? S.chain : 0) + 1); S.chainT = 90;
    const n = pts * (1 << (S.chain - 1)); this.addScore(n, m.x, m.y - 14, S.chain > 1 ? 'm' : '7');
    for (let i = 0; i < 8; i++) this.smoke(m.x + (i % 4) * 3 - 5, m.y - 3 - (i >> 2) * 4);
    this.sparks(m.x, m.y - 5, 10, 'l'); this.sparks(m.x, m.y - 5, 8, 'n'); this.sfx('poof' + Math.min(4, S.chain - 1));
    S.stop = Math.max(S.stop, S.chain > 1 ? 4 : 2);
    if (S.chain >= 2) S.pops.push({ x: m.x, y: m.y - 26, t: 40, n: S.chain + ' CHAIN!', c: S.chain >= 4 ? 'p' : 'l' });
    if (S.chain >= 3) { S.flash = 6; S.shake = Math.max(S.shake, 8); }
  },
  stepItems() {
    const S = this.S, P = this.Wd.P;
    this.L.items.forEach((it, i) => {
      if (S.got[i]) return;
      if (Math.abs(P.x - it.x) < 8 && P.y - 7 - it.y < 11 && it.y - (P.y - 7) < 11) {
        S.got[i] = 1;
        if (it.k === 'star') { S.stars++; S.sRun = (S.sRunT > 0 ? (S.sRun || 0) + 1 : 0); S.sRunT = 40; this.sfx('st' + Math.min(11, S.sRun)); this.sparks(it.x, it.y, 4, 'l'); }
        else { this.addScore(ITEM_PTS[it.k], it.x, it.y - 8, 'x'); this.sfx('item'); this.sparks(it.x, it.y, 10, 'x'); }
      }
    });
    if (S.sRunT > 0) S.sRunT--;
  },

  /* ---------------- miss, clear, continue ---------------- */
  die(why) {
    const S = this.S, P = this.Wd.P; if (S.demo) { if (why === 'fall') S.demoEnd = 1; return; }
    if (S.mode !== 'play' || (P.inv && why !== 'fall')) return;
    S.mode = 'dying'; S.t = 0; S.why = why; S.miss++;
    Chip.stop(); this.sfx(why === 'fall' ? 'fall' : 'hurt');
    P.dead = 1; P.dvx = -P.face * 0.8; P.dvy = why === 'fall' ? 0 : -3;
  },
  stepDying() {
    const S = this.S, P = this.Wd.P;
    if (S.t === 40) Chip.play('miss');
    if (S.why !== 'fall') { P.x += P.dvx; P.y += P.dvy; P.dvy += 0.15; if (S.t > 30 && S.t % 4 === 0) this.smoke(P.x + (S.t % 9) - 4, P.y - 8); }
    this.stepFx();
    if (S.t > 160) {
      S.lives--;
      if (S.lives <= 0) {
        if (S.cont > 0) { S.mode = 'continue'; S.t = 0; S.cs = 0; Chip.stop(); return; }
        return this.gameOver();
      }
      this.spawn(); S.mode = 'intro'; S.t = 60; S.t0 = 1; Chip.play('start');
    }
  },
  gameOver() { const S = this.S; S.mode = 'gameover'; S.t = 0; Chip.stop(); Chip.play('over'); },
  stepContinue() {
    const S = this.S;
    if (IN.p('l') || IN.p('r')) { S.cs ^= 1; Chip.sfx('move'); }
    if (S.t % 60 === 1) Chip.sfx('tick');
    if (IN.p('a') || IN.p('st')) {
      if (S.cs === 0) { S.cont--; S.conts++; S.lives = S.lv0 || 3; S.score = 0; S.nextLife = 20000; Chip.sfx('coin'); this.spawn(); S.mode = 'intro'; S.t = 60; Chip.play('start'); return; }
      return this.gameOver();
    }
    if (IN.p('b') || S.t > 600) this.gameOver();
  },
  par() { return Math.round(this.L.par * (this.easy() ? 1.25 : 1)); },
  clock(f) { const s = Math.floor(f / 60); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); },
  tally() {
    const S = this.S, rows = [['STARS', S.stars, 100], ['INK BURNT', S.kills, 100]];
    const left = Math.floor(Math.max(0, S.time) / 60);
    if (left > 0) rows.push(['TIME BONUS', left, 50]);
    if (S.stars >= this.L.items.filter(i => i.k === 'star').length) rows.push(['ALL STARS', 1, 5000]);
    if (!S.miss) rows.push(['NO MISS', 1, 5000]);
    return { rows, i: 0 };
  },
  stepClear() {
    const S = this.S, T = S.tally;
    this.world({});
    if (S.t > 90 && T.i < T.rows.length && S.t % 24 === 0) { const r = T.rows[T.i]; this.addScore(r[1] * r[2]); T.i++; Chip.sfx('tally'); }
    if (S.t > 90 + 24 * T.rows.length + 120 || (S.t > 120 && T.i >= T.rows.length && IN.p('a'))) {
      if (S.stage + 1 >= ST.count) { S.mode = 'ending'; S.t = 0; S.sp = 0; Chip.stop(); Chip.play('ending'); return; }
      S.stage++; this.loadStage(true);
    }
  },
  /* ---------------- the story ---------------- */
  storyPanel() { const S = this.S; return S.mode === 'opening' ? OPENING[S.sp] : ENDING[S.sp]; },
  stepStory() {
    const S = this.S, pn = this.storyPanel(), full = pn.l.join('').length * 2 + 20, a = IN.p('a');
    const panels = S.mode === 'opening' ? OPENING : ENDING;
    if (S.mode === 'opening' && IN.p('st') && S.t > 10) { S.stage = 0; this.loadStage(true); return; }
    if (a && S.t < full) { S.t = full; return; }
    if ((a && S.t > full) || S.t > full + 220) {
      S.sp++; S.t = 0;
      if (S.sp >= panels.length) {
        if (S.mode === 'opening') { S.stage = 0; this.loadStage(true); }
        else if (this.easy()) { S.mode = 'gameover'; S.t = 0; S.fin = 1; Chip.play('ending'); }
        else { S.round++; S.stage = 0; this.loadStage(true); }
      }
    }
  },
  stepSelect() {
    const S = this.S;
    if (IN.p('u')) { S.sel = (S.sel + 2) % 3; Chip.sfx('move'); }
    if (IN.p('d')) { S.sel = (S.sel + 1) % 3; Chip.sfx('move'); }
    if ((IN.p('a') || IN.p('st')) && S.t > 6) { Chip.sfx('coin'); this.newGame(['easy', 'normal', 'arcade'][S.sel]); }
    else if (IN.p('b')) { this.S = this.attractState(); Chip.play('title'); if (this.onEnd) this.onEnd(); }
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
    const S = this.S;
    if (S.mode === 'demo') {
      S.frame++; this.stepFx(); this.stepPlay();
      if (S.t > 1800 || S.demoEnd) { this.S = { mode: 'cast', t: 0 }; }
      return;
    }
    const len = S.mode === 'title' ? 600 : 480;
    if (S.t > len) {
      if (S.mode === 'title') return this.startDemo();
      S.mode = S.mode === 'cast' ? 'scores' : 'title'; S.t = 0; if (S.mode === 'scores') S.board = ['normal', 'arcade', 'easy'][(this.boardTurn = (this.boardTurn || 0) + 1) % 3];
    }
  },
  // the attract demo: stage 1 played by the pilot (the same route the check plays), Kage can't be hurt
  startDemo(si) {
    // the attract demo plays the stages in turn
    if (si == null) { this.demoN = ((this.demoN == null ? -1 : this.demoN) + 1) % 3; si = this.demoN; }
    this.S = { mode: 'demo', demo: 1, t: 0, stage: si, round: 1, score: 0, lives: 3, nextLife: 1e9, seed: 1, gm: 'normal', frame: 0 };
    const S = this.S; this.L = ST.build(si);
    S.got = this.L.items.map(() => 0); S.killed = this.L.mons.map(() => 0); S.cpi = -1; S.stars = 0; S.kills = 0; S.miss = 0; S.tPlay = 0; S.chain = 0; S.lampUsed = 1;
    this.spawn(); this.Wd.P.inv = 0; this.pl = Ph.pilot(this.L);
  },
  // particles
  sparks(x, y, n, c) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + (this.S.frame || 0); this.S.fx.push({ k: 'sp', x, y, vx: Math.cos(a) * 1.3, vy: Math.sin(a) * 1.3 - 0.5, t: 18 + (i % 3) * 4, c }); } },
  smoke(x, y) { this.S.fx.push({ k: 'sm', x, y, vx: ((this.S.frame * 7) % 5 - 2) * 0.1, vy: -0.4, t: 26 }); },
  stepFx() {
    const S = this.S; if (!S.fx) return;
    for (const f of S.fx) { f.x += f.vx; f.y += f.vy; if (f.k === 'sp') f.vy += 0.06; else f.vx *= 0.96; f.t--; }
    S.fx = S.fx.filter(f => f.t > 0);
    for (const p of S.pops) { p.t--; if (p.t > 25) p.y -= 0.4; }
    S.pops = S.pops.filter(p => p.t > 0);
  },

  /* ================= draw ================= */
  draw(ctx) {
    const S = this.S; D.use(ctx);
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores') return this.drawAttract();
    if (S.mode === 'demo') { D.clear('0'); ctx.save(); ctx.beginPath(); ctx.rect(0, PY, SW, WH); ctx.clip(); ctx.translate(0, PY); this.drawWorld(ctx); ctx.restore(); this.drawHud(); if ((S.t >> 5) & 1) D.text('DEMO PLAY', 160, 40, '0', { a: 'c', s: 2, sh: 'G' }); D.text(BB.startTxt(), 160, 214, (S.t >> 4) & 1 ? 'm' : '7', { a: 'c' }); return; }
    if (S.mode === 'entry') return this.drawEntry();
    if (S.mode === 'select') return this.drawSelect();
    if (S.mode === 'opening' || S.mode === 'ending') return this.drawStory();
    if (S.mode === 'gameover' && S.fin) return this.drawTheEnd();
    D.clear('0');
    const shk = S.shake > 0 ? ((S.shake >> 1) & 1 ? 2 : -2) : 0;
    ctx.save(); ctx.beginPath(); ctx.rect(0, PY, SW, WH); ctx.clip(); ctx.translate(0, PY + shk);
    this.drawWorld(ctx);
    ctx.restore();
    if (S.flash > 0) dither(ctx, 0, PY, SW, WH, '7', S.flash & 1);
    this.drawHud();
    if (S.mode === 'play' && S.go > 0 && (S.go > 30 || (S.go >> 2) & 1)) D.text('GO!', 160, 96, 'm', { a: 'c', s: 3, sh: '0' });
    if (S.mode === 'dying' && S.why === 'time' && S.t > 20) this.banner('TIME UP', 'p');
    if (S.boss || (S.lock != null && !S.bossDone)) { this.drawKingBar(S.boss); if (S.bossT < 100 && (S.bossT >> 3) & 1) this.ja() ? this.jtext(JA.king + '！', 160, 100, 'q', { a: 'c', s: 2 }) : D.text('SOOT KING!', 160, 104, 'q', { a: 'c', s: 2, sh: '0' }); }
    if (S.mode === 'intro') this.drawIntro();
    if (S.mode === 'clear') this.drawClear();
    if (S.mode === 'gameover') this.drawOver();
    if (S.mode === 'continue') this.drawContinue();
  },
  // the wall: every pixel lit by its room's lamp (rings, the wallpaper print) or in a shadow (with a soft fringe)
  wallImg: null,
  drawWall(g, L, Wd, cx) {
    const th = this.theme();
    if (!this.wallImg) { const [c] = canvas(SW, WH); this.wallImg = c; this.wallCtx = c.getContext('2d'); this.wallData = this.wallCtx.createImageData(SW, WH); this.wall32 = new Uint32Array(this.wallData.data.buffer); }
    const out = this.wall32, M = Wd.M, d = M.d, e = M.e, mw = M.w, cxi = Math.floor(cx), off = cxi - M.x0;
    const ring = th.rings.map(r => [P32[r[0]], P32[r[1]]]), SHC = P32[th.sh], FRC = P32[th.fr], DEC = P32[th.deco];
    const zc = new Int16Array(SW); for (let sx = 0; sx < SW; sx++) zc[sx] = Ph.zoneAt(L, cxi + sx);
    for (let sx = 0; sx < SW; sx++) {
      const wx = cxi + sx, zi = zc[sx], z = L.zones[zi], lp = Wd.st.lamps[zi], R0 = z.R[0], R1 = z.R[1], R2 = z.R[2], R3 = R2 + 70;
      const mi = sx + off, dx = wx - lp[0];
      for (let y = 0; y < WH; y++) {
        const k = y * mw + mi, o = y * SW + sx;
        const v = mi >= 0 && mi < mw ? d[k] : 0;
        if (v && v !== 255) { out[o] = SHC; continue; }
        if (v === 255) { out[o] = SHC; continue; }
        if (mi >= 0 && mi < mw && e[k]) { out[o] = DEC; continue; }
        const dy = y - lp[1], dd = Math.sqrt(dx * dx + dy * dy), ch = ((wx + y) & 1);
        // ring, with a two-pixel checker where rings meet
        let ri = dd < R0 ? 0 : dd < R1 ? 1 : dd < R2 ? 2 : dd < R3 ? 3 : 4;
        const edge = ri === 0 ? R0 - dd : ri === 1 ? Math.min(dd - R0, R1 - dd) : ri === 2 ? Math.min(dd - R1, R2 - dd) : ri === 3 ? Math.min(dd - R2, R3 - dd) : dd - R3;
        if (edge < 2 && ch) ri = (ri === 0 ? 1 : (dd < [R0, R1, R2, R3][ri - 1] + 2 ? ri - 1 : Math.min(4, ri + 1)));
        let c = paper(th.paper, wx, y) ? ring[ri][1] : ring[ri][0];
        // fringe: lit pixels touching a shadow
        if (mi > 0 && mi < mw - 1 && ch && ((y > 0 && d[k - mw]) || (y < WH - 1 && d[k + mw]) || d[k - 1] || d[k + 1])) c = ring[Math.min(4, ri + 1)][0];
        out[o] = c;
      }
    }
    this.wallCtx.putImageData(this.wallData, 0, 0);
    g.drawImage(this.wallImg, 0, 0);
  },
  drawWorld(g) {
    const S = this.S, L = this.L, Wd = this.Wd, cx = Math.floor(S.cam.x), th = this.theme(), f = S.frame;
    if (!Wd.M) Ph.mask(Wd, cx);
    this.drawWall(g, L, Wd, cx);
    // the ceiling's moulding and the corners between rooms
    R(g, 0, 0, SW, 4, th.ceil[0]); R(g, 0, 4, SW, 1, th.ceil[1]); dither(g, 0, 5, SW, 2, th.ceil[0], 0);
    for (const z of L.zones) { const x = z.x0 - cx; if (z.x0 === 0 || x < -6 || x > SW + 6) continue; R(g, x - 1, 0, 2, WH, th.wood[3]); dither(g, x + 1, 0, 3, WH, th.wood[3], 0); dither(g, x - 4, 0, 3, WH, th.wood[3], 1); }
    // fixed pieces: the skirting board (with gaps of ink), shelves
    for (const s of L.solids) {
      const x = s.x - cx; if (x > SW || x + s.w < 0) continue;
      if (s.k === 'floor') { R(g, x, s.y, s.w, WH - s.y, th.wood[1]); R(g, x, s.y, s.w, 1, th.wood[0]); R(g, x, s.y + 3, s.w, 1, th.wood[2]); R(g, x, s.y + 14, s.w, 1, th.wood[2]); R(g, x, s.y + 22, s.w, 2, th.wood[3]); for (let k = Math.ceil((s.x) / 48) * 48; k < s.x + s.w; k += 48) R(g, k - cx, s.y + 4, 1, 10, th.wood[2]); R(g, x, s.y, 1, WH - s.y, th.wood[0]); R(g, x + s.w - 1, s.y, 1, WH - s.y, th.wood[3]); }
      else { R(g, x, s.y, s.w, s.h, th.wood[1]); R(g, x, s.y, s.w, 1, th.wood[0]); R(g, x, s.y + s.h - 1, s.w, 1, th.wood[3]); for (const bx of [x + 8, x + s.w - 12]) { R(g, bx, s.y + s.h, 4, 8, th.wood[2]); line(g, bx, s.y + s.h + 7, bx + 4, s.y + s.h, th.wood[3]); } }
    }
    for (const [a, b] of L.pools) this.drawPool(g, a - cx, b - a, f);
    // lamps and their cords
    L.zones.forEach((z, zi) => { const lp = Wd.st.lamps[zi]; if (lp[0] - cx > -30 && lp[0] - cx < SW + 30) this.drawLamp(g, lp[0] - cx, lp[1], z, zi); });
    // candles, the goal, items
    L.cps.forEach((x0, i) => { const x = x0 - cx; if (x < -10 || x > SW + 10) return; D.spr('candle', x - 4, ST.FLOOR - 9); if (S.cpi >= i) D.spr((f >> 3) & 1 ? 'flame0' : 'flame1', x - 2, ST.FLOOR - 13); });
    { const [gx, gy] = L.goal, x = gx - cx; if (x > -20 && x < SW + 20 && (!L.boss || S.bossDone)) { const on = S.mode === 'clear'; if (on) D.spr('glow', x - 7, gy - 22); D.spr(on ? 'moonlamp_on' : 'moonlamp', x - 8, gy - 18); } }
    L.items.forEach((it, i) => {
      if (S.got[i]) return; const x = it.x - cx; if (x < -10 || x > SW + 10) return;
      const bob = Math.round(Math.sin((f + i * 9) / 11) * 1.5);
      if (it.k === 'star') D.spr(((f >> 3) + i) % 6 === 0 ? 'star1' : 'star', x - 4, it.y - 4 + bob); else D.spr('marble', x - 4, it.y - 4 + bob);
    });
    // cracks opening in the ceiling (an inkcat is about to drop out)
    for (const c of S.cracks || []) { const x = Math.round(c.x - cx), w = Math.min(14, 2 + c.t / 3); R(g, x - w / 2, 4, w, 3, '0'); line(g, x - w / 2, 5, x - w / 2 - 4, 9, '0'); line(g, x + w / 2, 5, x + w / 2 + 3, 10, '0'); if ((f >> 2) & 1) { R(g, x - 3, 6, 2, 1, 'p'); R(g, x + 2, 6, 2, 1, 'p'); } R(g, x - 1, 7, 2, Math.min(10, c.t / 4), '0'); }
    // the Night's creatures
    for (const m of S.mon) this.drawMon(g, m, cx, f);
    for (const b of S.blobs) this.drawMon(g, b, cx, f);
    if (S.boss) this.drawKing(g, S.boss, cx, f);
    for (const b of S.soot) D.spr('soot', Math.round(b.x - cx) - 3, Math.round(b.y) - 3);
    // Kage, and the thread of light to the lamp while B is held
    this.drawKage(g, cx, f);
    for (const p of S.fx) { const x = p.x - cx, y = p.y; if (p.k === 'sm') R(g, x, y, p.t > 14 ? 2 : 1, p.t > 14 ? 2 : 1, p.t > 18 ? '9' : p.t > 8 ? '8' : 'E'); else R(g, x, y, 1, 1, p.t > 8 ? p.c : '7'); }
    for (const p of S.pops) D.text(p.n, p.x - cx, p.y - 8, p.c, { a: 'c' });
  },
  drawPool(g, x, w, f) {
    if (x > SW || x + w < 0) return;
    const y0 = ST.FLOOR + 6;
    R(g, x, y0, w, WH - y0, '0');
    for (let i = 0; i < w; i++) { const yy = y0 + Math.round(Math.sin((i + f * 0.6) / 6) * 1.2 + Math.sin((i * 3 - f) / 11)); R(g, x + i, yy - 1, 1, 1, '1'); if ((i + (f >> 2)) % 9 === 0) R(g, x + i, yy, 1, 1, 'H'); }
    // bubbles and eyes in the ink
    for (let k = 0; k < Math.floor(w / 40) + 1; k++) {
      const per = 120 + k * 37, t = (f + k * 53) % per, bx = x + 10 + ((k * 61 + Math.floor((f + k * 53) / per) * 23) % Math.max(10, w - 20));
      if (t < 30) disc(g, bx, y0 + 6 - t / 10, 1 + (t >> 4), '1');
      const et = (f + k * 97) % 300; if (et > 200 && et < 260 && (et >> 2) % 12) { R(g, bx + 6, y0 + 10, 2, 1, 'p'); R(g, bx + 11, y0 + 10, 2, 1, 'p'); }
    }
  },
  drawLamp(g, x, y, z, zi) {
    const S = this.S, f = S.frame, act = S.cast && Ph.zoneAt(this.L, this.Wd.P.x) === zi;
    line(g, x, 4, x, y - 9, '1');
    // a cloth lampshade (a trapezoid) with a fringe, the bulb glowing under it
    const sh = this.theme().shade || ['o', 'n', 'o'];
    if (sh[3] === 'dome') {   // a banker's lamp: a green glass dome with a brass knob
      R(g, x - 1, y - 11, 3, 2, 'm');
      for (let k = 0; k < 8; k++) { const w = Math.round(6 + Math.sqrt(k + 1) * 5); R(g, x - w, y - 9 + k, w * 2 + 1, 1, k < 1 ? sh[0] : sh[1]); if (k > 1 && k < 6) R(g, x - w + 2, y - 9 + k, 2, 1, sh[2]); }
      R(g, x - 15, y - 1, 31, 1, 'm');
    } else {
      for (let k = 0; k < 8; k++) R(g, x - 5 - k * 0.75, y - 9 + k, 10 + k * 1.5, 1, k < 2 ? sh[0] : sh[1]);
      R(g, x - 11, y - 1, 22, 1, sh[2]); for (let k = -10; k <= 10; k += 3) R(g, x + k, y, 1, 2, sh[2]);
    }
    disc(g, x, y + 2, 3, act && (f >> 2) & 1 ? '7' : 'l'); R(g, x - 1, y + 1, 2, 2, '7');
    if (act) for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + f / 20, r0 = 9 + ((f >> 2) & 1); R(g, x + Math.cos(a) * r0, y + 2 + Math.sin(a) * r0, 1, 1, '7'); }
    // the "hold B" sign until the lamp has been used
    if (!S.lampUsed && S.stage === 0 && (f >> 4) & 1 && S.mode === 'play') { R(g, x + 12, y - 16, 17, 11, '0'); R(g, x + 13, y - 15, 15, 9, 'm'); D.text('B', x + 17, y - 14, '0', { sh: false }); }
  },
  drawKage(g, cx, f) {
    if (this.S.mode === 'continue' || this.S.mode === 'gameover') return;   // she is in the story by the candle (inkCreep / drawOver)
    const S = this.S, P = this.Wd.P, x = Math.round(P.x - cx), y = Math.round(P.y);
    if (P.inv && !P.dead && (f >> 1) & 1 && S.mode === 'play') return;
    let spr = 'kage';
    if (P.dead) spr = 'kage_hurt';
    else if (S.mode === 'clear') spr = 'kage_cheer';
    else if (S.cast) spr = (f >> 4) & 1 ? 'kage_cast' : 'kage_cast1';
    else if (!P.gnd) spr = P.vy < 0 ? 'kage_jump' : 'kage_fall';
    else if (Math.abs(P.vx) > 0.2) spr = 'kage_w' + ((f >> 3) & 3);
    else if ((f % 180) < 8) spr = 'kage_blink';
    const flip = P.face < 0, sx = x - 6, sy = y - 18;
    // a faint rim so he is seen against the shadows he walks on
    if (this.band(P.x, P.y - 8) >= 3 || this.band(P.x, P.y - 3) === 9) for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1]]) D.spr(spr, sx + ox, sy + oy, { flip, tint: 'c' });
    D.spr(spr, sx, sy, { flip });
    if (S.cast && !P.dead) {   // the thread of light from his hands to the lamp
      const lp = this.Wd.st.lamps[Ph.zoneAt(this.L, P.x)], hx = x, hy = y - 18, lx = lp[0] - cx, ly = lp[1] + 4, n = 9;
      for (let k = 1; k < n; k++) { const t = k / n, wob = Math.sin(f / 6 + k) * 2; if ((k + (f >> 2)) % 3) R(g, hx + (lx - hx) * t, hy + (ly - hy) * t + wob, 1, 1, k % 2 ? 'l' : '7'); }
    }
  },
  drawKing(g, m, cx, f) {
    const x = Math.round(m.x - cx), y = Math.round(m.y);
    let spr = 'king_w' + ((m.x >> 3) & 1);
    if (m.st === 'enter' || m.st === 'pounce') spr = 'king_jump';
    else if (m.st === 'crouch') spr = 'king_crouch';
    else if (m.st === 'spit') spr = 'king_spit';
    else if (m.st === 'stun' || m.st === 'die') spr = 'king_stun';
    const sh = (m.st === 'crouch' || m.st === 'die' || this.kingBand(m) <= 1) && (f & 2) ? 1 : 0;
    if (m.st === 'die' && m.t > 100 && (f & 1)) return;
    // a pool of soot under him
    if (m.st !== 'enter') dither(g, x - 16, y - 1, 32, 2, '1', f & 1);
    D.spr(spr, x - 17 + sh, y - 30, { flip: m.d < 0, tint: m.hurt && (f & 2) ? '7' : null });
    if (m.st === 'stun') for (let k = 0; k < 3; k++) { const a = f / 9 + k * 2.1; D.spr('star', x + Math.round(Math.cos(a) * 12) - 4, y - 36 + Math.round(Math.sin(a) * 3) - 4); }
  },
  drawKingBar(m) {
    const n = m ? m.hp : 0, wd = 120;
    D.text(this.ja() ? '' : 'SOOT KING', 100, 22, '7', { sh: '0' });
    if (this.ja()) this.jtext(JA.king, 100, 18, '7');
    D.rect(100, 32, wd + 2, 5, '0'); for (let k = 0; k < KING_HP; k++) D.rect(101 + k * (wd / KING_HP), 33, wd / KING_HP - 1, 3, k < n ? (n <= KING_HP >> 1 ? 'q' : 'n') : '2');
  },
  drawMon(g, m, cx, f) {
    if (m.dead) return;
    if (m.k === 'drip') {
      const x = m.x - cx; if (x < -10 || x > SW + 10) return;
      // the crack in the moulding, and the drop swelling under it
      R(g, x - 3, 4, 7, 2, '0'); R(g, x - 1, 6, 2, 2, '0');
      const ph = m.t % 170; if (!m.drop && ph > 0 && ph < 40) { const s = Math.floor(ph / 14); R(g, x - 1, 7, 2, 1 + s, '0'); if (s === 2) R(g, x - 1, 10, 2, 1, 'p'); }
      if (m.drop) D.spr('drip', m.drop.x - cx - 2, m.drop.y - 6);
      return;
    }
    const x = Math.round(m.x - cx), y = Math.round(m.y); if (x < -20 || x > SW + 20) return;
    const burn = m.st === 'burn', flip = m.d > 0;
    if (m.k === 'spider') { R(g, x, m.top, 1, y - 8 - m.top, '0'); }
    if (m.k === 'eel' && !burn && this.solidAt(m.x, m.y - 3)) {   // hidden in the shadow: two red eyes, now and then
      if ((m.t + m.i * 37) % 160 < 120 || m.st === 'leap') { const ex = x + (m.d > 0 ? 5 : -7); R(g, ex, y - 4, 2, 1, 'p'); R(g, ex + 3, y - 4, 2, 1, 'p'); }
      return;
    }
    let spr;
    if (m.k === 'cat') spr = m.st === 'crouch' ? 'cat_crouch' : m.st === 'pounce' ? 'cat_pounce' : m.st === 'stun' ? 'cat_flat' : (Math.floor(m.x / 5) & 1 ? 'cat0' : 'cat1');
    else if (m.k === 'spider') spr = m.st === 'drop' || (m.t >> 3) & 1 ? 'spider0' : 'spider1';
    else if (m.k === 'eel') spr = (m.t >> 3) & 1 ? 'eel0' : 'eel1';
    else spr = (m.t >> 3) & 1 ? 'blob0' : 'blob1';
    const s = BB.SPR[spr], w = s.w, h = s.h;
    if (burn) {   // writhing and shrinking into smoke
      const k = 1 - m.t / m.burnT, jx = ((f * 3) % 3) - 1;
      g.save(); g.beginPath(); g.rect(x - w / 2 - 2, y - h * k, w + 4, h * k + 1); g.clip();
      D.spr(spr, x - w / 2 + jx, y - h, { flip, tint: (f >> 1) & 1 ? 'e' : '0' }); g.restore();
      for (let i = 0; i < 3; i++) R(g, x - w / 2 + ((f * 5 + i * 7) % w), y - h * k - 1 - i, 1, 1, i ? 'n' : 'l');
      return;
    }
    // at the edge of the light they shiver
    if (m.st !== 'stun' && this.band(m.x, m.y - 5) === 2 && (f >> 1) & 1) { D.spr(spr, x - w / 2 + 1, y - h, { flip }); return; }
    D.spr(spr, x - w / 2, y - h, { flip });
  },
  drawHud() {
    const S = this.S, L = this.L;
    D.rect(0, 0, SW, 16, '0');
    D.text('1UP', 8, 0, 'p'); for (let i = 0; i < Math.min(5, S.lives - 1); i++) D.spr('life', 36 + i * 9, 0);
    D.text(D.num(S.score), 8, 8, '7');
    if (((S.frame - (S.stageF || 0)) / 180 | 0) % 2 === 0) { D.text('STAGE ' + (S.round > 1 ? S.round + '-' : '') + (S.stage + 1), 160, 0, 'G', { a: 'c' }); D.text(L.name, 160, 8, '7', { a: 'c' }); }
    else { D.text('HI-SCORE', 160, 0, 'x', { a: 'c' }); D.text(D.num(Math.max(S.score, this.hi())), 160, 8, '7', { a: 'c' }); }
    const tl = Math.ceil(Math.max(0, S.time == null ? 0 : S.time) / 60), low = tl <= 30; D.text('TIME', 226, 0, 'l'); D.text(String(tl).padStart(3, '0'), 226, 8, low ? ((S.frame >> 3) & 1 ? 'p' : '7') : '7');
    D.spr('star', 268, 0); D.text(String(S.stars).padStart(2, '0'), 312, 0, 'm', { a: 'r' });
    const pr = Math.max(0, Math.min(1, this.Wd.P.x / L.goal[0])); D.rect(272, 11, 40, 1, '3'); D.rect(272 + Math.round(38 * pr), 9, 3, 5, 'G');
  },
  // the stage card (こあ 2026-12-11「STAGE1とかのUIをゲームのデザインに合わせて凝ったグラフィックに」): the house lights go down,
  // red curtains swing in with a scalloped valance, a lamp throws a warm circle on the paper screen, and the stage number
  // rises into it as shadow puppets on sticks (each letter bobbing on its own), Kage cheering beside them; the room's
  // name hangs on a paper tag. The curtains draw back and the light goes as the show starts
  drawIntro() {
    const S = this.S, def = this.def(), t = S.t, C = BBCard, again = S.t0;
    if (t > 92) return;
    const shut = C.out(C.k(t, 0, 12)), part = C.inn(C.k(t, 72, 90)), lamp = C.out(C.k(t, 6, 20)) * (1 - C.k(t, 70, 84));
    C.dim(SW, SH, '0', 10 * shut * (1 - part), PY, SH);
    // the lamp's circle on the screen: dithered warm rings
    const cx = 160, cy = 104, rx = Math.round(96 * lamp), ry = Math.round(50 * lamp);
    if (rx > 4) {
      const rings = [['c', 1, 8], ['b', 0.86, 12], ['G', 0.72, 16], ['a', 0.52, 16], ['D', 0.3, 16]];
      for (const [c, f, lv] of rings) {
        const ax = rx * f, ay = ry * f;
        for (let y = -Math.floor(ay); y <= ay; y++) { const hw = Math.round(ax * Math.sqrt(1 - (y * y) / (ay * ay))); if (lv >= 16) D.rect(cx - hw, cy + y, hw * 2 + 1, 1, c); else C.dith(cx - hw, cy + y, hw * 2 + 1, 1, c, lv); }
      }
    }
    // the letters: puppets raised on sticks into the light
    if (t > 12 && lamp > 0.3) {
      const head = 'STAGE ' + C.num(S), sty = { s: 3, sp: head.length > 7 ? -2 : 0, fill: ['0'], ol2: 'd', ow2: 1, sh: 'c', sd: 2, a: 'c' };
      const w = C.w(head, sty), x0 = cx - (w >> 1), by = cy - 20;
      if (S.round > 1) D.text('ROUND ' + S.round, cx, by - 13, 'e', { a: 'c', sh: false });
      C.big(head, cx, by, Object.assign(sty, { fx: (i, n, ch) => {
        const k = C.out(C.k(t, 12 + i * 2, 26 + i * 2)); if (k <= 0 || ch === ' ') return { hide: 1 };
        const dy = Math.round((1 - k) * 50 + Math.sin(t / 6 + i * 1.3) * 1.5), sx = x0 + i * (24 + sty.sp) + 10;
        for (let y = by + 22 + dy; y < cy + ry - 4; y++) D.px(sx, y, (y & 3) ? '0' : 'e');   // its stick
        return { dy };
      } }));
      // Kage cheering on the left, in the light's edge
      if (t > 24) D.spr((t >> 4) & 1 ? 'kage_cheer' : 'kage', cx - rx + 6, cy + 6 + Math.round(Math.sin(t / 5) * 1));
    }
    // the room's name on a paper tag
    if (t > 26 && lamp > 0.5) {
      const k = C.out(C.k(t, 26, 36)), w = D.tw(def.name) + 16, x = cx - (w >> 1), y = cy + 14 - Math.round((1 - k) * 10);
      D.rect(cx, y - 6, 1, 6, 'e'); D.rect(x + 2, y + 2, w, 13, 'd'); D.rect(x, y, w, 13, 'D'); D.frame(x, y, w, 13, 'F'); D.px(x + 3, y + 3, 'F');
      D.text(def.name, cx, y + 3, 'e', { a: 'c', sh: false });
    }
    // the line under the light
    if (t > 34 && t < 76) {
      const q = again ? (this.ja() ? JA.again : 'TRY AGAIN!') : (this.ja() ? JA.intro[S.stage] : INTRO_Q[S.stage]);
      const qw = (this.ja() ? this.jw(q) : D.tw(q)) + 16, qy = cy + ry + 7; D.rect(cx - (qw >> 1), qy, qw, 18, '0'); D.rect(cx - (qw >> 1), qy, qw, 1, 'd'); D.rect(cx - (qw >> 1), qy + 17, qw, 1, 'd');
      if (this.ja()) this.jtext(q, cx, qy + 1, 'm', { a: 'c' }); else D.text(q, cx, qy + 5, 'm', { a: 'c' });
    }
    // the curtains: a valance along the top and two drapes that close in and then draw back
    const dw = Math.round(30 * shut * (1 - part));
    if (dw > 0) for (const side of [0, 1]) {
      const x0 = side ? SW - dw : 0;
      D.rect(x0, PY, dw, WH - PY, 'q');
      for (let x = x0; x < x0 + dw; x++) { const f = ((x - (side ? SW : 0)) % 12 + 12) % 12; if (f < 2) D.rect(x, PY, 1, WH - PY, 'r'); else if (f === 5 || f === 6) D.rect(x, PY, 1, WH - PY, 'p'); }
      const tx = side ? x0 + 3 : x0 + dw - 9; if (dw > 12) { D.rect(tx, 132, 6, 4, 'm'); D.rect(tx + 1, 136, 4, 8, 'n'); D.rect(tx + 2, 144, 2, 3, 'm'); }
    }
    const vh = Math.round(14 * shut * (1 - part));
    if (vh > 0) { D.rect(0, PY, SW, vh, 'q'); for (let x = 0; x < SW; x += 16) { C.disc(x + 8, PY + vh, 8, 'q'); D.rect(x + 7, PY + vh + 4, 2, 2, 'm'); } D.rect(0, PY + 2, SW, 1, 'm'); }
  },


  banner(txt, c, dy) { const w = D.tw(txt, 2) + 24; D.rect(160 - w / 2, 104 + (dy || 0), w, 26, '0'); D.frame(160 - w / 2, 104 + (dy || 0), w, 26, c); D.text(txt, 160, 110 + (dy || 0), c, { a: 'c', s: 2 }); },
  ja() { return this.lang === 'ja' && window.ShadowJP; },
  jw(str, sc) { let w = 0; for (const ch of str) w += ch.charCodeAt(0) < 128 ? 8 : 16; return w * (sc || 1); },
  jtext(str, x, y, c, o) {
    o = o || {}; const sc = o.s || 1, w = this.jw(str, sc), g = D.g; let x0 = Math.round(o.a === 'c' ? x - w / 2 : o.a === 'r' ? x - w : x);
    const layers = o.layers || [['0', 1, 1], [c, 0, 0]];
    for (const ch of str) {
      if (ch.charCodeAt(0) < 128) { D.text(ch, x0, y + 4 * sc, c, { s: sc }); x0 += 8 * sc; continue; }
      const hx = ShadowJP.g[ch]; if (hx) for (const [col, dx, dy] of layers) {
        g.fillStyle = BB.PAL[col];
        for (let r = 0; r < 16; r++) { const bits = parseInt(hx.substr(r * 4, 4), 16); if (bits) for (let b = 0; b < 16; b++) if (bits & (0x8000 >> b)) g.fillRect(x0 + b * sc + dx, y + r * sc + dy, sc, sc); }
      }
      x0 += 16 * sc;
    }
  },
  /* ---------------- attract, select, story ---------------- */
  // a little shadow show for the title and the menus: a lamp swinging over cut-out letters, their shadows on the wall
  stageBack(t, lampX, lampY, wordShapes) {
    const g = D.g;
    const [c] = this._sb || (this._sb = canvas(SW, SH)); const sg = c.getContext('2d'), img = this._sbi || (this._sbi = sg.createImageData(SW, SH)), o32 = new Uint32Array(img.data.buffer);
    const rings = THEMES.nursery.rings.map(r => [P32[r[0]], P32[r[1]]]), R0 = 70, R1 = 120, R2 = 180, R3 = 250;
    lampX = Math.round(lampX); lampY = Math.round(lampY);
    const key = wordShapes ? null : lampX + ',' + lampY;
    if (key && this._sbk === key) { g.drawImage(c, 0, 0); this.stageLamp(lampX, lampY); return; }
    this._sbk = key;
    const M = this._sm || (this._sm = { w: SW, h: SH, x0: 0, d: new Uint8Array(SW * 224) }); M.d.fill(0);
    if (wordShapes) for (const ps of wordShapes) Ph.fillConvex(M, ps, 1, 0, SW);
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
      const o = y * SW + x; if (y < 224 && M.d[y * SW + x]) { o32[o] = P32.f; continue; }
      const dd = Math.hypot(x - lampX, y - lampY), ch = (x + y) & 1;
      let ri = dd < R0 ? 0 : dd < R1 ? 1 : dd < R2 ? 2 : dd < R3 ? 3 : 4; if (ch && ((ri < 4 && [R0, R1, R2, R3][ri] - dd < 2))) ri = Math.min(4, ri + 1);
      o32[o] = paper('stars', x, y) ? rings[ri][1] : rings[ri][0];
    }
    sg.putImageData(img, 0, 0); g.drawImage(c, 0, 0);
    this.stageLamp(lampX, lampY);
  },
  stageLamp(lampX, lampY) {
    const g = D.g;
    line(g, lampX, 0, lampX, lampY - 9, '1');
    for (let k = 0; k < 8; k++) R(g, lampX - 5 - k * 0.75, lampY - 9 + k, 10 + k * 1.5, 1, k < 2 ? 'o' : 'n');
    R(g, lampX - 11, lampY - 1, 22, 1, 'o'); disc(g, lampX, lampY + 2, 3, 'l'); R(g, lampX - 1, lampY + 1, 2, 2, '7');
  },
  // the title's letters as cut-out shapes (the 8×8 font scaled), and where their shadows fall for a lamp at lx,ly
  titleShadow(lx, ly) {
    const out = [], word = 'SHADOWPLAY', s = 3, w = D.tw(word, s), x0 = 160 - w / 2, y0 = 66, r = 0.45, ox = -(lx - 160) * r, oy = -(ly - 10) * r;
    [...word].forEach((ch, i) => { const f = BB.FONT[ch]; if (!f) return; for (let yy = 0; yy < 7; yy++) for (let xx = 0; xx < 7; xx++) if (f[yy * 7 + xx] === '#') { const X = x0 + i * 8 * s + xx * s + ox, Y = y0 + yy * s + oy; out.push([[X, Y], [X + s, Y], [X + s, Y + s], [X, Y + s]]); } });
    return out;
  },
  logo(cx, y) {
    const word = 'SHADOWPLAY', s = 3, w = D.tw(word, s); let x = Math.round(cx - w / 2);
    [...word].forEach((ch, i) => { D._t(ch, x + 1, y + 1, 'f', s); D._t(ch, x, y, i < 6 ? 'm' : 'n', s); const g = D.g; g.save(); g.beginPath(); g.rect(x, y, 8 * s, 2 * s); g.clip(); D._t(ch, x, y, 'l', s); g.restore(); x += 8 * s; });
  },
  drawAttract() {
    const S = this.S, t = S.t, g = D.g;
    D.clear('0');
    if (S.mode === 'title') {
      const lx = 160 + Math.sin(t / 70) * 110, ly = 20 + Math.cos(t / 47) * 8;
      this.stageBack(t, lx, ly, this.titleShadow(lx, ly));
      this.logo(160, 26);
      D.text('A SHADOW-PLAY ACTION', 160, 108, 'f', { a: 'c', sh: false });
      // Kage walking along the bottom with a cat behind him
      R(g, 0, 200, SW, 40, 'd'); R(g, 0, 200, SW, 1, 'c'); R(g, 0, 214, SW, 1, 'e');
      const kx = (t * 1.1) % 420 - 50; D.spr('kage_w' + ((t >> 3) & 3), kx - 6, 182);
      if ((t >> 5) % 2 === 0) D.text(BB.startTxt(), 160, 134, '0', { a: 'c', sh: 'G' });
      D.text('NORMAL ' + D.num(this.hi('normal')) + '  ARCADE ' + D.num(this.hi('arcade')), 160, 152, 'f', { a: 'c', sh: false });
      D.text('© 2026 CALMDUST', 160, 226, 'a', { a: 'c' });
      D.text(BB.coinTxt(), 312, 226, 'b', { a: 'r', sh: false });
    } else if (S.mode === 'cast') {
      this.stageBack(t, 40, 30);
      D.text('- CAST -', 160, 10, 'f', { a: 'c', s: 2, sh: false });
      const rows = [['kage', 'KAGE', 'A SHADOW. HOLD B: MOVE LAMP', 0], ['cat0', 'INKCAT', 'PROWLS THE DARK, POUNCES', 200], ['blob0', 'DRIPLET', 'DRIPS FROM THE CEILING', 100],
        ['spider0', 'HANGSPIDER', 'DROPS ON YOU FROM ABOVE', 300], ['eel0', 'GLOOM EEL', 'SWIMS INSIDE THE SHADOWS', 500]];
      rows.forEach((r, i) => { if (t < 20 + i * 24) return; const y = 38 + i * 27; D.spr(r[0], 52 - (r[0] === 'eel0' ? 9 : 6), y - 2); if (this.ja()) this.jtext(JA.cast[r[1]], 76, y - 6, '0', { layers: [['G', 1, 1], ['0', 0, 0]] }); else D.text(r[1], 76, y, '0', { sh: 'G' }); D.text(r[2], 76, y + 11, 'e', { sh: false }); if (r[3]) D.text(String(r[3]), 312, y, '0', { a: 'r', sh: false }); });
      if (t > 160) { D.text('THE BRIGHT RINGS ROUND THE LAMP', 160, 180, '0', { a: 'c', sh: false }); D.text('BURN THE NIGHT\'S INK AWAY!', 160, 192, 'q', { a: 'c', sh: false }); }
    } else {
      this.stageBack(t, 160, 20);
      const bd = S.board || 'normal';
      D.text('BEST 10', 160, 8, 'f', { a: 'c', s: 2, sh: false }); D.text(bd.toUpperCase(), 160, 28, bd === 'arcade' ? 'q' : bd === 'easy' ? 'i' : 'e', { a: 'c', sh: false });
      this.scores(bd).forEach((r, i) => { const y = 44 + i * 17, c = S.hl === r.n + r.s ? ((t >> 3) & 1 ? 'q' : '0') : i < 3 ? ['q', 'e', 'f'][i] : 'f'; D.text(String(i + 1).padStart(2, ' ') + '.', 76, y, c, { sh: false }); D.text(r.n, 116, y, c, { sh: false }); D.text(D.num(r.s, 7), 244, y, c, { a: 'r', sh: false }); });
    }
  },
  // ---- the screens between rooms (こあ 2026-12-12「コンティニューやゲームオーバーやクリアの画面をいい感じにデザインされた画面に」):
  // a shadow-play theatre like the stage card — the lamp's warm circle, puppets on sticks, paper tags, the red curtains
  // the lamp's circle on the screen: dithered warm rings (rx, ry: its size)
  lampPool(cx, cy, rx, ry) {
    if (rx < 4) return; const C = BBCard;
    for (const [c, f, lv] of [['c', 1, 8], ['b', 0.86, 12], ['G', 0.72, 16], ['a', 0.52, 16], ['D', 0.3, 16]]) {
      const ax = rx * f, ay = ry * f;
      for (let y = -Math.floor(ay); y <= ay; y++) { const hw = Math.round(ax * Math.sqrt(Math.max(0, 1 - (y * y) / (ay * ay)))); if (lv >= 16) D.rect(cx - hw, cy + y, hw * 2 + 1, 1, c); else C.dith(cx - hw, cy + y, hw * 2 + 1, 1, c, lv); }
    }
  },
  // puppet letters on sticks rising into the light (t0: when the first one starts up; stickTo: where the sticks end)
  puppetWord(word, cx, by, t, t0, s, stickTo) {
    const C = BBCard, sty = { s, sp: word.length > 7 ? -2 : 0, fill: ['0'], ol2: 'd', ow2: 1, sh: 'c', sd: 2, a: 'c' };
    const w = C.w(word, sty), x0 = cx - (w >> 1);
    C.big(word, cx, by, Object.assign(sty, { fx: (i, n, ch) => {
      const k = C.out(C.k(t, t0 + i * 2, t0 + 14 + i * 2)); if (k <= 0 || ch === ' ') return { hide: 1 };
      const dy = Math.round((1 - k) * 50 + Math.sin(t / 6 + i * 1.3) * 1.5), sx = x0 + i * (8 * s + sty.sp) + (4 * s - 2);
      for (let y = by + 7 * s + 1 + dy; y < stickTo; y++) D.px(sx, y, (y & 3) ? '0' : 'e');
      return { dy };
    } }));
  },
  // the red curtains: drapes from both sides covering `dw` px each (they can meet), and the scalloped valance `vh` deep
  curtains(dw, vh) {
    const C = BBCard;
    if (dw > 0) for (const side of [0, 1]) {
      const x0 = side ? SW - dw : 0;
      D.rect(x0, PY, dw, WH - PY, 'q');
      for (let x = x0; x < x0 + dw; x++) { const f = ((x - (side ? SW : 0)) % 12 + 12) % 12; if (f < 2) D.rect(x, PY, 1, WH - PY, 'r'); else if (f === 5 || f === 6) D.rect(x, PY, 1, WH - PY, 'p'); }
      const ex = side ? x0 : x0 + dw - 1; D.rect(ex, PY, 1, WH - PY, 'r');
      const tx = side ? x0 + 3 : x0 + dw - 9; if (dw > 12 && dw < 140) { D.rect(tx, 132, 6, 4, 'm'); D.rect(tx + 1, 136, 4, 8, 'n'); D.rect(tx + 2, 144, 2, 3, 'm'); }
    }
    if (vh > 0) { D.rect(0, PY, SW, vh, 'q'); for (let x = 0; x < SW; x += 16) { C.disc(x + 8, PY + vh, 8, 'q'); D.rect(x + 7, PY + vh + 4, 2, 2, 'm'); } D.rect(0, PY + 2, SW, 1, 'm'); }
  },
  // a paper tag on a thread (the stage card's room tag)
  paperTag(cx, y, txt, c, thread) {
    const w = D.tw(txt) + 16, x = Math.round(cx - w / 2);
    if (thread) D.rect(cx, y - thread, 1, thread, 'e');
    D.rect(x + 2, y + 2, w, 13, 'd'); D.rect(x, y, w, 13, 'D'); D.frame(x, y, w, 13, 'F'); D.px(x + 3, y + 3, 'F');
    D.text(txt, cx, y + 3, c || 'e', { a: 'c', sh: false });
  },
  // ROOM LIT!: the room goes dark round the lamp's circle, ROOM LIT! rises on sticks, and the evening's programme — a paper
  // card on threads — lists the tally line by line; ALL STARS gets a row of gold stars and NO MISS a red stamp
  drawClear() {
    const S = this.S, T = S.tally, t = S.t, C = BBCard;
    C.dim(SW, SH, '0', Math.min(11, t / 2), PY, WH);
    const lamp = C.out(C.k(t, 10, 30)), cx = 160, cy = 58;
    this.lampPool(cx, cy, Math.round(110 * lamp), Math.round(42 * lamp));
    if (t > 20) this.puppetWord('ROOM LIT!', cx, cy - 18, t, 20, 3, cy + 38);
    if (t > 36) D.spr((t >> 4) & 1 ? 'kage_cheer' : 'kage', 40, cy - 4 + Math.round(Math.sin(t / 5)));
    // the ink creatures caught in the light shrivel to puddles, steaming (FSSS)
    if (t > 24 && t < 150) for (let i = 0; i < 3; i++) { const x = 250 + i * 18, y = cy + 6 + (i & 1) * 6, k = C.k(t, 30 + i * 10, 80 + i * 10);
      if (k < 1) D.spr((t >> 2) + i & 1 ? 'blob1' : 'blob0', x - 8, y - 12 + k * 8, { s: 2 }); else D.rect(x - 7, y - 1, 14 + i * 2, 2, '0');
      if (k > 0) for (let j = 0; j < 3; j++) { const ph = (t * 1.5 + j * 9 + i * 5) % 24; D.px(x - 3 + j * 3 + Math.sin(ph / 4) * 2, y - 8 - ph, ph < 12 ? '7' : '9'); }
      if (k > 0 && k < 1 && i === 1 && (t >> 3) & 1) D.text('FSSS', x, y - 30, '7', { a: 'c', sh: '0' }); }
    this.curtains(Math.round(22 * lamp), Math.round(10 * lamp));
    if (t < 60) return;
    // the programme card
    const rows = T.rows, k = C.out(C.k(t, 60, 76)), cw = 244, ch = 46 + rows.length * 12, x0 = 160 - cw / 2, y0 = Math.round(108 - (1 - k) * 140);
    for (const tx of [x0 + 20, x0 + cw - 21]) D.rect(tx, PY, 1, y0 - PY, 'e');
    D.rect(x0 + 3, y0 + 3, cw, ch, '0'); D.rect(x0, y0, cw, ch, 'D'); D.frame(x0, y0, cw, ch, 'F'); D.frame(x0 + 3, y0 + 3, cw - 6, ch - 6, 'E');
    for (let x = x0 + 6; x < x0 + cw - 6; x += 7) { D.px(x, y0 + 1, 'E'); D.px(x + 3, y0 + ch - 2, 'E'); }
    D.text('TONIGHT: ' + this.def().name, 160, y0 + 8, 'q', { a: 'c', sh: false });
    D.text('TIME LEFT ' + Math.floor(Math.max(0, S.time) / 60), 160, y0 + 18, 'F', { a: 'c', sh: false });
    const lx = x0 + 14, rx = x0 + cw - 14;
    rows.forEach((r, i) => {
      if (i >= T.i) return; const y = y0 + 30 + i * 12, flag = r[0] === 'NO MISS' || r[0] === 'ALL STARS';
      D.text(r[0], lx, y, r[0] === 'TIME BONUS' ? 'd' : 'e', { sh: false });
      if (r[0] === 'ALL STARS') for (let s = 0; s < 5; s++) D.spr((t >> 3) + s & 1 ? 'star' : 'star1', lx + 80 + s * 9, y - 1);
      else if (!flag) D.text(r[1] + ' x ' + r[2], rx - 44, y, 'F', { a: 'r', sh: false });
      D.text(String(r[1] * r[2]), rx, y, 'q', { a: 'r', sh: false });
    });
    const tEnd = 90 + 24 * rows.length + 10;
    if (rows.some(r => r[0] === 'NO MISS') && T.i >= rows.length && t > tEnd) {
      const kk = C.k(t, tEnd, tEnd + 6), sc = 1 + (1 - kk) * 1.4, g = D.g;
      g.save(); g.translate(rx - 34, y0 + ch - 11); g.rotate(-0.1); g.scale(sc, sc); g.globalAlpha = kk < 1 ? 0.6 : 0.9;
      D.frame(-30, -8, 60, 16, 'q'); D.frame(-28, -6, 56, 12, 'q'); D.text('BRAVO!', 0, -3, 'q', { a: 'c', sh: false });
      g.restore();
    }
  },
  // CONTINUE?: the curtains are half drawn; one candle burns on the stage and its flame (and its circle of light) shrinks as
  // the seconds go; the count stands on sticks in its light like a puppet; YES / NO are two paper tags
  drawContinue() {
    const S = this.S, t = S.t, C = BBCard, n = Math.max(0, 9 - Math.floor(t / 60)), f = (t % 60) / 60, cs = S.cs || 0;
    C.dim(SW, SH, '0', Math.min(13, t / 1.5), PY, WH);
    const life = Math.max(0, 1 - t / 600), cx = 160, cy = 104, fl = 0.85 + 0.15 * Math.sin(t / 3) * Math.sin(t / 7);
    this.lampPool(cx, cy + 8, Math.round((40 + 70 * life) * fl), Math.round((24 + 40 * life) * fl));
    // the count, a puppet on two sticks
    const late = n <= 3, pop = f < 0.1 ? 1 - f / 0.1 : 0, s = 5, by = cy - 30 - Math.round(pop * 4) + Math.round(Math.sin(t / 8) * 1.5);
    C.big(String(n), cx, by, { s, fill: [late ? 'r' : '0'], ol2: late ? 'q' : 'd', ow2: 1, sh: 'c', sd: 2, a: 'c' });
    for (const sx of [cx - 6, cx + 6]) for (let y = by + 36; y < cy + 46; y++) D.px(sx, y, (y & 3) ? '0' : 'e');
    // the candle on the stage's lip
    const ky = 196, h = Math.round(4 + 14 * life);
    D.rect(cx - 10, ky, 21, 3, 'n'); D.rect(cx - 8, ky + 3, 17, 2, 'o'); D.rect(cx - 3, ky - h, 7, h, 'D'); D.rect(cx - 3, ky - h, 1, h, '7'); D.rect(cx + 3, ky - h, 1, h, 'E');
    D.px(cx - 2, ky - h + 2, 'E'); D.px(cx + 2, ky - h + 4, 'E');
    if (life > 0) { D.rect(cx, ky - h - 2, 1, 2, '1'); D.spr(((t >> 2) & 1) ? 'flame1' : 'flame0', cx - 1, ky - h - 7 + (life < 0.2 ? 2 : 0)); }
    else for (let i = 0; i < 8; i++) D.px(cx + Math.sin((t + i * 7) / 6) * 2, ky - h - 4 - i * 3, '9');
    // the heading on its tag, YES / NO, the credits
    this.paperTag(cx, 40, 'CONTINUE?', 'q', 22);
    [['YES', 96], ['NO', 224]].forEach(([w, x], i) => {
      const on = cs === i, y = 150 + (on ? Math.round(Math.sin(t / 7) * 2) : 0);
      this.paperTag(x, y, w, on ? 'q' : '9', y - PY);
      if (on && (t >> 3) & 1) D.text('>', x - D.tw(w) / 2 - 16, y + 3, 'm', { sh: '0' });
    });
    D.text('CREDIT ' + BB.contN(S), cx, 210, 'm', { a: 'c', sh: '0' });
    this.inkCreep(t, life, n);
    this.curtains(Math.round(56 + 20 * (1 - life)), 12);
  },
  // ---- the little story (bitbox-spec §2「幕間は物語を演じる」): Kage huddles by the candle; the Night's ink creatures creep in
  // from the dark at both sides and wait at the edge of its light — the smaller the flame, the nearer they come (spiders
  // let themselves down on threads, blobs and an ink eel crawl along the stage); from 3, two great eyes open in the dark
  inkCreep(t, life, n) {
    const C = BBCard, cx = 160, fy = 196, reach = 22 + 70 * life;   // how far from the candle the light still holds them off
    const scared = n <= 3, kx = cx - 26 + (scared ? Math.round(Math.sin(t * 1.7)) : 0);
    D.spr(scared ? 'kage_hurt' : (t >> 5) % 5 === 0 ? 'kage_blink' : 'kage', kx - 12, fy - 36, { s: 2 });
    for (let i = 0; i < 8; i++) {
      const side = i & 1 ? 1 : -1, at = 20 + i * 50; if (t < at) continue;
      const k = C.out(C.k(t, at, at + 60)), stop = reach + 10 + (i >> 1) * 13, x = cx + side * (stop + (1 - k) * 140), kind = i % 4;
      let ex, ey;   // where its eyes glow (ink in the dark: the eyes are what you see)
      if (kind === 1) { const sy = PY + 24 + (i * 13) % 40 + k * 40, wob = Math.sin(t / 11 + i) * 2; D.rect(x + wob + 6, PY, 1, sy - PY, '9'); D.spr((t >> 3) + i & 1 ? 'spider1' : 'spider0', x + wob, sy, { s: 2 }); ex = x + wob + 12; ey = sy + 8; }
      else if (kind === 3) { D.spr((t >> 3) + i & 1 ? 'eel1' : 'eel0', x - 18, fy - 14, { s: 2, flip: side < 0 }); ex = x - side * 12; ey = fy - 10; }
      else { const hy = fy - 12 - (k < 1 ? Math.abs(Math.sin(t / 4 + i)) * 4 : 0); D.spr((t >> 3) + i & 1 ? 'blob1' : 'blob0', x - 8, hy, { s: 2, flip: side < 0 }); ex = x; ey = hy + 4; }
      if (((t >> 2) + i * 5) % 31) { const lk = -side; D.rect(ex - 4, ey, 3, 2, 'l'); D.rect(ex + 2, ey, 3, 2, 'l'); D.px(ex - 3 + lk, ey + 1, '0'); D.px(ex + 3 + lk, ey + 1, '0'); }
    }
    if (scared) { const k = C.k(t, 420, 470), lv = Math.round(k * 16); if (lv > 0 && (t >> 2) % 23) for (const ex of [cx - 30, cx + 30]) { D.rect(ex - 7, 56, 14, 5, '1'); if (lv > 8) { D.rect(ex - 6, 57, 12, 3, 'q'); D.rect(ex - 1, 57, 3, 3, '0'); } } }
  },
  // GAME OVER: the lamp gutters and goes out (a wisp of smoke), the curtains swing shut, the valance drops, and a paper
  // notice is pinned to them: GAME OVER
  drawOver() {
    const S = this.S, t = S.t, C = BBCard;
    C.dim(SW, SH, '0', Math.min(12, t / 2), PY, WH);
    const lamp = 1 - C.inn(C.k(t, 4, 36)), flick = t < 36 && (t * 13) % 7 < 2 ? 0.7 : 1;
    this.lampPool(160, 100, Math.round(96 * lamp * flick), Math.round(50 * lamp * flick));
    if (t > 36 && t < 120) for (let i = 0; i < 10; i++) { const ph = (t - 36 + i * 6) % 60; D.px(160 + Math.sin((ph + i) / 7) * (3 + ph / 8), 100 - ph, ph < 30 ? '9' : '2'); }
    // the candle is out, and the ink comes in: in the dark only eyes are left — Kage's in the middle, looking this way and
    // that as more and more pairs open round her — until EEP! hers shoot off into the dark and the curtains close
    const ink = C.k(t, 0, 36);
    if (t < 44) { for (let i = 0; i < 8; i++) { const side = i & 1 ? 1 : -1, x = 160 + side * (30 + (i >> 1) * 12 + (1 - ink) * 60); D.spr((t >> 2) + i & 1 ? 'blob1' : 'blob0', x - 8, 184 - (i % 3) * 6, { s: 2, flip: side < 0 }); } D.spr(t < 20 ? 'kage' : 'kage_hurt', 122, 160, { s: 2, a: 1 - C.k(t, 30, 44) }); }
    else if (t < 140) {
      C.dim(SW, SH, '0', Math.min(14, 12 + (t - 44) / 10), PY, WH);
      const r = C.rnd(5); for (let i = 0; i < 18; i++) { const x = Math.round(30 + r() * 260), y = Math.round(60 + r() * 130), at = 44 + i * 4; if (t < at || Math.abs(x - 134) < 26 && Math.abs(y - 176) < 22) continue; if (((t + i * 9) >> 2) % 17 === 0) continue; const lk = x < 134 ? 1 : -1; D.rect(x, y, 3, 2, 'l'); D.rect(x + 6, y, 3, 2, 'l'); D.px(x + 1 + lk, y + 1, '0'); D.px(x + 7 + lk, y + 1, '0'); }
      const zip = C.inn(C.k(t, 100, 112)), look = t < 100 ? Math.round(Math.sin(t / 6) * 2) : 0, ex = 132 + look - zip * 160, ey = 176 - zip * 10;
      if (!((t >> 3) % 9 === 0 && t < 100)) { D.rect(ex, ey, 4, 5, 'D'); D.rect(ex + 8, ey, 4, 5, 'D'); D.rect(ex + 1 + (look > 0 ? 2 : look < 0 ? 0 : 1), ey + 2, 2, 2, '0'); D.rect(ex + 9 + (look > 0 ? 2 : look < 0 ? 0 : 1), ey + 2, 2, 2, '0'); }
      if (t > 86 && t < 104) D.text('...!', 138, 160, 'D', { a: 'c', sh: false });
      if (t >= 100 && t < 126) D.text('EEP!', 80, 160 - (t - 100) * 0.3, 'D', { a: 'c', sh: '0' });
      if (zip > 0 && zip < 1) for (let j = 0; j < 4; j++) D.rect(ex + 10 + j * 6, ey + 1, 5, 1, '9');
    }
    const shut = C.out(C.k(t, 114, 146)), dw = Math.round(162 * shut);
    this.curtains(dw, Math.round(14 + 10 * C.out(C.k(t, 140, 152))));
    if (t < 152) return;
    // the notice, pinned on, swinging a little
    const k = C.back(C.k(t, 152, 168)), w = 196, h = 64, x = 160 - w / 2, y = Math.round(70 - (1 - k) * 90), g = D.g, a = C.swing(t - 152, 50, 60) * 0.05;
    g.save(); g.translate(160, y); g.rotate(a); g.translate(-160, -y);
    D.rect(x + 3, y + 3, w, h, '1'); D.rect(x, y, w, h, 'D'); D.frame(x, y, w, h, 'F'); D.frame(x + 3, y + 3, w - 6, h - 6, 'E');
    for (const px of [x + 8, x + w - 9]) { C.disc(px, y + 5, 2, 'm'); D.px(px - 1, y + 4, 'l'); }
    C.big('GAME', 160, y + 12, { s: 2, fill: ['0'], sh: 'E', sd: 1, a: 'c' }); C.big('OVER', 160, y + 30, { s: 2, fill: ['q', 'q', 'r'], sh: 'E', sd: 1, a: 'c' });
    D.text('NO MORE SHOWS TONIGHT', 160, y + 50, 'F', { a: 'c', sh: false });
    g.restore();
    if (S.score > 0) D.text('SCORE ' + D.num(S.score), 160, 172, 'm', { a: 'c', sh: '0' });
  },
  // THE END: the curtain call — the drapes part, Kage takes a bow in the light, flowers come flying, THE END rises on sticks
  drawTheEnd() {
    const S = this.S, t = S.t, C = BBCard; D.clear('0');
    this.stageBack(t, 160, 70);
    C.dim(SW, SH, '0', 6, PY, WH); D.rect(0, 0, SW, PY, '0');
    this.lampPool(160, 116, 120, 60);
    this.puppetWord('THE END', 160, 52, t, 30, 4, 108);
    const bow = (t >> 5) & 1; D.spr(bow ? 'kage_cheer' : 'kage', 148, 152 + (bow ? 2 : 0), { s: 2 });
    for (let i = 0; i < 12; i++) { const ph = (t * 1.3 + i * 37) % 200, x = 40 + ((i * 97) % 240) + Math.sin(ph / 20 + i) * 6, y = PY + ph * 0.9; if (y < 196) { D.rect(x, y, 3, 3, i % 3 ? 'q' : 'p'); D.px(x + 1, y + 1, i % 3 ? 'p' : 's'); D.rect(x + 1, y + 3, 1, 3, 'i'); } else D.rect(x, 196 + (i % 4), 3, 2, 'q'); }
    if (t > 60 && (t >> 4) % 3) D.text('BRAVO!', 64 + Math.round(Math.sin(t / 9) * 3), 100, 'm', { a: 'c', sh: '0' });
    if (t > 76 && ((t >> 4) + 1) % 3) D.text('BRAVO!', 256 + Math.round(Math.sin(t / 11) * 3), 120, 'm', { a: 'c', sh: '0' });
    this.curtains(Math.round(44 - 20 * C.out(C.k(t, 0, 40))), 16);
    D.rect(0, 196, SW, 28, 'e'); D.rect(0, 196, SW, 1, 'c'); D.rect(0, 197, SW, 1, 'd');
    D.text('THANK YOU FOR PLAYING!', 160, 202, 'D', { a: 'c', sh: 'f' }); D.text('SCORE ' + D.num(S.score), 160, 213, 'm', { a: 'c', sh: 'f' });
  },
  drawSelect() {
    const S = this.S, t = S.t;
    this.stageBack(t, 160 + Math.sin(t / 60) * 40, 14);
    D.text('SELECT MODE', 160, 22, 'f', { a: 'c', s: 2, sh: false });
    const rows = [['EASY', 'CONTINUE x 2', 'SLOWER INK - 1 ROUND'], ['NORMAL', 'CONTINUE x ' + this.contStock(), 'THE REAL SHOW'], ['ARCADE', 'NO CONTINUE', 'FOR THE NIGHT OWLS']];
    rows.forEach((r, i) => {
      const y = 50 + i * 50, on = S.sel === i;
      D.rect(48, y, 224, 42, on ? '0' : 'f'); D.frame(48, y, 224, 42, on ? 'm' : 'e');
      D.spr(on ? ((t >> 4) & 1 ? 'kage_cast' : 'kage_cast1') : 'kage_blink', 58, y + 12);
      D.text(r[0], 84, y + 5, on ? 'm' : 'c', { s: 2 }); D.text(r[1], 84, y + 22, on ? 'G' : 'd'); D.text(r[2], 84, y + 31, on ? '7' : 'd');
    });
    D.text('A / START = GO', 160, 212, 'f', { a: 'c', sh: false });
  },
  drawStory() {
    const S = this.S, pn = this.storyPanel(), t = S.t, sc = pn.sc, g = D.g;
    D.clear('0');
    const lx = 90 + Math.sin(t / 80) * 20;
    if (S.mode === 'opening') this.openArt(sc, t);
    else if (sc === 'night') { this.stageBack(t, lx, 30); for (let i = 0; i < 6; i++) { const x = 40 + i * 50, h = Math.min(60, t / 2 + i * 6); R(g, x, 0, 6, h, '0'); disc(g, x + 3, h, 4, '0'); } }
    else if (sc === 'kage') { this.stageBack(t, 200, 40); D.spr('kage_cast', 140, 120, { s: 3 }); }
    else { this.stageBack(t, lx, 30); D.spr(sc === 'mio' ? 'kage_cheer' : 'kage', 150, 130, { s: 2 }); }
    D.rect(8, 170, 304, 60, '0'); D.frame(8, 170, 304, 60, 'G');
    let n = Math.floor(t / 2);
    if (this.ja()) { const L = JA[sc]; n = Math.floor(t / 3); L.forEach((ln, i) => { const v = [...ln].slice(0, Math.max(0, n)).join(''); n -= [...ln].length; if (v) this.jtext(v, 18, 174 + i * 18, i === 0 ? 'G' : '7'); }); }
    else pn.l.forEach((ln, i) => { const v = ln.slice(0, Math.max(0, n)); n -= ln.length; if (v) D.text(v, 18, 178 + i * 14, i === 0 ? 'G' : '7'); });
    if (S.mode === 'opening') D.text('START = SKIP', 312, 232, '9', { a: 'r', sh: false });
  },

  /* ---- the opening, played out (こあ2 2026-12-12「オープニングのアニメーションをもっとリッチに（全ゲーム）」, bitbox-spec §2), all
     in shadows on the lamplit paper:
     room: the nursery — the window and moon, the toys, Mio asleep under her blanket (Zzz); then her shadow on the wall sits up
       by itself, rubs its eyes, hops down off the bed and blinks at us. night: ink seeps from the cracks — drips down the wall,
       pools spread over the floor, the toys' shadows sink into it; glowing eyes open, blobs and spiders crawl in; the lamp
       gutters and the light shrinks. kage: Kage reaches up, takes the lamp's light in both hands (it glows), NOT TONIGHT! —
       the light flares, the ink creatures fizzle away (FSSS), and he runs off along the wall. */
  nursery(t, sink) {
    // the room's things in shadow on the paper: the window with the moon, a rocking horse, a block tower, the bed with Mio
    const g = D.g, C = BBCard, s = sink || 0, fy = FY;
    D.rect(0, fy, SW, 170 - fy, '0');
    D.rect(220, 30, 56, 46, '0'); D.rect(224, 34, 22, 18, 'a'); D.rect(250, 34, 22, 18, 'a'); D.rect(224, 54, 22, 18, 'a'); D.rect(250, 54, 22, 18, 'a'); C.disc(258, 43, 6, 'D'); C.disc(255, 41, 5, 'a');
    // rocking horse (sinks into the ink by s px)
    g.save(); g.beginPath(); g.rect(0, 0, SW, fy - 2 + 2); g.clip();
    const hy = fy + s, rock = Math.sin(t / 30) * 0.08;
    g.save(); g.translate(250, hy); g.rotate(rock); g.fillStyle = PAL['0'];
    g.beginPath(); g.ellipse(0, -2, 26, 6, 0, Math.PI, 0); g.fill(); D.rect(-16, -20, 4, 16, '0'); D.rect(12, -20, 4, 16, '0'); D.rect(-18, -30, 34, 10, '0'); D.rect(12, -42, 8, 14, '0'); D.rect(16, -46, 12, 8, '0'); D.rect(-22, -30, 6, 4, '0');
    g.restore();
    // blocks
    for (let i = 0; i < 3; i++) D.rect(196 + (i & 1) * 3, fy - 10 - i * 10 + s, 12, 10, '0');
    g.restore();
    // the bed and Mio, asleep (her blanket rises and falls)
    const br = Math.sin(t / 25) * 1.2;
    D.rect(20, fy - 30, 6, 30, '0'); D.rect(126, fy - 20, 6, 20, '0'); D.rect(20, fy - 18, 112, 8, '0');
    g.fillStyle = PAL['0']; g.beginPath(); g.ellipse(84, fy - 18, 40, 8 + br, 0, Math.PI, 0); g.fill();
    D.rect(30, fy - 26, 22, 8, '0'); C.disc(42, fy - 29, 7, '0'); D.rect(36, fy - 37, 12, 4, '0');
  },
  openArt(sc, t) {
    const C = BBCard, g = D.g;
    g.save(); g.beginPath(); g.rect(0, PY, SW, 170 - PY); g.clip();
    if (sc === 'room') {
      this.stageBack(t, 160, 34);
      this.nursery(t, 0);
      if (t < 150) for (let i = 0; i < 3; i++) { const ph = (t + i * 30) % 90; C.alpha(Math.min(1, ph / 10, (90 - ph) / 16), () => C.pop('Z', 58 + ph * 0.4 + Math.sin(ph / 8) * 3, FY - 36 - ph * 0.5, '0', 99, 0, { s: 1 + ph / 70, sh: false })); }   // (grows smoothly as it floats up)
      // her shadow: lying with her, sitting up at 110, rubbing its eyes, hopping off at 190, blinking at us
      if (t < 110) { }
      else if (t < 190) { const k = C.out(C.k(t, 110, 130)); D.spr((t >= 146 && t < 151) || (t >= 158 && t < 163) ? 'kage_blink' : 'kage', 34, FY - 36 - k * 12 + C.bob(t, 50, 1), { s: 2 }); if (t > 134 && t < 166) C.pop('?', 78, FY - 58, '0', t - 134, 32, { s: 2, sh: false }); }
      else { const q = Math.min(1, (t - 190) / 26), x = 34 + q * 110, y = FY - 48 - Math.sin(q * Math.PI) * 30 + q * 12; const land = q >= 1 ? Math.max(0, C.swing(t - 216, 14, 10)) * 3 : 0; D.spr(q < 1 ? 'kage_jump' : (t % 96) < 5 ? 'kage_blink' : 'kage', x, y + land, { s: 2 }); if (q >= 1 && t > 230 && t < 290) C.pop('!', x + 16, y - 4, '0', t - 230, 60, { s: 2, sh: false }); }
    } else if (sc === 'night') {
      const fl = t > 120 ? ((t * 13) % 9 < 2 ? 2 : 0) : 0;
      this.stageBack(t, 160, 34); if (fl) C.dim(SW, SH, '0', 5, PY, 170);
      const pool = C.out(C.k(t, 40, 200));
      this.nursery(t, Math.round(pool * 40));
      // the dark closing in from the edges as the lamp gutters
      const dk = C.k(t, 80, 260); C.dith(0, PY, Math.round(40 + dk * 70), 170, '0', 10); C.dith(SW - Math.round(40 + dk * 70), PY, Math.round(40 + dk * 70), 170, '0', 10);
      // the drips down the wall from the cracks at the top
      for (let i = 0; i < 7; i++) { const x = 18 + i * 46 + (i * 13) % 11, h = Math.min(110, Math.max(0, t - i * 9) * 0.7); D.rect(x, PY, 5, h, '0'); C.disc(x + 2, PY + h, 4, '0'); if (h > 20) D.rect(x - 4, PY, 13, 4, '0'); }
      // the pools spreading over the floor from both corners
      const pw = Math.round(pool * 170); D.rect(0, FY - 8, pw, 10, '0'); D.rect(SW - pw, FY - 8, pw, 10, '0'); for (let x = 0; x < pw; x += 9) { const r = 4 + Math.sin(t / 12 + x * 0.7) * 1.4; C.disc(x + 4, FY - 8, r, '0'); C.disc(SW - x - 4, FY - 8, r, '0'); }
      if (t > 50 && t < 140) C.alpha(C.fa(t, 50, 140, 12) * C.pulse(t - 50, 32, 0.25), () => D.text('DRIP... DRIP...', 160, 60, 'f', { a: 'c', sh: false }));
      // the creatures come out, eyes glowing
      for (let i = 0; i < 6; i++) {
        const at = 110 + i * 22; if (t < at) continue;
        const side = i & 1 ? 1 : -1, k = C.out(C.k(t, at, at + 50)), x = 160 + side * (150 - k * (60 + (i >> 1) * 14)), kind = i % 3;
        let ex, ey;
        if (kind === 1) { const sy = PY + 20 + k * 60 + (i * 9) % 20; D.rect(x + 6, PY, 1, sy - PY, '0'); D.spr((t >> 3) + i & 1 ? 'spider1' : 'spider0', x, sy, { s: 2 }); ex = x + 12; ey = sy + 8; }
        else if (kind === 2) { D.spr((t >> 3) + i & 1 ? 'eel1' : 'eel0', x - 18, FY - 20, { s: 2, flip: side < 0 }); ex = x - side * 12; ey = FY - 16; }
        else { D.spr((t >> 3) + i & 1 ? 'blob1' : 'blob0', x - 8, FY - 18, { s: 2, flip: side < 0 }); ex = x; ey = FY - 14; }
        if (((t >> 2) + i * 5) % 29) { D.rect(ex - 4, ey, 3, 2, 'l'); D.rect(ex + 2, ey, 3, 2, 'l'); }
      }
      if (t > 160) { const lk = Math.round(Math.sin(t / 5) * 1); D.spr('kage_hurt', 146 + lk, FY - 36, { s: 2 }); }
    } else {
      // kage: the lamp's light into his hands, the flare, the ink burning off, and away along the wall
      this.stageBack(t, 160, 34);
      const flare = t >= 120, fk = flare ? C.k(t, 120, 150) : 0;
      D.rect(0, FY, SW, 170 - FY, '0');
      if (!flare) C.dim(SW, SH, '0', 9, PY, 170);
      // the light: a ball of it drawn down from the lamp into his raised hands (40–110)
      const lk = C.inn(C.k(t, 40, 110)), bx = 160, by = 40 + lk * 82, kx = 148;
      if (t > 40 && !flare) { g.save(); g.globalAlpha = 0.35; C.disc(bx, by, 10 + Math.sin(t / 4) * 2, 'l'); g.restore(); C.disc(bx, by, 5, 'D'); C.disc(bx, by, 3, '7'); for (let i = 0; i < 6; i++) { const a = t / 6 + i; D.px(bx + Math.cos(a) * 9, by + Math.sin(a) * 9, 'l'); } }
      if (flare && t < 160) { const r = 20 + fk * 140; g.save(); g.globalAlpha = 0.5 * (1 - fk) + 0.15; C.disc(bx, 124, r, 'D'); g.restore(); C.ring(bx, 124, r, 'l'); C.ring(bx, 124, r * 0.7, 'D'); }
      // the ink creatures round the edge, burnt away by the flare
      for (let i = 0; i < 6; i++) {
        const side = i & 1 ? 1 : -1, x = 160 + side * (66 + (i >> 1) * 22), burn = flare ? C.k(t, 124 + (i >> 1) * 6, 150 + (i >> 1) * 6) : 0;
        if (burn >= 1) continue;
        g.save(); g.translate(x, FY - 6); g.scale(1 - burn * 0.6, 1 - burn); D.spr((t >> 3) + i & 1 ? 'blob1' : 'blob0', -8, -12, { s: 2, flip: side < 0 }); g.restore();
        if (!burn && ((t >> 2) + i * 5) % 29) { D.rect(x - 4, FY - 14, 3, 2, 'l'); D.rect(x + 2, FY - 14, 3, 2, 'l'); }
        if (burn > 0) for (let j = 0; j < 3; j++) D.px(x - 4 + j * 4, FY - 16 - burn * 20 - j * 3, '9');
      }
      if (t > 128 && t < 172) C.pop('FSSSS!', 250, 114, 'q', t - 128, 44, { squash: 1, rise: 6 });
      // Kage: standing, arms up (cast) to catch the light, then running off right along the wall from 190
      const run = Math.max(0, t - 190), x = kx + run * 1.6;
      if (x < SW + 20) D.spr(run ? 'kage_w' + ((t >> 3) & 3) : t > 40 ? ((t >> 4) & 1 ? 'kage_cast' : 'kage_cast1') : 'kage', x, FY - 36, { s: 2 });
      if (t > 104 && t < 160) { const yy = Math.round(56 - (1 - C.bounce(C.k(t, 104, 126))) * 40 - C.inn(C.k(t, 146, 160)) * 50); this.paperTag(160, yy, 'NOT TONIGHT!', 'q', yy - PY); }   // drops in on its thread, bounces, is pulled up
    }
    g.restore();
  },
  drawEntry() {
    const S = this.S, t = S.t; this.stageBack(t, 160, 38);
    D.text('CONGRATULATIONS!', 160, 38, 'f', { a: 'c', s: 2, sh: false });
    D.text('ENTER YOUR NAME', 160, 66, '0', { a: 'c', sh: false });
    D.text('SCORE ' + D.num(S.score), 160, 84, 'q', { a: 'c', sh: false });
    for (let i = 0; i < 3; i++) { const x = 136 + i * 20, on = i === S.ni; D.text(S.name[i], x, 116, on && (t >> 3) & 1 ? 'q' : '0', { s: 2, sh: false }); D.rect(x, 134, 14, 2, on ? 'q' : 'e'); }
    D.text('↑↓ SELECT   A NEXT   B BACK', 160, 164, 'f', { a: 'c', sh: false }); D.text('START = DONE', 160, 176, 'f', { a: 'c', sh: false });
    D.spr('kage_cheer', 154, 192);
    BBSel.entryClock(this);   // the 20 s to enter it (js/modesel.js)
  },
  // ---- save support ----
  snapshot() { return JSON.parse(JSON.stringify(this.S, (k, v) => v instanceof Uint8Array ? undefined : v)); },
  restore(S) { this.S = S; this.L = ST.build(S.stage); this.spawn(); S.mode = 'intro'; S.t = 60; },
  canSave() { const m = this.S && this.S.mode; return m === 'play' || m === 'intro'; },
  playing() { const m = this.S && this.S.mode; return !!m && !['title', 'cast', 'scores', 'demo'].includes(m); },
  noPause: ['entry', 'select', 'continue', 'opening', 'ending'],
};
BB.add(G);
})();
