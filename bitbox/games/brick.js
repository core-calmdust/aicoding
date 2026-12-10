/* BRICK BLOOM — block breaker. 16 hand-drawn stages (then they come back harder), steel, gold and bomb bricks,
   capsules (wide, multi, slow, laser, catch, barrier, 1UP) and a "bloom" chain: every brick hit before the ball touches the
   paddle again is worth more. The paddle angle depends on where the ball lands on it. */
(function () {
'use strict';
const { W, H, rnd } = BB;
const COLS = 16, BW = 13, BH = 7, X0 = 8, Y0 = 26, PY = 232;
const MAPS = [
  ['', '', 'rrrrrrrrrrrrrrrr', 'oooooooooooooooo', 'yyyyyyyyyyyyyyyy', 'gggggggggggggggg', 'cccccccccccccccc', 'bbbbbbbbbbbbbbbb'],
  ['', '.......vv.......', '......vccv......', '.....vcyycv.....', '....vcy**ycv....', '...vcyyyyyycv...', '....vcyyyycv....', '.....vcyycv.....', '......vccv......', '.......vv.......'],
  ['', '..rrr......rrr..', '.rpppr....rpppr.', 'rpppppr..rpppppr', 'rpppppprrpppppr.', 'rppppppppppppppr', '.rpppppppppppr..', '..rpppppppppr...', '...rppp*pppr....', '....rpppppr.....', '.....rpppr......', '......rpr.......'],
  ['', 'SSSSSSSSSSSSSSSS', 'b..............b', 'b.cccccccccccc.b', 'b.c..........c.b', 'b.c.yyyyyyyy.c.b', 'b.c.y.*..*.y.c.b', 'b.c.yyyyyyyy.c.b', 'b.c..........c.b', 'b.cccccccccccc.b', 'b..............b'],
  ['', 'g.g.g.g.g.g.g.g.', '.g.g.g.g.g.g.g.g', 'G.G.G.G.G.G.G.G.', '.y.y.y.y.y.y.y.y', 'o.o.o.o.o.o.o.o.', '.r.r.r.r.r.r.r.r', '#..#..#..#..#..#'],
  ['', '...cc......cc...', '....cc....cc....', '...CCCCCCCCCC...', '..CCoCCCCCCoCC..', '.CCCCCCCCCCCCCC.', '.C.CCCCCCCCCC.C.', '.C.C........C.C.', '....CC....CC....', '', '#######..#######'],
  ['', 'SrrrrrrSSrrrrrrS', 'SooooooSSooooooS', 'SyyyyyySSyyyyyyS', 'Sgg*gggSSggg*ggS', 'SccccccSSccccccS', 'SbbbbbbSSbbbbbbS', 'SSSSSSS..SSSSSSS'],
  ['', '.......##.......', '......#yy#......', '.....#yYYy#.....', '....#yYooYy#....', '...#yYo**oYy#...', '..#yYoorrooYy#..', '...#yYo**oYy#...', '....#yYooYy#....', '.....#yYYy#.....', '......#yy#......'],
  ['', 'v.v.v.v.v.v.v.v.', 'VvVvVvVvVvVvVvVv', '', 'b.b.b.b.b.b.b.b.', 'BbBbBbBbBbBbBbBb', '', 'c.c.c.c.c.c.c.c.', 'CcCcCcCcCcCcCcCc', '', '*..............*'],
  ['', '....gggggggg....', '...g........g...', '..g..yy..yy..g..', '..g..yy..yy..g..', '..g..........g..', '..g.r......r.g..', '..g..rrrrrr..g..', '...g........g...', '....gggggggg....'],
  ['', 'SSSS.SSSS.SSSS..', 'rrrr.oooo.yyyy..', 'RRRR.OOOO.YYYY..', '................', '..gggg.cccc.bbbb', '..GGGG.CCCC.BBBB', '..SSSS.SSSS.SSSS', '', '*##*##*##*##*##*'],
  ['', 'p..............p', 'pp............pp', 'ppp..******..ppp', 'pppp........pppp', 'PPPPP......PPPPP', 'PPPPPP....PPPPPP', 'vvvvvvv..vvvvvvv', 'VVVVVVVVVVVVVVVV'],
  ['', '##############..', 'rrrrrrrrrrrrr#..', 'ooooooooooooo#..', '#yyyyyyyyyyyyy..', '#ggggggggggggg..', '..ccccccccccccc#', '..bbbbbbbbbbbbb#', '..##############'],
  ['', '.c.c.c.c.c.c.c.c', 'c.c.c.c.c.c.c.c.', '.C*C.C*C.C*C.C*C', 'C.C.C.C.C.C.C.C.', '.S.S.S.S.S.S.S.S', 'S.S.S.S.S.S.S.S.', '.y.y.y.y.y.y.y.y', 'y.y.y.y.y.y.y.y.'],
  ['', '.......RR.......', '......RooR......', '.....RoyyoR.....', '....RoyggyoR....', '...RoygccgyoR...', '..RoygcbbcgyoR..', '.RoygcbvvbcgyoR.', 'RoygcbvSSvbcgyoR', '#..............#'],
  ['', 'SSSSSSSSSSSSSSSS', 'S*vvvvvvvvvvvv*S', 'SVVVVVVVVVVVVVVS', 'SppppppppppppppS', 'SPPPPPPPPPPPPPPS', 'SrrrrrrrrrrrrrrS', 'SRRRRRRRRRRRRRRS', 'S*oooooooooooo*S', 'SSSSSSS..SSSSSSS'],
];
const CC = { r: ['R', 'p', 'r'], o: ['o', 'O', 't'], y: ['y', 'Y', 'o'], g: ['E', 'l', 'e'], c: ['C', 'a', 'c'], b: ['B', 'i', 'b'], v: ['V', 'm', 'v'], p: ['Q', 'p', 'q'] };
const PTS = { 1: 50, 2: 80, S: 200, X: 100 };
const CAPS = ['W', 'M', 'S', 'L', 'C', 'B', 'W', 'M', 'L', '1'];
const CAPC = { W: 'B', M: 'C', S: 'E', L: 'R', C: 'y', B: 'V', 1: 'Q' };
function build(S) {
  const m = MAPS[(S.stage - 1) % MAPS.length], loop = Math.floor((S.stage - 1) / MAPS.length);
  S.br = [];
  m.forEach((row, r) => { for (let c = 0; c < COLS; c++) { const ch = row[c] || '.'; if (ch === '.') continue;
    let b;
    if (ch === '#') b = { k: 'G', hp: 99 }; else if (ch === 'S') b = { k: 'S', hp: 3 + loop }; else if (ch === '*') b = { k: 'X', hp: 1 };
    else { const lo = ch.toLowerCase(); b = { k: lo, hp: ch !== lo || loop > 0 ? 2 : 1 }; }
    b.c = c; b.r = r; b.fl = 0; S.br.push(b); } });
  S.left = S.br.filter(b => b.k !== 'G').length;
}
const bx = b => X0 + b.c * BW, by = b => Y0 + b.r * BH;
function resetBall(S) { S.balls = [{ x: S.px, y: PY - 4, vx: 0, vy: 0, st: 1 }]; S.stuckT = 0; S.bloom = 0; }
function speed(S) { return Math.min(4.3, 2.25 + S.stage * .07 + S.hits * .012) * (S.slowT > 0 ? .7 : 1); }
function launch(S, b) { const sp = speed(S), a = -Math.PI / 2 + (rnd(S) - .5) * .5; b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; b.st = 0; BB.sfx('bounce'); }
function breakBrick(S, b, E, chain) {
  b.dead = 1; S.left -= b.k === 'G' ? 0 : 1;
  const x = bx(b) + BW / 2, y = by(b) + BH / 2, cc = CC[b.k] || ['G', 'w', 'g'];
  S.bloom++; const mult = Math.min(16, 1 + Math.floor(S.bloom / 3));
  const p = (b.k === 'S' ? PTS.S : b.k === 'X' ? PTS.X : PTS[b.hp0 > 1 ? 2 : 1] || 50) * mult;
  S.score += p; if (mult > 1 || b.k === 'S') E.pop(x, y - 6, p, mult >= 8 ? 'O' : 'Y');
  E.burst(x, y, [cc[0], cc[1], 'w'], 9, 1.3, 22, { gr: .06 });
  if (b.k === 'X') { E.shake(5); BB.sfx('boom'); E.burst(x, y, ['O', 'Y', 'R', 'w'], 26, 2.4, 30);
    for (const o of S.br) if (!o.dead && o.k !== 'G' && Math.abs(o.c - b.c) <= 1 && Math.abs(o.r - b.r) <= 1) { o.hp0 = o.hp0 || o.hp; o.hp = 0; breakBrick(S, o, E, 1); } }
  else BB.sfx('bb_brk', { p: Math.min(12, S.bloom) });
  if (!chain && rnd(S) < .13 && S.caps.length < 3) S.caps.push({ x, y, k: CAPS[(rnd(S) * CAPS.length) | 0], t: 0 });
}
function hitBrick(S, b, E) {
  if (b.k === 'G') { b.fl = 6; BB.sfx('bb_gold'); return; }
  b.hp0 = b.hp0 || b.hp; b.hp--; b.fl = 6;
  if (b.hp <= 0) breakBrick(S, b, E); else { BB.sfx('bb_steel'); S.score += 10; }
}
function moveBall(S, o, E) {
  const sp = Math.hypot(o.vx, o.vy), n = Math.ceil(sp / .9), dx = o.vx / n, dy = o.vy / n;
  for (let i = 0; i < n; i++) {
    o.x += dx; o.y += dy;
    if (o.x < 6) { o.x = 6; o.vx = Math.abs(o.vx); BB.sfx('blip'); }
    if (o.x > W - 6) { o.x = W - 6; o.vx = -Math.abs(o.vx); BB.sfx('blip'); }
    if (o.y < 16) { o.y = 16; o.vy = Math.abs(o.vy); BB.sfx('blip'); }
    // bricks: find the one under the ball and bounce off the side it came through
    const c = Math.floor((o.x - X0) / BW), r = Math.floor((o.y - Y0) / BH);
    if (c >= 0 && c < COLS && r >= 0) {
      const b = S.br.find(q => !q.dead && q.c === c && q.r === r);
      if (b) {
        const px = o.x - dx, py = o.y - dy, pc = Math.floor((px - X0) / BW), pr = Math.floor((py - Y0) / BH);
        if (pr !== r) o.vy = -o.vy; if (pc !== c) o.vx = -o.vx; if (pr === r && pc === c) o.vy = -o.vy;
        o.x = px; o.y = py; hitBrick(S, b, E); return;
      }
    }
    // paddle
    const pw = S.pw / 2;
    if (o.vy > 0 && o.y >= PY - 3 && o.y <= PY + 2 && o.x > S.px - pw - 2 && o.x < S.px + pw + 2) {
      const k = Math.max(-1, Math.min(1, (o.x - S.px) / pw)), a = -Math.PI / 2 + k * 1.05, s2 = speed(S);
      o.vx = Math.cos(a) * s2; o.vy = Math.sin(a) * s2; o.y = PY - 3; S.hits++;
      if (S.bloom >= 6) { E.pop(S.px, PY - 14, 'BLOOM ×' + Math.min(16, 1 + Math.floor(S.bloom / 3)), 'Q'); }
      S.bloom = 0; BB.sfx('bounce');
      if (S.catchT > 0) { o.st = 1; o.off = o.x - S.px; S.stuckT = 0; }
      return;
    }
    if (o.y > H + 4) { o.dead = 1; return; }
    if (S.barrier && o.y > PY + 8 && o.vy > 0) { o.vy = -Math.abs(o.vy); S.barrier = 0; BB.sfx('bb_steel'); E.burst(o.x, PY + 9, ['V', 'm'], 16, 1.6); return; }
  }
}
BB.add({
  id: 'brick', name: 'BRICK BLOOM', color: '#ff5cb8', ctrl: 'drag', keys: { a: 1 },
  music: { bpm: 128, root: 60, scale: 'major', prog: [0, 3, 4, 0, 5, 3, 1, 4], bass: 'walk', arp: 'updown', drum: 'shuffle', seed: 5, leadW: 'p12' },
  sfx: {
    bb_brk: [{ w: 'p25', f: 784, d: .07, a: .14 }],
    bb_steel: [{ w: 'p50', f: 1568, d: .05, a: .12 }, { w: 'noise', hp: 5000, d: .05, a: .1 }],
    bb_gold: [{ w: 'tri', f: 2093, d: .1, a: .2 }],
    bb_laser: [{ w: 'saw', f: [1200, 600], d: .06, a: .06 }],
  },
  init(S) {
    Object.assign(S, { stage: 1, lives: 3, px: W / 2, pw: 28, hits: 0, caps: [], lasers: [], wideT: 0, slowT: 0, laserT: 0, catchT: 0, barrier: 0, bloom: 0, clearT: 0, next1up: 20000, lasT: 0, dieT: 0 });
    build(S); resetBall(S);
  },
  step(S, I, E) {
    if (S.t === 0 || S._banner !== S.stage) { S._banner = S.stage; E.banner('STAGE ' + S.stage, 70, 'Q'); }
    if (S.clearT) { if (++S.clearT > 90) { S.clearT = 0; S.stage++; S.hits = 0; build(S); resetBall(S); S.caps = []; S.lasers = []; } return; }
    if (S.dieT) { if (++S.dieT > 60) { S.dieT = 0; if (S.lives <= 0) { S.over = 1; return; } resetBall(S); } return; }
    // paddle
    const target = S.wideT > 0 ? 44 : 28; S.pw += Math.sign(target - S.pw) * Math.min(1, Math.abs(target - S.pw));
    let v = 0; if (I.l) v -= 3.4; if (I.r) v += 3.4;
    S.px = Math.max(4 + S.pw / 2, Math.min(W - 4 - S.pw / 2, S.px + v + I.mdx * 1.1));
    for (const k of ['wideT', 'slowT', 'laserT', 'catchT']) if (S[k] > 0) S[k]--;
    // balls
    for (const o of S.balls) {
      if (o.st) { o.x = S.px + (o.off || 0); o.y = PY - 3; S.stuckT++; if (I.ap || S.stuckT > 180) { launch(S, o); o.off = 0; } continue; }
      moveBall(S, o, E);
    }
    S.balls = S.balls.filter(o => !o.dead);
    if (!S.balls.length) { S.lives--; S.dieT = 1; S.wideT = S.laserT = S.catchT = 0; E.shake(6); BB.sfx('die'); E.burst(S.px, PY, ['B', 'i', 'w'], 30, 2.2); return; }
    // lasers
    if (S.laserT > 0 && (I.a || I.touch) && --S.lasT <= 0) { S.lasT = 12; S.lasers.push({ x: S.px - S.pw / 2 + 3, y: PY - 3 }, { x: S.px + S.pw / 2 - 3, y: PY - 3 }); BB.sfx('bb_laser'); }
    for (const l of S.lasers) { l.y -= 5; const c = Math.floor((l.x - X0) / BW), r = Math.floor((l.y - Y0) / BH); const b = S.br.find(q => !q.dead && q.c === c && q.r === r); if (b) { l.dead = 1; hitBrick(S, b, E); } if (l.y < 16) l.dead = 1; }
    S.lasers = S.lasers.filter(l => !l.dead);
    // capsules
    for (const c of S.caps) { c.y += 1.1; c.t++;
      if (c.y > PY - 4 && c.y < PY + 5 && Math.abs(c.x - S.px) < S.pw / 2 + 5) { c.dead = 1; BB.sfx('power'); S.score += 300;
        const nm = { W: 'WIDE', M: 'MULTI', S: 'SLOW', L: 'LASER', C: 'CATCH', B: 'BARRIER', 1: '1UP' }[c.k]; E.pop(S.px, PY - 14, nm, CAPC[c.k]);
        if (c.k === 'W') S.wideT = 900; else if (c.k === 'S') { S.slowT = 600; S.balls.forEach(o => { o.vx *= .7; o.vy *= .7; }); }
        else if (c.k === 'L') S.laserT = 600; else if (c.k === 'C') S.catchT = 900; else if (c.k === 'B') S.barrier = 1; else if (c.k === '1') { S.lives++; BB.sfx('oneup'); }
        else if (c.k === 'M') { const src = S.balls.find(o => !o.st) || S.balls[0]; const sp = Math.max(2, Math.hypot(src.vx, src.vy));
          for (const da of [-.45, .45]) { const a = Math.atan2(src.vy || -1, src.vx) + da; S.balls.push({ x: src.x, y: src.y, vx: Math.cos(a) * sp, vy: -Math.abs(Math.sin(a) * sp), st: 0 }); } } }
      if (c.y > H) c.dead = 1; }
    S.caps = S.caps.filter(c => !c.dead);
    for (const b of S.br) if (b.fl > 0) b.fl--;
    if (S.score >= S.next1up) { S.lives++; S.next1up += 30000; E.pop(W / 2, 150, '1UP', 'E'); BB.sfx('oneup'); }
    if (S.left <= 0) { S.clearT = 1; S.score += 1000 * S.stage; E.banner('CLEAR!', 80, 'Y', 'BONUS ' + 1000 * S.stage); BB.sfx('clear'); }
  },
  draw(S, D) {
    D.clear('z');
    // a soft lattice behind the bricks, tinted by the stage
    const tint = ['n', 'v', 'N', 'q', 'c', 'b'][(S.stage - 1) % 6];
    for (let y = 14; y < H; y += 8) for (let x = (y / 8) % 2 ? 4 : 0; x < W; x += 8) D.px(x + 4, y, tint);
    D.rect(0, 12, 4, H, 'N'); D.rect(W - 4, 12, 4, H, 'N'); D.rect(0, 12, W, 2, 'N'); D.rect(3, 12, 1, H, 'G'); D.rect(W - 4, 12, 1, H, 'G');
    for (const b of S.br) { if (b.dead) continue; const x = bx(b), y = by(b);
      if (b.fl > 0 && b.fl % 2) { D.rect(x, y, BW - 1, BH - 1, 'W'); continue; }
      if (b.k === 'G') { D.rect(x, y, BW - 1, BH - 1, 'o'); D.rect(x, y, BW - 1, 1, 'Y'); D.rect(x, y + BH - 2, BW - 1, 1, 't'); D.px(x + 3 + ((S.t >> 2) % 8), y + 2, 'W'); continue; }
      if (b.k === 'S') { D.rect(x, y, BW - 1, BH - 1, 'G'); D.rect(x, y, BW - 1, 1, 'w'); D.rect(x, y + BH - 2, BW - 1, 1, 'g'); for (let k = 0; k < b.hp - 1; k++) D.px(x + 2 + k * 3, y + 3, 'g'); continue; }
      if (b.k === 'X') { D.rect(x, y, BW - 1, BH - 1, 'r'); D.rect(x + 1, y + 1, BW - 3, BH - 3, (S.t >> 3) % 2 ? 'R' : 'O'); D.text('*', x + 3, y, 'Y', { sh: false }); continue; }
      const cc = CC[b.k] || ['G', 'w', 'g'];
      D.rect(x, y, BW - 1, BH - 1, cc[0]); D.rect(x, y, BW - 1, 1, cc[1]); D.rect(x, y + BH - 2, BW - 1, 1, cc[2]); D.rect(x + BW - 2, y, 1, BH - 1, cc[2]);
      if (b.hp >= 2) { D.rect(x + 2, y + 2, BW - 5, BH - 5, cc[2]); D.rect(x + 3, y + 2, BW - 7, 1, cc[1]); } }
    for (const c of S.caps) { D.rect(c.x - 6, c.y - 3, 12, 7, 'k'); D.rect(c.x - 5, c.y - 2, 10, 5, CAPC[c.k]); D.text(c.k, c.x - 2, c.y - 3, (c.t >> 3) % 2 ? 'W' : 'k', { sh: false }); }
    for (const l of S.lasers) D.rect(l.x, l.y - 4, 1, 5, 'p');
    if (S.barrier) D.rect(4, PY + 9, W - 8, 1, (S.t >> 2) % 2 ? 'V' : 'm');
    if (!S.dieT) { const x = Math.round(S.px - S.pw / 2), w = Math.round(S.pw);
      D.rect(x, PY, w, 5, 'k'); D.rect(x + 1, PY, w - 2, 4, 'B'); D.rect(x + 1, PY, w - 2, 1, 'i'); D.rect(x + 3, PY + 3, w - 6, 1, 'b');
      D.rect(x, PY + 1, 3, 3, S.laserT > 0 ? 'R' : 'G'); D.rect(x + w - 3, PY + 1, 3, 3, S.laserT > 0 ? 'R' : 'G');
      if (S.catchT > 0) D.rect(x + 4, PY - 1, w - 8, 1, 'y'); }
    for (const o of S.balls) { D.rect(o.x - 1, o.y - 2, 3, 5, 'k'); D.rect(o.x - 2, o.y - 1, 5, 3, 'k'); D.rect(o.x - 1, o.y - 1, 3, 3, 'W'); D.px(o.x - 1, o.y - 1, 'a'); }
    BB.hud(S, { right: 'STAGE ' + S.stage, lives: S.lives - 1, mult: Math.min(16, 1 + Math.floor(S.bloom / 3)), mc: 'Q' });
  },
  icon(D, x, y, t) {
    const cs = ['R', 'o', 'y', 'E', 'C'];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if ((r + c + (t >> 4)) % 5) D.rect(x + 1 + c * 8, y + 3 + r * 5, 7, 4, cs[r]);
    D.rect(x + 14, y + 22, 3, 3, 'W'); D.rect(x + 8, y + 28, 16, 3, 'B');
  },
  result: S => 'STAGE ' + S.stage,
});
})();
