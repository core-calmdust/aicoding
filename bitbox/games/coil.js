/* NEON COIL — snake, made snappy: turns are queued (two ahead) and a turn pressed late in a step moves at once;
   the body glides between cells. Eat bits in a row for a combo, grab the gold fruit before it fades, open the gate
   after 12 bits and slip through it. Hold B to dash (double speed, double points). */
(function () {
'use strict';
const { W, H, rnd } = BB;
const C = 8, COLS = 28, ROWS = 28, OY = 18;
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
// wall layouts, one per level (then they come round again, faster)
const LAYOUTS = [
  () => [],
  () => { const w = []; for (const [cx, cy] of [[7, 7], [20, 7], [7, 21], [20, 21]]) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) w.push([cx + x, cy + y]); return w; },
  () => { const w = []; for (let x = 6; x < 22; x++) if (x < 12 || x > 15) w.push([x, 14]); for (let y = 6; y < 23; y++) if (y < 12 || y > 16) w.push([14, y]); return w; },
  () => { const w = []; for (let x = 4; x < 24; x++) { w.push([x, 8]); w.push([x, 20]); } return w; },
  () => { const w = []; for (let x = 6; x < 22; x++) { if (x !== 13 && x !== 14) { w.push([x, 7]); w.push([x, 21]); } } for (let y = 7; y < 22; y++) if (y !== 14) { w.push([6, y]); w.push([21, y]); } return w; },
  () => { const w = []; for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) { w.push([3 + i * 4 + k, 5 + i * 3]); } for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) w.push([21 - i * 4 + k, 23 - i * 3]); return w; },
  () => { const w = []; for (let y = 5; y < 26; y += 5) for (let x = 4; x < 26; x += 5) { w.push([x, y]); w.push([x + 1, y]); w.push([x, y + 1]); w.push([x + 1, y + 1]); } return w; },
  () => { const w = []; for (let x = 4; x < 24; x++) w.push([x, 4]); for (let y = 4; y < 25; y++) w.push([23, y]); for (let x = 7; x < 24; x++) w.push([x, 24]); for (let y = 8; y < 25; y++) w.push([4, y]); for (let x = 4; x < 19; x++) w.push([x, 8]); for (let y = 8; y < 20; y++) w.push([19, y]); return w; },
  () => { const w = []; for (let y = 0; y < ROWS; y++) { if (y % 10 > 3) { w.push([9, y]); w.push([18, y]); } } for (let x = 0; x < COLS; x++) if (x % 9 > 2 && x % 9 < 7) w.push([x, 14]); return w; },
  () => { const w = []; for (let a = 0; a < 40; a++) { const r = 3 + a * .27, t = a * .5; w.push([Math.round(14 + Math.cos(t) * r), Math.round(14 + Math.sin(t) * r)]); } return w; },
];
const key = (x, y) => x + y * COLS;
function setup(S) {
  const L = (S.stage - 1) % LAYOUTS.length;
  S.wall = {}; LAYOUTS[L]().forEach(([x, y]) => { if (x >= 0 && x < COLS && y >= 0 && y < ROWS && !(y >= 13 && y <= 15 && x >= 3 && x <= 10)) S.wall[key(x, y)] = 1; });
  S.body = [[8, 14], [7, 14], [6, 14], [5, 14]]; S.ob = S.body.map(c => c.slice()); S.dir = 1; S.q = []; S.grow = 0; S.timer = 0;
  S.eaten = 0; S.gate = null; S.gold = null; S.goldT = 300 + ((rnd(S) * 300) | 0); S.dying = 0; S.food = null; place(S);
}
function free(S, x, y) { return !S.wall[key(x, y)] && !S.body.some(c => c[0] === x && c[1] === y) && !(S.food && S.food[0] === x && S.food[1] === y) && !(S.gold && S.gold.x === x && S.gold.y === y); }
function spot(S) { for (let i = 0; i < 400; i++) { const x = 1 + ((rnd(S) * (COLS - 2)) | 0), y = 1 + ((rnd(S) * (ROWS - 2)) | 0); const h = S.body[0]; if (free(S, x, y) && Math.abs(x - h[0]) + Math.abs(y - h[1]) > 3) return [x, y]; } return [1, 1]; }
function place(S) { S.food = null; S.food = spot(S); }
const interval = S => Math.max(3.2, 8.5 - (S.stage - 1) * .45 - Math.floor((S.stage - 1) / LAYOUTS.length) * 1) / (S.dash ? 2 : 1);
function advance(S, E) {
  if (S.q.length) { const d = S.q.shift(); if ((d + 2) % 4 !== S.dir) S.dir = d; }
  const h = S.body[0], nx = h[0] + DX[S.dir], ny = h[1] + DY[S.dir];
  S.ob = S.body.map(c => c.slice());
  // through the open gate: the level is done
  if (S.gate && S.gate.open && nx === S.gate.x && ny === S.gate.y) { S.body.unshift([nx, ny]); S.body.pop(); S.clearT = 1; BB.sfx('clear');
    const b = 500 * S.stage + S.body.length * 20; S.score += b; E.banner('LEVEL CLEAR', 90, 'E', 'BONUS ' + b); return; }
  const out = nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS;
  const hitSelf = S.body.slice(0, S.body.length - (S.grow ? 0 : 1)).some(c => c[0] === nx && c[1] === ny);
  if (out || S.wall[key(nx, ny)] || hitSelf) { die(S, E); return; }
  S.body.unshift([nx, ny]); if (S.grow > 0) S.grow--; else S.body.pop();
  BB.sfx('cl_step', { p: S.dir * 2 });
  if (S.food && nx === S.food[0] && ny === S.food[1]) {
    S.combo = S.comboT > 0 ? Math.min(5, S.combo + 1) : 1; S.comboT = 200;
    const p = 10 * S.stage * S.combo * (S.dash ? 2 : 1); S.score += p; S.grow += 2; S.eaten++;
    E.pop(nx * C + 4, OY + ny * C - 4, S.combo > 1 ? p + ' ×' + S.combo : p, S.combo > 2 ? 'O' : 'Y'); E.burst(nx * C + 4, OY + ny * C + 4, ['E', 'l', 'w'], 8, 1.3);
    BB.sfx('cl_eat', { p: S.combo * 2 });
    if (S.eaten >= 12 && !S.gate) { const side = (rnd(S) * 4) | 0, k = 3 + ((rnd(S) * 20) | 0);
      S.gate = { x: side === 1 ? COLS - 1 : side === 3 ? 0 : k, y: side === 0 ? 0 : side === 2 ? ROWS - 1 : k, open: 1 }; delete S.wall[key(S.gate.x, S.gate.y)];
      E.pop(W / 2, 120, 'GATE OPEN!', 'C'); BB.sfx('cl_gate'); S.food = null; }
    else if (!S.gate) place(S);
  }
  if (S.gold && nx === S.gold.x && ny === S.gold.y) { const p = 500 * S.stage; S.score += p; S.grow += 4; S.gold = null; E.pop(nx * C + 4, OY + ny * C - 6, p, 'Y'); BB.sfx('pick'); E.burst(nx * C + 4, OY + ny * C + 4, ['Y', 'O', 'w'], 16, 1.8); }
}
function die(S, E) { S.dying = 1; S.lives--; E.shake(7); BB.sfx('die'); for (const c of S.body) E.burst(c[0] * C + 4, OY + c[1] * C + 4, ['E', 'l', 'C'], 3, 1.4, 30); }
BB.add({
  id: 'coil', name: 'NEON COIL', color: '#3ccf62', ctrl: 'swipe', keys: { b: 1 },
  music: { bpm: 136, root: 55, scale: 'dorian', prog: [0, 0, 3, 4, 0, 0, 5, 4], bass: 'eighth', arp: 'up', drum: 'four', seed: 12, arpRate: 1, leadW: 'p25' },
  sfx: {
    cl_step: [{ w: 'p12', f: 220, d: .02, a: .03 }],
    cl_eat: [{ w: 'p25', f: [660, 1320], d: .08, a: .14 }],
    cl_gate: [{ w: 'p25', f: 523, d: .5, a: .14, arp: [0, 7, 12, 19, 24], ast: .06 }],
  },
  init(S) { Object.assign(S, { stage: 1, lives: 3, combo: 0, comboT: 0, clearT: 0, dash: 0 }); setup(S); },
  step(S, I, E) {
    if (S._banner !== S.stage) { S._banner = S.stage; E.banner('LEVEL ' + S.stage, 70, 'E'); }
    if (S.clearT) { if (++S.clearT > 90) { S.clearT = 0; S.stage++; setup(S); } return; }
    if (S.dying) { if (++S.dying > 70) { if (S.lives <= 0) { S.over = 1; return; } const e = S.eaten, g = S.gate; setup(S); S.eaten = e; if (g) { S.gate = g; S.food = null; } } return; }
    S.dash = I.b ? 1 : 0;
    // turns: queue up to two; a turn that comes late in the step moves now
    for (const d of I.dirs) { const last = S.q.length ? S.q[S.q.length - 1] : S.dir; if (d !== last && (d + 2) % 4 !== last && S.q.length < 2) S.q.push(d); }
    S.timer++;
    const iv = interval(S);
    if (S.timer >= iv || (S.q.length && S.timer >= iv * .55)) { S.timer = 0; advance(S, E); }
    if (S.comboT > 0 && --S.comboT === 0) S.combo = 0;
    if (!S.gold && --S.goldT <= 0) { const p = spot(S); S.gold = { x: p[0], y: p[1], t: 330 }; S.goldT = 500 + ((rnd(S) * 400) | 0); BB.sfx('pick'); }
    if (S.gold && --S.gold.t <= 0) S.gold = null;
  },
  draw(S, D) {
    D.clear('z');
    D.rect(0, OY, W, ROWS * C, 'd');
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if ((x + y) % 2 === 0) D.px(x * C + 4, OY + y * C + 4, 'n');
    // walls: neon blocks with a lit edge
    for (const k in S.wall) { const x = (k % COLS) * C, y = OY + Math.floor(k / COLS) * C; D.rect(x, y, C, C, 'c'); D.rect(x + 1, y + 1, C - 2, C - 2, 'N'); D.rect(x + 1, y + 1, C - 2, 1, 'C'); }
    D.frame(0, OY, W, ROWS * C, 'c');
    if (S.gate) { const x = S.gate.x * C, y = OY + S.gate.y * C, c = (S.t >> 2) % 2 ? 'W' : 'C'; D.rect(x, y, C, C, 'k'); D.frame(x, y, C, C, c); D.frame(x + 2, y + 2, C - 4, C - 4, c); }
    if (S.food) { const x = S.food[0] * C, y = OY + S.food[1] * C, p = (S.t >> 3) % 2; D.rect(x + 2 - p, y + 2 - p, 4 + p * 2, 4 + p * 2, 'Q'); D.rect(x + 3, y + 3, 2, 2, 'W'); }
    if (S.gold && (S.gold.t > 90 || (S.t >> 2) % 2)) { const x = S.gold.x * C, y = OY + S.gold.y * C; D.rect(x + 1, y + 2, 6, 5, 'o'); D.rect(x + 2, y + 1, 4, 6, 'y'); D.rect(x + 2, y + 2, 2, 2, 'Y'); D.px(x + 4, y, 'E'); }
    // the snake, gliding between cells
    const iv = interval(S), p = S.dying || S.clearT ? 1 : Math.min(1, S.timer / iv), n = S.body.length;
    for (let i = n - 1; i >= 0; i--) {
      const a = S.ob[i] || S.ob[S.ob.length - 1] || S.body[i], b = S.body[i];
      const x = (a[0] + (b[0] - a[0]) * p) * C, y = OY + (a[1] + (b[1] - a[1]) * p) * C;
      if (S.dying && (S.dying >> 2) % 2) continue;
      const c = i === 0 ? 'l' : (i % 4 < 2 ? 'E' : 'e');
      D.rect(x + 1, y + 1, C - 2, C - 2, 'k'); D.rect(x + 1, y + 1, C - 2, C - 2, c); if (i > 0) D.rect(x + 2, y + 2, C - 4, 1, 'l');
      if (i === 0) { const d = S.dir, ex = [[2, 2, 5, 2], [5, 2, 5, 5], [2, 5, 5, 5], [2, 2, 2, 5]][d];
        D.px(x + ex[0], y + ex[1], 'k'); D.px(x + ex[2], y + ex[3], 'k');
      }
    }
    if (S.dash && !S.dying && (S.t % 2)) { const t = S.body[n - 1]; D.px(t[0] * C + 4, OY + t[1] * C + 4, 'C'); }
    // the gate meter
    const need = 12, k = Math.min(need, S.eaten);
    BB.hud(S, { right: 'LEVEL ' + S.stage, rc: 'E', lives: S.lives - 1, mult: S.combo, mc: 'O' });
    D.text(S.gate ? 'GATE!' : 'BITS', W - 70, H - 7, S.gate ? 'C' : 'g', { a: 'r', sh: false });
    for (let i = 0; i < need; i++) D.rect(W - 66 + i * 5, H - 7, 4, 4, i < k ? 'E' : 'n');
  },
  icon(D, x, y, t) {
    D.rect(x, y, 32, 32, 'd');
    const pts = [[4, 26], [4, 20], [4, 14], [10, 14], [16, 14], [16, 8], [22, 8]];
    pts.forEach((p, i) => { D.rect(x + p[0], y + p[1], 6, 6, i === pts.length - 1 ? 'l' : i % 2 ? 'E' : 'e'); });
    D.rect(x + 25, y + 21, 4, 4, (t >> 3) % 2 ? 'Q' : 'p');
  },
  result: S => 'LEVEL ' + S.stage,
});
})();
