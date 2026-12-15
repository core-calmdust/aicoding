/* SNOWBALL FRONT — the game (BITBOX, YOKO 640×480, the pseudo-3D gun cabinet). claude/bitbox-snow-spec.md.
   Mitten holds the trench in front of her village; the Snowman Army comes over the snowfield. Aim (the lever, the
   mouse, or a tap on the screen), throw (A — hold it to pack a big one), and duck behind the snow wall (B) to dodge and
   to make more snowballs. She walks along the trench under her aim, so where she stands is which part of the wall
   covers her — and the wall wears away where it is hit. Waves, an advance to the next wall, … a boss. Five fronts.
   Modes: title → (demo) → cast → BEST 10 (attract), select, opening, intro, play, dying, continue, gameover, entry,
   clear, ending, and the tutorial's lessons (play with S.tut). */
(function () {
'use strict';
const { D, IN } = BB, rng = BB.rng;
const P = window.SnowPix, SC = window.SnowScene, V = SC.V, ST = window.SnowStages, STAGES = ST.STAGES;
const W = 640, H = 480, RECKEY = 'snow';
const WALL_Y = 392, SEG = 8, SEGW = W / SEG, WALL_HP = 4;
const PX0 = 64, PX1 = 576, FEET = 506;            // Mitten walks the trench between PX0 and PX1; her feet below the screen
const AMMO = 8, PACK = 7;                        // snowballs carried, frames to pack one more
// the fronts' climb (claude/bitbox-snow-spec.md §4): the pace (rank), how many snowmen may wind up at once, how wide they throw
const FRONT_PACE = [0.7, 0.82, 0.92, 1, 1.06], FRONT_CAP = [2, 3, 4, 9, 9], FRONT_SPREAD = [1.5, 1.15, 0.95, 0.8, 0.8];
const CHARGE = 34;                               // frames of A held for a big one
const THROW_T = 13;                              // frames a snowball flies to the aim
const HEARTS0 = 2;                               // hearts = the DIP LIVES + this (3 lives → 5 hearts)
const PTS = { P: 100, G: 300, S: 200, M: 500, A: 200, R: 800, N: 400, ball: 50, shield: 100, umbrella: 300 };
const HP = { P: 1, G: 1, S: 1, M: 3, A: 1, R: 6, N: 2 };
const SPR = { P: 'trooper', G: 'guard', S: 'sled', M: 'mortar', A: 'para', R: 'rollball', N: 'sniper', B: 'bunny', I: 'balloon' };
const HT = { P: 3.2, G: 3.3, S: 2.4, M: 3.0, A: 6.2, R: 3.4, N: 3.3, B: 1.4, I: 3.2 };   // world height of each sprite
const ITEMS = ['COCOA', 'ICE BALLS', 'TRIPLE', 'BUCKET', 'SNOW CANNON', 'AVALANCHE'];

/* ---------------- the gun: mouse and touch aim straight at the screen ---------------- */
// (the lever moves the aim too). The pointer is read off the cabinet's screen (#scr), A is pressed through BB.IN with a
// bit of its own (16), so pause, the demo and the menus all see it as the A button.
const GUN = { x: 320, y: 260, live: false, held0: null, touch: false };
function scrPos(e) {
  const el = document.getElementById('scr'); if (!el) return null;
  const r = el.getBoundingClientRect(); if (!r.width) return null;
  let x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  if (document.body.classList.contains('rot')) { const t = x; x = y; y = 1 - t; }
  if (x < 0 || y < 0 || x > 1 || y > 1) return null;
  return [x * W, y * H];
}
function gunOn() { const g = BB.GAMES.find(q => q.id === 'snow'); return g && window.BBX && BBX.game === g && g.S && g.S.mode === 'play' && !g.S.tutPause; }
addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const p = scrPos(e); if (!p) return; GUN.x = p[0]; GUN.y = p[1]; GUN.live = true; GUN.touch = false; }, { passive: true });
addEventListener('pointerdown', e => {
  if (!gunOn()) return; const p = scrPos(e); if (!p) return;
  const t = e.target; if (t && t.closest && t.closest('#pad button, #pad .pb, #ov, header, .pbB, .pbA, #dpad')) return;
  GUN.x = p[0]; GUN.y = p[1]; GUN.live = true; GUN.touch = e.pointerType !== 'mouse';
  if (e.button === 2) { IN.down('b', 16); return; }
  IN.down('a', 16);
}, true);
addEventListener('pointerup', e => { IN.up('a', 16); IN.up('b', 16); });
addEventListener('pointercancel', () => { IN.up('a', 16); IN.up('b', 16); });
addEventListener('contextmenu', e => { if (gunOn() && scrPos(e)) e.preventDefault(); });

/* ---------------- little helpers ---------------- */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
// text in the arcade font at twice the size (the 640×480 screen): s 1 → 14-dot letters
const T2 = (s, x, y, c, o) => D.text(s, x, y, c, Object.assign({ s: 2 }, o));
const T1 = (s, x, y, c, o) => D.text(s, x, y, c, o);

const G = {
  id: 'snow', name: 'SNOWBALL FRONT', screen: 'yoko', w: W, h: H, color: '#7ec8ff', glow: 0.55,
  music: window.SnowMusic,
  get cab() { return window.SNOW_CAB || null; },
  resumeSong(S) { return S.boss ? 'boss' : STAGES[S.stage].music; },
  saveLabel(S) { return 'FRONT ' + (S.stage + 1) + ' ' + STAGES[S.stage].name; },
  padLabels: { a: 'snThrow', b: 'snDuck' },
  howKeys(touch) {
    return touch ? [['👆', 'snTap'], ['A', 'snThrow2'], ['B', 'snDuck2'], ['✚', 'snAim']]
      : [['🖱', 'snMouse'], ['← → ↑ ↓', 'snAim'], ['Z / Space', 'snThrow2'], ['X / Shift', 'snDuck2']];
  },
  i18n: window.SnowI18n,
  noPause: ['entry', 'select', 'continue', 'opening', 'ending'],
  noPauseMenu: ['gameover', 'entry', 'clear', 'dying'],
  S: null, L: null,
  boot() { this.S = this.attractState(); },
  attractState() { return { mode: 'title', t: 0 }; },
  def() { return STAGES[this.S.stage]; },
  boardKey(gm) { return gm === 'arcade' ? RECKEY + '-arcade' : gm === 'easy' ? RECKEY + '-easy' : RECKEY; },
  scores(gm) {
    if (gm == null) gm = this.S && this.S.gm || 'normal';
    const r = BB.load();
    return (r.scores && r.scores[this.boardKey(gm)]) || [['MIT', 80000], ['GEN', 60000], ['BIG', 45000], ['SGT', 35000], ['ICE', 25000], ['SLD', 18000], ['POM', 12000], ['CAR', 8000], ['BIT', 5000], ['BOX', 3000]].map(([n, s]) => ({ n, s }));
  },
  hi(gm) { return this.scores(gm)[0].s; },
  contStock() { const r = BB.load(), n = (r.plays && r.plays[RECKEY]) || 0; return Math.min(3, 2 + Math.floor(n / 4)); },
  selectMode() { const r = BB.load(), g = r.gm && r.gm[RECKEY]; this.S = { mode: 'select', t: 0, sel: g === 'arcade' ? 2 : g === 'easy' ? 0 : 1 }; },

  /* ---------------- a new run ---------------- */
  // the DEBUG MENU (js/debug.js, F3 in a build still being made): any stage; the ending
  dbg: {
    stages() { return STAGES.map(s => s.name); }, hold: { lives: 'hearts' }, invOf(S) { return S; },
    jump(i) { const S = this.S; S.tut = null; S.stage = i; this.loadStage(true); },
    extra: [{ l: 'ENDING', run(o) { this.newGame(o.mode); const S = this.S; S.stage = STAGES.length - 1; this.loadStage(true); S.mode = 'ending'; S.t = 0; Chip.stop(); Chip.play('ending'); } }],
  },
  newGame(gm) {
    gm = ['easy', 'arcade'].includes(gm) ? gm : 'normal';
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    this.S = { mode: 'opening', t: 0, stage: 0, score: 0, lives: 3, nextLife: 50000, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm,
      cont: gm === 'arcade' ? 0 : gm === 'easy' ? 3 : this.contStock(), conts: 0, frame: 0 };
    BB.dipRun(this.S, this.id);
    this.S.hearts = this.S.lv0 + HEARTS0 + (gm === 'easy' ? 2 : 0);
    this.S.lives = this.S.hearts;
    this.loadStage(true); this.S.mode = 'opening'; this.S.t = 0; Chip.stop(); Chip.play('story');
  },
  // a front from its start (fresh) — props, the first wave
  loadStage(fresh) {
    const S = this.S, def = this.def();
    this.T = SC.theme(def.theme); V.HY = this.T.hy;
    this.props = ST.props(def, 1000 + S.stage * 77);
    Object.assign(S, { beat: 0, bt: 0, si: 0, acts: [], shots: [], eshots: [], fx: [], pops: [], drops: [], camX: 0, camZ: 0, px: 320, cx: 320, cy: 250, ammo: AMMO,
      duck: false, packT: 0, chg: 0, hurt: 0, inv: 0, shake: 0, wall: Array(SEG).fill(WALL_HP), wallY: 0, chain: 0, best: 0, hits: 0, throws: 0, dmg: 0, items: {}, boss: null, adv: null, white: 0,
      splat: [], lock: 0, nextId: 1, stageF: S.frame, flash: 0, wind: def.wind ? 1 : 0, gust: 0, kills: 0 });
    S.mode = 'intro'; S.t = 0;
    this.warm();
  },
  // paint this front's actors at every size before it starts (no painting mid-fight)
  warm() {
    const def = this.def(), used = new Set(['trooper']);
    for (const b of def.beats) if (b.wave) for (const s of b.wave) used.add(SPR[s[1]]);
    const fr = { trooper: [0, 1, 2, 3, 4, 5], guard: [0, 1, 2, 3], sled: [0, 1, 2], mortar: [0, 1, 2], para: [0, 1, 2], rollball: [0, 1, 2, 3], sniper: [0, 1, 2], bunny: [0, 1], balloon: [0, 1] };
    for (const n of used) if (fr[n]) P.warm(n, fr[n], 6, 220, 0);
    P.warm('ball', [0], 4, 40); P.warm('bigball', [0, 1], 6, 90);
  },
  // the pace: the DIP rank, the round, EASY, and the front — the fronts climb (こあ 2026-12-15「難易度が1面から高すぎる」):
  // FRONT 1 at 0.7 of the old pace (slower marches and waits, longer flights, wider spawns), up to 1.06 on FRONT 5
  rank(k) { const S = this.S; return BB.rk(S, k) * (1 + (S.round || 0) * 0.1) * (S.gm === 'easy' ? 0.82 : 1) * (FRONT_PACE[S.stage] || 1); },

  /* ---------------- scoring ---------------- */
  pop(x, y, n, c, t) { this.S.pops.push({ x, y, n: String(n), c: c || '7', t: t || 46 }); },
  addScore(n, x, y, c) {
    const S = this.S; S.score += n;
    if (S.score >= S.nextLife * BB.ext(S)) { S.hearts = Math.min(9, S.hearts + 1); S.lives = S.hearts; S.nextLife += S.nextLife < 150000 ? 100000 : 150000; Chip.sfx('oneup'); this.pop(S.px, 300, '1UP!', 'g', 80); }
    if (x != null) this.pop(x, y, n, c);
  },
  chainMul() { return 1 + Math.min(4, Math.floor(this.S.chain / 5)); },

  /* ---------------- the step ---------------- */
  step() {
    const S = this.S; S.t++;
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores') return this.stepAttract();
    if (S.mode === 'entry') return this.stepEntry();
    if (S.mode === 'select') return this.stepSelect();
    if (S.mode === 'continue') return this.stepContinue();
    if (S.mode === 'gameover') { if (S.t > 420 || (S.t > 60 && (IN.p('a') || IN.p('st')))) this.afterGame(); return; }
    if (S.mode === 'ending') return this.stepEnding();
    if (S.mode === 'opening') return this.stepOpening();
    S.frame++;
    if (S.mode === 'intro') { if (S.t === 1) Chip.play('start'); this.stepView(); this.stepFx(); if (S.t > 170 || (S.t > 40 && S.tut)) { S.mode = 'play'; S.t = 0; if (!S.tut) Chip.play(this.def().music); } return; }
    if (S.mode === 'clear') return this.stepClear();
    if (S.mode === 'dying') return this.stepDying();
    this.stepPlay();
  },

  stepPlay() {
    const S = this.S;
    if (S.stop > 0) { S.stop--; return; }       // the hit-stop on a big hit
    this.stepInput();
    this.stepBeat();
    this.stepActors();
    if (S.boss && window.SnowBosses) SnowBosses.step(this, S.boss);
    this.stepShots();
    this.stepEShots();
    this.stepFx();
    this.stepView();
    if (S.tut) this.stepTut();
    for (const k in S.items) if (S.items[k] > 0 && (k === 'cannon')) { S.items[k]--; if (!S.items[k]) delete S.items[k]; }
  },
  stepView() {
    const S = this.S;
    S.camX = lerp(S.camX, (S.px - 320) / 140, 0.06);
    if (S.shake > 0) S.shake--;
    if (S.flash > 0) S.flash--;
    if (S.adv) {
      const a = S.adv; a.t++; const k = ease(clamp(a.t / a.len, 0, 1));
      S.camZ = a.z0 + (a.z1 - a.z0) * k;
      S.wallY = a.t < 24 ? a.t * 5 : a.t > a.len - 24 ? Math.max(0, (a.len - a.t) * 5) : 120;
      if (a.t === a.len - 20) { S.wall = Array(SEG).fill(WALL_HP); Chip.sfx('wallup'); }
      if (a.t >= a.len) { S.adv = null; S.wallY = 0; S.beat++; S.bt = 0; S.si = 0; }
    }
    if (this.def().wind) S.gust = Math.sin(S.frame / 170) * 0.6 + Math.sin(S.frame / 53) * 0.25;
    // splats on the lens slide down and melt
    for (const s of S.splat) { s.t++; s.y += s.t > 60 ? 0.6 : 0.05; }
    S.splat = S.splat.filter(s => s.t < 150);
  },

  /* ---------------- Mitten: aim, throw, duck ---------------- */
  stepInput() {
    const S = this.S, demo = IN.held !== GUN.held0 && GUN.held0 != null;
    // the aim: the lever moves it (gathering speed); a live mouse or a tap puts it there
    // (こあ 2026-12-15「ゲームパッドだとだいぶ厳しい」): a pad's stick moves it by how far it is pushed (either stick), the
    // lever and the keys gather speed; off the mouse, the sight is helped — it slows over a target, is drawn to a near one,
    // settles on it when let go, and a ball thrown just off one goes to it (aimHelp, throwBall)
    const st = demo ? null : this.padStick();
    const lx = st ? 0 : (IN.h('r') ? 1 : 0) - (IN.h('l') ? 1 : 0), ly = st ? 0 : (IN.h('d') ? 1 : 0) - (IN.h('u') ? 1 : 0);
    const live = !demo && GUN.live; this.mouseAim = live && !(st || lx || ly);
    const help = (st || lx || ly || !live) ? this.aimHelp() : null, slow = help && help.over ? 0.5 : 1;
    if (st) {
      const m = Math.hypot(st[0], st[1]), k = clamp((m - 0.16) / 0.8, 0, 1), v = (0.8 + 11.5 * Math.pow(k, 1.8)) * slow;
      S.cx += st[0] / m * v; S.cy += st[1] / m * v; S.aimV = 3; GUN.live = false;
      if (help && help.d < help.r) { S.cx = lerp(S.cx, help.x, 0.07); S.cy = lerp(S.cy, help.y, 0.07); }
    } else if (lx || ly) {
      S.aimV = Math.min(10, (S.aimV || 3.5) + 0.5);
      const v = S.aimV * slow * (lx && ly ? 0.75 : 1); S.cx += lx * v; S.cy += ly * v; if (!demo) GUN.live = false;
      if (help && help.d < help.r) { S.cx = lerp(S.cx, help.x, 0.05); S.cy = lerp(S.cy, help.y, 0.05); }
    } else {
      S.aimV = 3.5;
      if (live) { S.cx = lerp(S.cx, GUN.x, 0.6); S.cy = lerp(S.cy, GUN.y, 0.6); }
      else if (help && help.d < help.r * 0.8) { S.cx = lerp(S.cx, help.x, 0.16); S.cy = lerp(S.cy, help.y, 0.16); }
    }
    S.cx = clamp(S.cx, 12, W - 12); S.cy = clamp(S.cy, 40, 466);
    const hurt = S.hurt > 0;
    if (hurt) S.hurt--;
    if (S.inv > 0) S.inv--;
    // duck (B held): behind the wall, packing snowballs; a full hand mends the wall in front of her instead
    const wasDuck = S.duck;
    S.duck = !hurt && IN.h('b') && !S.adv;
    if (S.duck && !wasDuck) Chip.sfx('duck');
    if (S.duck) {
      S.packT++;
      if (S.ammo < AMMO) { if (S.packT % PACK === 0) { S.ammo++; Chip.sfx(S.ammo === AMMO ? 'packed' : 'pack'); } }
      else if (S.packT % 40 === 0) { const sg = this.seg(S.px); if (S.wall[sg] < WALL_HP) { S.wall[sg]++; Chip.sfx('mend'); this.puff(S.px, WALL_Y - 4, 5); } }
      S.chg = 0;
    } else S.packT = 0;
    // walk the trench under the aim (slowly while packing a big one, not at all ducked)
    if (!S.duck && !hurt && !S.adv) {
      const want = clamp(S.cx, PX0, PX1), sp = S.chg > 8 ? 1.6 : 4.4, d = want - S.px;
      const mv = Math.abs(d) < 3 ? 0 : Math.sign(d) * Math.min(sp, Math.abs(d) * 0.18 + 1);
      S.px += mv; S.walk = mv ? (S.walk || 0) + Math.abs(mv) : 0;
    }
    if (S.adv) return;
    // throw: A pressed throws at once; held, it packs a big one (released when ready); the cannon throws while held
    if (S.throwT > 0) S.throwT--;
    if (S.duck || hurt) return;
    if (S.items.cannon) { if (IN.h('a') && S.frame % 6 === 0) this.throwBall(false, true); return; }
    if (IN.p('a')) { S.chg = 1; this.throwBall(false); }
    else if (IN.h('a') && S.chg > 0) { S.chg++; if (S.chg === CHARGE) Chip.sfx('charged'); }
    if (IN.r('a') && S.chg >= CHARGE) this.throwBall(true);
    if (!IN.h('a')) S.chg = 0;
  },
  seg(x) { return clamp(Math.floor(x / SEGW), 0, SEG - 1); },
  // a pad's stick for the sight: the left (or the right, whichever is pushed further), past its dead zone
  padStick() {
    const a = IN.stick1, b = IN.stick2;
    if (a && b) return Math.hypot(a[0], a[1]) >= Math.hypot(b[0], b[1]) ? a : b;
    return a || b || null;
  },
  // the aim's help off the mouse: the target nearest the sight (a snowman's middle, a ball in flight, the boss under it),
  // how far it is, the reach of its pull (r) and whether the sight is over it now (over)
  aimHelp() {
    const S = this.S; let best = null;
    const take = (x, y, r, over) => { const d = Math.hypot(x - S.cx, y - S.cy); if (over || d < r) { if (!best || (over && !best.over) || (over === best.over && d < best.d)) best = { x, y, d, r, over }; } };
    for (const a of S.acts) {
      if (a.dead || a.st === 'die' || a.k === 'B') continue;
      const b = this.box(a); if (!b) continue;
      const w = b.x1 - b.x0, x = (b.x0 + b.x1) / 2, y = b.y0 * 0.45 + b.y1 * 0.55;
      take(x, y, 30 + w * 0.6, S.cx >= b.x0 && S.cx <= b.x1 && S.cy >= b.y0 && S.cy <= b.y1);
    }
    for (const e of S.eshots) { if (e.dead || e.T - e.t < THROW_T) continue; const p = this.eshotScr(e); take(p.x, p.y, 34 + p.r, Math.hypot(p.x - S.cx, p.y - S.cy) < Math.max(14, p.r + 8)); }
    if (!best && S.boss && window.SnowBosses && SnowBosses.hitTest(this, S.boss, S.cx, S.cy)) best = { x: S.cx, y: S.cy, d: 0, r: 0, over: true };
    return best;
  },
  throwBall(big, free) {
    const S = this.S;
    if (!free) {
      if (S.ammo <= 0) { if (!S.dryT || S.frame - S.dryT > 20) { Chip.sfx('dry'); S.dryT = S.frame; this.pop(S.px, 330, 'DUCK!  B', 'x', 40); } return; }
      if (big && S.ammo < 2) big = false;
      S.ammo -= big ? 2 : 1;
    }
    S.throwT = 12; S.throws++;
    const ice = !!S.items.ice && !big, aims = S.items.triple && !big ? [-34, 0, 34] : [0];
    if (ice) { S.items.ice--; if (!S.items.ice) delete S.items.ice; }
    if (S.items.triple && !big) { S.items.triple--; if (!S.items.triple) delete S.items.triple; }
    // off the mouse, a ball thrown just beside a target goes to it
    let ax = S.cx, ay = S.cy;
    if (!this.mouseAim) { const h = this.aimHelp(); if (h && !h.over && h.d < Math.min(36, h.r)) { ax = h.x; ay = h.y; } }
    for (const dx of aims) S.shots.push({ x0: S.px + 34, y0: S.duck ? 420 : 344, tx: clamp(ax + dx, 0, W), ty: ay + Math.abs(dx) * 0.2, t: 0, T: big ? THROW_T + 4 : THROW_T, big, ice, main: dx === 0 });
    Chip.sfx(big ? 'bigthrow' : 'throw');
  },
  // the player's snowballs land: the nearest thing under the aim is hit
  stepShots() {
    const S = this.S;
    for (const s of S.shots) {
      s.t++;
      if (s.t < s.T) continue;
      s.done = true;
      const hit = this.hitAt(s.tx, s.ty, s.big ? 3 : s.ice ? 2 : 1, s);
      if (s.main) { if (hit) { S.chain++; S.best = Math.max(S.best, S.chain); S.hits++; } else if (S.chain) { S.chain = 0; } }
      if (!hit) this.splatAt(s.tx, s.ty, s.big);
      if (s.big) this.splash(s.tx, s.ty);
    }
    S.shots = S.shots.filter(s => !s.done);
  },
  // what is under the point (screen x, y): an enemy ball in flight first if near, then the nearest actor / boss part
  hitAt(x, y, dmg, s) {
    const S = this.S;
    let best = null, bz = 1e9;
    for (const e of S.eshots) { if (e.dead) continue; const p = this.eshotScr(e), r = Math.max(14, p.r + 8); if ((x - p.x) ** 2 + (y - p.y) ** 2 < r * r && p.z < bz) { best = { e }; bz = p.z; } }
    for (const a of S.acts) {
      if (a.dead || a.st === 'die') continue;
      const b = this.box(a); if (!b) continue;
      if (x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1 && a.z < bz) { best = { a, b }; bz = a.z; }
    }
    if (S.boss && window.SnowBosses) { const h = SnowBosses.hitTest(this, S.boss, x, y); if (h && h.z < bz) { best = { boss: h }; bz = h.z; } }
    if (!best) return false;
    if (best.e) { best.e.dead = true; const p = this.eshotScr(best.e); this.puff(p.x, p.y, 8, p.r); this.addScore(PTS.ball * this.chainMul(), p.x, p.y - 10, 'x'); Chip.sfx('intercept'); if (best.e.big) this.addScore(200, p.x, p.y - 24, 'm'); return true; }
    if (best.boss) { SnowBosses.damage(this, S.boss, best.boss, dmg, x, y); return true; }
    this.hitActor(best.a, dmg, x, y, s);
    return true;
  },
  // a big ball bursts: everything near the point takes a hit too
  splash(x, y) {
    const S = this.S; S.shake = 8; Chip.sfx('burst');
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; S.fx.push({ k: 'chunk', x, y, vx: Math.cos(a) * (3 + (i % 3)), vy: Math.sin(a) * (3 + (i % 3)) - 2, t: 30, r: 3 + (i % 3) }); }
    for (const a of S.acts) { if (a.dead || a.st === 'die') continue; const b = this.box(a); if (!b) continue; const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2; if (Math.hypot(cx - x, cy - y) < 70 + (b.x1 - b.x0) * 0.3) this.hitActor(a, 2, cx, cy, { big: true, splash: true }); }
    for (const e of S.eshots) { if (e.dead) continue; const p = this.eshotScr(e); if (Math.hypot(p.x - x, p.y - y) < 70) { e.dead = true; this.puff(p.x, p.y, 6, p.r); this.addScore(PTS.ball, p.x, p.y - 10, 'x'); } }
  },

  /* ---------------- the beats: waves, advances, the boss ---------------- */
  stepBeat() {
    const S = this.S, def = this.def(), b = def.beats[S.beat]; if (!b || S.adv) return;
    S.bt++;
    if (b.wave) {
      while (S.si < b.wave.length && b.wave[S.si][0] * this.paceW() <= S.bt) { this.spawn(b.wave[S.si]); S.si++; }
      if (S.si >= b.wave.length && !S.acts.some(a => !a.dead && a.k !== 'B' && a.k !== 'I') && !S.eshots.length) {
        if (!S.clearT) S.clearT = 1; else if (++S.clearT > 50) { S.clearT = 0; S.beat++; S.bt = 0; S.si = 0; }
      }
    } else if (b.adv) {
      if (S.bt === 1) { S.adv = { t: 0, len: 150, z0: S.camZ, z1: S.camZ + b.adv }; Chip.sfx('advance'); this.pop(320, 200, 'ADVANCE!', 'm', 90); S.acts = S.acts.filter(a => a.k === 'B' || a.k === 'I'); }
    } else if (b.boss) {
      if (S.bt === 1 && window.SnowBosses) { S.boss = SnowBosses.make(this, b.boss); Chip.play('boss'); }
    }
  },
  paceW() { return 1 / this.rank(0.06); },
  spawn(sp) {
    const S = this.S, [, k, x, z, o] = sp, opt = o || {};
    const a = { id: S.nextId++, k, x, z, y: 0, hp: HP[k] || 1, st: 'in', t: 0, f: 0, v: opt.v || 0, opt, vx: 0 };
    if (k === 'P' && a.v === 1) a.hp = 2;
    if (k === 'P' || k === 'G' || k === 'N') { a.zStop = (k === 'N' ? 18 : k === 'G' ? 6 : 3.5) + rng(S) * (k === 'N' ? 12 : 10); a.xGoal = x; if (opt.from) { a.x = opt.from === 'l' ? -12 : 12; a.xGoal = x * 0.3; } a.wait = 40 + rng(S) * 60; }
    if (k === 'G') a.shield = 3;
    if (k === 'A') { a.y = 9 + rng(S) * 2; a.st = 'fall'; a.v = (rng(S) * 3) | 0; }
    if (k === 'S') { a.ph = rng(S) * 6; }
    if (k === 'M') { a.st = 'set'; a.wait = 60 + rng(S) * 40; }
    if (k === 'R') { a.r = 1; }
    if (k === 'B') { a.x = x < 0 ? -10 : 10; a.dir = x < 0 ? 1 : -1; a.st = 'hop'; }
    if (k === 'I') { a.x = x < 0 ? -11 : 11; a.dir = x < 0 ? 1 : -1; a.y = 2.6; a.item = opt.item || 0; a.xEnd = -a.x; a.st = 'float'; }
    S.acts.push(a);
  },

  /* ---------------- the snowmen ---------------- */
  stepActors() {
    const S = this.S, sp = this.rank(0.07);
    for (const a of S.acts) {
      if (a.dead) continue;
      a.t++;
      if (a.hitT > 0) a.hitT--;
      if (a.st === 'die') { a.z += 0.25; a.y += a.vy; a.vy -= 0.05; a.x += a.vx; if (a.t > 40) a.dead = true; continue; }
      const k = a.k;
      if (k === 'P' || k === 'G' || k === 'N') this.stepTrooper(a, sp);
      else if (k === 'S') this.stepSled(a, sp);
      else if (k === 'M') this.stepMortar(a, sp);
      else if (k === 'A') this.stepPara(a, sp);
      else if (k === 'R') this.stepRoller(a, sp);
      else if (k === 'B') { a.x += a.dir * 0.09; a.f = (a.t >> 4) & 1; a.y = a.f ? Math.abs(Math.sin(a.t / 16 * Math.PI)) * 0.5 : 0; if (Math.abs(a.x) > 12) { a.dead = true; if (!a.hurt) { this.addScore(2000, 320, 220, 'g'); this.pop(320, 240, 'BUNNY SAFE!', 'g', 70); Chip.sfx('bunny'); } } }
      else if (k === 'I') { a.x += a.dir * 0.05; a.f = (a.t >> 5) & 1; a.y = 2.6 + Math.sin(a.t / 40) * 0.3; if (Math.abs(a.x) > 12 && a.t > 60) a.dead = true; }
    }
    S.acts = S.acts.filter(a => !a.dead);
  },
  stepTrooper(a, sp) {
    const S = this.S;
    if (a.st === 'in') {
      // the march: a steady pace on the screen (far, a big step in depth; near, a small one)
      const v = (a.k === 'G' ? 0.7 : a.v === 2 ? 1.35 : 1) * sp * (0.03 + (a.z + 4) * 0.011);
      a.z -= v; a.x += clamp(a.xGoal - a.x, -0.06, 0.06);
      a.f = [0, 5, 0, 1][(a.t >> 3) & 3]; a.y = a.f === 5 ? 0.18 : 0;
      if (a.k === 'G') a.f = (a.t >> 4) & 1 ? 3 : 0;
      if (a.k === 'N') a.f = 0;
      if (a.z <= a.zStop) { a.st = 'wait'; a.t = 0; a.y = 0; }
      return;
    }
    if (a.st === 'wait') {
      a.f = a.k === 'G' ? 0 : a.k === 'N' ? 0 : 0;
      if (a.calm) return;   // the training's targets stand and wait
      if (a.t > a.wait / sp) {
        // only so many wind up at once (on the early fronts a few): the rest hold a moment longer
        let busy = 0; for (const o of S.acts) if (!o.dead && (o.st === 'aim' || o.st === 'throw')) busy++;
        if (busy >= (FRONT_CAP[S.stage] || 9)) { a.t -= 20 + ((rng(S) * 20) | 0); return; }
        a.st = 'aim'; a.t = 0;
        if (a.k === 'N') Chip.sfx('glint');
      }
      return;
    }
    if (a.st === 'aim') {
      const wind = a.k === 'N' ? 54 : a.k === 'G' ? 30 : a.v === 2 ? 18 : 28;
      a.f = a.k === 'G' ? 1 : a.k === 'N' ? 0 : 2;
      if (a.t >= wind / Math.sqrt(sp)) { a.st = 'throw'; a.t = 0; this.enemyThrow(a); }
      return;
    }
    if (a.st === 'throw') {
      a.f = a.k === 'G' ? 1 : a.k === 'N' ? 1 : 3;
      if (a.t > 14) {
        a.st = 'wait'; a.t = 0; a.wait = (a.k === 'N' ? 150 : a.k === 'G' ? 110 : 70) + rng(S) * 80;
        // step closer now and then
        if (a.z > 5 && rng(S) < 0.4) { a.st = 'in'; a.zStop = Math.max(3, a.z - 1.5 - rng(S) * 4); a.xGoal = clamp(a.x + (rng(S) - 0.5) * 5, -7, 7); }
      }
    }
  },
  stepSled(a, sp) {
    const S = this.S;
    a.z -= (0.06 + (a.z + 4) * 0.016) * sp; a.x += Math.cos(a.t / 30 + a.ph) * 0.05; a.f = (a.t >> 3) & 1;
    if (a.t % 40 === 1) Chip.sfx('swish');
    if (a.z < 0.6) {
      a.dead = true;
      const px = this.scrX(a.x, 0), sg = this.seg(px);
      S.wall[sg] = Math.max(0, S.wall[sg] - 2); S.shake = 10; Chip.sfx('crash');
      this.puff(px, WALL_Y, 16, 14);
      if (Math.abs(px - S.px) < 70 && !(S.duck && S.wall[sg] > 0)) this.hurtMe();
    }
  },
  stepMortar(a, sp) {
    const S = this.S;
    if (a.st === 'set') { a.f = 0; if (a.t > a.wait / sp) { a.st = 'fire'; a.t = 0; } return; }
    if (a.st === 'fire') {
      a.f = a.t < 10 ? 0 : 1;
      if (a.t === 10) { Chip.sfx('mortar'); this.enemyThrow(a, true); }
      if (a.t > 40) { a.st = 'set'; a.t = 0; a.wait = 200 + rng(S) * 100; }
    }
  },
  stepPara(a, sp) {
    const S = this.S;
    if (a.st === 'fall') {
      a.y -= 0.035 * sp; a.x += Math.sin(a.t / 40) * 0.02; a.f = (a.t >> 5) & 1;
      if (a.y <= 0) { a.y = 0; a.k = 'P'; a.st = 'wait'; a.t = 0; a.zStop = a.z; a.xGoal = a.x; a.wait = 30; a.hp = 1; a.v = 0; }
    } else if (a.st === 'drop') { a.f = 2; a.vy = (a.vy || 0) - 0.03; a.y += a.vy; if (a.y <= 0) { a.dead = true; this.puff(this.scrX(a.x, a.z), V.gy(a.z), 10, 8); Chip.sfx('thud'); this.addScore(PTS.A * this.chainMul(), this.scrX(a.x, a.z), V.gy(a.z) - 30, '7'); S.kills++; } }
  },
  stepRoller(a, sp) {
    const S = this.S;
    a.z -= (0.025 + (a.z + 4) * 0.0075) * sp; a.f = (a.t >> 3) & 3; a.r = Math.min(1.9, 1 + (90 - a.z) / 90 * 0.9) * (0.55 + 0.45 * a.hp / HP.R);
    if (a.t % 30 === 1) Chip.sfx('rumble');
    if (a.z < 0.8) {
      a.dead = true;
      const px = this.scrX(a.x, 0), s0 = this.seg(px - 50), s1 = this.seg(px + 50);
      for (let i = s0; i <= s1; i++) S.wall[i] = Math.max(0, S.wall[i] - 3);
      S.shake = 18; Chip.sfx('crash'); this.puff(px, WALL_Y, 26, 20);
      if (Math.abs(px - S.px) < 110) this.hurtMe();
    }
  },
  // an enemy throws at Mitten: where she is (a little ahead of where she walks), lobbed (an icicle flies flat and fast)
  enemyThrow(a, big) {
    const S = this.S, lead = clamp((S.cx - S.px) * 0.25, -60, 60), tx = (S.px + lead - 320) / V.scale(0) + S.camX + (rng(S) - 0.5) * (big ? 0.8 : FRONT_SPREAD[S.stage] || 0.8);
    const ice = a.k === 'N', T = ice ? 26 : big ? 120 : Math.round((38 + a.z * 1.1) / Math.sqrt(this.rank(0.05)));
    const y0 = ice ? 2.6 : big ? 1.5 : 3.0;
    S.eshots.push({ x0: a.x + (big ? 0 : 0.6), z0: a.z, y0, tx, tz: -1.2, ty: 1.6, t: 0, T, arc: ice ? 0.4 : big ? 9 : 1.2 + a.z * 0.05, big: !!big, ice });
    if (!big) Chip.sfx(ice ? 'icicle' : 'ethrow');
  },
  eshotPos(e) { const u = e.t / e.T; return { x: lerp(e.x0, e.tx, u), z: lerp(e.z0, e.tz, u), y: lerp(e.y0, e.ty, u) + e.arc * 4 * u * (1 - u), u }; },
  eshotScr(e) { const p = this.eshotPos(e), z = Math.max(-3.4, p.z), s = V.scale(z); return { x: this.scrX(p.x, z), y: V.gy(z) - p.y * s, r: (e.big ? 0.9 : 0.32) * s, z, gy: V.gy(z), u: p.u }; },
  stepEShots() {
    const S = this.S;
    for (const e of S.eshots) {
      if (e.dead) continue;
      e.t++;
      if (S.wind) e.tx += S.gust * 0.012;
      if (e.t < e.T) continue;
      e.dead = true;
      // it lands at the wall: on the wall if she is ducked behind a standing part, else on her (or past her)
      // (a ball that comes at her meets the wall she is crouched behind, not the one beside it: こあ 2026-12-15 の調整)
      const p = this.eshotScr(e), near = Math.abs(p.x - S.px) < (e.big ? 64 : 40), sg = near ? this.seg(S.px) : this.seg(p.x);
      const cover = S.duck && S.wall[sg] > (e.big ? 1 : 0);
      if (near && !cover && S.inv <= 0) { this.hurtMe(p.x, p.y); continue; }
      S.wall[sg] = Math.max(0, S.wall[sg] - (e.big ? 2 : e.ice ? 0 : 1));
      if (e.big && S.wall[sg] <= 0 && near) this.hurtMe(p.x, p.y);
      this.puff(p.x, Math.min(p.y, WALL_Y + 6), e.big ? 20 : 9, e.big ? 16 : 7);
      Chip.sfx(e.ice ? 'shatter' : e.big ? 'crash' : 'splat');
      if (e.big) S.shake = 12;
    }
    S.eshots = S.eshots.filter(e => !e.dead);
  },
  hurtMe(x, y) {
    const S = this.S; if (S.inv > 0 || S.mode !== 'play') return;
    if (S.items.bucket) { delete S.items.bucket; S.inv = 60; Chip.sfx('clang'); this.pop(S.px, 300, 'BUCKET!', '8', 50); return; }
    S.hearts--; S.lives = S.hearts; S.dmg++; S.hurt = 40; S.inv = 100; S.shake = 16; S.chain = 0; S.flash = 6;
    S.splat.push({ x: x != null ? clamp(x, 80, 560) : S.px, y: y != null ? clamp(y, 120, 380) : 260, t: 0, r: 70 + (S.frame % 30), seed: S.frame });
    Chip.sfx('hurt');
    if (S.tut) { S.hearts = Math.max(1, S.hearts); S.lives = S.hearts; return; }
    if (S.hearts <= 0) { S.mode = 'dying'; S.t = 0; Chip.stop(); Chip.play('miss'); }
  },
  // a snowman is hit
  hitActor(a, dmg, x, y, s) {
    const S = this.S, mul = this.chainMul();
    if (s && s.big) a.bigHit = 1;
    if (a.k === 'B') { a.hurt = 1; a.st = 'die'; a.vy = 0.4; a.vx = 0; a.t = 0; this.addScore(-1000, x, y - 20, 'p'); this.pop(x, y - 40, 'OUCH!', 'p', 60); Chip.sfx('bunnyhit'); return; }
    if (a.k === 'I') { a.st = 'die'; a.dead = true; this.puff(x, y, 10, 10); Chip.sfx('pop'); this.giveItem(a.item, x, y); return; }
    // the guard's shield turns a plain ball (not while he throws, not a big one, not ice)
    if (a.k === 'G' && a.shield > 0 && a.f !== 1 && !(s && (s.big || s.ice))) {
      a.shield--; a.hitT = 8; Chip.sfx('ding'); this.puff(x, y, 5, 5);
      if (!a.shield) { this.addScore(PTS.shield * mul, x, y - 20, 'x'); Chip.sfx('crack'); }
      return;
    }
    if (a.k === 'G' && s && s.big) a.shield = 0;
    // the para's umbrella: hit high, it folds and he drops
    if (a.k === 'A' && a.st === 'fall') {
      const b = this.box(a);
      if (y < b.y0 + (b.y1 - b.y0) * 0.55) { a.st = 'drop'; a.vy = 0; Chip.sfx('pop'); this.addScore(PTS.umbrella * mul, x, y - 20, 'p'); this.puff(x, y, 8, 8); return; }
    }
    a.hp -= dmg; a.hitT = 10; S.stop = dmg >= 2 ? 3 : 1;
    this.puff(x, y, dmg > 1 ? 14 : 8, Math.max(4, (this.box(a).x1 - this.box(a).x0) * 0.12));
    if (a.hp > 0) { Chip.sfx('thump'); return; }
    a.st = 'die'; a.t = 0; a.vy = 0.12; a.vx = (x > this.scrX(a.x, a.z) ? -1 : 1) * 0.04;
    if (a.k === 'P') a.f = 4; else if (a.k === 'G') a.f = 2; else if (a.k === 'S') a.f = 2; else if (a.k === 'N') a.f = 2; else if (a.k === 'A') a.f = 2;
    S.kills++;
    const pts = PTS[a.k] * mul + (a.k === 'P' && a.v === 1 ? 200 : 0);
    this.addScore(pts, x, y - 26, mul > 1 ? 'm' : '7');
    if (mul > 1 && S.chain % 5 === 0) this.pop(x, y - 46, 'CHAIN x' + mul, 'x', 50);
    Chip.sfx(a.k === 'R' ? 'crash' : 'poof');
    if (a.k === 'R') { S.shake = 10; for (let i = 0; i < 24; i++) S.fx.push({ k: 'chunk', x, y, vx: (i % 8 - 3.5) * 1.6, vy: -3 - (i % 5), t: 40, r: 4 + (i % 4) }); }
    // a red officer sometimes drops cocoa
    if (a.k === 'P' && a.v === 1 && rng(S) < 0.35) this.giveItem(0, x, y);
  },
  giveItem(it, x, y) {
    const S = this.S; Chip.sfx('item');
    this.pop(x, y - 30, ITEMS[it] + '!', 'l', 70);
    S.drops.push({ it, x, y, t: 0 });
    if (it === 0) { S.hearts = Math.min(9, S.hearts + 1); S.lives = S.hearts; }
    else if (it === 1) S.items.ice = (S.items.ice || 0) + 12;
    else if (it === 2) S.items.triple = (S.items.triple || 0) + 12;
    else if (it === 3) S.items.bucket = 1;
    else if (it === 4) S.items.cannon = 480;
    else if (it === 5) { S.flash = 20; S.shake = 24; Chip.sfx('avalanche'); for (const a of S.acts) if (!a.dead && a.st !== 'die' && a.k !== 'B' && a.k !== 'I') { const b = this.box(a); if (b) this.hitActor(a, 9, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, { big: true }); } for (const e of S.eshots) e.dead = true; if (S.boss && window.SnowBosses) SnowBosses.damage(this, S.boss, null, 6, 320, 200); }
  },

  /* ---------------- effects ---------------- */
  puff(x, y, n, r) { const S = this.S; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + (i & 1) * 0.3; S.fx.push({ k: 'puff', x, y, vx: Math.cos(a) * (1 + (i % 3) * 0.7) * (r || 6) / 6, vy: Math.sin(a) * (1 + (i % 3) * 0.7) * (r || 6) / 6 - 1, t: 22 + (i % 4) * 4, r: 2 + (i % 3) * ((r || 6) / 6) }); } },
  splatAt(x, y, big) {
    const S = this.S;
    if (y > V.HY + 2) { const z = V.zAt(y), s = V.scale(z); this.puff(x, y, big ? 12 : 6, Math.max(3, s * 0.3)); S.fx.push({ k: 'mark', x, y, t: 90, r: Math.max(2, s * 0.35) }); }
    else this.puff(x, y, 5, 4);
    Chip.sfx('miss');
  },
  stepFx() {
    const S = this.S;
    for (const f of S.fx) { f.t--; if (f.k === 'mark') continue; f.x += f.vx; f.y += f.vy; f.vy += f.k === 'chunk' ? 0.25 : 0.12; f.vx *= 0.96; }
    S.fx = S.fx.filter(f => f.t > 0);
    for (const p of S.pops) p.t--;
    S.pops = S.pops.filter(p => p.t > 0);
    for (const d of S.drops) d.t++;
    S.drops = S.drops.filter(d => d.t < 40);
  },

  /* ---------------- dying, continue, clear ---------------- */
  stepDying() {
    const S = this.S; this.stepFx(); this.stepView();
    if (S.t > 150) {
      if (BB.contN(S) > 0 && !S.tut) { S.mode = 'continue'; S.t = 0; S.cs = 0; Chip.play('cont'); }
      else { S.mode = 'gameover'; S.t = 0; Chip.play('over'); }
    }
  },
  stepContinue() {
    const S = this.S, n = 9 - Math.floor(S.t / 60);
    if (S.t > 20 && (IN.p('l') || IN.p('r') || IN.p('u') || IN.p('d'))) { S.cs ^= 1; Chip.sfx('move'); }
    if (S.t > 30 && (IN.p('a') || IN.p('st'))) {
      if (S.cs === 0) {
        if (window.BBSvc && !BBSvc.free() && !BBSvc.take()) { Chip.sfx('dry'); return; }
        S.cont--; S.conts++; S.hearts = (S.lv0 || 3) + HEARTS0; S.lives = S.hearts; S.score = 0; S.nextLife = 50000; Chip.sfx('coin');
        S.mode = 'play'; S.t = 0; S.inv = 120; S.hurt = 0; S.eshots = []; S.wall = Array(SEG).fill(WALL_HP); S.ammo = AMMO; Chip.play(S.boss ? 'boss' : this.def().music); return;
      }
      S.mode = 'gameover'; S.t = 0; Chip.sfx('select'); Chip.play('over'); return;
    }
    if (n < 0) { S.mode = 'gameover'; S.t = 0; Chip.play('over'); return; }
    if (S.t % 60 === 0 && S.t > 0) Chip.sfx('tick');
  },
  // the front is won (the boss is down): the tally, then the next front or the ending
  win() {
    const S = this.S; S.mode = 'clear'; S.t = 0; S.boss = null; S.eshots = []; Chip.stop(); Chip.play('clear');
    const acc = S.throws ? S.hits / S.throws : 0;
    S.tally = { acc: Math.round(acc * 100), accB: Math.round(acc * 100) * 200, wall: S.wall.reduce((a, b) => a + b, 0) * 250, nodmg: S.dmg ? 0 : 20000, chain: S.best * 100, got: 0 };
  },
  stepClear() {
    const S = this.S; this.stepFx(); this.stepView();
    const T = S.tally, tot = T.accB + T.wall + T.nodmg + T.chain;
    if (S.t >= 150 && S.t <= 270 && T.got < tot) { const k = Math.min(tot - T.got, Math.ceil(tot / 90)); T.got += k; S.score += k; if (S.t % 4 === 0) Chip.sfx('count'); }
    if (S.t === 271) { while (S.score >= S.nextLife * BB.ext(S)) { S.hearts++; S.lives = S.hearts; S.nextLife += 100000; } }
    if (S.t > 330 && (IN.p('a') || IN.p('st')) || S.t > 560) {
      if (S.stage + 1 >= STAGES.length) { S.mode = 'ending'; S.t = 0; Chip.play('ending'); return; }
      S.stage++; this.loadStage(true);
    }
  },
  stepOpening() {
    const S = this.S;
    if ((IN.p('st') || IN.p('a')) && S.t > 20) { S.page = (S.page || 0) + 1; S.pt = 0; Chip.sfx('page'); }
    S.pt = (S.pt || 0) + 1;
    if (S.pt > 420) { S.page = (S.page || 0) + 1; S.pt = 0; }
    if ((S.page || 0) >= 4) { S.mode = 'intro'; S.t = 0; S.page = 0; Chip.stop(); }
  },
  stepEnding() { const S = this.S; if (S.t > 1800 || (S.t > 240 && (IN.p('st') || IN.p('a')))) this.afterGame(); },

  /* ---------------- attract, scores, names ---------------- */
  afterGame() {
    const S = this.S, sc = this.scores();
    if (S.tut) { this.S = this.attractState(); Chip.play('title'); if (this.onEnd) this.onEnd(); return; }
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
    const S = this.S, len = S.mode === 'title' ? 660 : S.mode === 'cast' ? 620 : 480;
    if (S.t > len) { S.mode = S.mode === 'title' ? 'cast' : S.mode === 'cast' ? 'scores' : 'title'; S.t = 0; if (S.mode === 'scores') S.board = ['normal', 'arcade', 'easy'][(this.boardTurn = (this.boardTurn || 0) + 1) % 3]; }
  },

  /* ---------------- where things are on the screen ---------------- */
  scrX(x, z) { return 320 + (x - this.S.camX) * V.scale(z); },
  // an actor's sprite: name, frame, anchor x / y, height in dots
  look(a) {
    const s = V.scale(a.z), x = this.scrX(a.x, a.z), gy = V.gy(a.z);
    let h = HT[a.k] * s;
    if (a.k === 'R') h *= a.r;
    return { n: SPR[a.k], f: a.f, x, y: gy - a.y * s, h, gy, s };
  },
  // its hit box (a little kinder than the picture for the small ones far away)
  box(a) {
    const L = this.look(a); if (L.h < 3) return null;
    const w = L.h * (a.k === 'S' ? 0.9 : a.k === 'M' ? 1.0 : a.k === 'R' ? 0.95 : a.k === 'A' ? 0.85 : a.k === 'B' ? 0.7 : 0.6), pad = Math.max(0, 9 - L.h * 0.12);
    let y0 = L.y - L.h, y1 = L.y;
    if (a.k === 'R') y0 = L.y - L.h * 0.98;
    return { x0: L.x - w / 2 - pad, x1: L.x + w / 2 + pad, y0: y0 - pad, y1: y1 + pad * 0.5 };
  },

  /* ---------------- save ---------------- */
  snapshot() { return JSON.parse(JSON.stringify(this.S)); },
  restore(S) {
    this.S = S; this.T = SC.theme(this.def().theme); V.HY = this.T.hy; this.props = ST.props(this.def(), 1000 + S.stage * 77); this.warm();
    if (S.boss && window.SnowBosses) SnowBosses.restore(this, S.boss);
    S.mode = 'intro'; S.t = 60; S.shots = []; S.eshots = [];
  },
  canSave() { const m = this.S && this.S.mode; return (m === 'play' || m === 'intro') && !this.S.tut; },
  playing() { const m = this.S && this.S.mode; return !!m && !['title', 'cast', 'scores'].includes(m); },
};
GUN.held0 = IN.held;
window.SNOW_G = G;
window.SNOW_K = { W, H, WALL_Y, SEG, SEGW, WALL_HP, PX0, PX1, FEET, AMMO, CHARGE, ITEMS, PTS, HP, SPR, HT, T2, T1, clamp, lerp, ease, GUN };
BB.add(G);
})();
