/* LANTERN KEEPER — a one-screen platformer in the dark. Collect every gem to clear the room. Ghosts can't be fought:
   flash the lantern (A) to freeze the ones nearby, then touch the frozen ones to catch them — catches from one flash
   double up. The jump is modern (coyote time, a buffered press, a short hop when released early). */
(function () {
'use strict';
const { W, H, rnd } = BB;
const T = 8, COLS = 28, ROWS = 28, OY = 16;
// rooms: platforms [x, y, length, kind ('#' stone, '=' one-way)], ghosts [x, y, type], start [x, y]
const ROOMS = [
  { p: [[3, 22, 7, '='], [18, 22, 7, '='], [9, 17, 10, '='], [2, 12, 7, '='], [19, 12, 7, '='], [10, 7, 8, '=']], g: [[14, 16, 'w'], [5, 11, 'w']], s: [13, 26] },
  { p: [[1, 22, 5, '#'], [22, 22, 5, '#'], [8, 22, 12, '='], [4, 17, 6, '='], [18, 17, 6, '='], [11, 13, 6, '#'], [2, 9, 6, '='], [20, 9, 6, '='], [9, 5, 10, '=']], g: [[13, 21, 'w'], [6, 16, 'w'], [20, 8, 'f']], s: [3, 26] },
  { p: [[5, 23, 4, '='], [12, 23, 4, '='], [19, 23, 4, '='], [1, 19, 4, '='], [8, 19, 4, '='], [16, 19, 4, '='], [23, 19, 4, '='], [5, 15, 4, '='], [12, 15, 4, '='], [19, 15, 4, '='], [1, 11, 4, '='], [8, 11, 4, '='], [16, 11, 4, '='], [23, 11, 4, '='], [10, 6, 8, '#']], g: [[13, 22, 'w'], [9, 18, 'j'], [17, 10, 'w'], [3, 4, 'f']], s: [2, 26] },
  { p: [[1, 23, 20, '='], [7, 19, 20, '='], [1, 15, 20, '='], [7, 11, 20, '='], [1, 7, 20, '=']], g: [[10, 22, 'w'], [16, 18, 'w'], [8, 14, 'w'], [18, 10, 'j'], [20, 3, 'f']], s: [24, 26] },
  { p: [[13, 4, 2, '#'], [13, 5, 2, '#'], [13, 6, 2, '#'], [13, 7, 2, '#'], [13, 8, 2, '#'], [13, 9, 2, '#'], [4, 23, 6, '='], [18, 23, 6, '='], [1, 18, 8, '='], [19, 18, 8, '='], [6, 13, 6, '='], [16, 13, 6, '='], [1, 8, 9, '='], [18, 8, 9, '=']], g: [[6, 17, 'j'], [21, 17, 'j'], [8, 12, 'w'], [17, 12, 'w'], [3, 3, 'f'], [24, 3, 'f']], s: [13, 26] },
  { p: [[3, 24, 3, '#'], [8, 21, 3, '#'], [13, 18, 3, '#'], [18, 15, 3, '#'], [23, 12, 3, '#'], [17, 9, 4, '='], [10, 9, 4, '='], [3, 9, 4, '='], [6, 5, 16, '='], [1, 15, 9, '=']], g: [[14, 17, 'w'], [4, 14, 'w'], [12, 8, 'j'], [10, 4, 'w'], [22, 3, 'f'], [5, 20, 'f']], s: [1, 26] },
];
const key = (x, y) => x + y * COLS;
function build(S) {
  const R = ROOMS[(S.stage - 1) % ROOMS.length];
  S.map = {}; S.gems = [];
  for (let x = 0; x < COLS; x++) { S.map[key(x, 0)] = '#'; S.map[key(x, ROWS - 1)] = '#'; }
  for (let y = 0; y < ROWS; y++) { S.map[key(0, y)] = '#'; S.map[key(COLS - 1, y)] = '#'; }
  delete S.map[key(13, 0)]; delete S.map[key(14, 0)];   // the portal the ghosts come through
  for (const [x, y, n, k] of R.p) for (let i = 0; i < n; i++) S.map[key(x + i, y)] = k;
  // gems above the platforms and along the floor
  const gm = {};
  for (const [x, y, n] of R.p) for (let i = 1; i < n; i += 3) { const gx = x + i, gy = y - 2; if (gy > 1 && !S.map[key(gx, gy)] && !S.map[key(gx, gy + 1)]) gm[key(gx, gy)] = [gx, gy]; }
  for (let x = 3; x < COLS - 3; x += 4) gm[key(x, ROWS - 3)] = [x, ROWS - 3];
  S.gems = Object.values(gm).map(([x, y]) => ({ x, y }));
  S.ghosts = R.g.map(([x, y, k], i) => mkGhost(S, x, y, k, i));
  S.respawn = []; S.px = R.s[0] * T + 4; S.py = OY + R.s[1] * T + T; S.vx = 0; S.vy = 0; S.ground = 0; S.dead = 0; S.inv = 90;
}
function mkGhost(S, x, y, k, i) { return { x: x * T + 4, y: OY + y * T + T, vx: (i % 2 ? -1 : 1) * (.42 + S.stage * .04) * (k === 'j' ? 1.2 : 1), vy: 0, k, fz: 0, ph: i * 1.7, jt: 60 + i * 20 }; }
const tile = (S, px, py) => { const x = Math.floor(px / T), y = Math.floor((py - OY) / T); if (x < 0 || x >= COLS) return '#'; if (y < 0) return null; return S.map[key(x, y)] || null; };
const solid = (S, px, py) => tile(S, px, py) === '#';
// move a 6×11 box (feet at x, y) with the tiles: returns on-ground
function moveBody(o, S, drop) {
  o.x += o.vx;
  for (const sy of [o.y - 1, o.y - 6, o.y - 10]) { if (o.vx > 0 && solid(S, o.x + 3, sy)) { o.x = Math.floor((o.x + 3) / T) * T - 3.01; o.vx = 0; } if (o.vx < 0 && solid(S, o.x - 3, sy)) { o.x = Math.floor((o.x - 3) / T) * T + T + 3.01; o.vx = 0; } }
  const y0 = o.y; o.y += o.vy; let g = false;
  if (o.vy >= 0) { const ty = Math.floor((o.y - OY) / T), top = ty * T + OY;
    for (const sx of [o.x - 2.5, o.x + 2.5]) { const t = tile(S, sx, o.y); if (t === '#' || (t === '=' && !drop && y0 <= top + .01)) { o.y = top; o.vy = 0; g = true; break; } } }
  else for (const sx of [o.x - 2.5, o.x + 2.5]) if (solid(S, sx, o.y - 11)) { o.y = Math.floor((o.y - 11 - OY) / T) * T + T + OY + 11; o.vy = 0; }
  return g;
}
let MASK = null;
function mask() {
  if (MASK) return MASK;
  const cv = document.createElement('canvas'); cv.width = W * 2; cv.height = H * 2; const x = cv.getContext('2d'), id = x.createImageData(cv.width, cv.height), d = id.data;
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let j = 0; j < cv.height; j++) for (let i = 0; i < cv.width; i++) { const r = Math.hypot(i - W, j - H), lv = Math.max(0, Math.min(1, (r - 42) / 58)) * 16.5;
    const o = (j * cv.width + i) * 4; if (lv > B[(j % 4) * 4 + (i % 4)]) { d[o] = 5; d[o + 1] = 7; d[o + 2] = 13; d[o + 3] = 236; } }
  x.putImageData(id, 0, 0); return (MASK = cv);
}
BB.add({
  id: 'lantern', name: 'LANTERN', color: '#ffb35c', ctrl: 'pad', keys: { a: 1, b: 1 },
  music: { bpm: 96, root: 52, scale: 'phryg', prog: [0, 1, 0, 6, 0, 1, 3, 4], bass: 'half', arp: 'up', drum: 'half', seed: 44, leadW: 'tri', dens: .35, arpW: 'p25' },
  sfx: { lt_flash: [{ w: 'saw', f: [200, 2400], d: .25, a: .16 }, { w: 'noise', hp: 3000, d: .3, a: .14 }], lt_gem: [{ w: 'tri', f: 1568, d: .06, a: .2 }, { w: 'tri', f: 2093, d: .1, a: .2, at: .05 }], lt_catch: [{ w: 'p25', f: [700, 1400], d: .15, a: .15 }] },
  sprites: {
    lt_kid: ['..kkkk..', '.kOOOOk.', 'kOsssskk', 'kskskskk', '.ksssk..', 'kBBBBBk.', 'kBBwBBk.', 'kBBBBBk.', '.kbbbk..', '.kb.bk..', '.kk.kk..'],
    lt_kid2: ['..kkkk..', '.kOOOOk.', 'kOsssskk', 'kskskskk', '.ksssk..', 'kBBBBBk.', 'kBBwBBk.', 'kBBBBBk.', '.kbbbk..', 'kb...bk.', 'kk...kk.'],
    lt_gh: ['..kkkk..', '.kmmmmk.', 'kmmmmmmk', 'kmWkmWkk', 'kmmmmmmk', 'kmmmmmmk', 'kmkmmkmk', '.k.kk.k.'],
    lt_gh2: ['..kkkk..', '.kmmmmk.', 'kmmmmmmk', 'kmWkmWkk', 'kmmmmmmk', 'kmmmmmmk', 'kkmkkmkk', 'k.k..k.k'],
    lt_ice: ['..kkkk..', '.kaaaak.', 'kaaaaaak', 'kaCkaCkk', 'kaaaaaak', 'kaaaaaak', 'kakaakak', '.k.kk.k.'],
  },
  init(S) { Object.assign(S, { stage: 1, lives: 3, cool: 0, flashT: 0, chain: 0, coyote: 0, jbuf: 0, face: 1, clearT: 0 }); build(S); },
  step(S, I, E) {
    if (S._banner !== S.stage) { S._banner = S.stage; E.banner('ROOM ' + S.stage, 70, 'O', 'COLLECT ALL GEMS'); }
    if (S.clearT) { if (++S.clearT > 90) { S.clearT = 0; S.stage++; build(S); } return; }
    if (S.dead) { if (++S.deadT > 70) { if (S.lives <= 0) { S.over = 1; return; } S.dead = 0; S.inv = 120; const R = ROOMS[(S.stage - 1) % ROOMS.length]; S.px = R.s[0] * T + 4; S.py = OY + R.s[1] * T + T; S.vx = S.vy = 0; } return; }
    // run
    const acc = S.ground ? .32 : .2, max = 1.65;
    if (I.l) { S.vx = Math.max(-max, S.vx - acc); S.face = -1; } else if (I.r) { S.vx = Math.min(max, S.vx + acc); S.face = 1; } else S.vx *= S.ground ? .7 : .92;
    if (Math.abs(S.vx) < .05) S.vx = 0;
    // jump: B, up, or a tap of the screen; coyote time and a buffered press
    if (I.bp || I.up) S.jbuf = 7; else if (S.jbuf > 0) S.jbuf--;
    if (S.ground) S.coyote = 6; else if (S.coyote > 0) S.coyote--;
    const drop = false;
    if (S.jbuf && S.coyote) { if (I.d && tile(S, S.px, S.py) === '=') { S.py += 2; S.vy = .5; } else { S.vy = -4.15; BB.sfx('jump'); } S.jbuf = 0; S.coyote = 0; }
    if (S.vy < 0 && !(I.b || I.u)) S.vy += .32;   // let go early: a short hop
    S.vy = Math.min(4.6, S.vy + .22);
    const o = { x: S.px, y: S.py, vx: S.vx, vy: S.vy }, wasAir = !S.ground;
    S.ground = moveBody(o, S, drop) ? 1 : 0; S.px = o.x; S.py = o.y; S.vx = o.vx; S.vy = o.vy;
    if (S.ground && wasAir && S.vy === 0) BB.sfx('land');
    if (S.inv > 0) S.inv--;
    // the lantern
    if (S.cool > 0) S.cool--;
    if (I.ap && S.cool <= 0) { S.cool = 110; S.flashT = 24; S.chain = 0; BB.sfx('lt_flash'); E.flash('Y', 4);
      for (const g of S.ghosts) if (Math.hypot(g.x - S.px, g.y - 5 - (S.py - 5)) < 50) { g.fz = 200; E.burst(g.x, g.y - 4, ['a', 'C', 'w'], 6, 1); } }
    if (S.flashT > 0) S.flashT--;
    // gems
    for (const gm of S.gems) if (!gm.got && Math.abs(gm.x * T + 4 - S.px) < 6 && Math.abs(OY + gm.y * T + 4 - (S.py - 5)) < 8) { gm.got = 1; S.score += 50; BB.sfx('lt_gem'); E.burst(gm.x * T + 4, OY + gm.y * T + 4, ['Y', 'w', 'C'], 6, 1); }
    S.gems = S.gems.filter(g => !g.got);
    // ghosts
    for (const g of S.ghosts) {
      if (g.fz > 0) { g.fz--; if (Math.abs(g.x - S.px) < 7 && Math.abs(g.y - S.py) < 10) { g.caught = 1; S.chain++; const p = 200 * Math.pow(2, Math.min(4, S.chain - 1)); S.score += p; E.pop(g.x, g.y - 12, p, S.chain > 1 ? 'O' : 'Y'); BB.sfx('lt_catch', { p: S.chain * 2 }); E.burst(g.x, g.y - 4, ['m', 'w', 'a'], 18, 1.6); S.respawn.push({ k: g.k, t: 360 }); } continue; }
      g.ph += .05;
      if (g.k === 'f') { const dx = S.px - g.x, dy = (S.py - 6) - g.y, d = Math.hypot(dx, dy) || 1, sp = .35 + S.stage * .03; g.x += dx / d * sp + Math.cos(g.ph) * .3; g.y += dy / d * sp + Math.sin(g.ph * 1.3) * .4; }
      else {
        const o2 = { x: g.x, y: g.y, vx: g.vx, vy: g.vy };
        const gnd = moveBody(o2, S, false); const vx0 = g.vx; g.x = o2.x; g.y = o2.y; g.vy = Math.min(4, o2.vy + .2);
        if (o2.vx === 0) g.vx = -vx0; else g.vx = vx0;
        if (gnd) { const ahead = g.x + Math.sign(g.vx) * 5; if (!tile(S, ahead, g.y + 2)) { if (g.k === 'j' && rnd(S) < .5) { g.vy = -3.6; } else g.vx = -g.vx; } }
        if (g.k === 'j' && gnd && --g.jt <= 0) { g.jt = 80 + ((rnd(S) * 80) | 0); g.vy = -3.9; }
      }
      if (!S.dead && S.inv <= 0 && Math.abs(g.x - S.px) < 6 && Math.abs(g.y - S.py) < 9) { S.dead = 1; S.deadT = 0; S.lives--; E.shake(7); BB.sfx('die'); E.burst(S.px, S.py - 6, ['O', 'Y', 'B', 'w'], 30, 2); }
    }
    S.ghosts = S.ghosts.filter(g => !g.caught);
    for (const r of S.respawn) if (--r.t <= 0) { r.done = 1; S.ghosts.push(mkGhost(S, 13.5, 0, r.k, S.t)); S.ghosts[S.ghosts.length - 1].vy = 1; }
    S.respawn = S.respawn.filter(r => !r.done);
    if (!S.gems.length) { S.clearT = 1; const b = 1000 * S.stage; S.score += b; E.banner('ROOM CLEAR', 90, 'Y', 'BONUS ' + b); BB.sfx('clear'); }
  },
  draw(S, D) {
    D.clear('k');
    // the back wall: bricks
    for (let y = OY; y < OY + ROWS * T; y += 6) for (let x = ((y / 6) % 2) * 6; x < W; x += 12) D.rect(x, y, 11, 5, 'd');
    for (const k in S.map) { const x = (k % COLS) * T, y = OY + Math.floor(k / COLS) * T, t = S.map[k];
      if (t === '#') { D.rect(x, y, T, T, 'g'); D.rect(x, y, T, 1, 'G'); D.rect(x, y + T - 1, T, 1, 'N'); D.px(x + 2, y + 3, 'N'); D.px(x + 5, y + 5, 'N'); }
      else { D.rect(x, y, T, 3, 'T'); D.rect(x, y, T, 1, 'O'); D.rect(x, y + 3, T, 1, 't'); if ((k % 3) === 0) D.px(x + 3, y + 4, 'e'); } }
    // portal
    D.rect(13 * T, OY - 2, 16, 4, (S.t >> 3) % 2 ? 'v' : 'V');
    // gems
    for (const g of S.gems) { const x = g.x * T + 4, y = OY + g.y * T + 4 + ((S.t >> 4) + g.x) % 2; D.rect(x - 2, y - 1, 5, 3, 'c'); D.rect(x - 1, y - 2, 3, 5, 'C'); D.px(x - 1, y - 1, 'W'); }
    // ghosts
    const f = (S.t >> 4) % 2;
    for (const g of S.ghosts) { const fz = g.fz > 0; const bob = fz ? 0 : Math.round(Math.sin(g.ph * 2)); D.spr(fz ? 'lt_ice' : f ? 'lt_gh2' : 'lt_gh', g.x, g.y - 4 + bob, { flip: g.vx < 0 || (g.k === 'f' && g.x > S.px), a: fz && g.fz < 50 && (S.t >> 2) % 2 ? .5 : g.k === 'f' ? .8 : 1 }); }
    // the keeper
    if (!S.dead && (S.inv <= 0 || (S.t >> 2) % 2)) {
      D.spr(S.ground && Math.abs(S.vx) > .3 && (S.t >> 3) % 2 ? 'lt_kid2' : 'lt_kid', S.px, S.py - 6, { flip: S.face < 0 });
      const lx = S.px + S.face * 5, ly = S.py - 6; D.rect(lx - 1, ly - 1, 3, 4, 'k'); D.rect(lx - 1, ly, 3, 2, S.cool > 0 ? 'O' : 'Y'); D.px(lx, ly - 2, 'g'); }
    // darkness — a dithered pool of light around the lantern (bigger while it flashes)
    if (!S.flashT) D.g.drawImage(mask(), Math.round(S.px - W), Math.round(S.py - 6 - H));
    else D.ring(S.px, S.py - 6, (24 - S.flashT) * 2.4, (S.flashT >> 1) % 2 ? 'Y' : 'W');
    // things that glow in the dark
    for (const g of S.ghosts) if (g.fz <= 0) { D.px(g.x - 2, g.y - 5, 'W'); D.px(g.x + 1, g.y - 5, 'W'); }
    for (const gm of S.gems) if (((S.t >> 3) + gm.x + gm.y) % 5 === 0) D.px(gm.x * T + 4, OY + gm.y * T + 3, 'a');
    if (S.dead) D.spr('lt_kid', S.px, S.py - 6, { flash: (S.deadT >> 2) % 2 === 1 });
    BB.hud(S, { right: 'ROOM ' + S.stage, rc: 'O', lives: S.lives - 1 });
    const k = 1 - S.cool / 110; D.rect(W - 60, H - 8, 56, 5, 'k'); D.rect(W - 59, H - 7, 54 * k, 3, k >= 1 ? 'Y' : 'o'); D.text('LIGHT', W - 64, H - 9, k >= 1 ? 'Y' : 'g', { a: 'r', sh: false });
    D.text('GEM ' + S.gems.length, 96, H - 9, 'C', { a: 'c' });
  },
  icon(D, x, y, t) {
    D.rect(x, y, 32, 32, 'k'); D.rect(x + 2, y + 22, 28, 3, 'T'); D.rect(x + 2, y + 22, 28, 1, 'O');
    D.spr('lt_kid', x + 10, y + 16); D.rect(x + 14, y + 14, 3, 3, 'Y');
    D.spr((t >> 3) % 2 ? 'lt_ice' : 'lt_gh', x + 25, y + 10); D.rect(x + 4, y + 4, 3, 3, 'C');
  },
  result: S => 'ROOM ' + S.stage,
});
})();
