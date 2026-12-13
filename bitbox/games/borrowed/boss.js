/* BORROWED TIME — the two big fights of stage 1 (spec §Boss).
   THE HEARSE (under the El): the MURDER's funeral car screeches in; the coffin on its roof flips open on a gatling,
   the back door lets out gunmen, and it lurches at Rook to run him down. Three looks: whole, shot up, burning wreck.
   BLACK WING (Ash Square): CROW's gunship. The searchlight finds Rook and the chin gun follows the light; a rocket
   salvo walks across the cobbles; men rappel from the door. Shoot the tail boom off and it lurches — then CROW himself
   leans out with his long rifle (a red laser first). Every part is its own sprite (rotor, tail rotor, chin gun, pod). */
(function () {
'use strict';
const G = window.BorrowedGame; if (!G) return;
const { D } = BB;
const SW = 320, GROUND = 200, STAGE = window.BorrowedStage;
const spr = (...a) => G._spr(...a), sprRot = (...a) => G._sprRot(...a);
const META = window.BorrowedArt.meta;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

Object.assign(G, {
  /* ================= THE HEARSE ================= */
  startMid() {
    const S = this.S;
    S.lock = STAGE.mid;
    S.H = { x: STAGE.mid + SW + 90, y: GROUND, st: 'enter', t: 0, hp: this.diff(46, 60, 72), max: 0, cof: 0, cofT: 0, hit: 0, n: 0, vx: -4.2, bob: 0 };
    S.H.max = S.H.hp;
    Chip.stop(); Chip.play('boss'); Chip.sfx('screech');
  },
  stepMid() {
    const S = this.S, H = S.H, P = S.P; H.t++; if (H.hit > 0) H.hit--;
    const home = STAGE.mid + 248;
    if (H.dead) { H.t2 = (H.t2 || 0) + 1; return; }
    if (H.st === 'dying') {
      if (H.t % 10 === 0 && H.t < 60) this.boom(H.x - 50 + this.R() * 100, H.y - 10 - this.R() * 34, H.t % 20 ? 1 : 2, true);
      if (H.t === 60) {
        this.boom(H.x, H.y - 20, 0, true); H.dead = 1; H.cof = 0;
        this.fxAdd('h.coffin.0', H.x + 30, H.y - 40, 1.8, -4, 120, { g: 0.2, spin: 1, bounce: 1 });
        S.lock = 0; S.midDone = 1; Chip.play('st1');
        this.dropWatch(H.x - 20, H.y - 30); this.dropWatch(H.x + 10, H.y - 30);
      }
      return;
    }
    if (H.st === 'enter') {
      H.x += H.vx; if (H.x < home + 60) H.vx = Math.min(-0.4, H.vx * 0.93);
      if (H.t % 3 === 0) this.fxAdd('f.dust.0', H.x + 56, GROUND, 0.6, -0.3, 16, { anim: 'f.dust.', n: 4, rate: 4 });
      if (H.x <= home) { H.x = home; H.st = 'gun'; H.t = 0; }
      return;
    }
    H.bob = (H.t >> 3) & 1;
    // the cycle: gatling from the coffin → the back door → a lunge at Rook → back home
    if (H.st === 'gun') {
      H.cof = H.t < 14 ? 1 : H.t < 120 ? 2 : H.t < 134 ? 1 : 0;
      if (H.t === 14) Chip.sfx('coffin');
      if (H.t >= 26 && H.t < 110 && H.t % this.diff(9, 7, 5) === 0) {
        const m = META['h.coffin.20'].mz, mx = H.x + 30 + m[0], my = H.y - 40 + m[1];
        const a = Math.atan2(P.y - 20 - my, P.x - mx) + (this.R() - 0.5) * 0.18;
        S.es.push({ k: 'enemy', x: mx, y: my, vx: Math.cos(a) * 2.4, vy: Math.sin(a) * 2.4, t: 0 }); Chip.sfx('gatling');
        this.fxAdd('f.flash.' + (S.t % 3), mx, my, 0, 0, 3, { rot: a });
        this.fxAdd('f.casing.0', mx + 20, my - 2, 0.8 + this.R(), -1.8, 30, { g: 0.2, spin: 'f.casing.', n: 4, bounce: 1 });
      }
      if (H.t > 150) { H.st = 'door'; H.t = 0; }
    } else if (H.st === 'door') {
      if (H.t === 20 && S.en.filter(e => this.alive(e)).length < 3) { Chip.sfx('creak'); const e = this.addEnemy(H.n++ % 3 === 2 ? 'brute' : 'grunt', H.x + 50, GROUND, { from: 'l' }); e.st = 'walk'; e.dir = -1; e.cd = 40; }
      if (H.t > 70) { H.st = 'lunge'; H.t = 0; Chip.sfx('screech'); }
    } else if (H.st === 'lunge') {
      // back up a little, then floor it at Rook, then roll back
      if (H.t < 20) H.x += 0.8;
      else if (H.t < 60) H.x -= this.diff(2.4, 3.0, 3.6);
      else if (H.x < home) H.x += 1.4;
      else { H.x = home; H.st = 'gun'; H.t = 0; }
      H.x = Math.max(H.x, STAGE.mid + 70);
      if (H.t >= 20 && H.t < 60 && H.t % 3 === 0) this.fxAdd('f.dust.0', H.x + 56, GROUND, 0.8, -0.3, 16, { anim: 'f.dust.', n: 4, rate: 4 });
    }
    // touching the car hurts (jump onto the hood? no — it's moving)
    if (Math.abs(P.x - H.x) < 58 && P.y > GROUND - 40) this.hurt(H);
    if (H.hp < H.max * 0.5 && H.t % 9 === 0) this.fxAdd('f.puff.0', H.x - 52, H.y - 30, -0.2, -0.5, 30, { anim: 'f.puff.', n: 4, rate: 7 });
  },
  midHitTest(s) {
    const S = this.S, H = S.H; if (!H || H.dead || H.st === 'dying' || H.st === 'enter' && H.x > S.cam + SW) return false;
    const inBody = s.x > H.x - 62 && s.x < H.x + 64 && s.y > H.y - 42 && s.y < H.y - 2;
    const inCof = H.cof === 2 && s.x > H.x + 2 && s.x < H.x + 56 && s.y > H.y - 62 && s.y < H.y - 40;
    if (!inBody && !inCof) return false;
    H.hp -= inCof ? 2 : 1; H.hit = 4; Chip.sfx('tink');
    if (H.hp <= 0) { H.st = 'dying'; H.t = 0; this.addScore(5000, H.x, H.y - 60, '#ffd040'); this.addSec(10); Chip.sfx('boom2'); if (S.lb > 0) this.revive(); }
    return true;
  },
  drawMid(cam) {
    const S = this.S, H = S.H, x = H.x - cam, y = H.y + (H.st === 'dying' ? 0 : H.bob);
    if (x < -90 || x > SW + 90) return;
    const st = H.dead || H.st === 'dying' && H.t > 40 ? 2 : H.hp < H.max * 0.5 ? 1 : 0;
    const w = H.hit && (S.t & 2) ? { w: 1 } : null;
    if (!H.dead) spr('h.coffin.' + (H.cof === 2 ? '2' + ((S.t >> 1) & 1) : H.cof), x + 30, y - 40, false, w);
    spr('h.body.' + st, x, y, false, w);
    if (st === 2) for (let i = 0; i < 4; i++) spr('f.flame.' + ((S.t >> 2) + i * 2) % 6, x - 44 + i * 28, y - 34 + (i & 1) * 6);
  },
  drawMidBar() { const H = this.S.H; this.bar('HEARSE', H.hp / H.max, '#ff8a3a'); },

  /* ================= BLACK WING ================= */
  startBoss() {
    const S = this.S, A = STAGE.arena;
    S.lock = A;
    S.B = { x: A + 420, y: -50, st: 'enter', t: 0, hp: this.diff(120, 160, 190), max: 0, tail: this.diff(30, 40, 48), tailOff: 0, hit: 0, pat: 0, lx: A + 200, ly: GROUND - 10, gun: 0, crow: 0, cx: A + 230, cy: 70, tilt: 0, n: 0 };
    S.B.max = S.B.hp;
    Chip.stop(); Chip.play('boss'); Chip.sfx('rotor');
  },
  stepBoss() {
    const S = this.S, B = S.B, P = S.P, A = STAGE.arena; B.t++; if (B.hit > 0) B.hit--;
    if (B.st === 'dead') { if (B.t > 120 && S.mode === 'play') { S.bossDone = 1; this.stageClear(); } return; }
    if (B.st === 'dying') {
      B.tilt = Math.min(0.5, B.tilt + 0.006); B.x -= 0.4; B.y += 0.15 + B.t * 0.012;
      if (B.t % 8 === 0) this.boom(B.x - 80 + this.R() * 120, B.y - 20 + this.R() * 50, B.t % 24 ? 1 : 2, true);
      if (B.t % 5 === 0) this.fxAdd('f.puff.0', B.x + 20, B.y - 20, -0.4, -0.6, 30, { anim: 'f.puff.', n: 4, rate: 7 });
      if (B.y > GROUND - 40) {
        this.boom(B.x - 30, GROUND - 20, 0, true); this.boom(B.x + 20, GROUND - 30, 0, true); this.boom(B.x - 70, GROUND - 16, 2, true);
        S.shake = 30; S.flash = 10; B.st = 'dead'; B.t = 0; Chip.stop(); Chip.sfx('bigboom');
        this.burst(B.x, GROUND - 30, 'metal', 12); this.burst(B.x, GROUND - 30, 'car', 8);
      }
      return;
    }
    // where it wants to hover, with a slow bob; it leans into its motion
    if (B.st === 'enter') {
      B.x += (B.cx - B.x) * 0.025; B.y += (B.cy - B.y) * 0.03;
      B.lx = A + 160 + Math.sin(B.t / 30) * 120; B.ly = GROUND - 6;
      if (B.t > 170) { B.st = 'light'; B.t = 0; }
    } else {
      const bob = Math.sin(S.t / 22) * 4;
      const vx = (B.cx - B.x) * 0.03; B.x += vx; B.y += (B.cy + bob - B.y) * 0.05;
      B.tilt += (clamp(-vx * 0.08, -0.12, 0.12) - B.tilt) * 0.1;
      if (B.tailOff && S.t % 7 === 0) this.fxAdd('f.puff.0', B.x + 36, B.y - 10, 0.3, -0.6, 30, { anim: 'f.puff.', n: 4, rate: 7 });
      if (B.hp < B.max * 0.5 && S.t % 11 === 0) this.fxAdd('f.puff.0', B.x + 26, B.y - 24, 0.2, -0.7, 30, { anim: 'f.puff.', n: 4, rate: 7 });
    }
    // the searchlight's lamp on the belly
    const lmp = META['b.hull.0'].lamp, lampX = B.x + lmp[0], lampY = B.y + lmp[1];
    const pats = B.tailOff ? ['light', 'rockets', 'crow', 'light', 'rappel', 'crow'] : ['light', 'rockets', 'light', 'rappel'];
    const next = () => { B.pat = (B.pat + 1) % pats.length; B.st = pats[B.pat]; B.t = 0; B.cx = A + 160 + ((B.n++ * 97) % 120); B.cy = 62 + ((B.n * 31) % 20); };
    if (B.st === 'light') {
      // the beam slides onto Rook; once it holds him the chin gun opens up along it
      const lock = this.diff(80, 64, 52);
      if (B.t < lock) { B.lx += (P.x - B.lx) * 0.06; B.ly += (P.y - 14 - B.ly) * 0.06; if (B.t === 1) Chip.sfx('light'); }
      else if (B.t < lock + 60) {
        if ((B.t - lock) % this.diff(8, 6, 5) === 0) {
          const ai = B.gun, gm = META['b.gun.' + ai].mz, gp = META['b.hull.0'].gun, mx = B.x + gp[0] + gm[0], my = B.y + gp[1] + gm[1];
          const a = Math.atan2(B.ly - my, B.lx - mx) + (this.R() - 0.5) * 0.08;
          S.es.push({ k: 'enemy', x: mx, y: my, vx: Math.cos(a) * 2.8, vy: Math.sin(a) * 2.8, t: 0 }); Chip.sfx('gatling');
          this.fxAdd('f.flash.' + (S.t % 3), mx, my, 0, 0, 3, { rot: a });
        }
        B.lx += (P.x - B.lx) * 0.015;
      } else next();
    } else if (B.st === 'rockets') {
      if (B.t > 20 && B.t < 20 + 4 * 14 && (B.t - 20) % 14 === 0) {
        const pd = META['b.hull.0'].pod, k = (B.t - 20) / 14, tx = P.x + (k - 1.5) * 34;
        const mx = B.x + pd[0] - 4, my = B.y + pd[1], t = 70, vx = (tx - mx) / t, vy = (GROUND - my - 0.5 * 0.06 * t * t) / t;
        S.es.push({ k: 'rocket', x: mx, y: my, vx, vy, g: 0.06, t: 0 }); Chip.sfx('rocket'); B.podF = 6;
      }
      if (B.t > 130) next();
    } else if (B.st === 'rappel') {
      B.cy = 96;
      if (S.en.filter(e => this.alive(e)).length >= 3 && B.t < 30) { next(); }
      else {
        if (B.t === 40 || B.t === 90) { const rp = META['b.hull.0'].rope; S.en.push({ id: S.nid++, k: 'grunt', x: B.x + rp[0], y: B.y + rp[1] + 30, vx: 0, vy: 0.5, dir: -1, st: 'rope', t: 0, hp: 2, cd: 40, on: 0, hit: 0, want: 80, ph: 0 }); Chip.sfx('rope'); }
        if (B.t > 150) { B.cy = 70; next(); }
      }
    } else if (B.st === 'crow') {
      B.crow = B.t < 12 ? 1 : B.t < 140 ? 2 : B.t < 150 ? 1 : 0;
      if (B.t === 16) { B.clx = P.x; B.cly = P.y - 20; Chip.sfx('creak'); }
      const lock = this.diff(64, 52, 40);
      if (B.t > 16 && B.t < 16 + lock - 12) { B.clx += (P.x - B.clx) * 0.1; B.cly += (P.y - 20 - B.cly) * 0.1; }
      if (B.t === 16 + lock || B.t === 16 + lock + 50) {
        const dm = META['b.hull.0'].door, cm = META['b.crow.lean0'].mz, mx = B.x + dm[0] + cm[0], my = B.y + dm[1] + cm[1];
        const a = Math.atan2(B.cly - my, B.clx - mx), sp = this.diff(4, 5, 6);
        S.es.push({ k: 'heavy', x: mx, y: my, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0 }); Chip.sfx('snipe'); B.cf = 6;
        this.fxAdd('f.flash.2', mx, my, 0, 0, 3, { rot: a });
        if (B.t === 16 + lock) { B.clx = P.x; B.cly = P.y - 20; }
      }
      if (B.t > 160) { B.crow = 0; next(); }
    }
    if (B.podF > 0) B.podF--; if (B.cf > 0) B.cf--;
    // the chin gun turns toward the light (5 angles from straight ahead to straight down)
    const gp = META['b.hull.0'].gun, ga = Math.atan2(B.ly - (B.y + gp[1]), B.lx - (B.x + gp[0])) * 180 / Math.PI;
    B.gun = clamp(Math.round((180 - (ga < 0 ? ga + 360 : ga)) / 22.5), 0, 4);
    // rappelling men slide down to the cobbles, then join the fight
    for (const e of S.en) if (e.st === 'rope') { e.y += 1.6; if (e.y >= GROUND) { e.y = GROUND; e.st = 'walk'; e.t = 0; } }
  },
  bossHitTest(s) {
    const S = this.S, B = S.B; if (!B || B.hp <= 0 || B.st === 'enter' || B.st === 'dying' || B.st === 'dead') return false;
    const rx = s.x - B.x, ry = s.y - B.y;
    if (!B.tailOff && rx > 30 && rx < 90 && ry > -40 && ry < 2) {
      B.tail--; B.hit = 4; Chip.sfx('tink');
      if (B.tail <= 0) {
        B.tailOff = 1; this.fxAdd('b.tail', B.x + 66, B.y - 14, 1.2, -1.2, 200, { g: 0.12, spin: 1, bounce: 1, boomAt: 1 });
        this.boom(B.x + 40, B.y - 10, 2, true); this.addScore(3000, B.x + 50, B.y - 30, '#ffd040'); this.addSec(5); Chip.sfx('boom2');
        this.dropWatch(B.x, B.y + 10); this.dropWatch(B.x - 30, B.y + 10);
        if (S.lb > 0) this.revive();
      }
      return true;
    }
    const crowIn = B.crow === 2 && rx > -40 && rx < -6 && ry > -30 && ry < 18;
    if (crowIn || (rx > -98 && rx < 30 && ry > -28 && ry < 38)) {
      B.hp -= crowIn ? 2 : 1; B.hit = 4; Chip.sfx(crowIn ? 'thunk' : 'tink');
      if (B.hp <= 0) {
        B.st = 'dying'; B.t = 0; B.crow = 0; this.addScore(20000, B.x - 30, B.y - 30, '#ffd040'); this.addSec(20);
        this.fxAdd('b.crow.hit', B.x - 22, B.y + 14, -1.2, -2.4, 140, { g: 0.12, spin: 1, bounce: 1 });
        S.es = []; for (const e of S.en) if (this.alive(e)) this.killEnemy(e, B.x, true);
        if (S.lb > 0) this.revive();
      }
      return true;
    }
    return false;
  },
  drawBoss(cam) {
    const S = this.S, B = S.B, g = D.g, t = S.t, x = B.x - cam, y = B.y;
    if (B.st === 'dead') {
      if (B.t < 100) for (let i = 0; i < 5; i++) spr('f.flame.' + ((t >> 2) + i * 2) % 6, x - 80 + i * 30, GROUND - 2 + (i & 1) * 3);
      return;
    }
    const m = META['b.hull.0'], st = B.tailOff ? 2 : B.hp < B.max * 0.5 ? 1 : 0, w = B.hit && (t & 2) ? { w: 1 } : null;
    // the searchlight beam (under the hull)
    if (B.st !== 'dying') {
      const lx = x + m.lamp[0], ly = y + m.lamp[1], tx = B.lx - cam, ty = B.ly;
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = B.st === 'light' && B.t > this.diff(80, 64, 52) ? 'rgba(255,90,70,0.20)' : 'rgba(255,240,180,0.16)';
      g.beginPath(); g.moveTo(lx - 2, ly); g.lineTo(lx + 2, ly); g.lineTo(tx + 18, ty + 6); g.lineTo(tx - 18, ty + 6); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,240,190,0.25)'; g.beginPath(); g.ellipse(tx, ty + 6, 20, 5, 0, 0, Math.PI * 2); g.fill();
      g.globalCompositeOperation = 'source-over';
    }
    g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(B.tilt);
    if (B.crow) { const dm = m.door; spr(B.crow === 1 ? 'b.crow.duck' : 'b.crow.lean' + (B.cf > 0 ? 1 : 0), dm[0], dm[1] + (B.crow === 1 ? 6 : 0), false, w); }
    spr('b.hull.' + st, 0, 0, false, w);
    if (!B.tailOff) spr('b.trot.' + ((t >> 1) % 4), m.trot[0], m.trot[1]);
    spr('b.pod.' + (B.podF > 0 ? 1 : 0), m.pod[0], m.pod[1], false, w);
    spr('b.gun.' + B.gun, m.gun[0], m.gun[1], false, w);
    spr('b.lamp', m.lamp[0], m.lamp[1]);
    spr('b.rotor.' + (t % 4), m.rotor[0], m.rotor[1]);
    g.restore();
    // CROW's laser
    if (B.crow === 2 && B.t > 16) {
      const dm = m.door, cm = META['b.crow.lean0'].mz, mx = x + dm[0] + cm[0], my = y + dm[1] + cm[1], lock = this.diff(64, 52, 40);
      const k = B.t - 16, on = k < lock - 12 || ((k >> 1) & 1);
      if (on && k < lock + 56) { g.strokeStyle = 'rgba(255,50,50,0.8)'; g.lineWidth = 1; g.beginPath(); g.moveTo(mx, my); g.lineTo(B.clx - cam, B.cly); g.stroke(); spr('f.laser.' + ((t >> 2) & 1), B.clx - cam, B.cly); }
    }
    // the rope while men come down
    for (const e of S.en) if (e.st === 'rope') { g.fillStyle = '#8a7a6a'; g.fillRect(Math.round(e.x - cam), Math.round(y + m.rope[1]), 1, Math.max(0, Math.round(e.y - 30 - y - m.rope[1]))); }
  },
  drawBossBar() { const B = this.S.B; this.bar('BLACK WING', B.hp / B.max, '#ff5a4a'); },
});

// the falling tail and the falling CROW explode / thud when they land (hooked into the effect step)
const stepFx0 = G.stepFx;
G.stepFx = function (slow) {
  const S = this.S;
  for (const f of S.fx) if (f.boomAt && f.vy === 0 && f.t > 20 && !f.done) { f.done = 1; f.life = f.t + 1; this.boom(f.x, GROUND - 14, 0, true); }
  stepFx0.call(this, slow);
};
// rappelling men draw with the rope pose
const drawEnemy0 = G.drawEnemy;
G.drawEnemy = function (e, cam) {
  if (e.st === 'rope') { spr('e.grunt.shock0', e.x - cam, e.y, true); return; }
  drawEnemy0.call(this, e, cam);
};
})();
