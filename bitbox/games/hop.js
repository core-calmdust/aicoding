/* PIXEL HOP — a one-button platformer. The runner runs by itself and turns at walls; you only jump (tap / A). Tap again
   in the air for a second jump, hold for a higher one. Take every coin, then reach the door. Springs throw you high,
   spikes send you back to the start of the room (the coins you took stay taken). */
(function () {
'use strict';
const { W, H } = BB;
const T = 8, COLS = 28, ROWS = 28, OY = 16;
const ROOMS = [
  { p: [[5, 22, 6], [16, 22, 7], [9, 17, 10], [2, 12, 6], [20, 12, 6], [10, 8, 8]], e: [14, 7], st: [3, 26] },
  { p: [[3, 21, 5], [12, 19, 4], [20, 21, 5], [7, 14, 14], [21, 10, 6]], sp: [[8, 26, 3], [17, 26, 3]], e: [24, 9], st: [2, 26] },
  { p: [[1, 10, 8], [19, 10, 8], [10, 16, 8], [11, 5, 6]], sp: [[10, 26, 8], [12, 15, 4]], spr: [[6, 26], [21, 26]], e: [14, 4], st: [2, 26] },
  { p: [[3, 23, 4], [9, 20, 4], [15, 17, 4], [21, 14, 4], [15, 11, 4], [9, 8, 4], [2, 5, 5]], sp: [[7, 26, 20]], e: [3, 4], st: [2, 26] },
  { p: [[6, 6, 2], [6, 7, 2], [6, 8, 2], [6, 9, 2], [6, 10, 2], [6, 11, 2], [6, 12, 2], [6, 13, 2], [6, 14, 2], [6, 15, 2], [6, 16, 2], [6, 17, 2], [6, 18, 2], [6, 19, 2], [6, 20, 2], [20, 6, 2], [20, 7, 2], [20, 8, 2], [20, 9, 2], [20, 10, 2], [20, 11, 2], [20, 12, 2], [20, 13, 2], [20, 14, 2], [20, 15, 2], [20, 16, 2], [20, 17, 2], [20, 18, 2], [20, 19, 2], [20, 20, 2], [1, 22, 3], [24, 22, 3], [1, 16, 3], [24, 16, 3], [1, 10, 3], [24, 10, 3], [11, 18, 6], [11, 12, 6], [10, 5, 8]], sp: [[8, 26, 12], [11, 11, 1], [16, 11, 1]], e: [13, 4], st: [2, 26] },
  { p: [[2, 23, 3], [7, 20, 2], [12, 22, 3], [17, 19, 2], [22, 22, 3], [24, 15, 3], [18, 13, 3], [12, 15, 3], [6, 13, 3], [1, 8, 4], [8, 6, 14]], sp: [[5, 26, 21], [13, 5, 4]], spr: [[1, 26]], e: [20, 5], st: [2, 26] },
  { p: [[4, 20, 20], [4, 13, 20], [4, 6, 20]], sp: [[9, 19, 2], [17, 19, 2], [12, 12, 2], [20, 12, 2], [6, 12, 2], [10, 26, 3], [18, 26, 3]], spr: [[2, 26], [25, 26], [2, 19], [25, 19], [2, 12], [25, 12]], e: [14, 5], st: [6, 26] },
  { p: [[3, 24, 2], [7, 21, 2], [11, 18, 2], [15, 15, 2], [19, 12, 2], [23, 9, 2], [17, 6, 3], [10, 6, 3], [3, 6, 3]], sp: [[1, 26, 26]], spr: [], e: [4, 5], st: [1, 25] },
];
const key = (x, y) => x + y * COLS;
function build(S) {
  const R = ROOMS[(S.stage - 1) % ROOMS.length], mir = Math.floor((S.stage - 1) / ROOMS.length) % 2 === 1, mx = x => mir ? COLS - 1 - x : x;
  S.map = {};
  for (let x = 0; x < COLS; x++) { S.map[key(x, 0)] = '#'; S.map[key(x, ROWS - 1)] = '#'; }
  for (let y = 0; y < ROWS; y++) { S.map[key(0, y)] = '#'; S.map[key(COLS - 1, y)] = '#'; }
  for (const [x, y, n] of R.p) for (let i = 0; i < n; i++) S.map[key(mx(x + i), y)] = '#';
  for (const [x, y, n] of R.sp || []) for (let i = 0; i < n; i++) if (!S.map[key(mx(x + i), y)]) S.map[key(mx(x + i), y)] = '^';
  for (const [x, y] of R.spr || []) S.map[key(mx(x), y)] = 'S';
  const cm = {};
  for (const [x, y, n] of R.p) for (let i = 0; i < n; i += 2) { const cx = mx(x + i), cy = y - 2; if (cy > 1 && !S.map[key(cx, cy)] && !S.map[key(cx, cy + 1)]) cm[key(cx, cy)] = [cx, cy]; }
  for (let x = 3; x < COLS - 3; x += 3) if (!S.map[key(x, ROWS - 2)]) cm[key(x, ROWS - 4)] = [x, ROWS - 4];
  S.coins = Object.values(cm).map(([x, y]) => ({ x, y }));
  S.door = [mx(R.e[0]), R.e[1]]; S.start = [mx(R.st[0]), R.st[1]]; S.time = 3600;
  spawn(S);
}
function spawn(S) { S.px = S.start[0] * T + 4; S.py = OY + (S.start[1] + 1) * T; S.vx = S.dir0 = 1; S.vy = 0; S.air = 0; S.jumps = 0; S.dead = 0; S.ground = 0; S.coy = 0; S.buf = 0; }
const tile = (S, px, py) => { const x = Math.floor(px / T), y = Math.floor((py - OY) / T); if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return '#'; return S.map[key(x, y)] || null; };
const solid = (S, x, y) => { const t = tile(S, x, y); return t === '#' || t === 'S'; };
function die(S, E) { S.dead = 1; S.deadT = 0; S.lives--; S.deaths++; E.shake(6); BB.sfx('die'); E.burst(S.px, S.py - 5, ['y', 'O', 'w', 'R'], 26, 2); }
BB.add({
  id: 'hop', name: 'PIXEL HOP', color: '#ffd93b', ctrl: 'one', keys: { a: 1 },
  music: { bpm: 150, root: 64, scale: 'major', prog: [0, 5, 3, 4, 0, 5, 1, 4], bass: 'oct', arp: 'up', drum: 'four', seed: 88, leadW: 'p12', dens: .6 },
  sfx: { hp_jump: [{ w: 'p25', f: [420, 900], d: .09, a: .12 }], hp_jump2: [{ w: 'p25', f: [700, 1400], d: .09, a: .12 }], hp_coin: [{ w: 'p25', f: 1319, d: .05, a: .13 }, { w: 'p25', f: 1976, d: .12, a: .13, at: .05 }], hp_spring: [{ w: 'tri', f: [200, 1200], d: .25, a: .3 }], hp_door: [{ w: 'p25', f: 523, d: .7, a: .16, arp: [0, 4, 7, 12, 16, 19, 24], ast: .06 }] },
  sprites: {
    hp_run1: ['..kkkkk.', '.kyyyyyk', 'kyykykyk', 'kyyyyyyk', 'kyRRRRyk', '.kkkkkk.', '.kO..Ok.', 'kk....kk'],
    hp_run2: ['..kkkkk.', '.kyyyyyk', 'kyykykyk', 'kyyyyyyk', 'kyRRRRyk', '.kkkkkk.', '..kOOk..', '..kkkk..'],
    hp_jump: ['.kkkkkk.', 'kyyyyyyk', 'kyykykyk', 'kyyyyyyk', 'kyyRRyyk', 'kkkkkkkk', 'kO....Ok', '........'],
  },
  init(S) { Object.assign(S, { stage: 1, lives: 3, deaths: 0, clearT: 0 }); build(S); },
  step(S, I, E) {
    if (S._banner !== S.stage) { S._banner = S.stage; E.banner('ROOM ' + S.stage, 60, 'Y', S.stage === 1 ? 'TAP TO JUMP' : null); }
    if (S.clearT) { if (++S.clearT > 80) { S.clearT = 0; S.stage++; if ((S.stage - 1) % 3 === 0) { S.lives++; E.pop(W / 2, 140, '1UP', 'E'); BB.sfx('oneup'); } build(S); } return; }
    if (S.dead) { if (++S.deadT > 50) { if (S.lives <= 0) { S.over = 1; return; } spawn(S); } return; }
    if (--S.time <= 0) { die(S, E); S.time = 3600; return; }
    // run (it turns at walls)
    const sp = 1.2 + Math.min(.5, Math.floor((S.stage - 1) / ROOMS.length) * .15);
    S.vx = S.dir0 * sp;
    if (I.ap) S.buf = 6; else if (S.buf > 0) S.buf--;
    if (S.ground) { S.coy = 5; S.jumps = 0; } else if (S.coy > 0) S.coy--;
    if (S.buf) { if (S.coy) { S.vy = -3.55; S.coy = 0; S.buf = 0; BB.sfx('hp_jump'); E.burst(S.px, S.py, ['G', 'w'], 4, .8); } else if (S.jumps < 1) { S.vy = -3.15; S.jumps++; S.buf = 0; BB.sfx('hp_jump2'); E.burst(S.px, S.py - 2, ['y', 'w'], 6, 1); } }
    if (S.vy < -1 && !I.a) S.vy += .25;   // a short hop when let go
    S.vy = Math.min(4.5, S.vy + .2);
    // horizontal
    S.px += S.vx;
    for (const yy of [S.py - 1, S.py - 4, S.py - 7]) { if (S.vx > 0 && solid(S, S.px + 3, yy)) { S.px = Math.floor((S.px + 3) / T) * T - 3.01; S.dir0 = -1; } else if (S.vx < 0 && solid(S, S.px - 3, yy)) { S.px = Math.floor((S.px - 3) / T) * T + T + 3.01; S.dir0 = 1; } }
    // vertical
    const y0 = S.py; S.py += S.vy; S.ground = 0;
    if (S.vy >= 0) { for (const xx of [S.px - 2.5, S.px + 2.5]) { const t = tile(S, xx, S.py); if (t === '#' || t === 'S') { const top = Math.floor((S.py - OY) / T) * T + OY; if (y0 <= top + .01 || t === '#') { S.py = top; if (t === 'S') { S.vy = -5.6; S.jumps = 0; BB.sfx('hp_spring'); E.burst(S.px, S.py, ['E', 'l'], 6, 1); } else { if (S.vy > 2) BB.sfx('land'); S.vy = 0; S.ground = 1; } break; } } } }
    else for (const xx of [S.px - 2.5, S.px + 2.5]) if (solid(S, xx, S.py - 8)) { S.py = Math.floor((S.py - 8 - OY) / T) * T + T + OY + 8; S.vy = 0; }
    // spikes
    for (const [xx, yy] of [[S.px - 2, S.py - 1], [S.px + 2, S.py - 1], [S.px, S.py - 6]]) { if (tile(S, xx, yy) === '^') { const ty = Math.floor((yy - OY) / T) * T + OY; if (yy > ty + 3) { die(S, E); return; } } }
    // coins
    for (const c of S.coins) if (!c.got && Math.abs(c.x * T + 4 - S.px) < 6 && Math.abs(OY + c.y * T + 4 - (S.py - 4)) < 7) { c.got = 1; S.score += 100; BB.sfx('hp_coin'); E.burst(c.x * T + 4, OY + c.y * T + 4, ['Y', 'y', 'w'], 6, 1); }
    S.coins = S.coins.filter(c => !c.got);
    // the door
    if (!S.coins.length && Math.abs(S.door[0] * T + 4 - S.px) < 6 && Math.abs(OY + (S.door[1] + 1) * T - S.py) < 6) {
      const b = 1000 * S.stage + Math.floor(S.time / 6) * 5; S.score += b; S.clearT = 1; E.banner('CLEAR!', 70, 'Y', 'BONUS ' + b); BB.sfx('hp_door'); }
  },
  draw(S, D) {
    D.clear('z');
    for (let y = OY; y < OY + ROWS * T; y += 16) for (let x = 0; x < W; x += 16) D.rect(x + ((y / 16) % 2) * 8, y, 8, 8, 'd');
    for (const k in S.map) { const x = (k % COLS) * T, y = OY + Math.floor(k / COLS) * T, t = S.map[k];
      if (t === '#') { D.rect(x, y, T, T, 'c'); D.rect(x, y, T, 1, 'a'); D.rect(x, y + 1, T, 1, 'C'); D.rect(x, y + T - 1, T, 1, 'b'); D.px(x + 3, y + 4, 'b'); }
      else if (t === '^') { for (let i = 0; i < 2; i++) { D.rect(x + i * 4 + 1, y + 4, 2, 4, 'G'); D.px(x + i * 4 + 1, y + 3, 'w'); D.rect(x + i * 4, y + 6, 4, 2, 'G'); } }
      else if (t === 'S') { const sq = S.t % 30 < 4 ? 1 : 0; D.rect(x, y + 6, T, 2, 'g'); D.rect(x + 1, y + 3 + sq, 6, 1, 'E'); D.rect(x + 2, y + 4 + sq, 4, 2, 'e'); D.rect(x, y + 2 + sq, T, 2, 'l'); } }
    // the door: shut until the last coin is taken
    const dx = S.door[0] * T, dy = OY + (S.door[1] - 1) * T, open = !S.coins.length;
    D.rect(dx - 1, dy, 10, 16, 'k'); D.rect(dx, dy + 1, 8, 15, open ? ((S.t >> 3) % 2 ? 'Y' : 'O') : 't'); if (!open) { D.rect(dx + 1, dy + 2, 6, 13, 'T'); D.px(dx + 5, dy + 9, 'y'); } else D.rect(dx + 2, dy + 3, 4, 13, 'k');
    for (const c of S.coins) { const x = c.x * T + 4, y = OY + c.y * T + 4, w = [3, 2, 1, 2][((S.t >> 3) + c.x) % 4]; D.rect(x - w, y - 3, w * 2 + 1, 7, 'o'); D.rect(x - w + 1, y - 2, Math.max(1, w * 2 - 1), 5, 'y'); }
    if (!S.dead) { const s = !S.ground ? 'hp_jump' : (S.t >> 3) % 2 ? 'hp_run1' : 'hp_run2'; D.spr(s, S.px, S.py - 4, { flip: S.dir0 < 0 }); }
    const tw = Math.round(56 * S.time / 3600); D.rect(W - 62, H - 8, 58, 5, 'k'); D.rect(W - 61, H - 7, tw, 3, S.time < 900 ? 'R' : 'y');
    BB.hud(S, { right: 'ROOM ' + S.stage, lives: S.lives - 1 });
    D.text('COIN ' + S.coins.length, W / 2, H - 9, open ? 'Y' : 'G', { a: 'c' });
  },
  icon(D, x, y, t) {
    D.rect(x, y, 32, 32, 'z'); D.rect(x, y + 26, 32, 6, 'c'); D.rect(x, y + 26, 32, 1, 'a');
    const j = Math.abs(Math.sin(t * .08)) * 10; D.spr('hp_jump', x + 12, y + 20 - j);
    D.rect(x + 24, y + 6, 3, 6, 'o'); D.rect(x + 25, y + 7, 1, 4, 'y'); D.rect(x + 21, y + 23, 8, 3, 'G');
  },
  result: S => 'ROOM ' + S.stage,
});
})();
