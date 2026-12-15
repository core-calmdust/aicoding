/* SKY PINBALL (スカイ・ピンボール) — the table and its physics. claude/bitbox-sky-spec.md §2.
   No DOM: node can run it (the bot checks in /tmp, tools). The table lies in its own units: x 0..360 across, y 0..720 up
   the table (away from the player), z up from the playfield. The ball's radius is R. One frame is 1/60 s and is split
   into SUB steps, so a ball never moves more than a few units a step (no tunnelling through a wall).
   Everything that moves and must be saved is in the state the game owns (S.balls, S.fl, S.drop …): the table object (W)
   holds only what never changes — walls, posts, bumpers, the flipper pivots, the ramp's path, the sensors.
   Parts:
   - walls: line segments (two-sided), e = restitution; 'kick' segments are the slingshots' faces.
   - posts: circles; bumpers: circles that kick the ball away (the cloud / balloon / storm pop bumpers).
   - flippers: capsules round a pivot, driven at a fixed angular speed (FLIP_W) between rest and up.
   - drop targets (the S-K-Y bank): segments that are walls while up.
   - sensors: lines the ball crosses (top lanes, the windmill's spinner, orbits, outlanes, the ramp's mouth) and the
     saucer (a pocket that holds the ball and kicks it out).
   - the SKY BRIDGE ramp and the wire return: 3D paths (x, y, z) the ball rides in one dimension (s along the path). */
(function () {
'use strict';
const R = 8;                     // the ball
const SUB = 12;                  // physics steps a frame
const G = 0.135;                 // gravity down the table (units / frame²)
const GZ = 0.30;                 // gravity on a ramp's climb (its height part)
const VMAX = 24;
const FLIP = { L: 58, R0: 9.5, R1: 5.2, REST: -0.52, UP: 0.50, W: 0.30, E: 0.28 };
const CX = 166;                  // the middle of the playfield (the plunger lane is on the right)

/* ---------------- geometry ---------------- */
function arcPts(cx, cy, rx, ry, a0, a1, n) {   // degrees, from a0 to a1
  const out = [];
  for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
  return out;
}
function build() {
  const W = { R, segs: [], posts: [], bumpers: [], sens: [], drops: [], lamps: {}, ramps: [], CX };
  const seg = (a, b, o) => W.segs.push(Object.assign({ x1: a[0], y1: a[1], x2: b[0], y2: b[1], e: 0.42 }, o || {}));
  const poly = (pts, o) => { for (let i = 0; i < pts.length - 1; i++) seg(pts[i], pts[i + 1], o); };
  const post = (x, y, r, o) => W.posts.push(Object.assign({ x, y, r, e: 0.62 }, o || {}));
  const mir = p => [2 * CX - p[0], p[1]];

  // ---- the outer wall: left side, the arch over the top, the plunger lane's outer wall ----
  const ARC = { cx: 181, cy: 560, rx: 173, ry: 150 };
  W.arc = ARC;
  poly([[8, -40], [8, 560]], { tag: 'wall' });
  poly(arcPts(ARC.cx, ARC.cy, ARC.rx, ARC.ry, 180, 0, 36), { tag: 'arch' });
  poly([[354, 560], [354, -40]], { tag: 'wall' });
  // the plunger lane's inner wall, and its one-way gate (opens only upward; a ball coming down the arch is turned into the right orbit)
  poly([[326, -40], [326, 520]], { tag: 'wall' });
  post(326, 520, 2.5, { e: 0.3 });
  seg([326, 520], [354, 548], { gate: 1, tag: 'gate' });
  // a deflector at the foot of each orbit, so a ball coming down an orbit is sent into the playfield, not the outlane
  poly([[8, 262], [26, 300], [8, 342]], { tag: 'wall', e: 0.35 });
  poly([[326, 278], [306, 318], [326, 360]], { tag: 'wall', e: 0.35 });
  // ---- the orbits' inner walls: up from their mouths, then along the arch ----
  const IN = { rx: ARC.rx - 34, ry: ARC.ry - 30 };
  const leftIn = [[42, 368], [42, 560]].concat(arcPts(ARC.cx, ARC.cy, IN.rx, IN.ry, 180, 128, 10));
  poly(leftIn, { tag: 'orbit', e: 0.4 });
  post(42, 368, 4, { e: 0.55 });
  const rightIn = arcPts(ARC.cx, ARC.cy, IN.rx, IN.ry, 52, 0, 10).concat([[294, 560], [294, 372]]);
  poly(rightIn, { tag: 'orbit', e: 0.4 });
  post(294, 372, 4, { e: 0.55 });
  W.orbitIn = { L: leftIn, R: rightIn };
  // ---- the top lanes: four guides, three lanes ----
  W.lanes = [];
  const LG = [118, 158, 198, 238];
  for (const x of LG) { seg([x, 606], [x, 642], { tag: 'guide', e: 0.4 }); post(x, 642, 3.5, { e: 0.5 }); post(x, 606, 3, { e: 0.5 }); }
  for (let i = 0; i < 3; i++) { const x = (LG[i] + LG[i + 1]) / 2; W.lanes.push({ x, y: 624 }); W.sens.push({ k: 'lane', i, x1: LG[i] + 3, y1: 620, x2: LG[i + 1] - 3, y2: 620 }); }
  // ---- pop bumpers ----
  for (const [x, y] of [[144, 534], [214, 534], [179, 478]]) W.bumpers.push({ x, y, r: 17, kick: 8.5 });
  // ---- the slingshots and the in/outlanes (left, then the mirror) ----
  const sideL = {
    guide: [[30, 252], [30, 136], [103, 93]],
    sling: { a: [58, 222], b: [58, 150], c: [90, 128] },
  };
  for (const side of ['L', 'R']) {
    const m = side === 'L' ? (p => p) : mir;
    poly(sideL.guide.map(m), { tag: 'guide', e: 0.35 });
    post(...m([30, 252]), 4.5, { e: 0.6 });
    const s = sideL.sling, a = m(s.a), b = m(s.b), c = m(s.c);
    seg(a, b, { tag: 'slingside', e: 0.5 }); seg(b, c, { tag: 'slingside', e: 0.5 });
    seg(a, c, { tag: 'sling', kick: 7.2, side, e: 0.6 });
    post(...a, 4, { e: 0.6 }); post(...c, 4, { e: 0.6 }); post(...b, 4, { e: 0.5 });
    W['sling' + side] = { a, b, c };
    // the outlane's sensor (drain side) and the inlane's
    const ox = side === 'L' ? [8, 30] : [302, 326];
    W.sens.push({ k: 'out', side, x1: ox[0], y1: 150, x2: ox[1], y2: 150 });
    const ix = side === 'L' ? [30, 58] : [274, 302];
    W.sens.push({ k: 'inl', side, x1: ix[0], y1: 150, x2: ix[1], y2: 150 });
  }
  // ---- the flippers ----
  W.flip = [{ side: 'L', px: 100, py: 84, dir: 1 }, { side: 'R', px: 232, py: 84, dir: -1 }];
  // the magic post between the flippers (Puff, a cloud: lit for a while, or always in EASY)
  W.cpost = { x: CX, y: 46, r: 7 };
  // ---- the SKY drop targets: a bank of three on the left, facing the right flipper ----
  {
    const c0 = [92, 420], n = [0.385, -0.923], d = [0.923, 0.385], wd = 17;
    for (let i = 0; i < 3; i++) {
      const cx = c0[0] + d[0] * (i - 1) * 19, cy = c0[1] + d[1] * (i - 1) * 19;
      W.drops.push({ i, x1: cx - d[0] * wd / 2, y1: cy - d[1] * wd / 2, x2: cx + d[0] * wd / 2, y2: cy + d[1] * wd / 2, cx, cy, n });
    }
    // the bank's frame: a backstop behind the targets, short side walls, and a roof from the orbit wall that sheds the
    // ball down to the right (no pocket between the bank and the orbit)
    const at = (u, v) => [c0[0] + d[0] * u + n[0] * v, c0[1] + d[1] * u + n[1] * v];
    const back = at(-38, -10), back2 = at(38, -10), f1 = at(-30, 0), f2 = at(30, 0);
    seg(back, back2, { tag: 'bank', e: 0.3 });
    seg(back, f1, { tag: 'bank', e: 0.4 }); seg(back2, f2, { tag: 'bank', e: 0.4 });
    seg([42, 470], back2, { tag: 'roof', e: 0.35 });
    post(...f1, 3.5, { e: 0.55 }); post(...f2, 3.5, { e: 0.55 });
    W.bank = { c0, d, n, back, back2, f1, f2, roof: [42, 470] };
  }
  // ---- the balloon saucer (a pocket on the right that holds the ball and kicks it toward the left flipper) ----
  W.saucer = { x: 270, y: 452, r: 10, kick: [-5.2, -5.4] };
  seg([258, 470], [284, 476], { tag: 'saucer', e: 0.3 });
  seg([284, 476], [286, 452], { tag: 'saucer', e: 0.3 });
  // ---- the ramp's mouth: two rails up from the playfield ----
  const RM = { x1: 204, x2: 242, y0: 356, y1: 410 };
  seg([RM.x1, RM.y0], [RM.x1 - 2, RM.y1 + 30], { tag: 'rail', e: 0.35 });
  seg([RM.x2, RM.y0], [RM.x2 + 2, RM.y1 + 30], { tag: 'rail', e: 0.35 });
  post(RM.x1, RM.y0, 4, { e: 0.55 }); post(RM.x2, RM.y0, 4, { e: 0.55 });
  W.rampMouth = RM;
  W.sens.push({ k: 'ramp', x1: RM.x1 + 2, y1: RM.y0 + 14, x2: RM.x2 - 2, y2: RM.y0 + 14 });
  // the orbits' sensors: the windmill's spinner in the left orbit, a switch in the right orbit
  W.sens.push({ k: 'spin', x1: 8, y1: 470, x2: 42, y2: 470 });
  W.sens.push({ k: 'orbR', x1: 294, y1: 470, x2: 326, y2: 470 });
  W.sens.push({ k: 'orbT', x1: 181, y1: 682, x2: 181, y2: 712 });   // the top of the arch (an orbit made)
  // the plunger
  W.plunger = { x: 340, y: 22, top: 22 };
  // ---- the 3D paths ----
  // SKY BRIDGE: from its mouth, up over the bumpers, round to the airship's hatch at the top
  const bridge = [[223, 370, 0], [224, 420, 5], [227, 480, 14], [233, 540, 23], [236, 600, 31], [230, 650, 37], [214, 690, 41], [194, 716, 43], [181, 728, 44]];
  // the wire return: from the hatch, round the left over the orbit, down into the left inlane
  const wire = [[181, 728, 44], [160, 734, 43], [128, 730, 42], [92, 712, 40], [62, 680, 38], [40, 630, 35], [28, 560, 31], [24, 480, 26], [24, 400, 20], [28, 330, 14], [34, 270, 8], [40, 228, 3], [44, 206, 0]];
  W.ramps.push(path('bridge', bridge), path('wire', wire));
  // lamp places (for the inserts and the art)
  W.lamps = {
    lanes: W.lanes.map(l => [l.x, l.y - 30]),
    drops: W.drops.map(t => [t.cx + t.n[0] * 22, t.cy + t.n[1] * 22]),
    ramp: [[223, 330], [223, 306]], lock: [223, 282],
    orbL: [26, 220 + 120], spin: [30, 400],
    orbR: [306, 400],
    saucer: [262, 420],
    kickL: [19, 100], kickR: [313, 100],
    bonusX: [[134, 150], [150, 162], [166, 168], [182, 162], [198, 150]],
    save: [CX, 112], post: [CX, 70],
    goals: [[120, 250], [166, 264], [212, 250]],
    jackpot: [223, 258],
  };
  return W;
}
// a 3D path, with its lengths: pts [[x, y, z]...] → { pts, cum, len }
function path(id, pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); }
  return { id, pts, cum, len: cum[cum.length - 1] };
}
function onPath(P, s) {
  s = Math.max(0, Math.min(P.len, s));
  let i = 1; while (i < P.cum.length - 1 && P.cum[i] < s) i++;
  const a = P.pts[i - 1], b = P.pts[i], L = P.cum[i] - P.cum[i - 1], f = L ? (s - P.cum[i - 1]) / L : 0;
  return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, z: a[2] + (b[2] - a[2]) * f, dx: (b[0] - a[0]) / (L || 1), dy: (b[1] - a[1]) / (L || 1), dz: (b[2] - a[2]) / (L || 1) };
}

/* ---------------- flippers ---------------- */
// the tip of flipper k at angle a (a is measured up from the flipper's rest line; the left flipper points right)
function flipTip(F, a) { const dir = F.dir; return [F.px + Math.cos(a) * FLIP.L * dir, F.py + Math.sin(a) * FLIP.L]; }

/* ---------------- the step ---------------- */
// S.balls: [{ x, y, vx, vy, z, m: 't' table | 'r' on a path | 'h' held (saucer, plunger, lock) | 'x' gone, p: path index, s, vs, hold }]
// S.fl: [{ a, w, up }] (angle, angular speed, held); S.drop: [0/1 down]; S.post: magic post up
// hold: what holds a held ball: 'plunger' | 'saucer' | 'lock'
// inp: { L, R } flipper buttons held; hooks: { dock(b) → 'lock' | 'wire', ... }; returns the frame's events
function step(W, S, inp, hooks) {
  const ev = [];
  // flippers: driven to up or rest
  for (let k = 0; k < 2; k++) {
    const f = S.fl[k], want = (k === 0 ? inp.L : inp.R) && !S.tilted;
    if (want && !f.up) ev.push({ k: 'flip', side: k });
    if (!want && f.up) ev.push({ k: 'flipDown', side: k });
    f.up = want ? 1 : 0;
  }
  const dt = 1 / SUB;
  for (const b of S.balls) if (b.sc) b.sc--;
  for (let st = 0; st < SUB; st++) {
    // the flippers move
    for (let k = 0; k < 2; k++) {
      const f = S.fl[k], tgt = f.up ? FLIP.UP : FLIP.REST, before = f.a;
      const w = FLIP.W * (f.up ? 1 : 0.75);
      if (f.a < tgt) f.a = Math.min(tgt, f.a + w * dt); else if (f.a > tgt) f.a = Math.max(tgt, f.a - w * dt);
      f.w = (f.a - before) / dt;     // angular speed now (rad / frame), signed in the flipper's own sense
    }
    for (const b of S.balls) {
      if (b.m === 't') stepTable(W, S, b, dt, ev, hooks);
      else if (b.m === 'r') stepPath(W, S, b, dt, ev, hooks);
    }
    // balls against each other (multiball)
    if (S.balls.length > 1) for (let i = 0; i < S.balls.length; i++) for (let j = i + 1; j < S.balls.length; j++) {
      const a = S.balls[i], c = S.balls[j]; if (a.m !== 't' || c.m !== 't') continue;
      const dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy); if (d >= 2 * R || d < 1e-6) continue;
      const nx = dx / d, ny = dy / d, ov = (2 * R - d) / 2; a.x -= nx * ov; a.y -= ny * ov; c.x += nx * ov; c.y += ny * ov;
      const rv = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny; if (rv < 0) { const j2 = -rv * 0.95; a.vx -= nx * j2; a.vy -= ny * j2; c.vx += nx * j2; c.vy += ny * j2; }
    }
  }
  return ev;
}
function hitSeg(b, x1, y1, x2, y2) {
  const ex = x2 - x1, ey = y2 - y1, L2 = ex * ex + ey * ey;
  let t = L2 ? ((b.x - x1) * ex + (b.y - y1) * ey) / L2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
  const cx = x1 + ex * t, cy = y1 + ey * t, dx = b.x - cx, dy = b.y - cy, d2 = dx * dx + dy * dy;
  if (d2 >= R * R) return null;
  const d = Math.sqrt(d2) || 1e-6;
  return { nx: dx / d, ny: dy / d, pen: R - d, t, cx, cy };
}
function bounce(b, nx, ny, e, fr) {
  const vn = b.vx * nx + b.vy * ny; if (vn >= 0) return 0;
  // normal: bounce; tangent: a little friction
  const tx = -ny, ty = nx, vt = b.vx * tx + b.vy * ty;
  const vt2 = vt * (1 - (fr == null ? 0.02 : fr));
  const vn2 = -vn * e;
  b.vx = nx * vn2 + tx * vt2; b.vy = ny * vn2 + ty * vt2;
  return -vn;
}
function crossed(ox, oy, b, s) {
  // did the centre's move (ox, oy) → (b.x, b.y) cross the sensor segment? returns the direction (+1 / -1) or 0
  const ax = s.x1, ay = s.y1, ex = s.x2 - ax, ey = s.y2 - ay;
  const s0 = ex * (oy - ay) - ey * (ox - ax), s1 = ex * (b.y - ay) - ey * (b.x - ax);
  if ((s0 > 0) === (s1 > 0) || s0 === 0 && s1 === 0) return 0;
  const mx = b.x - ox, my = b.y - oy, den = mx * ey - my * ex; if (!den) return 0;
  const u = ((ax - ox) * my - (ay - oy) * mx) / -den;   // where on the sensor
  const q = ((ax - ox) * ey - (ay - oy) * ex) / den;
  if (u < -0.02 || u > 1.02 || q < 0 || q > 1) {
    // fall back to a simple test of the side change within the segment's span
    const tt = ((b.x - ax) * ex + (b.y - ay) * ey) / (ex * ex + ey * ey);
    if (tt < 0 || tt > 1) return 0;
  }
  return s1 > 0 ? 1 : -1;
}
function stepTable(W, S, b, dt, ev, hooks) {
  b.vy -= G * dt;
  const sp = Math.hypot(b.vx, b.vy); if (sp > VMAX) { b.vx *= VMAX / sp; b.vy *= VMAX / sp; }
  const ox = b.x, oy = b.y;
  b.x += b.vx * dt; b.y += b.vy * dt;
  // walls
  for (const s of W.segs) {
    const h = hitSeg(b, s.x1, s.y1, s.x2, s.y2); if (!h) continue;
    if (s.gate) {   // one way: only a ball moving down (against the gate) on its upper side is stopped
      const side = (s.x2 - s.x1) * (b.y - s.y1) - (s.y2 - s.y1) * (b.x - s.x1);
      if (b.vy > 0 || side < 0) { if (!b.gateT) ev.push({ k: 'gate' }); b.gateT = 8; continue; }
    }
    b.x += h.nx * h.pen; b.y += h.ny * h.pen;
    const vn = bounce(b, h.nx, h.ny, s.e);
    if (s.kick && vn > 1.6) {
      const kx = (s.side === 'L' ? 1 : -1) * 0, nk = s.kick;
      // the sling's face normal, pointing into the playfield
      let nx = -(s.y2 - s.y1), ny = (s.x2 - s.x1); const nl = Math.hypot(nx, ny); nx /= nl; ny /= nl;
      if (nx * (CX - s.x1) + ny * (300 - s.y1) < 0) { nx = -nx; ny = -ny; }
      b.vx += nx * nk + kx; b.vy += ny * nk;
      ev.push({ k: 'sling', side: s.side });
    } else if (vn > 2.5) ev.push({ k: 'wall', v: vn, tag: s.tag });
  }
  if (b.gateT) b.gateT--;
  // posts and bumpers
  for (const p of W.posts) {
    const dx = b.x - p.x, dy = b.y - p.y, rr = R + p.r, d2 = dx * dx + dy * dy; if (d2 >= rr * rr) continue;
    const d = Math.sqrt(d2) || 1e-6, nx = dx / d, ny = dy / d; b.x = p.x + nx * rr; b.y = p.y + ny * rr;
    const vn = bounce(b, nx, ny, p.e); if (vn > 3) ev.push({ k: 'post', v: vn });
  }
  if (S.post) {
    const p = W.cpost, dx = b.x - p.x, dy = b.y - p.y, rr = R + p.r, d2 = dx * dx + dy * dy;
    if (d2 < rr * rr) { const d = Math.sqrt(d2) || 1e-6, nx = dx / d, ny = dy / d; b.x = p.x + nx * rr; b.y = p.y + ny * rr; bounce(b, nx, ny, 0.75); if (b.vy < 6) b.vy = 6 + Math.abs(b.vx) * 0.2; ev.push({ k: 'cpost' }); }
  }
  W.bumpers.forEach((p, i) => {
    const dx = b.x - p.x, dy = b.y - p.y, rr = R + p.r, d2 = dx * dx + dy * dy; if (d2 >= rr * rr) return;
    const d = Math.sqrt(d2) || 1e-6, nx = dx / d, ny = dy / d; b.x = p.x + nx * rr; b.y = p.y + ny * rr;
    bounce(b, nx, ny, 0.5);
    const out = b.vx * nx + b.vy * ny; if (out < p.kick) { b.vx += nx * (p.kick - out); b.vy += ny * (p.kick - out); }
    ev.push({ k: 'bumper', i });
  });
  // the extra bumpers the game puts on the table for a while (S.xb: the sky pirate's bomb balloons): a hit pops one
  if (S.xb) S.xb.forEach((p, i) => {
    if (p.gone) return;
    const dx = b.x - p.x, dy = b.y - p.y, rr = R + p.r, d2 = dx * dx + dy * dy; if (d2 >= rr * rr) return;
    const d = Math.sqrt(d2) || 1e-6, nx = dx / d, ny = dy / d; b.x = p.x + nx * rr; b.y = p.y + ny * rr;
    bounce(b, nx, ny, 0.5);
    const out = b.vx * nx + b.vy * ny; if (out < 7) { b.vx += nx * (7 - out); b.vy += ny * (7 - out); }
    p.gone = 1; ev.push({ k: 'xb', i });
  });
  // drop targets (walls while up)
  W.drops.forEach((t, i) => {
    if (S.drop[i]) return;
    const h = hitSeg(b, t.x1, t.y1, t.x2, t.y2); if (!h) return;
    b.x += h.nx * h.pen; b.y += h.ny * h.pen;
    const vn = bounce(b, h.nx, h.ny, 0.38);
    if (vn > 1.2) { S.drop[i] = 1; ev.push({ k: 'drop', i }); }
  });
  // flippers
  for (let k = 0; k < 2; k++) {
    const F = W.flip[k], f = S.fl[k], dir = F.dir;
    const ca = Math.cos(f.a), sa = Math.sin(f.a);
    const tx = F.px + ca * FLIP.L * dir, ty = F.py + sa * FLIP.L;
    const ex = tx - F.px, ey = ty - F.py, L2 = ex * ex + ey * ey;
    let t = ((b.x - F.px) * ex + (b.y - F.py) * ey) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const cx = F.px + ex * t, cy = F.py + ey * t, rf = FLIP.R0 + (FLIP.R1 - FLIP.R0) * t;
    const dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy), rr = R + rf;
    if (d >= rr) continue;
    const nx = dx / (d || 1e-6), ny = dy / (d || 1e-6);
    b.x = cx + nx * rr; b.y = cy + ny * rr;
    // the surface's velocity at the contact (the flipper turns about its pivot; the left one counter-clockwise when up)
    const w = f.w * dir;   // world angular speed (counter-clockwise +)
    const rx = (cx + nx * rf) - F.px, ry = (cy + ny * rf) - F.py;
    const svx = -w * ry, svy = w * rx;
    const rvx = b.vx - svx, rvy = b.vy - svy, vn = rvx * nx + rvy * ny;
    if (vn < 0) {
      const e = FLIP.E;
      b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
      // a little grip along the rubber
      const tx2 = -ny, ty2 = nx, vt = (b.vx - svx) * tx2 + (b.vy - svy) * ty2; b.vx -= tx2 * vt * 0.04; b.vy -= ty2 * vt * 0.04;
      if (Math.abs(f.w) > 0.01 && -vn > 3) ev.push({ k: 'flipHit', side: k, v: -vn });
    }
  }
  // the saucer: a slow ball over the pocket is caught
  {
    const sc = W.saucer, dx = b.x - sc.x, dy = b.y - sc.y;
    if (!b.sc && dx * dx + dy * dy < sc.r * sc.r && Math.hypot(b.vx, b.vy) < 9) { b.m = 'h'; b.hold = 'saucer'; b.x = sc.x; b.y = sc.y; b.vx = b.vy = 0; b.ht = 0; ev.push({ k: 'saucer' }); return; }
  }
  // sensors
  for (const s of W.sens) {
    const c = crossed(ox, oy, b, s); if (!c) continue;
    if (s.k === 'ramp') {
      if (c > 0 || b.vy > 0) {   // going in: onto the bridge
        const P = W.ramps[0]; b.m = 'r'; b.p = 0; b.s = 0.5; b.vs = Math.max(2, b.vy * 0.98 + Math.abs(b.vx) * 0.15); b.z = 0; ev.push({ k: 'rampIn' }); return;
      }
      continue;
    }
    ev.push({ k: s.k, i: s.i, side: s.side, dir: c, v: Math.hypot(b.vx, b.vy), vy: b.vy });
  }
  // the drain
  if (b.y < -14) { b.m = 'x'; ev.push({ k: 'drain', x: b.x }); }
}
function stepPath(W, S, b, dt, ev, hooks) {
  const P = W.ramps[b.p], q = onPath(P, b.s);
  // along the path: gravity down the table and down the slope, rolling friction
  const acc = -G * q.dy - GZ * q.dz - 0.004 * Math.sign(b.vs) - 0.0015 * b.vs;
  b.vs += acc * dt; b.s += b.vs * dt;
  const r = onPath(P, b.s); b.x = r.x; b.y = r.y; b.z = r.z; b.vx = r.dx * b.vs; b.vy = r.dy * b.vs;
  if (b.s <= 0) {
    // rolled back out of the mouth (the bridge) / off the start of a wire
    b.m = 't'; b.z = 0; const r0 = onPath(P, 0); b.x = r0.x; b.y = r0.y - 2; b.vx = -r0.dx * Math.abs(b.vs) * 0.6; b.vy = -Math.abs(b.vs) * 0.6 - 0.5;
    ev.push({ k: P.id === 'bridge' ? 'rampFail' : 'wireBack' }); return;
  }
  if (b.s >= P.len) {
    if (P.id === 'bridge') {
      const what = hooks && hooks.dock ? hooks.dock(b) : 'wire';
      ev.push({ k: 'dock', what });
      if (what === 'lock' || what === 'hold') { b.m = 'h'; b.hold = 'lock'; b.ht = 0; b.vx = b.vy = 0; return; }
      b.p = 1; b.s = 0.5; b.vs = Math.max(4, b.vs * 0.8); return;
    }
    // off the wire, into the left inlane
    const e = P.pts[P.pts.length - 1], q2 = onPath(P, P.len - 0.1);
    b.m = 't'; b.z = 0; b.x = e[0]; b.y = e[1]; b.vx = q2.dx * b.vs; b.vy = q2.dy * b.vs; ev.push({ k: 'wireOut' });
  }
}

/* ---------------- serving and holding ---------------- */
function newBall(W, where) {
  if (where === 'plunger') return { x: W.plunger.x, y: W.plunger.y + R, vx: 0, vy: 0, z: 0, m: 'h', hold: 'plunger', ht: 0 };
  return { x: 0, y: 0, vx: 0, vy: 0, z: 0, m: 't' };
}
// the plunger: pull (0..1) is how far it was drawn back; the ball leaves at this speed up the lane
function launch(b, pull) { b.m = 't'; b.hold = null; b.vx = 0; b.vy = 7 + pull * 15.5; b.y += 2; }
function saucerKick(W, b, rnd) { const k = W.saucer.kick; b.m = 't'; b.hold = null; b.sc = 40; b.vx = k[0] + (rnd - 0.5) * 0.8; b.vy = k[1]; b.x -= 4; }

window.SkyTable = { R, SUB, G, FLIP, CX, build, step, onPath, flipTip, newBall, launch, saucerKick, arcPts };
if (typeof module !== 'undefined') module.exports = window.SkyTable;
})();
