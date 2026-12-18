/* HOOK & LADDER — the two living fires on the roofs. claude/bitbox-hook-spec.md §6.
   BLAZE BEAST (HOTEL REGALIA): a hulk of flame crouched over the hotel's water tank. Two burning hands swing round it;
   put them out, then the body. It lobs fireballs (water knocks them out of the air), sweeps an arm across the bucket's
   height (a glowing line shows where first) and spits sparks into the top floor's windows.
   INFERNO (SKYLINE SPIRE): a serpent of fire coiled round the spire's mast. Only the last ember of its tail can be put out
   (it glows); then the next. The head comes last, breathing fire (it draws a breath first). MATCHSTICK throws firebombs
   from the helipad. When it is out, the rescue helicopter lands.
   The roof is an arena: the camera holds still, the ladder may run up past the parapet. Attached to HookGame. */
(function () {
'use strict';
const SP = window.HookPix.spr;
const { D, IN, rng } = BB;
const G = window.HookGame, SC = window.HookScenery;
const { ell, disc, line, clamp, hsh, SW, PT, PB, PH, STREET, FH, FAC, WX, WW, WY0 } = G._h;

Object.assign(G, {
  startBoss() {
    const S = this.S, k = this.def().boss, lv = this.def().lv || 1, R = this.roofY();
    S.warnT = 160; Chip.stop(); Chip.sfx('warn');
    const B = S.boss = { k, lv, st: 'enter', t: 0, cam: R - 130, ceil: R + 136, home: R - 40, flash: 0, shots: [], atk: 150, cool: 0 };
    if (k === 'beast') {
      B.x = 172; B.y = R + 58; B.r = 26;
      // the rematch on THE ROYALE (stage 20): tougher hands and body, quicker, one more fireball, and a second sweep at the new height
      const hh = lv > 1 ? 34 : 26, hb = lv > 1 ? 92 : 70;
      B.parts = [{ id: 'hl', hp: hh, max: hh, x: 0, y: 0, r: 9 }, { id: 'hr', hp: hh, max: hh, x: 0, y: 0, r: 9 }, { id: 'body', hp: hb, max: hb, x: 0, y: 0, r: 20 }];
    } else {
      B.x = 160; B.y = R + 90; B.path = 0;
      B.parts = [];
      for (let i = 0; i < 8; i++) B.parts.push({ id: 's' + i, hp: 12, max: 12, x: B.x, y: B.y, r: 8 });
      B.parts.push({ id: 'head', hp: 44, max: 44, x: B.x, y: B.y, r: 12 });
      B.trail = [];
      B.mx = 110; B.mt = 0;   // MATCHSTICK on the helipad
    }
    this.placeBoss();
  },
  bossHp() { return this.S.boss.parts.reduce((a, p) => a + Math.max(0, p.hp), 0); },
  bossMax() { return this.S.boss.parts.reduce((a, p) => a + p.max, 0); },
  // which part water can hurt now
  canHit(p) {
    const B = this.S.boss;
    if (p.hp <= 0) return false;
    if (B.k === 'beast') return p.id !== 'body' || B.parts[0].hp <= 0 && B.parts[1].hp <= 0;
    if (p.id === 'head') return B.parts.slice(0, 8).every(q => q.hp <= 0);
    // the tail's last ember first
    const i = +p.id.slice(1); return B.parts.slice(i + 1, 8).every(q => q.hp <= 0);
  },
  placeBoss() {
    const S = this.S, B = S.boss, t = B.t;
    if (B.k === 'beast') {
      const sw = Math.sin(t / 40), rise = B.st === 'enter' ? Math.max(0, 1 - B.t / 150) * 90 : 0;
      B.cy = B.y - rise + Math.sin(t / 25) * 3;
      const [hl, hr, body] = B.parts;
      hl.x = B.x - 44 - sw * 10; hl.y = B.cy - 10 + Math.cos(t / 30) * 22;
      hr.x = B.x + 34 + sw * 6; hr.y = B.cy + 26 + Math.sin(t / 34) * 16;
      if (B.sweep && B.sweep.st === 'go') { hl.x = B.sweep.x; hl.y = B.sweep.y; }
      body.x = B.x; body.y = B.cy; body.r = 12 + 10 * Math.max(0.3, body.hp / body.max);
    } else {
      // a figure-eight round the mast; the body follows the head's trail
      const rise = B.st === 'enter' ? Math.max(0, 1 - B.t / 150) * 120 : 0;
      B.path += B.breath ? 0.006 : 0.016;
      const hx = B.x + Math.sin(B.path) * 58, hy = B.y - rise + Math.sin(B.path * 2) * 40;
      B.trail.unshift([hx, hy]); if (B.trail.length > 120) B.trail.length = 120;
      const head = B.parts[8]; head.x = hx; head.y = hy;
      for (let i = 0; i < 8; i++) { const q = B.trail[Math.min(B.trail.length - 1, (i + 1) * 11)]; B.parts[i].x = q[0]; B.parts[i].y = q[1]; }
    }
  },
  stepBoss(live) {
    const S = this.S, B = S.boss, P = S.P; if (!B) return;
    B.t++; if (B.flash) B.flash--;
    if (S.warnT > 0) { S.warnT--; if (S.warnT % 40 === 0) Chip.sfx('warn'); if (S.warnT === 0) { Chip.play(this.tune()); B.st = 'fight'; B.t = 0; } this.placeBoss(); return; }
    this.placeBoss();
    // the shots: fireballs (water puts them out), embers, the breath
    for (let i = B.shots.length - 1; i >= 0; i--) {
      const s = B.shots[i]; s.t++;
      if (s.k === 'ball') { s.vy -= 0.05; }
      s.x += s.vx; s.y += s.vy;
      const b = this.bucketBox();
      if (live && P.inv <= 0 && s.x > b.x0 - 2 && s.x < b.x1 + 2 && s.y > b.y0 - 2 && s.y < b.y1 + 2) { P.heat += s.k === 'ball' ? 22 : s.k === 'bomb' ? 20 : 6; this.burst(s.x, s.y, 0); Chip.sfx('boom'); B.shots.splice(i, 1); continue; }
      if (s.y < B.cam - 20 || s.x < -10 || s.x > SW + 10 || s.t > 260) B.shots.splice(i, 1);
    }
    if (B.st === 'dead') {
      if (B.t % 6 === 0) { this.burst(B.x + (rng(S) - 0.5) * 80, B.y + (rng(S) - 0.5) * 70, 1); S.steam.push({ x: B.x + (rng(S) - 0.5) * 90, y: B.y + (rng(S) - 0.5) * 60, t: 0, r: 6 }); }
      if (B.t === 150) { S.bossDone = 1; S.boss = null; this.clear(); }
      return;
    }
    if (!live || B.st !== 'fight') return;
    // the arm sweep (BLAZE BEAST)
    if (B.sweep) {
      const sw = B.sweep; sw.t++;
      if (sw.st === 'warn' && sw.t > 56) { sw.st = 'go'; sw.t = 0; sw.x = SW + 20; Chip.sfx('whistle'); }
      if (sw.st === 'go') { sw.x -= 4.2; const b = this.bucketBox(); if (P.inv <= 0 && !sw.hit && Math.abs(sw.x - (P.x + P.sx)) < 18 && sw.y > b.y0 - 8 && sw.y < b.y1 + 8) { sw.hit = 1; P.heat += 30; P.vx -= 2; S.flash = 8; Chip.sfx('clang'); } if (sw.x < -30) { if (B.lv > 1 && !sw.back) { B.sweep = { st: 'warn', t: 20, y: P.y + 10, back: 1 }; Chip.sfx('rumble'); } else B.sweep = null; } }
    }
    // the breath (INFERNO): a stream of fire from the head toward where the bucket was when it drew breath
    if (B.breath) {
      const br = B.breath, head = B.parts[8]; br.t++;
      if (br.t > 50 && br.t < 120 && br.t % 2 === 0) { const a = Math.atan2(br.ty - head.y, br.tx - head.x) + Math.sin(br.t / 7) * 0.15; B.shots.push({ k: 'breath', x: head.x, y: head.y, vx: Math.cos(a) * 3.2, vy: Math.sin(a) * 3.2, t: 0 }); if (br.t % 8 === 0) Chip.sfx('ignite'); }
      if (br.t > 130) B.breath = null;
    }
    // INFERNO: MATCHSTICK's firebombs from the helipad
    if (B.k === 'inferno') {
      B.mt++; B.mx = 100 + Math.sin(B.t / 90) * 40;
      if (B.mt % (S.gm === 'easy' ? 260 : 190) === 0) { const R = this.roofY(), dx = P.x + P.sx - B.mx; B.shots.push({ k: 'bomb', x: B.mx, y: R + 18, vx: clamp(dx / 70, -2, 2), vy: (P.y + 12 - R) / 70 + 2, t: 0 }); Chip.sfx('throw'); }
      for (const s of B.shots) if (s.k === 'bomb') s.vy -= 0.06;
    }
    // choose the next attack
    if (--B.atk <= 0 && !B.sweep && !B.breath) {
      const hurt = 1 - this.bossHp() / this.bossMax(), pace = (S.gm === 'easy' ? 1.3 : S.gm === 'arcade' ? 0.8 : 1) * (1 - hurt * 0.3);
      B.atk = Math.round((B.k === 'beast' ? 150 : 170) * pace * (B.lv > 1 ? 0.78 : 1));
      const r = rng(S);
      if (B.k === 'beast') {
        const live2 = B.parts.filter(p => p.hp > 0 && p.id !== 'body');
        if (r < 0.45 || !live2.length && r < 0.7) this.lob(3 + (hurt > 0.5 ? 1 : 0) + (B.lv > 1 ? 1 : 0));
        else if (r < 0.8 && B.parts[0].hp > 0) { B.sweep = { st: 'warn', t: 0, y: P.y + 10 }; Chip.sfx('rumble'); }
        else this.spit();
      } else {
        if (r < 0.45) { B.breath = { t: 0, tx: P.x + P.sx, ty: P.y + 10 }; Chip.sfx('rumble'); }
        else if (r < 0.8) this.lob(4);
        else this.spit();
      }
    }
  },
  // fireballs in arcs at the bucket
  lob(n) {
    const S = this.S, B = S.boss, P = S.P, src = B.k === 'beast' ? B.parts[2] : B.parts[8];
    for (let i = 0; i < n; i++) { const T = 70 + i * 14, dx = P.x + P.sx + (i - (n - 1) / 2) * 22 - src.x, dy = P.y + 12 - src.y; B.shots.push({ k: 'ball', x: src.x, y: src.y, vx: dx / T, vy: dy / T + 0.05 * T / 2, t: 0, hp: 3 }); }
    Chip.sfx('throw');
  },
  // sparks into the top floors' windows: they catch
  spit() {
    const S = this.S, N = this.floors();
    for (let i = 0; i < 3; i++) { const w = this.winAt(N - 1 - Math.floor(rng(S) * 2), Math.floor(rng(S) * 5)); if (w && w.k !== 'x' && w.fire < 0.5) w.fire = 0.5; }
    Chip.sfx('ignite'); this.pop('FLARE UP!', 120, this.roofY() - 30, 'n', 50);
  },
  // a droplet against the boss: its parts, its fireballs
  hitBossDrop(d) {
    const S = this.S, B = S.boss; if (!B || B.st !== 'fight') return false;
    for (const s of B.shots) if (s.k === 'ball' && Math.abs(d.x - s.x) < 6 && Math.abs(d.y - s.y) < 6) { if (--s.hp <= 0) { s.t = 999; S.steam.push({ x: s.x, y: s.y, t: 0, r: 4 }); this.addScore(50, s.x, s.y + 10, 'x'); Chip.sfx('pssh'); } return true; }
    for (const p of B.parts) {
      if (p.hp <= 0 || Math.hypot(d.x - p.x, d.y - p.y) > p.r + 2) continue;
      if (!this.canHit(p)) { if (S.frame % 4 === 0) S.steam.push({ x: d.x, y: d.y, t: 10, r: 2 }); return true; }
      p.hp--; B.flash = 4; if (S.frame % 3 === 0) { S.steam.push({ x: d.x, y: d.y, t: 0, r: 3 }); Chip.sfx('bosshit'); }
      if (p.hp <= 0) {
        this.burst(p.x, p.y, 1); this.addScore(p.id === 'body' || p.id === 'head' ? 10000 : p.id[0] === 'h' ? 3000 : 1000, p.x, p.y + 10, 'm'); Chip.sfx('douse');
        for (let i = 0; i < 8; i++) S.steam.push({ x: p.x + (rng(S) - 0.5) * 20, y: p.y + (rng(S) - 0.5) * 20, t: -i * 2, r: 5 });
        if (p.id === 'body' || p.id === 'head') { B.st = 'dead'; B.t = 0; B.shots = []; B.sweep = null; B.breath = null; Chip.stop(); Chip.sfx('boom'); S.shake = 30; this.pop('EXTINGUISHED!', 120, this.roofY() + 60, 'x', 140); }
      }
      return true;
    }
    return false;
  },
  drawBoss() {
    const S = this.S, B = S.boss; if (!B) return;
    const f = S.frame, sy = y => this.sy(y), fl = B.flash && (f & 1);
    if (B.k === 'beast') {
      const [hl, hr, body] = B.parts, x = B.x, y = sy(B.cy);
      // the body: a hunched mass of flame with a face, arms of flame reaching to the hands
      if (body.hp > 0) {
        const r = body.r, k = B.st === 'dead' ? Math.max(0, 1 - B.t / 120) : 1;
        SC.flame(x - r - 8, y + r, (r + 8) * 2, r * 2.6 * k, f, 91, 1);
        SC.flame(x - r, y + r - 4, r * 2, r * 2 * k, f + 7, 92, 1);
        if (k > 0.5) { const ey = y - r * 0.3; D.rect(x - 9, ey, 6, 4, fl ? '7' : '0'); D.rect(x + 4, ey, 6, 4, fl ? '7' : '0'); D.rect(x - 7, ey + 1, 2, 2, 'l'); D.rect(x + 6, ey + 1, 2, 2, 'l'); for (let i = 0; i < 5; i++) D.rect(x - 8 + i * 4, y + 4 + (i & 1) * 2, 3, 3, '0'); }
      }
      for (const h of [hl, hr]) {
        if (h.hp <= 0) continue;
        const hx = h.x, hy = sy(h.y);
        for (let i = 1; i < 6; i++) { const q = i / 6; disc(x + (hx - x) * q, y + 6 + (hy - y - 6) * q, 4, (f + i) & 2 ? 'o' : 'n'); }
        disc(hx, hy, h.r, fl ? '7' : 'n'); disc(hx, hy, h.r - 3, 'l'); SC.flame(hx - 7, hy + 2, 14, 16, f, h.id === 'hl' ? 93 : 94, 1);
        if (this.canHit(h)) { D.rect(hx - 8, hy - h.r - 6, 16, 2, '0'); D.rect(hx - 8, hy - h.r - 6, Math.round(16 * h.hp / h.max), 2, 'x'); }
      }
      if (B.sweep && B.sweep.st === 'warn' && (B.sweep.t >> 2) & 1) { const yy = sy(B.sweep.y); D.rect(0, yy - 1, SW, 2, 'p'); D.text('!', 8, yy - 10, 'p'); D.text('!', SW - 14, yy - 10, 'p'); }
      if (B.sweep && B.sweep.st === 'go') { const yy = sy(B.sweep.y); SC.flame(B.sweep.x - 16, yy + 8, 32, 26, f, 95, 1); }
    } else {
      // the mast
      const R = this.roofY();
      D.rect(158, sy(R + 190), 4, sy(R) - sy(R + 190), '9'); for (let yy = R + 10; yy < R + 190; yy += 14) line(158, sy(yy), 166, sy(yy + 7), '9');
      if ((f >> 4) & 1) D.rect(157, sy(R + 194), 6, 4, 'p');
      // the serpent: tail to head; the ember that can be put out now glows white-gold
      for (let i = 7; i >= 0; i--) {
        const p = B.parts[i]; if (p.hp <= 0) { SC.puff(p.x, sy(p.y), 4, '2', 0.4); continue; }
        const can = this.canHit(p), yy = sy(p.y);
        disc(p.x, yy, p.r, can && (f >> 2) & 1 ? 'l' : 'o'); disc(p.x, yy, p.r - 3, can ? '7' : 'n'); SC.flame(p.x - 6, yy + 1, 12, 14, f, 100 + i, 0.9);
        if (can) { D.rect(p.x - 8, yy - p.r - 6, 16, 2, '0'); D.rect(p.x - 8, yy - p.r - 6, Math.round(16 * p.hp / p.max), 2, 'x'); }
      }
      const h = B.parts[8];
      if (h.hp > 0) {
        const hx = h.x, hy = sy(h.y), open = B.breath && B.breath.t > 20;
        disc(hx, hy, h.r, fl ? '7' : 'q'); disc(hx, hy, h.r - 3, 'o'); SC.flame(hx - 10, hy - 4, 20, 22, f, 120, 1);
        D.rect(hx - 6, hy - 4, 4, 3, '0'); D.rect(hx + 3, hy - 4, 4, 3, '0'); D.px(hx - 5, hy - 3, 'l'); D.px(hx + 4, hy - 3, 'l');
        if (open) { D.rect(hx - 5, hy + 2, 11, 5, '0'); D.rect(hx - 3, hy + 3, 7, 3, 'l'); } else D.rect(hx - 5, hy + 3, 11, 2, '0');
        if (B.breath && B.breath.t < 50 && (B.breath.t >> 2) & 1) D.text('!', hx, hy - 26, 'p', { a: 'c' });
        if (this.canHit(h)) { D.rect(hx - 10, hy - h.r - 8, 20, 2, '0'); D.rect(hx - 10, hy - h.r - 8, Math.round(20 * h.hp / h.max), 2, 'x'); }
      }
      // MATCHSTICK: a tall thin man in a black coat and a red top hat, a match in his hand, laughing
      if (B.st !== 'dead') {
        const mx = Math.round(B.mx), my = sy(R) - 6;
        D.rect(mx - 3, my - 22, 7, 16, '1'); D.rect(mx - 4, my - 8, 3, 8, '1'); D.rect(mx + 2, my - 8, 3, 8, '1');
        D.rect(mx - 2, my - 28, 5, 6, 'b'); D.px(mx - 1, my - 26, '0'); D.px(mx + 1, my - 26, '0'); D.rect(mx - 1, my - 24, 3, 1, (f >> 3) & 1 ? '0' : 'q');
        D.rect(mx - 3, my - 34, 7, 6, 'q'); D.rect(mx - 5, my - 29, 11, 1, 'q'); D.rect(mx - 3, my - 31, 7, 1, '1');
        D.rect(mx + 4, my - 20, 6, 1, 'E'); SC.flame(mx + 9, my - 20, 2, 4, f, 130, 1);
        D.text('MATCHSTICK', mx, my + 2, 'q', { a: 'c', sh: false });
      }
    }
    // the shots
    for (const s of B.shots) {
      const x = Math.round(s.x), y = Math.round(sy(s.y));
      if (s.k === 'ball') { disc(x, y, 4, (f >> 1) & 1 ? 'n' : 'o'); disc(x, y, 2, 'l'); D.px(x - 2 - Math.sign(s.vx) * 3, y + 2, 'q'); }
      else if (s.k === 'bomb') { D.rect(x - 1, y - 2, 3, 4, 'i'); D.px(x, y - 3, (f >> 1) & 1 ? 'l' : 'n'); }
      else { disc(x, y, 3, s.t < 8 ? 'l' : s.t < 20 ? 'n' : 'o'); }
    }
    // the boss's strength, under the HUD
    if (B.st === 'fight') { const k = this.bossHp() / this.bossMax(); D.rect(40, PT + 4, 160, 4, '0'); D.rect(40, PT + 4, Math.round(160 * k), 4, 'p'); D.frame(39, PT + 3, 162, 6, '9'); D.text(G.BOSSNAME[B.k], 120, PT + 11, 'n', { a: 'c' }); }
  },
});
})();
