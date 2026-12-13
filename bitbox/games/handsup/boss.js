/* HANDS UP! — the stage 1 boss: the IRON DUCHESS, Baron Hoard's armoured locomotive (spec §5).
   It steams into the rail yard nose first and stops with its cowcatcher in the middle of the screen. Attacks, in turn:
   the nose cannon (a shell along the rails: jump it), the roof turret (aimed shots), coal flung from the tender, guards
   jumping down from the cab (steal their guns!). Below half its armour plates blow off (the furnace glows behind) and it
   adds the ram: it backs off and charges across the yard — get up on the platform roof. Its rear is off screen.
   B.x is the world x of its rear end; everything else hangs off it. */
(function () {
'use strict';
const G = window.HandsupGame; if (!G) return;
const { D } = BB;
const GROUND = window.HandsupGround, SW = 320;
const BY = GROUND - 3;                                // the bottom of the body (on the rails)
const DRV = [120, 150, 180], PONY = [205], TEND = [14, 38];
const HP = { easy: 300, normal: 420, arcade: 520 };

Object.assign(G, {
  startBoss() {
    const S = this.S;
    S.lock = 1;
    const hp = HP[S.gm] || 420;
    S.B = { x: this.L.def.lock + SW + 300, st: 'enter', t: 0, hp, max: hp, ph: 1, tur: 36, wheel: 0, atk: 0, rest: 70, hit: 0, recoil: 0, door: 0 };
    Chip.stop(); Chip.sfx('whistle'); Chip.play('boss');
  },
  bossRest() { return this.L.def.lock + SW + 66; },
  stepBoss() {
    const S = this.S, B = S.B, P = S.P; B.t++;
    if (B.hit > 0) B.hit--;
    if (B.recoil > 0) B.recoil--;
    const vx0 = B.x;
    if (B.st === 'enter') {
      const want = this.bossRest();
      B.x += Math.max(-3.2, (want - B.x) * 0.035);
      if (B.x - want < 1) { B.x = want; B.st = 'idle'; B.t = 0; Chip.sfx('hiss'); this.steam(); }
    } else if (B.st === 'idle') {
      if (B.t > B.rest) this.bossNext();
    } else if (B.st === 'cannon') {
      if (B.t === 1) Chip.sfx('clank');
      if (B.t === 36 || (B.ph > 1 && B.t === 76)) {
        const nx = B.x - 224, ny = BY - 46;
        S.es.push({ k: 'shell', x: nx - 18, y: GROUND - 11, vx: S.gm === 'easy' ? -2 : -2.6, vy: 0, t: 0 });
        B.recoil = 8; S.shake = 5; Chip.sfx('cannon');
        for (let i = 0; i < 4; i++) this.fxAdd('smoke' + (i & 1), nx - 18, ny + 4, -1 - Math.random(), -0.4 - Math.random() * 0.5, 30);
      }
      if (B.t > (B.ph > 1 ? 110 : 80)) this.bossIdle();
    } else if (B.st === 'turret') {
      const n = B.ph > 1 ? 5 : 3;
      if (B.tur <= 0) return this.bossIdle();
      if (B.t > 24 && (B.t - 24) % 16 === 0 && (B.t - 24) / 16 < n) {
        const tx = B.x - 77, ty = BY - 112 + 12;
        const a = Math.atan2(P.y - 20 - ty, P.x - tx), sp = S.gm === 'arcade' ? 2.4 : 2;
        S.es.push({ k: 'enemy', x: tx - 16, y: ty, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0 }); Chip.sfx('epop');
        this.fxAdd('flash6.' + (S.t & 1), tx - 18, ty, 0, 0, 3, { rot: a });
      }
      if (B.t > 24 + n * 16 + 20) this.bossIdle();
    } else if (B.st === 'coal') {
      if (B.t % 14 === 0 && B.t <= 42) {
        const sx = B.x - 30, sy = BY - 90, tx = P.x + (Math.random() - 0.5) * 50, T = 60;
        S.es.push({ k: 'coal', x: sx, y: sy, vx: (tx - sx) / T, vy: -3.4, g: (2 * (GROUND - sy + 3.4 * T)) / (T * T), t: 0 }); Chip.sfx('throw');
      }
      if (B.t > 80) this.bossIdle();
    } else if (B.st === 'guards') {
      if (B.t === 10) { B.door = 1; Chip.sfx('clank'); }
      if (B.t === 24) { const e = this.addEnemy(B.ph > 1 && !S.en.some(q => q.k === 'heavy') ? 'heavy' : 'musket', B.x - 244, BY - 60, null); e.vy = -1.5; e.cd = 70; e.hold = 0; }
      if (B.t === 40 && B.ph > 1) { const e = this.addEnemy('musket', B.x - 250, BY - 60, null); e.vy = -1.5; e.cd = 90; }
      if (B.t === 60) B.door = 0;
      if (B.t > 70) this.bossIdle();
    } else if (B.st === 'ram') {
      const home = this.bossRest();
      if (B.t < 50) { B.x += 1.4; if (B.t % 10 === 0) Chip.sfx('chug'); }
      else if (B.t === 50) { Chip.sfx('whistle'); }
      else if (B.t > 70 && !B.back) {
        B.x -= 4.4; if (B.t % 6 === 0) Chip.sfx('chug');
        if (B.x - 224 < S.cam - 40) { B.back = 1; S.shake = 6; }
      } else if (B.back) {
        B.x += 2.6; if (B.x >= home) { B.x = home; B.back = 0; this.bossIdle(); }
      }
    } else if (B.st === 'blast') {
      if (B.t % 6 === 0) this.boom(B.x - 120 - Math.random() * 90, BY - 20 - Math.random() * 70, Math.random() < 0.5 ? 1 : 0);
      if (B.t === 40) { B.ph = 2; for (let i = 0; i < 14; i++) this.fxAdd('d.metal' + (i & 3), B.x - 100 - Math.random() * 100, BY - 40, (Math.random() - 0.5) * 5, -2 - Math.random() * 3, 60, { g: 0.2 }); }
      if (B.t > 70) this.bossIdle();
    } else if (B.st === 'die') {
      if (B.t % 5 === 0 && B.t < 150) this.boom(B.x - 20 - Math.random() * 200, BY - 10 - Math.random() * 90, Math.random() < 0.6 ? 1 : 0);
      if (B.t > 150) { B.x += Math.min(4, (B.t - 150) * 0.06); B.tilt = Math.min(0.12, (B.t - 150) * 0.002); if (B.t % 4 === 0) this.steam(); }
      if (B.t === 150) { Chip.sfx('whistle'); }
      if (B.t > 290) { S.B = null; S.bossDone = 1; S.lock = 1; this.stageClear(); return; }
    }
    B.wheel += (B.x - vx0) / 15;
    if (B.st !== 'die' && B.t % 22 === 0) this.fxAdd('smoke' + (B.t % 44 ? 2 : 3), B.x - 183, BY - 112, -0.2, -0.8, 50);
    // the cowcatcher and the body are solid: touching them hurts
    if (S.mode === 'play' && B.st !== 'die') {
      const nose = B.x - 226;
      if (P.x > nose - 4 && P.x < B.x && P.y > BY - 100) this.hurt();
      if (P.x > nose - 8 && P.x < nose + 4 && P.y > BY - 100 && S.P.inv > 0) P.x = Math.max(S.cam + 10, nose - 8);
    }
  },
  bossIdle() { const B = this.S.B; B.st = 'idle'; B.t = 0; B.rest = B.ph > 1 ? 34 : 56; },
  bossNext() {
    const B = this.S.B, S = this.S;
    const seq = B.ph > 1 ? ['cannon', 'turret', 'guards', 'ram', 'coal', 'cannon', 'turret', 'ram'] : ['cannon', 'turret', 'coal', 'guards', 'cannon', 'turret'];
    let st = seq[B.atk++ % seq.length];
    if (st === 'turret' && B.tur <= 0) st = 'coal';
    if (st === 'guards' && S.en.filter(e => e.armed && e.st !== 'fly').length >= 2) st = 'cannon';
    B.st = st; B.t = 0;
  },
  steam() { const B = this.S.B; if (!B) return; for (let i = 0; i < 3; i++) this.fxAdd('smoke' + (i & 1), B.x - 200 + i * 10, BY - 8, -0.6 - Math.random(), -0.3, 28); },
  bossHitTest(s) {
    const S = this.S, B = S.B; if (!B || B.st === 'enter' || B.st === 'die') return false;
    const top = BY - 112;
    // the turret
    if (B.tur > 0 && Math.abs(s.x - (B.x - 77)) < 18 && s.y > top - 22 && s.y < top + 10) {
      B.tur -= s.dmg; B.hit = 4; Chip.sfx('tink');
      if (B.tur <= 0) { this.boom(B.x - 77, top - 6, 0); this.addScore(5000, B.x - 77, top - 20, '#ffd23f'); }
      return true;
    }
    // the body from the nose to the cab
    if (s.x > B.x - 226 && s.x < B.x - 40 && s.y > top + 28 && s.y < BY) {
      const mul = B.ph > 1 && s.x > B.x - 140 && s.x < B.x - 100 && s.y > BY - 54 ? 1.5 : 1;   // the furnace, once bared
      B.hp -= s.dmg * mul; B.hit = 3; Chip.sfx('clang');
      this.addScore(10);
      if (B.ph === 1 && B.hp <= B.max / 2 && B.st !== 'blast') { B.st = 'blast'; B.t = 0; Chip.sfx('boom2'); }
      if (B.hp <= 0) { B.st = 'die'; B.t = 0; this.addScore(30000, B.x - 140, BY - 120, '#ffd23f'); Chip.stop(); Chip.sfx('boom2'); S.es = []; for (const e of S.en) if (e.armed) { e.armed = 0; e.st = 'shock'; e.t = 0; } }
      return true;
    }
    return false;
  },
  drawBoss(cam) {
    const S = this.S, B = S.B, g = D.g, x = Math.round(B.x - cam);
    if (x - 240 > SW) return;
    const wh = B.hit > 2 && (S.t & 3) === 0 ? { w: 1 } : null;
    g.save();
    if (B.tilt) { g.translate(x - 116, BY); g.rotate(B.tilt); g.translate(-(x - 116), -BY); }
    // wheels behind the skirt, rods across them
    const wk = ((Math.floor(B.wheel * 4) % 4) + 4) % 4;
    for (const d of TEND) G._spr('b.pony' + wk, x - d, BY - 7);
    G._spr(B.ph > 1 ? 'b.bodyx' : 'b.body', x, BY, false, wh);
    if (B.ph > 1 && (S.t & 8)) { D.rect(x - 124, BY - 50, 18, 2, '#ffd23f'); }
    for (const d of DRV) G._spr('b.wheel' + wk, x - d, BY - 13);
    for (const d of PONY) G._spr('b.pony' + wk, x - d, BY - 7);
    const a = B.wheel * Math.PI * 2 / 4 * 1.0, rx = Math.cos(a) * 6, ry = Math.sin(a) * 6;
    G._spr('b.rod', x - 182 + rx, BY - 14 + ry);
    G._spr('b.piston', x - 196 + rx * 0.6, BY - 26);
    // the nose cannon and the roof turret
    G._spr('b.cannon', x - 214 + (B.recoil > 4 ? 4 : B.recoil > 0 ? 2 : 0), BY - 44, false, wh);
    if (B.st === 'cannon' && B.t < 36 && (B.t & 4)) D.rect(x - 258, BY - 46, 3, 3, '#ffd23f');
    if (B.tur > 0) G._spr('b.turret' + ((B.st === 'turret' && (B.t & 8)) ? 1 : 0), x - 77, BY - 104, false, wh);
    if (B.door) D.rect(x - 92, BY - 70, 16, 24, '#1e1626');
    g.restore();
    // the life gauge
    const w = 120, f = Math.max(0, B.hp / B.max);
    D.text('IRON DUCHESS', 173, 213, '#ffd23f', { a: 'c' });
    D.rect(118, 225, 110, 7, '#2a1426'); D.frame(118, 225, 110, 7, '#c89a40'); D.rect(119, 226, Math.round(108 * f), 5, B.ph > 1 ? '#ff4a3a' : '#ffb03a');
  },
});
})();
