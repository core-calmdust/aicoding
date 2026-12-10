/* SHARD STORM — twin-stick rock breaker. One stick (WASD) flies, the other (arrows / mouse / right thumb) aims and fires.
   Rocks split big → medium → small and wrap around the screen; saucers shoot back, hunters chase. Kills close together
   build a multiplier; capsules give a triple shot, rapid fire or a shield. */
(function () {
'use strict';
const { W, H, rnd } = BB;
const TOP = 12, BOT = H - 12;
const SIZES = [{ r: 14, hp: 3, pts: 20 }, { r: 8, hp: 2, pts: 50 }, { r: 4, hp: 1, pts: 100 }];
// rock sprites: a lumpy disc, lit from the top-left, outlined; four turns of each for a slow spin
(function makeRocks() {
  const R = BB.rngOf(99);
  SIZES.forEach((sz, si) => { for (let v = 0; v < 3; v++) {
    const n = 9, bumps = Array.from({ length: n }, () => .72 + R() * .3), D2 = sz.r * 2 + 3, c = D2 / 2 - .5;
    const rad = a => { const f = (a / (Math.PI * 2) + 1) % 1 * n, i = Math.floor(f), t = f - i; return sz.r * (bumps[i] * (1 - t) + bumps[(i + 1) % n] * t); };
    const grid = []; for (let y = 0; y < D2; y++) { let row = ''; for (let x = 0; x < D2; x++) { const dx = x - c, dy = y - c, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx); row += d <= rad(a) ? (d > rad(a) - 1.2 ? 'k' : (dx + dy < -sz.r * .5 ? 'G' : dx + dy > sz.r * .6 ? 'N' : 'g')) : '.'; } grid.push(row); }
    // craters
    for (let k = 0; k < (si === 0 ? 3 : si === 1 ? 2 : 0); k++) { const cx = Math.round(c + (R() - .5) * sz.r), cy = Math.round(c + (R() - .5) * sz.r); if (grid[cy] && grid[cy][cx] && grid[cy][cx] !== '.' && grid[cy][cx] !== 'k') { grid[cy] = grid[cy].slice(0, cx) + 'N' + grid[cy].slice(cx + 1); if (grid[cy][cx + 1] && grid[cy][cx + 1] !== '.' && grid[cy][cx + 1] !== 'k') grid[cy] = grid[cy].slice(0, cx + 1) + 'G' + grid[cy].slice(cx + 2); } }
    let g = grid; for (let rot = 0; rot < 4; rot++) { BB.sprite('sh_r' + si + v + rot, g); g = g[0].split('').map((_, x) => g.map(r => r[x]).reverse().join('')); }
  } });
})();
function rock(S, s, x, y) { const a = rnd(S) * Math.PI * 2, sp = (.35 + rnd(S) * .45 + S.wave * .04) * (1 + s * .35); S.rocks.push({ s, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, hp: SIZES[s].hp, v: (rnd(S) * 3) | 0, rot: rnd(S) * 4, rs: (rnd(S) - .5) * .05, fl: 0 }); }
function newWave(S, E) {
  S.wave++; E.banner('WAVE ' + S.wave, 60, 'C');
  for (let i = 0; i < 3 + S.wave; i++) { let x, y; do { x = rnd(S) * W; y = TOP + rnd(S) * (BOT - TOP); } while (Math.hypot(x - S.px, y - S.py) < 60); rock(S, i < 2 + Math.ceil(S.wave / 2) ? 0 : 1, x, y); }
  S.ufoT = 600 + ((rnd(S) * 400) | 0);
}
const wrap = o => { if (o.x < -16) o.x += W + 32; if (o.x > W + 16) o.x -= W + 32; if (o.y < TOP - 16) o.y += BOT - TOP + 32; if (o.y > BOT + 16) o.y -= BOT - TOP + 32; };
function kill(S, E, pts, x, y, c) { S.chainT = 70; S.chain++; S.mult = Math.min(8, 1 + Math.floor(S.chain / 6)); const p = pts * S.mult; S.score += p; if (S.mult > 1 || pts >= 100) E.pop(x, y - 6, p, S.mult > 1 ? 'O' : 'Y'); }
function hurt(S, E) { if (S.inv > 0 || S.dead) return; if (S.shield > 0) { S.shield = 0; S.inv = 60; E.burst(S.px, S.py, ['C', 'a', 'w'], 20, 2); BB.sfx('bb_steel'); return; }
  S.dead = 1; S.deadT = 0; S.lives--; S.chain = 0; S.mult = 1; S.tri = 0; S.rapid = 0; E.burst(S.px, S.py, ['w', 'C', 'Q', 'Y'], 40, 2.4, 40); E.shake(9); BB.sfx('die'); }
BB.add({
  id: 'shard', name: 'SHARD STORM', color: '#9b5cf5', ctrl: 'stick2', keys: {},
  music: { bpm: 160, root: 52, scale: 'minor', prog: [0, 6, 5, 6, 0, 6, 3, 4], bass: 'drive', arp: 'down', drum: 'drive', seed: 9, leadW: 'saw', dens: .45 },
  sfx: { sh_fire: [{ w: 'p12', f: [1100, 700], d: .04, a: .05 }], sh_crack: [{ w: 'noise', bp: 1500, f2: 300, d: .16, a: .28 }], sh_ufo: [{ w: 'p50', f: 660, d: .3, a: .06, vib: 3 }] },
  sprites: {
    sh_ship: ['....k....', '...kak...', '...kCk...', '..kCaCk..', '.kVCwCVk.', 'kVVkCkVVk', 'kVk...kVk', '.k.....k.'],
    sh_ufo: ['....kkkkk....', '...kaaaaak...', '.kkkkkkkkkkk.', 'kRRRRRRRRRRRk', 'kRyRRyRRyRRRk', '.kkkkkkkkkkk.', '...kk...kk...'],
    sh_hunt: ['.k.....k.', 'kQk...kQk', 'kQQkkkQQk', '.kQWQWQk.', '..kQQQk..', '...kQk...', '....k....'],
  },
  init(S) { Object.assign(S, { px: W / 2, py: H / 2, vx: 0, vy: 0, ang: -Math.PI / 2, lives: 3, wave: 0, rocks: [], shots: [], eb: [], ufos: [], caps: [], fireT: 0, inv: 120, dead: 0, chain: 0, chainT: 0, mult: 1, tri: 0, rapid: 0, shield: 0, next1up: 25000, clearT: 0 }); },
  step(S, I, E) {
    if (!S.wave) newWave(S, E);
    if (S.dead) { if (++S.deadT > 70) { if (S.lives <= 0) { S.over = 1; return; } S.dead = 0; S.inv = 150; S.px = W / 2; S.py = H / 2; S.vx = S.vy = 0; } }
    else {
      // fly (with a little glide) and aim
      const mx = I.son ? I.sx : 0, my = I.son ? I.sy : 0;
      S.vx += (mx * 2.1 - S.vx) * .3; S.vy += (my * 2.1 - S.vy) * .3; S.px = Math.max(6, Math.min(W - 6, S.px + S.vx)); S.py = Math.max(TOP + 6, Math.min(BOT - 6, S.py + S.vy));
      let firing = false;
      if (I.aon) { S.ang = Math.atan2(I.ay, I.ax); firing = true; }
      else if (I.a && I.ptr && I.ptr.in) { S.ang = Math.atan2(I.ptr.y - S.py, I.ptr.x - S.px); firing = true; }
      else if (mx || my) S.ang = Math.atan2(my, mx) * .15 + S.ang * .85;   // (keeps facing the way you fly when not shooting)
      if (firing && --S.fireT <= 0) { S.fireT = S.rapid > 0 ? 4 : 7; const sp = 5;
        const add = da => S.shots.push({ x: S.px + Math.cos(S.ang + da) * 6, y: S.py + Math.sin(S.ang + da) * 6, vx: Math.cos(S.ang + da) * sp, vy: Math.sin(S.ang + da) * sp, t: 0 });
        add(0); if (S.tri > 0) { add(-.22); add(.22); } BB.sfx('sh_fire'); }
    }
    if (S.inv > 0) S.inv--; if (S.tri > 0) S.tri--; if (S.rapid > 0) S.rapid--;
    if (S.chainT > 0 && --S.chainT === 0) { S.chain = 0; S.mult = 1; }
    for (const s of S.shots) { s.x += s.vx; s.y += s.vy; s.t++; }
    S.shots = S.shots.filter(s => s.t < 48 && s.x > -4 && s.x < W + 4 && s.y > TOP - 4 && s.y < BOT + 4 && !s.dead);
    // rocks
    const born = [];
    for (const r of S.rocks) {
      r.x += r.vx; r.y += r.vy; wrap(r); r.rot += r.rs; if (r.fl > 0) r.fl--;
      const rr = SIZES[r.s].r;
      for (const s of S.shots) if (!s.dead && Math.hypot(s.x - r.x, s.y - r.y) < rr + 1) { s.dead = 1; r.hp--; r.fl = 3; r.vx += s.vx * .04; r.vy += s.vy * .04;
        if (r.hp <= 0) { r.dead = 1; kill(S, E, SIZES[r.s].pts, r.x, r.y); BB.sfx(r.s === 0 ? 'boom' : 'sh_crack'); E.burst(r.x, r.y, ['G', 'g', 'w', 'm'], 6 + (2 - r.s) * 8, 1.4 + (2 - r.s) * .5); if (r.s === 0) E.shake(3);
          if (r.s < 2) for (let k = 0; k < 2; k++) born.push([r.s + 1, r.x, r.y]);
          if (rnd(S) < (r.s === 0 ? .12 : .05)) S.caps.push({ x: r.x, y: r.y, k: ['T', 'R', 'S'][(rnd(S) * 3) | 0], t: 0 }); }
        else BB.sfx('hit'); break; }
      if (!r.dead && !S.dead && S.inv <= 0 && Math.hypot(S.px - r.x, S.py - r.y) < rr + 2) hurt(S, E);
    }
    for (const [s, x, y] of born) rock(S, s, x, y);
    S.rocks = S.rocks.filter(r => !r.dead);
    // saucers and hunters
    if (--S.ufoT <= 0) { S.ufoT = Math.max(300, 800 - S.wave * 50) + ((rnd(S) * 300) | 0); const l = rnd(S) < .5, hunter = S.wave >= 3 && rnd(S) < .45;
      S.ufos.push({ k: hunter ? 'h' : 'u', x: l ? -10 : W + 10, y: TOP + 20 + rnd(S) * (BOT - TOP - 40), vx: l ? .8 : -.8, t: 0, hp: hunter ? 2 : 3 }); if (!hunter) BB.sfx('sh_ufo'); }
    for (const u of S.ufos) { u.t++;
      if (u.k === 'u') { u.x += u.vx; u.y += Math.sin(u.t * .05) * .6; if (u.t % 75 === 40 && !S.dead) { const a = Math.atan2(S.py - u.y, S.px - u.x) + (rnd(S) - .5) * .3; S.eb.push({ x: u.x, y: u.y, vx: Math.cos(a) * 1.7, vy: Math.sin(a) * 1.7, t: 0 }); BB.sfx('nv_ebul'); } if (u.x < -20 || u.x > W + 20) u.gone = 1; }
      else { const a = Math.atan2(S.py - u.y, S.px - u.x), sp = .7 + S.wave * .04; u.x += Math.cos(a) * sp; u.y += Math.sin(a) * sp; }
      for (const s of S.shots) if (!s.dead && Math.abs(s.x - u.x) < 7 && Math.abs(s.y - u.y) < 5) { s.dead = 1; u.hp--; if (u.hp <= 0) { u.dead = 1; kill(S, E, u.k === 'u' ? 500 : 300, u.x, u.y); E.burst(u.x, u.y, ['R', 'y', 'w', 'Q'], 24, 2); BB.sfx('boom'); if (u.k === 'u') S.caps.push({ x: u.x, y: u.y, k: ['T', 'R', 'S'][(rnd(S) * 3) | 0], t: 0 }); } else BB.sfx('hit'); }
      if (!u.dead && !S.dead && Math.abs(S.px - u.x) < 7 && Math.abs(S.py - u.y) < 6) { u.dead = 1; hurt(S, E); } }
    S.ufos = S.ufos.filter(u => !u.dead && !u.gone);
    for (const b of S.eb) { b.x += b.vx; b.y += b.vy; b.t++; if (!S.dead && Math.hypot(b.x - S.px, b.y - S.py) < 3) { b.dead = 1; hurt(S, E); } }
    S.eb = S.eb.filter(b => !b.dead && b.t < 200);
    for (const c of S.caps) { c.t++; if (!S.dead && Math.hypot(c.x - S.px, c.y - S.py) < 9) { c.dead = 1; BB.sfx('power');
      if (c.k === 'T') { S.tri = 600; E.pop(c.x, c.y - 8, 'TRIPLE', 'C'); } else if (c.k === 'R') { S.rapid = 600; E.pop(c.x, c.y - 8, 'RAPID', 'R'); } else { S.shield = 1; E.pop(c.x, c.y - 8, 'SHIELD', 'E'); } } }
    S.caps = S.caps.filter(c => !c.dead && c.t < 480);
    if (S.score >= S.next1up) { S.lives++; S.next1up += 40000; E.pop(W / 2, 140, '1UP', 'E'); BB.sfx('oneup'); }
    if (!S.rocks.length && !S.ufos.some(u => u.k === 'h')) { if (++S.clearT === 1) { const b = 500 * S.wave; S.score += b; E.pop(W / 2, 110, 'CLEAR +' + b, 'Y'); BB.sfx('clear'); } if (S.clearT > 80) { S.clearT = 0; newWave(S, E); } }
    S.stage = S.wave;
  },
  draw(S, D) {
    D.clear('z');
    for (let i = 0; i < 50; i++) { const x = (i * 83 + Math.floor(S.t * .05 * (1 + i % 3))) % W, y = TOP + (i * 47) % (BOT - TOP); D.px(x, y, i % 5 ? 'n' : 'g'); }
    D.disc(40, 200, 22, 'd'); D.disc(46, 194, 18, 'n');
    for (const r of S.rocks) D.spr('sh_r' + r.s + r.v + ((((r.rot % 4) + 4) % 4) | 0), r.x, r.y, { flash: r.fl > 0 });
    for (const c of S.caps) if (c.t < 360 || (S.t >> 2) % 2) { const col = { T: 'C', R: 'R', S: 'E' }[c.k]; D.rect(c.x - 5, c.y - 5, 11, 11, 'k'); D.frame(c.x - 5, c.y - 5, 11, 11, col); D.text(c.k, c.x - 2, c.y - 3, (S.t >> 3) % 2 ? 'W' : col, { sh: false }); }
    for (const u of S.ufos) D.spr(u.k === 'u' ? 'sh_ufo' : 'sh_hunt', u.x, u.y, { flash: (S.t >> 3) % 4 === 0 && u.k === 'u' });
    for (const s of S.shots) { D.rect(s.x - 1, s.y - 1, 2, 2, 'a'); D.px(s.x - s.vx * .4, s.y - s.vy * .4, 'C'); }
    for (const b of S.eb) { D.rect(b.x - 1, b.y - 1, 3, 3, 'k'); D.px(b.x, b.y, (S.t >> 2) % 2 ? 'Y' : 'R'); }
    if (!S.dead && (S.inv <= 0 || (S.t >> 2) % 2)) {
      // the ship turns in 16 steps: drawn with lines so it can point anywhere
      const a = Math.round(S.ang / (Math.PI / 8)) * (Math.PI / 8), c = Math.cos(a), s = Math.sin(a);
      const P = (fx, fy) => [S.px + fx * c - fy * s, S.py + fx * s + fy * c];
      const nose = P(7, 0), l = P(-5, -5), r = P(-5, 5), tail = P(-2, 0);
      D.line(nose[0], nose[1], l[0], l[1], 'm'); D.line(nose[0], nose[1], r[0], r[1], 'm'); D.line(l[0], l[1], tail[0], tail[1], 'V'); D.line(r[0], r[1], tail[0], tail[1], 'V');
      D.px(S.px, S.py, 'W'); const n2 = P(4, 0); D.px(n2[0], n2[1], 'a');
      if (Math.hypot(S.vx, S.vy) > .4 && S.t % 2) { const f = P(-5, 0); D.px(f[0] - S.vx, f[1] - S.vy, 'O'); }
      if (S.shield) D.ring(S.px, S.py, 9, (S.t >> 2) % 2 ? 'E' : 'l');
    }
    BB.hud(S, { right: 'WAVE ' + S.wave, rc: 'm', lives: S.lives - (S.dead ? 0 : 1), mult: S.mult });
    let x = W - 6; if (S.rapid > 0) { D.text('R', x, H - 9, 'R', { a: 'r' }); x -= 9; } if (S.tri > 0) { D.text('T', x, H - 9, 'C', { a: 'r' }); }
  },
  icon(D, x, y, t) {
    D.rect(x, y, 32, 32, 'z'); D.spr('sh_r001', x + 9, y + 10); D.spr('sh_r110', x + 25, y + 24);
    D.line(x + 22, y + 8, x + 28, y + 4, 'm'); D.line(x + 22, y + 8, x + 26, y + 12, 'm'); D.rect(x + 14, y + 16, 2, 2, 'a'); D.rect(x + 18, y + 13, 2, 2, 'a');
  },
  result: S => 'WAVE ' + S.wave,
});
})();
