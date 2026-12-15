/* FLARE DIVE — the bosses. claude/bitbox-flare-spec.md §5.
   GRIMWEB (end of stage 3): a great cave spider living in the dark roof of its lair. Only its eight red eyes show
   until a light falls on it. It walks the roof to hang over Flint, shivers its thread (the warning), drops to the floor
   and bites, then hauls itself back up. On the floor it can be stomped and burned: jump off a ledge and drop flares on
   its back. From the roof it spits balls of silk. 10 hits; under half it is quicker and spits more.
   Everything lives in S.boss (plain JSON). The arena is the stage's '@' mark: its floor is at L.arena.y. */
(function () {
'use strict';
const G = window.FlareGame, { D } = BB, Ph = window.FlarePhys, T = Ph.T, TS = 8, FH = 292;
const ARENA_IN = 200;   // the view locks on the lair once Flint is this far above its floor

function bossOn(G) { return G.def().boss === 'grimweb' && G.L.arena; }
Object.assign(G, {
  bossReset() {
    const S = this.S, A = this.L.arena;
    S.boss = { kind: 'grimweb', on: 0, hp: 10, max: 10, x: 120, y: A.y - 132, st: 'wait', t: 0, inv: 0, top: A.y - 132, balls: [], lock: 0, dead: 0 };
  },
  bossCam() {
    const S = this.S; if (!bossOn(this)) return;
    if (!S.boss) this.bossReset();
    const B = S.boss, A = this.L.arena, lockY = A.y + 16 - FH;
    if (B.dead === 2) return;
    if (S.P.y > A.y - ARENA_IN || B.lock) { B.lock = 1; if (S.cam > lockY) S.cam = lockY; }
    if (S.cam >= lockY - 1) S.cam = lockY;
  },
  bossStep(lights) {
    const S = this.S; if (!bossOn(this)) return;
    if (!S.boss) this.bossReset();
    const B = S.boss, A = this.L.arena, P = S.P, hard = B.hp <= B.max / 2;
    B.t++; if (B.inv > 0) B.inv--;
    const floorY = A.y - 6;     // the body's bottom when it bites
    // the fight starts when Flint lands in the lair
    if (B.st === 'wait') {
      B.x = 120 + Math.sin(B.t / 60) * 40;
      if (P.gnd && P.y >= A.y - 60 && B.lock) { B.st = 'roar'; B.t = 0; B.on = 1; Chip.stop(); Chip.sfx('roar'); S.shake = 30; S.pops.push({ x: 120, y: A.y - 150, t: 120, n: 'GRIMWEB!', c: 'p' }); }
      return;
    }
    if (B.st === 'roar') { if (B.t === 60) Chip.play('boss1'); if (B.t > 70) { B.st = 'walk'; B.t = 0; } return; }
    if (B.st === 'dying') {
      B.y += Math.min(3, B.t * 0.05); B.x += Math.sin(B.t) * 1.5;
      if (B.t % 6 === 0) { Chip.sfx('burn'); for (let i = 0; i < 4; i++) S.fx.push({ k: 'ember', x: B.x + (i - 2) * 8, y: B.y - 10 + (B.t % 12), vx: (i - 1.5) * 0.4, vy: -0.8, t: 30 }); }
      if (B.t === 100) {
        Chip.sfx('boom'); S.shake = 20;
        // the lair's floor gives way: down to the beacon
        const r = A.r + 1; for (const rr of [r, r + 1]) for (let c = 2; c < 28; c++) { const i = rr * this.L.W + c; if (this.L.g[i] !== T.E) this.remove(i); }
        for (let i = 0; i < 30; i++) S.fx.push({ k: 'rock', x: 20 + (i * 37) % 200, y: A.y + 2, vx: ((i % 7) - 3) * 0.3, vy: -1.5 - (i % 4) * 0.5, t: 50, c: i % 2 ? '4' : '3' });
        B.dead = 2; Chip.play(this.def().music);
      }
      return;
    }
    if (B.dead) return;
    const speed = (hard ? 1.35 : 1) * BB.rk(S, 0.07);   // (× the DIP rank, core.js BB.rk)
    if (B.st === 'walk') {
      // along the roof toward Flint
      B.y += (B.top - B.y) * 0.2;
      const dx = P.x - B.x; B.x += Math.sign(dx) * Math.min(Math.abs(dx), 0.9 * speed);
      if (B.t % (hard ? 70 : 110) === 50) this.spit(hard ? 5 : 3);
      if (B.t > (hard ? 120 : 170) && Math.abs(dx) < 10) { B.st = 'warn'; B.t = 0; Chip.sfx('stir'); }
      if (B.t > 260) { B.st = 'warn'; B.t = 0; Chip.sfx('stir'); }
    } else if (B.st === 'warn') {
      B.x += Math.sin(B.t * 1.3) * 1.2;   // it shivers on its thread
      if (B.t > (hard ? 26 : 38)) { B.st = 'drop'; B.t = 0; B.vy = 1; }
    } else if (B.st === 'drop') {
      B.vy = Math.min(6, B.vy + 0.5); B.y += B.vy;
      if (B.y >= floorY) { B.y = floorY; B.st = 'bite'; B.t = 0; S.shake = 10; Chip.sfx('thud'); for (let i = 0; i < 8; i++) S.fx.push({ k: 'dust', x: B.x + (i - 4) * 5, y: A.y - 1, vx: (i - 4) * 0.4, vy: -0.6, t: 20 }); }
    } else if (B.st === 'bite') {
      if (B.t > (hard ? 70 : 100)) { B.st = 'rise'; B.t = 0; }
    } else if (B.st === 'rise') {
      B.y -= 1.3 * speed; if (B.y <= B.top) { B.y = B.top; B.st = 'walk'; B.t = 0; }
    }
    // silk balls
    for (const b of B.balls) {
      b.vy = Math.min(3.5, b.vy + 0.12); b.x += b.vx; b.y += b.vy; b.t++;
      if (b.x < 18 || b.x > 222) b.vx = -b.vx;
      if (b.y >= A.y - 2) { b.dead = 1; for (let i = 0; i < 4; i++) S.fx.push({ k: 'dust', x: b.x + (i - 2) * 2, y: A.y - 2, vx: (i - 1.5) * 0.5, vy: -0.4, t: 14 }); }
      if (!P.inv && S.mode === 'play' && Math.abs(b.x - P.x) < 6 && b.y > P.y - 15 && b.y < P.y + 3) { b.dead = 1; this.hurt(1); }
      for (const f of S.fl) if (f.st !== 'dead' && Math.abs(f.x - b.x) < 6 && Math.abs(f.y - 4 - b.y) < 6) { b.dead = 1; this.sparkle(b.x, b.y, 4); Chip.sfx('burn'); this.addScore(50, b.x, b.y - 8, 'n'); }
    }
    B.balls = B.balls.filter(b => !b.dead);
    // its body: the head and abdomen (hurts to touch; stomp the back while it is down)
    const body = { x0: B.x - 17, x1: B.x + 17, y0: B.y - 26, y1: B.y };
    const pb = { x0: P.x - 4, x1: P.x + 4, y0: P.y - 13, y1: P.y };
    if (S.mode === 'play' && !(pb.x1 <= body.x0 || pb.x0 >= body.x1 || pb.y1 <= body.y0 || pb.y0 >= body.y1)) {
      const fromAbove = P.vy > 0.2 && P.y - P.vy <= body.y0 + 5;
      if (fromAbove && (B.st === 'bite' || B.st === 'rise' || B.st === 'drop')) { P.vy = -K_BOUNCE; P.gnd = false; this.bossHit('stomp'); if (S.flares < S.maxF) S.flares++; }
      else if (!P.inv) { this.hurt(1); P.vy = -2.5; P.gnd = false; this.shove(P.x < B.x ? -6 : 6); }
    }
    // flares that hit it
    for (const f of S.fl) {
      if (f.st === 'dead' || f.hitBoss) continue;
      if (f.x > body.x0 && f.x < body.x1 && f.y > body.y0 && f.y - 6 < body.y1) { f.hitBoss = 1; f.st = 'dead'; f.t = 0; this.bossHit('flare'); }
    }
  },
  spit(n) {
    const S = this.S, B = S.boss, P = S.P;
    for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.45; B.balls.push({ x: B.x, y: B.y + 4, vx: Math.sin(a) * 1.4 + Math.sign(P.x - B.x) * 0.3, vy: 0.6 + Math.cos(a) * 0.4, t: 0 }); }
    Chip.sfx('bat');
  },
  bossHit(how) {
    const S = this.S, B = S.boss; if (B.inv > 0 || B.dead) return;
    B.hp--; B.inv = 24; S.shake = 6; Chip.sfx(how === 'flare' ? 'burn' : 'stomp');
    this.addScore(how === 'flare' ? 500 : 300, B.x, B.y - 34, 'n'); this.sparkle(B.x, B.y - 12, 10);
    if (B.st === 'bite' && how === 'stomp') B.t = Math.max(B.t, 60);
    if (B.hp <= 0) { B.st = 'dying'; B.t = 0; B.dead = 1; B.balls = []; Chip.stop(); Chip.sfx('roar'); this.addScore(20000, B.x, B.y - 44, 'l'); S.pops.push({ x: 120, y: B.y - 60, t: 140, n: 'GRIMWEB BURNS!', c: 'l' }); }
  },
  bossLights(out) {
    const S = this.S, B = S.boss; if (!B || !bossOn(this)) return;
    if (B.st === 'dying') out.push({ x: B.x, y: B.y - 12, r: 40 + (B.t >> 2) % 4, k: 'fire' });
    for (const b of B.balls) out.push({ x: b.x, y: b.y, r: 7, k: 'silk' });
  },
  bossDraw() {
    const S = this.S, B = S.boss; if (!B || !bossOn(this) || B.dead === 2) return;
    const f = S.frame, x = Math.round(B.x), y = Math.round(B.y);
    // the thread up into the dark
    for (let yy = B.top - 140; yy < y - 24; yy += 2) D.px(x + (B.st === 'warn' ? ((yy >> 1) & 1) * 2 - 1 : 0), yy, '8');
    if (B.inv && (B.inv >> 1) & 1) return;
    const burnt = B.st === 'dying';
    const c1 = burnt ? (f & 4 ? 'o' : '1') : '1', c2 = burnt ? 'e' : 'v', c3 = burnt ? 'd' : 'u', c4 = burnt ? 'n' : 'w';
    // legs: four a side, each a knee up and a foot down, rowing as it moves
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      const ph = Math.sin(f / (B.st === 'walk' ? 5 : 9) + i * 1.6 + (s > 0 ? 1 : 0)) * 3;
      const hx = x + s * (6 + i * 2), hy = y - 14 + i * 2, kx = x + s * (20 + i * 3), ky = y - 26 + i * 3 + ph, fx = x + s * (26 + i * 2), fy = y + 2 + i - (B.st === 'bite' ? 0 : 4) - ph;
      line(hx, hy, kx, ky, c1, 2); line(kx, ky, fx, fy, c1, 2); line(hx, hy, kx, ky, c2, 1); line(kx, ky, fx, fy, c2, 1);
    }
    // abdomen (above: it hangs head down) and head
    ell(x, y - 30, 15, 12, c1); ell(x, y - 30, 14, 11, c2);
    for (let i = 0; i < 4; i++) D.rect(x - 8 + i * 4, y - 36 + (i & 1) * 2, 3, 2, c3);
    D.rect(x - 3, y - 40, 6, 2, c4); D.rect(x - 1, y - 34, 2, 8, c3);   // the hourglass mark
    ell(x, y - 12, 10, 8, c1); ell(x, y - 12, 9, 7, c2);
    // fangs
    D.rect(x - 4, y - 5, 2, 4, burnt ? 'n' : '7'); D.rect(x + 2, y - 5, 2, 4, burnt ? 'n' : '7');
    // silk balls
    for (const b of B.balls) { D.rect(b.x - 2, b.y - 2, 5, 5, '8'); D.rect(b.x - 1, b.y - 1, 3, 3, '7'); D.px(b.x + 1, b.y - 2, '6'); }
  },
  // the eyes, always in sight
  bossEyes(lights) {
    const S = this.S, B = S.boss; if (!B || !bossOn(this) || B.dead === 2 || B.st === 'dying') return;
    const x = Math.round(B.x), y = Math.round(B.y), f = S.frame, angry = B.st === 'warn' || B.st === 'drop' || B.st === 'bite';
    const c = angry ? ((f >> 2) & 1 ? '7' : 'p') : 'p';
    if (B.st === 'wait' && ((f >> 5) % 5) === 4) return;   // it blinks, all eight at once
    for (const [ex, ey] of [[-6, -15], [-2, -16], [2, -16], [6, -15], [-4, -12], [-1, -11], [1, -11], [4, -12]]) D.px(x + ex, y + ey, c);
  },
});
const K_BOUNCE = Ph.K.BOUNCE;
function line(x0, y0, x1, y1, c, w) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; for (let i = 0; i <= n; i++) { const k = n ? i / n : 0; D.rect(Math.round(x0 + (x1 - x0) * k), Math.round(y0 + (y1 - y0) * k), w, w, c); } }
function ell(cx, cy, rx, ry, c) { for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(1 - (y * y) / (ry * ry))); D.rect(cx - w, cy + y, w * 2 + 1, 1, c); } }
})();
