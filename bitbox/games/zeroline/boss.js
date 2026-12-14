/* ZERO LINE — the stage 1 boss: THE CLAMP, a station maintenance walker the Skyjack gang turned into a fortress
   (spec §5). A yellow hull wedged between the floor and the ceiling on four telescoping legs — two clamp feet on the
   floor, two on the ceiling — with the gang's pilot in a glass cockpit on the nose. Attacks, in turn:
   - RIVETS: the rotary under the chin fires rivets at Naira (three at a time once it is hurt);
   - MINES: the drum on its back lets slow floating mines go (shoot them);
   - RAM: the searchlight turns red and finds her, the hull drops to her side (floor or ceiling) and charges along it —
     flip to the other side;
   - G-PULSE (once hurt): it throws the station's gravity the other way — everyone falls, Naira too;
   - DRONES (once hurt): two spider drones.
   Below half its armour plates blow off and the reactor core shows (it takes double damage there).
   B.x / B.y are the world position of the hull's middle; the rig points come from art.js meta. */
(function () {
'use strict';
const G = window.ZerolineGame; if (!G) return;
const { D } = BB;
const { CEIL, FLOOR } = window.ZerolineGeom;
const SW = 320, MID = (CEIL + FLOOR) / 2;
const HP = { easy: 200, normal: 280, arcade: 360 };
const BM = () => window.ZerolineArt.meta['bo.body'];
const HW = 84, HH = 58;   // the hull's half size for hits and touching

Object.assign(G, {
  startBoss() {
    const S = this.S;
    S.lock = 1;
    const hp = HP[S.gm] || 280;
    S.B = { x: this.L.def.lock + SW + 110, y: MID, ty: MID, st: 'enter', t: 0, hp, max: hp, ph: 1, hit: 0, atk: 0, rest: 60, step: 0, eye: 0, recoil: 0, pv: 'smug', walk: 0 };
    Chip.stop(); Chip.sfx('clank'); Chip.play('boss');
  },
  bossRest() { return this.L.def.lock + 226; },
  stepBoss() {
    const S = this.S, B = S.B, P = S.P; B.t++;
    if (B.hit > 0) B.hit--;
    if (B.recoil > 0) B.recoil--;
    const x0 = B.x;
    B.pv = B.hit > 0 && B.ph > 1 ? 'hurt' : B.st === 'ram' && B.t > 30 ? 'shout' : B.st === 'idle' ? 'smug' : 'alert';
    if (B.st === 'enter') {
      const want = this.bossRest();
      B.x += Math.max(-1.6, (want - B.x) * 0.05);
      if (B.x - want < 1) { B.x = want; this.bossIdle(); B.rest = 40; Chip.sfx('thunk'); S.shake = 6; }
    } else if (B.st === 'idle') {
      // float toward the middle, a little towards Naira's side
      B.ty = MID + (P.y > MID ? 6 : -6);
      if (B.t > B.rest) this.bossNext();
    } else if (B.st === 'rivet') {
      const n = B.ph > 1 ? 4 : 3, gap = B.ph > 1 ? 16 : 20;
      B.ty = MID + (P.y > MID ? 10 : -10);
      if (B.t >= 24 && (B.t - 24) % gap === 0 && (B.t - 24) / gap < n) {
        const [mx, my] = this.bossPt('gun');
        const a = Math.atan2((P.y - S.g * 16) - my, P.x - mx), sp = S.gm === 'easy' ? 1.9 : S.gm === 'arcade' ? 2.8 : 2.3;
        const spread = B.ph > 1 ? [-0.22, 0, 0.22] : [0];
        for (const d of spread) S.es.push({ k: 'rivet', x: mx, y: my, vx: Math.cos(a + d) * sp, vy: Math.sin(a + d) * sp, t: 0 });
        B.recoil = 6; Chip.sfx('egat');
        this.fxAdd('flash10.' + (S.t & 1), mx, my, 0, 0, 3, { rot: a });
      }
      if (B.t > 24 + n * gap + 24) this.bossIdle();
    } else if (B.st === 'mines') {
      if (B.t % 18 === 6 && B.t < 6 + 18 * (B.ph > 1 ? 3 : 2)) {
        const [rx, ry] = this.bossPt('rack');
        S.es.push({ k: 'mine', x: rx, y: ry + (this.R() - 0.5) * 40, vx: -0.7 - this.R() * 0.4, vy: (this.R() - 0.5) * 0.6, t: 0, acc: 0.995, hp: 2 });
        Chip.sfx('pop');
      }
      if (B.t > 80) this.bossIdle();
    } else if (B.st === 'ram') {
      // 0-44: the eye goes red and the hull moves to her side; 44-: charge; then back home
      const home = this.bossRest();
      if (B.t === 1) { B.side = P.y > MID ? 1 : -1; Chip.sfx('huh'); }
      if (B.t <= 44) { B.ty = MID + B.side * 20; B.eye = 1; if (B.t % 8 === 0) Chip.sfx('tick'); }
      else if (!B.back) {
        B.x -= S.gm === 'easy' ? 3.6 : 4.6; if (B.t % 6 === 0) Chip.sfx('thump');
        if (B.x - HW < S.cam + 6) { B.back = 1; B.x = S.cam + 6 + HW; S.shake = 10; Chip.sfx('crash'); B.t2 = 0; }
      } else {
        B.t2++;
        if (B.t2 > 24) { B.x += 2; B.ty = MID; if (B.x >= home) { B.x = home; B.back = 0; B.eye = 0; this.bossIdle(); } }
      }
    } else if (B.st === 'pulse') {
      if (B.t === 1) Chip.sfx('pip');
      if (B.t % 12 === 0 && B.t < 50) Chip.sfx('ezap');
      if (B.t === 56) {
        // the station's gravity thrown the other way: everything loose falls, Naira too (it costs her no pip)
        const pips = S.pips; this.flipGravity(); S.pips = pips; S.flips--;
        if (S.mode === 'play' && !P.drop) { P.on = 0; P.vy = 0; P.flip = 1; P.air = 4; }
        S.shake = 8;
      }
      if (B.t > 90) this.bossIdle();
    } else if (B.st === 'drones') {
      if (B.t === 10 || B.t === 30) { const e = this.addEnemy('drone', B.x - 30, { y: B.t === 10 ? 80 : 170 }); e.hx = SW - 90; e.boss = 1; Chip.sfx('pop'); }
      if (B.t > 50) this.bossIdle();
    } else if (B.st === 'blast') {
      B.ty = MID;
      if (B.t % 6 === 0) this.boom(B.x - HW + this.R() * HW * 2, B.y - HH + this.R() * HH * 2, this.R() < 0.5 ? 1 : 0);
      if (B.t === 36) {
        B.ph = 2; Chip.sfx('boom2'); S.shake = 12;
        for (let i = 0; i < 6; i++) S.fx.push({ k: 'bplate', p: i % 3, x: B.x - 40 + this.R() * 80, y: B.y - 40 + this.R() * 80, vx: (this.R() - 0.3) * 4, vy: -2 - this.R() * 2, g: 0.15 * S.g, t: 0, life: 90, rot: this.R() * 6, vr: (this.R() - 0.5) * 0.4 });
      }
      if (B.t > 70) this.bossIdle();
    } else if (B.st === 'die') {
      B.dead = 1; B.eye = 0;
      if (B.t % 5 === 0 && B.t < 150) this.boom(B.x - HW + this.R() * HW * 2, B.y - HH + this.R() * HH * 2, this.R() < 0.6 ? 1 : 0);
      if (B.t === 50) { B.ej = { x: B.x + BM().cockpit[0], y: B.y + BM().cockpit[1], vx: 1.6, vy: -4 * S.g }; Chip.sfx('scream'); }
      if (B.ej) { B.ej.x += B.ej.vx; B.ej.vy += 0.14 * S.g; B.ej.y += B.ej.vy; }
      if (B.t === 110) { B.fall = 1; B.vy = 0; Chip.sfx('crash'); }
      if (B.fall) {
        B.vy = (B.vy || 0) + 0.25 * S.g; B.y += B.vy;
        if (S.g > 0 ? B.y + HH > FLOOR : B.y - HH < CEIL) {
          B.y = S.g > 0 ? FLOOR - HH : CEIL + HH; B.fall = 0; B.landed = 1; S.shake = 16;
          for (let i = 0; i < 5; i++) this.boom(B.x - 70 + i * 35, B.y, 0);
        }
      }
      if (B.t > 250) { S.B = null; S.bossDone = 1; S.lock = 1; this.addScore(30000, S.cam + 160, 100, '#ffd040'); this.stageClear(); return; }
    }
    if (!B.dead) B.y += (B.ty - B.y) * 0.08;
    B.walk += Math.abs(B.x - x0);
    // touching the hull hurts
    if (S.mode === 'play' && !B.dead && B.st !== 'enter') {
      const top = Math.min(P.y, P.y - S.g * 34), bot = Math.max(P.y, P.y - S.g * 34);
      if (Math.abs(P.x - B.x) < HW - 6 && bot > B.y - HH + 6 && top < B.y + HH - 6) this.hurt(false, 2, B.x);
    }
  },
  bossPt(name) { const B = this.S.B, m = BM()[name]; return [B.x + m[0], B.y + m[1]]; },
  bossIdle() { const B = this.S.B; B.st = 'idle'; B.t = 0; B.rest = B.ph > 1 ? 30 : 50; },
  bossNext() {
    const B = this.S.B, S = this.S;
    const seq = B.ph > 1 ? ['rivet', 'pulse', 'ram', 'drones', 'rivet', 'mines', 'ram', 'pulse'] : ['rivet', 'mines', 'rivet', 'ram'];
    let st = seq[B.atk++ % seq.length];
    if (st === 'drones' && S.en.filter(e => e.k === 'drone').length >= 2) st = 'rivet';
    B.st = st; B.t = 0; B.back = 0;
  },
  bossPointIn(x, y) { const B = this.S.B; return !!B && !B.dead && B.st !== 'enter' && Math.abs(x - B.x) < HW && Math.abs(y - B.y) < HH; },
  bossDamage(dmg, x, y) {
    const S = this.S, B = S.B; if (!B || B.dead || B.st === 'enter') return false;
    let mul = 1;
    if (B.ph > 1 && x != null) { const [cx, cy] = this.bossPt('core'); if (Math.hypot(x - cx, y - cy) < 22) mul = 2; }
    B.hp -= dmg * mul; B.hit = 3;
    if (S.t % 3 === 0) Chip.sfx(mul > 1 ? 'tink' : 'thunk');
    if (B.ph === 1 && B.hp <= B.max / 2 && B.st !== 'blast') { B.st = 'blast'; B.t = 0; B.eye = 0; B.back = 0; }
    if (B.hp <= 0) {
      B.st = 'die'; B.t = 0; B.dead = 1; Chip.stop(); Chip.sfx('boom2');
      S.es = []; for (const e of S.en) if (e.k === 'drone') this.hitEnemy(e, 9, B.x);
    }
    return true;
  },
  bossHitTest(s) { if (!this.bossPointIn(s.x, s.y)) return false; this.bossDamage(s.dmg, s.x, s.y); this.addScore(10); return true; },
  bossConeHit(inCone, dmg) { const B = this.S.B; if (!B) return; const [cx, cy] = B.ph > 1 ? this.bossPt('core') : [B.x - HW + 20, B.y]; if (inCone(B.x - HW + 8, B.y) || inCone(cx, cy) || inCone(B.x - HW + 8, B.y - 30) || inCone(B.x - HW + 8, B.y + 30)) this.bossDamage(dmg, cx, cy); },
  bossBeamHit(mx, my, ca, sa, len, dmg) {
    const B = this.S.B; if (!B) return;
    // where the beam line crosses the hull box
    for (let u = 0; u < len; u += 6) { const x = mx + ca * u, y = my + sa * u; if (this.bossPointIn(x, y)) { this.bossDamage(dmg, x, y); return; } }
  },
  bossBlast(x, y, r, dmg) { const B = this.S.B; if (!B) return; if (Math.abs(x - B.x) < HW + r * 0.6 && Math.abs(y - B.y) < HH + r * 0.6) this.bossDamage(dmg, x, y); },

  drawBoss(cam) {
    const S = this.S, B = S.B, M = BM();
    const x = Math.round(B.x - cam), y = Math.round(B.y);
    if (x - 120 > SW) return;
    const spr = G._spr, wh = B.hit > 1 && (S.t & 3) === 0 ? { w: 1, a: 0.28 } : null;
    // the legs: a rod from each sleeve to the floor or the ceiling, a clamp foot on the end (lifted while it walks)
    const moving = B.st === 'enter' || (B.st === 'ram' && B.t > 44);
    if (!B.fall && !B.landed) {
      M.legs.forEach(([lx, ly], i) => {
        const top = ly < 0, hx = x + lx, hy = y + ly + (top ? -8 : 8);
        const lift = moving && ((Math.floor(B.walk / 18) + i) & 1) ? 6 : 0;
        const surf = top ? CEIL + lift : FLOOR - lift;
        if (B.dead && B.t > 100 && i % 2) return;
        if (top) { for (let yy = hy - 8; yy > surf + 8; yy -= 8) spr('bo.rod', hx, Math.max(surf + 8, yy - 8)); spr('bo.collar', hx, hy - 2); spr(lift ? 'bo.foot1^' : 'bo.foot0^', hx, surf); }
        else { for (let yy = hy; yy < surf - 8; yy += 8) spr('bo.rod', hx, Math.min(yy, surf - 16)); spr('bo.collar', hx, hy + 2); spr(lift ? 'bo.foot1' : 'bo.foot0', hx, surf); }
      });
    }
    // the pilot behind the glass, then the hull over him
    if (!B.ej) spr('bo.pilot.' + B.pv, x + M.cockpit[0] + 2, y + M.cockpit[1] + 2);
    spr(B.ph > 1 ? 'bo.body2' : 'bo.body', x, y, false);
    if (wh) spr(B.ph > 1 ? 'bo.body2' : 'bo.body', x, y, false, wh);
    // the searchlight: a cone toward Naira when it is about to ram
    if (B.eye) {
      const [ex, ey] = [x + M.eye[0], y + M.eye[1]], P = S.P, g = D.g;
      const tx = P.x - cam, ty = P.y - S.g * 16;
      g.save(); g.globalAlpha = 0.16 + 0.06 * Math.sin(S.t * 0.5); g.fillStyle = '#ff5040';
      g.beginPath(); g.moveTo(ex, ey); const a = Math.atan2(ty - ey, tx - ex), d = Math.hypot(tx - ex, ty - ey) + 30;
      g.lineTo(ex + Math.cos(a - 0.18) * d, ey + Math.sin(a - 0.18) * d); g.lineTo(ex + Math.cos(a + 0.18) * d, ey + Math.sin(a + 0.18) * d); g.closePath(); g.fill(); g.restore();
      D.rect(ex - 4, ey - 3, 7, 6, (S.t & 4) ? '#ff3a2a' : '#ffb0a0');
    }
    // the core pulses
    if (B.ph > 1 && !B.dead && (S.t & 8)) { const [cx, cy] = [x + M.core[0], y + M.core[1]]; D.g.globalAlpha = 0.35; D.rect(cx - 6, cy - 6, 12, 12, '#ffffff'); D.g.globalAlpha = 1; }
    // the gun's recoil flash and the pulse rings
    if (B.st === 'pulse' && B.t < 56) {
      const g = D.g, r = ((B.t * 3) % 60) + 10;
      g.save(); g.strokeStyle = '#7ae8ff'; g.globalAlpha = 0.6; g.lineWidth = 2; g.beginPath(); g.arc(x + M.core[0], y + M.core[1], r, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(x + M.core[0], y + M.core[1], (r + 30) % 70 + 10, 0, Math.PI * 2); g.stroke(); g.restore();
    }
    if (B.ej) spr('bo.pilot.hurt', B.ej.x - cam, B.ej.y);
    // flying plates
    for (const f of S.fx) if (f.k === 'bplate') { const g = D.g; g.save(); g.translate(Math.round(f.x - cam), Math.round(f.y)); g.rotate(f.rot + f.t * f.vr); spr('bo.plate' + f.p, 0, 0); g.restore(); }
    // the life gauge
    const fr = Math.max(0, B.hp / B.max);
    D.text('THE CLAMP', 160, 218, '#ffd040', { a: 'c' });
    D.rect(105, 228, 110, 7, '#1a1426'); D.frame(105, 228, 110, 7, '#c8a040'); D.rect(106, 229, Math.round(108 * fr), 5, B.ph > 1 ? '#ff4a3a' : '#ffb03a');
  },
});
})();
