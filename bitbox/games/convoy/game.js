/* CONVOY KING — a vertical road-war game with a rig that is its own weapon. claude/bitbox-convoy-spec.md.
   Buck Brannigan's THUNDER MULE hauls up to three trailers up the highway to Hope Springs. The trailers are not dragged
   behind like a tail: each is a link of its own, its rear wheels gripping the road sideways and rolling freely along it,
   so a hard turn swings the whole train out and back — the trailers are the club that smashes the HYENAS' bikes and cars,
   and the armour that takes their hits (each trailer holds 3, the cab none). Swing too far and the rig jackknifes: the last
   trailer tips over. A holds the wheel hard over (the trailers slide out: the big swings), B empties the last trailer's
   cargo (water washes, the magnet pulls, the powder blows up). The bosses are in bosses.js (attached to this object). */
(function () {
'use strict';
const { D, IN, rng } = BB;
const STAGES = window.ConvoyStages, TRAIN = window.ConvoyTrain, SC = window.ConvoyScenery;
const SW = 240, SH = 320, OY = 16, PB = 306;
const RECKEY = 'convoy';
const LIVES_MAX = 5;

/* ---------------- the rig ---------------- */
const CAB_F = 15, CAB_R = 14, CAB_HITCH = 8;   // cab: front bumper and back from its centre, the fifth wheel
const TL = 28, TLINK = 36, TC = 15;              // trailer: kingpin → rear axle, kingpin → next kingpin, kingpin → middle
const HWU = 8;                                   // half width of the cab and the trailers
const JWARN = 1.25, JMAX = 1.85;                 // jackknife: warning angle, hard stop (rad)
const GRIP = 0.3, GRIP_DRIFT = 0.055, GRIP_DIRT = 0.22, GRIP_OIL = 0.015;
const STEER = 1.75, STEER_HARD = 2.75, CRUISE = 2.3, VFAST = 3.3, VSLOW = 1.35, VCOAST = 1.9, VBRAKE = 1.05;
// the whip: A (brake) while turning lets the trailers swing out and winds it up; letting go cracks them back across
const WHIP_T = 45, WHIP_MIN = 0.3, WHIP_K0 = 0.9, WHIP_K1 = 1.9;
const TR_HP = 3, TR_MAX = 3;
const FUEL_DRAIN = 0.0105;
const CARGO_C = { water: 'y', magnet: 'm', tnt: 'q' };
const CARGO_N = { water: 'WATER', magnet: 'MAGNET', tnt: 'TNT' };
// the water for Hope Springs: what is left in the tanker at the end of a stage pays out; hard swings and hits slop it
const SPILL_SWING = 0.01, SPILL_HIT = 5, SPILL_WHIP = [0.4, 0.8], WATER_PTS = 100;
const VRAM = VCOAST + 0.55;   // the cab smashes what it rams only with the throttle open

/* ---------------- the HYENAS ---------------- */
// thr: the impact speed (px/frame along the hit) that smashes it; below that it is shoved away. r: hit radius
const E = {
  spike: { hp: 1, thr: 1.0, pts: 100, r: 5, name: 'SPIKE' },
  torch: { hp: 1, thr: 1.0, pts: 150, r: 5, name: 'TORCH' },
  gun: { hp: 2, thr: 1.2, pts: 300, r: 7, name: 'SIDECAR' },
  rod: { hp: 1, thr: 1.6, pts: 500, r: 8, name: 'HOT ROD' },
  buggy: { hp: 2, thr: 1.4, pts: 400, r: 8, name: 'HARPOONER' },
  van: { hp: 3, thr: 1.5, pts: 1000, r: 10, name: 'BULWARK' },
};

const OPENING = [
  ['HOPE SPRINGS IS DRY.', 'THE HYENAS HOLD THE ROAD', 'AND NO CONVOY GETS THROUGH.'],
  ['ONE MAN STILL DRIVES IT.', 'BUCK BRANNIGAN', 'THE CONVOY KING.'],
  ['WATER, MAGNETS, POWDER.', 'SWING THE LOAD -', 'CLEAR THE ROAD!'],
];
const ENDING = [
  ['THE HYENAS SCATTER', 'INTO THE DUST.'],
  ['HOPE SPRINGS DRINKS', 'FOR THE FIRST TIME', 'IN A YEAR.'],
  ['BUT THE ROAD IS LONG', 'AND THE KING', 'KEEPS ON TRUCKING.'],
];
// TRAINING: eight lessons on the training yard, each a line (i18n cvTut1..8) and a goal counted in stepTut
const TUT = [
  { key: 'cvTut1', goal: 'star', n: 4, kit: ['magnet', 'water'] },     // steer: the stars left and right
  { key: 'cvTut2', goal: 'speed', n: 2, kit: ['magnet', 'water'] },    // X the throttle, A the brake
  { key: 'cvTut3', goal: 'whip', n: 3, kit: ['magnet', 'water'] },     // A into a turn winds up the whip, letting go cracks it
  { key: 'cvTut4', goal: 'smash', n: 3, kit: ['magnet', 'water'] },    // whip the bikers as they close in
  { key: 'cvTut5', goal: 'ram', n: 2, kit: ['magnet', 'water'] },      // X: ram the bikers ahead with the cab
  { key: 'cvTut6', goal: 'big', n: 1, kit: ['magnet', 'water'] },      // a full wind-up: BIG SWING
  { key: 'cvTut7', goal: 'traffic', n: 3, kit: ['magnet', 'water'] },  // let three oncoming cars by without touching them
  { key: 'cvTut8', goal: 'wash', n: 2, kit: ['magnet', 'water'] },     // ↑: the water cannon spins bikers out
  { key: 'cvTut9', goal: 'hitch', n: 1, kit: ['water'] },              // a HITCH depot by the road
];

/* JA */
const JA = {
  keys: 'ＡＢＸＺ',   // {J}/{F} in the lessons, full width
  tut: [
    ['← → でハンドル。', '左右の星を４つ取ろう'],
    ['{F} でアクセル {J} でブレーキ', '全開にしてから 落とそう'],
    ['{J}を押しながら 曲がって溜め', '離すと 荷台がしなる！３回'],
    ['寄ってきた暴走族を', 'しなる荷台で ３台倒そう'],
    ['前を走るバイクには', '{F} で加速して 体当たり！２台'],
    ['ゲージが満タンで放つと', 'BIG SWING。１台倒そう'],
    ['対向車に当てると 事故！', '振らずに ３台やりすごそう'],
    ['↑ で 最後尾の積荷を使う。', '水で バイクを２台 転ばせよう'],
    ['道ばたの HITCH の看板に', '寄せて 荷台をつなごう'],
  ],
  op: [
    ['ホープスプリングスの町は', '水が枯れて 干上がった。', 'ハイエナズが 道をふさぐ。'],
    ['だが 走り続ける男がいた。', 'バック・ブラニガン、', '人呼んで コンボイキング！'],
    ['積荷は 水・磁石・火薬。', '荷台を振って', '道をこじ開けろ！'],
  ],
  ed: [
    ['ハイエナズは', '砂けむりの中へ 逃げ去った。'],
    ['ホープスプリングスに', '一年ぶりの 水が届いた。'],
    ['道は まだまだ続く。', 'キングは 今日も走る。', '遊んでくれて ありがとう！'],
  ],
};
/* /JA */
const BOSSNAME = { crusher: 'BONECRUSHER', scorpion: 'SCORPION', vipers: 'TWIN VIPERS', mammoth: 'IRON MAMMOTH', warrig: 'KING JACKAL' };

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const hsh = SC.hsh;
const len2 = (x, y) => Math.sqrt(x * x + y * y);
// how hard a swing lands: 1, 2 (a big swing) or 3 (a whip) by the impact speed
const POW2 = 2.2, POW3 = 3.1;
const pw = s => s >= POW3 ? 3 : s >= POW2 ? 2 : 1;

/* ---------------- rotated sprites (64 angles, cached: a rotated drawImage every frame for every trailer would be the
   biggest cost on a phone) ---------------- */
const ROT = new Map();
function rotSpr(name, a, tint) {
  const n = ((Math.round(a / (Math.PI * 2) * 64) % 64) + 64) % 64, key = name + '|' + n + '|' + (tint || '');
  let c = ROT.get(key); if (c) return c;
  const src = BB.sprCanvas(name, false, tint), w = src.width, h = src.height, S = Math.ceil(Math.sqrt(w * w + h * h)) + 2;
  c = document.createElement('canvas'); c.width = S; c.height = S;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  g.translate(S / 2, S / 2); g.rotate(n / 64 * Math.PI * 2); g.drawImage(src, -w / 2, -h / 2);
  ROT.set(key, c); return c;
}
function drawRot(name, sx, sy, a, tint) { const c = rotSpr(name, a, tint); D.g.drawImage(c, Math.round(sx - c.width / 2), Math.round(sy - c.height / 2)); }

const G = {
  id: RECKEY, name: 'CONVOY KING', screen: 'tate', w: SW, h: SH, color: '#c81e3a',
  S: null, music: window.ConvoyMusic,
  _h: { pw, clamp, hsh, len2, drawRot, rotSpr, SW, SH, OY, PB, HWU, TL, TLINK, TC, E },

  /* ---------------- app.js contract ---------------- */
  boot() { this.S = this.attractState(); },
  attractState() { return { mode: 'title', t: 0, frame: 0 }; },
  playing() { const m = this.S && this.S.mode; return !!m && !['title', 'cast', 'scores', 'howplay'].includes(m); },
  canSave() { const S = this.S; return !!S && !S.tut && !S.boss && (S.mode === 'play' || S.mode === 'ready'); },
  snapshot() { return JSON.parse(JSON.stringify(this.S)); },
  restore(S) { this.S = S; S.mode = 'ready'; S.t = 0; },
  resumeSong(S) { return this.def().music; },
  saveLabel(S) { return 'STAGE ' + (S.stage + 1) + (S.round > 1 ? ' / ROUND ' + S.round : ''); },
  padLabels: { a: 'cvBrake', b: 'cvGas' },
  howKeys(touch) {
    return touch ? [['✚', 'cvMoveL'], ['B', 'cvGasL'], ['A', 'cvBrakeL'], ['↑', 'cvCargoL']]
      : [['← → / A D', 'cvSteerL'], ['X / Shift', 'cvGasL'], ['Z / Space', 'cvBrakeL'], ['↑ / W', 'cvCargoL']];
  },
  logoAt: [120, 70],
  get cab() { return window.CONVOY_CAB || null; },

  /* ---------------- records ---------------- */
  boardKey(gm) { return gm === 'arcade' ? RECKEY + '-arcade' : gm === 'easy' ? RECKEY + '-easy' : RECKEY; },
  scores(gm) { if (gm == null) gm = this.S && this.S.gm || 'normal'; const r = BB.load(); return (r.scores && r.scores[this.boardKey(gm)]) || [{ n: 'BUK', s: 60000 }, { n: 'MUL', s: 50000 }, { n: 'HYE', s: 40000 }, { n: 'VEX', s: 30000 }, { n: 'ROD', s: 25000 }, { n: 'TNT', s: 20000 }, { n: 'H2O', s: 15000 }, { n: 'MAG', s: 10000 }, { n: 'BIT', s: 5000 }, { n: 'BOX', s: 2000 }]; },
  hi(gm) { return this.scores(gm)[0].s; },
  contStock() { const r = BB.load(), n = (r.plays && r.plays[RECKEY]) || 0; return Math.min(2, 1 + Math.floor(n / 3)); },

  /* ---------------- game flow ---------------- */
  selectMode() { const r = BB.load(), g = r.gm && r.gm[RECKEY], fresh = !(r.plays && r.plays[RECKEY]) && !(r.tut && r.tut[RECKEY]); this.S = { mode: 'select', t: 0, frame: 0, sel: fresh ? 3 : g === 'easy' ? 0 : g === 'arcade' ? 2 : 1 }; Chip.play('title'); },   // a first-timer starts on TRAINING
  // the DEBUG MENU (js/debug.js, F3 in a build still being made): any stage, any round; the ending
  dbg: {
    stages() { return STAGES.map(s => s.name); }, rounds: 9,
    jump(i, o) { const S = this.S; S.tut = null; S.stage = i; if (o.round) S.round = o.round; this.loadStage(true); },
    extra: [{ l: 'ENDING', run(o) { this.newGame(o.mode); const S = this.S; S.stage = STAGES.length - 1; this.loadStage(true); S.mode = 'ending'; S.t = 0; S.sp = 0; Chip.stop(); Chip.play('ending'); } }],
  },
  newGame(gm) {
    gm = gm === 'arcade' || gm === 'easy' ? gm : 'normal';
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    this.S = { mode: 'opening', t: 0, sp: 0, stage: 0, round: 1, score: 0, lives: 3, nextLife: 100000, exts: 0, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm, cont: gm === 'arcade' ? 0 : gm === 'easy' ? 2 : this.contStock(), conts: 0, frame: 0, fuel: 100, cg: 0.5, kit: ['magnet', 'water'] };
    this.loadStage(true); this.S.mode = 'opening'; this.S.t = 0;
    Chip.stop(); Chip.play('story');
  },
  def() { return this.S.tut ? TRAIN : STAGES[this.S.stage]; },
  // the stage's events in the order they come due: the ones from behind when the rig reaches their distance, the rest a
  // screen ahead (so they are already on the road as it comes into view)
  evq(def) {
    if (def._q) return def._q;
    const behind = { spike: 1, gun: 1, rod: 1, buggy: 1, van: 1 };
    return (def._q = def.ev.map(e => ({ at: behind[e[1]] ? e[0] : e[0] - 330, e })).sort((a, b) => a.at - b.at));
  },
  loadStage(fresh) {
    const S = this.S, def = this.def();
    S.cam = 0; S.qi = 0; S.en = []; S.eb = []; S.obj = []; S.fx = []; S.pops = []; S.boss = null; S.bossDone = 0; S.warnT = 0;
    S.spray = 0; S.mag = 0; S.horn = 0; S.sweep = { t: 0, n: 0 }; S.jk = 0; S.shake = 0; S.flash = 0; S.miss = 0; S.kills = 0; S.stageF = S.frame || 0;
    S.fuel = Math.max(S.fuel == null ? 100 : S.fuel, 70); if (fresh) S.fuel = 100;
    S.water = 100;
    if (!S.trk || !S.trk.length) S.trk = (S.kit || ['magnet', 'water']).map(k => ({ k, hp: TR_HP }));
    this.placeRig(120, 60);
    S.mode = 'intro'; S.t = 0;
    if (!S.tut) { Chip.stop(); Chip.play('start'); }
  },
  // put the rig on the road at (x, d), the trailers straight behind it (S.trk: the trailers kept between stages)
  placeRig(x, d) {
    const S = this.S;
    S.P = { x, d, vx: 0, v: VCOAST, hd: 0, sy: 176, inv: 120, slip: 0, stall: 0, wc: 0, wk: 0, wt: 0, wcd: 0 }; S.pl = 1;
    S.tr = (S.trk || []).map((t, i) => {
      const fd = d - CAB_HITCH - i * TLINK, rd = fd - TL;
      return { k: t.k, hp: t.hp, fx: x, fd, pfx: x, pfd: fd - CRUISE, rx: x, rd, px: x, pd: rd - CRUISE, ex: 0, ed: -1, ang: 0, inv: 0, hit: 0, oil: 0 };
    });
    S.cam = d - (PB - S.P.sy);
  },
  keepRig() { const S = this.S; S.trk = S.tr.map(t => ({ k: t.k, hp: t.hp })); },
  tune() { const S = this.S, B = S.boss; return !B || S.bossDone ? this.def().music : S.warnT > 0 ? 'warning' : B.k === 'warrig' ? 'final' : 'boss'; },
  // the pressure: how fast the HYENAS attack, by mode and round
  lv() { const S = this.S; return S.tut ? 0.6 : (S.gm === 'easy' ? 0.72 : S.gm === 'arcade' ? 1.25 : 1) + 0.22 * ((S.round || 1) - 1); },
  addScore(n, x, d, c, tag) {
    const S = this.S; if (S.tut) { if (x != null && tag) S.pops.push({ x, d, t: 50, n: tag, c: c || '7' }); return; } S.score += n;
    if (x != null) S.pops.push({ x, d, t: 50, n: tag ? tag : String(n), c: c || '7' });
    if (S.score >= S.nextLife && S.exts < 3) { S.exts++; S.nextLife = S.exts < 3 ? S.nextLife + 200000 : Infinity; if (S.lives >= LIVES_MAX) return; S.lives++; Chip.sfx('oneup'); S.pops.push({ x: S.P.x, d: S.P.d + 40, t: 80, n: '1UP!', c: 'm' }); }
  },

  /* ================= step ================= */
  step() {
    const S = this.S; S.t++;
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores' || S.mode === 'howplay') { S.frame++; return this.stepAttract(); }
    if (S.mode === 'entry') return this.stepEntry();
    if (S.mode === 'select') { S.frame++; return this.stepSelect(); }
    if (S.mode === 'continue') return this.stepContinue();
    if (S.mode === 'gameover') { if (S.t > (S.fin ? 900 : 300) || (S.t > (S.fin ? 150 : 60) && (IN.p('a') || IN.p('st')))) this.afterGame(); return; }
    if (S.mode === 'opening' || S.mode === 'ending') { S.frame++; return this.stepStory(); }
    S.frame++;
    if (S.mode === 'intro') { if (S.t > 150) { S.mode = 'ready'; S.t = 0; } this.stepWorld(false); return; }
    if (S.mode === 'ready') { if (S.t === 1) Chip.play(this.tune()); if (S.t > 40) { S.mode = 'play'; S.t = 0; } this.stepWorld(true); return; }
    if (S.mode === 'dying') return this.stepDying();
    if (S.mode === 'clear') return S.tut ? this.stepTutClear() : this.stepClear();
    this.stepWorld(true);
  },
  input(live) {
    if (!live) return { l: 0, r: 0, u: 0, d: 0, a: 0, b: 0, bp: 0 };
    return { l: IN.h('l'), r: IN.h('r'), u: IN.h('b'), d: IN.h('a'), a: 0, b: 0, bp: IN.p('u') };
  },
  stepWorld(live) {
    const S = this.S, def = this.def(), play = live && S.mode === 'play';
    // the rig drives under the stage card too (the road is already moving), but nothing can be fired then
    const inp = this.input(live && (S.mode === 'play' || S.mode === 'ready' || S.mode === 'intro'));
    this.stepRig(S, inp, def);
    if (play && !S.tut && S.P.d >= def.len && !S.boss && !S.bossDone && def.boss) this.startBoss();
    if (!S.boss || S.bossDone) this.spawn(def);
    for (const e of S.en) this.stepEnemy(e, play);
    S.en = S.en.filter(e => !e.gone);
    if (S.boss) { if (S.warnT > 0 && --S.warnT === 0) Chip.play(this.tune()); this.stepBoss(play); }
    // a bobtail cannot fight a boss: a spare trailer is waiting on the shoulder a little way up the road
    if (play && S.boss && !S.bossDone && !S.tr.length) {
      S.bobT = (S.bobT || 0) + 1;
      if (S.bobT > 120 && !S.obj.some(o => o.k === 'depot' && !o.used && o.d > S.P.d)) {
        const d = S.P.d + 230, r = SC.roadAt(def, d), side = this.rng() < 0.5 ? -1 : 1;
        S.obj.push({ k: 'depot', cargo: ['water', 'magnet', 'tnt'][Math.floor(this.rng() * 3)], x: r.cx + side * (r.hw + 2), d, side }); S.bobT = 0;
      }
    } else S.bobT = 0;
    this.stepObjects(play);
    this.stepBullets(play);
    this.stepCargo(inp, play);
    this.stepFx();
    if (play) {
      this.collide();
      this.stepFuel();
      if (S.P.inv > 0) S.P.inv--;
      for (const t of S.tr) if (t.inv > 0) t.inv--;
      if (S.sweep.t > 0 && --S.sweep.t === 0) S.sweep.n = 0;
      this.stepJack();
      if (S.jkA > 1.0) this.spill(SPILL_SWING * (S.jkA - 0.6) * 4);
      if (S.tut && this.stepTut) this.stepTut();
    }
    if (S.shake > 0) S.shake--;
    if (S.flash > 0) S.flash--;
  },

  /* ---------------- the rig ---------------- */
  // R: anything with P, tr, cam (the game state, or the title screen's demo rig). inp: the lever and the buttons
  stepRig(R, inp, def) {
    const P = R.P, road = SC.roadAt(def, P.d), off = Math.abs(P.x - road.cx) > road.hw + 3;
    // speed: the lever up and down; the shoulder and the sand slow the rig, so does an empty tank and a harpoon line
    // the player's rig coasts unless X opens the throttle (R.pl); the rival rig keeps the old cruise
    let vt = R.pl ? (inp.u ? VFAST : inp.d ? VBRAKE : VCOAST) : (inp.u ? VFAST : inp.d ? VSLOW : CRUISE);
    if (off) vt = Math.min(vt, 1.7);
    if (R.fuel != null && R.fuel <= 0) vt = Math.min(vt, 0.55);
    if (R.hooks) vt -= 0.45 * R.hooks;
    if (R.mode === 'dying') vt = 0.4;
    P.v += (vt - P.v) * (vt > P.v ? 0.025 : 0.055);
    // steering: A holds the wheel hard over — quicker, wider, and the trailers let go of the road
    // the whip (the player's rig): braking into a turn winds it up, the trailers let go of the road and swing out;
    // letting go of the brake cracks them back across (whip); a moment after, it cannot wind up again
    const steer = inp.l || inp.r;
    if (R.pl) {
      if (P.wcd > 0) P.wcd--; if (P.wt > 0) P.wt--;
      const wind = inp.d && steer && !(P.wcd > 0) && R.tr.length;
      if (wind) { P.wc = Math.min(1, (P.wc || 0) + 1 / WHIP_T); P.wk = 1; }
      else if (P.wk && !inp.d) { if (P.wc >= WHIP_MIN) this.whip(R, P.wc); P.wc = 0; P.wk = 0; }
      else if (P.wc > 0) { P.wc = Math.max(0, P.wc - 0.04); if (!P.wc) P.wk = 0; }
    }
    const hard = inp.a || (R.pl && (P.wk && inp.d && steer || P.wt > 0)), tvx = ((inp.r ? 1 : 0) - (inp.l ? 1 : 0)) * (inp.a ? STEER_HARD : STEER);
    let k = hard ? 0.2 : 0.15; if (P.slip > 0) { k *= 0.18; P.slip--; }
    P.vx += (tvx - P.vx) * k;
    P.x += P.vx; P.d += P.v;
    // walls (girders, tunnel sides) and the screen's edges
    const lo = road.wall ? road.cx - road.hw + 9 : 10, hi = road.wall ? road.cx + road.hw - 9 : SW - 10;
    if (P.x < lo) { P.x = lo; if (P.vx < -0.6 && R.fx) this.spark(R, lo - 8, P.d); P.vx = Math.abs(P.vx) * 0.3; }
    if (P.x > hi) { P.x = hi; if (P.vx > 0.6 && R.fx) this.spark(R, hi + 8, P.d); P.vx = -Math.abs(P.vx) * 0.3; }
    P.hd += (Math.atan2(P.vx, P.v) - P.hd) * 0.3;
    // where it sits on the screen: a little further up the faster it goes
    P.sy += (176 - (P.v - CRUISE) * 18 - P.sy) * 0.05;
    R.cam = P.d - (PB - P.sy);
    // the trailers, front to back
    const fx = Math.sin(P.hd), fd = Math.cos(P.hd);
    let hx = P.x - fx * CAB_HITCH, hd = P.d - fd * CAB_HITCH, bx = -fx, bd = -fd;   // hitch point, the axis behind it
    for (const t of R.tr) {
      t.pfx = t.fx; t.pfd = t.fd; t.fx = hx; t.fd = hd;
      let vx = t.rx - t.px, vd = t.rd - t.pd;
      let ex = t.rx - hx, ed = t.rd - hd; const l0 = len2(ex, ed) || 1; ex /= l0; ed /= l0;
      const nx = ed, nd = -ex, va = vx * ex + vd * ed;
      const rr = SC.roadAt(def, t.rd);
      let grip = rr.s === 'dirt' ? GRIP_DIRT : GRIP;
      if (hard) grip = GRIP_DRIFT;
      if (t.oil > 0) { grip = GRIP_OIL; t.oil--; }
      const vp = (vx * nx + vd * nd) * (1 - grip);
      vx = ex * va + nx * vp; vd = ed * va + nd * vp;
      let rx = t.rx + vx, rd = t.rd + vd;
      // the trailer's length, and the hard stop of the coupling
      let ux = rx - hx, ud = rd - hd; const l1 = len2(ux, ud) || 1; ux /= l1; ud /= l1;
      const cr = bx * ud - bd * ux, dt = bx * ux + bd * ud; let ang = Math.atan2(cr, dt);
      if (Math.abs(ang) > JMAX) { const s = Math.sign(ang) * JMAX, c = Math.cos(s), sn = Math.sin(s); ux = bx * c - bd * sn; ud = bx * sn + bd * c; ang = s; t.stop = 1; } else t.stop = 0;
      t.ang = ang;
      rx = hx + ux * TL; rd = hd + ud * TL;
      // the walls hold the trailer's tail in too
      if (rr.wall) { const a = rr.cx - rr.hw + 8, b = rr.cx + rr.hw - 8; if (rx < a || rx > b) { const cx = clamp(rx, a, b); if (Math.abs(rx - cx) > 1.5 && R.fx) this.spark(R, rx < a ? a - 7 : b + 7, rd); rx = cx; const u2x = rx - hx, u2d = rd - hd, l2 = len2(u2x, u2d) || 1; ux = u2x / l2; ud = u2d / l2; rx = hx + ux * TL; rd = hd + ud * TL; } }
      t.px = t.rx; t.pd = t.rd; t.rx = rx; t.rd = rd; t.ex = ux; t.ed = ud;
      hx = hx + ux * TLINK; hd = hd + ud * TLINK; bx = ux; bd = ud;
    }
  },
  // the whip: each trailer's tail is flung back across the line of the rig, the last one hardest
  whip(R, k) {
    const P = R.P, n = R.tr.length;
    R.tr.forEach((t, i) => {
      const sg = Math.sign(t.ang) || (P.vx > 0 ? -1 : 1), K = (WHIP_K0 + WHIP_K1 * k) * (0.75 + 0.25 * (i + 1) / n);
      t.px -= sg * t.ed * K; t.pd += sg * t.ex * K;
    });
    P.wt = 20; P.wcd = 24; P.lastWhip = k;
    if (R === this.S && R.tut && k >= 0.6) { R.tut.whips++; R.pops.push({ x: P.x, d: P.d + 30, t: 40, n: 'WHIP ' + R.tut.whips, c: 'm' }); }
    if (R === this.S) {
      Chip.sfx(k > 0.8 ? 'snap' : 'lash'); this.S.shake = Math.max(this.S.shake, k > 0.8 ? 5 : 3);
      const last = R.tr[n - 1]; if (last) R.fx.push({ k: 'ring', x: last.rx, d: last.rd, t: 12 });
      if (this.spill) this.spill(SPILL_WHIP[0] + SPILL_WHIP[1] * k);
    }
  },
  spill(n) {
    const S = this.S; if (!S.tr.some(t => t.k === 'water') || S.tut) return;
    const was = S.water; S.water = Math.max(0, S.water - n);
    if (n >= 2 && S.frame % 3 === 0) { const t = S.tr.find(q => q.k === 'water'); S.fx.push({ k: 'drop', x: t.rx, d: t.rd, vx: (Math.random() - 0.5) * 2, vd: -1, t: 18 }); }
    if (was > 25 && S.water <= 25) { Chip.sfx('warn'); S.pops.push({ x: S.P.x, d: S.P.d + 40, t: 90, n: 'WATER LOW!', c: 'y' }); }
  },
  spark(R, x, d) { if (R.fx && (R.frame & 1)) R.fx.push({ k: 'spark', x, d, t: 10, vx: (Math.random() - 0.5) * 2, vd: -R.P.v * 0.5 }); if (R === this.S && (R.frame % 6) === 0) Chip.sfx('scrape'); },
  // the units of the rig as segments: the cab, then each trailer (front, back, velocities of both ends)
  units() {
    const S = this.S, P = S.P, fx = Math.sin(P.hd), fd = Math.cos(P.hd), out = [];
    out.push({ i: -1, ax: P.x + fx * CAB_F, ad: P.d + fd * CAB_F, bx: P.x - fx * CAB_R, bd: P.d - fd * CAB_R, avx: P.vx, avd: P.v, bvx: P.vx, bvd: P.v });
    S.tr.forEach((t, i) => {
      out.push({ i, ax: t.fx - t.ex * 3, ad: t.fd - t.ed * 3, bx: t.fx + t.ex * 33, bd: t.fd + t.ed * 33, avx: t.fx - t.pfx, avd: t.fd - t.pfd, bvx: t.rx - t.px, bvd: t.rd - t.pd, t });
    });
    return out;
  },
  // where a point is against a unit: the nearest point on its axis, the distance, and how hard the unit moves into it
  contact(u, x, d, vx, vd) {
    const sx = u.bx - u.ax, sd = u.bd - u.ad, L2 = sx * sx + sd * sd || 1;
    const k = clamp(((x - u.ax) * sx + (d - u.ad) * sd) / L2, 0, 1);
    const cx = u.ax + sx * k, cd = u.ad + sd * k, dx = x - cx, dd = d - cd, dist = len2(dx, dd) || 0.01;
    const nx = dx / dist, nd = dd / dist, uvx = u.avx + (u.bvx - u.avx) * k, uvd = u.avd + (u.bvd - u.avd) * k;
    const s = (uvx - (vx || 0)) * nx + (uvd - (vd || 0)) * nd;
    return { k, cx, cd, dist, nx, nd, s, lat: Math.abs((u.bvx - u.avx) * k + u.avx - (vx || 0)) };
  },
  stepJack() {
    const S = this.S; if (!S.tr.length) { S.jk = 0; return; }
    let worst = 0, stop = 0; for (const t of S.tr) { worst = Math.max(worst, Math.abs(t.ang)); if (t.stop) stop = 1; }
    S.jkA = worst;
    if (stop) S.jk += 2; else if (worst > JWARN) S.jk += 0.5; else S.jk = Math.max(0, S.jk - 3);
    if (worst > JWARN && (S.frame % 16) === 0) Chip.sfx('screech');
    if (S.jk > 40) { S.jk = 0; this.jackknife(); }
  },
  // the last trailer tips over and rolls away, flattening whatever it rolls into
  jackknife() {
    const S = this.S, t = S.tr.pop(); if (!t) return;
    if (t.k === 'water' && !S.tr.some(q => q.k === 'water')) S.water = 0;
    S.fx.push({ k: 'roll', x: t.fx + t.ex * TC, d: t.fd + t.ed * TC, vx: (t.rx - t.px) * 0.8, vd: (t.rd - t.pd) * 0.5, a: Math.atan2(-t.ex, -t.ed), va: Math.sign(t.ang || 1) * 0.12, t: 90, cargo: t.k });
    S.pops.push({ x: S.P.x, d: S.P.d + 30, t: 80, n: 'JACKKNIFE!', c: 'p' });
    S.shake = 16; Chip.sfx('crash'); this.keepRig();
    if (t.k === 'tnt') this.blast(t.rx, t.rd, 34, 3, true);
  },

  /* ---------------- damage to the rig ---------------- */
  // ui: -1 the cab (its hits fall on the first trailer: the load shifts), or a trailer's index
  hurt(ui, x, d) {
    const S = this.S; if (S.mode !== 'play' || S.P.inv > 0 || S.tut && S.tut.safe) return false;
    if (ui < 0) {
      if (!S.tr.length) { this.die(); return true; }
      S.P.inv = 40; ui = 0; S.tr[0].inv = 0;
      S.pops.push({ x: S.P.x, d: S.P.d + 16, t: 40, n: 'CAB HIT', c: 'p' });
    }
    const t = S.tr[ui]; if (!t || t.inv > 0) return false;
    t.hp--; t.inv = 50; t.hit = 12; if (t.k === 'water') this.spill(SPILL_HIT); S.shake = Math.max(S.shake, 6); Chip.sfx('hurt');
    if (x != null) S.fx.push({ k: 'boom', x, d, t: 14, r: 6 });
    if (t.hp <= 0) this.loseTrailer(ui);
    this.keepRig();
    return true;
  },
  loseTrailer(i) {
    const S = this.S, t = S.tr[i];
    S.tr.splice(i, 1);
    const x = t.fx + t.ex * TC, d = t.fd + t.ed * TC;
    for (let k = 0; k < 8; k++) S.fx.push({ k: 'deb', x, d, vx: (Math.random() - 0.5) * 3, vd: (Math.random() - 0.5) * 3 - S.P.v * 0.4, t: 30 + k * 3, c: CARGO_C[t.k] });
    S.fx.push({ k: 'boom', x, d, t: 24, r: 14 }); S.shake = 14; Chip.sfx('crash');
    S.pops.push({ x, d: d + 10, t: 70, n: 'LOST ' + CARGO_N[t.k], c: 'p' });
    if (t.k === 'water' && !S.tr.some(q => q.k === 'water')) S.water = 0;
    if (t.k === 'tnt') this.blast(x, d, 36, 3, true);
    this.keepRig();
  },
  die() {
    const S = this.S; S.mode = 'dying'; S.t = 0; S.miss++;
    Chip.stop(); Chip.sfx('crash'); S.shake = 24;
    S.fx.push({ k: 'boom', x: S.P.x, d: S.P.d, t: 30, r: 18 });
    S.tr.forEach(t => S.fx.push({ k: 'roll', x: t.fx + t.ex * TC, d: t.fd + t.ed * TC, vx: (Math.random() - 0.5) * 2, vd: 0, a: Math.atan2(-t.ex, -t.ed), va: (Math.random() - 0.5) * 0.2, t: 80, cargo: t.k }));
    S.tr = []; S.trk = [];
    const B = S.boss;   // a rig lost at a boss gives it time to patch itself up a little
    if (B && !S.bossDone && this.bossHeal) this.bossHeal();
  },
  stepDying() {
    const S = this.S; S.frame++;
    const P = S.P; P.v *= 0.96; P.d += P.v; P.hd += 0.12; S.cam = P.d - (PB - P.sy);
    for (const e of S.en) this.stepEnemy(e, false);
    if (S.boss) this.stepBoss(false);
    this.stepObjects(false); this.stepBullets(false); this.stepFx();
    if (S.t % 8 === 0 && S.t < 70) S.fx.push({ k: 'boom', x: P.x + (Math.random() - 0.5) * 16, d: P.d + (Math.random() - 0.5) * 20, t: 18, r: 8 });
    if (S.t === 40) Chip.play('miss');
    if (S.t === 170) {
      S.lives--;
      if (S.lives <= 0) {
        if (S.cont > 0 && S.round === 1) { S.mode = 'continue'; S.t = 0; Chip.play('cont'); return; }
        S.mode = 'gameover'; S.t = 0; Chip.play('over'); return;
      }
      this.respawn(); S.mode = 'ready'; S.t = 0;
    }
  },
  // a fresh rig rolls in from the bottom of the screen with two trailers
  respawn() {
    const S = this.S, def = this.def(), r = SC.roadAt(def, S.P.d);
    S.trk = ['magnet', 'water'].map(k => ({ k, hp: TR_HP }));
    const d = S.P.d; this.placeRig(r.cx, d); S.P.inv = 170; S.P.sy = 280; S.cam = d - (PB - 280);
    S.fuel = Math.max(S.fuel, 60); S.water = Math.max(S.water || 0, 50); S.eb = []; S.jk = 0; S.cg = Math.max(S.cg, 0.5);
    for (const e of S.en) if (Math.abs(e.d - d) < 60) { e.d -= 120; }
  },

  /* ---------------- fuel ---------------- */
  stepFuel() {
    const S = this.S; if (S.tut || (S.boss && !S.bossDone)) return;
    const was = S.fuel; S.fuel = Math.max(0, S.fuel - FUEL_DRAIN * (S.P.v / CRUISE) * (S.gm === 'easy' ? 0.7 : 1));
    if (was > 20 && S.fuel <= 20) { Chip.sfx('warn'); S.pops.push({ x: S.P.x, d: S.P.d + 40, t: 90, n: 'LOW FUEL', c: 'n' }); }
    if (S.fuel <= 0) { S.P.stall++; if (S.P.stall === 1) S.pops.push({ x: S.P.x, d: S.P.d + 40, t: 120, n: 'OUT OF GAS!', c: 'p' }); if (S.P.stall > 360) { S.P.stall = 0; if (S.tr.length) { S.tr = []; S.trk = []; } this.die(); } }
    else S.P.stall = 0;
  },

  /* ---------------- the road's events ---------------- */
  spawn(def) {
    const S = this.S, q = this.evq(def);
    while (S.qi < q.length && q[S.qi].at <= S.P.d) { this.put(q[S.qi].e); S.qi++; }
  },
  rng() { return rng(this.S); },
  put(ev) {
    const S = this.S, def = this.def(), [d0, k, o] = ev, opt = o || {};
    if (E[k]) return this.enemy(k, opt);
    const d = d0, r = SC.roadAt(def, d), side = opt.side === 'L' ? -1 : 1;
    switch (k) {
      case 'oil': S.obj.push({ k, x: opt.x, d, r: 13 }); break;
      case 'cones': for (let i = 0; i < (opt.n || 4); i++) S.obj.push({ k: 'cone', x: opt.x + i * 9, d: d + i * 14 }); break;
      case 'block': { const x0 = r.cx - r.hw + 10, x1 = r.cx + r.hw - 10; for (let x = x0; x <= x1; x += 20) if (Math.abs(x - opt.gap) > 26) S.obj.push({ k: 'blk', x, d }); break; }
      case 'spikes': S.obj.push({ k: 'spk', x: opt.x, d, w: 34 }); break;
      case 'rock': S.obj.push({ k: 'rock', x: opt.x, d: d + 40, fall: 0, armed: 0 }); break;
      case 'tumble': S.obj.push({ k: 'tum', x: opt.x < 120 ? r.cx - r.hw - 20 : r.cx + r.hw + 20, d, vx: opt.x < 120 ? 0.9 : -0.9, a: 0 }); break;
      case 'depot': S.obj.push({ k: 'depot', cargo: opt.cargo, x: r.cx + side * (r.hw + 2), d, side }); break;
      case 'gas': S.obj.push({ k: 'gas', x: r.cx + side * (r.hw + 18), d, side, used: 0 }); break;
      case 'fuel': case 'wrench': case 'star': S.obj.push({ k, x: opt.x, d }); break;
      case 'civ': {   // a car coming the other way in the oncoming lane (drives down the screen)
        const dd = S.cam + (PB - OY) + 40, rr = SC.roadAt(def, dd), lane = opt.lane === 'R' ? 1 : -1;
        S.obj.push({ k: 'civ', x: rr.cx + lane * rr.hw * 0.5, d: dd, v: -(opt.v || 1.1), c: opt.c || ['y', 'h', 'C', 'F', '7'][Math.floor(this.rng() * 5)], lane, hit: 0 });
        if (opt.horn !== 0) Chip.sfx('horn');
        break;
      }
    }
  },
  enemy(k, opt) {
    const S = this.S, def = this.def(), P = S.P, ty = E[k];
    const ahead = k === 'torch', d = ahead ? S.cam + (PB - OY) + 30 : S.cam - 24, r = SC.roadAt(def, d);
    const side = opt.side === 'L' ? -1 : opt.side === 'R' ? 1 : (this.rng() < 0.5 ? -1 : 1);
    const x = ahead ? r.cx + (this.rng() - 0.5) * r.hw * 1.4 : r.cx + side * (r.hw - 10);
    const e = { k, x, d, vx: 0, v: ahead ? P.v - 0.9 : P.v + 1.6, hp: ty.hp, st: 'in', t: 0, side, cool: 30 + this.rng() * 30, hit: 0, stun: 0, throws: 0, bursts: 0, unit: null };
    // which part of the rig it goes for: a trailer (or the cab when there is none)
    e.unit = S.tr.length ? Math.floor(this.rng() * S.tr.length) : -1;
    if (k === 'rod') e.unit = S.tr.length - 1;
    S.en.push(e);
  },
  // where a unit of the rig is now (or the cab)
  unitAt(i) {
    const S = this.S, P = S.P;
    if (i < 0 || !S.tr[i]) { const fx = Math.sin(P.hd), fd = Math.cos(P.hd); return { x: P.x, d: P.d, nx: fd, nd: -fx, rx: P.x - fx * CAB_R, rd: P.d - fd * CAB_R, ex: -fx, ed: -fd, cab: 1 }; }
    const t = S.tr[i]; return { x: t.fx + t.ex * TC, d: t.fd + t.ed * TC, nx: t.ed, nd: -t.ex, rx: t.fx + t.ex * 33, rd: t.fd + t.ed * 33, ex: t.ex, ed: t.ed };
  },
  steerTo(e, tx, td, vmax) {
    const S = this.S, P = S.P;
    const want = P.v + clamp((td - e.d) * 0.045, -1.6, vmax || 1.8);
    e.v += (want - e.v) * 0.08;
    e.vx += clamp((tx - e.x) * 0.06 - e.vx * 0.22, -0.24, 0.24);
    e.vx = clamp(e.vx, -2.4, 2.4);
  },
  stepEnemy(e, play) {
    const S = this.S, P = S.P, def = this.def(), lv = this.lv(), ty = E[e.k];
    e.t++; if (e.hit > 0) e.hit--;
    if (e.dead) { e.dt++; e.d += e.v; e.x += e.vx; e.v *= 0.94; e.vx *= 0.9; e.a = (e.a || 0) + e.va; if (e.dt > 40) e.gone = true; return; }
    if (e.stun > 0) { e.stun--; e.d += e.v; e.x += e.vx; e.vx *= 0.92; e.v += (P.v - 0.4 - e.v) * 0.05; e.spin = (e.spin || 0) + 0.3; this.keepOnRoad(e, def); return; }
    e.spin = 0;
    if (e.skid > 0) { e.skid--; e.d += e.v; e.x += e.vx; e.v *= 0.97; e.spin = e.skid * 0.35; if (e.skid === 0) this.kill(e, 1, 'WASHOUT'); return; }
    const U = this.unitAt(e.unit != null && e.unit < S.tr.length ? e.unit : (S.tr.length ? S.tr.length - 1 : -1));
    switch (e.k) {
      case 'spike': {
        // ride alongside its trailer just out of a plain swing's reach, close in to wind up the chain, lash out; then sheer
        // off and come back (the moment it closes in is the moment to crack the whip)
        const sd = e.side, gap = e.st === 'wind' ? 16 : 27, tx = U.x + U.nx * sd * gap, td = U.d + U.nd * sd * gap;
        if (e.st === 'in' || e.st === 'ride') {
          this.steerTo(e, tx, td);
          if (e.st === 'in' && Math.abs(e.d - td) < 14 && Math.abs(e.x - tx) < 10) { e.st = 'ride'; e.t = 0; e.cool = (60 + this.rng() * 40) / lv; }
          if (e.st === 'ride' && play && e.t > e.cool) { e.st = 'wind'; e.t = 0; }
        } else if (e.st === 'wind') {
          this.steerTo(e, tx, td);
          if (e.t > 34 / Math.sqrt(lv)) {
            e.st = 'off'; e.t = 0;
            const u = this.units().find(q => q.i === (U.cab ? -1 : e.unit)) || this.units()[0];
            if (u && this.contact(u, e.x, e.d).dist < HWU + 12) { this.hurt(u.i, e.x - sd * 6, e.d); Chip.sfx('lash'); }
          }
        } else if (e.st === 'off') { this.steerTo(e, tx + sd * 30, td - 10); if (e.t > 50) { e.st = 'in'; e.t = 0; if (S.tr.length) e.unit = Math.floor(this.rng() * S.tr.length); } }
        break;
      }
      case 'torch': {
        // rides slower than the rig, ahead of it; lobs firebombs back onto the road in front of it; keeps out of the bumper's way
        const dd = e.d - P.d;
        let tx = e.x; if (dd > 0 && dd < 60 && Math.abs(e.x - P.x) < 18) tx = e.x + (e.x < P.x ? -30 : 30);
        e.vx += clamp((tx - e.x) * 0.05 - e.vx * 0.2, -0.2, 0.2); e.v += (P.v - 0.85 - e.v) * 0.05;
        if (play && dd > 24 && dd < 140 && e.throws < 2 && e.t > e.cool && Math.abs(e.x - P.x) > 8) {
          e.throws++; e.t = 0; e.cool = 70 / lv;
          const tx2 = P.x + P.vx * 30 + (this.rng() - 0.5) * 20, td2 = P.d + P.v * 30 - 10;
          S.eb.push({ k: 'bot', x: e.x, d: e.d, sx: e.x, sd: e.d, tx: tx2, td: td2, t: 0, T: 34 });
          Chip.sfx('throw');
        }
        break;
      }
      case 'gun': {
        // a sidecar gunner: pulls ahead to one side and fires bursts at the cab; after three it drops back past the trailers
        if (e.st !== 'back') {
          const tx = P.x + e.side * 46, td = P.d + 50;
          this.steerTo(e, tx, td);
          if (play && Math.abs(e.d - td) < 30 && e.t > e.cool) {
            if (!e.aim) { e.aim = 1; e.t = 0; e.cool = 24; }
            else { e.aim = 0; e.t = 0; e.cool = 100 / lv; e.bursts++; this.burst(e); if (e.bursts >= 3) { e.st = 'back'; e.t = 0; } }
          }
        } else {
          this.steerTo(e, P.x + e.side * 22, P.d - 120, 1.2);
          if (e.t > 200) { e.st = 'in'; e.bursts = 0; e.t = 0; }
        }
        break;
      }
      case 'rod': {
        // runs up behind the last trailer and rams it; drops back and tries again
        if (e.st === 'back') { this.steerTo(e, U.rx + e.side * 8, U.rd - 70); if (e.t > 60 / lv) { e.st = 'in'; e.t = 0; } }
        else { const want = P.v + 1.4 + 0.2 * lv; e.v += (want - e.v) * 0.06; e.vx += clamp((U.rx - e.x) * 0.05 - e.vx * 0.2, -0.22, 0.22); }
        break;
      }
      case 'buggy': {
        // sits behind and to the side of a trailer, aims, fires a harpoon; the line drags on the rig until it snaps
        const sd = e.side;
        if (e.st === 'hook') {
          const t = S.tr[e.hk]; if (!t) { this.unhook(e); break; }
          e.v += (P.v - 0.35 - e.v) * 0.1; e.vx += clamp((t.rx + sd * 30 - e.x) * 0.04 - e.vx * 0.2, -0.2, 0.2);
          const dx = e.x - t.rx, dd = e.d - t.rd, L = len2(dx, dd);
          if (L > 40) { const pull = Math.min(0.5, (L - 40) * 0.02); t.rx += dx / L * pull; t.rd += dd / L * pull; }
          if (L > 120) this.unhook(e, 1);
          if (play && e.t % Math.round(110 / lv) === 0) this.hurt(e.hk, t.rx, t.rd);
          // a hard swing of the hooked trailer snaps the line
          if (Math.abs((t.rx - t.px) * t.ed - (t.rd - t.pd) * t.ex) > 2.1) { this.unhook(e, 1); this.addScore(200, t.rx, t.rd, 'x', 'SNAP!'); }
        } else if (e.st === 'aim') {
          this.steerTo(e, U.rx + sd * 34, U.rd - 34);
          if (e.t > 40) { e.st = 'fire'; e.t = 0; S.eb.push({ k: 'harp', x: e.x, d: e.d, vx: (U.rx - e.x) / 12, vd: (U.rd - e.d) / 12 + P.v, t: 0, own: e, unit: e.unit }); Chip.sfx('harpoon'); }
        } else if (e.st === 'fire') { this.steerTo(e, U.rx + sd * 34, U.rd - 34); if (e.t > 30) { e.st = 'in'; e.t = 0; e.cool = 90 / lv; } }
        else {
          this.steerTo(e, U.rx + sd * 34, U.rd - 34);
          if (play && S.tr.length && e.t > e.cool && Math.abs(e.d - (U.rd - 34)) < 20) { e.st = 'aim'; e.t = 0; }
        }
        break;
      }
      case 'van': {
        // the armoured van pulls alongside a trailer and slams into it
        const sd = e.side, tx = U.x + U.nx * sd * 26, td = U.d + U.nd * sd * 26;
        if (e.st === 'lunge') {
          e.vx += -sd * 0.35; e.vx = clamp(e.vx, -2.8, 2.8); e.v += (P.v - e.v) * 0.2;
          if (e.t > 22) { e.st = 'in'; e.t = 0; e.cool = 80 / lv; }
        } else {
          this.steerTo(e, tx, td, 1.5);
          if (play && e.t > e.cool && Math.abs(e.d - td) < 12 && Math.abs(e.x - tx) < 10) { e.st = 'wind'; e.t = 0; }
          if (e.st === 'wind' && e.t > 26) { e.st = 'lunge'; e.t = 0; Chip.sfx('rev'); }
        }
        break;
      }
    }
    e.x += e.vx; e.d += e.v;
    this.keepOnRoad(e, def);
    if (e.d < S.cam - 110 || e.d > S.cam + (PB - OY) + 160) e.gone = true;
  },
  keepOnRoad(e, def) {
    const r = SC.roadAt(def, e.d), lo = r.wall ? r.cx - r.hw + 7 : 6, hi = r.wall ? r.cx + r.hw - 7 : SW - 6;
    if (e.x < lo) { if (e.vx < -2 && !e.dead) { this.kill(e, 1, 'WALL!'); } e.x = lo; e.vx = Math.abs(e.vx) * 0.3; }
    if (e.x > hi) { if (e.vx > 2 && !e.dead) { this.kill(e, 1, 'WALL!'); } e.x = hi; e.vx = -Math.abs(e.vx) * 0.3; }
  },
  burst(e) {
    const S = this.S, P = S.P, lv = this.lv();
    const tx = P.x + P.vx * 12, td = P.d + P.v * 12, dx = tx - e.x, dd = td - e.d, L = len2(dx, dd) || 1, sp = 1.35 + 0.25 * lv;
    for (let i = -1; i <= 1; i++) { const a = Math.atan2(dx, dd) + i * 0.16; S.eb.push({ k: 'bul', x: e.x, d: e.d, vx: Math.sin(a) * sp, vd: Math.cos(a) * sp + P.v, t: 0 }); }
    Chip.sfx('gun');
  },
  unhook(e, snap) {
    const S = this.S; e.st = 'in'; e.t = 0; e.cool = 120; e.hk = null; S.hooks = S.en.filter(q => q.st === 'hook').length;
    if (snap) Chip.sfx('snap');
  },
  // an enemy smashed: points by how hard it was hit, the sweep counter (several in one swing)
  kill(e, pow, tag) {
    const S = this.S; if (e.dead) return;
    if (e.st === 'hook') this.unhook(e);
    e.dead = 1; e.dt = 0; e.va = (Math.random() - 0.5) * 0.6; S.kills++;
    if (S.tut) { S.tut.kills++; if (pow >= 3) S.tut.big++; if (tag === 'WASHOUT') S.tut.wash++; }
    const ty = E[e.k], mul = pow >= 3 ? 4 : pow >= 2 ? 2 : 1;
    S.sweep.n++; S.sweep.t = 45;
    const pts = ty.pts * mul + (S.sweep.n > 1 ? 100 * S.sweep.n : 0);
    this.addScore(pts, e.x, e.d, mul >= 4 ? 'l' : mul > 1 ? 'm' : '7', tag || (mul >= 4 ? 'BIG SWING ' + pts : S.sweep.n > 1 ? 'SWEEP x' + S.sweep.n : null));
    S.fx.push({ k: 'boom', x: e.x, d: e.d, t: 18, r: e.k === 'van' || e.k === 'rod' ? 12 : 8 });
    for (let i = 0; i < 5; i++) S.fx.push({ k: 'deb', x: e.x, d: e.d, vx: (Math.random() - 0.5) * 3 + e.vx, vd: (Math.random() - 0.5) * 3, t: 24, c: e.k === 'rod' ? 'h' : e.k === 'van' ? '9' : e.k === 'buggy' ? 'n' : '8' });
    S.cg = Math.min(1, S.cg + 0.08);
    Chip.sfx(e.k === 'van' || e.k === 'rod' ? 'smashBig' : 'smash');
    // the gang drops fuel now and then (the cars always)
    if (e.k === 'van' || e.k === 'rod' || e.k === 'buggy' || this.rng() < 0.08) S.obj.push({ k: this.rng() < 0.75 ? 'fuel' : 'wrench', x: e.x, d: e.d + 10 });
  },

  /* ---------------- collisions: the rig against the gang, the road, the bullets ---------------- */
  collide() {
    const S = this.S, U = this.units();
    for (const e of S.en) {
      if (e.dead) continue;
      const ty = E[e.k];
      for (const u of U) {
        const c = this.contact(u, e.x, e.d, e.vx, e.v);
        if (c.dist > HWU + ty.r) continue;
        const thr = u.i < 0 ? (S.P.v >= VRAM ? 0.7 : 99) : ty.thr;
        if (c.s >= thr) {
          // smashed (several hits for the heavy ones; a big swing counts more)
          const pow = pw(c.s);
          e.hp -= pow; e.hit = 8;
          if (e.hp <= 0) { this.kill(e, u.i < 0 ? 1 : pow, u.i < 0 ? 'RAMMED!' : null); if (u.i < 0 && S.tut) S.tut.ram++; }
          else { e.vx += c.nx * (c.s + 1); e.v += c.nd * (c.s + 1) * 0.5; e.stun = 24; Chip.sfx('clank'); S.pops.push({ x: e.x, d: e.d + 8, t: 24, n: String(e.hp), c: 'n' }); }
        } else {
          // shoved: pushed out of the rig, a little dazed
          const push = HWU + ty.r - c.dist + 0.5; e.x += c.nx * push; e.d += c.nd * push;
          e.vx += c.nx * Math.max(0.6, c.s + 0.4); e.v += c.nd * 0.3;
          // the hot rod rams: a hit on the trailer it touches, and a kick that swings it
          if (e.k === 'rod' && e.st !== 'back') {
            this.hurt(u.i, e.x, e.d); e.st = 'back'; e.t = 0; e.v = S.P.v - 1.6;
            if (u.t) { u.t.px -= (e.x < u.t.rx ? 1 : -1) * 2.4; }
            Chip.sfx('ram');
          }
          if (e.k === 'van' && e.st === 'lunge') { this.hurt(u.i, e.x, e.d); e.st = 'in'; e.t = 0; e.cool = 90; e.vx = -e.vx * 0.4; if (u.t) u.t.px += (e.x < u.t.rx ? -1 : 1) * 2.2; else S.P.vx += (e.x < S.P.x ? 1 : -1) * 2.4; Chip.sfx('ram'); }
        }
      }
    }
    // road things
    for (const o of S.obj) {
      if (o.gone) continue;
      switch (o.k) {
        case 'oil': for (const u of U) { if (u.i < 0) { if (Math.abs(S.P.x - o.x) < o.r && Math.abs(S.P.d - o.d) < o.r) S.P.slip = 40; } else if (len2(u.t.rx - o.x, u.t.rd - o.d) < o.r) u.t.oil = 50; } break;
        case 'fire': for (const u of U) { const c = this.contact(u, o.x, o.d); if (c.dist < HWU + 6) this.hurt(u.i, o.x, o.d); } break;
        case 'spk': for (const u of U) { const ax = u.i < 0 ? S.P.x : u.t.rx, ad = u.i < 0 ? S.P.d : u.t.rd; if (Math.abs(ax - o.x) < o.w / 2 + 6 && Math.abs(ad - o.d) < 6) this.hurt(u.i, ax, ad); } break;
        case 'blk': for (const u of U) { const c = this.contact(u, o.x, o.d); if (c.dist < HWU + 8) { o.gone = 1; this.debris(o.x, o.d, 'q', 6); if (u.i < 0) this.hurt(-1, o.x, o.d); else this.addScore(50, o.x, o.d); Chip.sfx('smash'); break; } } break;
        case 'cone': for (const u of U) { if (this.contact(u, o.x, o.d).dist < HWU + 3) { o.gone = 1; S.fx.push({ k: 'cone', x: o.x, d: o.d, vx: (Math.random() - 0.5) * 3, vd: 2, t: 30, a: 0 }); this.addScore(10, o.x, o.d); Chip.sfx('bonk'); break; } } break;
        case 'tum': for (const u of U) { if (this.contact(u, o.x, o.d).dist < HWU + 4) { o.gone = 1; this.debris(o.x, o.d, 'F', 6); this.addScore(10, o.x, o.d); break; } } break;
        case 'rock':
          if (o.fall >= 50) for (const u of U) { const c = this.contact(u, o.x, o.d); if (c.dist < HWU + 7) { if (u.i < 0) { this.hurt(-1, o.x, o.d); o.gone = 1; this.debris(o.x, o.d, 'E', 8); } else if (u.t) { const p = HWU + 7 - c.dist; u.t.rx -= c.nx * p; } } }
          break;
        case 'civ':
          if (!o.hit) for (const u of U) { const c = this.contact(u, o.x, o.d); if (c.dist < HWU + 6) {
            o.hit = 1; o.vx = -c.nx * 2.5; o.va = (Math.random() < 0.5 ? -1 : 1) * 0.25;
            this.hurt(u.i, o.x, o.d); this.spill(SPILL_HIT); S.shake = Math.max(S.shake, 10); Chip.sfx('crash');
            S.pops.push({ x: o.x, d: o.d + 12, t: 60, n: 'CRASH!', c: 'p' }); break; } }
          break;
        case 'fuel': case 'wrench': case 'star':
          for (const u of U) { if (this.contact(u, o.x, o.d).dist < HWU + 5) { o.gone = 1; this.pick(o); break; } } break;
        case 'depot':
          if (!o.used && Math.abs(S.P.x - o.x) < 22 && Math.abs(S.P.d - o.d) < 30) { o.used = 1; this.hitch(o); } break;
        case 'gas':
          if (Math.abs(S.P.x - o.x) < 26 && Math.abs(S.P.d - o.d) < 44) {
            if (!o.used) { o.used = 1; for (const t of S.tr) t.hp = Math.min(TR_HP, t.hp + 1); this.keepRig(); this.addScore(500, o.x, o.d + 20, 'C', 'SERVICE 500'); Chip.sfx('item'); }
            if (S.fuel < 100) { S.fuel = Math.min(100, S.fuel + 1.6); if (S.frame % 6 === 0) Chip.sfx('fill'); }
          }
          break;
      }
    }
    S.obj = S.obj.filter(o => !o.gone);
  },
  debris(x, d, c, n) { const S = this.S; for (let i = 0; i < n; i++) S.fx.push({ k: 'deb', x, d, vx: (Math.random() - 0.5) * 3, vd: (Math.random() - 0.5) * 3, t: 22, c }); },
  pick(o) {
    const S = this.S;
    if (o.k === 'fuel') { S.fuel = Math.min(100, S.fuel + 35); this.addScore(200, o.x, o.d, 'n', 'FUEL +'); Chip.sfx('item'); }
    if (o.k === 'wrench') { let w = null; for (const t of S.tr) if (t.hp < TR_HP && (!w || t.hp < w.hp)) w = t; if (w) { w.hp++; this.keepRig(); } this.addScore(w ? 300 : 1000, o.x, o.d, 'x', w ? 'REPAIR' : null); Chip.sfx('item'); }
    if (o.k === 'star' && S.tut) S.tut.cnt++;
    if (o.k === 'star') { S.star = (S.star || 0) + 1; const p = Math.min(2000, 100 * S.star); this.addScore(p, o.x, o.d, 'm'); Chip.sfx('star'); }
  },
  // a trailer waiting at a depot: hitched to the back of the rig (it swings into line from where it stood)
  hitch(o) {
    const S = this.S;
    if (S.tr.length >= TR_MAX) { for (const t of S.tr) t.hp = TR_HP; this.keepRig(); this.addScore(2000, o.x, o.d, 'l', 'FULL LOAD 2000'); Chip.sfx('hitch'); S.fx.push({ k: 'ring', x: o.x, d: o.d, t: 20 }); return; }
    const last = S.tr[S.tr.length - 1], P = S.P;
    const fx = last ? last.fx + last.ex * TLINK : P.x - Math.sin(P.hd) * CAB_HITCH, fd = last ? last.fd + last.ed * TLINK : P.d - Math.cos(P.hd) * CAB_HITCH;
    const rx = o.x, rd = o.d - 12, dx = rx - fx, dd = rd - fd, L = len2(dx, dd) || 1;
    S.tr.push({ k: o.cargo, hp: TR_HP, fx, fd, pfx: fx, pfd: fd, rx: fx + dx / L * TL, rd: fd + dd / L * TL, px: fx + dx / L * TL, pd: fd + dd / L * TL - P.v * 0.5, ex: dx / L, ed: dd / L, ang: 0, inv: 60, hit: 10, oil: 0 });
    this.keepRig(); this.addScore(1000, o.x, o.d, CARGO_C[o.cargo], 'HITCHED ' + CARGO_N[o.cargo]); Chip.sfx('hitch');
    S.fx.push({ k: 'ring', x: o.x, d: o.d, t: 20 });
  },
  stepObjects(play) {
    const S = this.S, def = this.def();
    for (const o of S.obj) {
      if (o.k === 'tum') { o.x += o.vx; o.a += o.vx * 0.2; o.d += Math.sin(S.frame / 9) * 0.2; }
      if (o.k === 'rock' && o.fall < 50) { o.fall++; if (o.fall === 50) { S.shake = Math.max(S.shake, 6); this.debris(o.x, o.d, 'E', 4); Chip.sfx('thud'); } }
      if (o.k === 'fire') { o.t--; if (o.t <= 0) o.gone = 1; }
      if (o.k === 'civ') { const rr = SC.roadAt(def, o.d); if (o.hit) { o.hit++; o.d += o.v * 0.3; o.x += o.vx || 0; o.vx = (o.vx || 0) * 0.92; o.a = (o.a || 0) + (o.va || 0); o.va = (o.va || 0) * 0.95; } else { o.d += o.v; o.x += (rr.cx + o.lane * rr.hw * 0.5 - o.x) * 0.05; } }
      if (o.k === 'tnt') {
        o.t--; o.x += o.vx; o.d += o.v; o.vx *= 0.95; o.v *= 0.97;
        if (o.t <= 0) { o.gone = 1; this.blast(o.x, o.d, 40, 4, false); }
      }
      if (o.d < S.cam - 120 || o.d > S.cam + 900) o.gone = 1;
      if (o.k === 'civ' && o.d < S.cam - 30) o.gone = 1;
    }
    S.obj = S.obj.filter(o => !o.gone);
  },
  // a blast: everything of the gang within r takes dmg (and a boss's parts), the rig never
  blast(x, d, r, dmg, small) {
    const S = this.S;
    S.fx.push({ k: 'blast', x, d, t: 26, r }); S.shake = Math.max(S.shake, small ? 10 : 18); S.flash = small ? 2 : 4; Chip.sfx('blast');
    for (const e of S.en) if (!e.dead && len2(e.x - x, e.d - d) < r + E[e.k].r) { e.hp -= dmg; if (e.hp <= 0) this.kill(e, 2, null); else e.stun = 40; }
    for (const o of S.obj) if ((o.k === 'blk' || o.k === 'cone' || o.k === 'rock' && o.fall >= 50) && len2(o.x - x, o.d - d) < r + 6) { o.gone = 1; this.debris(o.x, o.d, '9', 4); this.addScore(50, o.x, o.d); }
    S.eb = S.eb.filter(b => len2(b.x - x, b.d - d) > r);
    if (S.boss && this.bossBlast) this.bossBlast(x, d, r, dmg);
  },

  /* ---------------- the enemy's shots ---------------- */
  stepBullets(play) {
    const S = this.S, U = play ? this.units() : null;
    for (const b of S.eb) {
      b.t++;
      if (b.k === 'bot') {
        // a firebomb in its arc: it bursts into a fire on the road where it lands
        const k = b.t / b.T; b.x = b.sx + (b.tx - b.sx) * k; b.d = b.sd + (b.td - b.sd) * k; b.h = Math.sin(Math.PI * k) * 26;
        if (b.t >= b.T) { b.gone = 1; S.obj.push({ k: 'fire', x: b.tx, d: b.td, t: 200 }); S.fx.push({ k: 'boom', x: b.tx, d: b.td, t: 12, r: 6 }); Chip.sfx('fire'); }
        continue;
      }
      b.x += b.vx; b.d += b.vd;
      if (b.k === 'harp') {
        if (!play) continue;
        const own = b.own; if (!own || own.dead) { b.gone = 1; continue; }
        for (const u of U) { if (u.i < 0) continue; const c = this.contact(u, b.x, b.d); if (c.dist < HWU + 2) { b.gone = 1; own.st = 'hook'; own.hk = u.i; own.t = 0; S.hooks = S.en.filter(q => q.st === 'hook').length; Chip.sfx('clank'); break; } }
        if (b.t > 20) b.gone = 1;
        continue;
      }
      if (b.k === 'ref') { for (const e of S.en) if (!e.dead && len2(e.x - b.x, e.d - b.d) < E[e.k].r + 2) { e.hp--; b.gone = 1; if (e.hp <= 0) this.kill(e, 1, 'RICOCHET'); else e.stun = 20; break; } }
      else if (play) {
        for (const u of U) {
          const c = this.contact(u, b.x, b.d); if (c.dist > HWU + 1.5) continue;
          // a trailer swinging hard knocks the shot away (it flies back at the gang)
          if (u.i >= 0 && c.lat > 1.0) { b.k = 'ref'; b.vx = -b.vx + c.nx * 2; b.vd = -b.vd * 0.4 + S.P.v + c.nd * 2; b.t = 0; this.addScore(20, b.x, b.d); Chip.sfx('ting'); break; }
          b.gone = 1; this.hurt(u.i, b.x, b.d); break;
        }
      }
      if (b.t > 220 || b.d < S.cam - 30 || b.d > S.cam + PB + 30 || b.x < -10 || b.x > SW + 10) b.gone = 1;
    }
    S.eb = S.eb.filter(b => !b.gone);
  },

  /* ---------------- B: the cargo of the last trailer ---------------- */
  stepCargo(inp, play) {
    const S = this.S, P = S.P;
    if (play && !S.tut) S.cg = Math.min(1, S.cg + 1 / 420);
    if (S.tut && play) S.cg = Math.min(1, S.cg + 1 / 60);
    const last = S.tr[S.tr.length - 1];
    if (play && inp.bp && S.cg >= 1) {
      S.cg = 0;
      if (!last) { S.horn = 40; Chip.sfx('horn'); for (const e of S.en) if (!e.dead && len2(e.x - P.x, e.d - P.d) < 60) { e.stun = 40; e.vx += Math.sign(e.x - P.x || 1) * 2; } }
      else if (last.k === 'water') { S.spray = 80; Chip.sfx('spray'); this.spill(8); }
      else if (last.k === 'magnet') { S.mag = 150; Chip.sfx('magnet'); }
      else if (last.k === 'tnt') { S.obj.push({ k: 'tnt', x: last.rx, d: last.rd - 4, vx: (last.rx - last.px) * 0.6, v: P.v * 0.55, t: 46 }); Chip.sfx('drop'); }
      if (this.onCargo) this.onCargo(last ? last.k : 'horn');
    }
    if (S.horn > 0) S.horn--;
    // the water cannon: a fan of water behind the last trailer
    if (S.spray > 0) {
      S.spray--;
      if (!last || last.k !== 'water') S.spray = 0;
      else {
        const ox = last.rx + last.ex * 5, od = last.rd + last.ed * 5, a0 = Math.atan2(last.ex, last.ed);
        for (let i = 0; i < 3; i++) { const a = a0 + (Math.random() - 0.5) * 1.3, sp = 2.6 + Math.random() * 1.4; S.fx.push({ k: 'drop', x: ox, d: od, vx: Math.sin(a) * sp + (last.rx - last.px), vd: Math.cos(a) * sp + (last.rd - last.pd), t: 22 }); }
        for (const e of S.en) {
          if (e.dead || e.skid) continue;
          const dx = e.x - ox, dd = e.d - od, L = len2(dx, dd); if (L > 78) continue;
          if (Math.abs(((Math.atan2(dx, dd) - a0) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI) < 0.75) {
            if (e.k === 'van') { e.stun = Math.max(e.stun, 40); e.vx += dx / L; }
            else { e.skid = 36; e.va = 0.3; e.vx += dx / L * 1.2; }
          }
        }
        for (const o of S.obj) if (o.k === 'fire' && len2(o.x - ox, o.d - od) < 80) { o.gone = 1; this.addScore(50, o.x, o.d, 'x'); S.fx.push({ k: 'steam', x: o.x, d: o.d, t: 30 }); }
        S.eb = S.eb.filter(b => b.k === 'harp' || len2(b.x - ox, b.d - od) > 60);
        if (S.boss && this.bossSpray) this.bossSpray(ox, od, a0);
      }
    }
    // the electromagnet: pulls the gang (and the pickups, and their shots) into the last trailer
    if (S.mag > 0) {
      S.mag--;
      if (!last || last.k !== 'magnet') S.mag = 0;
      else {
        const cx = last.fx + last.ex * TC, cd = last.fd + last.ed * TC;
        for (const e of S.en) { if (e.dead) continue; const dx = cx - e.x, dd = cd - e.d, L = len2(dx, dd); if (L < 96 && L > 4) { const f = (e.k === 'van' ? 0.18 : 0.38) * (1 - L / 120); e.vx += dx / L * f * 3; e.v += dd / L * f * 2; e.stun = Math.max(e.stun, 6); } }
        for (const o of S.obj) if (o.k === 'fuel' || o.k === 'wrench' || o.k === 'star') { const dx = cx - o.x, dd = cd - o.d, L = len2(dx, dd); if (L < 130) { o.x += dx / L * 3; o.d += dd / L * 3 + P.v * 0.5; } }
        for (const b of S.eb) if (b.k === 'bul') { const dx = cx - b.x, dd = cd - b.d, L = len2(dx, dd); if (L < 70) { b.vx += dx / L * 0.5; b.vd += dd / L * 0.5; if (L < 14) { b.gone = 1; this.addScore(10, b.x, b.d); } } }
        if (S.frame % 3 === 0) S.fx.push({ k: 'arc', x: cx, d: cd, t: 6, r: 10 + Math.random() * 60 });
        if (S.boss && this.bossMagnet) this.bossMagnet(cx, cd);
      }
    }
  },

  /* ---------------- effects ---------------- */
  stepFx() {
    const S = this.S;
    for (const f of S.fx) {
      f.t--;
      if (f.vx != null) { f.x += f.vx; f.d += f.vd; }
      if (f.k === 'deb' || f.k === 'drop' || f.k === 'spark') { f.vx *= 0.93; f.vd = f.vd * 0.93 + S.P.v * 0.07 * 0; }
      if (f.k === 'roll') {
        f.a += f.va; f.vx *= 0.97; f.vd *= 0.97;
        for (const e of S.en) if (!e.dead && len2(e.x - f.x, e.d - f.d) < 18) this.kill(e, 2, 'ROLL OVER');
        if (f.t % 10 === 0) S.fx.push({ k: 'smoke', x: f.x, d: f.d, t: 24 });
      }
      if (f.k === 'smoke') f.d += 0.2;
    }
    S.fx = S.fx.filter(f => f.t > 0);
    for (const p of S.pops) { p.t--; p.d += S.P.v + 0.3; }
    S.pops = S.pops.filter(p => p.t > 0);
  },

  /* ---------------- the boss's arrival, the stage's end ---------------- */
  startBoss() {
    const S = this.S, def = this.def();
    S.warnT = 150; Chip.stop(); Chip.play('warning');
    this.makeBoss(def.boss);
  },
  bossDown() {
    const S = this.S; S.bossDone = 1; S.clearT = 0;
    Chip.stop(); Chip.sfx('bossdie');
  },
  stepClear() {
    const S = this.S; S.frame++;
    // the rig keeps driving while the tally runs
    this.stepRig(S, { l: 0, r: 0, u: S.t > 120 ? 1 : 0, d: 0, a: 0, b: 0 }, this.def());
    this.stepFx(); this.stepObjects(false);
    if (S.t === 10) Chip.play('clear');
    if (S.t === 170) { S.tb = S.tr.reduce((a, t) => a + t.hp, 0) * 1000; S.fb = Math.round(S.fuel) * 30; S.nb = !S.miss ? 10000 : 0; S.wb = Math.round(S.water) * WATER_PTS; this.addScore(S.tb + S.fb + S.nb + S.wb); Chip.sfx('tally'); }
    if (S.t === 196 || S.t === 222 || S.t === 248 || (S.t === 274 && S.nb)) Chip.sfx('tally');
    if (S.t > 460 || (S.t > 260 && IN.p('a'))) {
      S.tb = S.fb = S.nb = S.wb = 0; this.keepRig();
      if (S.stage === STAGES.length - 1) { S.mode = 'ending'; S.t = 0; S.sp = 0; Chip.play('ending'); return; }
      S.stage++; this.loadStage(false);
    }
  },
  stepContinue() {
    const S = this.S, n = 9 - Math.floor(S.t / 60);
    if (S.cs == null) S.cs = 0;
    if (S.t > 20 && (IN.p('l') || IN.p('r') || IN.p('u') || IN.p('d'))) { S.cs ^= 1; Chip.sfx('move'); }
    if (S.t > 30 && (IN.p('a') || IN.p('st'))) {
      if (S.cs === 0) { S.cont--; S.conts++; S.lives = 3; S.score = 0; S.nextLife = S.exts < 3 ? 100000 + 200000 * S.exts : Infinity; S.cs = null; Chip.sfx('coin'); this.respawn(); S.mode = 'ready'; S.t = 0; return; }
      S.cs = null; S.cont = 0; S.mode = 'gameover'; S.t = 0; Chip.sfx('select'); Chip.stop(); Chip.play('over'); return;
    }
    if (n < 0) { S.cs = null; S.cont = 0; S.mode = 'gameover'; S.t = 0; Chip.stop(); Chip.play('over'); return; }
    if (S.t % 60 === 0 && S.t > 0) Chip.sfx('tick');
  },
  stepStory() {
    const S = this.S, pages = S.mode === 'opening' ? OPENING : ENDING;
    if (IN.p('st') || (S.t > 30 && IN.p('a'))) { if (IN.p('st')) S.sp = pages.length; else S.sp++; S.t = 0; Chip.sfx('move'); }
    else if (S.t > 420) { S.sp++; S.t = 0; }
    if (S.sp >= pages.length) {
      if (S.mode === 'opening') { this.loadStage(true); return; }
      if (S.gm === 'easy') { S.mode = 'gameover'; S.fin = 1; S.t = 0; Chip.play('allclear'); return; }
      S.round++; S.stage = 0; this.loadStage(false);
    }
  },
  /* ---- the attract loop, the mode select, the name entry ---- */
  stepAttract() {
    const S = this.S, len = S.mode === 'title' ? 600 : S.mode === 'howplay' ? 720 : 420;
    this.stepDemo();
    if (S.t > len) { S.mode = S.mode === 'title' ? 'howplay' : S.mode === 'howplay' ? 'cast' : S.mode === 'cast' ? 'scores' : 'title'; S.t = 0; if (S.mode === 'scores') S.board = ['normal', 'arcade', 'easy'][(this.boardTurn = (this.boardTurn || 0) + 1) % 3]; if (S.mode === 'howplay') this.demo = null; }
  },
  // the rig on the title and how-to screens: it weaves down the road on its own, swinging its trailers
  stepDemo() {
    const S = this.S, def = STAGES[0];
    let A = this.demo;
    if (!A || A.frame > 4000) {
      A = this.demo = { P: null, tr: null, cam: 0, frame: 0 };
      const save = this.S; this.S = { trk: [{ k: 'magnet', hp: 3 }, { k: 'water', hp: 3 }, { k: 'tnt', hp: 3 }] }; this.placeRig(120, 400); A.P = this.S.P; A.tr = this.S.tr; A.cam = this.S.cam; this.S = save;
    }
    A.frame++;
    const ph = A.frame % 240, inp = { l: ph > 40 && ph < 70 || ph > 160 && ph < 175, r: ph > 100 && ph < 130 || ph > 200 && ph < 215, a: ph > 100 && ph < 130 || ph > 40 && ph < 70, u: 0, d: 0 };
    this.stepRig(A, inp, def);
  },
  stepSelect() {
    const S = this.S, n = this.startTutorial ? 4 : 3;
    if (IN.p('u') || IN.p('l')) { S.sel = (S.sel + n - 1) % n; Chip.sfx('move'); }
    if (IN.p('d') || IN.p('r')) { S.sel = (S.sel + 1) % n; Chip.sfx('move'); }
    if ((IN.p('a') || IN.p('st')) && S.t > 6) { Chip.sfx('select'); if (S.sel === 3) { this.startTutorial(); return; } this.newGame(['easy', 'normal', 'arcade'][S.sel]); if (this.onStart) this.onStart(); }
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

  /* ================= draw ================= */
  sy(d) { return PB - (d - this.S.cam); },
  draw(ctx) {
    const S = this.S; D.use(ctx);
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores' || S.mode === 'howplay') return this.drawAttract();
    if (S.mode === 'entry') return this.drawEntry();
    if (S.mode === 'select') return this.drawSelect();
    if (S.mode === 'opening' || S.mode === 'ending') return this.drawStory();
    if (S.mode === 'continue') { this.drawScene(); return this.drawContinue(); }
    if (S.mode === 'gameover') { if (S.fin) return this.drawTheEnd(); this.drawScene(); return this.drawOver(); }
    this.drawScene();
    if (S.mode === 'intro') this.drawIntro();
    if (S.mode === 'ready' && !S.tut) { if ((S.t >> 3) & 1 || S.t > 30) D.text('GO!', 120, 120, 'm', { a: 'c', s: 3 }); }
    if (S.mode === 'clear') { if (S.tut) this.drawTutClear(); else this.drawClear(); }
    if (S.boss && S.warnT > 0) this.drawWarning();
    if (S.tut && S.mode !== 'clear') this.drawTutCap();
  },
  drawScene() {
    const S = this.S, def = this.def(), g = D.g;
    const sh = S.shake ? [((Math.random() * 4 - 2) | 0), ((Math.random() * 4 - 2) | 0)] : [0, 0];
    D.clear('0');
    g.save(); g.beginPath(); g.rect(0, OY, SW, PB - OY); g.clip(); g.translate(sh[0], sh[1]);
    SC.draw(def, S, def.theme);
    this.drawObjects(false);
    if (S.boss && this.drawBossUnder) this.drawBossUnder();
    this.drawEnemies(true);
    if (S.mode !== 'continue' && S.mode !== 'gameover') this.drawRig(S);   // the screens' story shows the rig there
    this.drawEnemies(false);
    if (S.boss) this.drawBoss();
    this.drawObjects(true);
    this.drawShots();
    this.drawFx();
    // the tunnels: dark but for the lights
    if (this.inTunnel()) this.drawDark();
    this.drawPops();
    g.restore();
    if (S.flash) D.rect(0, OY, SW, PB - OY, (S.flash & 1) ? '7' : 'l');
    this.drawHud();
  },
  inTunnel() { const S = this.S, def = this.def(); for (let y = OY; y < PB; y += 24) if (SC.roadAt(def, S.cam + PB - y).s === 'tunnel') return true; return false; },
  drawDark() {
    const S = this.S, P = S.P, def = this.def(), sy = this.sy(P.d), fy = sy - CAB_F, tan = Math.tan(P.hd);
    const lights = [
      // the rig's headlights: a cone up the road from the bumper
      y => (y < fy && y > fy - 150) ? (w => [P.x + (fy - y) * tan - w, P.x + (fy - y) * tan + w])(5 + (fy - y) * 0.42) : null,
      // the rig itself in the glow of its own lamps
      y => (y >= fy - 2 && y < sy + 8) ? [P.x - 12, P.x + 12] : null,
    ];
    for (const e of S.en) if (!e.dead) { const ey = this.sy(e.d); lights.push(y => (y < ey && y > ey - 40) ? [e.x - 3 - (ey - y) * 0.3, e.x + 3 + (ey - y) * 0.3] : null); }
    if (S.boss && this.bossLights) this.bossLights(lights);
    SC.darken(def, S, lights);
    // what still shows in the dark: the marker lamps of the trailers and the gang's headlights
    for (const t of S.tr) { const y0 = this.sy(t.fd), y1 = this.sy(t.rd + t.ed * 4); for (const s of [-1, 1]) { D.px(t.fx + t.ed * s * 8, y0 - t.ex * s * 8 * 0, 'n'); D.px(t.rx + t.ed * s * 8, y1, 'q'); } }
    for (const e of S.en) if (!e.dead) { const ey = this.sy(e.d) - 6; D.px(e.x - 2, ey, 'l'); D.px(e.x + 2, ey, 'l'); D.px(e.x - 1, ey + 12, 'q'); }
  },
  drawRig(R, ox) {
    const S = R, P = S.P, f = (this.S && this.S.frame) || 0, inv = P.inv > 0 && (f >> 2) & 1 && S === this.S && S.mode !== 'intro';
    const sy = d => PB - (d - S.cam);
    // shadows first, then the trailers from the back forward, the cab on top
    if (!inv) { for (let i = S.tr.length - 1; i >= 0; i--) { const t = S.tr[i], a = Math.atan2(-t.ex, -t.ed); drawRot('tr_' + t.k, t.fx + t.ex * TC + 2, sy(t.fd + t.ed * TC) + 2, a, '1'); }
    drawRot('rig', P.x + 2, sy(P.d) + 2, P.hd, '1'); }
    for (let i = S.tr.length - 1; i >= 0; i--) {
      const t = S.tr[i], a = Math.atan2(-t.ex, -t.ed), cx = t.fx + t.ex * TC, cy = sy(t.fd + t.ed * TC);
      if (inv) continue;
      drawRot('tr_' + t.k, cx, cy, a, t.hit > 0 && (t.hit & 2) ? '7' : null);
      if (t.hit > 0) t.hit--;
      // damage: smoke from a battered trailer
      if (S === this.S && t.hp === 1 && f % 6 === 0) this.S.fx.push({ k: 'smoke', x: cx + (Math.random() - 0.5) * 6, d: t.fd + t.ed * TC, t: 20 });
      // the coupling between the units
      D.rect(t.fx - 1, sy(t.fd) - 1, 2, 2, '8');
    }
    if (!inv) drawRot('rig', P.x, sy(P.d), P.hd);
    // exhaust from the stacks
    if (S === this.S && f % 5 === 0 && S.mode !== 'dying') { const bx = Math.sin(P.hd), bd = Math.cos(P.hd); for (const s of [-1, 1]) S.fx.push({ k: 'smoke', x: P.x + bd * s * 7 - bx * 4, d: P.d - bd * 4 + bx * s * 7, t: 14, small: 1 }); }
    // the whip's wind-up: a gauge over the cab that fills while A is held into the turn, flashing when full
    if (S === this.S && P.wc > 0) { const w = 18, x = Math.round(P.x - w / 2), y = Math.round(sy(P.d)) - 22, full = P.wc >= 1, ok = P.wc >= WHIP_MIN;
      D.rect(x - 1, y - 1, w + 2, 5, '0'); D.rect(x, y, Math.round(w * P.wc), 3, full ? ((f >> 2) & 1 ? 'l' : 'm') : ok ? 'n' : '9'); D.px(x + Math.round(w * WHIP_MIN), y + 3, '7'); }
    // the jackknife warning: the couplings flash red
    if (S === this.S && S.jkA > JWARN) for (const t of S.tr) if (Math.abs(t.ang) > JWARN && (f >> 2) & 1) { BBCard.ring(t.fx, sy(t.fd), 5, 'p'); }
  },
  drawEnemies(under) {
    const S = this.S, f = S.frame;
    for (const e of S.en) {
      if (!!under !== !!e.dead) continue;
      const y = this.sy(e.d), name = e.k === 'spike' || e.k === 'torch' ? e.k + ((f >> 2) & 1) : e.k === 'gun' ? 'sidecar' : e.k;
      let a = Math.atan2(e.vx, Math.max(0.5, e.v)) * 0.6 + (e.spin || 0) + (e.a || 0);
      if (e.dead) { drawRot(name, e.x, y, a, e.dt & 2 ? '1' : 'o'); continue; }
      drawRot(name, e.x + 2, y + 2, a, '1');
      drawRot(name, e.x, y, a, e.hit > 0 && (e.hit & 2) ? '7' : null);
      if (e.k === 'spike' && e.st === 'wind') drawRot('chain', e.x, y - 2, f * 0.5, null);
      if (e.k === 'torch' && e.t < 20 && e.throws) D.spr('bottle', e.x - 1, y - 12);
      if (e.k === 'gun' && e.aim && (f >> 1) & 1) BBCard.ring(e.x + 4, y - 4, 4, 'l');
      if (e.k === 'van' && e.st === 'wind' && (f >> 2) & 1) { D.rect(e.x - 10, y + 16, 3, 3, 'l'); D.rect(e.x + 7, y + 16, 3, 3, 'l'); }
      if (e.k === 'buggy') {
        if (e.st === 'aim') { const U = this.unitAt(e.unit); if ((f >> 2) & 1) this.dash(e.x, y, U.rx, this.sy(U.rd), 'p'); }
        if (e.st === 'hook' && S.tr[e.hk]) { const t = S.tr[e.hk]; this.rope(e.x, y, t.rx, this.sy(t.rd)); }
      }
    }
  },
  dash(x0, y0, x1, y1, c) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; for (let i = 0; i <= n; i += 3) D.px(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c); },
  rope(x0, y0, x1, y1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; for (let i = 0; i <= n; i++) { const k = i / n, sag = Math.sin(k * Math.PI) * 3; D.px(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + sag, i & 1 ? '8' : '9'); } },
  drawObjects(top) {
    const S = this.S, f = S.frame;
    for (const o of S.obj) {
      const y = this.sy(o.d); if (y < OY - 60 || y > PB + 60) continue;
      const x = Math.round(o.x);
      if (top) {   // the things standing up over the rig
        if (o.k === 'rock' && o.fall < 50) { const h = (50 - o.fall) * 4; drawRot('rock', x, y - h, o.fall * 0.2, null); }
        continue;
      }
      switch (o.k) {
        case 'oil': BBCard.disc(x, y, o.r, '1'); BBCard.disc(x - 3, y - 2, o.r - 5, '0'); D.rect(x - 4, y - 5, 3, 1, 'v'); D.rect(x + 2, y + 1, 4, 1, 'A'); break;
        case 'fire': { BBCard.disc(x, y, 8, '1'); for (let i = 0; i < 6; i++) { const h = 3 + ((f + i * 5) % 6); D.rect(x - 6 + i * 2, y - h + 2, 2, h, i & 1 ? 'o' : 'n'); D.px(x - 6 + i * 2, y - h + 1, 'l'); } break; }
        case 'spk': D.rect(x - o.w / 2, y - 2, o.w, 4, '9'); for (let i = -o.w / 2 + 1; i < o.w / 2; i += 4) { D.px(x + i, y - 3, '7'); D.px(x + i + 2, y + 2, '7'); } D.rect(x - o.w / 2, y - 1, o.w, 1, '8'); break;
        case 'blk': D.spr('block', x - 10, y - 4); break;
        case 'cone': D.spr('cone', x - 4, y - 4); break;
        case 'tum': drawRot('tumble', x, y, o.a, null); break;
        case 'rock': if (o.fall < 50) { const s = 2 + o.fall / 10; D.rect(x - s, y - s / 2, s * 2, s, '1'); } else D.spr('rock', x - 5, y - 4); break;
        case 'fuel': case 'wrench': case 'star': { const b = (f >> 3) & 1; if ((f >> 2) & 1) BBCard.ring(x, y, 8, o.k === 'fuel' ? 'n' : o.k === 'star' ? 'm' : 'x'); D.spr(o.k, x - 5, y - 5 - b); break; }
        case 'tnt': drawRot('bottle', x, y, f * 0.3, null); BBCard.disc(x, y, 4, 'q'); D.rect(x - 1, y - 3, 3, 6, 'p'); if ((o.t >> 2) & 1) D.px(x, y - 6, 'l'); break;
        case 'depot': this.drawDepot(o, x, y, f); break;
        case 'gas': this.drawGas(o, x, y, f); break;
        case 'civ': this.drawCiv(o, x, y, f); break;
      }
    }
  },
  // a car coming the other way: nose down the screen, headlights on, a shadow under it
  drawCiv(o, x, y, f) {
    const g = D.g; g.save(); g.translate(x, y); if (o.a) g.rotate(o.a);
    D.rect(-5, -8, 12, 20, '1');                                              // the shadow
    D.rect(-6, -10, 12, 20, '1'); D.rect(-5, -9, 10, 18, o.c);                  // the body
    D.rect(-5, -9, 10, 1, '7'); D.rect(-5, -9, 1, 18, '7');                     // the light edge
    D.rect(-4, -6, 8, 3, 'x'); D.rect(-4, 2, 8, 4, 'x'); D.rect(-4, -3, 8, 5, '9'); D.rect(-3, 3, 3, 1, '7');   // rear glass, windshield, roof
    D.rect(-5, -10, 2, 1, 'p'); D.rect(3, -10, 2, 1, 'p');                      // tail lights
    D.rect(-5, 9, 2, 1, 'l'); D.rect(3, 9, 2, 1, 'l');                          // headlights
    D.rect(-7, -7, 1, 4, '0'); D.rect(6, -7, 1, 4, '0'); D.rect(-7, 4, 1, 4, '0'); D.rect(6, 4, 1, 4, '0');   // wheels
    g.restore();
    // the headlight beams down the road, flickering
    if (!o.hit && (f >> 1) & 1) { D.px(x - 4, y + 12, 'l'); D.px(x + 4, y + 12, 'l'); D.px(x - 4, y + 15, 'D'); D.px(x + 4, y + 15, 'D'); }
  },
  drawDepot(o, x, y, f) {
    // the waiting trailer, a signpost, and a flashing hitch ring where the cab must pass
    drawRot('tr_' + o.cargo, x + 2, y + 2 - 16, 0, '1');
    if (!o.used) drawRot('tr_' + o.cargo, x, y - 16, 0, null);
    const sx = x + o.side * 18; D.rect(sx - 1, y - 30, 2, 18, '9'); D.rect(sx - 14, y - 40, 28, 11, '1'); D.rect(sx - 13, y - 39, 26, 9, 'C'); D.text('HITCH', sx, y - 38, '0', { a: 'c', sh: false });
    if (!o.used && (f >> 3) & 1) { BBCard.ring(x, y + 8, 9, 'C'); D.text('↑', x - 3, y + 4, 'C', { sh: false }); }
  },
  drawGas(o, x, y, f) {
    // a filling station: concrete pad, canopy with lights, two pumps
    D.rect(x - 26, y - 44, 52, 88, '8'); D.frame(x - 26, y - 44, 52, 88, '9');
    for (let i = 0; i < 2; i++) { const px = x - 8 + i * 16; D.rect(px - 3, y - 6, 7, 10, 'q'); D.rect(px - 2, y - 5, 5, 3, 'D'); D.px(px, y + 2, '1'); }
    D.rect(x - 22, y - 22, 44, 8, '1'); D.rect(x - 22, y - 23, 44, 7, o.used ? 'n' : 'm'); D.text('GAS', x, y - 22, '0', { a: 'c', sh: false });
    if ((f >> 4) & 1) { D.px(x - 18, y - 16, 'l'); D.px(x + 18, y - 16, 'l'); }
  },
  drawShots() {
    const S = this.S, f = S.frame;
    for (const b of S.eb) {
      const y = this.sy(b.d), x = Math.round(b.x);
      if (b.k === 'bot') { D.rect(x - 2, y, 5, 2, '1'); D.spr('bottle', x - 1, y - b.h - 3); if ((f >> 1) & 1) D.px(x, y - b.h - 4, 'l'); }
      else if (b.k === 'harp') { D.rect(x - 1, y - 1, 3, 3, '8'); D.px(x, y, '7'); }
      else if (b.k === 'ref') { D.rect(x - 1, y - 1, 3, 3, 'x'); D.px(x, y, '7'); }
      else { D.rect(x - 2, y - 1, 4, 3, (f >> 1) & 1 ? 'p' : 'l'); D.rect(x - 1, y - 2, 2, 5, (f >> 1) & 1 ? 'p' : 'l'); D.px(x, y, '7'); }
    }
  },
  drawFx() {
    const S = this.S;
    for (const e of S.fx) {
      const y = this.sy(e.d), x = Math.round(e.x);
      switch (e.k) {
        case 'boom': { const k = 1 - e.t / 24, r = e.r * (0.4 + k); BBCard.disc(x, y, r, e.t > 16 ? '7' : e.t > 10 ? 'l' : e.t > 5 ? 'n' : 'o'); if (e.t < 12) BBCard.disc(x, y, r * 0.6, e.t > 6 ? 'n' : '1'); break; }
        case 'blast': { const k = 1 - e.t / 26, r = e.r * Math.min(1, k * 1.6); BBCard.ring(x, y, r, 'l'); BBCard.ring(x, y, r - 1, 'n'); if (e.t > 14) BBCard.disc(x, y, r * 0.7, e.t > 20 ? '7' : 'l'); else BBCard.disc(x, y, r * 0.5 * e.t / 14, 'o'); break; }
        case 'deb': D.rect(x, y, 2, 2, e.c || '8'); break;
        case 'spark': D.px(x, y, e.t > 5 ? 'l' : 'n'); break;
        case 'drop': D.rect(x, y, 2, 1, e.t > 10 ? 'x' : 'y'); break;
        case 'smoke': if (e.small) D.px(x, y, e.t > 7 ? '8' : '9'); else D.rect(x - 2, y - 2, 4, 4, e.t > 12 ? '9' : '2'); break;
        case 'steam': D.rect(x - 4 + (e.t & 3), y - (30 - e.t) / 3, 5, 3, '6'); break;
        case 'arc': if (S.mag > 0 && S.tr.length) { const t = S.tr[S.tr.length - 1], cx = t.fx + t.ex * TC, cy = this.sy(t.fd + t.ed * TC); BBCard.ring(cx, cy, e.r, (e.t & 2) ? 'm' : 'l'); } break;
        case 'ring': BBCard.ring(x, y, 24 - e.t, 'C'); break;
        case 'cone': drawRot('cone', x, y, e.t * 0.4, null); break;
        case 'roll': drawRot(e.cargo === 'dark' ? 'trX' : 'tr_' + e.cargo, x, y, e.a, (e.t >> 2) & 1 ? null : '1'); break;
      }
    }
  },
  drawPops() {
    for (const p of this.S.pops) { const y = this.sy(p.d); if (p.t < 10 && (p.t & 1)) continue; D.text(p.n, clamp(p.x, D.tw(p.n) / 2 + 2, SW - D.tw(p.n) / 2 - 2), y, p.c, { a: 'c' }); }
  },
  drawHud() {
    const S = this.S, f = S.frame;
    D.rect(0, 0, SW, OY, '0');
    if (S.tut) { D.text('TRAINING', 4, 4, 'n'); if (this.drawTutHud) this.drawTutHud(); }
    else {
      D.text('1UP', 4, 0, 'p'); D.text(D.num(S.score), 4, 8, '7');
      if (((S.frame - (S.stageF || 0)) / 180 | 0) % 2 === 0) { D.text('STAGE ' + BBCard.num(S), 132, 0, 'm', { a: 'c' }); D.text(this.def().name, 132, 8, '7', { a: 'c' }); }
      else { D.text('HI-SCORE', 132, 0, 'n', { a: 'c' }); D.text(D.num(Math.max(S.score, this.hi())), 132, 8, '7', { a: 'c' }); }
      for (let i = 0; i < Math.min(4, S.lives - 1); i++) D.spr('life', 230 - i * 9, 4);
    }
    // the bottom bar: the trailers (cargo and damage), the B gauge, the fuel
    const y = PB; D.rect(0, y, SW, SH - y, '0'); D.rect(0, y, SW, 1, '2');
    for (let i = 0; i < TR_MAX; i++) {
      const t = S.tr[i], x = 3 + i * 22;
      D.rect(x, y + 3, 19, 9, t ? CARGO_C[t.k] : '1'); D.frame(x, y + 3, 19, 9, t ? '7' : '2');
      if (t) { D.text(t.k[0].toUpperCase(), x + 2, y + 4, '0', { sh: false }); for (let h = 0; h < TR_HP; h++) D.rect(x + 10 + h * 3, y + 5, 2, 5, h < t.hp ? (t.hp === 1 && (f >> 3) & 1 ? 'p' : '7') : '0'); }
      if (t && i === S.tr.length - 1) D.rect(x + 7, y + 12, 5, 1, 'l');
    }
    // ↑ the cargo gauge (the cargo's letter when ready), the water left for Hope Springs, the fuel
    const last = S.tr[S.tr.length - 1], ready = S.cg >= 1;
    D.text('↑', 70, y + 4, ready && (f >> 3) & 1 ? 'l' : '8');
    D.rect(78, y + 4, 30, 7, '1'); D.rect(79, y + 5, Math.ceil(28 * S.cg), 5, ready ? ((f >> 3) & 1 ? 'l' : 'm') : 'o');
    if (ready) D.text(last ? CARGO_N[last.k][0] : 'H', 93, y + 4, '0', { a: 'c', sh: false });
    const wet = S.tr.some(t => t.k === 'water'), wl = S.water == null ? 100 : S.water, wlow = wl < 25;
    D.text('H2O', 112, y + 4, !wet ? '2' : wlow && (f >> 3) & 1 ? 'p' : 'y');
    D.rect(137, y + 4, 30, 7, '1'); if (wet) D.rect(138, y + 5, Math.ceil(28 * wl / 100), 5, wlow ? 'p' : 'y');
    const low = S.fuel < 20;
    D.text('GAS', 172, y + 4, low && (f >> 3) & 1 ? 'p' : 'n');
    D.rect(197, y + 4, 40, 7, '1'); D.rect(198, y + 5, Math.ceil(38 * S.fuel / 100), 5, low ? 'p' : S.fuel < 45 ? 'm' : 'h');
    for (let i = 1; i < 4; i++) D.rect(197 + i * 10, y + 5, 1, 5, '0');
    // the jackknife meter: a strip over the bar, as the couplings bend toward the stop
    if (S.jkA > 0.6 && S.tr.length) { const k = clamp((S.jkA - 0.6) / (JMAX - 0.6), 0, 1); D.rect(0, y - 3, Math.round(SW * k), 2, k > 0.55 ? ((f >> 2) & 1 ? 'p' : 'q') : 'm'); if (k > 0.55 && (f >> 3) & 1) D.text('JACKKNIFE!', 120, y - 14, 'p', { a: 'c' }); }
  },
  drawWarning() {
    const S = this.S, k = S.warnT, y = 120;
    if ((k >> 3) & 1) { D.rect(0, y - 2, SW, 30, '0'); for (let x = -20; x < SW + 20; x += 16) { D.rect(x + (S.frame % 16), y - 2, 8, 3, 'm'); D.rect(x + 8 - (S.frame % 16), y + 25, 8, 3, 'm'); } D.text('WARNING', 120, y + 4, 'p', { a: 'c', s: 2 }); D.text(BOSSNAME[S.boss.k] + ' APPROACHING', 120, y + 18, '7', { a: 'c' }); }
  },
  drawShadowText(str, x, y, c, s) { D.text(str, x, y, c, { a: 'c', s: s || 1 }); },

  /* ================= TRAINING ================= */
  tutNote: 'cvTutNote',
  startTutorial() {
    this.S = { mode: 'ready', t: 0, stage: 0, round: 1, score: 0, lives: 99, nextLife: 1e12, exts: 3, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm: 'normal', cont: 0, conts: 0, frame: 0, fuel: 100, cg: 1, kit: TUT[0].kit.slice(), tut: { i: 0, cnt: 0, ok: 0, okT: 0, safe: 1, kills: 0, big: 0, wash: 0, ram: 0, whips: 0 } };
    this.loadStage(true); this.S.mode = 'ready'; this.S.t = 0; this.lesson(0); Chip.hold('train', () => this.S.tut);
    if (this.onTut) this.onTut();
  },
  // a lesson starts where the rig is, the road cleared, the trailers it needs behind it
  lesson(i) {
    const S = this.S, tu = S.tut, L = TUT[i], P = S.P;
    Object.assign(tu, { i, cnt: 0, ok: 0, okT: 0, kills: 0, big: 0, wash: 0, ram: 0, whips: 0, lost: 0, wave: 0, next: 0 });
    S.en = []; S.eb = []; S.obj = S.obj.filter(o => o.k === 'fire' && false); S.spray = 0; S.mag = 0; S.jk = 0; S.cg = 1;
    S.trk = L.kit.map(k => ({ k, hp: TR_HP })); const v = P.v; this.placeRig(120, P.d); S.P.v = v; S.P.inv = 0;
    tu.tr0 = S.tr.length;
    if (L.goal === 'star') tu.next = P.d + 150;
    if (L.goal === 'hitch') tu.next = P.d + 220;
    if (this.onTut) this.onTut();
  },
  stepTut() {
    const S = this.S, tu = S.tut, L = TUT[tu.i], P = S.P, def = this.def(), road = SC.roadAt(def, P.d);
    tu.wave++;
    // a trailer lost to a jackknife (or a biker) comes back after a moment, except in the hitching lesson
    if (L.goal !== 'hitch' && S.tr.length < L.kit.length) { if (++tu.lost > 70) { tu.lost = 0; S.trk = L.kit.map(k => ({ k, hp: TR_HP })); const v = P.v, x = P.x; this.placeRig(x, P.d); S.P.v = v; S.P.inv = 0; S.fx.push({ k: 'ring', x, d: P.d - 30, t: 20 }); Chip.sfx('hitch'); } }
    else tu.lost = 0;
    for (const t of S.tr) t.hp = TR_HP;
    if (tu.ok) { tu.okT++; if (tu.okT > 80) { if (tu.i + 1 >= TUT.length) { S.mode = 'clear'; S.t = 0; Chip.release(); Chip.play('clear'); return; } this.lesson(tu.i + 1); } return; }
    switch (L.goal) {
      case 'star': {   // the next pair of stars, one each side, while the ones before have gone by
        if (P.d > tu.next - 260 && !S.obj.some(o => o.k === 'star' && o.d > P.d - 20)) { const n = tu.cnt + S.obj.filter(o => o.k === 'star').length; for (let k = 0; k < 2; k++) S.obj.push({ k: 'star', x: road.cx + ((n + k) % 2 ? 1 : -1) * 40, d: tu.next + k * 120 }); tu.next += 240; }
        break;
      }
      case 'speed':
        if (tu.cnt === 0 && P.v >= VFAST - 0.1) { tu.cnt = 1; Chip.sfx('tick'); S.pops.push({ x: P.x, d: P.d + 30, t: 50, n: 'FULL SPEED', c: 'm' }); }
        if (tu.cnt === 1 && P.v <= VBRAKE + 0.15) { tu.cnt = 2; }
        break;
      case 'whip': tu.cnt = tu.whips; break;
      case 'smash': case 'big': case 'wash': case 'ram': {
        tu.cnt = L.goal === 'smash' ? tu.kills : L.goal === 'big' ? tu.big : L.goal === 'ram' ? tu.ram : tu.wash;
        const alive = S.en.filter(e => !e.dead).length, want = L.goal === 'smash' ? 2 : 3;
        if (alive < want && tu.wave % 45 === 0) this.enemy(L.goal === 'ram' ? 'torch' : L.goal === 'wash' && (tu.wave / 45) % 2 ? 'torch' : 'spike', {});
        break;
      }
      case 'traffic': {   // cars come down the oncoming lane; one that gets by untouched counts
        for (const o of S.obj) if (o.k === 'civ' && !o.hit && !o.past && o.d < P.d - 70) { o.past = 1; tu.cnt++; Chip.sfx('tick'); S.pops.push({ x: P.x, d: P.d + 30, t: 40, n: 'CLEAR ' + tu.cnt, c: 'm' }); }
        if (tu.wave % 100 === 30 && S.obj.filter(o => o.k === 'civ').length < 2) this.put([0, 'civ', {}]);
        break;
      }
      case 'hitch':
        if (S.tr.length > tu.tr0) tu.cnt = 1;
        else if (!S.obj.some(o => o.k === 'depot' && !o.used && o.d > P.d - 40)) { const d = Math.max(tu.next, P.d + 220), r = SC.roadAt(def, d), side = (tu.wave >> 8) & 1 ? -1 : 1; S.obj.push({ k: 'depot', cargo: ['magnet', 'tnt'][(tu.wave >> 8) & 1], x: r.cx + side * (r.hw + 2), d, side }); tu.next = d + 300; }
        break;
    }
    if (tu.cnt >= L.n) { tu.ok = 1; tu.okT = 0; Chip.sfx('oneup'); S.pops.push({ x: P.x, d: P.d + 44, t: 70, n: 'OK!', c: 'm' }); if (this.onTut) this.onTut(); }
  },
  stepTutClear() {
    const S = this.S; S.frame++;
    this.stepRig(S, { l: 0, r: 0, u: 1, d: 0, a: 0, b: 0 }, this.def()); this.stepFx(); this.stepObjects(false);
    for (const e of S.en) this.stepEnemy(e, false);
    if (S.t > 300 || (S.t > 120 && (IN.p('a') || IN.p('st')))) this.endTutorial(true);
  },
  endTutorial(done) {
    const r = BB.load(); if (done) { r.tut = r.tut || {}; r.tut[RECKEY] = 1; BB.save(r); }
    this.S = { mode: 'select', t: 0, frame: 0, sel: 1 }; Chip.play('title');
    if (this.onTut) this.onTut();
  },
  tutInfo() { const S = this.S; return S && S.tut ? { key: TUT[S.tut.i].key, n: S.tut.i + 1, of: TUT.length, ok: !!S.tut.ok } : null; },
  tutLines() {
    const S = this.S; if (!S || !S.tut || !this.tutStr) return null;
    const keys = this.tutKeys ? this.tutKeys() : { J: 'Z', F: 'X' }, sub = s => s.replace(/\{J\}/g, keys.J).replace(/\{F\}/g, keys.F);
    if (this.ja()) { const fw = c => String.fromCharCode(c.charCodeAt(0) + 0xfee0); return { ja: 1, l: JA.tut[S.tut.i].map(l => l.replace(/\{J\}/g, fw(keys.J)).replace(/\{F\}/g, fw(keys.F))) }; }
    const raw = sub(this.tutStr(TUT[S.tut.i].key)), s = raw.replace(/[‘’]/g, "'").toUpperCase();
    // letters the arcade font lacks (hangul, hanzi, devanagari, arabic) or too long: the hall's dot letters (js/tutfont.js)
    for (const ch of s) if (ch !== ' ' && !BB.FONT[ch]) return BB.TF.lines(raw, 216);
    const out = []; let cur = '';
    for (const w of s.split(' ')) { if ((cur + ' ' + w).trim().length > 27 && cur) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
    if (cur) out.push(cur);
    return out.length > 4 ? BB.TF.lines(raw, 216) : { ja: 0, l: out };
  },
  // the lesson's line in a road-sign box under the HUD, yellow once it is done
  drawTutCap() {
    const S = this.S, tu = S.tut, TL = this.tutLines(); if (!TL) return;
    const ja = TL.ja, lh = ja || TL.u ? 18 : 10, h = TL.l.length * lh + 8, y = OY + 4, c = tu.ok ? 'm' : '7';
    D.rect(4, y, SW - 8, h, '0'); D.frame(4, y, SW - 8, h, tu.ok ? 'm' : 'h'); D.frame(5, y + 1, SW - 10, h - 2, '1');
    TL.l.forEach((s, i) => TL.u ? BB.TF.text(s, 120, y + 4 + i * lh, c, { a: 'c' }) : ja ? this.jtext(s, 120, y + 4 + i * lh, c, { a: 'c' }) : D.text(s, 120, y + 5 + i * lh, c, { a: 'c' }));
  },
  // the HUD of the training: the lesson's number and a row of lights
  drawTutHud() {
    const S = this.S, tu = S.tut, L = TUT[tu.i];
    D.text('LESSON ' + (tu.i + 1) + '/' + TUT.length, 236, 4, '7', { a: 'r' });
    for (let k = 0; k < TUT.length; k++) D.rect(76 + k * 8, 5, 6, 5, k < tu.i || (k === tu.i && tu.ok) ? 'm' : k === tu.i ? ((S.frame >> 4) & 1 ? 'h' : '2') : '2');
    if (L.n > 1 && !tu.ok) D.text(Math.min(tu.cnt, L.n) + '/' + L.n, 120, PB - 24, 'l', { a: 'c' });
  },
  drawTutClear() {
    const S = this.S, y = 132;
    if (S.t < 20) return;
    BBCard.dith(0, y - 10, SW, 50, '0', 12); D.rect(0, y - 10, SW, 1, 'm'); D.rect(0, y + 39, SW, 1, 'm');
    D.text('TRAINING CLEAR!', 120, y, 'm', { a: 'c', s: 1 });
    if (S.t > 70) D.text('NOW PICK A MODE!', 120, y + 18, '7', { a: 'c' });
  },
  ja() { return this.lang === 'ja' && window.ConvoyJP; },
  jw(str) { let w = 0; for (const ch of str) w += ch.charCodeAt(0) < 128 ? 8 : 16; return w; },
  jtext(str, x, y, c, o) {
    o = o || {}; const w = this.jw(str), g = D.g; let x0 = Math.round(o.a === 'c' ? x - w / 2 : x);
    for (const ch of str) {
      const half = ch.charCodeAt(0) < 128, hx = window.ConvoyJP.g[ch];   // ASCII (digits, key letters): half-width glyphs at the kana's height (こあ2 2026-12-13「矢印・Zなどの大きさを揃える」)
      if (half && !hx) { D.text(ch, x0, y + 4, c); x0 += 8; continue; }
      if (hx) for (const [col, dx, dy] of [['0', 1, 1], [c, 0, 0]]) {
        g.fillStyle = BB.PAL[col];
        for (let r = 0; r < 16; r++) { const bits = parseInt(hx.substr(r * 4, 4), 16); if (bits) for (let b = 0; b < 16; b++) if (bits & (0x8000 >> b)) g.fillRect(x0 + b + dx, y + r + dy, 1, 1); }
      }
      x0 += (half ? 8 : 16);
    }
  },
  // the story in Japanese: the lines type out under the picture
  jaStory(S, pages, t) {
    const pi = Math.min(S.sp, pages.length - 1), jl = (S.mode === 'opening' ? JA.op : JA.ed)[pi]; let shown = Math.floor(t * 0.4);
    jl.forEach((l, i) => { const s = Array.from(l).slice(0, Math.max(0, shown)).join(''); shown -= Array.from(l).length; this.jtext(s, 120 - Math.min(116, this.jw(l) / 2), 222 + i * 22, i === 2 && S.mode === 'opening' ? 'm' : '7'); });
  },
};
window.ConvoyGame = G;
BB.add(G);
})();
