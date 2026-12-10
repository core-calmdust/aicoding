/* SKY GUARD — tap where the warheads will be. Each interceptor bursts into a ring; anything caught in it bursts too,
   so one good shot can set off a chain (the chain multiplies the points). Splitters, darts, zigzags and bombers come in
   waves; the bases reload a little during a wave. The game ends when the last city falls. */
(function () {
'use strict';
const { W, H, rnd } = BB;
const GY = 238, BASES = [14, 112, 210], CITIES = [36, 56, 78, 146, 168, 188];
function newWave(S, E) {
  S.wave++; S.spawnT = 0; S.toSpawn = 8 + S.wave * 3; S.ms = []; S.ex = []; S.ints = []; S.bonusT = 0;
  S.ammo = [10, 10, 10]; S.regenT = 0;
  E.banner('WAVE ' + S.wave, 70, 'O', S.wave === 1 ? 'DEFEND THE CITIES' : null);
}
function target(S) {
  const alive = [], bases = [];
  S.city.forEach((c, i) => { if (c) alive.push(CITIES[i]); });
  S.ammo.forEach((a, i) => bases.push(BASES[i]));
  const pool = alive.length && rnd(S) < .78 ? alive : bases;
  return pool[(rnd(S) * pool.length) | 0];
}
function spawn(S, kind, x, y, tx) {
  const n = S.wave, sp = (.32 + n * .045) * (kind === 'dart' ? 2.1 : kind === 'zig' ? .9 : 1);
  const ty = GY - 2, d = Math.hypot(tx - x, ty - y);
  S.ms.push({ k: kind, x, y, ox: x, oy: y, vx: (tx - x) / d * sp, vy: (ty - y) / d * sp, t: 0, split: kind === 'split' ? 60 + rnd(S) * 50 : 0, ph: rnd(S) * 6 });
}
function boom(S, x, y, r, chain, E) {
  S.ex.push({ x, y, r: 0, max: r, t: 0, ch: chain });
  if (chain) BB.sfx('gd_chain', { p: Math.min(12, chain * 2) }); else BB.sfx('gd_boom');
}
BB.add({
  id: 'guard', name: 'SKY GUARD', color: '#ffb35c', ctrl: 'tap', keys: { a: 1 }, tapToo: true,
  music: { bpm: 112, root: 50, scale: 'harm', prog: [0, 0, 5, 4, 0, 0, 3, 4], bass: 'synco', arp: 'down', drum: 'half', seed: 77, leadW: 'p50', dens: .4 },
  sfx: {
    gd_fire: [{ w: 'p25', f: [300, 1300], d: .12, a: .12 }],
    gd_boom: [{ w: 'noise', bp: 1200, f2: 200, d: .35, a: .32, q: .8 }],
    gd_chain: [{ w: 'noise', bp: 1800, f2: 300, d: .28, a: .28 }, { w: 'p12', f: 660, d: .12, a: .08 }],
    gd_city: [{ w: 'noise', bp: 400, f2: 60, d: .8, a: .55, q: .5 }, { w: 'tri', f: [90, 30], d: .6, a: .5 }],
    gd_empty: [{ w: 'p50', f: 110, d: .08, a: .12 }],
  },
  sprites: {
    gd_city: ['....k.....k.....', '...kak...kwk..k.', '..kaaak..kwk.kak', 'k.kaCak.kkwkkaak', 'kkkaaakkwwwkkaak', 'kakaCakkwCwkkaak', 'kakaaakkwwwkkaCk', 'kkkkkkkkkkkkkkkk'],
    gd_ruin: ['................', '................', '................', '.....k.....k....', '..k.kgk..k.kgk..', '.kgkkgkkkgkkgkk.', 'kggggkgggggkgggk', 'kkkkkkkkkkkkkkkk'],
    gd_base: ['.....kkkkk.....', '...kkGGGGGkk...', '..kGGwwwwwGGk..', '.kGGwkkkkkwGGk.', 'kGGGGGGGGGGGGGk'],
    gd_bomber: ['....kkkk....', '..kkRRRRkk..', 'kkRRwwwwRRkk', 'kRRRRRRRRRRk', '.kkkkkkkkkk.'],
  },
  init(S) { Object.assign(S, { wave: 0, city: [1, 1, 1, 1, 1, 1], ammo: [10, 10, 10], ms: [], ex: [], ints: [], cx: W / 2, cy: 120, chainMax: 0, next: 10000, bonusT: 0, lostT: 0, spawnT: 0, toSpawn: 0, regenT: 0, curT: 0 }); },
  step(S, I, E) {
    if (!S.wave) newWave(S, E);
    // the cursor (keys / pad): it speeds up while held
    const k = I.l || I.r || I.u || I.d; S.curT = k ? Math.min(30, S.curT + 1) : 0; const sp = 1.6 + S.curT * .1;
    if (I.l) S.cx -= sp; if (I.r) S.cx += sp; if (I.u) S.cy -= sp; if (I.d) S.cy += sp;
    if (I.son && Math.abs(I.sx) + Math.abs(I.sy) > 0 && I.touch === false && !k) { S.cx += I.sx * 3; S.cy += I.sy * 3; }
    S.cx = Math.max(4, Math.min(W - 4, S.cx)); S.cy = Math.max(16, Math.min(GY - 14, S.cy));
    let shot = null;
    if (I.tap && I.tap.y < GY - 6) { shot = I.tap; S.cx = I.tap.x; S.cy = Math.min(GY - 14, I.tap.y); }
    else if (I.ap) shot = { x: S.cx, y: S.cy };
    if (shot && !S.bonusT && !S.lostT) {
      // the nearest base with missiles left
      let best = -1, bd = 1e9; S.ammo.forEach((a, i) => { const d = Math.abs(BASES[i] - shot.x) + (i === 1 ? -20 : 0); if (a > 0 && d < bd) { bd = d; best = i; } });
      if (best >= 0) { S.ammo[best]--; const bx = BASES[best], byy = GY - 6, d = Math.hypot(shot.x - bx, shot.y - byy);
        S.ints.push({ x: bx, y: byy, ox: bx, oy: byy, tx: shot.x, ty: Math.min(GY - 12, shot.y), vx: (shot.x - bx) / d * 5.5, vy: (shot.y - byy) / d * 5.5 }); BB.sfx('gd_fire'); }
      else BB.sfx('gd_empty');
    }
    // reload: one missile to the emptiest base every 2.5 s
    if (++S.regenT > 150) { S.regenT = 0; let m = 0; S.ammo.forEach((a, i) => { if (a < S.ammo[m]) m = i; }); if (S.ammo[m] < 10) S.ammo[m]++; }
    // spawning
    if (S.toSpawn > 0 && !S.bonusT && ++S.spawnT > Math.max(18, 70 - S.wave * 4)) {
      S.spawnT = 0; S.toSpawn--;
      const r = rnd(S), n = S.wave, x = 10 + rnd(S) * (W - 20);
      const kind = n >= 4 && r < .12 ? 'bomber' : n >= 2 && r < .32 ? 'split' : n >= 3 && r < .45 ? 'dart' : n >= 5 && r < .55 ? 'zig' : 'war';
      if (kind === 'bomber') { const fromL = rnd(S) < .5; S.ms.push({ k: 'bomber', x: fromL ? -12 : W + 12, y: 40 + rnd(S) * 40, vx: fromL ? .7 : -.7, vy: 0, t: 0, drops: 3 }); }
      else spawn(S, kind, x, 14, target(S));
      if (n >= 3 && rnd(S) < .3) spawn(S, 'war', 10 + rnd(S) * (W - 20), 14, target(S));
    }
    // interceptors
    for (const m of S.ints) { m.x += m.vx; m.y += m.vy; if ((m.tx - m.x) * m.vx + (m.ty - m.y) * m.vy <= 0) { m.dead = 1; boom(S, m.tx, m.ty, 17, 0, E); } }
    S.ints = S.ints.filter(m => !m.dead);
    // explosions
    for (const e of S.ex) { e.t++; e.r = e.t < 14 ? e.max * Math.sin(e.t / 14 * Math.PI / 2) : e.max * (1 - (e.t - 14) / 26); if (e.t > 40) e.dead = 1; }
    S.ex = S.ex.filter(e => !e.dead);
    // warheads
    for (const m of S.ms) {
      m.t++;
      if (m.k === 'bomber') { m.x += m.vx; if (m.drops && m.t % 70 === 35 && m.x > 10 && m.x < W - 10) { m.drops--; spawn(S, 'war', m.x, m.y + 4, target(S)); } if (m.x < -20 || m.x > W + 20) m.gone = 1; }
      else { m.x += m.vx; m.y += m.vy; if (m.k === 'zig') m.x += Math.sin(m.t * .08 + m.ph) * .9;
        if (m.k === 'split' && m.t > m.split && m.y < 150) { m.gone = 1; for (let i = 0; i < 3; i++) spawn(S, 'war', m.x, m.y, target(S)); S.ms[S.ms.length - 1].ox = m.x; } }
      // caught in a ring
      for (const e of S.ex) if (Math.hypot(m.x - e.x, m.y - e.y) < e.r + 1.5) {
        m.dead = 1; const ch = e.ch + 1; S.chainMax = Math.max(S.chainMax, ch);
        const pts = (m.k === 'bomber' ? 300 : m.k === 'dart' ? 150 : m.k === 'split' ? 200 : 100) * Math.min(8, ch) * Math.ceil(S.wave / 2);
        S.score += pts; E.pop(m.x, m.y - 6, ch > 1 ? 'CHAIN ' + ch : pts, ch > 2 ? 'O' : 'Y');
        boom(S, m.x, m.y, Math.max(8, 13 - ch), ch, E); E.burst(m.x, m.y, ['Y', 'O', 'w'], 6, 1.2); break; }
      // landing
      if (!m.dead && m.k !== 'bomber' && m.y >= GY - 3) { m.dead = 1; boom(S, m.x, GY - 4, 12, 0, E); E.shake(5);
        const ci = CITIES.findIndex(cx => Math.abs(cx - m.x) < 10); if (ci >= 0 && S.city[ci]) { S.city[ci] = 0; BB.sfx('gd_city'); E.shake(9); E.burst(CITIES[ci], GY - 4, ['O', 'R', 'Y', 'g'], 30, 2, 40, { gr: .05 }); }
        const bi = BASES.findIndex(bx => Math.abs(bx - m.x) < 9); if (bi >= 0 && S.ammo[bi] > 0) { S.ammo[bi] = 0; BB.sfx('gd_city'); } }
      if (m.y > H) m.gone = 1;
    }
    S.ms = S.ms.filter(m => !m.dead && !m.gone);
    if (!S.city.some(c => c)) { if (!S.lostT) { S.lostT = 1; E.flash('R', 12); } if (++S.lostT > 80) S.over = 1; return; }
    // wave end: count what is left
    if (!S.toSpawn && !S.ms.length && !S.ex.length && !S.ints.length) {
      if (!S.bonusT) { S.bonusT = 1; const cities = S.city.filter(c => c).length, ammo = S.ammo.reduce((a, b) => a + b, 0), b = (cities * 100 + ammo * 5) * S.wave;
        S.score += b; E.banner('BONUS ' + b, 100, 'Y', cities + ' CITIES · ' + ammo + ' MISSILES'); BB.sfx('clear'); }
      else if (++S.bonusT > 110) {
        if (S.score >= S.next) { const i = S.city.indexOf(0); if (i >= 0) { S.city[i] = 1; E.pop(CITIES[i], GY - 20, 'NEW CITY', 'E'); BB.sfx('oneup'); } S.next += 10000; }
        newWave(S, E); }
    }
    S.stage = S.wave;
  },
  draw(S, D) {
    // night sky with a horizon glow
    D.clear('z');
    for (let y = 150; y < GY; y += 2) D.rect(0, y, W, 1, y > 210 ? 'v' : y > 180 ? 'n' : 'd');
    for (let i = 0; i < 40; i++) { const x = (i * 59) % W, y = 16 + (i * 37) % 120; if ((i + (S.t >> 5)) % 7) D.px(x, y, i % 4 ? 'N' : 'G'); }
    D.disc(180, 44, 9, 'Y'); D.disc(184, 41, 8, 'z');
    // the ground
    D.rect(0, GY, W, H - GY, 't'); D.rect(0, GY, W, 1, 'T'); for (let x = 0; x < W; x += 6) D.px(x + ((x / 6) % 2) * 3, GY + 3, 'k');
    S.city.forEach((c, i) => D.spr(c ? 'gd_city' : 'gd_ruin', CITIES[i], GY - 4));
    S.ammo.forEach((a, i) => { const x = BASES[i]; D.spr('gd_base', x, GY - 2);
      for (let k = 0; k < a; k++) D.rect(x - 9 + (k % 5) * 4, GY + 5 + Math.floor(k / 5) * 4, 2, 3, 'a');
      if (!a) D.text('OUT', x, GY + 6, 'R', { a: 'c', sh: false }); });
    // trails and warheads
    for (const m of S.ms) {
      if (m.k === 'bomber') { D.spr('gd_bomber', m.x, m.y, { flip: m.vx < 0 }); continue; }
      D.line(m.ox, m.oy, m.x, m.y, m.k === 'dart' ? 'q' : m.k === 'split' ? 'c' : m.k === 'zig' ? 'e' : 'r');
      D.rect(m.x - 1, m.y - 1, 3, 3, 'k'); D.px(m.x, m.y, (S.t >> 2) % 2 ? 'W' : m.k === 'dart' ? 'Q' : m.k === 'split' ? 'C' : m.k === 'zig' ? 'E' : 'R');
    }
    for (const m of S.ints) { D.line(m.ox, m.oy, m.x, m.y, 'b'); D.px(m.x, m.y, 'a'); D.px(m.tx - 2, m.ty, 'a'); D.px(m.tx + 2, m.ty, 'a'); D.px(m.tx, m.ty - 2, 'a'); D.px(m.tx, m.ty + 2, 'a'); }
    for (const e of S.ex) { const c = ['W', 'Y', 'O', 'R', 'Q', 'C'][(S.t + e.t) % 6]; D.disc(e.x, e.y, e.r, c); if (e.r > 4) D.disc(e.x, e.y, e.r - 3, e.ch ? 'O' : 'W'); }
    // cursor
    const blink = (S.t >> 3) % 2 ? 'w' : 'C';
    D.rect(S.cx - 6, S.cy, 4, 1, blink); D.rect(S.cx + 3, S.cy, 4, 1, blink); D.rect(S.cx, S.cy - 6, 1, 4, blink); D.rect(S.cx, S.cy + 3, 1, 4, blink);
    BB.hud(S, { right: 'WAVE ' + S.wave, rc: 'O' });
  },
  icon(D, x, y, t) {
    D.rect(x, y + 26, 32, 6, 't'); D.spr('gd_city', x + 9, y + 23); D.spr('gd_city', x + 25, y + 23);
    D.line(x + 4, y, x + 14, y + 14, 'r'); D.px(x + 14, y + 14, 'W');
    D.disc(x + 22, y + 10, 6 + ((t >> 2) % 3), (t >> 2) % 2 ? 'Y' : 'O'); D.disc(x + 22, y + 10, 3, 'W');
  },
  result: S => 'WAVE ' + S.wave + ' · CHAIN ' + S.chainMax,
});
})();
