/* METEOR SURF (流星サーフ; internal id 'meteor') — a surfing game in a wave of light, for the BITBOX high-resolution
   board (YOKO 640×480). claude/bitbox-meteor-spec.md is the spec.
   Nova rides the Meteor Wave, a half-pipe of light that bends and climbs through space and now and then closes over into
   a barrel. The lever carves her up and down the walls (pump with the swing: push the way she is going); over the lip
   she flies, and in the air the lever spins (← →) and flips (↑ ↓) her, A grabs the board. Land square (the board
   along the wave, either way round, upright) and the trick scores; land crooked and she wipes out. Tricks chained
   without a wipe-out build the combo; the stars she picks up and her tricks fill the COMET gauge, and B burns it for a
   METEOR BOOST. The clock runs down; the checkpoints give time; the end of the wave clears the stage.
   tube.js keeps the shape of the wave, render.js draws it, actor.js/models.js the people, stages.js the five waves,
   screens.js the screens round the play. Every bit of play lives in S (plain JSON, seeded): draw() only reads it. */
(function () {
'use strict';
const { D, IN } = BB;
const T = window.MeteorTube, R = window.MeteorRender, A = window.MeteorActor, Mo = window.MeteorModels, ST = window.MeteorStages;
const SW = 640, SH = 480, RECKEY = 'meteor', TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const sgn = v => v < 0 ? -1 : v > 0 ? 1 : 0;
const wrapA = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const smooth = q => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); };

/* ---------------- the feel (claude/bitbox-meteor-spec.md §2 keeps the values and why) ---------------- */
const G = 0.0019;            // gravity, units/frame² (the pipe's radius is 1)
const CARVE = 0.0022;        // the lever's push along the wall, with the swing (2026-12-15: 0.00125 → 0.0022, こあ「わかりづらい」: holding one way now climbs to the lip in about a second)
const BRAKE = 0.0005;        // against it (0.0008 → 0.0005)
const FRICT = 0.9965;        // the swing's loss a frame
const DZ = 1.08;             // the camera rides this far behind Nova
const SPIN = 0.17, SPINA = 0.028, FLIP = 0.16, FLIPA = 0.03;   // spin / flip rates (rad/frame) and how fast they come up (2026-12-15: flip 0.135/0.022 → 0.16/0.03)
const YTOL = 0.52, PTOL = 0.75, PERF = 0.2;   // landing: how far off square the board may be (spin, flip), and "perfect"
const HOPV = 0.042;          // A on the wall: a hop off it
const COMBO_T = 200;         // frames a combo waits for the next trick
const BOOST_T = 200;         // a METEOR BOOST lasts
const PTS = { shard: 50, hoop: 500, rock: 300, jelly: 400 };
const BOSSZ = 5.2;          // Don Glutton swims this far ahead of her in his throat

const TRICK_SPIN = ['', '180', '360', '540', '720', '900', '1080', '1260', '1440'];
const GRABS = ['COMET GRAB', 'NOVA GRAB', 'STARFISH', 'MOON GRAB'];

/* ================= the game ================= */
const Gm = {
  id: 'meteor', name: 'METEOR SURF', screen: 'yoko', w: SW, h: SH, color: '#ff6fb5',
  get music() { return window.MeteorMusic; },
  get cab() { return window.METEOR_CAB || null; },
  resumeSong(S) { return this.bgm(); },
  saveLabel(S) { return 'WAVE ' + (S.stage + 1) + (S.round > 1 ? ' / ROUND ' + S.round : ''); },
  padLabels: { a: 'msGrab', b: 'msBoost' },
  howKeys(touch) {
    return touch ? [['✚ ← →', 'mkCarve'], ['✚ (AIR)', 'mkTrick'], ['A', 'mkGrab'], ['B', 'mkBoost'], ['TIME', 'mkTime']]
      : [['← → / A D', 'mkCarve'], ['← → ↑ ↓ (AIR)', 'mkTrick'], ['Z / Space', 'mkGrab'], ['X / Shift', 'mkBoost'], ['TIME', 'mkTime']];
  },
  get i18n() { return window.MeteorI18n || {}; },
  logoAt: [320, 120],
  glow: 0,   // its own bloom (render.js), on the hall's glow setting
  S: null, L: null, C: null,
  boot() { this.S = this.attractState(); },
  attractState() { return { mode: 'title', t: 0 }; },
  boardKey(gm) { return gm === 'arcade' ? RECKEY + '-arcade' : gm === 'easy' ? RECKEY + '-easy' : RECKEY; },
  scores(gm) {
    if (gm == null) gm = this.S && this.S.gm || 'normal';
    const r = BB.load();
    return (r.scores && r.scores[this.boardKey(gm)]) || [['NVA', 2000000], ['TSB', 1500000], ['GLT', 1200000], ['MTR', 1000000], ['SRF', 800000], ['STR', 600000], ['WAV', 400000], ['LIP', 300000], ['AIR', 200000], ['BIT', 100000]].map(([n, s]) => ({ n, s }));
  },
  hi(gm) { return this.scores(gm)[0].s; },
  def() { const S = this.S; return S.tut ? window.MeteorTutorial[S.tut.i] : ST.STAGES[S.stage]; },
  bgm() { const S = this.S; if (!S) return 'title'; if (S.tut) return 'st1'; return S.boss && S.boss.on ? 'boss' : this.def().music; },
  selectMode() { const r = BB.load(), g = r.gm && r.gm[RECKEY], fresh = !(r.plays && r.plays[RECKEY]) && !(r.tut && r.tut[RECKEY]); this.S = { mode: 'select', t: 0, sel: fresh ? 3 : g === 'easy' ? 0 : g === 'arcade' ? 2 : 1 }; },
  newGame(gm) {
    gm = gm === 'arcade' || gm === 'easy' ? gm : 'normal';
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    this.S = { mode: 'opening', t: 0, sp: 0, stage: 0, round: 1, score: 0, nextLife: 1e12, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm, cont: gm === 'easy' ? 3 : 2, conts: 0, best: 0, tricks: 0 };
    BB.dipRun(this.S, this.id);
    Chip.stop(); Chip.play('story');
  },
  // SW1's LIVES row is the time the clock starts with here (dipLivesV, seconds added to each wave's own)
  dipLives: 'START TIME', dipLivesV: [-8, 0, 8, 16], dipExt: 'BONUS TIME',
  timeAdd() { const d = BB.dip ? BB.dip(this.id) : null; return d ? this.dipLivesV[d.lives] || 0 : 0; },
  pace() { const S = this.S; return (S.gm === 'easy' ? 0.92 : S.gm === 'arcade' ? 1.05 : 1) * (1 + (S.round - 1) * 0.06) * BB.rk(S, 0.04); },

  /* ---------------- a wave ---------------- */
  level() {
    const d = this.def();
    const C = T.build(d.secs);
    // the course's heading as it goes (for the sky)
    C.HEAD = new Float32Array(C.N + 1); C.HP = new Float32Array(C.N + 1);
    for (let i = 0; i < C.N; i++) { C.HEAD[i + 1] = C.HEAD[i] + C.YAW[i]; C.HP[i + 1] = C.HP[i] + C.PIT[i]; }
    return { C, things: d.things || ST.furnish(d.i, C), look: d.look };
  },
  lvKey(S) { return S.tut ? 't' + S.tut.i : 's' + S.stage; },
  ensure() { const S = this.S; if (!S || S.stage == null) return false; const k = this.lvKey(S); if (this.Lk !== k || !this.L) { this.L = this.level(); this.C = this.L.C; this.Lk = k; } return !!S.P; },
  loadStage() {
    const S = this.S, d = this.def();
    this.L = this.level(); this.C = this.L.C; this.Lk = this.lvKey(S); this._tail = null;
    const clk = d.clock || { start: 60, v: 0.3, gates: [] };
    S.P = { s: 8, v: clk.v * 0.6, a: 0, w: 0, air: 0, x: 0, y: -1, vx: 0, vy: 0, yaw: 0, yv: 0, pit: 0, pv: 0, grab: 0, grabT: 0, wipe: 0, inv: 0, hop: 0, carve: 0, lean: 0, crouch: 0, look: 0.8, boostT: 0, perfT: 0, top: 0, peak: 0, air0: 0, spun: 0, flipped: 0, landT: 0, mouth: 0 };
    S.cam = { c: 0, r: 1, lift: 0, f: 380, roll: 0, shake: 0 };
    S.got = {}; S.fx = []; S.pops = []; S.trail = [];
    S.combo = { n: 0, pts: 0, t: 0, list: [] }; S.trick = null; S.gauge = S.gauge || 0;
    S.time = Math.round((clk.start + (S.tut ? 999 : this.timeAdd())) * 60 * (S.gm === 'easy' ? 1.2 : S.gm === 'arcade' ? 0.92 : 1)); S.gate = 0; S.flash = 0; S.shards = 0; S.airs = 0; S.trickPts = 0;
    S.vBase = clk.v * this.pace(); S.ext = null; S.boss = d.boss ? { on: 0, hp: 100, t: 0, hit: 0, spit: 0, mouth: 0, dead: 0 } : null;
    S.mode = S.tut ? 'ready' : 'intro'; S.t = 0;
    if (S.tut) { if (this.onTut) this.onTut(); return; }
    if (S.att) return;
    Chip.stop(); Chip.play('start');
  },

  /* ================= step ================= */
  step() {
    const S = this.S; S.t++;
    this.ensure();
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores' || S.mode === 'demo') return this.stepAttract();
    if (S.mode === 'entry') return this.stepEntry();
    if (S.mode === 'select') return this.stepSelect();
    if (S.mode === 'continue') return this.stepContinue();
    if (S.mode === 'gameover') { if (S.t > (S.fin ? 900 : 360) || (S.t > (S.fin ? 150 : 60) && (IN.p('a') || IN.p('st')))) this.afterGame(); return; }
    if (S.mode === 'opening' || S.mode === 'ending') return this.stepStory();
    if (S.mode === 'intro') { this.idle(); if (S.t > 180 || (S.t > 40 && IN.p('st'))) { S.mode = 'ready'; S.t = 0; } return; }
    if (S.mode === 'ready') { if (S.t === 1) Chip.play(this.bgm()); this.idle(); if (S.t > 70) { S.mode = 'play'; S.t = 0; } return; }
    if (S.mode === 'timeup') { this.stepTimeUp(); return; }
    if (S.mode === 'clear') return this.stepClear();
    if (S.mode === 'play') return this.stepPlay();
  },
  // before the start: she rides the bottom gently, the camera settles
  idle() { const S = this.S, P = S.P; P.v = S.vBase * 0.55; P.s += P.v; P.a = Math.sin(S.t * 0.03) * 0.15; P.crouch = 0.35; this.camera(); this.stepFx(); this.stepTail(); },
  input() {
    const S = this.S;
    if (S.att) return this.pilot();
    return { l: IN.h('l'), r: IN.h('r'), u: IN.h('u'), d: IN.h('d'), a: IN.h('a'), ap: IN.p('a'), bp: IN.p('b') };
  },
  stepPlay() {
    const S = this.S, P = S.P, I = this.input(), C = this.C;
    if (S.flash > 0) S.flash--;
    // the clock
    if (!S.tut && !S.att && !(S.boss && S.boss.dead)) { S.time--; if (S.time <= 600 && S.time > 0 && S.time % 60 === 0) this.sfx('hurry'); if (S.time <= 0) { S.time = 0; this.timeUp(); return; } }
    // the forward speed: toward the wave's pace, up with a perfect landing and the boost, down after a wipe-out
    let vt = S.vBase * (1 + (P.perfT > 0 ? 0.18 : 0) + (P.boostT > 0 ? 0.55 : 0));
    if (P.wipe) vt *= 0.25;
    P.v += (vt - P.v) * (vt > P.v ? 0.03 : 0.015);
    if (P.perfT > 0) P.perfT--; if (P.boostT > 0) P.boostT--; if (P.inv > 0) P.inv--;
    // B: the boost, once the gauge is full
    if (I.bp && S.gauge >= 100 && !P.wipe) { S.gauge = 0; P.boostT = BOOST_T; P.inv = BOOST_T; this.sfx('boost'); S.cam.shake = 14; this.pop(P, 'METEOR BOOST!', '#ffe14d', 90); }
    else if (I.bp && !P.wipe) this.sfx('nope');
    if (P.wipe) this.stepWipe(I);
    else if (P.air) this.stepAir(I);
    else this.stepWall(I);
    P.s += P.v;
    // the boss's throat: the wave goes round and round
    if (S.boss) this.stepBoss(I);
    this.things();
    this.camera(); this.stepFx(); this.stepTail(); this.stepCombo();
    // the gates and the end
    if (!S.boss) {
      const goal = this.L.things.find(o => o.k === 'goal');
      if (goal && P.s >= goal.s) { if (S.att) { this.rideStart((S.stage + 1) % 4); return; } this.toClear(); }
    }
    if (S.tut && this.stepTut) this.stepTut(I);
  },
  // on the wall: the swing up and down it
  stepWall(I) {
    const S = this.S, P = S.P, lip = T.lipAt(this.C, P.s), barrel = lip > 3.0;
    const lr = (I.r ? 1 : 0) - (I.l ? 1 : 0);
    const slick = this.def().look && this.def().look.id === 'comet' ? 0.75 : 1;
    P.w += -G * Math.sin(P.a);
    if (lr) { const with_ = sgn(P.w) === lr || Math.abs(P.w) < 0.006; P.w += lr * (with_ ? CARVE : BRAKE) * slick * (S.gm === 'easy' ? 1.15 : 1); }
    P.w *= FRICT;
    P.w = clamp(P.w, -0.11, 0.11);
    P.a += P.w;
    P.carve += ((lr ? lr * 0.5 : 0) + P.w * 6 - P.carve) * 0.15;
    P.crouch += (((I.d || (lr && sgn(P.w) === lr)) ? 0.75 : 0.3) - P.crouch) * 0.12;
    P.lean += (lr * 0.6 - P.lean) * 0.1;
    P.yaw *= 0.8; P.pit *= 0.8;
    const an = wrapA(P.a);
    // over the lip: up into the air
    if (!barrel && Math.abs(an) >= lip) {
      const al = sgn(an) * lip; P.a = P.a - an + al;
      this.takeOff(Math.cos(al) * P.w, Math.sin(al) * P.w, true);
      return;
    }
    // too slow up a steep wall or the roof of a barrel: she falls off it
    if (Math.cos(an) < -0.05 && P.w * P.w + G * Math.cos(an) < 0) { this.takeOff(Math.cos(an) * P.w, Math.sin(an) * P.w, false); return; }
    // A: a hop
    if (I.ap) { const n = [-Math.sin(an), Math.cos(an)]; this.takeOff(Math.cos(an) * P.w + n[0] * HOPV, Math.sin(an) * P.w + n[1] * HOPV, false, true); this.sfx('hop'); return; }
    P.x = Math.sin(P.a); P.y = -Math.cos(P.a);
    if (Math.abs(P.w) > 0.04 && S.t % 9 === 0) this.sfx('carve');
  },
  takeOff(vx, vy, lip, hop) {
    const S = this.S, P = S.P, an = wrapA(P.a);
    P.air = 1; P.x = Math.sin(an) * 0.995; P.y = -Math.cos(an) * 0.995; P.vx = vx; P.vy = vy;
    P.yv = 0; P.pv = 0; P.spun = 0; P.flipped = 0; P.grabT = 0; P.top = 0; P.air0 = S.t; P.hop = hop ? 1 : 0; P.lipOut = lip ? 1 : 0; P.yaw0 = P.yaw; P.pit0 = P.pit;
    if (lip) { this.sfx('air'); S.airs++; }
  },
  stepAir(I) {
    const S = this.S, P = S.P, lr = (I.r ? 1 : 0) - (I.l ? 1 : 0), ud = (I.d ? 1 : 0) - (I.u ? 1 : 0);
    P.vy -= G; P.x += P.vx; P.y += P.vy;
    const r = Math.hypot(P.x, P.y);
    P.a = P.a - wrapA(P.a) + Math.atan2(P.x, -P.y);
    P.top = Math.max(P.top, 1 - r);
    const easy = S.gm === 'easy' ? 1 : 0;
    // spin (← →) and flip (↑ ↓); let go and the board turns to the nearest square
    // let go past a third of the way to the next half turn (spin) or whole turn (flip) and it carries on round to it
    // (2026-12-15, こあ「わかりづらい」: before, it rounded to the nearest, so a short flip fell back to none)
    const commit = (v, unit, vel, k) => { const u = v / unit, d = sgn(vel); return (Math.abs(vel) < 0.02 ? Math.round(u) : d > 0 ? Math.ceil(u - k) : Math.floor(u + k)) * unit; };
    if (lr) P.yv += (lr * SPIN - P.yv) * SPINA * 3; else { const tgt = commit(P.yaw, Math.PI, P.yv, 0.3); P.yv += ((tgt - P.yaw) * (0.09 + easy * 0.04) - P.yv) * 0.25; }
    if (ud) P.pv += (ud * FLIP - P.pv) * FLIPA * 3; else { const tgt = commit(P.pit, TAU, P.pv, 0.25); P.pv += ((tgt - P.pit) * (0.08 + easy * 0.04) - P.pv) * 0.25; }
    P.yaw += P.yv; P.pit += P.pv;
    // A held: the grab
    if (I.a && !P.hop) { P.grab = Math.min(1, P.grab + 0.18); P.grabT++; if (P.grabT === 6) this.sfx('grab'); } else P.grab = Math.max(0, P.grab - 0.2);
    P.crouch += ((P.grab > 0.3 ? 0.9 : 0.55) - P.crouch) * 0.15;
    P.lean *= 0.9;
    // back on the wall (moving out to it, inside the lip)
    const rv = (P.x * P.vx + P.y * P.vy) / (r || 1);
    if (r >= 1 && rv > 0) this.land();
  },
  land() {
    const S = this.S, P = S.P, an = Math.atan2(P.x, -P.y), lip = T.lipAt(this.C, P.s);
    const al = lip < 3.0 ? clamp(an, -lip + 0.02, lip - 0.02) : an;
    P.a = P.a - wrapA(P.a) + al; P.air = 0;
    const tang = P.vx * Math.cos(al) + P.vy * Math.sin(al);
    P.w = clamp(tang, -0.1, 0.1);
    P.x = Math.sin(al); P.y = -Math.cos(al);
    const ey = Math.abs(P.yaw - Math.round(P.yaw / Math.PI) * Math.PI), ep = Math.abs(P.pit - Math.round(P.pit / TAU) * TAU);
    const tol = S.gm === 'easy' ? 1.25 : S.gm === 'arcade' ? 0.9 : 1;
    const spins = Math.round(Math.abs(P.yaw - (P.yaw0 || 0)) / Math.PI), flips = Math.round(Math.abs(P.pit - (P.pit0 || 0)) / TAU);
    if (ey > YTOL * tol || ep > PTOL * tol) { this.wipeOut('crooked'); return; }
    // square: the board back to its line, the trick scored
    P.yaw = Math.round(P.yaw / Math.PI) * Math.PI; P.pit = Math.round(P.pit / TAU) * TAU;
    // keep the numbers small (fakie is a yaw of π; whole turns are dropped)
    P.yaw = wrapA(P.yaw); P.pit = 0;
    P.landT = 14; S.cam.shake = Math.max(S.cam.shake, 4);
    const perfect = ey < PERF && ep < PERF * 1.5;
    const airT = S.t - P.air0;
    // a hop, or a little air over the lip with nothing done in it, is no trick
    if ((P.hop || airT < 16) && !spins && !flips && P.grabT <= 10) { this.sfx('land'); return; }
    this.trickDone(spins, flips, P.grabT, airT, P.top, perfect, P.grab > 0.4);
  },
  trickDone(spins, flips, grabT, airT, top, perfect, sketchy) {
    const S = this.S, P = S.P;
    const parts = [];
    let pts = 0;
    if (spins) { parts.push((P.yv >= 0 ? 'FRONT ' : 'BACK ') + TRICK_SPIN[Math.min(8, spins)]); pts += [0, 200, 500, 900, 1500, 2300, 3300, 4500, 6000][Math.min(8, spins)]; }
    if (flips) { parts.push(flips > 1 ? (['', '', 'DOUBLE ', 'TRIPLE ', 'QUAD '][Math.min(4, flips)]) + 'FLIP' : (P.pv >= 0 ? 'FRONTFLIP' : 'BACKFLIP')); pts += [0, 1200, 3000, 5500, 9000][Math.min(4, flips)]; }
    if (grabT > 10) { parts.push(GRABS[(S.airs + spins) % GRABS.length]); pts += Math.min(2500, grabT * 25); }
    if (!parts.length) { parts.push(top > 0.5 ? 'BIG AIR' : 'AIR'); }
    pts += Math.round(top * 800) + Math.round(airT * 4);
    if (perfect) pts = Math.round(pts * 1.5);
    if (sketchy) pts = Math.round(pts * 0.5);
    pts = Math.round(pts / 10) * 10;
    const name = parts.join(' + ');
    // the combo
    const Cb = S.combo; Cb.n++; Cb.pts += pts; Cb.t = COMBO_T; Cb.list.push(name); if (Cb.list.length > 4) Cb.list.shift();
    S.trick = { name, pts, perfect, sketchy, t: 0, n: Cb.n };
    S.gauge = Math.min(100, S.gauge + 6 + spins * 4 + flips * 10 + (perfect ? 6 : 0));
    S.trickPts += pts; S.tricks = (S.tricks || 0) + 1;
    if (perfect) { P.perfT = 70; this.sfx('perfect'); this.burst(P, '#ffffff', 16); } else this.sfx(sketchy ? 'sketchy' : 'land');
    if (S.boss && S.boss.on && !S.boss.dead) this.bossHit(pts, spins + flips * 2);
    if (S.tut) S.tut.trick = { spins, flips, grabT, perfect };
  },
  stepCombo() {
    const S = this.S, Cb = S.combo; if (S.trick) S.trick.t++;
    if (Cb.n && !S.P.air && --Cb.t <= 0) this.bank();
  },
  // the combo cashed in: its points × its length
  bank() {
    const S = this.S, Cb = S.combo; if (!Cb.n) return;
    const tot = Cb.pts * Math.min(10, Cb.n);
    this.addScore(tot);
    if (Cb.n > 1) { S.banked = { n: Cb.n, tot, t: 0 }; this.sfx('bank'); }
    Cb.n = 0; Cb.pts = 0; Cb.list = []; Cb.t = 0;
  },
  wipeOut(why) {
    const S = this.S, P = S.P;
    if (P.inv > 0 && why !== 'crooked') return;
    P.wipe = 70; P.why = why; P.air = 0; P.grab = 0; P.yv = 0; P.pv = 0;
    const an = Math.atan2(P.x || Math.sin(P.a), -(P.y || -Math.cos(P.a))); P.a = P.a - wrapA(P.a) + an;
    P.w *= 0.3;
    S.combo.n = 0; S.combo.pts = 0; S.combo.list = []; S.trick = { name: 'WIPEOUT!', pts: 0, wipe: 1, t: 0 };
    S.cam.shake = 16; this.sfx('wipe'); this.burst(P, '#ff6fb5', 20);
    if (S.tut) S.tut.wiped = 1;
  },
  stepWipe(I) {
    const S = this.S, P = S.P;
    P.w += -G * Math.sin(P.a); P.w *= 0.96; P.a += P.w;
    P.yaw += 0.35 * (P.wipe / 70); P.pit += 0.12 * (P.wipe / 70);
    P.x = Math.sin(P.a); P.y = -Math.cos(P.a);
    if (--P.wipe <= 0) { P.wipe = 0; P.yaw = 0; P.pit = 0; P.inv = 90; P.crouch = 0.6; }
  },
  sfx(n) { if (!this.S.att) Chip.sfx(n); },
  addScore(n) { const S = this.S; if (S.tut) return; S.score += n; },
  pop(P, txt, c, life, at) { this.S.pops.push({ txt, c, t: 0, life: life || 60, x: at ? at[0] : null, y: at ? at[1] : null }); },
  burst(P, c, n) { const S = this.S; for (let k = 0; k < n; k++) S.fx.push({ k: 'spark', s: P.s, a: P.a + (Math.random() - 0.5) * 0.4, r: 0.92 - Math.random() * 0.2, vs: (Math.random() - 0.3) * 0.1, va: (Math.random() - 0.5) * 0.04, vr: -Math.random() * 0.02, t: 0, life: 24 + (Math.random() * 20 | 0), c }); },

  /* ---------------- the things on the wave ---------------- */
  things() {
    const S = this.S, P = S.P, L = this.L;
    const ps = P.s, an = wrapA(P.a), pr = Math.hypot(P.x, P.y) || 1;
    for (const o of L.things) {
      if (o.s < ps - 3) continue; if (o.s > ps + 3) break;
      if (S.got[o.i]) continue;
      const ds = Math.abs(o.s - ps);
      if (o.k === 'shard') {
        if (ds < 0.6 && Math.abs(wrapA(o.a - an)) < 0.2 && pr > 0.8) { S.got[o.i] = 1; S.shards++; this.addScore(PTS.shard); S.gauge = Math.min(100, S.gauge + 2); this.sfx('shard' + Math.min(9, (S.chain = (S.chainT > 0 ? (S.chain || 0) + 1 : 0)))); S.chainT = 40; }
      } else if (o.k === 'hoop') {
        // through the hoop: in the air, near its height over the lip
        if (ds < 0.5 && P.air) { const hx = Math.sin(o.a) * (1 - o.h), hy = -Math.cos(o.a) * (1 - o.h); if (Math.hypot(P.x - hx, P.y - hy) < 0.3) { S.got[o.i] = 1; this.addScore(PTS.hoop); S.time += 120; S.gauge = Math.min(100, S.gauge + 12); this.pop(P, 'HOOP +2 SEC', '#7ef6ff', 60); this.sfx('hoop'); } }
      } else if (o.k === 'rock' || o.k === 'crystal') {
        if (ds < 0.45 && !P.wipe && Math.abs(wrapA(o.a - an)) < 0.2 && pr > 0.88) {
          if (P.boostT > 0) { S.got[o.i] = 1; if (S.tut) S.tut.smash++; this.addScore(PTS.rock); this.sfx('smash'); this.burst(P, '#ffb070', 14); this.pop(P, 'SMASH! 300', '#ffb070', 50); }
          else if (P.inv <= 0) { S.got[o.i] = 1; this.wipeOut('rock'); }
        }
      } else if (o.k === 'jelly') {
        if (ds < 0.5 && P.air && !P.wipe) { const jx = Math.sin(o.a) * (1 - o.h), jy = -Math.cos(o.a) * (1 - o.h); if (Math.hypot(P.x - jx, P.y - jy) < 0.24) { S.got[o.i] = 1; if (P.boostT > 0) { this.addScore(PTS.jelly); this.sfx('boing'); } else if (P.inv <= 0) this.wipeOut('jelly'); } }
      } else if (o.k === 'gate') {
        if (ps >= o.s) { S.got[o.i] = 1; if (S.tut) S.tut.gates++; const add = Math.round(o.sec * 60 * (S.gm === 'arcade' ? 0.9 : 1)); S.time += add; S.ext = { sec: Math.round(add / 60), t: 0 }; this.sfx('gate'); S.flash = 10; }
      } else if (o.k === 'flare') {
        // a flare: warns for a second (a shimmer along its band), then burns along it for a second
        const d = o.s - ps;
        if (d < 26 && !o.lit) { o.lit = 1; }
      }
    }
    if (S.chainT > 0) S.chainT--;
    // flares burning across the pipe ahead (stage 3): a band of the wall at its angle; on it = a wipe-out
    for (const o of L.things) {
      if (o.k !== 'flare' || o.s < ps - 2 || o.s > ps + 30) continue;
      const ph = this.flarePhase(o);
      if (ph > 1 && ph < 2 && Math.abs(o.s - ps) < 6 && !P.air && Math.abs(wrapA(o.a - an)) < o.w * 0.5 && !P.wipe && P.inv <= 0 && P.boostT <= 0) this.wipeOut('flare');
    }
  },
  // a flare's phase by how far ahead it is: 0..1 warning (shimmer), 1..2 burning, 2+ out
  flarePhase(o) { const d = o.s - this.S.P.s; return d > 22 ? 0 : d > 10 ? (22 - d) / 12 : d > -4 ? 1 + (10 - d) / 14 : 2.5; },
  stepFx() {
    const S = this.S;
    for (const f of S.fx) { f.t++; f.s += f.vs || 0; f.a += f.va || 0; f.r += f.vr || 0; }
    S.fx = S.fx.filter(f => f.t < f.life);
    for (const p of S.pops) p.t++; S.pops = S.pops.filter(p => p.t < p.life);
    if (S.ext) { S.ext.t++; if (S.ext.t > 120) S.ext = null; }
    if (S.banked) { S.banked.t++; if (S.banked.t > 100) S.banked = null; }
  },
  // the trail the board leaves on the wave
  stepTail() {
    const S = this.S, P = S.P;
    if (!P.wipe) { S.trail.push([P.s, P.a, Math.hypot(P.x, P.y) || 1, P.boostT > 0 ? 1 : 0]); }
    if (S.trail.length > 26) S.trail.shift();
  },
  // the camera rides behind her and above her (toward the pipe's axis), turning round the pipe with her, so she stays
  // low in the middle of the screen and the wave rolls round her; the roll keeps a little of her height on a half-pipe
  // (the lips tilt), all of it in a barrel (the wave turns right over)
  camera() {
    const S = this.S, P = S.P, cm = S.cam, lip = T.lipAt(this.C, P.s - DZ);
    const bk = smooth((lip - 2.6) / 0.8);
    const r = P.air ? Math.hypot(P.x, P.y) : 1, k = P.air ? 0.12 : 0.14;
    if (bk > 0.5) cm.c += wrapA(P.a - cm.c) * k;   // a barrel: round and round with her
    else {   // a half-pipe: never round over the top (a flight across from lip to lip swings the camera back through the bottom)
      const cw = wrapA(cm.c), tgt = clamp(wrapA(P.a), -lip, lip);
      cm.c = cw + (tgt - cw) * k;
    }
    cm.r += (r - (cm.r == null ? 1 : cm.r)) * 0.28;
    cm.lift += ((P.air ? (1 - r) : 0) - cm.lift) * 0.1;
    cm.roll = cm.c - 0.22 * (1 - bk) * Math.sin(cm.c);   // (a little of her height kept as a tilt: periodic, so a loop comes back level)
    cm.f += ((P.boostT > 0 ? 330 : P.perfT > 0 ? 360 : 380) - cm.f) * 0.08;
    if (cm.shake > 0) cm.shake--;
  },
  view() {
    const S = this.S, P = S.P, cm = S.cam, C = this.C;
    const s = P.s - DZ - cm.lift * 0.35, c = cm.c, r = cm.r == null ? 1 : cm.r;
    // from her (at the camera's angle and her radius) up toward the axis by CAMH
    const up = [-Math.sin(c), Math.cos(c)], CAMH = 0.6;
    const ox = Math.sin(c) * r + up[0] * CAMH, oy = -Math.cos(c) * r + up[1] * CAMH;
    const sh = cm.shake ? (Math.sin(S.t * 2.1) * cm.shake * 0.0012) : 0;
    const hi = Math.floor(clamp(s, 0, C.N - 1));
    return { C, s, ox: ox + sh, oy: oy + sh * 0.7, roll: cm.roll, pitch: 0, f: cm.f, cx: 320, cy: 170, look: 2.2, head: C.HEAD ? C.HEAD[hi] : 0, skyPitch: C.HP ? C.HP[hi] * 0.3 : 0, t: S.t };
  },

  /* ---------------- the boss (stage 5): Don Glutton in his throat ---------------- */
  stepBoss(I) {
    const S = this.S, B = S.boss, P = S.P, C = this.C;
    const start = C.N - 480;
    if (!B.on && P.s > start + 20) { B.on = 1; B.t = 0; if (!S.att) Chip.play('boss'); this.pop(P, 'DON GLUTTON!', '#ff5ad8', 120); }
    if (!B.on) return;
    B.t++;
    // the throat goes on for ever: back by a whole number of the texture's 16 units, inside the boss's stretch
    if (P.s > C.N - 60) { const back = 16 * 20; P.s -= back; for (const t of S.trail) t[0] -= back; for (const f of S.fx) f.s -= back; this.relay = (this.relay || 0) + back; }
    if (B.dead) { B.dead++; if (B.dead === 2) { if (!S.att) Chip.stop(); this.sfx('bossdie'); } if (B.dead > 200) this.toClear(); return; }
    if (B.hit > 0) B.hit--;
    B.mouth = 0.5 + 0.5 * Math.sin(B.t * 0.03);
    // he spits rocks down the throat: they roll toward her along the wall
    const every = Math.round(110 / this.pace());
    if (B.t % every === 0 && !B.dead) { const a = P.a + (Math.random() - 0.5) * 1.6; S.fx.push({ k: 'spit', s: P.s + BOSSZ, a, r: 1, vs: P.v * 0.82, va: 0, vr: 0, t: 0, life: 200, c: '#ff8a3a' }); this.sfx('spit'); B.spit = 20; }
    if (B.spit > 0) B.spit--;
    for (const f of S.fx) if (f.k === 'spit' && !f.done && Math.abs(f.s - P.s) < 0.45 && !P.air && Math.abs(wrapA(f.a - P.a)) < 0.22 && !P.wipe) { f.done = 1; f.life = f.t + 10; if (P.boostT > 0) { this.addScore(PTS.rock); this.sfx('smash'); } else if (P.inv <= 0) this.wipeOut('rock'); }
  },
  bossHit(pts, big) {
    const S = this.S, B = S.boss;
    const dmg = Math.min(30, 4 + pts / 400 + big * 3) * (S.gm === 'easy' ? 1.4 : 1);
    B.hp = Math.max(0, B.hp - dmg); B.hit = 30; this.sfx('bosshit');
    S.fx.push({ k: 'star', s: S.P.s, a: S.P.a, r: 0.8, vs: 0.6, va: 0, vr: 0.004, t: 0, life: 70, c: '#ffe14d' });
    if (B.hp <= 0 && !B.dead) { B.dead = 1; this.addScore(50000); this.pop(S.P, 'GULP... BURP!', '#ffe14d', 160); }
  },

  /* ---------------- the end of a wave, the clock ---------------- */
  toClear() {
    const S = this.S, P = S.P;
    if (S.tut) { S.tut.fin = 1; return; }
    this.bank();
    S.mode = 'clear'; S.t = 0; Chip.stop(); Chip.play('clear');
    S.tally = { time: Math.floor(S.time / 60) * 500, shards: S.shards * 100, tricks: S.trickPts, done: 0, shown: { time: 0, shards: 0, tricks: 0 } };
  },
  stepClear() {
    const S = this.S, Tl = S.tally, P = S.P;
    P.v *= 0.99; P.s += P.v; P.a *= 0.96; P.x = Math.sin(P.a); P.y = -Math.cos(P.a); this.camera(); this.stepFx(); this.stepTail();
    if (S.t > 90 && S.t % 2 === 0) {
      for (const k of ['time', 'shards']) { if (Tl[k] > 0) { const n = Math.min(Tl[k], k === 'time' ? 1000 : 200); Tl[k] -= n; Tl.shown[k] += n; this.addScore(n); if (S.t % 6 === 0) this.sfx('tick'); break; } }
    }
    if (S.t > 90 && Tl.time <= 0 && Tl.shards <= 0 && !Tl.done) Tl.done = S.t;
    if (Tl.done && (S.t > Tl.done + 140 || (S.t > Tl.done + 30 && (IN.p('a') || IN.p('st'))))) { if (S.tut) this.endTutorial(); else this.nextStage(); }
  },
  nextStage() {
    const S = this.S;
    if (S.stage === ST.STAGES.length - 1) { S.mode = 'ending'; S.t = 0; S.sp = 0; Chip.stop(); Chip.play('ending'); return; }
    S.stage++; this.loadStage();
  },
  timeUp() { const S = this.S; this.bank(); S.mode = 'timeup'; S.t = 0; Chip.stop(); this.sfx('timeup'); },
  stepTimeUp() {
    const S = this.S, P = S.P; P.v *= 0.97; P.s += P.v; P.a *= 0.97; P.x = Math.sin(P.a); P.y = -Math.cos(P.a); this.camera(); this.stepFx();
    if (S.t > 150) {
      if (S.cont > 0 || (window.BBSvc && !BBSvc.free())) { S.mode = 'continue'; S.t = 0; S.cs = 0; Chip.play('cont'); }
      else { S.mode = 'gameover'; S.t = 0; Chip.play('over'); }
    }
  },
  stepContinue() {
    const S = this.S, n = 9 - Math.floor(S.t / 60);
    if (S.t > 20 && (IN.p('l') || IN.p('r') || IN.p('u') || IN.p('d'))) { S.cs ^= 1; this.sfx('move'); }
    if (S.t > 30 && (IN.p('a') || IN.p('st'))) {
      if (S.cs === 0) {
        if (window.BBSvc && !BBSvc.free() && !BBSvc.take()) return;
        S.cont = Math.max(0, S.cont - 1); S.conts++; S.score = 0; this.sfx('coinin');
        // on from where the clock ran out, with a fresh clock (the wave's start time)
        const d = this.def(); S.time = Math.round(d.clock.start * 60); S.mode = 'ready'; S.t = 0; S.P.v = S.vBase * 0.6; S.P.wipe = 0; S.P.air = 0; S.P.inv = 120; return;
      }
      S.mode = 'gameover'; S.t = 0; Chip.stop(); Chip.play('over'); return;
    }
    if (n < 0) { S.mode = 'gameover'; S.t = 0; Chip.stop(); Chip.play('over'); return; }
    if (S.t % 60 === 0 && S.t > 0) this.sfx('tick');
  },
  afterGame() {
    const S = this.S, sc = this.scores();
    if (!S.tut && S.score > sc[sc.length - 1].s) { S.mode = 'entry'; S.t = 0; const last = BB.load().name; S.name = (typeof last === 'string' && last.length === 3 ? last : 'AAA').split(''); S.ni = 0; Chip.play('entry'); }
    else { this.S = this.attractState(); Chip.play('title'); if (this.onEnd) this.onEnd(); }
  },
  nextRound() {
    const S = this.S;
    if (S.gm === 'easy') { S.mode = 'gameover'; S.fin = 1; S.t = 0; Chip.play('allclear'); return; }
    S.round++; S.stage = 0; this.loadStage();
  },
  stepEntry() {
    const S = this.S, AL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ.-♥★';
    let k = AL.indexOf(S.name[S.ni]); if (k < 0) k = 0;
    if (IN.p('u') || IN.p('r')) { k = (k + 1) % AL.length; this.sfx('move'); }
    if (IN.p('d') || IN.p('l')) { k = (k + AL.length - 1) % AL.length; this.sfx('move'); }
    S.name[S.ni] = AL[k];
    if (IN.p('st')) { this.sfx('select'); return this.commitEntry(); }
    if (IN.p('a')) { this.sfx('select'); S.ni++; if (S.ni >= 3) return this.commitEntry(); }
    if (IN.p('b') && S.ni > 0) { S.ni--; this.sfx('move'); }
    if (S.t > 3600) this.commitEntry();
  },
  commitEntry() {
    const S = this.S, r = BB.load(); r.scores = r.scores || {};
    const sc = this.scores().concat([{ n: S.name.join(''), s: S.score }]).sort((a, b) => b.s - a.s).slice(0, 10);
    r.scores[this.boardKey(S.gm)] = sc; r.name = S.name.join(''); BB.save(r);
    this.S = this.attractState(); this.S.mode = 'scores'; this.S.board = S.gm; this.S.hl = S.name.join('') + S.score;
    Chip.play('title'); if (this.onEnd) this.onEnd();
  },

  /* ---------------- the autopilot (the attract: the title's ride and the demo) ----------------
     On the wall it pumps with the swing and steers off what is in her way; in the air it works out when she will land
     (the arc run forward) and spins, flips or grabs as much as that time allows, then lets the board square up. */
  pilot() {
    const S = this.S, P = S.P, ap = S.ap || (S.ap = { r: S.seed || 1, n: 0, f: 0, g: 0, d: 1 });
    const rnd = () => { ap.r = (Math.imul(ap.r, 1103515245) + 12345) >>> 0; return (ap.r >>> 8) / 16777216; };
    const I = { l: 0, r: 0, u: 0, d: 0, a: 0, ap: 0, bp: 0 };
    if (P.wipe) return I;
    if (S.gauge >= 100 && rnd() < 0.02) I.bp = 1;
    if (!P.air) {
      ap.n = -1;
      let lr = Math.abs(P.w) > 0.004 ? Math.sign(P.w) : ap.d;
      if (Math.abs(P.w) <= 0.004 && rnd() < 0.01) ap.d = -ap.d;
      const an = wrapA(P.a);
      for (const o of this.L.things) {
        if (o.s < P.s + 0.5) continue; if (o.s > P.s + 7) break;
        if ((o.k === 'rock' || o.k === 'crystal') && !S.got[o.i] && P.boostT <= 0 && Math.abs(wrapA(o.a - an)) < 0.45) lr = an > o.a ? 1 : -1;
      }
      for (const f of S.fx) if (f.k === 'spit' && !f.done && f.s > P.s && f.s < P.s + 3 && P.boostT <= 0 && Math.abs(wrapA(f.a - an)) < 0.45) lr = wrapA(an - f.a) > 0 ? 1 : -1;
      if (lr > 0) I.r = 1; else I.l = 1;
      // in a barrel there is no lip to fly over: a hop off the wall now and then for the air
      if (T.lipAt(this.C, P.s) > 3.0 && Math.abs(an) < 0.6 && rnd() < 0.03) I.ap = 1;
      return I;
    }
    // in the air: how long until she is back on the wall
    if (ap.n < 0) {
      let x = P.x, y = P.y, vx = P.vx, vy = P.vy, L = 0;
      for (; L < 400; L++) { vy -= G; x += vx; y += vy; const r = Math.hypot(x, y); if (r >= 1 && (x * vx + y * vy) > 0) break; }
      const room = L - 16;
      ap.n = Math.max(0, Math.min(4, Math.floor(room / 21))); ap.f = 0; ap.g = 0; ap.dir = rnd() < 0.5 ? 1 : -1;
      if (room > 58 && rnd() < 0.4) { ap.f = 1; ap.n = Math.max(0, Math.min(2, Math.floor((room - 50) / 24))); }
      if (room > 22 && rnd() < 0.45) ap.g = 1;
      if (rnd() < 0.15) ap.n = Math.max(0, ap.n - 1);
      ap.y0 = P.yaw; ap.p0 = P.pit; ap.t0 = S.t; ap.L = L;
    }
    const left = ap.L - (S.t - ap.t0);
    if (ap.n > 0 && Math.abs(P.yaw - ap.y0) < ap.n * Math.PI - 0.35 && left > 8) { if (ap.dir > 0) I.r = 1; else I.l = 1; }
    if (ap.f && Math.abs(P.pit - ap.p0) < Math.PI * 2 - 0.5 && left > 10) I.d = 1;
    if (ap.g && left > 8 && S.t - ap.t0 > 4) I.a = 1;
    return I;
  },
  // the attract's ride: a wave (0–3) with the autopilot on, no clock, no sound
  rideStart(si) {
    const S = this.S, mode = S.mode, t = S.t;
    Object.assign(S, { stage: si, round: 1, score: 0, gm: 'normal', att: 1, seed: S.seed || 7, gauge: 0, cont: 0, conts: 0, ap: null });
    this.loadStage(); S.mode = mode; S.t = t; S.P.v = S.vBase;
  },
  ride() { const S = this.S; if (!S.P) this.rideStart(0); this.stepPlay(); },

  /* ---------------- TRAINING (stages.js: MeteorTutorial) ---------------- */
  startTutorial() {
    this.S = { mode: 'ready', t: 0, stage: 0, round: 1, score: 0, nextLife: 1e12, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm: 'normal', cont: 0, conts: 0, gauge: 0, tut: { i: 0, ok: 0 } };
    this.tutLesson(); Chip.stop(); Chip.hold('st1', () => this.S.tut);
  },
  tutLesson() {
    const S = this.S, Tt = S.tut, d = window.MeteorTutorial[Tt.i];
    Object.assign(Tt, { ok: 0, okT: 0, fin: 0, trick: null, smash: 0, gates: 0, air0: 0, combo: 0 });
    S.gauge = d.gauge || 0; this.loadStage(); S.airs = 0; S.mode = 'ready'; S.t = 0;
  },
  tutInfo() { const S = this.S, TU = window.MeteorTutorial || []; return S && S.tut ? { key: TU[S.tut.i].key, n: S.tut.i + 1, of: TU.length, ok: !!S.tut.ok } : null; },
  tutLines() {
    const S = this.S; if (!S || !S.tut) return null;
    const TU = window.MeteorTutorial, k = (this.tutKeys && this.tutKeys()) || { J: 'Z', F: 'X' }, sub = s => s.replace(/\{J\}/g, k.J).replace(/\{F\}/g, k.F);
    const t = this.tutStr && this.tutStr(TU[S.tut.i].key); if (!t) return null;
    const u = sub(t).replace(/[‘’]/g, "'").toUpperCase();
    for (const ch of u) if (ch !== ' ' && !BB.FONT[ch]) return BB.TF.lines(sub(t), 280);
    const l = []; let cur = '';
    for (const w of u.split(' ')) { const n = cur ? cur + ' ' + w : w; if (n.length > 36 && cur) { l.push(cur); cur = w; } else cur = n; }
    if (cur) l.push(cur);
    return l.length > 4 ? BB.TF.lines(sub(t), 280) : { ja: 0, l };
  },
  stepTut() {
    const S = this.S, Tt = S.tut, goal = window.MeteorTutorial[Tt.i].goal, tr = Tt.trick;
    let ok = false;
    if (goal === 'air') ok = S.airs >= 1;
    if (goal === 'spin') ok = !!(tr && tr.spins >= 1);
    if (goal === 'flip') ok = !!(tr && tr.flips >= 1);
    if (goal === 'grab') ok = !!(tr && tr.grabT > 10);
    if (goal === 'combo') ok = S.combo.n >= 3 || Tt.combo >= 3;
    if (goal === 'boost') ok = Tt.smash >= 1;
    if (goal === 'gates') ok = Tt.gates >= 2;
    if (S.combo.n > Tt.combo) Tt.combo = S.combo.n;
    if (goal === 'boost' && !(S.P.boostT > 0)) S.gauge = 100;   // the boost lesson: the gauge refills until a rock is smashed
    if (Tt.fin && !ok) { Tt.miss = (Tt.miss || 0) + 1; this.sfx('nope'); this.tutLesson(); return; }   // to the end without it: once more
    if (!Tt.ok && ok) { Tt.ok = 1; Tt.okT = 0; this.sfx('perfect'); this.pop(S.P, 'OK!', '#7ef6ff', 70); if (this.onTut) this.onTut(); }
    if (Tt.ok && ++Tt.okT > 90) {
      Tt.i++; Tt.miss = 0;
      if (Tt.i >= window.MeteorTutorial.length) { Tt.i--; S.mode = 'clear'; S.t = 0; S.tally = { time: 0, shards: 0, tricks: 0, done: 1, shown: { time: 0, shards: 0, tricks: 0 } }; Chip.release(); Chip.play('clear'); return; }
      this.tutLesson(); S.mode = 'play'; if (this.onTut) this.onTut();
    }
  },
  // the tutorial done: back to the title (stepClear calls this instead of the next wave)
  endTutorial() { const r = BB.load(); r.tut = r.tut || {}; r.tut[RECKEY] = 1; BB.save(r); Chip.release(); this.S = this.attractState(); Chip.play('title'); if (this.onEnd) this.onEnd(); },
  stepSelect() {},   // (select.js)
  stepAttract() {},  // (screens.js)
  stepStory() {},    // (screens.js)

  /* ================= draw ================= */
  draw(ctx) {
    const prev = D.use(ctx), S = this.S, m = S.mode;
    try {
      this.ensure();
      if (m === 'title' || m === 'cast' || m === 'scores' || m === 'demo') this.drawAttract(ctx);
      else if (m === 'select') this.drawSelect(ctx);
      else if (m === 'entry') this.drawEntry(ctx);
      else if (m === 'opening' || m === 'ending') this.drawStory(ctx);
      else if (m === 'gameover') this.drawOver(ctx);
      else if (m === 'continue') this.drawContinue(ctx);
      else { this.drawWave(ctx); this.drawHud(ctx); if (m === 'intro') this.drawIntro(ctx); if (m === 'clear') this.drawClear(ctx); if (m === 'timeup') this.drawTimeUp(ctx); if (m === 'ready') this.drawReady(ctx); }
    } finally { D.use(prev); }
  },
  // the wave, the things on it, Nova: one picture (render.js / actor.js), then the bloom
  drawWave(ctx, opt) {
    const S = this.S, P = S.P, look = this.L.look;
    const V = this.view();
    R.begin(V, look, { flash: S.flash ? S.flash / 30 : 0 });
    R.pipe();
    A.begin(look.rim, 0.55);
    this.drawThings(V);
    this.drawTrail(V);
    this.drawFx(V);
    if (S.boss && S.boss.on) this.drawBoss(V);
    this.drawNova(V, opt);
    R.present(ctx, this.bloomK());
  },
  bloomK() { const s = BB.load().set || {}; return s.glow === false ? 0 : 1; },
  drawThings(V) {
    const S = this.S, P = S.P, s0 = V.s, t = S.t;
    const pj = [0, 0, 0, 0];
    // far to near, so the additive glows stack right
    const list = [];
    for (const o of this.L.things) { if (o.s < s0 + 0.2) continue; if (o.s > s0 + 70) break; if (!S.got[o.i] || o.k === 'gate') list.push(o); }
    for (let i = list.length - 1; i >= 0; i--) {
      const o = list[i], z = o.s - s0;
      if (o.k === 'shard') {
        R.onWall(z, o.a, 0.93, pj); if (pj[3] <= 0) continue;
        const k = pj[3] / 380;
        R.blit(R.glowSpr(10, '#ffe080'), pj[0], pj[1], k * 2.2, pj[2] - 0.05, true, 10, 10, 0.9);
        const spr = shardSpr((t >> 2) + o.i);
        R.blit(spr, pj[0], pj[1], k * 1.6, pj[2], false, spr.w / 2, spr.h / 2);
      } else if (o.k === 'rock' || o.k === 'crystal') {
        if (z > 40) continue;
        const F = R.wallFrame(z, o.a, 0.86, t * 0.02 + o.i, 1);
        Mo.rock(F, { ember: this.def().look.id === 'flare', t });
        A.flush();
      } else if (o.k === 'jelly') {
        if (z > 45) continue;
        const F = R.wallFrame(z, o.a, 1 - o.h + Math.sin(t * 0.05 + o.i) * 0.03, 0, 1);
        Mo.jelly(F, { t: t + o.i * 17 });
        A.flush();
      } else if (o.k === 'hoop') {
        this.drawHoop(z, o.a, o.h, t + o.i * 9);
      } else if (o.k === 'gate') {
        this.drawGate(z, S.got[o.i], t);
      } else if (o.k === 'goal') {
        this.drawGate(z, 0, t, true);
      } else if (o.k === 'flare') {
        this.drawFlare(o, z, t);
      }
    }
  },
  drawHoop(z, a, h, t) {
    const pj = [0, 0, 0, 0], pts = [];
    const cx = Math.sin(a) * (1 - h), cy = -Math.cos(a) * (1 - h), rr = 0.26;
    for (let k = 0; k <= 24; k++) {
      const q = k / 24 * TAU, ux = Math.cos(a), uy = Math.sin(a);   // the hoop stands across the wave
      R.project(z, cx + ux * Math.cos(q) * rr, cy + uy * Math.cos(q) * rr, pj);
      // (its other axis is along the wave: z)
      R.project(z + Math.sin(q) * rr, cx + ux * Math.cos(q) * rr, cy + uy * Math.cos(q) * rr, pj);
      pts.push([pj[0], pj[1], pj[2], pj[3]]);
    }
    for (let k = 0; k < 24; k++) { const p = pts[k], q = pts[k + 1]; if (p[3] <= 0 || q[3] <= 0) continue; const w = Math.max(1.5, p[3] * 0.035); R.beam(p[0], p[1], q[0], q[1], p[2], q[2], w * 2.2, [40, 160, 200], 0.6); R.beam(p[0], p[1], q[0], q[1], p[2], q[2], w, [200, 255, 255], 0.9); }
  },
  drawGate(z, passed, t, goal) {
    const pj = [0, 0, 0, 0], lip = R.B ? T.bz(R.B, R.B.L, z) : 1.8, n = 28, pts = [];
    const span = Math.min(lip, Math.PI);
    for (let k = 0; k <= n; k++) { const a = -span + (k / n) * span * 2; R.onWall(z, a, 0.97, pj); pts.push([pj[0], pj[1], pj[2], pj[3]]); }
    const c1 = goal ? [255, 220, 90] : passed ? [90, 90, 140] : [255, 110, 200], c2 = goal ? [255, 255, 220] : passed ? [150, 150, 200] : [255, 230, 250];
    const pul = 0.6 + 0.4 * Math.sin(t * 0.2);
    for (let k = 0; k < n; k++) { const p = pts[k], q = pts[k + 1]; if (p[3] <= 0 || q[3] <= 0) continue; const w = Math.max(2, p[3] * 0.06); R.beam(p[0], p[1], q[0], q[1], p[2], q[2], w * 2.5, c1, 0.5 * pul); R.beam(p[0], p[1], q[0], q[1], p[2], q[2], w, c2, 0.9); }
    // the posts at the lips with their lamps
    for (const e of [0, n]) { const p = pts[e]; if (p[3] > 0) R.blit(R.glowSpr(16, goal ? '#ffe080' : '#ff7ad0'), p[0], p[1], p[3] / 120, p[2] - 0.05, true, 16, 16, pul); }
  },
  drawFlare(o, z, t) {
    const ph = this.flarePhase(o); if (ph <= 0 || ph >= 2) return;
    const pj = [0, 0, 0, 0], burn = ph > 1;
    for (let k = 0; k < 40; k++) {
      const q = k / 40, a = o.a + (q - 0.5) * o.w, zz = z - 6 + ((k * 37) % 12) + Math.sin(t * 0.3 + k) * 0.5;
      if (zz < 0.3) continue;
      R.onWall(zz, a, burn ? 0.9 - 0.08 * Math.abs(Math.sin(t * 0.4 + k)) : 0.98, pj); if (pj[3] <= 0) continue;
      const s = burn ? 12 : 6;
      R.blit(R.glowSpr(s, burn ? '#ff8a2a' : '#ff4a2a'), pj[0], pj[1], pj[3] / (burn ? 70 : 140), pj[2] - 0.05, true, s, s, burn ? 0.9 : 0.35 + 0.3 * Math.sin(t * 0.5 + k));
    }
  },
  drawTrail(V) {
    const S = this.S, tr = S.trail, pj = [0, 0, 0, 0], pr = [0, 0, 0, 0];
    let has = false;
    for (let i = 0; i < tr.length; i++) {
      const [s, a, r, b] = tr[i], z = s - V.s; if (z < 0.5) { has = false; continue; }
      R.onWall(z, a, Math.min(0.995, r), pj);
      if (has && pj[3] > 0 && pr[3] > 0) {
        const q = i / tr.length * smooth((z - 0.5) / 0.5), w = Math.min(6, Math.max(1, pj[3] * 0.03 * q));
        R.beam(pr[0], pr[1], pj[0], pj[1], pr[2], pj[2], w * 2.4, b ? [255, 150, 60] : [255, 80, 180], 0.3 * q);
        R.beam(pr[0], pr[1], pj[0], pj[1], pr[2], pj[2], w, b ? [255, 240, 160] : [160, 250, 255], 0.55 * q);
      }
      pr[0] = pj[0]; pr[1] = pj[1]; pr[2] = pj[2]; pr[3] = pj[3]; has = true;
    }
  },
  drawFx(V) {
    const S = this.S, pj = [0, 0, 0, 0];
    for (const f of S.fx) {
      const z = f.s - V.s; if (z < 0.2) continue;
      R.onWall(z, f.a, f.r, pj); if (pj[3] <= 0) continue;
      const q = 1 - f.t / f.life;
      if (f.k === 'spit') {
        const F = R.wallFrame(z, f.a, 0.88, f.t * 0.15, 0.8); Mo.rock(F, { ember: true, t: f.t }); A.flush();
        continue;
      }
      R.blit(R.glowSpr(f.k === 'star' ? 14 : 6, f.c), pj[0], pj[1], pj[3] / 160, pj[2] - 0.02, true, f.k === 'star' ? 14 : 6, f.k === 'star' ? 14 : 6, q);
    }
  },
  // Nova: her board on the wall (or off it in the air), her spin and flip, her lean; her shadow on the wall under her
  drawNova(V, opt) {
    const S = this.S, P = S.P, t = S.t;
    const r = P.air ? Math.hypot(P.x, P.y) : 1, a = P.air ? Math.atan2(P.x, -P.y) : P.a;
    const z = P.s - V.s;
    // the shadow (when she is up off the wall) — a darker patch on the wall under her
    if (P.air) shadow(z, a, 1 - r);
    // the board's heading on the wall: along her way (the swing turns it), plus a spin
    const carveYaw = Math.atan2(P.w * 1.0, P.v * 1.0) * 0.9;
    const F0 = R.wallFrame(z, a, r - 0.004, P.air || P.wipe ? carveYaw * 0.3 : carveYaw, 1);
    // spin about her up, flip about the board's long axis, the lean into the carve: about her middle
    const piv = [0, 0.2, 0];
    const rot = A.M3.mul(A.M3.ry(P.yaw), A.M3.mul(A.M3.rz(P.pit + (P.air ? 0 : -P.lean * 0.25)), A.M3.rx(P.air ? 0 : P.carve * 0.12)));
    const m = A.M3.mul(F0.m, rot);
    const c0 = A.X(F0, piv), c1 = A.M3.ap(m, piv);
    const F = { m, p: [c0[0] - c1[0], c0[1] - c1[1], c0[2] - c1[2]], k: 1 };
    const blink = (t % 220) < 6;
    const pose = { crouch: P.crouch, lean: P.lean * 0.5, t, look: P.air ? 0.55 : 0.82, grab: P.grab, grabZ: 0.02, armF: P.air ? 0.9 + P.grab * 0.3 : 0.45 + P.carve * 0.3, armB: P.air ? 1.2 : 0.55 - P.carve * 0.2, blink, mouth: P.wipe ? 1 : (S.trick && S.trick.perfect && S.trick.t < 50) ? 2 : 0, twist: P.air ? 0.2 : P.carve * 0.25, tail: this._tailPts };
    if (P.inv > 0 && !P.boostT && (t >> 2) & 1) return;   // flickers while it cannot be hurt after a wipe-out
    const out = Mo.nova(F, pose);
    Mo.tsubu(F, { t, happy: P.air });
    A.flush();
    // the comet tail follows her head: each point lags the one before, pushed back by the wind
    this.tailFollow(out.root, F);
    if (P.boostT > 0) { const p = A.X(F, [0, 0.02, -0.22]); const sx = V.cx + p[0] * V.f / p[2], sy = V.cy - p[1] * V.f / p[2]; R.blit(R.glowSpr(22, '#ff9a2a'), sx, sy, 1.2 + Math.sin(t * 0.6) * 0.2, p[2] + 0.1, true, 22, 22, 0.9); }
  },
  // (draw-time only: the tail's points are kept outside S — a picture, not play — in the camera's frame)
  tailFollow(root, F) {
    const n = 6, tl = this._tail || (this._tail = []);
    if (tl.length !== n || Math.abs(tl[0][2] - root[2]) > 0.5) { tl.length = 0; for (let i = 0; i < n; i++) tl.push([root[0], root[1] - i * 0.01, root[2] - 0.045 * (i + 1)]); }
    let prev = root;
    for (let i = 0; i < n; i++) {
      const p = tl[i];
      // pulled toward a rest spot behind the one before it, the wind (toward the camera, −z) and a flutter
      const want = [prev[0] + Math.sin(this.S.t * 0.21 + i) * 0.006, prev[1] - 0.006, prev[2] - 0.05];
      for (let k = 0; k < 3; k++) p[k] += (want[k] - p[k]) * 0.55;
      const d = Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]), L = 0.048;
      if (d > L) { for (let k = 0; k < 3; k++) p[k] = prev[k] + (p[k] - prev[k]) * L / d; }
      prev = p;
    }
    this._tailPts = tl;
  },
  drawBoss(V) {},   // (screens.js)

  /* ---------------- the HUD (the arcade font, twice the size: the screen is twice the dots) ---------------- */
  drawHud(ctx) {
    const S = this.S, P = S.P, t = S.t;
    const sec = Math.ceil(S.time / 60);
    // top: score, the clock, the best
    D.text('SCORE', 16, 10, '#7ef6ff', { s: 1, sh: '#0a1030' });
    D.text(D.num(S.score + (S.combo.n ? 0 : 0), 8), 16, 22, '#ffffff', { s: 2, sh: '#0a1030' });
    D.text('HI ' + D.num(Math.max(S.score, this.hi(S.gm)), 8), SW - 16, 10, '#ffd27a', { a: 'r', s: 1, sh: '#0a1030' });
    D.text('WAVE ' + (S.tut ? 'T' : S.stage + 1) + (S.round > 1 ? '-' + S.round : ''), SW - 16, 24, '#ffffff', { a: 'r', s: 2, sh: '#0a1030' });
    if (!S.tut) {
      const low = sec <= 10, c = low ? ((t >> 3) & 1 ? '#ff4d6d' : '#ffffff') : '#ffe14d';
      D.text('TIME', SW / 2, 8, '#ffb0dc', { a: 'c', s: 1, sh: '#0a1030' });
      D.text(String(sec).padStart(2, '0'), SW / 2, 20, c, { a: 'c', s: 4, sh: '#0a1030' });
    }
    if (S.ext) { const k = Math.min(1, S.ext.t / 10); D.text('EXTENDED  +' + S.ext.sec, SW / 2, 62 - (1 - k) * 8, (t >> 2) & 1 ? '#7ef6ff' : '#ffffff', { a: 'c', s: 2, sh: '#0a1030' }); }
    // bottom: the speed and the comet gauge
    const kmh = Math.round(P.v * 3600);
    D.text('SPEED', 16, SH - 40, '#7ef6ff', { s: 1, sh: '#0a1030' });
    D.text(String(kmh).padStart(4, ' ') + ' KM/S', 16, SH - 28, '#ffffff', { s: 2, sh: '#0a1030' });
    // the gauge: a comet filling up
    const gx = SW - 216, gy = SH - 30, gw = 200, gh = 14, full = S.gauge >= 100;
    D.text(full ? 'B: METEOR BOOST!' : 'COMET', SW - 16, SH - 44, full ? ((t >> 3) & 1 ? '#ffe14d' : '#ffffff') : '#ffb0dc', { a: 'r', s: 1, sh: '#0a1030' });
    D.rect(gx - 2, gy - 2, gw + 4, gh + 4, '#0a1030'); D.rect(gx, gy, gw, gh, '#2a1a4a');
    const fw = Math.round(gw * S.gauge / 100);
    for (let x = 0; x < fw; x += 2) { const q = x / gw; D.rect(gx + x, gy, 2, gh, q < 0.5 ? '#ff6fb5' : q < 0.85 ? '#ffb0dc' : '#ffe14d'); }
    if (P.boostT > 0) { const q = P.boostT / BOOST_T; D.rect(gx, gy, Math.round(gw * q), gh, (t >> 1) & 1 ? '#ffe14d' : '#ff9a2a'); }
    D.rect(gx, gy, gw, 2, 'rgba(255,255,255,0.35)');
    if (S.mode !== 'play' && S.mode !== 'ready') return;
    // the trick: its name and points, the combo under it
    if (S.trick && S.trick.t < 110) {
      const tr = S.trick, k = Math.min(1, tr.t / 8), y = S.tut ? 196 : 92;
      const c = tr.wipe ? '#ff4d6d' : tr.perfect ? '#ffe14d' : '#ffffff';
      const sz = tr.name.length > 26 ? 2 : 3;
      D.text(tr.name, SW / 2, y - (1 - k) * 10, c, { a: 'c', s: sz, sh: '#0a1030' });
      if (!tr.wipe) D.text((tr.perfect ? 'PERFECT  ' : tr.sketchy ? 'SKETCHY  ' : '') + tr.pts, SW / 2, y + 28, tr.perfect ? '#ffe14d' : '#7ef6ff', { a: 'c', s: 2, sh: '#0a1030' });
    }
    const cy0 = S.tut ? 254 : 150;
    if (S.combo.n > 1) { D.text('COMBO x' + Math.min(10, S.combo.n) + '  ' + S.combo.pts, SW / 2, cy0, '#ff9af0', { a: 'c', s: 2, sh: '#0a1030' }); const q = S.combo.t / COMBO_T; D.rect(SW / 2 - 60, cy0 + 20, Math.round(120 * q), 3, '#ff9af0'); }
    if (S.banked) { const b = S.banked; D.text('COMBO ' + b.n + 'x  +' + b.tot, SW / 2, 186 - Math.min(10, b.t / 3), (t >> 2) & 1 ? '#ffe14d' : '#ffffff', { a: 'c', s: 2, sh: '#0a1030' }); }
    for (const p of S.pops) { const k = Math.min(1, p.t / 8); D.text(p.txt, SW / 2, 212 - p.t * 0.3 - (1 - k) * 6, p.c, { a: 'c', s: 2, sh: '#0a1030' }); }
    if (S.boss && S.boss.on) {
      D.text('DON GLUTTON', SW / 2, SH - 44, '#ff9af0', { a: 'c', s: 1, sh: '#0a1030' });
      D.rect(SW / 2 - 102, SH - 32, 204, 12, '#0a1030'); D.rect(SW / 2 - 100, SH - 30, 200, 8, '#3a0a3a'); D.rect(SW / 2 - 100, SH - 30, Math.round(200 * S.boss.hp / 100), 8, S.boss.hit ? '#ffffff' : '#ff5ad8');
    }
  },
  drawIntro(ctx) {},
  drawReady(ctx) {},
  drawClear(ctx) {},
  drawTimeUp(ctx) {},
  drawContinue(ctx) {},
  drawOver(ctx) {},
  drawEntry(ctx) {},
  drawStory(ctx) {},
  drawAttract(ctx) {},
  drawSelect(ctx) {},
  logo(x, y) {},

  /* ---------------- saving, the front end's questions ---------------- */
  snapshot() { return JSON.parse(JSON.stringify(this.S)); },
  restore(S) { this.S = S; this.Lk = null; this.ensure(); this._tail = null; S.mode = 'ready'; S.t = 0; },
  canSave() { const m = this.S && this.S.mode; return !this.S.tut && (m === 'play' || m === 'ready'); },
  playing() { const m = this.S && this.S.mode; return !!m && !['title', 'cast', 'scores', 'demo'].includes(m); },
};

/* ---------------- little pictures made once ---------------- */
// a star shard: a four-pointed gem turning (8 frames), its light added over the wave
const SHARDS = [];
function shardSpr(i) {
  const k = i & 7; if (SHARDS[k]) return SHARDS[k];
  const n = 15, c = BB.cv(n, n), g = c.getContext('2d'), w = Math.abs(Math.cos(k / 8 * Math.PI)) * 0.85 + 0.15;
  g.translate(n / 2, n / 2);
  g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, -7); g.lineTo(2.4 * w, -1.5); g.lineTo(7 * w, 0); g.lineTo(2.4 * w, 1.5); g.lineTo(0, 7); g.lineTo(-2.4 * w, 1.5); g.lineTo(-7 * w, 0); g.lineTo(-2.4 * w, -1.5); g.closePath(); g.fill();
  g.fillStyle = '#ffe14d'; g.beginPath(); g.moveTo(0, -4.5); g.lineTo(1.4 * w, 0); g.lineTo(0, 4.5); g.lineTo(-1.4 * w, 0); g.closePath(); g.fill();
  return (SHARDS[k] = R.sprite(c));
}
// her shadow on the wall: the wall under her darkened, softer and smaller the higher she is
function shadow(z, a, h) {
  const pj = R.onWall(z, a, 0.999, [0, 0, 0, 0]); if (pj[3] <= 0) return;
  const U = R.U32, ZB = R.ZB, rx = Math.max(3, pj[3] * 0.16 * (1 - h * 0.5)), ry = rx * 0.45, k = 0.45 * (1 - Math.min(0.8, h));
  for (let y = Math.max(0, Math.round(pj[1] - ry)); y <= Math.min(SH - 1, Math.round(pj[1] + ry)); y++) for (let x = Math.max(0, Math.round(pj[0] - rx)); x <= Math.min(SW - 1, Math.round(pj[0] + rx)); x++) {
    const q = ((x - pj[0]) / rx) ** 2 + ((y - pj[1]) / ry) ** 2; if (q > 1) continue;
    const o = y * SW + x; if (ZB[o] < pj[2] - 0.3) continue;
    const d = 1 - k * (1 - q), c = U[o];
    U[o] = (255 << 24) | ((((c >>> 16) & 255) * d) << 16) | ((((c >>> 8) & 255) * d) << 8) | ((c & 255) * d);
  }
}
Gm.shadow = shadow; Gm.shardSpr = shardSpr;
Gm.BOSSZ = BOSSZ;
window.MeteorGame = Gm;
BB.add(Gm);
})();
