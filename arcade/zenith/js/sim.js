/* ZENITH — the race itself (claude/zenith-spec.md §1–2). Twenty machines, three laps.
   One resource runs the race: the SHIELD is also the fuel. Hold BOOST and it burns, as long as you like; the lower it
   is the harder the boost pulls (REDLINE), and at zero one more knock is the end. It comes back three ways, none of
   which adds a button: 1 the light trail behind every machine (ride it and you SIPHON its energy), 2 the hills (a dip
   presses the machine down: GRIP UP and a CHARGE from the load; a crest lightens it, a fast one throws it in the air),
   3 the pit strip. The five named rivals remember you (hit them and they come for you, tow them and they tow you back).
   Everything here is plain numbers on (z along the course, x across it); the renderer only reads it.
   The rules are the ones of the BITBOX prototype (bitbox/games/zenith/game.js); keep the two in step while both live. */
import { K, F_PIT, F_DASH, F_JUMP, F_LINE, F_TUBE_DASH, yAt } from 'zen/track';

export const LAPS = 3, NCARS = 20, GRAV = 0.0105;
export const BURN = 0.3, SIPHON = 0.15, PITC = 0.7, TRAIL0 = 2.5, TRAIL1 = 22;
export const KMH = 560;   // km/h per (segment / frame)
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ix = (z, N) => ((Math.floor(z) % N) + N) % N;
export function rng(S) { S.seed = (Math.imul(S.seed ^ (S.seed >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; let t = S.seed; t = Math.imul(t ^ (t >>> 12), 0x297a2d39); t ^= t >>> 15; return (t >>> 0) / 4294967296; }

/* ---------------- machines and pilots ---------------- */
// stats 1..5: speed, acceleration, grip, body (each machine's add up to 12; the champion's more)
export const MACH = {
  red: { name: 'RED VECTOR', pilot: 'kai', st: [3, 3, 3, 3] },
  blue: { name: 'BLUE LANCE', pilot: 'sera', st: [5, 3, 2, 2] },
  gold: { name: 'GOLD BISON', pilot: 'doc', st: [3, 2, 2, 5] },
  green: { name: 'GREEN WISP', pilot: 'pico', st: [2, 5, 4, 1] },
  black: { name: 'BLACK ZENITH', pilot: 'apex', st: [5, 4, 4, 4] },
  volt: { name: 'MAX VOLT', pilot: 'volt', st: [4, 3, 2, 5] },
};
export const PLAYABLE = ['red', 'blue', 'gold', 'green'];
export const RIVALS = ['kai', 'sera', 'doc', 'pico', 'apex', 'volt'];
export const SCH_OF = { kai: 'red', sera: 'blue', doc: 'gold', pico: 'green', apex: 'black', volt: 'volt' };
export const PILOT_NAME = { kai: 'KAI', sera: 'SERA', doc: 'DOC', pico: 'PICO', apex: 'THE APEX', volt: 'MAX VOLT' };
const FIELD = ['g1', 'g2', 'g3', 'g4', 'g5', 'g6'];
export const physOf = st => ({ vmax: 1.88 + st[0] * 0.05, acc: 0.0042 + st[1] * 0.0013, grip: 0.82 + st[2] * 0.07, mass: 0.7 + st[3] * 0.15, armor: 1.2 - st[3] * 0.08 });

export class Race {
  /* tk: the course; o: { gm: 'novice'|'standard'|'master', mach, ta (time attack), seed, mem (the rivals' memory), demo }
     hooks: ev(name, a) for sounds and the like, say(pilot, kind, line) for a rival's line. */
  constructor(tk, o, hooks) {
    this.tk = tk; this.h = hooks || {};
    const S = this.S = { gm: o.gm, mach: o.mach, ta: o.ta ? 1 : 0, seed: (o.seed >>> 0) || 1, demo: o.demo ? 1 : 0, mode: 'intro', t: 0 };
    const mem = o.mem || { rel: {} };
    S.rel = Object.assign({ kai: 0, sera: 0, doc: 0, pico: 0, apex: -1, volt: 0 }, mem.rel || {});
    const mk = (sch, pilot, ai) => {
      const st = pilot && MACH[SCH_OF[pilot]] ? MACH[SCH_OF[pilot]].st : MACH[sch] ? MACH[sch].st : [3, 3, 3, 3];
      return { sch, pilot: pilot || null, ph: physOf(st), z: 0, x: 0, vx: 0, th: 0, v: 0, steer: 0, yaw: 0, air: 0, vy: 0, hA: 0, sh: 100, boostT: 0, dashT: 0,
        draft: 0, drN: 0, drLead: -1, hitT: 0, spin: 0, sideT: 0, sideDir: 0, sideCd: 0, lap: 0, fin: 0, rank: 0, gone: 0, tx: 0, load: 1, grip: 1, pit: 0,
        ai: ai || null, tubeT: 0, scrape: 0, towT: 0, lapT: [], burn: 0, tth: 0, chg: 0, chgK: '', gripMsg: 0 };
    };
    const order = [];
    const pi = S.ta ? 0 : 11;
    if (S.ta) order.push(mk(S.mach, MACH[S.mach].pilot, null));
    else {
      const rivals = RIVALS.filter(p => p !== MACH[S.mach].pilot);
      const field = []; for (let k = 0; k < NCARS - 1 - rivals.length; k++) field.push(mk(FIELD[k % FIELD.length], null, {}));
      const ri = rivals.map(p => mk(SCH_OF[p], p, {}));
      const apex = ri.find(c => c.pilot === 'apex'), others = ri.filter(c => c !== apex);
      const slots = new Array(NCARS).fill(null);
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
    S.cars = order; S.pi = pi; S.time = 0; S.go = 0; S.msgs = []; S.shake = 0; S.lapFlash = 0; S.early = 0;
    S.ghost = S.ta ? (mem.ghost || null) : null; S.rec = S.ta ? [] : null;
  }
  get P() { return this.S.cars[this.S.pi]; }
  ev(name, a) { if (this.h.ev && !this.S.demo) this.h.ev(name, a); }
  msg(txt, c, len) { const S = this.S; S.msgs = S.msgs.filter(m => m.txt !== txt); S.msgs.push({ txt, c: c || '#ffffff', t: 0, len: len || 90 }); if (S.msgs.length > 3) S.msgs.shift(); }
  say(pilot, kind) { if (this.h.say && !this.S.demo) this.h.say(pilot, kind, this.S.rel[pilot] || 0); }
  gap(a, b) { const N = this.tk.N; let d = (b.z - a.z) % N; if (d > N / 2) d -= N; if (d < -N / 2) d += N; return d; }

  /* one frame. inp: { h(k), p(k), ax } with keys l r u d a b (accel / boost) sl sr (side attack); null for the machine */
  step(inp) {
    const S = this.S, tk = this.tk; S.t++;
    this.inp = inp;
    if (S.mode === 'intro') { if (S.t > 150) { S.mode = 'count'; S.t = 0; } return; }
    if (S.mode === 'count') {
      // four beats (red ×3, then green); accel held through the last red and pressed again on the green = a rocket start
      const P = this.P;
      if (S.t % 50 === 1 && S.t < 160) this.ev(S.t > 140 ? 'go' : 'beep');
      if (inp && inp.p('a') && S.t > 120 && S.t < 150) S.early = 1;
      if (S.t >= 150) {
        S.mode = 'race'; S.t = 0; S.go = 1; this.ev('start');
        if (inp && !P.ai && inp.h('a') && !S.early) { P.dashT = 70; P.v = 0.6; this.msg('ROCKET START!', '#7ef0ff', 80); this.ev('dash'); }
        for (const c of S.cars) if (c.ai && rng(S) < 0.3) c.dashT = 30 + (rng(S) * 30 | 0);
      }
      return;
    }
    S.time++;
    for (const c of S.cars) if (!c.gone) this.drive(c, tk);
    this.collide();
    this.drafts();
    this.ranks();
    if (S.rec && S.time % 4 === 0 && !this.P.fin) { const P = this.P; S.rec.push(Math.round(P.z * 10), Math.round((P.tubeT ? P.th * K.TR / K.RW : P.x) * 1000)); }
    if (S.lapFlash > 0) S.lapFlash--;
    if (S.shake > 0) S.shake *= 0.86;
    for (const m of S.msgs) m.t++; S.msgs = S.msgs.filter(m => m.t < m.len);
    if (S.mode === 'finish') S.t2 = (S.t2 || 0) + 1;
  }

  drive(c, tk) {
    const S = this.S, N = tk.N, P = this.P, me = c === P, inp = this.inp;
    const i = ix(c.z, N), inTube = !!tk.T[i];
    const ph = c.ph;
    let steer = 0, acc = 0, brake = 0, boost = false;
    if (me && !c.ai && inp) {
      const tgt = (inp.h('r') ? 1 : 0) - (inp.h('l') ? 1 : 0);
      if (inp.ax != null && Math.abs(inp.ax) > 0.1) c.steer += (inp.ax - c.steer) * 0.5;
      else c.steer += clamp(tgt - c.steer, -0.14, 0.14);
      steer = c.steer;
      acc = inp.h('a') ? 1 : 0;
      brake = inp.h('d') ? 1 : 0;
      boost = inp.h('b');
      // the side attack: a quick double tap left / right (or a shoulder button) with a car alongside on that side
      for (const [act, d] of [['l', -1], ['r', 1]]) {
        const k = 'tap' + act, near = () => S.cars.some(o => o !== c && !o.gone && Math.abs(this.gap(c, o)) < 6 && (o.x - c.x) * d > 0 && (o.x - c.x) * d < 0.62);
        if (inp.p('s' + act) && c.sideCd <= 0) { c.sideT = 16; c.sideDir = d; c.sideCd = 42; this.ev('side'); continue; }
        if (inp.p(act)) {
          if (c[k] > 0 && c[k + 'q'] && c.sideCd <= 0 && near()) { c.sideT = 16; c.sideDir = d; c.sideCd = 42; this.ev('side'); c[k] = 0; }
          else { c[k] = 12; c[k + 'q'] = 0; c[k + 'h'] = 0; }
        }
        if (inp.h(act)) c[k + 'h'] = (c[k + 'h'] || 0) + 1; else if (c[k] > 0 && c[k + 'h'] > 0 && c[k + 'h'] <= 8) c[k + 'q'] = 1;
        if (c[k] > 0) c[k]--;
      }
    } else if (c.ai) {
      const o = this.ai(c, tk); steer = c.steer = o.steer; acc = o.acc; brake = o.brake; boost = o.boost;
      if (o.side && c.sideCd <= 0) { c.sideT = 16; c.sideDir = o.side; c.sideCd = 110; }
    }
    if (c.sideCd > 0) c.sideCd--;
    // ---- speed: the boost burns the shield as long as it is held; the emptier the shield, the harder it pulls (REDLINE)
    const was = c.burn;
    c.burn = boost && c.sh > 0 && S.go ? 1 : 0;
    if (c.burn) { c.sh = Math.max(0, c.sh - BURN); if (me && !was) { this.ev('boost'); S.shake = Math.max(S.shake, 2.5); } if (me && c.sh === 0 && (S.time & 15) === 0) this.ev('tick'); }
    if (me && was && !c.burn) this.ev('boostEnd');
    c.boostT = c.burn ? 30 : Math.max(0, c.boostT - 2);
    const red = 1 - c.sh / 100;
    const bst = c.burn ? 1.2 + 0.2 * red * red : 1, dsh = c.dashT > 0 ? 1.2 : 1, drf = 1 + Math.min(2, c.drN) * 0.035;
    const aiK = c.ai ? c.ai.skill * (c.ai.rb || 1) : 1;
    const vmax = ph.vmax * aiK * bst * dsh * drf * (c.pit ? 0.97 : 1);
    if (!c.air) {
      if (acc) c.v += c.v < vmax ? (vmax - c.v) * ph.acc * (c.burn ? 4.2 : 2.6) + ph.acc * 0.3 : (vmax - c.v) * 0.03;
      else c.v *= 0.993;
      if (brake) c.v = Math.max(0, c.v - 0.022);
      c.v -= tk.YS[i] * 0.0045;
      if (c.v > vmax * 1.08) c.v += (vmax - c.v) * 0.04;
    } else c.v *= 0.9995;
    if (c.dashT > 0) c.dashT--;
    c.v = Math.max(0, c.v);
    // ---- the hills: load, lightness and flight
    const v2 = c.v * c.v;
    if (!c.air) {
      c.load = clamp(1 + tk.YC[i] * v2 / GRAV, 0, 2.6);
      if (tk.YC[i] * v2 < -GRAV * 1.02 && !inTube) { c.air = 0.0001; c.hA = yAt(tk, c.z) + 0.0001; c.vy = tk.YS[i] * c.v; if (me) this.ev('air'); }
    }
    if (c.air) {
      c.vy -= GRAV; c.hA += c.vy;
      const road = yAt(tk, c.z + c.v);
      c.air = c.hA - road;
      if (c.air <= 0) {
        const hit = -(c.vy - tk.YS[i] * c.v);
        c.air = 0; c.vy = 0; c.load = 1.6;
        if (hit > 0.08) { c.v *= 1 - Math.min(0.06, hit * 0.2); if (me) { S.shake = Math.min(8, hit * 30); this.ev('land', Math.min(1, hit * 4)); } }
      }
    }
    c.grip = c.air ? 0.12 : ph.grip * clamp(0.35 + 0.65 * c.load, 0.4, 1.75);
    // the load of a dip charges the shield
    c.chg = 0; c.chgK = '';
    if (!c.air && c.load > 1.3 && c.sh < 100) { const q = Math.min(0.2, (c.load - 1.3) * 0.4); c.sh = Math.min(100, c.sh + q); c.chg = q; c.chgK = 'load'; }
    if (me && !c.air) { if (c.load > 1.45) c.gripMsg = 40; else if (c.load < 0.45) c.gripMsg = -40; }
    if (c.gripMsg > 0) c.gripMsg--; else if (c.gripMsg < 0) c.gripMsg++;
    // ---- across the road
    const curve = tk.C[i];
    const turn = 0.0215 * (0.55 + 0.45 * Math.min(1, c.v / 1.3)) * (brake ? 1.35 : 1);
    let tvx = steer * turn * Math.min(1.3, c.grip + 0.15) - curve * v2 * 0.47 / Math.max(0.35, c.grip);
    if (c.air) tvx = c.vx + steer * 0.0015;
    if (c.sideT > 0) { c.sideT--; tvx += c.sideDir * 0.045 * (c.sideT / 16); }
    c.vx += (tvx - c.vx) * (c.air ? 0.02 : clamp(0.18 * c.grip, 0.06, 0.35));
    c.yaw = clamp(steer * 0.12 + (c.vx - curve * c.v * 2) * 3, -0.35, 0.35);
    if (c.spin) c.spin = Math.abs(c.spin) > 0.02 ? c.spin * 0.86 : 0;
    if (inTube) {
      // round the tube: the place across is an angle; slow cars slide to the floor, and near the end everything does
      if (!c.tubeT) { c.th = c.x * K.RW / K.TR; c.tubeT = 1; }
      c.tubeT++;
      let left = 0; for (let j = 1; j < 140; j++) if (!tk.T[(i + j) % N]) { left = j; break; }
      const pull = (left && left < 140 ? 0.0006 + (140 - left) * 0.00004 : 0) + Math.max(0, 1.1 - c.v) * 0.003;
      c.vx -= Math.sin(c.th) * pull * K.TR / K.RW * 6;
      c.th += c.vx * K.RW / K.TR;
      if (c.th > Math.PI) c.th -= Math.PI * 2; if (c.th < -Math.PI) c.th += Math.PI * 2;
      if (c.tubeT === 2) c.tth = c.th; else { let d = c.th - c.tth; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; c.tth += d * 0.1; }
      c.x = clamp(c.th * K.TR / K.RW, -1, 1);
      if (tk.FL[i] & F_TUBE_DASH && Math.abs(c.th) < 0.5) { if (!c.dashT && me) this.ev('dash'); c.dashT = 50; }
    } else {
      if (c.tubeT) { c.x = clamp(c.th * K.TR / K.RW, -0.86, 0.86); c.tubeT = 0; c.th = 0; }
      c.x += c.vx;
      const lim = 1 - 0.15;
      if (Math.abs(c.x) > lim) {
        const sd = Math.sign(c.x), into = Math.abs(c.vx);
        c.x = sd * lim; c.vx = -sd * Math.max(0.006, into * 0.5);
        c.v *= 0.985 - Math.min(0.05, into * 0.8);
        c.sh -= (0.3 + into * 70) * ph.armor;
        if (me) { if (c.scrape <= 0) this.ev('scrape', sd); c.scrape = 8; S.shake = Math.max(S.shake, 2 + into * 60); if (into > 0.01) this.ev('wallhit', into); }
        c.wallT = 8; c.wallSd = sd;
        c.hitT = Math.max(c.hitT, 6);
      }
      if (c.wallT > 0) c.wallT--;
      if (c.scrape > 0) c.scrape--;
      const fl = tk.FL[i];
      if (fl && !c.air) {
        const inR = c.x >= tk.FX0[i] && c.x <= tk.FX1[i];
        if (fl & F_DASH && inR) { if (c.dashT < 40 && me) { this.ev('dash'); this.msg('DASH', '#ffd040', 40); } c.dashT = 55; }
        if (fl & F_JUMP && inR) { c.air = 0.001; c.hA = yAt(tk, c.z) + 0.001; c.vy = 0.2 + c.v * 0.045; if (me) { this.ev('jump'); this.msg('JUMP', '#7ef0a0', 40); } }
        c.pit = fl & F_PIT && inR ? 1 : 0;
        if (c.pit && c.sh < 100) { c.sh = Math.min(100, c.sh + PITC); c.chg = PITC; c.chgK = 'pit'; if (me && (S.time & 7) === 0) this.ev('pit'); }
      } else c.pit = 0;
    }
    if (c.hitT > 0) c.hitT--;
    c.tx += (c.x - c.tx) * 0.1;
    const before = c.z;
    c.z += c.v;
    this.laps(c, before);
    if (c.sh < 0 && !c.gone && !c.fin) this.wreck(c);
  }
  laps(c, before) {
    const S = this.S, N = this.tk.N, sl = this.tk.startLine, me = c === this.P;
    const d0 = Math.floor((before - sl) / N), d1 = Math.floor((c.z - sl) / N);
    if (d1 > d0 && d1 >= 1 || (d0 < 0 && d1 >= 0)) {
      const lap = d1 + 1;
      if (lap > 1) c.lapT.push(S.time - (c.lapAt || 0));
      c.lapAt = S.time; c.lap = lap;
      if (me && lap > 1 && lap <= LAPS) {
        S.lapFlash = 120;
        if (lap === LAPS) { this.msg('FINAL LAP', '#ff6a8a', 140); this.ev('final'); } else { this.msg('LAP ' + lap, '#ffffff', 100); this.ev('lap'); }
        const lim = lap === 2 ? 15 : 10;   // the rank limit: past it on the line and the race is lost
        if (!S.ta && c.rank > lim) { this.retire('RANKED OUT'); return; }
      }
      if (lap > LAPS && !c.fin) {
        c.fin = S.time; c.lap = LAPS;
        if (me) { S.mode = 'finish'; S.t2 = 0; c.ai = { lane: 0, skill: 0.9, cd: 999, boostAt: 1e9, wall: 0, auto: 1 }; this.ev('finish', c.rank); }
      }
    }
  }
  wreck(c) {
    const S = this.S; c.gone = 1; c.v = 0; c.goneAt = S.time;
    if (c === this.P) { this.ev('explode', 1); S.shake = 10; this.retire('MACHINE DOWN'); }
    else if (Math.abs(this.gap(c, this.P)) < 80) this.ev('explode', 0);
  }
  retire(why) {
    const S = this.S, P = this.P;
    S.why = why; S.mode = 'finish'; S.t2 = 0; S.lost = 1; if (!P.gone) P.ai = { lane: 0, skill: 0.6, cd: 999, boostAt: 1e9, wall: 0, auto: 1 };
    this.ev('lost', why);
  }
  /* ---------------- the AI drivers ---------------- */
  ai(c, tk) {
    const S = this.S, N = tk.N, P = this.P, ai = c.ai;
    const i = ix(c.z, N), ahead = ix(c.z + 24 + c.v * 8, N);
    const pilot = c.pilot, rel = pilot ? (S.rel[pilot] || 0) : 0;
    let tgt = clamp(tk.LINE[ahead] + ai.lane * 0.4, -0.78, 0.78);
    if (tk.T[ahead] && ai.wall) tgt = ai.wall * 0.9;
    let side = 0;
    for (const o of S.cars) {
      if (o === c || o.gone) continue;
      const dz = this.gap(c, o); if (dz <= 0 || dz > 14 + c.v * 4) continue;
      const dx = o.x - c.x; if (Math.abs(dx) > 0.28) continue;
      if (o === P && pilot && rel >= 2) continue;
      tgt = o.x + (dx > 0 ? -0.33 : 0.33); if (Math.abs(tgt) > 0.8) tgt = o.x + (dx > 0 ? 0.33 : -0.33);
      break;
    }
    const dzP = this.gap(c, P);
    if (pilot && !P.fin && !ai.auto && c !== P) {
      if (rel <= -2 && dzP > -30 && dzP < 18) {
        if (dzP < 0 && dzP > -26) tgt = P.x;
        if (Math.abs(dzP) < 3.2 && Math.abs(P.x - c.x) < 0.48 && ai.cd <= 0) { side = Math.sign(P.x - c.x) || 1; ai.cd = 140; this.say(pilot, 'attack'); }
      }
      if (rel >= 2 && dzP < 0 && dzP > -22 && !ai.gave) { tgt = c.x; if (dzP > -12 && Math.abs(P.x - c.x) < 0.15) { ai.gave = 1; this.say(pilot, 'give'); } }
    }
    if (ai.cd > 0) ai.cd--;
    if (!ai.auto && !S.ta && c !== P) ai.rb = dzP > 400 ? 1.05 : dzP > 150 ? 1.02 : dzP < -500 ? 0.95 : dzP < -200 ? 0.98 : 1;
    const steer = clamp((tgt - c.x) * 7 - c.vx * 25 + tk.C[i] * c.v * c.v * 18, -1, 1);
    const sharp = Math.abs(tk.C[ahead]) > 0.0075 && c.v > c.ph.vmax * 0.98;
    let boost = false;
    const thr = (pilot ? (pilot === 'apex' ? 30 : rel <= -2 ? 26 : 40) : 52) + (S.gm === 'novice' ? 14 : S.gm === 'master' ? -10 : 0);
    if (ai.burnT > 0) { ai.burnT--; boost = c.sh > thr - 12; if (!boost) ai.burnT = 0; }
    else if (!ai.auto || ai.auto === 2) { if (c.sh > thr && S.time > ai.boostAt && Math.abs(tk.C[ahead]) < 0.0035) { ai.burnT = 30 + (rng(S) * 60 | 0); ai.boostAt = S.time + 50 + (rng(S) * 160 | 0); } }
    else if (c.sh > 60 && S.time > ai.boostAt && Math.abs(tk.C[ahead]) < 0.0025) { ai.burnT = 40; ai.boostAt = S.time + 90; }
    return { steer, acc: 1, brake: sharp && rel > -2 && c.id % 3 === 0 ? 1 : 0, boost, side };
  }
  /* ---------------- cars against cars ---------------- */
  collide() {
    const cs = this.S.cars;
    for (let a = 0; a < cs.length; a++) {
      const A1 = cs[a]; if (A1.gone || A1.air > 1.5) continue;
      for (let b = a + 1; b < cs.length; b++) {
        const B1 = cs[b]; if (B1.gone || B1.air > 1.5) continue;
        if (!!A1.tubeT !== !!B1.tubeT) continue;
        const dz = this.gap(A1, B1); if (Math.abs(dz) > K.CARL) continue;
        const ax = A1.tubeT ? A1.th * K.TR / K.RW : A1.x, bx = B1.tubeT ? B1.th * K.TR / K.RW : B1.x;
        const dx = bx - ax; if (Math.abs(dx) > 0.3) continue;
        const sd = Math.sign(dx) || 1, ov = 0.3 - Math.abs(dx), mA = A1.ph.mass, mB = B1.ph.mass;
        const rel = (A1.vx - B1.vx) * sd;
        const kA = mB / (mA + mB), kB = mA / (mA + mB);
        if (Math.abs(dz) < K.CARL * 0.62 || ov < 0.14) {
          A1.vx -= sd * (ov * 0.18 + Math.max(0, rel) * 0.9) * kA; B1.vx += sd * (ov * 0.18 + Math.max(0, rel) * 0.9) * kB;
          const atkA = A1.sideT > 0 && A1.sideDir === sd, atkB = B1.sideT > 0 && B1.sideDir === -sd;
          const fk = A1.ai && B1.ai ? 0.4 : 0.7;
          let dA = A1.hitT > 0 ? 0 : (0.5 + Math.max(0, rel) * 70) * A1.ph.armor * fk, dB = B1.hitT > 0 ? 0 : (0.5 + Math.max(0, rel) * 70) * B1.ph.armor * fk;
          if (atkA) { dB += 13 * mA / mB * B1.ph.armor; B1.vx += sd * 0.05 * kB; B1.spin = 0.5 * sd; A1.sideT = 0; dA *= 0.4; }
          if (atkB) { dA += 13 * mB / mA * A1.ph.armor; A1.vx -= sd * 0.05 * kA; A1.spin = -0.5 * sd; B1.sideT = 0; dB *= 0.4; }
          if (rel > 0.004 || atkA || atkB) { A1.sh -= dA; B1.sh -= dB; A1.hitT = B1.hitT = 10; this.bump(A1, B1, atkA, atkB, Math.max(rel, atkA || atkB ? 0.03 : 0)); }
        } else {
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
  }
  bump(a, b, atkA, atkB, k) {
    const S = this.S, P = this.P;
    if (a !== P && b !== P) return;
    const o = a === P ? b : a, mineAtk = a === P ? atkA : atkB, theirAtk = a === P ? atkB : atkA;
    const hard = mineAtk || theirAtk;
    this.ev(hard ? 'smash' : 'bump', { k, side: Math.sign(o.x - P.x) || 1 });
    S.shake = Math.max(S.shake, hard ? 7 : 3 + k * 80);
    P.bumpT = 10; P.bumpSd = Math.sign(o.x - P.x) || 1; P.bumpHard = hard ? 1 : 0;
    if (o.pilot && (mineAtk || k > 0.012) && (o.memT || 0) < S.time) {
      o.memT = S.time + 150;
      S.rel[o.pilot] = clamp((S.rel[o.pilot] || 0) - (mineAtk ? 1 : 0.5), -3, 3);
      this.say(o.pilot, 'hit');
    }
  }
  /* ---------------- the light trails (SIPHON) ---------------- */
  // where c's trail lies q of the way back (0 at the car … 1 at its end): the trail bends toward the trailing place tx
  trailX(o, q) { return o.tubeT ? o.th + (o.tth - o.th) * q : o.x + (o.tx - o.x) * q; }
  drafts() {
    const S = this.S, cs = S.cars, P = this.P;
    for (const c of cs) {
      if (c.gone) continue;
      let n = 0, lead = null;
      for (const o of cs) {
        if (o === c || o.gone || o.air > 1 || !!o.tubeT !== !!c.tubeT) continue;
        const dz = this.gap(c, o); if (dz < TRAIL0 || dz > TRAIL1) continue;
        const q = Math.min(1, (dz - TRAIL0) / (TRAIL1 - TRAIL0) * 1.6);
        const cx = c.tubeT ? c.th : c.x, rx = this.trailX(o, q);
        if (Math.abs(cx - rx) < (c.tubeT ? 0.16 : 0.13)) { n++; if (!lead || this.gap(c, lead) > dz) lead = o; }
      }
      c.drN = n; c.drLead = lead ? lead.id : -1;
      if (n) {
        const q = SIPHON * (1 + (n - 1) * 0.5) * Math.min(1.2, c.v / 1.8);
        if (c.sh < 100) { c.sh = Math.min(100, c.sh + q); c.chg += q; c.chgK = 'trail'; }
        c.draft += 1;
        if (c === P && c.draft === 30) { this.msg('SIPHON', '#7ef0ff', 50); this.ev('siphon'); }
        if (lead === P && c.pilot) { c.towT = (c.towT || 0) + 1; if (c.towT === 240) { S.rel[c.pilot] = clamp((S.rel[c.pilot] || 0) + 1, -3, 3); this.say(c.pilot, 'tow'); } }
      } else c.draft = 0;
    }
  }
  ranks() {
    const S = this.S, cs = S.cars;
    const order = cs.slice().sort((a, b) => (a.fin && b.fin) ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : a.gone !== b.gone ? a.gone - b.gone : b.z - a.z);
    const P = this.P, was = P.rank;
    order.forEach((c, k) => { c.rank = k + 1; });
    S.order = order;
    if (was && P.rank < was && !S.ta && S.mode === 'race') {
      const passed = order[P.rank];
      if (passed && passed.pilot && (passed.passT || 0) < S.time) { passed.passT = S.time + 600; if (Math.abs(this.gap(P, passed)) < 10) this.say(passed.pilot, 'pass'); }
    }
  }
}
