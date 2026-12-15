/* SKY PINBALL (スカイ・ピンボール) — BITBOX, a 640×480 pseudo-3D pinball over the sea of clouds. claude/bitbox-sky-spec.md
   is the spec. Lulu flies the little airship POMPOM from island to island after the sky pirate Captain Gusto, who stole
   the Star Lens of the Sky Lighthouse. Each island is a table: drop the three SKY targets, spin the windmill, shoot the
   rope bridge up to the airship; when the island's three goals are met the bridge lights SET SAIL and a shot up it flies
   on to the next island (the third and the fifth: Captain Gusto's blimp first). Locks in the airship's hatch light the
   AIRSHIP MULTIBALL. Everything the game plays is in this.S (saves, run-ahead): the table's state is S.tb.
   Files: art.js (palette, helpers, camera) · table.js (the table: walls, physics) · render.js (the picture) · game.js
   (this: rules, HUD) · screens.js (title, cards, scenes) · select.js · tut.js · music.js · i18n.js. */
(function () {
'use strict';
const { D, IN } = BB;
const A = window.SkyArt, TB = window.SkyTable, R = window.SkyRender, { SP } = A;
const SW = 640, SH = 480, RECKEY = 'sky';
const K = () => window.BBCard;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const W = TB.build();
for (const h of Object.values(SP)) if (!BB.RGB[h]) BB.RGB[h] = A.hex(h);

/* ---------------- the rules' numbers (claude/bitbox-sky-spec.md §2) ---------------- */
// the island's goals: SKY banks, windmill spins, bridge shots; × the mode's goal
const GOALS = [[1, 20, 1], [2, 30, 3], [2, 30, 3], [3, 40, 4], [3, 40, 4]];
const BOSS = [0, 0, 6, 0, 10];   // Captain Gusto's blimp: hits to bring it down (on the third and the fifth island)
const MODES = {
  easy: { goal: 0.7, locks: 2, save: 18, post: 1, kick: 2, cont: 3, boss: 0.7 },
  normal: { goal: 1, locks: 3, save: 12, post: 0, kick: 1, cont: 3, boss: 1 },
  hard: { goal: 1.3, locks: 3, save: 7, post: 0, kick: 0, cont: 1, boss: 1.3 },
};
const PTS = { bumper: 100, sling: 30, drop: 500, bank: 3000, lane: 200, inl: 100, spin: 50, orbit: 1500, ramp: 2500, lock: 5000, mb: 10000, jack: 25000, jackStep: 5000, skill: 10000, combo: 5000, sail: 50000, bossHit: 8000, boss: 100000, bomb: 2000 };
const T = { PULL: 40, SAUCER: 70, COMBO: 210, POST: 20 * 60, FIRST: 25 * 60, TILT: 3, MBSAVE: 10 * 60, REL: 46 };

const G = {
  id: 'sky', name: 'SKY PINBALL', screen: 'yoko', w: SW, h: SH, color: '#2e8fd8',
  MODES, GOALS, PTS,
  glow: 0.45,
  i18n: window.SkyI18n || {},
  music: window.SkyMusic,
  padR: 'a', padL: 'b',   // RB / RT are the right flipper, LB / LT the left (core.js pollPad)
  // Z / left Shift the left flipper, / and right Shift (and Space, A) the right one; ↓ (or holding the right flipper) pulls
  // the plunger, ↑ nudges
  keys: { Space: 'a', KeyZ: 'b', ShiftLeft: 'b', ShiftRight: 'a', Slash: 'a', KeyX: 'b' },
  padLabels: { a: 'skRight', b: 'skLeft' },
  get cab() { return window.SKY_CAB || null; },
  logoAt: [320, 92],
  S: null,
  resumeSong(S) { return S && S.tut ? 'train' : S && S.mb ? 'mb' : S && S.boss && !S.boss.down ? 'boss' : 'isle' + ((S && S.si) || 0); },
  saveLabel(S) { return 'ISLE ' + ((S.si || 0) + 1); },
  howKeys(touch) {
    return touch ? [['◀', 'skLeft'], ['▶', 'skRight'], ['↑', 'skNudge']]
      : [['← / Z / Shift', 'skLeft'], ['→ / Space / Shift', 'skRight'], ['↓', 'skPlunge'], ['↑', 'skNudge']];
  },
  // on a touch screen the halves of the screen are the flippers (app.js flipTouch)
  halfTouch() { const m = this.S && this.S.mode; return ['play', 'intro', 'bonus', 'sail'].includes(m); },
  flipTouch() { return true; },
  halfA() { return false; },
  boot() { this.S = this.attractState(); },
  attractState() { return { mode: 'title', t: 0 }; },
  playing() { const m = this.S && this.S.mode; return !!m && !['title', 'cast', 'scores', 'demo', 'howto'].includes(m); },
  canSave() { const S = this.S, m = S && S.mode; return !S.tut && !S.demo && (m === 'play' || m === 'intro'); },
  snapshot() { return JSON.parse(JSON.stringify(this.S)); },
  restore(S) { this.S = S; },

  /* ---------------- records ---------------- */
  boardKey(gm) { return RECKEY + '-' + (gm || 'normal'); },
  scores(gm) {
    const r = BB.load();
    return (r.scores && r.scores[this.boardKey(gm)]) || [['LUL', 3000000], ['PUF', 2400000], ['GST', 1800000], ['SKY', 1400000], ['MIL', 1000000], ['POM', 800000], ['ISL', 600000], ['BIT', 400000], ['BOX', 250000], ['CLD', 100000]].map(([n, s]) => ({ n, s }));
  },
  hiScore() { const S = this.S; return Math.max((this.scores(S && S.gm || 'normal')[0] || { s: 0 }).s, (S && S.score) || 0); },

  /* ---------------- a new run ---------------- */
  selectMode() { const r = BB.load(), g = r.gm && r.gm[RECKEY]; const i = ['easy', 'normal', 'hard'].indexOf(g); this.S = { mode: 'select', t: 0, sel: i < 0 ? 1 : i }; },
  // the DEBUG MENU (js/debug.js, F3 in a build still being made): any isle; the ending. INFINITE LIVES: a lost ball comes back
  dbg: {
    stages() { return R.THEMES.map(s => s.name); }, inv: false, cheats: ['lives'],
    cheat(S, set) { if (set.lives) S.lives = Math.max(S.lives, (S.ballNo || 1) + 2); },
    jump(i) { const S = this.S; S.tut = null; S.si = i; this.startIsle(); },
    extra: [{ l: 'ENDING', run(o) { this.newGame(o.mode); const S = this.S; S.si = GOALS.length - 1; this.startIsle(); S.mode = 'ending'; S.t = 0; Chip.stop(); Chip.play('ending'); } }],
  },
  newGame(gm) {
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    const M = MODES[gm];
    this.S = { mode: 'story', t: 0, gm, si: 0, score: 0, cont: M.cont, conts: 0, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), nextExt: 1 };
    BB.dipRun(this.S, this.id);
    this.S.lives = this.S.lv0 || 3; this.S.ballNo = 1;
    if (this.S.cont > 0 && !this.S.contAll && BB.dip(this.id).cont === 0) this.S.cont = M.cont;
    Chip.play('story');
  },
  M() { return MODES[this.S.gm] || MODES.normal; },
  need(k) { const S = this.S, g = GOALS[S.si || 0][k], m = S.tut ? 1 : this.M().goal; return k === 1 ? Math.max(10, Math.round(g * m / 5) * 5) : Math.max(1, Math.round(g * m)); },
  // an island starts: a fresh table, the goals at nothing, the airship arriving (intro), then a ball in the plunger
  startIsle() {
    const S = this.S, M = this.M();
    S.mode = 'intro'; S.t = 0;
    S.tb = { balls: [], fl: [{ a: TB.FLIP.REST, w: 0, up: 0 }, { a: TB.FLIP.REST, w: 0, up: 0 }], drop: [0, 0, 0], post: 0, tilted: 0, xb: [] };
    S.goal = [0, 0, 0]; S.sail = 0; S.lockLit = 0; S.locked = 0; S.mb = 0; S.jack = 0; S.rel = [];
    S.lanes = [0, 0, 0]; S.bx = S.bx || 1; S.kick = [M.kick >= 1 ? 1 : 0, M.kick >= 2 ? 1 : 0]; S.kickAcc = 0;
    S.postT = 0; S.saveT = 0; S.comboT = 0; S.dropT = 0; S.tilt = 0; S.tiltT = 0;
    S.mill = 0; S.millV = 0; S.bump = [0, 0, 0]; S.bumpLit = [1, 0, 0]; S.slingF = [0, 0]; S.pull = 0;
    S.boss = BOSS[S.si] && !S.tut ? null : undefined;   // null: still to come on this island
    S.fx = []; S.msg = []; S.pops = []; S.banner = null; S.hatch = 0; S.ship = { dx: 0, dy: 0 };
    S.bb = { bank: 0, ramp: 0, spin: 0, orbit: 0 };
    Chip.stop(); Chip.play('intro');
  },
  // a ball to the plunger (auto: it goes on its own a moment later: after a lock, a ball saved)
  serve(auto) {
    const S = this.S, b = TB.newBall(W, 'plunger');
    S.tb.balls.push(b); S.pull = 0; S.skillLane = S.skillLane == null ? 1 : S.skillLane;
    if (auto) S.autoL = 40; else { S.autoL = 0; S.skill = 1; }
    Chip.sfx('serve');
  },

  /* ================= step ================= */
  step() {
    const S = this.S; S.t++;
    switch (S.mode) {
      case 'title': case 'cast': case 'scores': case 'demo': return this.stepAttract();
      case 'select': return this.stepSelect();
      case 'story': return this.stepStory();
      case 'intro': return this.stepIntro();
      case 'play': return this.stepPlay();
      case 'bonus': return this.stepBonus();
      case 'sail': return this.stepSail();
      case 'continue': return this.stepContinue();
      case 'gameover': if (S.t > 660 || (S.t > 90 && (IN.p('a') || IN.p('st') || IN.p('b')))) this.afterGame(); return;
      case 'ending': return this.stepEnding();
      case 'entry': return this.stepEntry();
    }
  },
  stepStory() {
    const S = this.S;
    if ((S.t > 30 && IN.p('st')) || S.t > 1500) { this.startIsle(); if (this.onStart) this.onStart(); }
  },
  stepIntro() {
    const S = this.S;
    this.idle();
    if (this.introSfx) this.introSfx(S.t);
    if (S.t >= 220 || (S.t > 70 && (IN.p('a') || IN.p('st') || IN.p('b') || IN.p('d')))) this.go();
  },
  go() {
    const S = this.S;
    S.mode = 'play'; S.t = 0; S.saveT = 0;
    if (!S.tb.balls.length) this.serve(false);
    Chip.play(this.resumeSong(S));
  },
  // the table's own life while nothing is played (the windmill turning down, lamps)
  idle() { const S = this.S; S.mill += S.millV + 0.004; S.millV *= 0.985; this.stepFx(); },

  /* ---------------- play ---------------- */
  input() {
    const S = this.S;
    if (S.demo || (S.tut && S.tut.help)) { const ai = this.autopilot(); if (S.demo) return ai; const u = { L: IN.h('l') || IN.h('b'), R: IN.h('r') || IN.h('a'), P: IN.h('d'), N: IN.p('u') }; u.L = u.L || ai.L; u.R = u.R || ai.R; return u; }
    return { L: IN.h('l') || IN.h('b'), R: IN.h('r') || IN.h('a'), P: IN.h('d') || IN.h('a'), N: IN.p('u') };
  },
  stepPlay() {
    const S = this.S, tb = S.tb, M = this.M(), u = this.input();
    // the plunger: held pulls it back, let go it shoots; the skill shot's lane turns with the flippers while it waits
    const pb = tb.balls.find(b => b.m === 'h' && b.hold === 'plunger');
    if (pb) {
      if (S.autoL > 0) { if (--S.autoL === 0) { TB.launch(pb, 0.86); S.pull = 0; Chip.sfx('launch'); } }
      else if (u.P) { if (S.pull < 1) { S.pull = Math.min(1, S.pull + 1 / T.PULL); if ((S.t & 7) === 0) Chip.sfx('pull'); } }
      else if (S.pull > 0.08) { TB.launch(pb, S.pull); Chip.sfx('launch'); S.launched = S.pull; S.pull = 0; if (!S.saveT && !S.tut) S.saveT = M.save * 60; if (M.post || S.tut) S.postT = Math.max(S.postT, 1); else if (!S.si && S.gm !== 'hard') S.postT = Math.max(S.postT, T.FIRST); }
      else S.pull = 0;
      if (S.skill && (IN.p('l') || IN.p('b')) && !S.demo) { S.skillLane = (S.skillLane + 2) % 3; Chip.sfx('lane'); }
      if (S.skill && (IN.p('r') || (IN.p('a') && false)) && !S.demo) { S.skillLane = (S.skillLane + 1) % 3; Chip.sfx('lane'); }
    } else if (S.pull > 0) S.pull = Math.max(0, S.pull - 0.1);
    // the nudge (↑): a shove up the table; three in a short while is a TILT
    if (u.N && !tb.tilted && !S.demo) this.nudge();
    if (S.tiltT > 0 && --S.tiltT === 0 && S.tilt > 0) { S.tilt--; S.tiltT = S.tilt ? 150 : 0; }
    // the table
    tb.post = (M.post || S.postT > 0 || (S.tut && S.tut.post)) && !tb.tilted ? 1 : 0;
    const ev = TB.step(W, tb, { L: u.L, R: u.R }, { dock: b => this.dock(b) });
    for (const e of ev) this.event(e);
    // the held balls: the saucer kicks out, the locks stay in the airship
    for (const b of tb.balls) {
      if (b.m !== 'h') continue;
      b.ht = (b.ht || 0) + 1;
      if (b.hold === 'saucer' && b.ht === T.SAUCER - 24) this.award();
      if (b.hold === 'saucer' && b.ht >= T.SAUCER) { TB.saucerKick(W, b, BB.rng(S)); Chip.sfx('kick'); this.burst(W.saucer.x, W.saucer.y, 6, 'pu3', 10); }
    }
    // the multiball's balls come out of the hatch one after another, down the wire
    if (S.rel.length) { S.rel[0]--; if (S.rel[0] <= 0) { S.rel.shift(); this.fromHatch(); } }
    tb.balls = tb.balls.filter(b => !(b.m === 'h' && b.hold === 'lock' && b.gone));
    // drained balls
    const gone = tb.balls.filter(b => b.m === 'x');
    if (gone.length) {
      tb.balls = tb.balls.filter(b => b.m !== 'x');
      for (const b of gone) this.drained(b);
    }
    // timers
    if (S.saveT > 0) S.saveT--;
    if (S.postT > 0 && !M.post) S.postT--;
    if (S.comboT > 0) S.comboT--;
    if (S.dropT > 0 && --S.dropT === 0) { tb.drop = [0, 0, 0]; Chip.sfx('reset'); }
    for (let k = 0; k < 3; k++) if (S.bump[k] > 0) S.bump[k]--;
    for (let k = 0; k < 2; k++) if (S.slingF[k] > 0) S.slingF[k]--;
    if (S.t % 50 === 0) S.bumpLit = [S.bumpLit[2], S.bumpLit[0], S.bumpLit[1]];
    S.mill += S.millV; S.millV *= 0.992;
    if (S.boss && !S.boss.down) this.stepBoss(); else if (S.boss && S.boss.down) S.boss.dt = (S.boss.dt || 0) + 1;
    if (S.hatch > 0) S.hatch--;
    this.extend();
    this.stepFx();
    if (S.tut && this.stepTut) this.stepTut();
    // nothing left on the table: the ball is over (a saved ball comes straight back)
    if (S.mode === 'play' && !tb.balls.length && !S.rel.length) this.ballOver();
  },
  nudge() {
    const S = this.S, tb = S.tb;
    for (const b of tb.balls) if (b.m === 't') { b.vy += 2.4; b.vx += (BB.rng(S) - 0.5) * 2.2; }
    S.shake = 8; Chip.sfx('nudge');
    if (S.tut) return;
    S.tilt++; S.tiltT = 150;
    if (S.tilt >= T.TILT) { tb.tilted = 1; S.saveT = 0; S.postT = 0; this.banner('TILT', 'red', 200); Chip.sfx('tilt'); }
    else if (S.tilt === T.TILT - 1) { this.banner('WARNING', 'or', 70); Chip.sfx('warn'); }
  },
  // the bridge's end: what happens to a ball that reaches the airship
  dock(b) {
    const S = this.S;
    if (S.sail && !S.mb && !S.tb.tilted) return 'hold';
    if (S.lockLit > 0 && !S.mb && !S.tb.tilted && !S.tut) return 'lock';
    return 'wire';
  },
  event(e) {
    const S = this.S, tb = S.tb, M = this.M(), tilt = tb.tilted;
    const add = (n, x, y, z) => { if (tilt) return; S.score += n; if (x != null) this.pop(n, x, y, z); };
    switch (e.k) {
      case 'flip':
        Chip.sfx('flip');
        if (!tilt) { if (e.side === 0) S.lanes = [S.lanes[1], S.lanes[2], S.lanes[0]]; else S.lanes = [S.lanes[2], S.lanes[0], S.lanes[1]]; }
        break;
      case 'wall': if (e.v > 5) Chip.sfx('thud'); break;
      case 'post': case 'cpost': Chip.sfx(e.k === 'cpost' ? 'puff' : 'post'); if (e.k === 'cpost') this.burst(W.cpost.x, W.cpost.y, 10, 'white', 8); break;
      case 'sling': S.slingF[e.side === 'L' ? 0 : 1] = 10; add(PTS.sling); Chip.sfx('sling'); break;
      case 'bumper': {
        const bp = W.bumpers[e.i]; S.bump[e.i] = 10; add(PTS.bumper * (S.bumpLit[e.i] ? 3 : 1), bp.x, bp.y, 30); Chip.sfx('bump');
        this.burst(bp.x, bp.y, 18, R.THEMES[S.si || 0].bumpC || 'cl3', 6); S.shake = Math.max(S.shake || 0, 2);
        break;
      }
      case 'drop': {
        const d = W.drops[e.i]; add(PTS.drop, d.cx, d.cy, 10); Chip.sfx('drop');
        if (tb.drop.every(x => x) && !S.dropT) {
          S.dropT = 60; if (tilt) break;
          S.goal[0]++; S.bb.bank++; add(PTS.bank * Math.min(S.goal[0], 5), W.bank.c0[0], W.bank.c0[1], 20);
          if (!S.mb && S.locked + S.lockLit < M.locks && !S.tut) { S.lockLit++; this.banner('SKY!', 'cy', 90, 'LOCK IS LIT'); Chip.sfx('bank'); }
          else { this.banner('SKY!', 'cy', 80); Chip.sfx('bank'); }
          this.checkGoals();
        }
        break;
      }
      case 'lane': {
        if (tilt || e.vy > 0) break;
        const L = W.lanes[e.i];
        if (S.skill && e.i === S.skillLane && S.launched) { add(PTS.skill, L.x, L.y, 10); this.banner('SKILL SHOT!', 'ye', 100, String(PTS.skill)); Chip.sfx('skill'); }
        S.skill = 0; S.launched = 0;
        if (!S.lanes[e.i]) { S.lanes[e.i] = 1; add(PTS.lane, L.x, L.y, 6); Chip.sfx('lane'); } else { add(50); Chip.sfx('laneOff'); }
        if (S.lanes.every(x => x)) {
          S.lanes = [0, 0, 0];
          if (S.bx < 6) { S.bx++; this.banner('BONUS X' + S.bx, 'pk', 80); } else { add(10000, 179, 620, 10); this.banner('LANES 10000', 'pk', 70); }
          Chip.sfx('bx');
        }
        break;
      }
      case 'out': {
        if (e.vy > 0) break;
        const sd = e.side === 'L' ? 0 : 1;
        if (S.kick[sd] && !tilt) {
          const b = tb.balls.reduce((best, q) => q.m === 't' && (!best || Math.abs(q.y - 150) < Math.abs(best.y - 150)) ? q : best, null);
          if (b) { b.x = sd ? 317 : 16; b.y = 152; b.vx = 0; b.vy = 15.5; }   // hugging the outer wall: clear of the post at the lane's top
          S.kick[sd] = S.tut ? 1 : 0; this.banner('KICKBACK!', 'red', 60); Chip.sfx('kick'); this.burst(sd ? 314 : 19, 120, 6, 'red3', 12);
        } else Chip.sfx('outlane');
        break;
      }
      case 'inl': if (e.vy < 0) { add(PTS.inl); Chip.sfx('inlane'); } break;
      case 'spin': {
        if (e.vy <= 0) break;
        const n = Math.round(clamp(e.v, 4, 22) * 1.1);
        S.millV = Math.min(0.5, S.millV + n * 0.012); Chip.sfx('spin');
        if (tilt) break;
        S.goal[1] += n; S.bb.spin += n; add(PTS.spin * n, 26, 470, 20);
        S.kickAcc += n;
        if (S.kickAcc >= 25) { S.kickAcc -= 25; const k = !S.kick[0] ? 0 : !S.kick[1] ? 1 : -1; if (k >= 0) { S.kick[k] = 1; this.banner('KICKBACK LIT', 'red', 60); Chip.sfx('lit'); } }
        this.checkGoals();
        break;
      }
      case 'orbT': {
        if (tilt) break;
        S.bb.orbit++; add(PTS.orbit, 181, 700, 10); Chip.sfx('orbit');
        if (S.comboT > 0) { add(PTS.combo); this.banner('COMBO!', 'mn', 60, String(PTS.combo)); Chip.sfx('combo'); }
        S.comboT = T.COMBO;
        if (S.boss && !S.boss.down) this.bossHit(1);
        break;
      }
      case 'rampIn': Chip.sfx('rampUp'); break;
      case 'rampFail': Chip.sfx('rampFail'); break;
      case 'dock': this.docked(e.what); break;
      case 'wireOut': Chip.sfx('wire'); break;
      case 'saucer': add(1000, W.saucer.x, W.saucer.y, 10); Chip.sfx('saucer'); break;
      case 'xb': { const p = tb.xb[e.i]; add(PTS.bomb, p.x, p.y, 20); Chip.sfx('pop'); this.burst(p.x, p.y, 20, 'pk2', 16); this.bossHit(1); break; }
      case 'gate': Chip.sfx('gate'); break;
    }
  },
  docked(what) {
    const S = this.S, M = this.M(), tilt = S.tb.tilted;
    Chip.sfx('dock'); S.hatch = 30;
    if (tilt) return;
    S.goal[2]++; S.bb.ramp++; S.score += PTS.ramp; this.pop(PTS.ramp, 181, 728, 50);
    if (S.comboT > 0) { S.score += PTS.combo; this.banner('COMBO!', 'mn', 60, String(PTS.combo)); Chip.sfx('combo'); }
    S.comboT = T.COMBO;
    if (what === 'hold') return this.setSail();
    if (what === 'lock') {
      S.lockLit--; S.locked++; S.score += PTS.lock;
      const b = S.tb.balls.find(q => q.m === 'h' && q.hold === 'lock' && !q.gone); if (b) b.gone = 1;
      if (S.locked >= M.locks) return this.multiball();
      this.banner('BALL ' + S.locked + ' LOCKED', 'or', 90); Chip.sfx('lock');
      this.serve(true);
      return;
    }
    if (S.mb) {
      S.jack++; const j = PTS.jack + PTS.jackStep * (S.jack - 1); S.score += j;
      this.banner('JACKPOT!', 'ye', 110, String(j)); Chip.sfx('jackpot'); S.shake = 10;
    } else this.banner('SKY BRIDGE!', 'cy', 50);
    if (S.boss && !S.boss.down) this.bossHit(2);
    this.checkGoals();
  },
  multiball() {
    const S = this.S, M = this.M();
    S.mb = 1; S.jack = 0; S.locked = 0; S.lockLit = 0; S.score += PTS.mb;
    this.banner('AIRSHIP MULTIBALL!', 'ye', 160); Chip.sfx('mb'); Chip.play('mb'); S.shake = 14;
    S.saveT = Math.max(S.saveT, T.MBSAVE);
    S.rel = []; for (let k = 0; k < M.locks; k++) S.rel.push(k ? T.REL : 30);
  },
  // a ball out of the airship's hatch: onto the wire, down round the left into the inlane
  fromHatch() {
    const S = this.S, P = W.ramps[1], q = TB.onPath(P, 0.5);
    S.tb.balls.push({ x: q.x, y: q.y, z: q.z, vx: 0, vy: 0, m: 'r', p: 1, s: 0.5, vs: 5 + BB.rng(S), ht: 0 });
    S.hatch = 30; Chip.sfx('hatch');
  },
  checkGoals() {
    const S = this.S;
    if (S.sail || S.tut) return;
    const ok = [0, 1, 2].every(k => S.goal[k] >= this.need(k));
    if (!ok) return;
    if (S.boss === null) {   // the sky pirate comes first
      const hp = Math.round(BOSS[S.si] * this.M().boss);
      S.boss = { hp, max: hp, x: 181, v: 0.6, t: 0, hitT: 0, bombT: 240, in: 0 };
      this.banner('SKY PIRATE!', 'red', 160, 'SHOOT THE BRIDGE AND ORBITS'); Chip.sfx('alarm'); Chip.play('boss');
      return;
    }
    if (S.boss && !S.boss.down) return;
    S.sail = 1; this.banner('SET SAIL!', 'ye', 160, 'SHOOT THE SKY BRIDGE'); Chip.sfx('sailLit');
  },
  // the saucer's award (one of these, at random; the extra ball once a game)
  award() {
    const S = this.S, r = BB.rng(S), tilt = S.tb.tilted; if (tilt) return;
    let a;
    if (!S.xbGot && r < 0.07 && !S.tut) a = 'xb';
    else a = ['pts', 'kick', 'puff', 'bx', 'lock', 'mill'][Math.floor(BB.rng(S) * 6)];
    if (a === 'lock' && (S.mb || S.locked + S.lockLit >= this.M().locks || S.tut)) a = 'pts';
    if (a === 'bx' && S.bx >= 6) a = 'pts';
    if (a === 'kick' && S.kick[0] && S.kick[1]) a = 'puff';
    switch (a) {
      case 'xb': S.xbGot = 1; S.lives++; this.banner('EXTRA BALL!', 'ye', 140); Chip.sfx('extra'); break;
      case 'pts': S.score += 10000; this.banner('MYSTERY 10000', 'pu', 80); Chip.sfx('award'); break;
      case 'kick': S.kick[S.kick[0] ? 1 : 0] = 1; this.banner('KICKBACK LIT', 'red', 80); Chip.sfx('award'); break;
      case 'puff': S.postT = T.POST; this.banner('PUFF HELPS!', 'cy', 90); Chip.sfx('award'); break;
      case 'bx': S.bx++; this.banner('BONUS X' + S.bx, 'pk', 80); Chip.sfx('award'); break;
      case 'lock': S.lockLit++; this.banner('LOCK IS LIT', 'or', 80); Chip.sfx('award'); break;
      case 'mill': S.goal[1] += 10; S.millV = Math.min(0.5, S.millV + 0.15); this.banner('WINDMILL +10', 'mn', 80); Chip.sfx('award'); this.checkGoals(); break;
    }
  },
  /* ---------------- Captain Gusto's blimp ---------------- */
  stepBoss() {
    const S = this.S, B = S.boss, tb = S.tb;
    B.t++; B.in = Math.min(1, B.in + 0.01);
    B.x += B.v; if (B.x < 90 || B.x > 272) B.v = -B.v;
    if (B.hitT > 0) B.hitT--;
    // a bomb balloon floats down onto the upper table every few seconds (two at most): pop it for a hit
    if (--B.bombT <= 0 && B.in >= 1) {
      B.bombT = Math.round(320 / BB.rk(S, 0.08));
      const live = tb.xb.filter(p => !p.gone);
      if (live.length < 2) {
        const spots = [[110, 560], [252, 560], [100, 470], [150, 430], [214, 610]];
        const sp = spots[Math.floor(BB.rng(S) * spots.length)];
        tb.xb = live; tb.xb.push({ x: sp[0], y: sp[1], r: 11, t: 0, fall: 60, sx: B.x });
        Chip.sfx('bombDrop');
      }
    }
    for (const p of tb.xb) { if (p.gone) continue; p.t++; if (p.fall > 0) p.fall--; if (p.t > 900) { p.gone = 1; this.burst(p.x, p.y, 16, 'or2', 14); Chip.sfx('boom'); S.shake = 10; for (const b of tb.balls) if (b.m === 't' && Math.hypot(b.x - p.x, b.y - p.y) < 80) { b.vx += (b.x - p.x) * 0.08; b.vy += (b.y - p.y) * 0.08; } } }
  },
  bossHit(n) {
    const S = this.S, B = S.boss; if (!B || B.down || B.in < 1) return;
    B.hp = Math.max(0, B.hp - n); B.hitT = 24; S.score += PTS.bossHit * n; Chip.sfx('bossHit'); S.shake = 8;
    this.burst(B.x, 790, 62, "or2", 14);
    if (B.hp <= 0) {
      B.down = 1; B.dt = 0; S.score += PTS.boss; S.tb.xb.forEach(p => p.gone = 1);
      this.banner('PIRATE DEFEATED!', 'ye', 180, String(PTS.boss)); Chip.sfx('bossDown'); Chip.play(this.resumeSong(S));
      this.checkGoals();
    } else this.banner('HIT! ' + B.hp + ' LEFT', 'or', 50);
  },
  /* ---------------- losing a ball ---------------- */
  drained(b) {
    const S = this.S, tb = S.tb, live = tb.balls.filter(q => q.m !== 'x').length + S.rel.length;
    Chip.sfx('drain');
    if (S.saveT > 0 && !tb.tilted) { this.serve(true); this.banner('BALL SAVED', 'cy', 80); Chip.sfx('saved'); return; }
    if (S.tut) { this.serve(true); return; }
    if (S.mb && live <= 1) { S.mb = 0; this.banner('MULTIBALL OVER', 'or', 60); Chip.play(this.resumeSong(S)); }
  },
  ballOver() {
    const S = this.S, B = S.bb, tilt = S.tb.tilted;
    S.mode = 'bonus'; S.t = 0; S.mb = 0; S.rel = [];
    const rows = [['SKY BANKS', B.bank, 2000], ['BRIDGE', B.ramp, 1000], ['WINDMILL', B.spin, 20], ['ORBITS', B.orbit, 500]];
    const base = rows.reduce((n, r) => n + r[1] * r[2], 0) + 1000;
    S.tally = { rows, base, bx: S.bx, total: tilt ? 0 : base * S.bx, tilt };
    Chip.stop(); Chip.play(tilt ? 'tilt' : 'drain');
  },
  stepBonus() {
    const S = this.S;
    this.idle();
    if (this.bonusSfx) this.bonusSfx(S.t);
    if (S.t === 150) S.score += S.tally.total;
    if (S.t > 150 && (S.t > 260 || IN.p('a') || IN.p('st'))) this.nextBall();
  },
  nextBall() {
    const S = this.S;
    S.bx = 1; S.bb = { bank: 0, ramp: 0, spin: 0, orbit: 0 }; S.tb.tilted = 0; S.tilt = 0; S.tb.balls = []; S.tb.xb = (S.tb.xb || []).filter(p => !p.gone);
    S.ballNo++;
    if (S.ballNo > S.lives) {
      if (BB.contN(S) > 0 || (window.BBSvc && !BBSvc.free())) { S.mode = 'continue'; S.t = 0; S.cs = 0; Chip.play('cont'); }
      else { S.mode = 'gameover'; S.t = 0; Chip.play('over'); }
      return;
    }
    if (S.ballNo === S.lives) this.banner('LAST BALL', 'red', 90);
    S.mode = 'play'; S.t = 0; S.saveT = 0; this.serve(false); Chip.play(this.resumeSong(S));
  },
  stepContinue() {
    const S = this.S, n = 9 - Math.floor(S.t / 60);
    if (S.t > 20 && (IN.p('l') || IN.p('r') || IN.p('u') || IN.p('d'))) { S.cs ^= 1; Chip.sfx('move'); }
    if (this.contSfx) this.contSfx(S.t);
    if (S.t > 30 && (IN.p('a') || IN.p('st'))) {
      if (S.cs === 0) {
        if (window.BBSvc && !BBSvc.free()) { if (!BBSvc.take()) { Chip.sfx('empty'); return; } } else S.cont--;
        S.conts++; if (S.contAll) S.cont = 9; Chip.sfx('coin'); S.score = 0; S.nextExt = 1;
        S.ballNo = 1; S.lives = S.lv0 || 3; S.mode = 'play'; S.t = 0; S.saveT = 0; this.serve(false); Chip.play(this.resumeSong(S)); return;
      }
      S.mode = 'gameover'; S.t = 0; Chip.play('over'); return;
    }
    if (n < 0) { S.mode = 'gameover'; S.t = 0; Chip.play('over'); return; }
    if (S.t % 60 === 0 && S.t > 0) Chip.sfx('tick');
  },
  extend() {
    const S = this.S, step = 1500000 * BB.ext(S);
    if (!isFinite(step) || S.tut || S.demo) return;
    if (S.score >= S.nextExt * step) { S.nextExt++; S.lives++; this.banner('EXTRA BALL!', 'ye', 140); Chip.sfx('extra'); }
  },
  /* ---------------- SET SAIL: the ball goes up into the airship, and it flies on ---------------- */
  setSail() {
    const S = this.S;
    S.mode = 'sail'; S.t = 0; S.sail = 0;
    S.tb.balls = []; S.rel = []; S.tb.xb = [];
    const si = S.si || 0;
    S.tally = { isle: si, sail: PTS.sail * (si + 1), save: S.ballNo <= 1 ? 20000 : 0 };
    S.score += S.tally.sail + S.tally.save;
    Chip.stop(); Chip.play('clear');
  },
  stepSail() {
    const S = this.S;
    this.idle();
    if (this.sailSfx) this.sailSfx(S.t);
    if ((S.t > 260 && (IN.p('a') || IN.p('st'))) || S.t > 600) {
      if (S.si >= GOALS.length - 1) { S.mode = 'ending'; S.t = 0; Chip.stop(); Chip.play('ending'); return; }
      S.si++; const bx = 1; this.startIsle(); S.bx = bx;
    }
  },
  stepEnding() { const S = this.S; if ((S.t > 600 && (IN.p('a') || IN.p('st'))) || S.t > 2400) { S.cleared = 1; this.afterGame(); } },
  afterGame() {
    const S = this.S, sc = this.scores(S.gm);
    if (S.score > sc[sc.length - 1].s && !S.tut) { S.mode = 'entry'; S.t = 0; const last = BB.load().name; S.name = (typeof last === 'string' && last.length === 3 ? last : 'AAA').split(''); S.ni = 0; Chip.play('entry'); }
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
    const sc = this.scores(S.gm).concat([{ n: S.name.join(''), s: S.score, d: (S.si || 0) + 1 }]).sort((a, b) => b.s - a.s).slice(0, 10);
    r.scores[this.boardKey(S.gm)] = sc; r.name = S.name.join(''); BB.save(r);
    this.S = this.attractState(); this.S.mode = 'scores'; this.S.board = S.gm; this.S.hl = S.name.join('') + S.score;
    Chip.play('title'); if (this.onEnd) this.onEnd();
  },

  /* ---------------- attract: title → the table playing itself → the cast → the board ---------------- */
  stepAttract() {
    const S = this.S, len = { title: 640, demo: 1500, cast: 720, scores: 560 }[S.mode];
    if (S.mode === 'demo' && S.inner) {
      const keep = this.S, mute = { play: Chip.play, sfx: Chip.sfx, stop: Chip.stop }, sv = BB.save;
      Chip.play = Chip.sfx = Chip.stop = () => {}; BB.save = () => {};
      try {
        this.S = S.inner; this.S.t++;
        if (this.S.mode === 'intro') this.go();
        if (this.S.mode === 'play') this.stepPlay();
        else if (this.S.mode === 'bonus') { this.S.score += 0; this.nextBall(); if (this.S.mode !== 'play') { this.S.mode = 'play'; this.serve(false); } }
        else if (this.S.mode === 'sail') { this.S.mode = 'play'; this.serve(false); }
        if (this.S.lives < 9) this.S.lives = 9;
      } finally { S.inner = this.S; this.S = keep; Object.assign(Chip, mute); BB.save = sv; }
    }
    if (S.t > len) {
      const nx = { title: 'demo', demo: 'cast', cast: 'scores', scores: 'title' }[S.mode];
      S.mode = nx; S.t = 0; S.inner = null;
      if (nx === 'demo') S.inner = this.demoState((S.dn = ((S.dn || 0) + 1)) % 5);
      if (nx === 'scores') S.board = ['normal', 'easy', 'hard'][(S.bt = (S.bt || 0) + 1) % 3];
    }
  },
  demoState(si) {
    const keep = this.S, mute = { play: Chip.play, sfx: Chip.sfx, stop: Chip.stop }; Chip.play = Chip.sfx = Chip.stop = () => {};
    const sv = BB.save; BB.save = () => {};
    try {
      this.S = { mode: 'intro', t: 0, gm: 'normal', si: [0, 2, 1, 4, 3][si] || 0, score: 0, cont: 0, conts: 0, seed: 7 + si, demo: 1, lives: 9, ballNo: 1, nextExt: 1 };
      this.startIsle(); this.go();
      return this.S;
    } finally { this.S = keep; Object.assign(Chip, mute); BB.save = sv; }
  },
  // the machine playing itself (the demo, and Puff's help in the lessons): a flipper goes up when a ball comes down on it
  autopilot() {
    const S = this.S, tb = S.tb, o = { L: false, R: false, P: false, N: false };
    S.ai = S.ai || { L: 0, R: 0, pl: 30, d: [3, 3] };
    const ai = S.ai;
    for (const b of tb.balls) {
      if (b.m === 'h' && b.hold === 'plunger') { if (--ai.pl > 0) o.P = true; else if (ai.pl < -2) ai.pl = 26 + Math.floor(BB.rng(S) * 14); continue; }
      if (b.m !== 't') continue;
      W.flip.forEach((F, k) => {
        const dx = (b.x - F.px) * F.dir, key = k ? 'R' : 'L';
        if (dx > -6 && dx < 64 && b.y < F.py + 44 && b.y > F.py - 26 && b.vy < 1 && !ai[key]) { ai[key] = 1; ai.d[k] = Math.floor(BB.rng(S) * 7); }
      });
    }
    for (const [k, i] of [['L', 0], ['R', 1]]) if (ai[k]) { ai[k]++; if (ai[k] > ai.d[i]) o[k] = true; if (ai[k] > ai.d[i] + 16) ai[k] = 0; }
    return o;
  },

  /* ---------------- effects and words ---------------- */
  fx(o) { const S = this.S; if (BB.ahead || !S.fx) return; if (S.fx.length > 160) S.fx.shift(); o.t = 0; S.fx.push(o); },
  // sparks at a table point (x, y, z), in a palette colour
  burst(x, y, z, c, n) { for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + Math.random() * 0.3, v = 1.5 + Math.random() * 2.5; this.fx({ k: 'spark', x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, vz: 1 + Math.random() * 2, life: 18 + (Math.random() * 10 | 0), c }); } },
  pop(n, x, y, z) { const S = this.S; if (BB.ahead || !S.pops || S.demo) return; if (S.pops.length > 12) S.pops.shift(); S.pops.push({ txt: String(n), x, y, z: z || 0, t: 0 }); },
  // the big word across the middle (with a smaller line under it)
  banner(txt, c, life, sub) { const S = this.S; if (BB.ahead || S.demo) return; S.banner = { txt, c, life: life || 90, sub: sub || '', t: 0 }; },
  stepFx() {
    const S = this.S;
    if (S.fx) for (let q = S.fx.length - 1; q >= 0; q--) { const f = S.fx[q]; f.t++; f.x += f.vx || 0; f.y += f.vy || 0; f.z += f.vz || 0; f.vz = (f.vz || 0) - 0.25; if (f.t >= f.life) S.fx.splice(q, 1); }
    if (S.pops) for (let q = S.pops.length - 1; q >= 0; q--) if (++S.pops[q].t > 50) S.pops.splice(q, 1);
    if (S.banner && ++S.banner.t > S.banner.life) S.banner = null;
    if (S.shake > 0) S.shake--;
  },

  /* ================= draw ================= */
  draw(ctx) {
    const prev = D.use(ctx), S = this.S, m = S.mode;
    try {
      if (m === 'title') this.drawTitle();
      else if (m === 'demo') { const keep = this.S; this.S = S.inner; try { if (this.S) this.drawTable(ctx, true); } finally { this.S = keep; } this.drawDemoBadge && this.drawDemoBadge(); }
      else if (m === 'cast') this.drawCast();
      else if (m === 'scores') this.drawScores();
      else if (m === 'select') this.drawSelect();
      else if (m === 'story') this.drawStory();
      else if (m === 'entry') this.drawEntry();
      else if (m === 'continue') this.drawContinue();
      else if (m === 'gameover') this.drawOver();
      else if (m === 'ending') this.drawEnding();
      else {
        this.drawTable(ctx, false);
        if (m === 'intro') this.drawIntro();
        if (m === 'bonus') this.drawBonus();
        if (m === 'sail') this.drawSail();
        if (S.tut && this.drawTut) this.drawTut();
      }
    } finally { D.use(prev); }
  },
  // the lamps from the rules (1 on, 2 slow pulse, 3 fast, 4 very slow)
  lamps() {
    const S = this.S, M = this.M(), L = {}, tb = S.tb;
    S.lanes.forEach((v, i) => { L['lane' + i] = v ? 1 : S.skill && S.skillLane === i && tb.balls.some(b => b.hold === 'plunger') ? 3 : 0; });
    tb.drop.forEach((v, i) => { L['drop' + i] = v ? 1 : 0; });
    const rampHot = S.sail || S.lockLit > 0 || S.mb || (S.boss && !S.boss.down);
    L.ramp0 = rampHot ? 3 : 4; L.ramp1 = rampHot ? 2 : 0;
    L.lock = S.lockLit > 0 && !S.mb ? 2 : 0; L.jackpot = S.mb ? 3 : 0;
    const millDone = S.goal[1] >= this.need(1);
    L.orbL0 = millDone ? 1 : 2; L.orbL1 = millDone ? 1 : 0;
    L.orbR0 = S.comboT > 0 ? 3 : (S.boss && !S.boss.down ? 2 : 4); L.orbR1 = S.comboT > 0 ? 3 : 0;
    L.saucer = 4; L.kickL = S.kick[0] ? 1 : 0; L.kickR = S.kick[1] ? 1 : 0;
    for (let k = 0; k < 5; k++) L['bx' + k] = S.bx >= k + 2 ? 1 : 0;
    L.save = S.saveT > 180 ? 1 : S.saveT > 0 ? 3 : 0;
    for (let k = 0; k < 3; k++) L['goal' + k] = S.goal[k] >= this.need(k) ? 1 : 0;
    L.sail = S.sail ? 3 : 0; L.post = tb.post ? 1 : 0;
    if (tb.tilted) for (const k in L) L[k] = 0;
    return L;
  },
  drawTable(ctx, demo) {
    const S = this.S, tb = S.tb, t = S.t;
    const sh = S.shake > 0 ? [Math.round((Math.random() - 0.5) * S.shake * 0.8), Math.round((Math.random() - 0.5) * S.shake * 0.6)] : null;
    if (sh) { ctx.save(); ctx.translate(sh[0], sh[1]); }
    const ship = { hatch: S.hatch > 0 ? 2 : S.lockLit > 0 && !S.mb ? 1 : 0, prop: (t >> 2) & 3, dx: S.ship ? S.ship.dx : 0, dy: S.ship ? S.ship.dy : 0 };
    const st = { t, balls: tb.balls, fl: tb.fl, drop: tb.drop, lamps: this.lamps(), bump: S.bump, bumpLit: S.bumpLit, sling: S.slingF, mill: S.mill, ship, post: tb.post, pull: S.pull, xb: tb.xb, boss: S.boss };
    if (this.shipOverride) this.shipOverride(st);
    R.draw(ctx, S.si || 0, st);
    this.drawFx(ctx);
    if (sh) ctx.restore();
    this.drawHud(ctx, demo);
  },
  drawFx(ctx) {
    const S = this.S;
    for (const f of S.fx || []) {
      const p = A.proj(f.x, f.y, f.z), a = 1 - f.t / f.life, s = Math.max(1, Math.round(1 + a * 2.5));
      ctx.globalAlpha = Math.min(1, a * 1.5); ctx.fillStyle = SP[f.c] || SP.white;
      ctx.fillRect(Math.round(p[0] - s / 2), Math.round(p[1] - s / 2), s, s);
    }
    ctx.globalAlpha = 1;
    for (const q of S.pops || []) {
      const p = A.proj(q.x, q.y, q.z + 10 + q.t * 0.6), a = q.t < 40 ? 1 : (50 - q.t) / 10;
      ctx.globalAlpha = Math.max(0, a); D.text(q.txt, Math.round(p[0]), Math.round(p[1]), SP.ye3, { a: 'c', sh: SP.ink }); ctx.globalAlpha = 1;
    }
  },

  /* ---------------- HUD ---------------- */
  drawHud(ctx, demo) {
    const S = this.S, t = S.t, g = ctx;
    // the top band over the sky: score, ball, hi-score
    K().dith(0, 0, SW, 30, SP.ink, 9); g.fillStyle = SP.ink; g.fillRect(0, 30, SW, 2);
    D.text('SCORE', 8, 4, SP.ye2, { sh: SP.ink });
    D.text(String(S.score || 0).padStart(9, ' '), 8, 13, SP.white, { s: 2, sh: SP.ink });
    if (!S.tut) {
      D.text('BALL', 196, 4, SP.cy3, { sh: SP.ink });
      for (let k = 0; k < Math.min(S.boss && !S.boss.down ? 6 : 9, S.lives || 0); k++) { const on = k >= (S.ballNo || 1) - 1; const x = 198 + k * 14, y = 18; K().disc(x + 5, y + 4, 5, SP.ink); K().disc(x + 5, y + 4, 4, on ? (k === S.ballNo - 1 ? SP.white : SP.mt3) : SP.ink3); if (on) D.rect(x + 3, y + 1, 2, 2, SP.white); }
    }
    D.text('HI', 470, 4, SP.pk2, { sh: SP.ink }); D.text(String(this.hiScore()).padStart(9, ' '), 632, 4, SP.st4, { a: 'r', sh: SP.ink });
    D.text('ISLE ' + ((S.si || 0) + 1) + '/5', 632, 16, SP.mn3, { a: 'r', sh: SP.ink });
    if (S.tut) D.text('TRAINING', 632, 16, SP.ye2, { a: 'r', sh: SP.ink });
    // the mission card at the right: the island's three goals, the locks, the bonus multiplier
    if (!S.tut || S.tut.cardOn) this.drawMission(g);
    // the tilt warning
    if (S.tilt > 0 && !S.tb.tilted && (t >> 3) & 1) D.text(S.tilt >= T.TILT - 1 ? 'DANGER' : 'CAREFUL', 320, 444, SP.red3, { a: 'c', s: 2, sh: SP.ink });
    // the plunger's strength, beside the lane
    if (S.tb.balls.some(b => b.hold === 'plunger') && S.mode === 'play' && !demo) {
      const x = 612, y0 = 360, h = 90, f = S.pull;
      g.fillStyle = SP.ink; g.fillRect(x - 2, y0 - 2, 12, h + 4); g.fillStyle = SP.ink3; g.fillRect(x, y0, 8, h);
      const fh = Math.round(h * f); g.fillStyle = f > 0.85 ? SP.red2 : f > 0.5 ? SP.ye2 : SP.mn2; g.fillRect(x, y0 + h - fh, 8, fh);
      if (!S.autoL && f === 0 && (t >> 4) & 1) D.text(IN.last === 'touch' ? 'HOLD ▶' : 'HOLD ↓', x + 6, y0 - 14, SP.ye3, { a: 'r', sh: SP.ink });
      if (S.skill) D.text('SKILL SHOT', 320, 452, (t >> 3) & 1 ? SP.ye3 : SP.ye1, { a: 'c', sh: SP.ink });
    }
    // the boss's life
    if (S.boss && !S.boss.down && S.boss.in > 0.5) {
      const B = S.boss, x = 296, y = 4, w = 150;
      D.text('CAPTAIN GUSTO', x + w / 2, y, SP.red3, { a: 'c', sh: SP.ink });
      g.fillStyle = SP.ink; g.fillRect(x - 2, y + 12, w + 4, 10); g.fillStyle = SP.red0; g.fillRect(x, y + 14, w, 6);
      g.fillStyle = B.hitT > 0 && (B.hitT >> 1) & 1 ? SP.white : SP.red2; g.fillRect(x, y + 14, Math.round(w * B.hp / B.max), 6);
      for (let k = 1; k < B.max; k++) { g.fillStyle = SP.ink; g.fillRect(x + Math.round(w * k / B.max), y + 14, 1, 6); }
    }
    // the big word
    const bn = S.banner;
    if (bn) {
      const k = bn.t / bn.life, a = bn.t < 6 ? bn.t / 6 : k > 0.85 ? (1 - k) / 0.15 : 1;
      const y = 196, col = { ye: [SP.ye4, SP.ye3, SP.ye2, SP.ye1], cy: [SP.cy4, SP.cy3, SP.cy2, SP.cy1], red: [SP.red3, SP.red3, SP.red2, SP.red1], or: [SP.or3, SP.or3, SP.or2, SP.or1], pk: [SP.pk3, SP.pk2, SP.pk2, SP.pk1], mn: [SP.mn3, SP.mn2, SP.mn2, SP.mn1], pu: [SP.pu4, SP.pu3, SP.pu3, SP.pu2] }[bn.c] || [SP.white];
      g.globalAlpha = Math.max(0, a);
      K().dith(0, y - 14, SW, bn.sub ? 76 : 58, SP.ink, 8);
      const sc = bn.txt.length > 12 ? 3 : 4, pop = bn.t < 8 ? (8 - bn.t) * 0.12 : 0;
      K().big(bn.txt, 320, y - Math.round(pop * 10), { s: sc, fill: col, ol: SP.ink, ow: 2, sh: SP.ink, sd: 2, a: 'c', ital: 3, fx: i => ({ dy: Math.round(Math.sin(t * 0.25 + i * 0.7) * (bn.t < 30 ? 2 : 0)) }) });
      if (bn.sub) D.text(bn.sub, 320, y + sc * 8 + 10, SP.white, { a: 'c', s: bn.sub.length > 24 ? 1 : 2, sh: SP.ink });
      g.globalAlpha = 1;
    }
  },
  drawMission(g) {
    const S = this.S, x = 548, y = 40, w = 88, t = S.t;
    const rows = [['SKY', 0, SP.red2], ['MILL', 1, SP.mn2], ['BRIDGE', 2, SP.cy2]];
    const h = 152;
    g.fillStyle = SP.ink; g.fillRect(x - 2, y - 2, w + 4, h + 4);
    g.fillStyle = SP.ink2; g.fillRect(x, y, w, h); K().dith(x, y, w, h, SP.ink, 4);
    g.fillStyle = S.sail ? SP.ye2 : SP.st2; g.fillRect(x, y, w, 2);
    D.text('GOALS', x + w / 2, y + 5, S.sail ? SP.ye3 : SP.st4, { a: 'c', sh: SP.ink });
    rows.forEach(([nm, k, c], i) => {
      const yy = y + 18 + i * 30, need = this.need(k), have = Math.min(S.goal[k], need), done = have >= need;
      D.text(nm, x + 4, yy, done ? SP.ye3 : SP.st5, { sh: SP.ink });
      D.text(done ? 'OK' : have + '/' + need, x + w - 4, yy, done ? SP.ye3 : SP.st4, { a: 'r', sh: SP.ink });
      g.fillStyle = SP.ink; g.fillRect(x + 4, yy + 11, w - 8, 6); g.fillStyle = SP.ink3; g.fillRect(x + 5, yy + 12, w - 10, 4);
      g.fillStyle = done ? SP.ye2 : c; g.fillRect(x + 5, yy + 12, Math.round((w - 10) * have / need), 4);
    });
    const yy = y + 110;
    if (S.sail) { if ((t >> 3) & 1) D.text('SET SAIL', x + w / 2, yy, SP.ye3, { a: 'c', sh: SP.ink }); }
    else if (S.boss && !S.boss.down) D.text('PIRATE!', x + w / 2, yy, (t >> 3) & 1 ? SP.red3 : SP.red2, { a: 'c', sh: SP.ink });
    else if (S.mb) D.text('MULTIBALL', x + w / 2, yy, SP.ye3, { a: 'c', sh: SP.ink });
    else {
      D.text('LOCK', x + 4, yy, SP.or3, { sh: SP.ink });
      for (let k = 0; k < this.M().locks; k++) { const on = k < S.locked, lit = !on && k < S.locked + S.lockLit; K().disc(x + 52 + k * 11, yy + 3, 4, SP.ink); K().disc(x + 52 + k * 11, yy + 3, 3, on ? SP.or3 : lit && (t >> 3) & 1 ? SP.or1 : SP.ink3); }
    }
    D.text('BONUS', x + 4, yy + 16, SP.pk2, { sh: SP.ink }); D.text('X' + (S.bx || 1), x + w - 4, yy + 16, SP.white, { a: 'r', sh: SP.ink });
    if (S.lives && S.ballNo && !S.tut && S.kick) { D.text('KICK', x + 4, yy + 28, SP.red3, { sh: SP.ink }); for (let k = 0; k < 2; k++) { D.rect(x + 60 + k * 12, yy + 28, 8, 7, SP.ink); D.rect(x + 61 + k * 12, yy + 29, 6, 5, S.kick[k] ? SP.red2 : SP.ink3); } }
  },
};
window.SkyGame = G;
BB.add(G);
})();
