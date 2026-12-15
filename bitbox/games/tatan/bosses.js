/* PETTATATAN! — the two boss fights (loaded after game.js; adds the boss hooks to TatanGame).
   Stage 3, KUROBANE (def.boss 'kuro'): the tengu bailiff circles the cedar grove throwing daruma, swoops at Tsukimi,
   and lands on one of the three perches (def.perches) to rest. A persimmon dropped on him (they hang from the monkey
   bars over the perches, and grow back) takes one of his feathers. 3 hits (+1 a round, up to 7); he swoops only once he has been hit, and rests
   long on the perch (eased 2026-12-12: こあ「3ボスもきつい」).
   Stage 6, the MOCHI KING (def.boss 'king'): he stomps along the floor (the landing of a stomp makes her dizzy if she
   stands on the floor), spits mochi at her, and charges once he is hurt. The great kine hang over the hall (def.kine x);
   each one's rope is tied off with a knot at the top of a vine (the knot fruits, kind 2): touch a knot and its kine
   comes down — if the King is under it, it pounds him. 4 hits (+1 a round, up to 8).
   Both are seeded from S.seed (rng), so a fight replays the same from the same moment. */
(function () {
'use strict';
const { D, rng } = BB;
const G = window.TatanGame, Ph = window.TatanPhys, SPR = window.TatanSprites;
const KY = 6;   // the beam the kine hang from
const KING_W = SPR.king0[0].length * 2, KING_H = SPR.king0.length * 2;

Object.assign(G, {
  bossReset() {
    const S = this.S, def = this.def(), r = S.round || 1;
    const keep = S.boss && S.boss.k === def.boss ? S.boss.hp : null;   // a miss does not heal him
    if (def.boss === 'kuro') {
      const max = Math.min(7, 2 + r);
      S.boss = { k: 'kuro', hp: keep != null ? keep : max, max, st: 'enter', t: 0, x: 340, y: 20, dir: -1, ph: 0, swoops: 0, perch: -1, thrown: 0, flash: 0 };
    } else if (def.boss === 'king') {
      const max = Math.min(8, 3 + r);
      S.boss = { k: 'king', hp: keep != null ? keep : max, max, st: 'enter', t: 0, x: 160, y: -10, vy: 0, dir: -1, act: 0, flash: 0 };
      S.kine = (def.kine || []).map(x => ({ x, y: KY, st: 'up', t: 0, vy: 0 }));
      S.blobs = [];
    }
  },
  bossStep() {
    const S = this.S, B = S.boss; if (!B || S.mode !== 'play') return;
    B.t++; if (B.flash > 0) B.flash--;
    if (B.k === 'kuro') this.kuroStep(B); else this.kingStep(B);
    if (S.mode !== 'play') return;
    // her touch: deadly unless he is reeling or going down
    const P = S.P, hb = this.bossBox(B);
    if (hb && !P.inv && Math.abs(Ph.wdx(P.x, hb.x)) < hb.w && P.y > hb.y0 && P.y - K_BODY < hb.y1) {
      // the Mochi King only bumps her away while he plods or spits; his charge and his hop are the deadly moves
      if (B.k === 'king' && (B.st === 'walk' || B.st === 'spit' || B.st === 'hopPrep' || B.st === 'crouch')) this.bump(P, B);
      else this.die();
    }
  },
  bump(P, B) {
    const d = Ph.wdx(P.x, B.x) < 0 ? -1 : 1;
    P.st = 'air'; P.airT = 0; P.vine = -1; P.vine2 = -1; P.bar = -1; P.sw = -1; P.vy = -3; P.vx = d * 2.2; P.inv = 50; P.hop = true; this.S.shake = 6; Chip.sfx('bonk'); this.dust(P.x, P.y, 3);
  },
  bossBox(B) {
    if (B.st === 'hit' || B.st === 'down' || B.st === 'enter' || B.st === 'dizzy' || B.st === 'gone') return null;
    if (B.k === 'kuro') return { x: B.x, w: 13, y0: B.y - 40, y1: B.y - 4 };
    return { x: B.x, w: KING_W / 2 - 6, y0: B.y - KING_H + 8, y1: B.y };
  },
  bossSpd() { const S = this.S, B = S.boss; return (S.gm === 'easy' ? 0.8 : 1) * (1 + (S.round - 1) * 0.12) * (B.hp <= Math.ceil(B.max / 2) ? 1.12 : 1) * BB.rk(S, 0.06); },

  /* ---------------- KUROBANE ---------------- */
  kuroStep(B) {
    const S = this.S, P = S.P, def = this.def(), sp = this.bossSpd();
    if (B.st === 'enter') { B.x += (160 - B.x) * 0.04; B.y += (40 - B.y) * 0.04; if (B.t === 1) Chip.sfx('warn'); if (B.t > 100) { B.st = 'fly'; B.t = 0; B.ph = 0; } return; }
    if (B.st === 'down') { B.vy = Math.min(4, B.vy + 0.15); B.y += B.vy; B.x += B.dir * 0.6; if (B.t % 8 === 0) this.leafs(B.x, B.y - 20, 2); if (B.t > 150) this.bossBeaten(); return; }
    if (B.st === 'hit') { B.y -= 0.4; if (B.t > 70) { B.st = 'fly'; B.t = 0; B.swoops = 0; } return; }
    if (B.st === 'dizzy') { if (B.t > 140) { B.st = 'fly'; B.t = 0; B.swoops = 0; } return; }
    if (B.st === 'fly') {
      // a wide figure of eight over the grove; a daruma now and then
      B.ph += 0.011 * sp; const nx = 160 + Math.sin(B.ph) * 118, ny = 36 + Math.sin(B.ph * 2) * 12;
      B.dir = nx < B.x ? -1 : 1; B.x = nx; B.y = ny;
      if (B.t % Math.round(130 / sp) === 80) this.kuroThrow(B);
      if (B.t > 160 + (B.swoops ? 0 : 30)) { if (B.swoops < (B.hp < B.max ? 1 : 0)) { B.st = 'aim'; B.t = 0; } else { B.st = 'toPerch'; B.t = 0; B.perch = this.kuroPerch(); B.fx = B.x; B.fy = B.y; } }
      return;
    }
    if (B.st === 'aim') {   // he stops and glares, then dives at where she was
      if (B.t === 1) Chip.sfx('warn');
      if (B.t > 50) { B.st = 'swoop'; B.t = 0; const tx = P.x, ty = P.y - 8, d = Math.hypot(tx - B.x, ty - B.y) || 1; B.vx = (tx - B.x) / d * 2.5 * sp; B.vy = (ty - B.y) / d * 2.5 * sp; B.dir = B.vx < 0 ? -1 : 1; Chip.sfx('fan'); }
      return;
    }
    if (B.st === 'swoop') {
      B.x += B.vx; B.y += B.vy;
      if (B.y > 196 || B.t > 70 || B.x < 10 || B.x > 310) { B.st = 'rise'; B.t = 0; B.swoops++; }
      return;
    }
    if (B.st === 'rise') { B.y += (36 - B.y) * 0.05; B.x += (160 - B.x) * 0.01; if (B.t > 70) { B.st = 'fly'; B.t = 0; B.ph = Math.asin(Math.max(-1, Math.min(1, (B.x - 160) / 118))); } return; }
    if (B.st === 'toPerch') {
      const pp = def.perches[B.perch], k = Math.min(1, B.t / 70), e = k * k * (3 - 2 * k);
      B.x = B.fx + (pp[0] - B.fx) * e; B.y = B.fy + (pp[1] - B.fy) * e - Math.sin(k * Math.PI) * 20; B.dir = pp[0] < B.fx ? -1 : 1;
      if (k >= 1) { B.st = 'rest'; B.t = 0; B.thrown = 0; Chip.sfx('land'); }
      return;
    }
    if (B.st === 'rest') {   // catching his breath on the perch: this is the moment for the persimmon over him
      B.dir = P.x < B.x ? -1 : 1;
      if (B.t > Math.round(300 / sp)) { B.st = 'fly'; B.t = 0; B.swoops = 0; B.ph = Math.asin(Math.max(-1, Math.min(1, (B.x - 160) / 118))); B.y -= 2; }
    }
  },
  kuroPerch() {   // a perch away from Tsukimi (never the one she stands on), seeded
    const S = this.S, ps = this.def().perches, P = S.P;
    const ok = ps.map((p, i) => i).filter(i => Math.abs(ps[i][0] - P.x) > 40 && i !== S.boss.perch);
    const list = ok.length ? ok : ps.map((p, i) => i);
    return list[Math.floor(rng(S) * list.length)];
  },
  kuroThrow(B) {
    const S = this.S, P = S.P; Chip.sfx('throw');
    S.dar.push({ x: B.x, y: B.y - 16, vx: P.x < B.x ? -1 : 1, vy: -1.2, spd: 0.8 * Math.min(1.3, this.bossSpd()), st: 'air', rot: 0, t: 0, wt: 0, boss: 1 });
  },

  /* ---------------- the MOCHI KING ---------------- */
  kingStep(B) {
    const S = this.S, P = S.P, L = this.L, sp = this.bossSpd();
    this.stepKine(B); this.stepBlobs();
    if (B.st === 'enter') { B.vy = Math.min(6, B.vy + 0.25); B.y += B.vy; if (B.y >= 200) { B.y = 200; this.quake(); B.st = 'walk'; B.t = 0; } return; }
    if (B.st === 'down') { if (B.t === 1) { Chip.stop(); Chip.sfx('die'); } if (B.t % 10 === 0) this.puff(B.x + (rng(S) - 0.5) * 50, B.y - 20); if (B.t > 170) this.bossBeaten(); return; }
    if (B.st === 'hit') { if (B.t > 70) { B.st = 'walk'; B.t = 0; } return; }
    if (B.st === 'dizzy') { if (B.t > 120) { B.st = 'walk'; B.t = 0; } return; }
    if (B.st === 'walk') {
      B.x += B.dir * 0.5 * sp; if (B.x < 44) { B.x = 44; B.dir = 1; } if (B.x > 276) { B.x = 276; B.dir = -1; }
      if (B.t > Math.round(190 / sp)) {
        B.t = 0; B.act++;
        const low = P.y > 150, hurt = B.hp <= Math.ceil(B.max / 2);
        B.st = hurt && B.act % 3 === 0 ? 'crouch' : low && B.act % 2 === 0 ? 'hopPrep' : 'spit';
        if (B.st === 'crouch') B.dir = P.x < B.x ? -1 : 1;
      }
      return;
    }
    if (B.st === 'spit') {   // three gobs of mochi lobbed at her, a beat apart
      B.dir = P.x < B.x ? -1 : 1;
      if (B.t === 20 || B.t === 40 || (B.t === 60 && B.hp <= Math.ceil(B.max / 2))) {
        const x0 = B.x + B.dir * 18, y0 = B.y - KING_H + 18, tf = 46, tx = P.x + (B.t - 40) * 0.6, ty = P.y - 6;
        S.blobs.push({ x: x0, y: y0, vx: (tx - x0) / tf, vy: (ty - y0 - 0.5 * 0.16 * tf * tf) / tf, st: 'fly', t: 0 }); Chip.sfx('throw');
      }
      if (B.t > 80) { B.st = 'walk'; B.t = 0; }
      return;
    }
    if (B.st === 'hopPrep') { if (B.t > 24) { B.st = 'hop'; B.t = 0; B.vy = -4.4; B.dir = P.x < B.x ? -1 : 1; Chip.sfx('jump'); } return; }
    if (B.st === 'hop') {
      B.vy += 0.18; B.y += B.vy; B.x = Math.max(44, Math.min(276, B.x + B.dir * 1.1 * sp));
      if (B.y >= 200 && B.vy > 0) { B.y = 200; this.quake(); B.st = 'walk'; B.t = 0; }
      return;
    }
    if (B.st === 'crouch') { if (B.t === 1) Chip.sfx('warn'); if (B.t > 48) { B.st = 'charge'; B.t = 0; } return; }
    if (B.st === 'charge') {
      B.x += B.dir * 2.1 * sp; if (B.t % 6 === 0) this.dust(B.x - B.dir * 26, B.y, 3);
      if (B.x < 44 || B.x > 276) { B.x = Math.max(44, Math.min(276, B.x)); this.quake(); B.st = 'dizzy'; B.t = 40; B.dir = -B.dir; }
    }
  },
  quake() {
    const S = this.S, P = S.P; S.shake = 16; Chip.sfx('bonk');
    for (let i = 0; i < 6; i++) this.dust(S.boss.x + (i - 2.5) * 10, 200, 2);
    if (P.st === 'ground' && !P.inv) { P.dizzy = 30; P.vx = 0; }
  },
  bossKnot(i) {   // a knot untied: its kine comes down
    const S = this.S, k = S.kine && S.kine[i]; if (!k || k.st !== 'up') return;
    k.st = 'fall'; k.t = 0; k.vy = 0; k.hit = 0; Chip.sfx('let');
  },
  stepKine(B) {
    const S = this.S;
    for (const k of S.kine) {
      k.t++;
      if (k.st === 'fall') {
        k.vy = Math.min(7, k.vy + 0.35); k.y += k.vy;
        // the head is 20px tall; it pounds the King when it reaches his top while he is under it
        if (!k.hit && B.st !== 'down' && B.st !== 'hit' && B.st !== 'enter' && Math.abs(k.x - B.x) < KING_W / 2 - 2 && k.y + 20 >= B.y - KING_H + 10) { k.hit = 1; this.kingHit(B, k); }
        if (k.y + 20 >= 200) { k.y = 180; k.st = 'down'; k.t = 0; S.shake = Math.max(S.shake || 0, 8); Chip.sfx('bonk'); this.dust(k.x, 200, 5); }
      } else if (k.st === 'down') { if (k.t > 50) { k.st = 'haul'; k.t = 0; } }
      else if (k.st === 'haul') { k.y -= 2; if (k.y <= KY) { k.y = KY; k.st = 'up'; } }
    }
  },
  kingHit(B, k) {
    const S = this.S; B.hp--; B.flash = 40; S.shake = 18; Chip.sfx('kick');
    this.addScore(3000, B.x, B.y - KING_H, 'm'); this.sparkle(B.x, B.y - KING_H / 2, 12);
    S.pops.push({ x: B.x, y: B.y - KING_H - 10, t: 60, n: 'PETTAN!', c: 'm' });
    if (B.hp <= 0) { B.st = 'down'; B.t = 0; } else { B.st = 'hit'; B.t = 0; }
  },
  stepBlobs() {
    const S = this.S, L = this.L, P = S.P;
    for (const b of S.blobs) {
      b.t++;
      if (b.st === 'fly') {
        const y0 = b.y; b.vy = Math.min(5, b.vy + 0.16); b.x += b.vx; b.y += b.vy;
        if (b.vy > 0) for (let r = Math.floor(y0 / 8) + 1; r * 8 <= b.y; r++) if (Ph.support(L, b.x, r * 8)) { b.y = r * 8; b.st = 'splat'; b.t = 0; Chip.sfx('splat'); break; }
        if (b.y > 230 || b.x < -10 || b.x > 330) b.st = 'gone';
        if (b.st === 'fly' && !P.inv && S.mode === 'play' && Math.abs(Ph.wdx(b.x, P.x)) < 6 && Math.abs(b.y - (P.y - 7)) < 9) { this.die(); return; }
      } else if (b.st === 'splat' && b.t > 90) b.st = 'gone';
    }
    S.blobs = S.blobs.filter(b => b.st !== 'gone');
  },

  /* ---------------- shared ---------------- */
  // a falling fruit that reaches Kurobane takes a feather (any moment he is not already reeling)
  bossFruit(f, y0) {
    const S = this.S, B = S.boss; if (!B || B.k !== 'kuro') return;
    if (B.st === 'hit' || B.st === 'down' || B.st === 'enter') return;
    if (Math.abs(f.x - B.x) < 22 && f.y > B.y - 44 && y0 - 8 < B.y) {
      f.st = 'gone'; f.t = 0; this.splat(f.x, f.y, f.kind); this.fruitScore(f);
      B.hp--; B.flash = 40; S.shake = 10; Chip.sfx('kick'); this.leafs(B.x, B.y - 24, 8);
      if (B.hp <= 0) { B.st = 'down'; B.t = 0; B.vy = -2; Chip.stop(); Chip.sfx('die'); } else { B.st = 'hit'; B.t = 0; }
    }
  },
  // the fan's gust: Kurobane reels (no feather), the King is only slowed if he is charging
  bossGust(g) {
    const S = this.S, B = S.boss; if (!B) return;
    const gx0 = g.dir > 0 ? g.x + 2 : g.x - 46, gx1 = gx0 + 44, hb = this.bossBox(B); if (!hb) return;
    if (B.x + hb.w > gx0 && B.x - hb.w < gx1 && g.y > hb.y0 - 4 && g.y - 22 < hb.y1) {
      if (B.k === 'kuro') { B.st = 'dizzy'; B.t = 0; if (B.y < 60) B.y += 0; Chip.sfx('stun'); this.sparkle(B.x, B.y - 30, 5); }
      else if (B.st === 'charge') { B.st = 'dizzy'; B.t = 0; Chip.sfx('stun'); }
    }
  },
  bossBeaten() {
    const S = this.S; if (S.mode !== 'play') return;
    S.boss.st = 'gone'; S.dar.forEach(d => { d.st = 'kicked'; d.vy = -3; d.vx = (d.x < 160 ? -1 : 1); });
    if (S.blobs) S.blobs = [];
    S.bonus = Math.max(0, (this.def().bonus || 10000) - Math.floor((S.frame - (S.stageF || 0)) / 60) * 50);
    S.mode = 'clear'; S.t = 0; Chip.stop(); Chip.sfx('moon');
  },
  bossDraw() {
    const S = this.S, B = S.boss; if (!B) return;
    if (B.k === 'king') {
      // the beam, the ropes, the great kine; the ropes run up from each knot over the beam
      D.rect(0, 0, 320, KY - 2, '1'); D.rect(0, KY - 3, 320, 2, 'E');
      S.kine.forEach((k, i) => {
        const kn = S.fr[i], kx = kn ? kn.x : k.x;
        if (k.st !== 'fall') { D.rect(k.x, 0, 1, Math.max(0, k.y), 'F'); D.rect(Math.min(kx, k.x), 2, Math.abs(kx - k.x) + 1, 1, 'F'); if (kn && kn.st === 'hang') D.rect(kx, 2, 1, kn.y - 6, 'F'); }
        D.rect(k.x - 1, k.y - 14, 3, 14, 'c'); D.spr('kine', k.x - 20, k.y, { s: 2 });
      });
      for (const b of S.blobs) { if (b.st === 'fly') { D.rect(b.x - 3, b.y - 3, 6, 6, '7'); D.rect(b.x - 2, b.y - 4, 4, 1, '7'); D.px(b.x - 1, b.y - 2, 'D'); } else { const a = b.t > 60 && (b.t & 4); if (!a) { D.rect(b.x - 5, b.y - 2, 10, 2, '7'); D.rect(b.x - 3, b.y - 3, 6, 1, 'D'); } } }
      if (B.st === 'gone') return;
      if (B.flash && (S.frame & 2)) return;
      const sq = B.st === 'hit' ? 6 : B.st === 'down' ? Math.min(40, B.t / 3) : B.st === 'crouch' || B.st === 'hopPrep' ? 4 : 0;
      const nm = 'king' + ((S.frame >> 4) & 1);
      const g = D.g; g.save(); g.translate(B.x, B.y); g.scale(1 + sq / 60, 1 - sq / 64); D.spr(nm, -KING_W / 2, -KING_H, { s: 2, flip: B.dir > 0 }); g.restore();
      if (B.st === 'dizzy' || B.st === 'hit') D.spr('stars', B.x - 4, B.y - KING_H - 6 - ((S.frame >> 3) & 1));
      return;
    }
    if (B.st === 'gone') return;
    if (B.flash && (S.frame & 2)) return;
    let nm = B.st === 'rest' ? 'tg_idle' + ((S.frame >> 4) & 1) : B.st === 'aim' || B.st === 'hit' || B.st === 'down' ? 'tg_angry' : 'tg_fly' + ((S.frame >> 3) & 1);
    if (B.st === 'rest' && B.t >= 80 && B.t < 100) nm = 'tg_throw';
    let x = B.x - 24, y = B.y - 48;
    if (B.st === 'aim') x += (S.frame & 2) ? 1 : -1;
    D.spr(nm, x, y, { s: 2, flip: B.dir > 0, rot: B.st === 'down' ? B.t * 0.08 : 0 });
    if (B.st === 'dizzy') D.spr('stars', B.x - 4, B.y - 52 - ((S.frame >> 3) & 1));
    if (B.st === 'aim' && (S.frame & 4)) D.text('!', B.x, B.y - 60, 'p', { a: 'c' });
  },
});
const K_BODY = Ph.K.BODY;
})();
