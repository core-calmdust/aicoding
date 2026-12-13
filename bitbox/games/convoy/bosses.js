/* CONVOY KING — the five bosses (attached to the game object). claude/bitbox-convoy-spec.md §4.
   Every boss fights beside or behind the rig, where the trailers can reach it: its weak parts are smashed by a swing that
   hits them hard enough (thr), a TNT blast takes 1.5×. A rig lost at a boss lets it patch a fifth of its armour back.
   1 BONECRUSHER — a monster truck: rams from the side, leaps over the rig and lands ahead. Tyres, then the engine.
   2 SCORPION — a tracked crane that follows behind: pincers snap at the last trailer, a wrecking ball swings across the road.
   3 TWIN VIPERS — two hot rods either side: flame jets, and a cable between them swept through the rig (a hard swing cuts it).
   4 IRON MAMMOTH — an armoured train on the line beside the road: turrets on its cars, then the boiler of its engine.
   5 KING JACKAL — Baron Vex's war rig, a rig like the player's: it whips its own trailers into yours (the harder swing wins). */
(function () {
'use strict';
const G = window.ConvoyGame; if (!G) return;
const { D } = BB;
const H = G._h, { pw, clamp, len2, drawRot, SW, PB, OY, HWU, TC } = H;
const C = () => window.BBCard;

const HP = {
  crusher: { tire: 8, engine: 14 },
  scorpion: { claw: 7, cab: 16 },
  vipers: { car: 18 },
  mammoth: { turret: 5, boiler: 14 },
  warrig: { trailer: 9, cab: 18 },
};

Object.assign(G, {
  bossMul() { const S = this.S; return (S.gm === 'easy' ? 0.7 : S.gm === 'arcade' ? 1.2 : 1) * (1 + 0.2 * ((S.round || 1) - 1)); },
  makeBoss(k) {
    const S = this.S, P = S.P, m = this.bossMul(), hp = n => Math.round(n * m);
    const B = { k, st: 'enter', t: 0, x: P.x, d: S.cam - 70, vx: 0, v: P.v + 1.2, side: P.x < 120 ? 1 : -1, parts: [], dt: 0, cyc: 0, stun: 0 };
    // thr ×1.35: only a whip (A wound up and let go) cracks armour, a plain swing just bumps it
    const part = (id, ox, od, r, hpN, thr) => B.parts.push({ id, ox, od, r, hp: hp(hpN), max: hp(hpN), thr: thr * 1.35, hit: 0, cd: 0 });
    if (k === 'crusher') { part('tireL', -19, -16, 9, HP.crusher.tire, 0.8); part('tireR', 19, -16, 9, HP.crusher.tire, 0.8); part('engine', 0, 14, 11, HP.crusher.engine, 0.9); B.x = P.x + B.side * 50; }
    if (k === 'scorpion') { part('clawL', -20, 30, 8, HP.scorpion.claw, 0.75); part('clawR', 20, 30, 8, HP.scorpion.claw, 0.75); part('cab', 0, 16, 12, HP.scorpion.cab, 0.9); B.ball = { a: 0, x: P.x, d: 0 }; }
    if (k === 'vipers') {
      B.cars = [-1, 1].map(s => ({ s, x: P.x + s * 46, d: S.cam - 40 - (s > 0 ? 30 : 0), vx: 0, v: P.v + 1.3, hp: hp(HP.vipers.car), max: hp(HP.vipers.car), hit: 0, cd: 0, st: 'in', t: 0, dead: 0, stun: 0, flame: 0 }));
      B.cable = 0;
    }
    if (k === 'mammoth') {
      const rr = window.ConvoyScenery.roadAt(this.def(), P.d), rx = Math.max(26, rr.cx - rr.hw - 4); B.x = rx; B.rail = rx; B.d = S.cam - 120; B.v = P.v + 0.9;
      // the engine at the front, three armoured cars behind it (each car's turret is a part; the boiler is the engine's)
      part('boiler', 0, 0, 14, HP.mammoth.boiler, 0.9);
      for (let i = 1; i <= 3; i++) part('turret' + i, 0, -i * 54, 14, HP.mammoth.turret, 0.75);
      B.steam = 0;
    }
    if (k === 'warrig') {
      B.R = { P: { x: P.x - B.side * 0, d: S.cam - 60, vx: 0, v: P.v + 1, hd: 0, sy: 0, inv: 0, slip: 0 }, tr: [], cam: 0, frame: 0 };
      B.R.P.x = clamp(P.x + B.side * 50, 30, 210);
      for (let i = 0; i < 2; i++) { const fd = B.R.P.d - 8 - i * 36; B.R.tr.push({ k: 'dark', hp: hp(HP.warrig.trailer), max: hp(HP.warrig.trailer), fx: B.R.P.x, fd, pfx: B.R.P.x, pfd: fd, rx: B.R.P.x, rd: fd - 28, px: B.R.P.x, pd: fd - 28 - P.v, ex: 0, ed: -1, ang: 0, hit: 0, cd: 0, oil: 0 }); }
      part('cab', 0, 0, 11, HP.warrig.cab, 1.0);
    }
    S.boss = B; this.bossSum();
  },
  bossSum() { const B = this.S.boss; if (!B) return; let h = 0, m = 0; for (const p of B.parts) { h += Math.max(0, p.hp); m += p.max; } if (B.cars) for (const c of B.cars) { h += Math.max(0, c.hp); m += c.max; } if (B.R) for (const t of B.R.tr) { h += Math.max(0, t.hp); m += t.max; } B.hp = h; B.max = m; },
  bossHeal() {
    const B = this.S.boss; if (!B || this.S.bossDone) return; let h = Math.round(B.max * 0.2);
    for (const p of B.parts) if (p.hp > 0 && h > 0) { const a = Math.min(p.max - p.hp, h); p.hp += a; h -= a; }
    if (B.cars) for (const c of B.cars) if (c.hp > 0 && h > 0) { const a = Math.min(c.max - c.hp, h); c.hp += a; h -= a; }
    if (B.R) for (const t of B.R.tr) if (t.hp > 0 && h > 0) { const a = Math.min(t.max - t.hp, h); t.hp += a; h -= a; }
    this.bossSum(); this.S.pops.push({ x: 120, d: this.S.P.d + 60, t: 110, n: 'REPAIRED', c: 'p' });
  },
  // a part's place on the road
  pPos(B, p) {
    if (B.k === 'mammoth') return { x: B.x, d: B.d + p.od };
    return { x: B.x + p.ox, d: B.d + p.od };
  },
  partLive(B, p) {
    if (p.hp <= 0) return false;
    if (B.k === 'crusher' && p.id === 'engine') return B.parts[0].hp <= 0 && B.parts[1].hp <= 0;
    if (B.k === 'scorpion' && p.id === 'cab') return B.parts[0].hp <= 0 && B.parts[1].hp <= 0;
    if (B.k === 'mammoth' && p.id === 'boiler') return B.parts.slice(1).every(q => q.hp <= 0);
    if (B.k === 'warrig' && p.id === 'cab') return !B.R.tr.length;
    return true;
  },
  hitPart(B, p, pow, x, d) {
    const S = this.S; p.hp -= pow; p.hit = 10; p.cd = 14; S.flash = Math.max(S.flash, 1);
    this.addScore(100 * pow, x, d, pow >= 3 ? 'l' : 'm', pow >= 3 ? 'BIG SWING' : null);
    S.fx.push({ k: 'boom', x, d, t: 14, r: 6 + pow * 2 }); Chip.sfx(pow >= 2 ? 'smashBig' : 'clank'); S.shake = Math.max(S.shake, 4 + pow * 2);
    if (p.hp <= 0) { S.fx.push({ k: 'blast', x, d, t: 26, r: 22 }); Chip.sfx('blast'); this.addScore(2000, x, d + 10, 'l'); }
    this.bossSum(); if (B.hp <= 0) this.bossDown();
  },
  // the rig's units against a solid circle of the boss: a smash on a live part, otherwise both are pushed apart.
  // hurtIf: a ram (the boss moves into the rig) costs the unit a hit
  bumpBoss(B, x, d, r, vx, vd, p, hurtIf) {
    const S = this.S;
    for (const u of this.units()) {
      const c = this.contact(u, x, d, 0, vd); if (c.dist > HWU + r) continue;
      if (p && this.partLive(B, p) && p.cd <= 0 && c.s >= p.thr * (B.stun > 0 ? 0.7 : 1)) { const pow = pw(c.s); this.hitPart(B, p, pow, x - c.nx * r, d - c.nd * r); }
      else if (hurtIf && !B.hurt1) { if (this.hurt(u.i, x - c.nx * r, d - c.nd * r)) B.hurt1 = 1; }   // a ram costs one hit, however many units it meets
      // push the unit back out
      const push = HWU + r - c.dist + 0.5;
      if (u.t) { u.t.rx -= c.nx * push; u.t.rd -= c.nd * push; u.t.px = u.t.rx + c.nx * 0.8; u.t.pd = u.t.rd - S.P.v + c.nd * 0.8; }
      else { S.P.x -= c.nx * push; S.P.vx = -c.nx * 1.4; }
    }
  },
  stepBoss(play) {
    const S = this.S, B = S.boss, P = S.P, lv = this.lv();
    B.t++; if (B.stun > 0) B.stun--;
    for (const p of B.parts) { if (p.hit > 0) p.hit--; if (p.cd > 0) p.cd--; }
    if (S.bossDone) {
      B.dt++; B.v += (P.v - 1.2 - B.v) * 0.05; B.d += B.v; if (B.cars) for (const c of B.cars) { c.d += c.v; c.v *= 0.98; } if (B.R) { B.R.P.d += B.R.P.v; B.R.P.v *= 0.98; }
      if (B.dt % 9 === 0 && B.dt < 120) { const cx = B.cars ? B.cars[(B.dt / 9) & 1].x : B.R ? B.R.P.x : B.x, cd = B.cars ? B.cars[(B.dt / 9) & 1].d : B.R ? B.R.P.d : B.d; S.fx.push({ k: 'boom', x: cx + (Math.random() - 0.5) * 36, d: cd + (Math.random() - 0.5) * 40, t: 20, r: 10 }); if (B.dt % 27 === 0) Chip.sfx('blast'); }
      if (B.dt === 120) { S.flash = 6; S.shake = 20; this.addScore(Math.round(30000 * (S.gm === 'arcade' ? 1.5 : 1)), P.x, P.d + 70, 'l', 'BOSS ' + Math.round(30000 * (S.gm === 'arcade' ? 1.5 : 1))); }
      if (B.dt > 170) { S.mode = 'clear'; S.t = 0; S.boss = null; S.bossDone = 0; }
      return;
    }
    if (B.st !== B.lastSt) { B.lastSt = B.st; B.hurt1 = 0; }
    const step = { crusher: this.bCrusher, scorpion: this.bScorpion, vipers: this.bVipers, mammoth: this.bMammoth, warrig: this.bWarrig }[B.k];
    step.call(this, B, play && S.warnT <= 60, lv);
  },
  follow(B, tx, td, vmax, k) {
    const P = this.S.P;
    const want = P.v + clamp((td - B.d) * 0.035, -1.4, vmax || 1.4);
    B.v += (want - B.v) * 0.07;
    B.vx += clamp((tx - B.x) * (k || 0.04) - B.vx * 0.2, -0.2, 0.2);
    B.x += B.vx; B.d += B.v; B.x = clamp(B.x, 24, SW - 24);
  },

  /* ---- 1 BONECRUSHER ---- */
  bCrusher(B, play, lv) {
    const S = this.S, P = S.P, last = S.tr[S.tr.length - 1], mid = S.tr.length ? S.tr[Math.floor((S.tr.length - 1) / 2)] : null;
    const midD = mid ? mid.fd + mid.ed * TC : P.d - 30;
    if (B.st === 'enter') { this.follow(B, P.x + B.side * 52, midD, 2); if (B.t > 100) { B.st = 'stalk'; B.t = 0; } }
    else if (B.st === 'stalk') {
      this.follow(B, P.x + B.side * 46, midD + 4);
      if (play && B.t > 150 / lv) { B.st = 'wind'; B.t = 0; B.hp0 = B.hp; Chip.sfx('rev'); }
    } else if (B.st === 'wind') {
      this.follow(B, P.x + B.side * 50, midD + 4);
      // a tyre smashed while it revs knocks it out of the run-up
      if (B.hp < B.hp0) { B.st = 'recoil'; B.t = 0; B.stun = 90; B.vx = B.side * 1.8; S.pops.push({ x: B.x, d: B.d + 20, t: 50, n: 'STOPPED!', c: 'l' }); }
      else if (B.t > 40) { B.st = 'ram'; B.t = 0; }
    } else if (B.st === 'ram') {
      B.vx += -B.side * 0.5; B.vx = clamp(B.vx, -3.4, 3.4); B.x += B.vx; B.v += (P.v - B.v) * 0.2; B.d += B.v; B.x = clamp(B.x, 24, SW - 24);
      if (B.t > 24 || Math.abs(B.x - P.x) < 18) { B.st = 'recoil'; B.t = 0; B.stun = 90; B.vx = B.side * 1.6; B.cyc++; }
    } else if (B.st === 'recoil') {
      B.vx *= 0.92; this.follow(B, P.x + B.side * 50, midD); B.side = B.x < P.x ? -1 : 1;
      if (B.t > 90) { if (B.cyc % 3 === 2) { B.st = 'back'; B.t = 0; } else { B.st = 'stalk'; B.t = 0; } }
    } else if (B.st === 'back') {
      // drops back for a run-up, then leaps the rig and lands ahead of it
      this.follow(B, P.x, P.d - 130, 0.8);
      if (B.t > 70) { B.st = 'jump'; B.t = 0; B.jx = clamp(P.x + P.vx * 40, 40, 200); B.j0 = { x: B.x, d: B.d }; B.jd = P.d + 110; Chip.sfx('jump'); }
    } else if (B.st === 'jump') {
      const T = 64, k = B.t / T; B.x = B.j0.x + (B.jx - B.j0.x) * k; B.d = B.j0.d + (B.jd - B.j0.d) * k + P.v * B.t * 0; B.jd += P.v; B.j0.d += P.v; B.h = Math.sin(Math.PI * k) * 40;
      if (B.t >= T) { B.h = 0; B.st = 'land'; B.t = 0; S.shake = 18; Chip.sfx('thud'); S.fx.push({ k: 'blast', x: B.x, d: B.d, t: 26, r: 30 }); for (const u of this.units()) if (this.contact(u, B.x, B.d).dist < HWU + 26) this.hurt(u.i, B.x, B.d); for (let i = 0; i < 2; i++) S.eb.push({ k: 'bot', x: B.x, d: B.d, sx: B.x, sd: B.d, tx: clamp(P.x + (i ? 30 : -30), 30, 210), td: P.d + 40, t: 0, T: 30 }); }
    } else if (B.st === 'land') {
      // ahead of the rig now: it brakes and drops back past it on one side (keep clear of it)
      B.side = B.x < P.x ? -1 : 1; this.follow(B, P.x + B.side * 52, midD, 1, 0.05);
      if (B.t > 110) { B.st = 'stalk'; B.t = 0; }
    }
    if (B.st !== 'jump') {
      const ram = B.st === 'ram';
      for (const p of B.parts) { const q = this.pPos(B, p); this.bumpBoss(B, q.x, q.d, p.r, B.vx, B.v, p, ram); }
      this.bumpBoss(B, B.x, B.d, 14, B.vx, B.v, null, ram);
    }
  },

  /* ---- 2 SCORPION ---- */
  bScorpion(B, play, lv) {
    const S = this.S, P = S.P, last = S.tr[S.tr.length - 1];
    const rx = last ? last.rx : P.x, rd = last ? last.rd : P.d - 16;
    const angry = B.parts[0].hp <= 0 && B.parts[1].hp <= 0;
    if (B.st === 'enter') { this.follow(B, rx, rd - 70, 2); if (B.t > 90) { B.st = 'follow'; B.t = 0; } }
    else if (B.st === 'follow') {
      this.follow(B, rx, rd - 58, 1.4, 0.05);
      if (play && B.t > (angry ? 120 : 130) / lv) { B.st = angry ? 'charge' : 'pinch'; B.t = 0; Chip.sfx('rev'); }
    } else if (B.st === 'pinch') {
      // closes on the last trailer, pincers open (the moment to smash them), then they snap shut
      this.follow(B, rx, rd - 34, 1.8, 0.06); B.open = Math.min(1, B.t / 30);
      if (B.t > 50) { B.open = 0; B.st = 'follow'; B.t = 0; Chip.sfx('snap'); for (const p of B.parts.slice(0, 2)) if (p.hp > 0) { const q = this.pPos(B, p); for (const u of this.units()) if (u.i >= 0 && this.contact(u, q.x - p.ox * 0.6, q.d + 4).dist < HWU + 10) this.hurt(u.i, q.x, q.d); } }
    } else if (B.st === 'charge') {
      this.follow(B, rx, rd - 10, 2.6, 0.07);
      if (B.t > 60) { B.st = 'follow'; B.t = 0; B.stun = 70; }
    }
    // the wrecking ball: it hangs from the boom over the boss's back; every so often the crane picks a trailer, swings the
    // ball over it (its shadow on the road grows: the warning) and drops it there. Steer out from under the shadow.
    const bl = B.ball, per = Math.round((angry ? 150 : 200) / lv);
    bl.t = (bl.t || 0) + 1;
    if (!bl.st) bl.st = 'hang';
    if (bl.st === 'hang') {
      bl.x += (B.x - bl.x) * 0.1; bl.d = B.d + 26; bl.h = 30;
      if (play && B.st !== 'enter' && bl.t > per && S.tr.length) {
        const t = S.tr[Math.floor(Math.random() * S.tr.length)];
        bl.st = 'aim'; bl.t = 0; bl.tx = t.fx + t.ex * TC; bl.td = t.fd + t.ed * TC - P.d; bl.sx = bl.x; bl.sd = bl.d - P.d; Chip.sfx('warn');
      }
    } else if (bl.st === 'aim') {
      // the ball travels over the target (it keeps its place on the screen: the rig drives on under it)
      const k = Math.min(1, bl.t / 36), e = k * k * (3 - 2 * k);
      bl.x = bl.sx + (bl.tx - bl.sx) * e; bl.d = P.d + bl.sd + (bl.td - bl.sd) * e; bl.h = 30 + Math.sin(Math.PI * k) * 14;
      if (bl.t >= 56) {
        bl.st = 'drop'; bl.t = 0; bl.h = 0; S.shake = Math.max(S.shake, 10); Chip.sfx('thud');
        S.fx.push({ k: 'blast', x: bl.x, d: bl.d, t: 20, r: 16 });
        if (play) for (const u of this.units()) if (this.contact(u, bl.x, bl.d).dist < HWU + 8) { this.hurt(u.i, bl.x, bl.d); break; }
        for (const e2 of S.en) if (!e2.dead && len2(e2.x - bl.x, e2.d - bl.d) < 18) this.kill(e2, 1);
      }
    } else if (bl.st === 'drop') { bl.d += 0; bl.h = 0; if (bl.t > 24) { bl.st = 'hang'; bl.t = 0; } }
    else bl.st = 'hang';
    bl.x = clamp(bl.x, 12, SW - 12);
    for (const p of B.parts) { const q = this.pPos(B, p); this.bumpBoss(B, q.x, q.d, p.r, B.vx, B.v, p, B.st === 'charge'); }
    this.bumpBoss(B, B.x, B.d - 4, 15, B.vx, B.v, null, B.st === 'charge');
  },

  /* ---- 3 TWIN VIPERS ---- */
  bVipers(B, play, lv) {
    const S = this.S, P = S.P, live = B.cars.filter(c => !c.dead), rage = live.length === 1;
    const mid = S.tr.length ? S.tr[Math.floor((S.tr.length - 1) / 2)] : null, midD = mid ? mid.fd + mid.ed * TC : P.d - 20;
    const last = S.tr[S.tr.length - 1], rearD = last ? last.rd : P.d - 20;
    B.cyc = B.cyc || 0;
    for (const c of B.cars) {
      c.t++; if (c.hit > 0) c.hit--; if (c.cd > 0) c.cd--;
      if (c.dead) { c.d += c.v; c.v *= 0.97; c.a = (c.a || 0) + 0.2; continue; }
      if (c.stun > 0) { c.stun--; c.a = (c.a || 0) + 0.25; c.d += c.v; c.v += (P.v - 0.6 - c.v) * 0.05; c.x += c.vx; c.vx *= 0.9; continue; }
      c.a = 0;
      let tx = P.x + c.s * 44, td = midD;
      if (B.st === 'sweep') { tx = P.x + c.s * 60; td = B.t < 70 ? rearD - 60 : P.d + 80; }
      const want = P.v + clamp((td - c.d) * 0.04, -1.5, B.st === 'sweep' && B.t >= 70 ? 2.2 : 1.6);
      c.v += (want - c.v) * 0.08; c.vx += clamp((tx - c.x) * 0.05 - c.vx * 0.2, -0.25, 0.25);
      c.x += c.vx; c.d += c.v; c.x = clamp(c.x, 16, SW - 16);
      // flame jets inward
      if (B.st === 'flame') { c.flame = B.t > 30 ? 1 : 0.5; if (B.t > 30 && play) for (const u of this.units()) { for (let k = 10; k <= 46; k += 9) if (this.contact(u, c.x - c.s * k, c.d).dist < HWU + 3) { this.hurt(u.i, c.x - c.s * k, c.d); break; } } }
      else c.flame = 0;
      // the rig against the car
      for (const u of this.units()) {
        const q = this.contact(u, c.x, c.d, c.vx, c.v); if (q.dist > HWU + 10) continue;
        if (c.cd <= 0 && q.s >= 0.9) { const pow = pw(q.s); c.hp -= pow; c.hit = 10; c.cd = 14; c.vx += q.nx * 2; this.addScore(100 * pow, c.x, c.d, 'm'); S.fx.push({ k: 'boom', x: c.x, d: c.d, t: 14, r: 8 }); Chip.sfx(pow > 1 ? 'smashBig' : 'clank'); this.bossSum(); if (c.hp <= 0) { c.dead = 1; S.fx.push({ k: 'blast', x: c.x, d: c.d, t: 26, r: 24 }); this.addScore(3000, c.x, c.d + 10, 'l'); Chip.sfx('blast'); if (B.hp <= 0) return this.bossDown(); } }
        const push = HWU + 10 - q.dist; c.x += q.nx * push; c.vx += q.nx * 0.8;
      }
    }
    // the pattern: flank → flame → (flank) → the cable sweep
    if (B.st === 'enter') { if (B.t > 110) { B.st = 'flank'; B.t = 0; } }
    else if (B.st === 'flank') { if (play && B.t > (rage ? 50 : 90) / lv) { B.cyc++; B.st = live.length === 2 && B.cyc % 2 === 0 ? 'sweep' : 'flame'; B.t = 0; B.cutHit = 0; if (B.st === 'flame') Chip.sfx('rev'); } }
    else if (B.st === 'flame') { if (B.t === 31) Chip.sfx('flame'); if (B.t > 80) { B.st = 'flank'; B.t = 0; } }
    else if (B.st === 'sweep') {
      // the cable between them drags up through the rig; the last trailer swung into it hard cuts it
      B.cable = live.length === 2 && B.t > 20 ? 1 : 0;
      if (B.cable && play) {
        const [a, b] = B.cars; const cd = (a.d + b.d) / 2;
        for (const u of this.units()) {
          if (Math.min(u.ad, u.bd) > cd + 4 || Math.max(u.ad, u.bd) < cd - 4) continue;
          const t = u.t; const lat = t ? Math.abs((t.rx - t.px)) : 0;
          if (t && lat > 1.1) { B.st = 'flank'; B.t = 0; B.cable = 0; for (const c of B.cars) { c.stun = 80; c.hp -= 2; } this.bossSum(); this.addScore(1000, t.rx, cd, 'l', 'CABLE CUT!'); Chip.sfx('snap'); S.shake = 10; if (B.hp <= 0) return this.bossDown(); break; }
          if (!B.cutHit && this.hurt(u.i, (a.x + b.x) / 2, cd)) B.cutHit = 1;
        }
      }
      if (B.t > 150) { B.st = 'flank'; B.t = 0; B.cable = 0; }
    }
  },

  /* ---- 4 IRON MAMMOTH ---- */
  bMammoth(B, play, lv) {
    const S = this.S, P = S.P;
    // the train runs on its line: it overtakes the rig slowly, then falls back, so each car passes beside it again and again
    const front = B.d, back = B.d - 3 * 54;
    if (B.st === 'enter') { B.v += (P.v + 0.9 - B.v) * 0.05; if (front > P.d + 40) { B.st = 'ahead'; B.t = 0; } }
    else if (B.st === 'ahead') { B.v += (P.v - 0.5 - 0.15 * lv - B.v) * 0.04; if (back > P.d - 30 && B.t > 60) { } if (front < P.d - 60) { B.st = 'behind'; B.t = 0; } }
    else if (B.st === 'behind') { B.v += (P.v + 0.5 + 0.15 * lv - B.v) * 0.04; if (back > P.d + 10) { B.st = 'ahead'; B.t = 0; } }
    B.d += B.v;
    // turrets fire at the trailers, one at a time
    if (B.gcool > 0) B.gcool--;
    for (const p of B.parts) {
      if (p.id === 'boiler' || p.hp <= 0) continue;
      const q = this.pPos(B, p); p.cool = (p.cool || 40 + Math.random() * 60) - 1;
      if (play && p.cool <= 0 && !(B.gcool > 0) && Math.abs(q.d - P.d) < 150) {
        p.cool = (190 + Math.random() * 60) / lv; B.gcool = Math.round(70 / lv);
        const tg = S.tr.length ? S.tr[Math.floor(Math.random() * S.tr.length)] : null, gx = tg ? tg.fx + tg.ex * TC : P.x, gd = tg ? tg.fd + tg.ed * TC : P.d;
        const dx = gx - q.x, dd = gd - q.d, a = Math.atan2(dx, dd), sp = 1.1 + 0.15 * lv;
        S.eb.push({ k: 'bul', x: q.x + Math.sin(a) * 8, d: q.d + Math.cos(a) * 8, vx: Math.sin(a) * sp, vd: Math.cos(a) * sp + P.v, t: 0 });
        Chip.sfx('gun'); p.flash = 8;
      }
      if (p.flash > 0) p.flash--;
    }
    // the engine vents steam across the road (two puffs first: the warning)
    B.steam = B.steam > 0 ? B.steam - 1 : 0;
    if (play && !B.steam && (S.frame % Math.round(320 / lv)) === 0 && Math.abs(B.d - P.d) < 120) B.steam = 90;
    if (B.steam > 0 && B.steam < 50 && play) for (const u of this.units()) { for (let k = 20; k <= 80; k += 10) if (this.contact(u, B.x + k, B.d + 6).dist < HWU + 5) { this.hurt(u.i, B.x + k, B.d); break; } }
    // the cars are solid; their turrets and the boiler are what the swings smash
    for (const p of B.parts) { const q = this.pPos(B, p); this.bumpBoss(B, q.x, q.d, p.r, 0, B.v, p, false); }
    for (let i = 0; i < 4; i++) for (const o of [-18, 0, 18]) this.bumpBoss(B, B.x, B.d - i * 54 + o, 12, 0, B.v, null, false);
  },

  /* ---- 5 KING JACKAL ---- */
  bWarrig(B, play, lv) {
    const S = this.S, P = S.P, R = B.R, def = this.def();
    R.frame++;
    // its driving: stay beside the rig on the other half of the road; then a whip — a hard turn toward it and back
    const side = R.P.x < P.x ? -1 : 1; B.side = side;
    let inp = { l: 0, r: 0, u: 0, d: 0, a: 0 };
    const want = P.d + (B.st === 'whip' ? 10 : 0), gap = R.P.x - P.x;
    inp.u = R.P.d < want - 12; inp.d = R.P.d > want + 12;
    if (B.st === 'enter') { inp.u = 1; if (B.t > 120) { B.st = 'pace'; B.t = 0; } }
    if (B.st === 'pace') {
      if (Math.abs(gap) < 44) { if (side < 0) inp.l = 1; else inp.r = 1; } else if (Math.abs(gap) > 60) { if (side < 0) inp.r = 1; else inp.l = 1; }
      if (play && B.t > 90 / lv) { B.st = 'whip'; B.t = 0; Chip.sfx('rev'); }
    }
    if (B.st === 'whip') {
      inp.a = 1;
      if (B.t < 20) { if (side < 0) inp.r = 1; else inp.l = 1; } else if (B.t < 44) { if (side < 0) inp.l = 1; else inp.r = 1; }
      if (B.t > 60) { B.st = R.tr.length ? 'pace' : 'ram'; B.t = 0; }
    }
    if (B.st === 'ram') { if (B.t < 30) { if (side < 0) inp.r = 1; else inp.l = 1; inp.a = 1; } if (B.t > 70) { B.st = 'pace'; B.t = 0; } }
    // with no trailers left it fights with fire: the stacks blast flame forward at the cab
    if (!R.tr.length && play && S.frame % Math.round(150 / lv) === 0) { for (let i = -1; i <= 1; i++) S.eb.push({ k: 'bul', x: R.P.x - side * 6, d: R.P.d + 10, vx: -side * (1.4 + i * 0.3), vd: P.v + 0.6 + i * 0.2, t: 0 }); Chip.sfx('flame'); }
    const save = R.fuel; this.stepRig(R, inp, def);
    R.P.x = clamp(R.P.x, 16, SW - 16);
    B.x = R.P.x; B.d = R.P.d; B.vx = R.P.vx; B.v = R.P.v;
    // the duel of swings: its trailers against the rig's units
    const mine = this.units();
    for (let j = R.tr.length - 1; j >= 0; j--) {
      const t = R.tr[j]; if (t.hit > 0) t.hit--; if (t.cd > 0) t.cd--;
      const seg = { i: 9, ax: t.fx - t.ex * 3, ad: t.fd - t.ed * 3, bx: t.fx + t.ex * 33, bd: t.fd + t.ed * 33, avx: t.fx - t.pfx, avd: t.fd - t.pfd, bvx: t.rx - t.px, bvd: t.rd - t.pd };
      for (const u of mine) {
        // the closest pair of points between the two units (sampled along mine)
        let best = null;
        for (let k = 0; k <= 4; k++) { const x = u.ax + (u.bx - u.ax) * k / 4, d = u.ad + (u.bd - u.ad) * k / 4, vx = u.avx + (u.bvx - u.avx) * k / 4, vd = u.avd + (u.bvd - u.avd) * k / 4, c = this.contact(seg, x, d, vx, vd); if (!best || c.dist < best.dist) best = Object.assign(c, { x, d, vx, vd }); }
        if (!best || best.dist > HWU * 2) continue;
        // who swung: each side's own speed over the road (the common drive up the road taken out) toward the other
        const k = best.k, tvx = (t.fx - t.pfx) + ((t.rx - t.px) - (t.fx - t.pfx)) * k, tvd = (t.fd - t.pfd) + ((t.rd - t.pd) - (t.fd - t.pfd)) * k - P.v;
        const theirs = tvx * best.nx + tvd * best.nd, ours = -(best.vx * best.nx + (best.vd - P.v) * best.nd);
        if (t.cd <= 0 && ours >= 0.8 && ours >= theirs - 0.2) { const pow = pw(ours); t.hp -= pow; t.hit = 10; t.cd = 14; this.addScore(100 * pow, best.x, best.d, 'm'); S.fx.push({ k: 'boom', x: best.x, d: best.d, t: 14, r: 8 }); Chip.sfx(pow > 1 ? 'smashBig' : 'clank'); S.shake = Math.max(S.shake, 6); }
        else if (theirs >= 0.9 && theirs > ours + 0.2) this.hurt(u.i, best.x, best.d);
        const push = (HWU * 2 - best.dist + 0.5) * 0.5;
        t.rx -= best.nx * push; t.rd -= best.nd * push;
        if (u.t) { u.t.rx += best.nx * push; u.t.rd += best.nd * push; } else { S.P.x += best.nx * push; S.P.vx = best.nx * 1.2; }
      }
      if (t.hp <= 0) {
        R.tr.splice(j, 1); S.fx.push({ k: 'roll', x: t.fx + t.ex * TC, d: t.fd + t.ed * TC, vx: (t.rx - t.px) * 0.5, vd: 0, a: Math.atan2(-t.ex, -t.ed), va: 0.15, t: 90, cargo: 'dark' });
        S.fx.push({ k: 'blast', x: t.rx, d: t.rd, t: 26, r: 24 }); this.addScore(5000, t.rx, t.rd, 'l'); Chip.sfx('blast'); S.shake = 16;
      }
    }
    this.bossSum(); if (B.hp <= 0) return this.bossDown();
    for (const p of B.parts) { const q = this.pPos(B, p); this.bumpBoss(B, q.x, q.d, p.r, B.vx, B.v, p, B.st === 'ram'); }
  },

  // the TNT barrels hurt the bosses' parts (half again)
  bossBlast(x, d, r, dmg) {
    const S = this.S, B = S.boss; if (!B || S.bossDone) return;
    const n = Math.ceil(dmg * 1.5);
    for (const p of B.parts) { if (!this.partLive(B, p)) continue; const q = this.pPos(B, p); if (len2(q.x - x, q.d - d) < r + p.r) { this.hitPart(B, p, n, q.x, q.d); if (S.bossDone) return; } }
    if (B.cars) for (const c of B.cars) if (!c.dead && len2(c.x - x, c.d - d) < r + 10) { c.hp -= n; c.hit = 10; c.stun = 40; this.bossSum(); if (c.hp <= 0) { c.dead = 1; this.addScore(3000, c.x, c.d, 'l'); } if (B.hp <= 0) return this.bossDown(); }
    if (B.R) for (const t of B.R.tr) if (len2(t.rx - x, t.rd - d) < r + 12) { t.hp -= n; t.hit = 10; }
  },
  bossSpray(ox, od, a0) { const B = this.S.boss; if (!B || this.S.bossDone) return; if (B.cars) for (const c of B.cars) if (!c.dead && c.flame && len2(c.x - ox, c.d - od) < 90) { c.flame = 0; c.stun = Math.max(c.stun, 50); } if (B.k === 'mammoth') B.steam = 0; },
  bossMagnet(cx, cd) { const B = this.S.boss; if (!B || this.S.bossDone) return; if (B.cars) for (const c of B.cars) if (!c.dead) { const dx = cx - c.x, dd = cd - c.d, L = len2(dx, dd); if (L < 90) { c.vx += dx / L * 0.25; } } },

  /* ================= drawing ================= */
  drawBossUnder() {
    const S = this.S, B = S.boss;
    if (B.k === 'mammoth') {
      // the line: ties and two rails beside the road
      for (let y = OY; y < PB; y += 2) { const d = S.cam + PB - y; if (((d % 10) + 10) % 10 < 3) D.rect(B.rail - 12, y, 24, 2, 'F'); }
      D.rect(B.rail - 8, OY, 2, PB - OY, '8'); D.rect(B.rail + 6, OY, 2, PB - OY, '8');
    }
    if (B.k === 'crusher' && B.st === 'jump') { const y = this.sy(B.jd), s = 6 + B.t / 4; D.rect(B.jx - s, y - s / 2, s * 2, s, '1'); }
    if (B.k === 'scorpion' && B.ball) { const bl = B.ball, y = this.sy(bl.st === 'aim' ? this.S.P.d + bl.td : bl.d); if (bl.st === 'aim') { const r = 4 + bl.t / 56 * 8, x = bl.tx; BBCard.disc(x, y, r, '1'); if ((bl.t >> 2) & 1) BBCard.ring(x, y, 13, 'p'); } else BBCard.disc(bl.x + 3, this.sy(bl.d) + 4, 9, '1'); }
  },
  drawBoss() {
    const S = this.S, B = S.boss, f = S.frame;
    const fl = p => p && p.hit > 0 && (p.hit & 2);
    if (B.k === 'crusher') {
      const x = Math.round(B.x), y = Math.round(this.sy(B.d) - (B.h || 0));
      if (!B.h) { D.rect(x - 22, y - 26, 48, 58, '1'); }
      // tyres (the big ones are the parts)
      for (const p of B.parts.slice(0, 2)) { const px = x + p.ox, py = y - p.od; if (p.hp > 0) { D.rect(px - 8, py - 11, 16, 22, fl(p) ? '7' : '1'); for (let i = -10; i < 11; i += 4) D.rect(px - 8, py + ((i + f) % 22 + 22) % 22 - 11, 16, 2, '9'); D.rect(px - 3, py - 4, 6, 8, '8'); } else { D.rect(px - 6, py - 4, 12, 8, '1'); D.px(px, py, 'o'); } }
      for (const s of [-1, 1]) { const px = x + s * 19, py = y - 14; D.rect(px - 7, py - 9, 14, 18, '1'); for (let i = 0; i < 18; i += 4) D.rect(px - 7, py - 9 + ((i + f) % 18), 14, 1, '9'); }
      // the body: an orange pickup on a lift kit, flames, a roll bar, a skull on the hood
      D.rect(x - 13, y - 24, 26, 50, '1'); D.rect(x - 12, y - 23, 24, 48, B.stun > 0 && (f >> 2) & 1 ? 'n' : 'o');
      D.rect(x - 12, y - 23, 24, 3, 'n'); D.rect(x - 10, y + 2, 20, 10, '1'); D.rect(x - 9, y + 3, 18, 8, 'z'); D.rect(x - 9, y + 3, 18, 2, 'x');
      D.rect(x - 12, y - 10, 24, 2, '8'); D.rect(x - 11, y - 20, 2, 12, '9'); D.rect(x + 9, y - 20, 2, 12, '9');
      for (let i = 0; i < 4; i++) { D.rect(x - 10 + i * 6, y + 16, 3, 6, 'q'); D.px(x - 9 + i * 6, y + 14, 'n'); }
      const eng = B.parts[2], ex = this.partLive(B, eng);
      D.rect(x - 6, y + 13, 12, 9, ex ? (fl(eng) ? '7' : (f >> 3) & 1 ? 'p' : 'q') : '9'); D.rect(x - 3, y + 15, 2, 2, '7'); D.rect(x + 1, y + 15, 2, 2, '7'); D.rect(x - 2, y + 19, 4, 1, '7');
      for (const s of [-1, 1]) { D.rect(x + s * 9 - 1, y + 20, 3, 8, '8'); if (B.st === 'wind' || B.st === 'ram') { D.rect(x + s * 9 - 1, y + 28, 3, 3 + (f & 3), (f & 2) ? 'l' : 'n'); } }
      if (B.st === 'wind' && (f >> 2) & 1) D.text('!', x - 3, y - 40, 'p');
    }
    if (B.k === 'scorpion') {
      const x = Math.round(B.x), y = Math.round(this.sy(B.d));
      // tracks, hull, cab, the pincers, the boom up over the rig with the ball on its chain
      for (const s of [-1, 1]) { D.rect(x + s * 20 - 6, y - 30, 12, 50, '1'); for (let i = 0; i < 50; i += 4) D.rect(x + s * 20 - 6, y - 30 + ((i + f * 2) % 50), 12, 2, '9'); }
      D.rect(x - 15, y - 34, 30, 56, '1'); D.rect(x - 14, y - 33, 28, 54, 'm'); for (let i = 0; i < 6; i++) D.rect(x - 14 + i * 5, y - 33, 3, 3, i & 1 ? '0' : 'm');
      const cb = B.parts[2]; D.rect(x - 9, y - 24, 18, 15, '1'); D.rect(x - 8, y - 23, 16, 13, this.partLive(B, cb) ? (fl(cb) ? '7' : '9') : '2'); D.rect(x - 6, y - 21, 12, 5, 'z'); if (!this.partLive(B, cb) && cb.hp > 0) { D.rect(x - 6, y - 15, 12, 3, '8'); }
      for (const [i, s] of [[0, -1], [1, 1]]) { const p = B.parts[i]; const q = this.pPos(B, p), px = Math.round(q.x), py = Math.round(this.sy(q.d)); if (p.hp <= 0) { D.rect(px - 3, py - 3, 6, 6, '9'); continue; } const op = (B.open || 0) * 5 * s; D.rect(px - 4, py - 4, 8, 10, fl(p) ? '7' : 'n'); D.rect(px - 5 + op, py - 10, 4, 7, 'o'); D.rect(px + 1 - op * 0.2, py - 10, 4, 7, 'o'); D.px(px - 4 + op, py - 11, '7'); }
      const bl = B.ball, by = this.sy(bl.d) - bl.h, bx = Math.round(bl.x);
      this.rope(x, y - 30, bx, by);
      D.rect(x - 2, y - 46, 4, 18, '8');
      BBCard.disc(bx, by, 9, '1'); BBCard.disc(bx, by, 8, '9'); BBCard.disc(bx - 2, by - 2, 4, '8'); D.px(bx - 3, by - 4, '7');
    }
    if (B.k === 'vipers') {
      for (const c of B.cars) {
        const x = Math.round(c.x), y = Math.round(this.sy(c.d)), col = c.s < 0 ? 'w' : 'h';
        drawRot('rod', x + 2, y + 2, c.a || 0, '1');
        drawRot(c.s < 0 ? 'rodV' : 'rod', x, y, c.a || 0, c.dead ? '1' : c.hit > 0 && (c.hit & 2) ? '7' : null);
        if (c.flame) { const n = c.flame >= 1 ? 46 : 12; for (let k = 8; k < n; k += 3) { const w = 2 + (k / 10); D.rect(x - c.s * k - w / 2, y - w / 2 + Math.sin((f + k) / 2) * 2, w, w, (k + f) % 6 < 3 ? 'n' : 'l'); } }
        if (!c.dead) { D.rect(x - 8, y - 22, 16, 3, '1'); D.rect(x - 7, y - 21, Math.ceil(14 * c.hp / c.max), 1, col); }
      }
      if (B.cable) { const [a, b] = B.cars; this.rope(a.x, this.sy(a.d), b.x, this.sy(b.d)); if ((f >> 1) & 1) D.px((a.x + b.x) / 2, this.sy((a.d + b.d) / 2), 'l'); }
    }
    if (B.k === 'mammoth') {
      for (let i = 3; i >= 0; i--) {
        const d = B.d - i * 54, y = Math.round(this.sy(d)), x = B.rail; if (y < OY - 40 || y > PB + 40) continue;
        D.rect(x - 12, y - 26, 24, 52, '1'); D.rect(x - 11, y - 25, 22, 50, i ? '9' : '2'); D.rect(x - 11, y - 25, 22, 2, '8');
        for (let r = -20; r <= 20; r += 10) { D.px(x - 9, y + r, '8'); D.px(x + 8, y + r, '8'); }
        if (i) { const p = B.parts[i]; if (p.hp > 0) { BBCard.disc(x, y, 8, fl(p) ? '7' : p.flash ? 'l' : 'q'); BBCard.disc(x, y, 5, 'r'); const a = Math.atan2(this.S.P.x - x, this.S.P.d - d); D.rect(x + Math.sin(a) * 6 - 1, y - Math.cos(a) * 6 - 1, 3, 3, '0'); } else { BBCard.disc(x, y, 6, '1'); D.px(x, y, 'o'); } }
        else {
          const p = B.parts[0], live = this.partLive(B, p);
          D.rect(x - 9, y - 24, 18, 28, '1'); BBCard.disc(x, y - 10, 8, live ? (fl(p) ? '7' : (f >> 3) & 1 ? 'q' : 'r') : '2'); D.rect(x - 2, y - 30, 4, 6, '8'); D.rect(x - 11, y - 30, 22, 4, '9'); for (let k = -10; k < 11; k += 4) D.rect(x + k, y - 32, 2, 3, '8');
          D.rect(x - 7, y + 8, 14, 10, 'z'); D.rect(x - 6, y + 9, 12, 3, 'x');
          if (B.steam > 0) { const on = B.steam < 50; for (let k = 16; k < (on ? 86 : 30); k += 6) D.rect(x + k, y + 4 + Math.sin((f + k) / 3) * 3, 6, 6, (k + f) % 8 < 4 ? '7' : '6'); }
        }
      }
    }
    if (B.k === 'warrig') {
      const R = B.R, sy = d => this.sy(d);
      for (let i = R.tr.length - 1; i >= 0; i--) { const t = R.tr[i], a = Math.atan2(-t.ex, -t.ed), cx = t.fx + t.ex * TC, cy = sy(t.fd + t.ed * TC); drawRot('trX', cx + 2, cy + 2, a, '1'); drawRot('trX', cx, cy, a, t.hit > 0 && (t.hit & 2) ? '7' : null); }
      drawRot('rig', R.P.x + 2, sy(R.P.d) + 2, R.P.hd, '1');
      drawRot('rigX', R.P.x, sy(R.P.d), R.P.hd, fl(B.parts[0]) ? '7' : null);
      if (B.st === 'whip' && B.t < 20 && (f >> 2) & 1) D.text('!', R.P.x - 3, sy(R.P.d) - 30, 'p');
    }
    // the boss's armour across the top of the play area
    if (!S.bossDone && S.warnT <= 0) {
      D.rect(20, OY + 3, 200, 6, '1'); D.rect(21, OY + 4, Math.ceil(198 * B.hp / Math.max(1, B.max)), 4, (f >> 3) & 1 && B.hp < B.max * 0.25 ? 'l' : 'p');
      D.text(({ crusher: 'BONECRUSHER', scorpion: 'SCORPION', vipers: 'TWIN VIPERS', mammoth: 'IRON MAMMOTH', warrig: 'KING JACKAL' })[B.k], 120, OY + 11, '7', { a: 'c' });
    }
  },
});
})();
