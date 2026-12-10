/* NOVA LANCE — fixed-screen shooter. Waves fly in on curves, form up, then dive.
   Modern parts: auto-fire, a tiny hit core, chain multiplier (×1–×8), the NOVA burst (A) that turns every bullet into points,
   a boss every 5th wave. Touch: drag on the deck (or the screen) — the ship moves with your finger, never under it. */
(function () {
'use strict';
const { W, H, rnd, ri } = BB;
const bz = (p, u) => { const v = 1 - u; return [v * v * v * p[0] + 3 * v * v * u * p[2] + 3 * v * u * u * p[4] + u * u * u * p[6], v * v * v * p[1] + 3 * v * v * u * p[3] + 3 * v * u * u * p[5] + u * u * u * p[7]]; };
const TYPES = {
  drone: { hp: 1, pts: 100, w: 11, h: 9, spr: 'nv_drone' },
  wasp: { hp: 2, pts: 160, w: 11, h: 10, spr: 'nv_wasp' },
  crab: { hp: 3, pts: 300, w: 13, h: 9, spr: 'nv_crab' },
};
const SLOT_X = c => 42 + c * 20, SLOT_Y = r => 36 + r * 16;
function sway(S) { return Math.sin(S.t * .018) * 14; }
function breathe(S, c) { return 1 + Math.sin(S.t * .03) * .06 * (c - 3.5) / 3.5; }
function slotPos(S, e) { return [W / 2 + (SLOT_X(e.c) - W / 2) * breathe(S, e.c) + sway(S), SLOT_Y(e.r)]; }

function newWave(S) {
  S.wave++; S.en = []; S.eb = []; S.waveT = 0; S.noMiss = 1;
  const n = S.wave;
  if (n % 5 === 0) {
    S.boss = { x: W / 2, y: -30, hp: 50 + n * 12, max: 50 + n * 12, t: 0, ph: 0, fl: 0 };
    E_.banner('WARNING', 100, 'R', 'BOSS APPROACHING'); BB.sfx('nv_warn');
    for (let c = 0; c < 4; c++) S.en.push(mkEn(S, 'wasp', 2 + c, 3, 60 + c * 10, c % 2));
    return;
  }
  S.boss = null;
  E_.banner('WAVE ' + n, 70, 'C');
  const rows = [n >= 2 ? 'crab' : 'wasp', 'wasp', 'drone', 'drone'];
  const cols = Math.min(8, 4 + Math.ceil(n / 2));
  const c0 = Math.floor((8 - cols) / 2);
  let delay = 50, g = 0;
  for (let r = 0; r < 4; r++) {
    for (let side = 0; side < 2; side++) {
      for (let k = 0; k < cols / 2; k++) { const c = side ? c0 + cols / 2 + k : c0 + k; if (c >= c0 + cols) continue; S.en.push(mkEn(S, rows[r], c, r, delay + k * 7, (g + side) % 2, g)); }
      delay += 34;
    }
    g++;
  }
}
// an enemy flying in: delay frames, then along one of four entry curves to its slot
function mkEn(S, type, c, r, delay, side, g) {
  const T = TYPES[type], mir = side ? -1 : 1, shape = (g || 0) % 4;
  let p;
  if (shape === 0) p = [W / 2 - mir * 60, -12, W / 2 + mir * 100, 60, W / 2 - mir * 90, 150, 0, 0];
  else if (shape === 1) p = [side ? W + 12 : -12, 190, side ? 40 : W - 40, 150, side ? 30 : W - 30, 40, 0, 0];
  else if (shape === 2) p = [W / 2 + mir * 30, -12, W / 2 + mir * 110, 120, W / 2 - mir * 20, 200, 0, 0];
  else p = [side ? W + 12 : -12, 40, W / 2, 30, side ? 20 : W - 20, 160, 0, 0];
  return { type, c, r, hp: T.hp, st: 'wait', d: delay, u: 0, p, x: p[0], y: p[1], fl: 0, carrier: rnd(S) < .07 ? 1 : 0, sh: 0 };
}
let E_ = null;
function fire(S) {
  const x = S.px, y = S.py - 7, L = S.lv;
  const add = (dx, vx) => S.ps.push({ x: x + dx, y, vx: vx || 0, vy: -6 });
  if (L === 1) add(0);
  else if (L === 2) { add(-3); add(3); }
  else if (L === 3) { add(0); add(-4, -.9); add(4, .9); }
  else { add(-3); add(3); add(-5, -1.4); add(5, 1.4); }
  BB.sfx('nv_shot');
}
function aim(S, x, y, sp, spread, n) {
  const a0 = Math.atan2(S.py - y, S.px - x);
  for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * spread; S.eb.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp }); }
}
function kill(S, e, E) {
  const T = TYPES[e.type];
  S.chainT = 50; S.chain++; S.mult = Math.min(8, 1 + Math.floor(S.chain / 5));
  const pts = T.pts * (e.st === 'dive' ? 2 : 1) * S.mult;
  S.score += pts; E.pop(e.x, e.y - 8, pts, S.mult > 1 ? 'O' : 'Y');
  E.burst(e.x, e.y, e.type === 'drone' ? ['V', 'm', 'w'] : e.type === 'wasp' ? ['O', 'y', 'w'] : ['E', 'l', 'w'], 14, 1.8);
  BB.sfx('nv_pop', { p: Math.min(12, S.chain >> 1) });
  S.bomb = Math.min(100, S.bomb + 3.5);
  if (e.carrier) S.caps.push({ x: e.x, y: e.y, t: 0 });
  e.dead = 1;
}
function hitPlayer(S, E) {
  if (S.inv > 0 || S.dead) return;
  S.dead = 1; S.deadT = 0; S.lives--; S.noMiss = 0; S.chain = 0; S.mult = 1; S.lv = Math.max(1, S.lv - 1);
  E.burst(S.px, S.py, ['w', 'C', 'B', 'Y', 'R'], 40, 2.6, 40); E.shake(9); E.flash('W', 6); BB.sfx('die');
}
function bomb(S, E) {
  S.bomb = 0; S.bombT = 40;
  let n = 0; for (const b of S.eb) { n++; E.burst(b.x, b.y, ['Y', 'w'], 2, .8, 14); }
  S.score += n * 20 * S.mult; if (n) E.pop(W / 2, 140, '+' + n * 20 * S.mult, 'Y');
  S.eb = [];
  for (const e of S.en) if (!e.dead && e.st !== 'wait') { e.hp -= 3; e.fl = 6; if (e.hp <= 0) kill(S, e, E); }
  if (S.boss) { S.boss.hp -= 18; S.boss.fl = 8; }
  E.flash('C', 10); E.shake(6); BB.sfx('nv_nova');
}

BB.add({
  id: 'nova', name: 'NOVA LANCE', color: '#3fdcff', ctrl: 'drag', keys: { a: 1 },
  music: { bpm: 152, root: 57, scale: 'minor', prog: [0, 5, 3, 4, 0, 5, 6, 4], bass: 'oct', arp: 'up', drum: 'drive', seed: 31, leadW: 'p25' },
  sfx: {
    nv_shot: [{ w: 'p12', f: [1800, 900], d: .045, a: .05 }],
    nv_pop: [{ w: 'noise', bp: 2400, d: .09, a: .22 }, { w: 'p25', f: [900, 300], d: .08, a: .1 }],
    nv_nova: [{ w: 'saw', f: [80, 1600], d: .5, a: .25 }, { w: 'noise', hp: 400, f2: 6000, d: .7, a: .35 }],
    nv_warn: [{ w: 'p50', f: 440, d: .25, a: .18 }, { w: 'p50', f: 330, d: .25, a: .18, at: .3 }, { w: 'p50', f: 440, d: .25, a: .18, at: .6 }, { w: 'p50', f: 330, d: .35, a: .18, at: .9 }],
    nv_ebul: [{ w: 'p50', f: [500, 700], d: .05, a: .05 }],
  },
  sprites: {
    nv_ship: ['.....k.....', '....kwk....', '....kCk....', '...kCaCk...', '...kCaCk...', '..kBCwCBk..', '.kBBCCCBBk.', 'kBBbBCBbBBk', 'kRbbkBkbbRk', 'kk.k...k.kk'],
    nv_drone: ['..k.....k..', '...k...k...', '..kVVVVVk..', '.kVmVVVmVk.', 'kVVkVVVkVVk', 'kVVVVVVVVVk', '.kVkkkkkVk.', 'kVk.....kVk', '.k.......k.'],
    nv_drone2: ['..k.....k..', '...k...k...', '..kVVVVVk..', '.kVmVVVmVk.', 'kVVkVVVkVVk', 'kVVVVVVVVVk', '.kVkkkkkVk.', '..kVk.kVk..', '...k...k...'],
    nv_wasp: ['k.........k', 'kOk.....kOk', 'kOOk...kOOk', '.kOOkkkOOk.', '..kyRyRyk..', '..kyyyyyk..', '...kRRRk...', '...kyyyk...', '....kRk....', '.....k.....'],
    nv_wasp2: ['...........', '.k.......k.', 'kOOk...kOOk', 'kOOOkkkOOOk', '.kkyRyRykk.', '..kyyyyyk..', '...kRRRk...', '...kyyyk...', '....kRk....', '.....k.....'],
    nv_crab: ['.k.........k.', 'kEk.......kEk', 'kEEkkkkkkkEEk', '.kEElEEElEEk.', '..kEkEEEkEk..', '..kEEEEEEEk..', '.kEkkEEEkkEk.', 'kEk.k...k.kEk', 'kk.........kk'],
    nv_crab2: ['.............', '.k.........k.', 'kEEkkkkkkkEEk', 'kEElEEEEElEEk', '.kEkEEEEEkEk.', '..kEEEEEEEk..', '..kkkEEEkkk..', '.kEk.....kEk.', '..k.......k..'],
    nv_cap: ['..kkkkk..', '.kRRRRRk.', 'kRwwwRRRk', 'kRwRRwRRk', 'kRwwwRRRk', 'kRwRRRRRk', 'kRwRRRRRk', '.kRRRRRk.', '..kkkkk..'],
    nv_boss: [
      '..........kkkk............kkkk..........',
      '.........kRRRRk..........kRRRRk.........',
      '........kRrrrRRk........kRRrrrRk........',
      '.......kRrkkkrRRkkkkkkkkRRrkkkrRk.......',
      '......kRrk...krRmmmmmmmmRrk...krRk......',
      '.....kNNk.....kmVVVVVVVVmk.....kNNk.....',
      '....kNGGNk...kmVVwwwwwwVVmk...kNGGNk....',
      '...kNGGGGNkkkmVVwCCCCCCwVVmkkkNGGGGNk...',
      '..kNGGNNGGNNmVVVwCaaaaCwVVVmNNGGNNGGNk..',
      '.kNGGNkkNGGNmVVVwCaWWaCwVVVmNGGNkkNGGNk.',
      'kNGGNk..kNGNmVVVwCaWWaCwVVVmNGNk..kNGGNk',
      'kNGNk....kNNmVVVwCaaaaCwVVVmNNk....kNGNk',
      'kNNk......kkmVVVVwCCCCwVVVVmkk......kNNk',
      '.kk.........kmVVVVwwwwVVVVmk.........kk.',
      '.............kmmVVVVVVVVmmk.............',
      '..............kRmmmmmmmmRk..............',
      '...............kRRkkkkRRk...............',
      '................kyk..kyk................',
      '................kOk..kOk................',
      '.................k....k.................'],
  },
  init(S) {
    E_ = null;
    Object.assign(S, { px: W / 2, py: 222, lives: 3, lv: 1, wave: 0, en: [], ps: [], eb: [], caps: [], boss: null, chain: 0, chainT: 0, mult: 1, bomb: 0, bombT: 0, inv: 90, dead: 0, deadT: 0, fireT: 0, waveT: 0, next1up: 30000, noMiss: 1, clearT: 0 });
  },
  step(S, I, E) {
    E_ = E;
    if (!S.wave) newWave(S);
    // the ship
    if (!S.dead) {
      let vx = 0, vy = 0; const sp = 2.3;
      if (I.l) vx -= sp; if (I.r) vx += sp; if (I.u) vy -= sp; if (I.d) vy += sp;
      if (vx && vy) { vx *= .75; vy *= .75; }
      S.px += vx + I.mdx; S.py += vy + I.mdy;
      S.px = Math.max(7, Math.min(W - 7, S.px)); S.py = Math.max(140, Math.min(H - 18, S.py));
      if (--S.fireT <= 0) { fire(S); S.fireT = 6; }
      if (I.ap && S.bomb >= 100) bomb(S, E);
    } else if (++S.deadT > 70) {
      if (S.lives <= 0) { S.over = 1; return; }
      S.dead = 0; S.inv = 120; S.px = W / 2; S.py = 222; S.eb = S.eb.filter(b => b.y < 120);
    }
    if (S.inv > 0) S.inv--;
    if (S.bombT > 0) S.bombT--;
    if (S.chainT > 0 && --S.chainT === 0) { S.chain = 0; S.mult = 1; }
    // player shots
    for (const s of S.ps) { s.x += s.vx; s.y += s.vy; }
    S.ps = S.ps.filter(s => s.y > -6 && s.x > -4 && s.x < W + 4 && !s.dead);
    // enemies
    const n = S.wave, rate = Math.min(.012, .0025 + n * .0009), live = S.en.filter(e => !e.dead);
    let formed = 0;
    for (const e of S.en) {
      if (e.dead) continue;
      const T = TYPES[e.type];
      if (e.fl > 0) e.fl--;
      if (e.st === 'wait') { if (--e.d <= 0) e.st = 'enter'; continue; }
      if (e.st === 'enter' || e.st === 'return') {
        const sp = slotPos(S, e); e.p[6] = sp[0]; e.p[7] = sp[1];
        e.u += e.st === 'enter' ? .0105 + n * .0004 : .014;
        const q = bz(e.p, Math.min(1, e.u)); e.x = q[0]; e.y = q[1];
        if (e.u >= 1) { e.st = 'form'; }
        if (e.st === 'enter' && rnd(S) < rate * .5 && e.y > 20 && e.y < 150) aim(S, e.x, e.y, 1.5 + n * .05, 0, 1);
      } else if (e.st === 'form') {
        formed++;
        const sp = slotPos(S, e); e.x = sp[0]; e.y = sp[1];
        if (S.waveT > 200 && !S.dead && rnd(S) < rate * (e.type === 'wasp' ? 1.6 : 1) * (live.length < 6 ? 3 : 1)) {   // dive
          const tx = S.px + (rnd(S) - .5) * 60; e.st = 'dive'; e.u = 0;
          e.p = [e.x, e.y, e.x + (e.x < W / 2 ? -50 : 50), e.y - 30, tx, 140, tx + (rnd(S) - .5) * 80, H + 16];
          e.sh = e.type === 'crab' ? 2 : 1; BB.sfx('nv_ebul');
        } else if (rnd(S) < rate * .35 && e.y < 120) { S.eb.push({ x: e.x, y: e.y + 4, vx: 0, vy: 1.6 + n * .06 }); }
      } else if (e.st === 'dive') {
        e.u += .0085 + n * .0004 + (e.type === 'wasp' ? .003 : 0);
        const q = bz(e.p, Math.min(1, e.u)); e.x = q[0]; e.y = q[1];
        if (e.sh && e.u > .32 && e.u < .6 && rnd(S) < .06) { e.sh--; if (e.type === 'crab') aim(S, e.x, e.y, 1.8 + n * .05, .32, 3); else aim(S, e.x, e.y, 2 + n * .06, 0, 1); }
        if (e.u >= 1) { e.st = 'return'; e.u = 0; const sp = slotPos(S, e); e.p = [e.x, -12, e.x, 30, sp[0], sp[1] - 30, sp[0], sp[1]]; e.x = e.p[0]; e.y = -12; }
      }
      // hits from shots
      for (const s of S.ps) if (!s.dead && Math.abs(s.x - e.x) < T.w / 2 + 1 && Math.abs(s.y - e.y) < T.h / 2 + 3) {
        s.dead = 1; e.hp--; e.fl = 4; if (e.hp <= 0) { kill(S, e, E); break; } else BB.sfx('hit'); }
      // ramming
      if (!e.dead && !S.dead && S.inv <= 0 && Math.abs(S.px - e.x) < 6 && Math.abs(S.py - e.y) < 6) { e.hp = 0; kill(S, e, E); hitPlayer(S, E); }
    }
    // the boss
    const B = S.boss;
    if (B) {
      B.t++; if (B.fl > 0) B.fl--;
      if (B.y < 52) B.y += .6; else {
        B.x = W / 2 + Math.sin(B.t * .012) * 60;
        const ph = B.hp < B.max * .4 ? 2 : B.hp < B.max * .75 ? 1 : 0, sp = 1.3 + n * .03;
        if (ph === 0 && B.t % 70 === 0) aim(S, B.x, B.y + 10, sp + .4, .2, 5);
        if (ph >= 1 && B.t % 110 === 0) for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + B.t * .01; S.eb.push({ x: B.x, y: B.y + 6, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp }); }
        if (ph >= 1 && B.t % 70 === 35) { aim(S, B.x - 14, B.y + 8, sp + .6, 0, 1); aim(S, B.x + 14, B.y + 8, sp + .6, 0, 1); }
        if (ph === 2 && B.t % 6 === 0 && (B.t % 160) < 70) { const a = Math.PI / 2 + Math.sin(B.t * .06) * 1.1; S.eb.push({ x: B.x, y: B.y + 10, vx: Math.cos(a) * (sp + .5), vy: Math.sin(a) * (sp + .5) }); }
        if (B.t % 40 === 0) BB.sfx('nv_ebul');
      }
      for (const s of S.ps) if (!s.dead && Math.abs(s.x - B.x) < 19 && Math.abs(s.y - B.y) < 10) { s.dead = 1; B.hp--; B.fl = 3; S.score += 10; S.bomb = Math.min(100, S.bomb + .4); if (B.hp % 4 === 0) BB.sfx('hit'); }
      if (!S.dead && S.inv <= 0 && Math.abs(S.px - B.x) < 18 && Math.abs(S.py - B.y) < 9) hitPlayer(S, E);
      if (B.hp <= 0) {
        const pts = 5000 + n * 1000; S.score += pts; E.pop(B.x, B.y, pts, 'Y'); S.boss = null;
        E.burst(B.x, B.y, ['w', 'Y', 'O', 'R', 'm', 'V'], 90, 3.2, 60); E.shake(14); E.flash('W', 12); BB.sfx('bigboom');
        S.eb = []; for (const e of S.en) if (!e.dead) kill(S, e, E);
      }
    }
    // enemy bullets
    for (const b of S.eb) { b.x += b.vx; b.y += b.vy; if (!S.dead && S.inv <= 0 && Math.abs(b.x - S.px) < 2.6 && Math.abs(b.y - (S.py + 1)) < 2.6) { b.dead = 1; hitPlayer(S, E); } }
    S.eb = S.eb.filter(b => !b.dead && b.y < H + 4 && b.y > -8 && b.x > -8 && b.x < W + 8);
    // power capsules
    for (const c of S.caps) { c.t++; c.y += .9; if (!S.dead && Math.abs(c.x - S.px) < 9 && Math.abs(c.y - S.py) < 9) { c.dead = 1; if (S.lv < 4) { S.lv++; E.pop(c.x, c.y - 8, 'POWER UP', 'C'); } else { S.score += 2000; E.pop(c.x, c.y - 8, 2000, 'Y'); } BB.sfx('power'); } }
    S.caps = S.caps.filter(c => !c.dead && c.y < H + 8);
    S.en = S.en.filter(e => !e.dead);
    if (S.score >= S.next1up) { S.lives++; S.next1up += S.next1up < 80000 ? 50000 : 100000; E.pop(W / 2, 150, '1UP', 'E'); BB.sfx('oneup'); }
    S.waveT++;
    if (!S.en.length && !S.boss && !S.dead) {
      if (!S.clearT) { S.clearT = 1; if (S.noMiss && S.wave > 0) { S.score += 2000; E.pop(W / 2, 130, 'NO MISS +2000', 'C'); } BB.sfx('clear'); }
      else if (++S.clearT > 70) { S.clearT = 0; newWave(S); }
    }
    S.stage = S.wave;
  },
  draw(S, D) {
    D.clear('z');
    // stars in three layers (from S.t alone, so a save needs nothing for them)
    for (let i = 0; i < 70; i++) { const l = i % 3, sp = [.25, .6, 1.3][l], x = (i * 73 + 11) % W, y = ((i * 131) % H + S.t * sp) % H;
      D.px(x, y, l === 2 ? 'w' : l === 1 ? 'G' : 'N'); if (l === 2 && S.bombT > 0) D.rect(x, y - 4, 1, 4, 'C'); }
    if (S.bombT > 0) D.ring(S.px, S.py, (40 - S.bombT) * 8, S.bombT & 2 ? 'C' : 'w');
    // capsules
    for (const c of S.caps) D.spr('nv_cap', c.x, c.y, { flash: (c.t >> 3) % 2 === 1 });
    // enemies
    const f = (S.t >> 4) % 2;
    for (const e of S.en) { if (e.st === 'wait') continue; const T = TYPES[e.type];
      D.spr(f ? T.spr + '2' : T.spr, e.x, e.y, { flash: e.fl > 0 });
      if (e.carrier && (S.t >> 2) % 2) D.frame(e.x - 7, e.y - 6, 14, 12, 'R'); }
    if (S.boss) { const B = S.boss; D.spr('nv_boss', B.x, B.y, { flash: B.fl > 0 && B.fl % 2 === 1 });
      if ((S.t >> 1) % 2) { D.rect(B.x - 4, B.y + 11, 1, 2 + (S.t % 3), 'Y'); D.rect(B.x + 3, B.y + 11, 1, 2 + (S.t % 3), 'Y'); }
      D.rect(40, 12, W - 80, 4, 'k'); D.rect(41, 13, (W - 82) * Math.max(0, B.hp / B.max), 2, B.hp < B.max * .4 ? 'R' : 'O'); }
    // player shots
    for (const s of S.ps) { D.rect(s.x - .5, s.y - 3, 1, 6, 'a'); D.rect(s.x - .5, s.y - 3, 1, 2, 'W'); }
    // the ship
    if (!S.dead && (S.inv <= 0 || (S.t >> 2) % 2)) {
      D.spr('nv_ship', S.px, S.py);
      const fl = 2 + (S.t % 3); D.rect(S.px - 1, S.py + 5, 2, fl, S.t % 2 ? 'O' : 'Y'); D.rect(S.px - 4, S.py + 5, 1, fl - 1, 'O'); D.rect(S.px + 3, S.py + 5, 1, fl - 1, 'O');
      D.px(S.px, S.py + 1, (S.t >> 2) % 2 ? 'W' : 'R');   // the hit core
    }
    // enemy bullets: a bright core with a dark rim (readable on any background)
    for (const b of S.eb) { D.rect(b.x - 2, b.y - 1, 4, 2, 'k'); D.rect(b.x - 1, b.y - 2, 2, 4, 'k'); D.rect(b.x - 1, b.y - 1, 2, 2, (S.t >> 2) % 2 ? 'Q' : 'p'); }
    // HUD + the NOVA meter
    BB.hud(S, { right: 'WAVE ' + S.wave, lives: Math.max(0, S.lives - (S.dead ? 0 : 1)), life: 'nv_mini', mult: S.mult });
    const full = S.bomb >= 100;
    D.rect(W - 62, H - 9, 58, 6, 'k'); D.rect(W - 61, H - 8, 56 * S.bomb / 100, 4, full ? ((S.t >> 3) % 2 ? 'C' : 'w') : 'c');
    D.text(full ? 'NOVA!' : 'NOVA', W - 66, H - 9, full ? 'C' : 'g', { a: 'r', sh: false });
  },
  icon(D, x, y, t) {
    for (let i = 0; i < 9; i++) D.px(x + (i * 11) % 32, y + ((i * 7 + t) % 32), 'G');
    D.spr('nv_wasp', x + 9, y + 8); D.spr('nv_drone', x + 23, y + 10);
    D.rect(x + 15, y + 15, 1, 4, 'a'); D.spr('nv_ship', x + 16, y + 25);
  },
  result: S => 'WAVE ' + S.wave,
});
BB.sprite('nv_mini', ['..k..', '.kCk.', 'kBCBk', 'kRkRk']);
})();
