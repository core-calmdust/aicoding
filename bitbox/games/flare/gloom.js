/* FLARE DIVE — the last boss, THE GLOOM (end of stage 5, THE MAW). claude/bitbox-flare-spec.md §5.
   The dark that swallowed the Heartlight: a living cloud of black with two pale eyes, the stolen light a small ember
   caught in its middle. It drifts after Flint and shuns light — while any light but GLIM's falls on it, it smoulders
   away; a flare thrown into it burns it hard. The four lanterns of its lair are the weapon: light them, and stand
   where it must come into their light to reach you. It knows: every so often it draws in a breath (the warning: the
   dark streams into it) and blows every lantern and flare near it out. Under half, it is quicker, breathes more often
   and sheds shades. Beaten, it shrinks to nothing and the Heartlight bursts free; its floor gives way to the beacon.
   S.boss holds it (plain JSON). bosses.js handles GRIMWEB; this file takes over when the stage's boss is 'gloom'. */
(function () {
'use strict';
const G = window.FlareGame, { D } = BB, Ph = window.FlarePhys, T = Ph.T, TS = 8, FH = 292;
const ARENA_IN = 230, HP = 24;
const OLD = {};
for (const k of ['bossReset', 'bossCam', 'bossStep', 'bossHit', 'bossLights', 'bossDraw', 'bossEyes']) OLD[k] = G[k];
const mine = g => g.def().boss === 'gloom' && g.L.arena;

const GL = {
  bossReset() {
    const S = this.S, A = this.L.arena;
    S.boss = { kind: 'gloom', on: 0, hp: HP, max: HP, x: 120, y: A.y - 150, vx: 0, vy: 0, st: 'wait', t: 0, inv: 0, lock: 0, dead: 0, next: 360, sh: 0, burn: 0 };
  },
  bossCam() {
    const S = this.S; if (!S.boss) GL.bossReset.call(this);
    const B = S.boss, A = this.L.arena, lockY = A.y + 16 - FH;
    if (B.dead === 2) return;
    if (S.P.y > A.y - ARENA_IN || B.lock) { B.lock = 1; if (S.cam > lockY) S.cam = lockY; }
    if (S.cam >= lockY - 1) S.cam = lockY;
  },
  // how big it is: it shrinks as it burns away
  rad(B) { return Math.round(16 + 20 * Math.max(0, B.hp) / B.max); },
  bossStep(lights) {
    const S = this.S; if (!S.boss) GL.bossReset.call(this);
    const B = S.boss, A = this.L.arena, P = S.P, hard = B.hp <= B.max / 2, R = GL.rad(B);
    B.t++; if (B.inv > 0) B.inv--;
    if (B.st === 'wait') {
      B.x = 120 + Math.sin(B.t / 70) * 50; B.y = A.y - 150 + Math.sin(B.t / 40) * 6;
      if (P.gnd && P.y >= A.y - 60 && B.lock) { B.st = 'rise'; B.t = 0; B.on = 1; Chip.stop(); Chip.sfx('roar'); S.shake = 40; S.pops.push({ x: 120, y: A.y - 200, t: 140, n: 'THE GLOOM!', c: 'w' }); }
      return;
    }
    if (B.st === 'rise') { if (B.t === 70) Chip.play('boss2'); if (B.t > 80) { B.st = 'drift'; B.t = 0; } return; }
    if (B.st === 'dying') {
      B.hp = 0;
      if (B.t % 5 === 0) { Chip.sfx('banish'); for (let i = 0; i < 6; i++) { const a = i + B.t; S.fx.push({ k: 'wisp', x: B.x + Math.cos(a) * 20, y: B.y + Math.sin(a) * 16, vx: Math.cos(a) * 0.8, vy: Math.sin(a) * 0.8 - 0.3, t: 30 }); } }
      if (B.t === 150) {
        Chip.sfx('boom'); S.shake = 24;
        const r = A.r + 1; for (const rr of [r, r + 1]) for (let c = 2; c < 28; c++) { const i = rr * this.L.W + c; if (this.L.g[i] !== T.E) this.remove(i); }
        for (let i = 0; i < 30; i++) S.fx.push({ k: 'rock', x: 20 + (i * 37) % 200, y: A.y + 2, vx: ((i % 7) - 3) * 0.3, vy: -1.5 - (i % 4) * 0.5, t: 50, c: i % 2 ? '2' : '1' });
        // the Heartlight falls ahead of him to its brazier
        B.dead = 2; Chip.play(this.def().music);
      }
      return;
    }
    if (B.dead) return;
    // light on it: it smoulders (and tries to get out of it)
    let lit = null;
    for (const l of lights) { if (l.k === 'glim' || l.k === 'gloom') continue; const d = Math.hypot(l.x - B.x, l.y - B.y); if (d < l.r * 0.85 + R * 0.6) { lit = l; break; } }
    if (lit) {
      B.burn++; if (B.burn % 45 === 0) GL.bossHit.call(this, 'light');
      if (B.burn % 8 === 0) S.fx.push({ k: 'wisp', x: B.x + Math.sin(B.burn) * R * 0.7, y: B.y - R * 0.5, vx: 0, vy: -0.6, t: 26 });
      const dx = B.x - lit.x, dy = B.y - lit.y, d = Math.hypot(dx, dy) || 1; B.vx += dx / d * 0.08; B.vy += dy / d * 0.08;
    } else B.burn = 0;
    const sp = hard ? 0.75 : 0.5;
    if (B.st === 'drift') {
      // after Flint: hover above and to the side of him, sweep down at him now and then
      const tx = P.x + Math.sin(B.t / 50) * 40, ty = Math.min(A.y - R - 6, P.y - 36 + Math.sin(B.t / 23) * 10);
      const dx = tx - B.x, dy = ty - B.y, d = Math.hypot(dx, dy) || 1;
      B.vx += dx / d * 0.05; B.vy += dy / d * 0.05;
      B.next--;
      if (B.next <= 0) { B.st = 'inhale'; B.t = 0; Chip.sfx('stir'); }
      else if (B.t > (hard ? 150 : 240) && Math.abs(P.x - B.x) < 70) { B.st = 'swoop'; B.t = 0; Chip.sfx('flutter'); }
      if (hard && B.t % 260 === 130 && S.en.filter(e => e.type === 'shade' && e.st !== 'dead').length < 2) {
        const e = this.mkFoe({ type: 'shade', x: B.x, y: B.y, c: 0, r: 0 }, 2000 + S.frame); e.st = 'seep'; e.hunt = 1; S.en.push(e); Chip.sfx('hiss');
      }
    } else if (B.st === 'swoop') {
      // a fast dive through where he stands, then back up
      if (B.t < 20) { B.vy -= 0.08; } else if (B.t < 50) { const dx = P.x - B.x, dy = P.y - 8 - B.y, d = Math.hypot(dx, dy) || 1; B.vx += dx / d * 0.35; B.vy += dy / d * 0.35; }
      if (B.t > 80) { B.st = 'drift'; B.t = 0; }
    } else if (B.st === 'inhale') {
      // the warning: the dark streams in, it swells; then it blows every light near it out
      B.vx *= 0.8; B.vy *= 0.8;
      if (B.t % 2 === 0) { const a = B.t * 0.9, r = 70; S.fx.push({ k: 'wisp', x: B.x + Math.cos(a) * r, y: B.y + Math.sin(a) * r * 0.7, vx: -Math.cos(a) * 2.2, vy: -Math.sin(a) * 1.6, t: 28 }); }
      if (B.t > (hard ? 50 : 70)) { B.st = 'gust'; B.t = 0; GL.gust.call(this); }
    } else if (B.st === 'gust') {
      if (B.t > 40) { B.st = 'drift'; B.t = 0; B.next = (hard ? 300 : 420) + (S.frame % 60); }
    }
    const v = Math.hypot(B.vx, B.vy), top = B.st === 'swoop' && B.t >= 20 ? 3 : sp * (lit ? 1.8 : 1);
    if (v > top) { B.vx *= top / v; B.vy *= top / v; }
    B.vx *= 0.97; B.vy *= 0.97;
    B.x = Math.max(20 + R * 0.5, Math.min(220 - R * 0.5, B.x + B.vx)); B.y = Math.max(A.y - 260, Math.min(A.y - R * 0.6, B.y + B.vy));
    // touching it hurts
    if (S.mode === 'play' && !P.inv && Math.hypot(P.x - B.x, P.y - 7 - B.y) < R * 0.75 + 4) { this.hurt(1); P.vy = -2.6; P.gnd = false; this.shove(P.x < B.x ? -8 : 8); }
    // flares thrown into it
    for (const f of S.fl) {
      if (f.st === 'dead' || f.hitBoss) continue;
      if (Math.hypot(f.x - B.x, f.y - 4 - B.y) < R * 0.8) {
        f.hitBoss = 1; f.st = 'dead'; f.t = 0;
        // in the dark it swallows a flare almost whole; with a light on it, the flare bites deep
        if (B.burn > 0) GL.bossHit.call(this, 'flare');
        else { GL.bossHit.call(this, 'swallow'); if (!B.told || S.frame - B.told > 300) { B.told = S.frame; S.pops.push({ x: B.x, y: B.y - R - 16, t: 70, n: 'SWALLOWED! LIGHT IT UP!', c: 'w' }); } }
      }
    }
  },
  // its breath: the lanterns of the lair and the flares near it go out
  gust() {
    const S = this.S, B = S.boss, L = this.L;
    Chip.sfx('roar'); S.shake = 16;
    L.things.forEach((t, i) => { if (t.k === 'lantern' && S.lit[i] && !t.pre && Math.abs(t.y - B.y) < 220) { S.lit[i] = 0; S.litN = Math.max(0, S.litN - 1); for (let k = 0; k < 6; k++) S.fx.push({ k: 'smoke', x: t.x + k - 3, y: t.y - 10, vx: (t.x < B.x ? -0.4 : 0.4), vy: -0.3, t: 30 }); } });
    for (const f of S.fl) if (f.st !== 'dead' && Math.hypot(f.x - B.x, f.y - B.y) < 160) { f.st = 'dead'; f.t = 0; }
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; S.fx.push({ k: 'wisp', x: B.x, y: B.y, vx: Math.cos(a) * 2.6, vy: Math.sin(a) * 2, t: 30 }); }
    S.pops.push({ x: B.x, y: B.y - 50, t: 60, n: 'WHOOSH!', c: 'w' });
  },
  bossHit(how) {
    const S = this.S, B = S.boss; if (B.dead || (how !== 'light' && B.inv > 0)) return;
    B.hp -= how === 'flare' ? 1 : how === 'swallow' ? 0.25 : 0.5; if (how !== 'light') { B.inv = 20; S.shake = how === 'flare' ? 6 : 2; }
    Chip.sfx(how === 'flare' ? 'burn' : 'hiss');
    if (how !== 'swallow') this.addScore(how === 'flare' ? 500 : 200, B.x, B.y - GL.rad(B) - 10, how === 'flare' ? 'n' : 'w');
    this.sparkle(B.x, B.y, how === 'flare' ? 12 : 4);
    if (B.hp <= 0) { B.st = 'dying'; B.t = 0; B.dead = 1; Chip.stop(); Chip.sfx('roar'); this.addScore(50000, B.x, B.y - 50, 'l'); S.pops.push({ x: 120, y: B.y - 70, t: 160, n: 'THE HEARTLIGHT IS FREE!', c: 'l' }); for (const e of S.en) if (e.type === 'shade' && e.st !== 'dead') this.kill(e, 'light'); }
  },
  bossLights(out) {
    const S = this.S, B = S.boss; if (!B || B.dead === 2) return;
    // the Heartlight inside it: a small glow, a blaze when it bursts free
    const r = B.st === 'dying' ? 14 + B.t * 0.8 : 9 + ((S.frame >> 3) & 1);
    out.push({ x: B.x, y: B.y, r: Math.round(Math.min(110, r)), k: B.st === 'dying' ? 'fire' : 'gloom' });
  },
  bossDraw() {
    const S = this.S, B = S.boss; if (!B || B.dead === 2) return;
    // its body is drawn over the dark (bossEyes): it is darker than dark, edged in violet where light falls on it
  },
  bossEyes() {
    const S = this.S, B = S.boss; if (!B || B.dead === 2) return;
    const f = S.frame, R = B.st === 'dying' ? Math.max(0, GL.rad(B) * (1 - B.t / 150)) : GL.rad(B), swell = B.st === 'inhale' ? Math.min(8, B.t / 6) : 0;
    const x = Math.round(B.x), y = Math.round(B.y), rr = R + swell;
    if (rr > 1) {
      // the cloud: lumps that boil round its rim, a violet edge, black within
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + f / 60 * (i & 1 ? 1 : -1), d = rr * 0.55, lr = rr * 0.55 + Math.sin(f / 9 + i * 2) * 2; ell(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, lr + 1, lr * 0.85 + 1, 'H'); }
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + f / 60 * (i & 1 ? 1 : -1), d = rr * 0.55, lr = rr * 0.55 + Math.sin(f / 9 + i * 2) * 2; ell(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, lr, lr * 0.85, B.inv && (B.inv >> 1) & 1 ? 'v' : 'I'); }
      ell(x, y, rr * 0.8, rr * 0.7, '0');
      // tendrils trailing below
      for (let i = 0; i < 5; i++) { const tx = x - rr * 0.6 + i * rr * 0.3, len = 6 + ((f / 4 + i * 3) % 8); for (let k = 0; k < len; k++) D.px(Math.round(tx + Math.sin((f + k * 4 + i * 9) / 7) * 2), y + rr * 0.6 + k, k < len / 2 ? 'I' : 'H'); }
    }
    // the stolen Heartlight in its middle
    const pulse = (f >> 3) & 1, hr = B.st === 'dying' ? 3 + B.t / 25 : 2 + pulse;
    ell(x, y + 2, hr + 1, hr + 1, 'n'); ell(x, y + 2, hr, hr, 'l'); D.px(x, y + 1, '7');
    // the eyes (shut while it breathes in, wide in a swoop)
    if (B.st !== 'dying' && rr > 6) {
      const ey = y - Math.round(rr * 0.3), ex = Math.round(rr * 0.35), open = B.st === 'inhale' ? 0 : B.st === 'swoop' ? 2 : 1;
      if (open === 0) { D.rect(x - ex - 3, ey, 5, 1, '6'); D.rect(x + ex - 2, ey, 5, 1, '6'); }
      else { D.rect(x - ex - 3, ey - open, 5, 1 + open * 2, '6'); D.rect(x + ex - 2, ey - open, 5, 1 + open * 2, '6'); D.px(x - ex - 1, ey, '7'); D.px(x + ex, ey, '7'); }
    }
  },
};
for (const k of Object.keys(OLD)) G[k] = function (...a) { return mine(this) ? GL[k].apply(this, a) : OLD[k].apply(this, a); };
function ell(cx, cy, rx, ry, c) { if (rx < 0.5 || ry < 0.5) return; cx = Math.round(cx); cy = Math.round(cy); for (let y = -Math.round(ry); y <= Math.round(ry); y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry)))); D.rect(cx - w, cy + y, w * 2 + 1, 1, c); } }
})();
