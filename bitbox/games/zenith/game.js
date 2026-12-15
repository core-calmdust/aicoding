/* ZENITH GP — BITBOX YOKO (320×240) high-speed pseudo-3D racing. claude/bitbox-zenith-spec.md is the spec.
   Twenty hover racers, three laps of a bay highway with hills, banks and a glass tube over the water.
   One resource runs the race: the SHIELD is also the fuel. Hold BOOST and it burns, as long as you like; the lower it
   is the harder the boost pulls (REDLINE), and at zero one more knock is the end. It comes back three ways, none of
   which adds a button: 1 the light trail behind every machine (ride it and you SIPHON its energy), 2 the hills (a dip
   presses the machine down: GRIP UP and a CHARGE from the load; a crest lightens it, a fast one throws it in the air),
   3 the pit strip. And the five named rivals remember you (hit them and they come for you, tow them and they tow you
   back), across races.
   Every bit of play lives in S (run-ahead, bitbox-runahead); draw() only reads it. */
(function () {
'use strict';
const { D, IN, rng } = BB;
const TK = window.ZenithTrack, K = TK.K, A = window.ZenithArt, R = window.ZenithRender;
const SW = 320, SH = 240, RECKEY = 'zenith';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ix = (z, N) => ((Math.floor(z) % N) + N) % N;   // the segment a place along the course is on
const LAPS = 3, NCARS = 20, GRAV = 0.0105, HOR0 = 110;
// the energy: burnt by a boost, back from a trail (siphon), a dip (the load) and the pit
const BURN = 0.3, SIPHON = 0.15, PITC = 0.7, TRAIL0 = 2.5, TRAIL1 = 22;
const KMH = 560;   // km/h per (segment / frame)

/* ---------------- machines and pilots ---------------- */
// stats 1..5: speed, acceleration, grip, body (each machine's add up to 12; the two rivals' more)
const MACH = {
  red: { name: 'RED VECTOR', pilot: 'kai', st: [3, 3, 3, 3] },
  blue: { name: 'BLUE LANCE', pilot: 'sera', st: [5, 3, 2, 2] },
  gold: { name: 'GOLD BISON', pilot: 'doc', st: [3, 2, 2, 5] },
  green: { name: 'GREEN WISP', pilot: 'pico', st: [2, 5, 4, 1] },
  black: { name: 'BLACK ZENITH', pilot: 'apex', st: [5, 4, 4, 4] },
  volt: { name: 'MAX VOLT', pilot: 'volt', st: [4, 3, 2, 5] },
};
const PLAYABLE = ['red', 'blue', 'gold', 'green'];
const RIVALS = ['kai', 'sera', 'doc', 'pico', 'apex', 'volt'];
const SCH_OF = { kai: 'red', sera: 'blue', doc: 'gold', pico: 'green', apex: 'black', volt: 'volt' };
const FIELD = ['g1', 'g2', 'g3', 'g4', 'g5', 'g6'];
const physOf = st => ({ vmax: 1.88 + st[0] * 0.05, acc: 0.0042 + st[1] * 0.0013, grip: 0.82 + st[2] * 0.07, mass: 0.7 + st[3] * 0.15, armor: 1.2 - st[3] * 0.08 });
// what the rivals say (in the arcade font; ≤ 22 letters). Each has a voice.
const LINES = {
  kai: { start: ['LET\'S BURN IT UP!', 'YOU AGAIN? GOOD.', 'TOGETHER, PARTNER!'], hit: ['HEY! THAT HURT!', 'YOU\'RE ASKING FOR IT!'], attack: ['TAKE THIS!'], tow: ['THANKS FOR THE TOW!'], give: ['GET IN MY WAKE!'], pass: ['NOT FOR LONG!'] },
  sera: { start: ['STAY OUT OF MY LINE.', 'THIS ONE IS MINE.', 'KEEP UP, IF YOU CAN.'], hit: ['CAREFUL.', 'THAT WAS A MISTAKE.'], attack: ['MOVE.'], tow: ['...THANK YOU.'], give: ['FOLLOW MY LINE.'], pass: ['HMPH.'] },
  doc: { start: ['EASY ON THE THROTTLE.', 'I REMEMBER YOU, KID.', 'RIDE WITH ME, KID.'], hit: ['WHOA THERE!', 'KIDS THESE DAYS!'], attack: ['OLD SCHOOL!'], tow: ['MUCH OBLIGED.'], give: ['TUCK IN BEHIND ME.'], pass: ['FINE DRIVING.'] },
  pico: { start: ['HI HI! GOOD LUCK!', 'YOU MEANIE!', 'BESTIES ON TRACK!'], hit: ['OWIE!', 'NOW I\'M MAD!'], attack: ['PICO PUNCH!'], tow: ['WHEE! THANKS!'], give: ['FOLLOW ME!'], pass: ['NO FAIR!'] },
  apex: { start: ['SHOW ME SOMETHING.', 'YOU WILL LEARN.', 'NOT BAD. CONTINUE.'], hit: ['...', 'YOU DARE?'], attack: ['KNOW YOUR PLACE.'], tow: ['NOTED.'], give: ['WATCH AND LEARN.'], pass: ['INTERESTING.'] },
  volt: { start: ['ZZZAP! OUTTA MY WAY!', 'YOU! I\'M COMING!', 'HEH, YOU\'RE ALRIGHT!'], hit: ['WANNA GO?!', 'THAT\'S IT! WAR!'], attack: ['VOLT CRUSH!'], tow: ['HEH, THANKS!'], give: ['RIDE THE LIGHTNING!'], pass: ['GRRRR!'] },
};

const G = {
  id: 'zenith', name: 'ZENITH GP', screen: 'yoko', w: SW, h: SH, color: '#ff8a4a',
  music: window.ZenithMusic,
  resumeSong() { return 'race'; },
  saveLabel(S) { return 'LAP ' + Math.max(1, S.cars ? S.cars[S.pi].lap : 1); },
  padLabels: { a: 'zgAccel', b: 'zgBoost' },
  howKeys(touch) {
    return touch ? [['✚', 'zgSteer'], ['✚ ✚', 'zgSide'], ['A', 'zgAccelT'], ['B', 'zgBoostK'], ['↓', 'zgBrake']]
      : [['← → / A D', 'zgSteer'], ['← ← / → →', 'zgSide'], ['Z / Space', 'zgAccelK'], ['X / Shift', 'zgBoostK'], ['↓ / S', 'zgBrake']];
  },
  i18n: window.ZenithI18n || {},
  logoAt: [160, 58],
  glow: 0,   // its own bloom (render.js), on the hall's glow setting
  noAhead: false,
  S: null, L: null,
  TK, MACH, PLAYABLE, RIVALS, SCH_OF, LINES, LAPS, KMH, physOf,
  boot() { this.S = this.attractState(); },
  tk() { return TK.COURSES[0]; },
  attractState() { return { mode: 'title', t: 0 }; },
  /* ---------------- records: best race times (lower is better) and the rivals' memory ---------------- */
  boardKey(gm) { return RECKEY + '-' + (gm || 'standard'); },
  scores(gm) {
    if (gm == null) gm = this.S && this.S.gm || 'standard';
    const r = BB.load();
    return (r.scores && r.scores[this.boardKey(gm)]) || [['APX', 5640], ['SRA', 5760], ['KAI', 5880], ['DOC', 6000], ['PCO', 6120], ['VLT', 6240], ['ZEN', 6420], ['NEO', 6600], ['BIT', 6900], ['BOX', 7200]].map(([n, s]) => ({ n, s }));
  },
  mem() { const r = BB.load(); const z = r.zenith || {}; return { rel: Object.assign({ kai: 0, sera: 0, doc: 0, pico: 0, apex: -1, volt: 0 }, z.rel || {}), races: z.races || 0, best: z.best || {}, ghost: z.ghost || null }; },
  saveMem(m) { const r = BB.load(); r.zenith = m; BB.save(r); },
  selectMode() { const r = BB.load(), g = r.gm && r.gm[RECKEY]; const m = r.zenith && r.zenith.mach; this.S = { mode: 'select', t: 0, step: 0, sel: ['novice', 'standard', 'master'].indexOf(g) >= 0 ? ['novice', 'standard', 'master'].indexOf(g) : 1, ta: 0, msel: Math.max(0, PLAYABLE.indexOf(m)) }; },
  // the DEBUG MENU (js/debug.js, F3 in a build still being made): the course from the grid, in any class (the machine last chosen)
  dbg: {
    stages() { return TK.COURSES.map(c => c.name || 'NEON SKYLINE'); }, modes: ['novice', 'standard', 'master'], inv: false, hold: {},
    cur() { return 0; },
    go(i, o) { const r = BB.load(), m = r.zenith && r.zenith.mach; this.newGame(o.mode, PLAYABLE.includes(m) ? m : PLAYABLE[0], 0); },
    jump() { this.startRace(); },
  },
  newGame(gm, mach, ta) {
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm;
    r.zenith = r.zenith || {}; r.zenith.mach = mach; BB.save(r);
    this.S = { mode: 'intro', t: 0, gm, mach, ta: ta ? 1 : 0, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), cont: gm === 'master' ? 1 : 3, conts: 0, round: 1 };
    this.startRace();
  },
  // the grid: twenty cars in pairs behind the line; the player 12th (a time attack: alone, with the ghost of the best run)
  startRace() {
    const S = this.S, tk = this.tk(), mem = this.mem();
    S.rel = Object.assign({}, mem.rel); S.rel0 = Object.assign({}, mem.rel);
    const cars = [];
    const mk = (sch, pilot, ai) => {
      const st = pilot && MACH[SCH_OF[pilot]] ? MACH[SCH_OF[pilot]].st : MACH[sch] ? MACH[sch].st : [3, 3, 3, 3];
      return { sch, pilot: pilot || null, ph: physOf(st), z: 0, x: 0, vx: 0, th: 0, v: 0, steer: 0, yaw: 0, air: 0, vy: 0, hA: 0, sh: 100, boost: 0, boostT: 0, dashT: 0,
        draft: 0, drN: 0, hitT: 0, spin: 0, sideT: 0, sideDir: 0, sideCd: 0, lap: 0, fin: 0, rank: 0, gone: 0, tx: 0, load: 1, grip: 1, pit: 0, ai: ai || null, tubeT: 0, scrape: 0, towT: 0, lapT: [], burn: 0, tth: 0, chg: 0, chgK: '' };
    };
    const pi = S.ta ? 0 : 11;
    const order = [];
    if (S.ta) order.push(mk(S.mach, MACH[S.mach].pilot, null));
    else {
      const rivals = RIVALS.filter(p => p !== MACH[S.mach].pilot);   // the five the player is not
      const field = [];
      for (let k = 0; k < NCARS - 1 - rivals.length; k++) field.push(mk(FIELD[k % FIELD.length], null, {}));
      // the champion on pole, the rivals spread through the front half, the field around them
      const ri = rivals.map(p => mk(SCH_OF[p], p, {}));
      const apex = ri.find(c => c.pilot === 'apex'); const others = ri.filter(c => c !== apex);
      const slots = []; for (let k = 0; k < NCARS; k++) slots.push(null);
      slots[0] = apex; slots[pi] = mk(S.mach, MACH[S.mach].pilot, null);
      [2, 5, 8, 13].forEach((s, k) => { slots[s] = others[k]; });
      let fi = 0; for (let k = 0; k < NCARS; k++) if (!slots[k]) slots[k] = field[fi++];
      order.push(...slots);
    }
    const sl = tk.startLine;
    order.forEach((c, k) => {
      const row = Math.floor(k / 2), side = k & 1 ? 1 : -1;
      c.z = sl - 5 - row * 8; c.x = side * 0.36; c.tx = c.x; c.id = k;
      if (c.ai) {
        const cls = S.gm === 'novice' ? [0.86, 0.94] : S.gm === 'master' ? [0.97, 1.04] : [0.9, 0.98];
        const sk = cls[0] + (cls[1] - cls[0]) * (c.pilot ? 0.6 + 0.4 * rng(S) : rng(S));
        c.ai = { lane: (rng(S) - 0.5) * 1.1, skill: c.pilot === 'apex' ? cls[1] + 0.03 : sk, cd: 60, boostAt: 200 + (rng(S) * 900 | 0), wall: rng(S) < 0.35 ? (rng(S) < 0.5 ? -1 : 1) : 0 };
      }
    });
    A.build(); A.warm([...new Set(order.map(c => c.sch))]);
    this.bloomK = (BB.load().set || {}).glow === false ? 0 : 1;
    this.knowBurn = (mem.races || 0) >= 3;
    S.cars = order; S.pi = pi; S.time = 0; S.go = 0; S.msgs = []; S.talk = null; S.talkQ = []; S.fx = []; S.shake = 0; S.lapFlash = 0;
    S.ghost = S.ta ? mem.ghost : null; S.rec = S.ta ? [] : null;
    S.cam = { z: order[pi].z - 9, x: order[pi].x * K.RW, y: tk.Y[0] + 14, f: 150, hor: HOR0 + 10, roll: 0, tm: 0, hd: 0, wx: 0, wz: 0, th: 0, flash: 0, shx: 0, shy: 0 };
    this.camera(true);
    S.mode = 'intro'; S.t = 0;
    Chip.stop(); Chip.play('grid');
    // the rivals say hello as the grid forms (their memory of the player sets the tone)
    if (!S.ta) {
      const near = S.cars.filter(c => c.pilot && c.ai).sort((a, b) => Math.abs(a.rel || 0) - Math.abs(b.rel || 0));
      const loud = near.slice().sort((a, b) => Math.abs(S.rel[b.pilot]) - Math.abs(S.rel[a.pilot]))[0];
      if (loud) this.say(loud.pilot, 'start', 70);
    }
  },
  say(pilot, ev, delay) {
    const S = this.S, L = LINES[pilot] && LINES[pilot][ev]; if (!L || S.demo) return;
    const rel = S.rel[pilot] || 0, mood = rel <= -2 ? 'mad' : rel >= 2 ? 'warm' : '';
    let line;
    if (ev === 'start') line = L[rel <= -2 ? 1 : rel >= 2 ? 2 : 0];
    else if (ev === 'hit') line = L[rel <= -1 ? 1 : 0];
    else line = L[0];
    if (S.talk && S.talk.t < 150) { if (S.talkQ.length < 2) S.talkQ.push({ who: pilot, mood: ev === 'hit' || ev === 'attack' ? 'mad' : mood, line, t: -(delay || 0) }); return; }
    S.talk = { who: pilot, mood: ev === 'hit' || ev === 'attack' ? 'mad' : ev === 'tow' || ev === 'give' ? 'warm' : mood, line, t: -(delay || 0) };
    if (!delay) Chip.sfx('talk');
  },
  msg(txt, c, len) { const S = this.S; S.msgs = S.msgs.filter(m => m.txt !== txt); S.msgs.push({ txt, c: c || '#ffffff', t: 0, len: len || 90 }); if (S.msgs.length > 3) S.msgs.shift(); },
  rumble(ms, k) {
    if (BB.ahead || this.S.demo) return;
    try {
      const p = navigator.getGamepads && [...navigator.getGamepads()].find(q => q && q.connected);
      if (p && p.vibrationActuator) p.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: k, weakMagnitude: Math.min(1, k + 0.2) });
      else if (IN.last === 'touch' && navigator.vibrate) navigator.vibrate(Math.min(60, ms));
    } catch (e) { /* no rumble here */ }
  },

  /* ================= step ================= */
  step() {
    const S = this.S; S.t++;
    if (S.mode === 'title' || S.mode === 'demo' || S.mode === 'cast' || S.mode === 'scores') return this.stepAttract();
    if (S.mode === 'select') return this.stepSelect();
    if (S.mode === 'entry') return this.stepEntry();
    if (S.mode === 'continue') return this.stepContinue();
    if (S.mode === 'results') return this.stepResults();
    if (S.mode === 'gameover') { if (S.t > 600 || (S.t > 90 && (IN.p('a') || IN.p('st') || IN.p('b')))) this.afterGame(); return; }
    this.stepRace();
  },
  stepRace() {
    const S = this.S, tk = this.tk();
    if (S.mode === 'intro') {
      // the camera swoops down behind the grid, then the lights
      if (S.t > 150 || (S.t > 50 && (IN.p('st')))) { S.mode = 'count'; S.t = 0; S.early = 0; }
      this.camera(); this.stepTalk(); return;
    }
    if (S.mode === 'count') {
      // four beats (red ×3, then green); A held through the last red and pressed again on the green = a rocket start
      const P = S.cars[S.pi];
      if (S.t % 50 === 1 && S.t < 160) Chip.sfx(S.t > 140 ? 'go' : 'beep');
      if (IN.p('a') && S.t > 120 && S.t < 150) S.early = 1;
      if (S.t >= 150) {
        S.mode = 'race'; S.t = 0; S.go = 1; Chip.play('race');
        if (!S.demo && (IN.h('a') || IN.last === 'touch') && !S.early) { P.dashT = 70; P.v = 0.6; this.msg('ROCKET START!', '#7ef0ff', 80); Chip.sfx('dash'); }
        for (const c of S.cars) if (c.ai && rng(S) < 0.3) c.dashT = 30 + (rng(S) * 30 | 0);
      }
      this.camera(); this.stepTalk(); return;
    }
    // race / finish (after the player's line: the car drives itself)
    S.time++;
    for (const c of S.cars) if (!c.gone) this.drive(c, tk);
    this.collide(tk);
    this.drafts(tk);
    this.ranks(tk);
    this.camera();
    this.stepTalk();
    this.stepFx();
    if (S.rec && S.time % 4 === 0 && !S.cars[S.pi].fin) { const P = S.cars[S.pi]; S.rec.push(Math.round(P.z * 10), Math.round((P.tubeT ? P.th * K.TR / K.RW : P.x) * 1000)); }
    if (S.mode === 'finish' && S.t > 260 && !S.demo) this.toResults();
    if (S.lapFlash > 0) S.lapFlash--;
    for (const m of S.msgs) m.t++; S.msgs = S.msgs.filter(m => m.t < m.len);
  },
  stepTalk() { const S = this.S; if (S.talk) { S.talk.t++; if (S.talk.t === 0) Chip.sfx('talk'); if (S.talk.t > 170) S.talk = S.talkQ.shift() || null; } },
  stepFx() {
    const S = this.S;
    for (const p of S.fx) { p.t++; p.x += p.vx; p.y += p.vy; p.vy += p.g || 0; }
    S.fx = S.fx.filter(p => p.t < p.life);
    if (S.shake > 0) S.shake *= 0.86;
  },
  // one car for one frame: input (player) or the AI, then the machine's physics
  drive(c, tk) {
    const S = this.S, N = tk.N, P = S.cars[S.pi], me = c === P;
    const i = ix(c.z, N), inTube = !!tk.T[i];
    const ph = c.ph;
    let steer = 0, acc = 0, brake = 0, boost = false;
    if (me && !c.ai) {
      // keys: digital, eased; a pad's stick: analog
      const tgt = (IN.h('r') ? 1 : 0) - (IN.h('l') ? 1 : 0);
      if (IN.last === 'pad' && IN.ax != null && Math.abs(IN.ax) > 0.12) c.steer += (IN.ax - c.steer) * 0.5;
      else c.steer += clamp(tgt - c.steer, -0.14, 0.14);
      steer = c.steer;
      acc = IN.h('a') || IN.last === 'touch' ? 1 : 0;
      brake = IN.h('d') ? 1 : 0;
      boost = IN.h('b');
      // a quick double tap left / right (two short taps) with a car alongside on that side: the side attack.
      // Only with someone to hit, so the little taps that steer on a keyboard never throw the machine sideways.
      for (const [act, d] of [['l', -1], ['r', 1]]) {
        const k = 'tap' + act;
        if (IN.p(act)) {
          const near = S.cars.some(o => o !== c && !o.gone && Math.abs(this.gap(c, o)) < 6 && (o.x - c.x) * d > 0 && (o.x - c.x) * d < 0.62);
          if (c[k] > 0 && c[k + 'q'] && c.sideCd <= 0 && near) { c.sideT = 16; c.sideDir = d; c.sideCd = 42; Chip.sfx('side'); c[k] = 0; }
          else { c[k] = 12; c[k + 'q'] = 0; c[k + 'h'] = 0; }
        }
        if (IN.h(act)) { c[k + 'h'] = (c[k + 'h'] || 0) + 1; } else if (c[k] > 0 && c[k + 'h'] > 0 && c[k + 'h'] <= 8) c[k + 'q'] = 1;
        if (c[k] > 0) c[k]--;
      }
    } else {
      const o = this.ai(c, tk); steer = c.steer = o.steer; acc = o.acc; brake = o.brake; boost = o.boost;
      if (o.side && c.sideCd <= 0) { c.sideT = 16; c.sideDir = o.side; c.sideCd = 110; }
    }
    if (c.sideCd > 0) c.sideCd--;
    // ---- speed ----
    // the boost burns the shield for as long as it is held; the emptier the shield, the harder it pulls (REDLINE)
    const was = c.burn;
    c.burn = boost && c.sh > 0 && S.go ? 1 : 0;
    if (c.burn) { c.sh = Math.max(0, c.sh - BURN); if (me && !was) { Chip.sfx('boost'); S.shake = Math.max(S.shake, 2.5); this.rumble(160, 0.5); } if (me && c.sh === 0 && (S.time & 15) === 0) Chip.sfx('tick'); }
    c.boostT = c.burn ? 30 : Math.max(0, c.boostT - 2);
    const red = 1 - c.sh / 100;
    const bst = c.burn ? 1.2 + 0.2 * red * red : 1, dsh = c.dashT > 0 ? 1.2 : 1, drf = 1 + Math.min(2, c.drN) * 0.035;
    const aiK = c.ai ? c.ai.skill * (c.ai.rb || 1) : 1;
    const vmax = ph.vmax * aiK * bst * dsh * drf * (c.pit ? 0.97 : 1);
    if (!c.air) {
      if (acc) c.v += c.v < vmax ? (vmax - c.v) * ph.acc * (c.burn ? 4.2 : 2.6) + ph.acc * 0.3 : (vmax - c.v) * 0.03;
      else c.v *= 0.993;
      if (brake) c.v = Math.max(0, c.v - 0.022);
      c.v -= tk.YS[i] * 0.0045;              // up a hill is slower, down one faster
      if (c.v > vmax * 1.08) c.v += (vmax - c.v) * 0.04;
    } else c.v *= 0.9995;
    if (c.dashT > 0) c.dashT--;
    c.v = Math.max(0, c.v);
    // ---- the hills: load, lightness and flight ----
    const v2 = c.v * c.v;
    if (!c.air) {
      c.load = clamp(1 + tk.YC[i] * v2 / GRAV, 0, 2.6);
      if (tk.YC[i] * v2 < -GRAV * 1.02) {          // over the top faster than it falls away: off the ground
        c.air = 0.0001; c.hA = TK.yAt(tk, c.z) + 0.0001; c.vy = tk.YS[i] * c.v; if (me) Chip.sfx('air');
      }
    }
    if (c.air) {
      c.vy -= GRAV; c.hA += c.vy;
      const road = TK.yAt(tk, c.z + c.v);
      c.air = c.hA - road;
      if (c.air <= 0) {
        const hit = -(c.vy - tk.YS[i] * c.v);
        c.air = 0; c.vy = 0; c.load = 1.6;
        if (hit > 0.08) { c.v *= 1 - Math.min(0.06, hit * 0.2); if (me) { S.shake = Math.min(8, hit * 30); Chip.sfx('land'); this.rumble(120, Math.min(1, hit * 4)); this.sparks(c, 6, '#ffd890'); } }
      }
    }
    c.grip = c.air ? 0.12 : ph.grip * clamp(0.35 + 0.65 * c.load, 0.4, 1.75);
    // the load of a dip charges the shield (a hard, fast line through a valley pays)
    c.chg = 0; c.chgK = '';
    if (!c.air && c.load > 1.3 && c.sh < 100) { const q = Math.min(0.2, (c.load - 1.3) * 0.4); c.sh = Math.min(100, c.sh + q); c.chg = q; c.chgK = 'load'; }
    if (me && !c.air) {
      if (c.load > 1.45) c.gripMsg = 40; else if (c.load < 0.45) c.gripMsg = -40;
    }
    if (c.gripMsg > 0) c.gripMsg--; else if (c.gripMsg < 0) c.gripMsg++;
    // ---- across the road ----
    const curve = tk.C[i];
    const turn = 0.0215 * (0.55 + 0.45 * Math.min(1, c.v / 1.3)) * (brake ? 1.35 : 1);
    let tvx = steer * turn * Math.min(1.3, c.grip + 0.15) - curve * v2 * 0.47 / Math.max(0.35, c.grip);
    if (c.air) tvx = c.vx + steer * 0.0015;
    if (c.sideT > 0) { c.sideT--; tvx += c.sideDir * 0.045 * (c.sideT / 16); }
    c.vx += (tvx - c.vx) * (c.air ? 0.02 : clamp(0.18 * c.grip, 0.06, 0.35));
    c.yaw = clamp(steer * 0.12 + (c.vx - curve * c.v * 2) * 3, -0.35, 0.35);
    if (c.spin > 0) c.spin = c.spin > 0.02 ? c.spin * 0.86 : 0;
    if (inTube) {
      // round the tube: the lateral place is an angle; slow cars slide to the floor, and near the end everything does
      if (!c.tubeT) { c.th = c.x * K.RW / K.TR; c.tubeT = 1; }
      c.tubeT++;
      let left = 0; for (let j = 1; j < 140; j++) if (!tk.T[(i + j) % N]) { left = j; break; }
      const pull = (left && left < 140 ? 0.0006 + (140 - left) * 0.00004 : 0) + Math.max(0, 1.1 - c.v) * 0.003;
      c.vx -= Math.sin(c.th) * pull * K.TR / K.RW * 6;
      c.th += c.vx * K.RW / K.TR;
      if (c.th > Math.PI) c.th -= Math.PI * 2; if (c.th < -Math.PI) c.th += Math.PI * 2;
      if (c.tubeT === 2) c.tth = c.th; else { let d = c.th - c.tth; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; c.tth += d * 0.1; }
      c.x = clamp(c.th * K.TR / K.RW, -1, 1);
      if (tk.FL[i] & TK.F_TUBE_DASH && Math.abs(c.th) < 0.5) { if (!c.dashT) { if (me) { Chip.sfx('dash'); this.rumble(80, 0.4); } } c.dashT = 50; }
    } else {
      if (c.tubeT) { c.x = clamp(c.th * K.TR / K.RW, -0.86, 0.86); c.tubeT = 0; c.th = 0; }
      c.x += c.vx;
      const lim = 1 - 0.15;
      if (Math.abs(c.x) > lim) {
        const sd = Math.sign(c.x), into = Math.abs(c.vx);
        c.x = sd * lim; c.vx = -sd * Math.max(0.006, into * 0.5);
        c.v *= 0.985 - Math.min(0.05, into * 0.8);
        const dmg = (0.3 + into * 70) * ph.armor; c.sh -= dmg;
        if (me) { if (c.scrape <= 0) Chip.sfx('scrape'); c.scrape = 8; S.shake = Math.max(S.shake, 2 + into * 60); if (into > 0.01) this.rumble(90, 0.5); this.sparks(c, 2 + (into * 100 | 0), '#ffe080', sd); }
        c.hitT = Math.max(c.hitT, 6);
      }
      if (c.scrape > 0) c.scrape--;
      const fl = tk.FL[i];
      if (fl && !c.air) {
        const inR = c.x >= tk.FX0[i] && c.x <= tk.FX1[i];
        if (fl & TK.F_DASH && inR) { if (c.dashT < 40) { if (me) { Chip.sfx('dash'); this.rumble(80, 0.4); this.msg('DASH!', '#ffd040', 40); } } c.dashT = 55; }
        if (fl & TK.F_JUMP && inR) { c.air = 0.001; c.hA = TK.yAt(tk, c.z) + 0.001; c.vy = 0.2 + c.v * 0.045; if (me) { Chip.sfx('jump'); this.msg('JUMP!', '#7ef0a0', 40); } }
        c.pit = fl & TK.F_PIT && inR ? 1 : 0;
        if (c.pit && c.sh < 100) { c.sh = Math.min(100, c.sh + PITC); c.chg = PITC; c.chgK = 'pit'; if (me && (S.time & 7) === 0) Chip.sfx('pit'); }
      } else c.pit = 0;
    }
    if (c.hitT > 0) c.hitT--;
    c.tx += (c.x - c.tx) * 0.1;
    // ---- along ----
    const before = c.z;
    c.z += c.v;
    this.laps(c, before, tk);
    // out of shield is not the end: a knock with nothing left is
    if (c.sh < 0 && !c.gone && !c.fin) this.wreck(c);
  },
  laps(c, before, tk) {
    const S = this.S, N = tk.N, sl = tk.startLine, me = c === S.cars[S.pi];
    const d0 = Math.floor((before - sl) / N), d1 = Math.floor((c.z - sl) / N);
    if (d1 > d0 && d1 >= 1 || (d0 < 0 && d1 >= 0)) {
      const lap = d1 + 1;   // the lap now begun (1 = the first)
      if (lap > 1) c.lapT.push(S.time - (c.lapAt || 0));
      c.lapAt = S.time; c.lap = lap;
      if (me && lap > 1 && lap <= LAPS) {
        S.lapFlash = 120;
        if (lap === LAPS) { this.msg('FINAL LAP', '#ff6a8a', 140); Chip.sfx('final'); Chip.tempo(1.06); } else { this.msg('LAP ' + lap, '#ffffff', 100); Chip.sfx('lap'); }
        // the rank limit: out past it on the line and the race is lost
        const lim = lap === 2 ? 15 : 10;
        if (!S.ta && c.rank > lim) { this.retire('RANKED OUT'); return; }
      }
      if (lap > LAPS && !c.fin) {
        c.fin = S.time; c.lap = LAPS;
        if (me) {
          S.mode = 'finish'; S.t = 0; c.ai = { lane: 0, skill: 0.9, cd: 999, boostAt: 1e9, wall: 0, auto: 1 };
          Chip.play(c.rank <= 3 && !S.ta ? 'win' : 'goal'); this.rumble(300, 0.5);
        }
      }
    }
  },
  wreck(c) {
    const S = this.S; c.gone = 1; c.v = 0;
    for (let k = 0; k < 18; k++) S.fx.push({ k: 'boom', car: c.id, x: 0, y: 0, vx: (rng(S) - 0.5) * 3, vy: -rng(S) * 3, g: 0.12, t: 0, life: 40 + (rng(S) * 30 | 0) });
    if (c === S.cars[S.pi]) { Chip.sfx('explode'); this.rumble(500, 1); S.shake = 10; this.retire('MACHINE DOWN'); }
    else if (Math.abs(this.gap(c, S.cars[S.pi])) < 80) Chip.sfx('explode');
  },
  retire(why) {
    const S = this.S, P = S.cars[S.pi];
    S.why = why; S.mode = 'finish'; S.t = 0; S.lost = 1; P.ai = { lane: 0, skill: 0.6, cd: 999, boostAt: 1e9, wall: 0, auto: 1 };
    Chip.play('lost');
  },
  // how far b is ahead of a along the track (segments, + = ahead), wrapping round a lap
  gap(a, b) { const N = this.tk().N; let d = (b.z - a.z) % N; if (d > N / 2) d -= N; if (d < -N / 2) d += N; return d; },
  sparks(c, n, col, side) {
    const S = this.S;
    for (let k = 0; k < n; k++) S.fx.push({ k: 'spark', car: c.id, side: side || 0, x: (rng(S) - 0.5) * 8 + (side || 0) * 14, y: -rng(S) * 4, vx: (rng(S) - 0.5) * 2 - (side || 0) * 0.8, vy: -0.5 - rng(S) * 1.6, g: 0.18, t: 0, life: 14 + (rng(S) * 10 | 0), c: col });
  },
  /* ---------------- the AI drivers ---------------- */
  ai(c, tk) {
    const S = this.S, N = tk.N, P = S.cars[S.pi], ai = c.ai;
    const i = ix(c.z, N), ahead = ix(c.z + 24 + c.v * 8, N);
    const pilot = c.pilot, rel = pilot ? (S.rel[pilot] || 0) : 0;
    let tgt = clamp(tk.LINE[ahead] + ai.lane * 0.4, -0.78, 0.78);
    if (tk.T[ahead] && ai.wall) tgt = ai.wall * 0.9;   // some ride high on the tube's wall
    // traffic: a car close ahead in the way: go round it on the side with more room
    let side = 0;
    for (const o of S.cars) {
      if (o === c || o.gone) continue;
      const dz = this.gap(c, o); if (dz <= 0 || dz > 14 + c.v * 4) continue;
      const dx = o.x - c.x; if (Math.abs(dx) > 0.28) continue;
      if (o === P && pilot && rel >= 2) continue;   // a friend does not mind following
      tgt = o.x + (dx > 0 ? -0.33 : 0.33); if (Math.abs(tgt) > 0.8) tgt = o.x + (dx > 0 ? 0.33 : -0.33);
      break;
    }
    // the rivals and the player
    const dzP = this.gap(c, P);
    if (pilot && !P.fin && !ai.auto) {
      if (rel <= -2 && dzP > -30 && dzP < 18) {
        // angry: block the player from in front, ram from beside
        if (dzP < 0 && dzP > -26) tgt = P.x;
        if (Math.abs(dzP) < 3.2 && Math.abs(P.x - c.x) < 0.48 && ai.cd <= 0) { side = Math.sign(P.x - c.x) || 1; ai.cd = 140; this.say(pilot, 'attack'); }
      }
      if (rel >= 2 && dzP < 0 && dzP > -22 && !ai.gave) {
        // a friend in front holds a steady line for the player to draft (once a race)
        tgt = c.x; if (dzP > -12 && Math.abs(P.x - c.x) < 0.15) { ai.gave = 1; this.say(pilot, 'give'); }
      }
    }
    if (ai.cd > 0) ai.cd--;
    // the field keeps the race close: a little faster when far behind the player, a little slower far in front
    if (!ai.auto && !S.ta) ai.rb = dzP > 400 ? 1.05 : dzP > 150 ? 1.02 : dzP < -500 ? 0.95 : dzP < -200 ? 0.98 : 1;
    const steer = clamp((tgt - c.x) * 7 - c.vx * 25 + tk.C[i] * c.v * c.v * 18, -1, 1);
    const sharp = Math.abs(tk.C[ahead]) > 0.0075 && c.v > c.ph.vmax * 0.98;
    // the AI burns on the straights while it has shield to spare (the rivals run it lower; an angry one lower still)
    let boost = false;
    const thr = (pilot ? (pilot === 'apex' ? 30 : rel <= -2 ? 26 : 40) : 52) + (S.gm === 'novice' ? 14 : S.gm === 'master' ? -10 : 0);
    if (ai.burnT > 0) { ai.burnT--; boost = c.sh > thr - 12; if (!boost) ai.burnT = 0; }
    else if (!ai.auto || ai.auto === 2) { if (c.sh > thr && S.time > ai.boostAt && Math.abs(tk.C[ahead]) < 0.0035) { ai.burnT = 30 + (rng(S) * 60 | 0); ai.boostAt = S.time + 50 + (rng(S) * 160 | 0); } }
    else if (c.sh > 60 && S.time > ai.boostAt && Math.abs(tk.C[ahead]) < 0.0025) { ai.burnT = 40; ai.boostAt = S.time + 90; }
    return { steer, acc: 1, brake: sharp && rel > -2 && c.id % 3 === 0 ? 1 : 0, boost, side };
  },
  /* ---------------- cars against cars ---------------- */
  collide(tk) {
    const S = this.S, cs = S.cars, P = cs[S.pi];
    for (let a = 0; a < cs.length; a++) {
      const A1 = cs[a]; if (A1.gone || A1.air > 1.5) continue;
      for (let b = a + 1; b < cs.length; b++) {
        const B1 = cs[b]; if (B1.gone || B1.air > 1.5) continue;
        if (!!A1.tubeT !== !!B1.tubeT) continue;
        const dz = this.gap(A1, B1); if (Math.abs(dz) > K.CARL) continue;
        const ax = A1.tubeT ? A1.th * K.TR / K.RW : A1.x, bx = B1.tubeT ? B1.th * K.TR / K.RW : B1.x;
        const dx = bx - ax; if (Math.abs(dx) > 0.3) continue;
        // they touch: who was moving into whom
        const sd = Math.sign(dx) || 1, ov = 0.3 - Math.abs(dx), mA = A1.ph.mass, mB = B1.ph.mass;
        const rel = (A1.vx - B1.vx) * sd;   // + = closing sideways
        const kA = mB / (mA + mB), kB = mA / (mA + mB);
        if (Math.abs(dz) < K.CARL * 0.62 || ov < 0.14) {
          // side by side: pushed apart; a side attack hits hard
          A1.vx -= sd * (ov * 0.18 + Math.max(0, rel) * 0.9) * kA; B1.vx += sd * (ov * 0.18 + Math.max(0, rel) * 0.9) * kB;
          const atkA = A1.sideT > 0 && A1.sideDir === sd, atkB = B1.sideT > 0 && B1.sideDir === -sd;
          // a knock costs shield once (not every frame two cars rub); the field knocks each other less than the player
          const fk = A1.ai && B1.ai ? 0.4 : 0.7;
          let dA = A1.hitT > 0 ? 0 : (0.5 + Math.max(0, rel) * 70) * A1.ph.armor * fk, dB = B1.hitT > 0 ? 0 : (0.5 + Math.max(0, rel) * 70) * B1.ph.armor * fk;
          if (atkA) { dB += 13 * mA / mB * B1.ph.armor; B1.vx += sd * 0.05 * kB; B1.spin = 0.5 * sd; A1.sideT = 0; dA *= 0.4; }
          if (atkB) { dA += 13 * mB / mA * A1.ph.armor; A1.vx -= sd * 0.05 * kA; A1.spin = -0.5 * sd; B1.sideT = 0; dB *= 0.4; }
          if (rel > 0.004 || atkA || atkB) { A1.sh -= dA; B1.sh -= dB; A1.hitT = B1.hitT = 10; this.bump(A1, B1, atkA, atkB, Math.max(rel, atkA || atkB ? 0.03 : 0)); }
        } else {
          // nose to tail: the one behind is held back, the one in front nudged on
          const back = dz > 0 ? A1 : B1, front = dz > 0 ? B1 : A1;
          if (back.v > front.v) {
            const dv = back.v - front.v;
            back.v = front.v - 0.01; front.v += dv * 0.35 * back.ph.mass / front.ph.mass;
            const fk = back.ai && front.ai ? 0.4 : 0.7;
            if (back.hitT <= 0) back.sh -= (0.5 + dv * 20) * back.ph.armor * fk;
            if (front.hitT <= 0) front.sh -= (0.3 + dv * 12) * front.ph.armor * fk;
            back.hitT = front.hitT = 8;
            this.bump(back, front, false, false, dv * 0.2);
          }
        }
      }
    }
  },
  // a knock: sound, sparks, a shake when the player is in it, and what the rivals remember
  bump(a, b, atkA, atkB, k) {
    const S = this.S, P = S.cars[S.pi];
    const meIn = a === P || b === P; if (!meIn) return;
    const o = a === P ? b : a, mineAtk = a === P ? atkA : atkB, theirAtk = a === P ? atkB : atkA;
    Chip.sfx(mineAtk || theirAtk ? 'smash' : 'bump'); S.shake = Math.max(S.shake, mineAtk || theirAtk ? 7 : 3 + k * 80);
    this.rumble(mineAtk || theirAtk ? 180 : 80, mineAtk || theirAtk ? 0.9 : 0.4);
    this.sparks(P, mineAtk || theirAtk ? 10 : 4, '#ffffff', Math.sign(o.x - P.x));
    if (o.pilot && (mineAtk || k > 0.012) && (o.memT || 0) < S.time) {
      o.memT = S.time + 150;
      S.rel[o.pilot] = clamp((S.rel[o.pilot] || 0) - (mineAtk ? 1 : 0.5), -3, 3);
      this.say(o.pilot, 'hit');
    }
  },
  /* ---------------- the draft ribbons ---------------- */
  drafts(tk) {
    const S = this.S, cs = S.cars, P = cs[S.pi];
    for (const c of cs) {
      if (c.gone) continue;
      let n = 0, lead = null;
      for (const o of cs) {
        if (o === c || o.gone || o.air > 1 || !!o.tubeT !== !!c.tubeT) continue;
        const dz = this.gap(c, o); if (dz < TRAIL0 || dz > TRAIL1) continue;
        // the trail lies along where the car in front has been (it bends toward its trailing place tx)
        const q = Math.min(1, (dz - TRAIL0) / (TRAIL1 - TRAIL0) * 1.6);
        const cx = c.tubeT ? c.th : c.x, rx = c.tubeT ? o.th + (o.tth - o.th) * q : o.x + (o.tx - o.x) * q;
        if (Math.abs(cx - rx) < (c.tubeT ? 0.16 : 0.13)) { n++; if (!lead || this.gap(c, lead) > dz) lead = o; }
      }
      c.drN = n; c.drLead = lead ? lead.id : -1;
      if (n) {
        // riding a trail: its energy flows into the shield (SIPHON), more from two at once
        const q = SIPHON * (1 + (n - 1) * 0.5) * Math.min(1.2, c.v / 1.8);
        if (c.sh < 100) { c.sh = Math.min(100, c.sh + q); c.chg += q; c.chgK = 'trail'; }
        c.draft += 1;
        if (c === P && (S.time & 15) === 0) Chip.sfx('draft');
        if (c === P && c.draft === 30) { this.msg('SIPHON', '#7ef0ff', 50); Chip.sfx('getboost'); this.rumble(60, 0.25); }
        // a rival towed long enough by the player warms to them
        if (lead === P && c.pilot) { c.towT = (c.towT || 0) + 1; if (c.towT === 240) { S.rel[c.pilot] = clamp((S.rel[c.pilot] || 0) + 1, -3, 3); this.say(c.pilot, 'tow'); } }
      } else c.draft = 0;
    }
  },
  ranks(tk) {
    const S = this.S, cs = S.cars;
    const order = cs.slice().sort((a, b) => (a.fin && b.fin) ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : a.gone !== b.gone ? a.gone - b.gone : b.z - a.z);
    const P = cs[S.pi], was = P.rank;
    order.forEach((c, k) => { c.rank = k + 1; });
    // a rival the player just passed has something to say
    if (was && P.rank < was && !S.ta && S.mode === 'race') {
      const passed = order[P.rank];   // the car now right behind
      if (passed && passed.pilot && (passed.passT || 0) < S.time) { passed.passT = S.time + 600; if (Math.abs(this.gap(P, passed)) < 10) this.say(passed.pilot, 'pass'); }
    }
  },
  /* ---------------- the camera (kept in S: draw only reads it) ---------------- */
  camera(snap) {
    const S = this.S, tk = this.tk(), N = tk.N, C = S.cam, P = S.cars[S.pi];
    const v = P.v, lerp = (a, b, k) => snap ? b : a + (b - a) * k;
    const cd = 6.4 + Math.min(2.2, v) * 0.45;
    const zc = P.z - cd;
    const iz = ((Math.floor(zc) % N) + N) % N, fz = zc - Math.floor(zc);
    const inT = !!tk.T[iz] && !!P.tubeT;
    C.z = zc;
    C.hd = tk.HD[iz] + tk.C[iz] * fz;
    const intro = S.mode === 'intro' ? Math.max(0, 1 - S.t / 120) : 0;
    const f0 = 150 - 22 * Math.min(1, v / 2.1) - (P.boostT > 0 ? 10 : 0) - (P.dashT > 0 ? 5 : 0);
    C.f = lerp(C.f, f0, 0.08);
    const yRoad = Math.max(TK.yAt(tk, zc), TK.yAt(tk, P.z) - 0.5);
    if (inT) {
      C.th = C.tm ? lerp(C.th, P.th, 0.22) : P.th;
      const r = K.TR - 3.1;
      C.x = lerp(C.x, Math.sin(C.th) * r, C.tm ? 0.5 : 0.25);
      C.y = lerp(C.y, TK.yAt(tk, zc) + K.TR - Math.cos(C.th) * r, C.tm ? 0.5 : 0.25);
      C.roll = lerp(C.roll, C.th, C.tm ? 0.25 : 0.12);
      if (!C.tm) C.tm = 1;
      C.hor = lerp(C.hor, HOR0 + 6, 0.1);
    } else {
      if (C.tm) { C.tm = 0; C.flash = 1; C.roll = clamp(C.roll, -0.15, 0.15); }
      const camH = 3.9 - Math.min(2, v) * 0.25 + intro * 16;
      C.x = lerp(C.x, P.x * K.RW * 0.82, 0.16);
      C.y = lerp(C.y, yRoad + camH + (P.air || 0) * 0.85, 0.3);
      const slope = (TK.yAt(tk, P.z + 28) - TK.yAt(tk, P.z)) / 28;
      C.hor = lerp(C.hor, HOR0 + intro * 40 + clamp(slope * C.f * 0.65, -40, 40), 0.12);
      const bank = tk.B[ix(P.z, N)];
      C.roll = lerp(C.roll, clamp(bank + P.steer * 0.03 + (P.spin || 0) * 0.2, -0.16, 0.16), 0.1);
    }
    const cr = C.flash > 0 ? (C.flash -= 0.05) : 0; void cr;
    // where the camera is on the world map (the sea and the sun)
    const right = [Math.cos(C.hd), -Math.sin(C.hd)];
    C.wx = tk.WX[iz] + (tk.WX[(iz + 1) % N] - tk.WX[iz]) * fz + right[0] * C.x;
    C.wz = tk.WZ[iz] + (tk.WZ[(iz + 1) % N] - tk.WZ[iz]) * fz + right[1] * C.x;
    const sk = S.shake || 0;
    C.shx = sk > 0.3 ? Math.round(Math.sin(S.t * 2.3) * sk * 0.5) : 0; C.shy = sk > 0.3 ? Math.round(Math.cos(S.t * 3.1) * sk * 0.4) : 0;
  },

  /* ---------------- after the line ---------------- */
  toResults() {
    const S = this.S, P = S.cars[S.pi], mem = this.mem();
    // the field that has not finished is placed where it runs
    S.place = P.rank; S.total = P.fin || 0;
    mem.rel = Object.assign({}, S.rel); mem.races = (mem.races || 0) + 1;
    if (S.ta && P.fin && !S.lost) { const b = mem.best.ta; if (!b || P.fin < b) { mem.best.ta = P.fin; mem.ghost = S.rec; S.newBest = 1; } }
    if (P.lapT.length) { const bl = Math.min(...P.lapT); if (!mem.best.lap || bl < mem.best.lap) { mem.best.lap = bl; S.newLap = 1; } }
    this.saveMem(mem);
    S.mode = 'results'; S.t = 0; S.cleared = !S.lost && (S.ta || P.rank <= 3);
    Chip.play(S.cleared ? 'results' : 'cont');
  },
  stepResults() {
    const S = this.S;
    if (S.t > 60 && (IN.p('a') || IN.p('st')) || S.t > 900) {
      if (S.cleared) {
        S.score = S.total; this.afterGame();
      } else if (S.cont > 0) { S.mode = 'continue'; S.t = 0; S.cs = 0; Chip.play('cont'); }
      else { S.mode = 'gameover'; S.t = 0; Chip.play('over'); }
    }
  },
  stepContinue() {
    const S = this.S, n = 9 - Math.floor(S.t / 60);
    if (S.t > 20 && (IN.p('l') || IN.p('r') || IN.p('u') || IN.p('d'))) { S.cs ^= 1; Chip.sfx('move'); }
    if (S.t > 30 && (IN.p('a') || IN.p('st'))) {
      if (S.cs === 0) { S.cont--; S.conts++; Chip.sfx('coin'); S.lost = 0; S.why = null; this.startRace(); return; }
      S.mode = 'gameover'; S.t = 0; Chip.play('over'); return;
    }
    if (n < 0) { S.mode = 'gameover'; S.t = 0; Chip.play('over'); return; }
    if (S.t % 60 === 0 && S.t > 0) Chip.sfx('tick');
  },
  afterGame() {
    const S = this.S, sc = this.scores();
    // a race won (top three, or a time attack run) can go on the board of race times
    if (S.cleared && S.total && S.total < sc[sc.length - 1].s) { S.mode = 'entry'; S.t = 0; const last = BB.load().name; S.name = (typeof last === 'string' && last.length === 3 ? last : 'AAA').split(''); S.ni = 0; Chip.play('entry'); }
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
    const sc = this.scores().concat([{ n: S.name.join(''), s: S.total, m: S.mach }]).sort((a, b) => a.s - b.s).slice(0, 10);
    r.scores[this.boardKey(S.gm)] = sc; r.name = S.name.join(''); BB.save(r);
    this.S = this.attractState(); this.S.mode = 'scores'; this.S.board = S.gm; this.S.hl = S.name.join('') + S.total;
    Chip.play('title'); if (this.onEnd) this.onEnd();
  },
  /* ---------------- attract: title → demo race → the pilots → the board ---------------- */
  stepAttract() {
    const S = this.S, len = S.mode === 'title' ? 600 : S.mode === 'demo' ? 1500 : 560;
    if (S.mode === 'demo') {
      // a race the machine drives itself (no sound in the attract loop)
      const keep = this.S, mute = { play: Chip.play, sfx: Chip.sfx, stop: Chip.stop, tempo: Chip.tempo }, sv = BB.save;
      Chip.play = Chip.sfx = Chip.stop = Chip.tempo = () => {}; BB.save = () => {};
      try { this.S = S.inner; this.S.t++; if (['intro', 'count', 'race', 'finish'].includes(this.S.mode)) this.stepRace(); }
      finally { this.S = keep; Object.assign(Chip, mute); BB.save = sv; }
    }
    if (S.t > len) {
      const nx = { title: 'demo', demo: 'cast', cast: 'scores', scores: 'title' }[S.mode];
      S.mode = nx; S.t = 0;
      if (nx === 'demo') S.inner = this.demoState();
      else S.inner = null;
      if (nx === 'scores') S.board = ['standard', 'master', 'novice'][(S.bt = (S.bt || 0) + 1) % 3];
    }
  },
  demoState() {
    const keep = this.S, mute = { play: Chip.play, sfx: Chip.sfx, stop: Chip.stop, tempo: Chip.tempo };
    Chip.play = Chip.sfx = Chip.stop = Chip.tempo = () => {};
    const sv = BB.save; BB.save = () => {};
    this.S = { mode: 'intro', t: 0, gm: 'standard', mach: PLAYABLE[(keep.bt || 0) % 4], ta: 0, seed: (keep.t * 7919 + 13) >>> 0, cont: 0, conts: 0, round: 1, demo: 1 };
    this.startRace();
    const P = this.S.cars[this.S.pi]; P.ai = { lane: 0.1, skill: 1.0, cd: 999, boostAt: 300, wall: 0, auto: 1 };
    const inner = this.S; inner.demo = 1;
    this.S = keep; Object.assign(Chip, mute); BB.save = sv;
    return inner;
  },

  /* ================= draw ================= */
  draw(ctx) {
    const prev = D.use(ctx), S = this.S, m = S.mode;
    A.warmStep(m === 'race' ? 2 : 5);
    if (m === 'title') this.drawTitle();
    else if (m === 'demo') { const keep = this.S; this.S = S.inner; this.drawRace(ctx, true); this.S = keep; this.drawDemoBadge(); }
    else if (m === 'cast') this.drawCast();
    else if (m === 'scores') this.drawScores();
    else if (m === 'select') this.drawSelect();
    else if (m === 'entry') this.drawEntry();
    else if (m === 'continue') this.drawContinue();
    else if (m === 'results') this.drawResults();
    else if (m === 'gameover') this.drawOver();
    else this.drawRace(ctx, false);
    D.use(prev);
  },
  drawRace(ctx, demo) {
    const S = this.S, tk = this.tk(), P = S.cars[S.pi];
    // the trail being siphoned lies on the road as a bright ribbon too; every machine's light trail is drawn in the air
    const ribbons = [], trails = [];
    for (const c of S.cars) {
      if (c.gone || c.air > 1) continue;
      const dz = this.gap(P, c); if (dz < -8 || dz > 150) continue;
      const mine = P.drLead === c.id && P.drN > 0;
      const col = A.hex(A.SCHEMES[c.sch][4]);
      trails.push({ z: c.z, x: c.x, tx: c.tx, th: c.th, tth: c.tth, tube: !!c.tubeT, noz: A.nozOf(c.sch), len: 12 + c.v * 8, a: (c.burn ? 0.95 : 0.65) * (mine ? 1.25 : 1) * (c === P ? 0.6 : 1), c: col });
      if (mine && !c.tubeT) ribbons.push({ z: c.z - 2.5, len: 19.5, x0: c.x, x1: c.tx, a: 0.4 + 0.15 * Math.sin(S.t * 0.5), c: col });
    }
    // the ghost of the best run (time attack): where it was at this moment, drawn see-through
    const cars = S.cars;
    if (S.ghost && S.go && !P.fin) {
      const k = Math.min(S.ghost.length / 2 - 1, Math.floor(S.time / 4)) * 2;
      if (k >= 0) { const gz = S.ghost[k] / 10, gx = S.ghost[k + 1] / 1000; this._ghost = this._ghost || { sch: 'g4', ph: P.ph, steer: 0, yaw: 0, air: 0, th: 0, hitT: 0, boostT: 0, id: 99, ghost: 1 };
        Object.assign(this._ghost, { z: gz, x: gx, th: tk.T[ix(gz, tk.N)] ? gx * K.RW / K.TR : 0, tubeT: tk.T[ix(gz, tk.N)] }); }
    }
    const list = this._ghost && S.ghost && S.go ? cars.concat([this._ghost]) : cars;
    R.draw(ctx, { cam: S.cam, cars: list, t: S.t + S.time }, tk, { ribbons, trails, bloom: this.bloomK == null ? 1 : this.bloomK, fx: (g, glows, o) => this.drawGlows(g, glows, o) });
    this.drawFxScreen(ctx);
    this.drawHud(demo);
  },
};
window.ZenithGame = G;
BB.add(G);
})();
