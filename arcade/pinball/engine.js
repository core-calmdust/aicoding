/* =====================================================================
   Pinball — the physics (no DOM; the 3D table atlas/games/pinball.js, the tools and the rules tour share it).
   Units: millimetres, seconds, the ball's mass = 1. The playfield is a plane tilted SLOPE toward the player:
     x across (0 = the left side rail), y up the playfield (0 = the bottom, near the flippers), z out of the glass-ward
     normal (0 = the playfield surface). Gravity is (0, −g·sinθ, −g·cosθ) in that frame.
   A real-size table (a ball of 27 mm / 80 g on a 6.5° playfield): the 3D model only shrinks it to sit on the room's table.
   · Fixed time step (STEP = 1/2400 s, more sub-steps when anything is fast): every move is a fraction of a ball's radius,
     so nothing tunnels through a wall, a post or a flipper, even at the fastest flipper shot.
   · The ball rolls and slides: a 3D spin, friction at every contact (the playfield, walls, flipper rubber), so a rolling
     ball runs down the slope at 5/7 g·sinθ, a sliding one turns into rolling, flippers grip and spin it.
   · Flippers are driven, not posed: a coil torque (a short ramp-up), a hold at the end-of-stroke stop, a return spring,
     an inertia the ball pushes against (a heavy ball slows a flip; the stops are rigid). Cradles, post passes, tap passes,
     dead bounces and live catches come out of that.
   · Ramps and wireforms are rails: a ball that enters the mouth fast enough follows the 3D path (gravity along it,
     rolling drag, a side drag in curves); one that runs out of speed rolls back out of the mouth.
   · Devices: pop bumpers, slingshots, stand-up and drop targets, rollovers, spinners, one-way gates, scoops (capture
     + eject), a kickback, the plunger (a moving tip), the auto-launcher, the ball trough, the nudge and the tilt bob.
   The table itself (the geometry and the devices) is data, made with the builder below (pinball/table-*.js). The rules
   are a separate layer (pinball/rules.js) that listens to the switch events of step().
   ===================================================================== */
(function (root) {
  'use strict';
  const BR = 13.5;                      // ball radius (1 1/16 in ball)
  const G = 9810;                       // mm/s²
  const STEP = 1 / 2400;
  const I_BALL = .4 * BR * BR;          // solid sphere, mass 1
  const MAXSUB = 12;                    // most sub-steps per STEP when something is very fast
  const MATS = {   // e: restitution at low speed, fall: how fast it drops with impact speed (per m/s), mu: friction, snd: sound family
    rubber: { e: .82, fall: .18, mu: .55, snd: 'rubber' },
    post: { e: .7, fall: .15, mu: .45, snd: 'rubber' },
    metal: { e: .42, fall: .05, mu: .12, snd: 'metal' },
    wood: { e: .5, fall: .08, mu: .2, snd: 'wood' },
    plastic: { e: .55, fall: .08, mu: .16, snd: 'plastic' },
    target: { e: .32, fall: .1, mu: .3, snd: 'target' },
    flipper: { e: .58, fall: .26, mu: .62, snd: 'flipper' },
    bumper: { e: .6, fall: .1, mu: .2, snd: 'bumper' },
    sling: { e: .75, fall: .12, mu: .45, snd: 'rubber' },
    gate: { e: .3, fall: .1, mu: .2, snd: 'gate' },
    ball: { e: .88, fall: .03, mu: .06, snd: 'ball' },
  };
  const PF = { muS: .18, roll: .011, e: .28, spinDecay: 1.8 };   // the playfield: sliding friction, rolling resistance, bounce, z-spin decay per s

  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  // a point at arc length s along a polyline with cumulative lengths cum (and its unit tangent)
  function polyAt(P, cum, s) {
    const len = cum[cum.length - 1]; s = clamp(s, 0, len); let i = 1; while (i < cum.length - 1 && cum[i] < s) i++;
    const a = P[i - 1], c = P[i], d = cum[i] - cum[i - 1] || 1, k = (s - cum[i - 1]) / d;
    return { x: a[0] + (c[0] - a[0]) * k, y: a[1] + (c[1] - a[1]) * k, z: a[2] + (c[2] - a[2]) * k, tx: (c[0] - a[0]) / d, ty: (c[1] - a[1]) / d, tz: (c[2] - a[2]) / d, i };
  }
  const railAt = (r, s) => polyAt(r.path, r.cum, s);

  /* ---------------- the builder ---------------- */
  // A table: { W, H, slope, prims (static segments / circles), flippers, rails, devices… }. Ids are the switch names.
  function Builder(o) {
    const T = { W: o.W, H: o.H, slope: o.slope || 6.5, prims: [], flippers: [], rails: [], scoops: [], rollovers: [], spinners: [], gates: [], drops: [], targets: [], bumpers: [], slings: [], kickers: [], lamps: [], movers: [], lifts: [], magnets: [], troughN: o.balls || 4, plunger: null, launch: null, drainY: o.drainY != null ? o.drainY : -40, deco: [], meta: o.meta || {} };
    let nid = 0;
    const prim = p => { p.n = nid++; if (p.on == null) p.on = true; if (p.h == null) p.h = 40; T.prims.push(p); return p; };
    const mat = m => typeof m === 'string' ? MATS[m] : m || MATS.wood;
    const B = {
      T,
      // a wall: a polyline (closed: false) of capsules of half-thickness r
      wall(pts, opt) {
        opt = opt || {}; const r = opt.r != null ? opt.r : 1.5, m = mat(opt.mat || 'wood'), out = [];
        for (let i = 0; i + 1 < pts.length; i++) out.push(prim({ t: 's', ax: pts[i][0], ay: pts[i][1], bx: pts[i + 1][0], by: pts[i + 1][1], r, m, h: opt.h, id: opt.id, kind: opt.kind || 'wall', vis: opt.vis, grp: opt.grp }));
        if (opt.vis !== false) T.deco.push({ t: 'wall', pts: pts.map(p => p.slice()), r, mat: opt.mat || 'wood', h: opt.h || 40, style: opt.style, grp: opt.grp });
        return out;
      },
      // a smooth arc of a wall, from angle a0 to a1 (radians, counter-clockwise positive), as points
      arcPts(cx, cy, rad, a0, a1, n) { const o = []; n = n || Math.max(6, Math.ceil(Math.abs(a1 - a0) * rad / 10)); for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]); } return o; },
      // a cubic Bézier as points
      bezPts(p0, p1, p2, p3, n) { const o = []; n = n || 16; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]); } return o; },
      post(x, y, r, opt) { opt = opt || {}; const p = prim({ t: 'c', x, y, r, m: mat(opt.mat || 'post'), h: opt.h || 35, id: opt.id, kind: opt.kind || 'post' }); if (opt.vis !== false) T.deco.push({ t: 'post', x, y, r, style: opt.style || 'rubber', h: opt.h || 35 }); return p; },
      // a rubber band stretched between posts (a line of rubber with a post at each end)
      band(pts, opt) { opt = opt || {}; const out = this.wall(pts, { r: opt.r || 3.2, mat: 'rubber', vis: false, id: opt.id, kind: opt.kind || 'rubber' }); T.deco.push({ t: 'band', pts: pts.map(p => p.slice()), r: opt.r || 3.2, posts: opt.posts !== false }); if (opt.posts !== false) pts.forEach(q => this.post(q[0], q[1], opt.pr || 4.5, { vis: true, style: opt.postStyle || 'star' })); return out; },
      bumper(id, x, y, opt) { opt = opt || {}; const r = opt.r || 21; const p = prim({ t: 'c', x, y, r, m: MATS.bumper, h: 45, id, kind: 'bumper', kick: opt.kick || 1700 }); T.bumpers.push({ id, x, y, r, p, lit: 0, t: 0, lamp: opt.lamp }); return p; },
      // a slingshot: the kicking rubber from a to b (the playfield side is the left of a→b), with the posts and the walls behind
      sling(id, a, b, opt) { opt = opt || {}; const p = prim({ t: 's', ax: a[0], ay: a[1], bx: b[0], by: b[1], r: 3.2, m: MATS.sling, h: 30, id, kind: 'sling', kick: opt.kick || 1500, side: 1 }); T.slings.push({ id, a, b, p, t: 0, back: opt.back }); return p; },
      target(id, a, b, opt) { opt = opt || {}; const p = prim({ t: 's', ax: a[0], ay: a[1], bx: b[0], by: b[1], r: opt.r || 2.5, m: MATS.target, h: 30, id, kind: 'target' }); T.targets.push({ id, a, b, p, lamp: opt.lamp, t: 0, color: opt.color }); return p; },
      drop(id, a, b, opt) { opt = opt || {}; const p = prim({ t: 's', ax: a[0], ay: a[1], bx: b[0], by: b[1], r: 3, m: MATS.target, h: 30, id, kind: 'drop', down: false }); T.drops.push({ id, a, b, p, down: false, t: 0, bank: opt.bank, lamp: opt.lamp }); return p; },
      rollover(id, x, y, opt) { opt = opt || {}; T.rollovers.push({ id, x, y, r: opt.r || 9, in: new Set(), lamp: opt.lamp, star: opt.star }); },
      spinner(id, a, b, opt) { T.spinners.push({ id, a, b, ang: 0, w: 0, last: new Map(), drag: (opt && opt.drag) || .015 }); },
      // a one-way gate: crossing a→b's left side → right side is free; the other way it is a wall
      gate(id, a, b, opt) { opt = opt || {}; const p = prim({ t: 's', ax: a[0], ay: a[1], bx: b[0], by: b[1], r: 1.5, m: MATS.gate, h: 30, id, kind: 'gate' }); T.gates.push({ id, a, b, p, open: 0, dir: opt.dir || 1 }); return p; },
      // a scoop / saucer: captures a ball slower than vmax that reaches its centre; the rules eject it (dir = radians, v mm/s)
      scoop(id, x, y, opt) { opt = opt || {}; T.scoops.push({ id, x, y, r: opt.r || 15, vmax: opt.vmax || 1600, eject: opt.eject || [Math.PI / 2, 1400], held: [], kind: opt.kind || 'scoop', z: opt.z || 0 }); },
      // a kicker (the kickback in an outlane): a rollover that, when armed, fires the ball along dir at v
      kicker(id, x, y, opt) { T.kickers.push({ id, x, y, r: opt.r || 12, dir: opt.dir || Math.PI / 2, v: opt.v || 3000, armed: !!opt.armed, t: 0 }); },
      flipper(id, x, y, opt) {
        const left = opt.side === 'left', L = opt.len || 57.5, r0 = opt.r0 || 12.4, r1 = opt.r1 || 6.2;
        const rest = opt.rest != null ? opt.rest : (left ? -30 : 210) * Math.PI / 180;   // pointing angle (radians) at rest
        const swing = (opt.swing || 54) * Math.PI / 180, sgn = left ? 1 : -1;            // left turns counter-clockwise up
        const f = { id, x, y, L, r0, r1, rest, up: rest + sgn * swing, sgn, a: rest, w: 0, on: false, tOn: 0, I: (opt.mass || 2.4) * L * L,
          torque: opt.torque || 2.9e7, hold: opt.hold || 1.1e7, ret: opt.ret || 4.2e6, ramp: opt.ramp || .0025, eos: false, side: left ? 'left' : 'right', mat: MATS.flipper };
        T.flippers.push(f); return f;
      },
      // the plunger: the shooter lane's bottom (x, y), the lane's width; the tip moves along +y
      plunger(x, y, opt) { opt = opt || {}; T.plunger = { x, y, w: opt.w || 30, pull: 0, pos: 0, v: 0, max: opt.max || 72, vmax: opt.vmax || 5200, state: 'rest' }; },
      // a rail (ramp / wireform). entry: the mouth segment on the playfield (a→b, enter by crossing it toward 'dir');
      // path: 3D points from the mouth to the end; exit: { at: [x, y], dir, k } to drop onto the playfield (k keeps that much speed)
      rail(id, o) {
        const P = o.path, seg = []; let s = 0; const cum = [0];
        for (let i = 1; i < P.length; i++) { const d = hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]); s += d; cum.push(s); }
        const r = { id, entry: o.entry, path: P, cum, len: s, exit: o.exit, wire: !!o.wire, minV: o.minV || 0, drag: o.drag != null ? o.drag : (o.wire ? .018 : .012), side: o.side != null ? o.side : .035, made: o.made || .97, vis: o.vis !== false, width: o.width || 52, style: o.style, wireFrom: o.wireFrom, hang: o.hang };
        // where the wireform begins (mm along the rail; wireFrom: a fraction of the rail, or a path index from 1 on)
        r.wireS = o.wireFrom == null ? null : o.wireFrom < 1 ? o.wireFrom * s : cum[Math.min(cum.length - 1, Math.round(o.wireFrom))];
        T.rails.push(r); return r;
      },
      // a diverter on a rail: past the fraction 'at' of the rail, while it is switched on (W.setDiverter), the ball leaves on
      // the branch (3D points from there on) and ends in a scoop ('into') or drops on the playfield (exit)
      branch(railId, o) {
        const r = T.rails.find(q => q.id === railId), s0 = r.len * o.at, q = railAt(r, s0), P = [[q.x, q.y, q.z]].concat(o.path), cum = [0]; let s = 0;
        for (let i = 1; i < P.length; i++) { s += hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]); cum.push(s); }
        r.branch = { id: o.id || railId + 'Div', path: P, cum, len: s, s0, into: o.into, exit: o.exit, drag: o.drag != null ? o.drag : .018, side: .035, wire: true, parent: r, flap: o.flap };
        r.divOn = false; r.div = 0; return r.branch;
      },
      // a moving target: its carriage runs to and fro between p0 and p1 (the centre), the face w wide across the track
      // (both faces hit); it rises out of the playfield when switched on (W.setMover) and sinks when off
      mover(id, p0, p1, opt) { opt = opt || {}; const M = { id, p0, p1, w: opt.w || 26, r: opt.r || 3.5, speed: opt.speed || 110, pause: opt.pause || .35, pos: .5, dir: 1, wait: 0, up: false, h: 0, x: (p0[0] + p1[0]) / 2, y: (p0[1] + p1[1]) / 2, vx: 0, vy: 0, t: 0, m: MATS.target, lamp: opt.lamp }; T.movers.push(M); return M; },
      // an up-post / a raised blade: a wall that rises from under the playfield when switched on (W.setLift)
      lift(id, pts, opt) { opt = opt || {}; const ps = this.wall(pts, { r: opt.r || 2.5, mat: opt.mat || 'metal', h: opt.h || 30, vis: false, kind: 'lift' }); ps.forEach(p => { p.on = false; }); const L = { id, pts: pts.map(p => p.slice()), ps, up: false, h: 0, style: opt.style }; T.lifts.push(L); return L; },
      // a magnet under the playfield: when armed (W.armMagnet), the first ball that comes within r is caught, held a moment,
      // then (with a ride) carried along the ride's 3D path in rideT seconds and let go along out = [dir, v]
      magnet(id, x, y, opt) { opt = opt || {}; const M = { id, x, y, r: opt.r || 24, armed: false, hold: opt.hold || .45, ride: opt.ride || null, rideT: opt.rideT || 2.4, out: opt.out || [-Math.PI / 2, 300] }; T.magnets.push(M); return M; },
      lamp(id, x, y, opt) { T.lamps.push(Object.assign({ id, x, y }, opt || {})); },
      deco(d) { T.deco.push(d); },
    };
    return B;
  }

  /* ---------------- geometry helpers ---------------- */
  // closest point on a segment
  function segClosest(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy; let t = L2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / L2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
    return [ax + dx * t, ay + dy * t, t];
  }
  // signed distance to a flipper (an uneven capsule: base circle r0 at the pivot, tip circle r1 at L along the angle a) and its normal
  function flipperSD(f, px, py, a) {
    const c = Math.cos(a), s = Math.sin(a);
    // local frame: y' along the flipper, x' across
    const lx0 = (px - f.x) * -s + (py - f.y) * c, ly = (px - f.x) * c + (py - f.y) * s;
    const sx = lx0 < 0 ? -1 : 1, lx = Math.abs(lx0);
    const b = (f.r0 - f.r1) / f.L, aa = Math.sqrt(1 - b * b), k = -b * lx + aa * ly;
    let d, nx, ny;
    if (k < 0) { const q = hyp(lx, ly) || 1e-9; d = q - f.r0; nx = lx / q; ny = ly / q; }
    else if (k > aa * f.L) { const q = hyp(lx, ly - f.L) || 1e-9; d = q - f.r1; nx = lx / q; ny = (ly - f.L) / q; }
    else { d = aa * lx + b * ly - f.r0; nx = aa; ny = b; }
    nx *= sx;
    // back to world: x' axis = (-s, c), y' axis = (c, s)
    return [d, nx * -s + ny * c, nx * c + ny * s];
  }

  /* ---------------- the simulation ---------------- */
  function World(T, seed) {
    const rnd = rng(seed || 7);
    const th = T.slope * Math.PI / 180, gS = G * Math.sin(th), gC = G * Math.cos(th);
    // the static grid (40 mm cells)
    const CS = 40, NX = Math.ceil((T.W + 200) / CS), NY = Math.ceil((T.H + 300) / CS), OX = -100, OY = -150;
    const grid = new Array(NX * NY); for (let i = 0; i < grid.length; i++) grid[i] = [];
    const cellOf = (x, y) => [Math.floor((x - OX) / CS), Math.floor((y - OY) / CS)];
    T.prims.forEach(p => {
      let x0, x1, y0, y1;
      if (p.t === 's') { x0 = Math.min(p.ax, p.bx) - p.r; x1 = Math.max(p.ax, p.bx) + p.r; y0 = Math.min(p.ay, p.by) - p.r; y1 = Math.max(p.ay, p.by) + p.r; }
      else { x0 = p.x - p.r; x1 = p.x + p.r; y0 = p.y - p.r; y1 = p.y + p.r; }
      const [i0, j0] = cellOf(x0 - BR, y0 - BR), [i1, j1] = cellOf(x1 + BR, y1 + BR);
      for (let i = Math.max(0, i0); i <= Math.min(NX - 1, i1); i++) for (let j = Math.max(0, j0); j <= Math.min(NY - 1, j1); j++) grid[j * NX + i].push(p);
    });
    const W = {
      T, t: 0, balls: [], ev: [], nextId: 1, nudge: { x: 0, y: 0, vx: 0, vy: 0 }, tiltBob: 0, tilted: false, frozen: false,
      trough: T.troughN, stats: { steps: 0, maxV: 0 },
    };
    const emit = (type, o) => { o = o || {}; o.type = type; o.t = W.t; W.ev.push(o); };
    function newBall(x, y, o) { const b = Object.assign({ id: W.nextId++, x, y, z: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, mode: 'pf', rail: null, s: 0, u: 0, held: null, rot: [1, 0, 0, 0], roll: 0, surf: 'pf', lastHit: 0 }, o || {}); W.balls.push(b); return b; }
    W.newBall = newBall;
    // the trough → the shooter lane (resting on the plunger tip)
    W.serve = () => { if (W.trough <= 0 || !T.plunger) return null; W.trough--; const P = T.plunger; const b = newBall(P.x, P.y + P.pos + BR + .5); emit('serve', { id: b.id }); return b; };
    W.addBallAt = (x, y, vx, vy) => { const b = newBall(x, y); b.vx = vx || 0; b.vy = vy || 0; return b; };
    // flipper buttons
    W.flip = (side, on) => { T.flippers.forEach(f => { if (f.side === side || f.grp === side) { if (on && !f.on) { f.tOn = W.t; emit('flip', { id: f.id, side: f.side, on: true }); } else if (!on && f.on) emit('flip', { id: f.id, side: f.side, on: false }); f.on = on && !W.tilted; } }); };
    W.plungerPull = k => { const P = T.plunger; if (!P) return; if (P.state === 'fire') return; P.state = k > 0 ? 'pull' : 'rest'; P.pull = clamp(k, 0, 1); };
    W.plungerRelease = () => { const P = T.plunger; if (!P || P.state !== 'pull') return; P.state = 'fire'; P.v = P.vmax * Math.pow(P.pull, 1.08); emit('plunge', { k: P.pull }); };
    // the auto-launcher: a ball resting in the shooter lane goes up at v
    W.autoLaunch = v => { const P = T.plunger; if (!P) return; W.balls.forEach(b => { if (b.mode === 'pf' && Math.abs(b.x - P.x) < P.w && b.y < P.y + 80 && Math.abs(b.vy) < 300) { b.vy = v || 4300; b.vx = 0; emit('launch', { id: b.id }); } }); };
    // a nudge: the table jumps (dx, dy mm/s on the balls, the opposite way); the tilt bob swings
    W.doNudge = (dx, dy) => { if (W.tilted) return; W.balls.forEach(b => { if (b.mode === 'pf') { b.vx -= dx; b.vy -= dy; } }); W.nudge.vx += dx * .3; W.nudge.vy += dy * .3; W.tiltBob += hyp(dx, dy); emit('nudge', { bob: W.tiltBob }); };
    W.setTilt = on => { W.tilted = !!on; if (on) T.flippers.forEach(f => { f.on = false; }); };
    W.resetDrops = bank => { T.drops.forEach(d => { if (bank == null || d.bank === bank) { if (d.down) { d.down = false; d.p.on = true; emit('dropReset', { id: d.id }); } } }); };
    W.eject = (id, i) => { const S = T.scoops.find(s => s.id === id); if (!S || !S.held.length) return; const b = S.held.shift(); b.mode = 'pf'; b.held = null; b.x = S.x; b.y = S.y; b.z = 0; b.noScoop = W.t + .5; const [a, v] = S.eject; b.vx = Math.cos(a) * v + (rnd() - .5) * 40; b.vy = Math.sin(a) * v + (rnd() - .5) * 40; b.wx = b.wy = b.wz = 0; emit('eject', { id, ball: b.id }); };
    W.setDiverter = (id, on) => { const r = T.rails.find(q => q.id === id); if (r && r.branch && r.divOn !== !!on) { r.divOn = !!on; emit('diverter', { id, on: !!on }); } };
    W.setMover = (id, on) => { const M = T.movers.find(q => q.id === id); if (M && M.up !== !!on) { M.up = !!on; emit('mover', { id, on: !!on }); } };
    W.parkMover = (id, sec) => { const M = T.movers.find(q => q.id === id); if (M) M.park = Math.max(M.park || 0, W.t + sec); };
    W.setLift = (id, on) => { const L = T.lifts.find(q => q.id === id); if (L && L.up !== !!on) { L.up = !!on; emit('lift', { id, on: !!on }); } };
    W.armMagnet = (id, on) => { const M = T.magnets.find(q => q.id === id); if (M) M.armed = !!on; };
    // a lock: the ball held in a scoop goes up into the toy (it leaves the playfield; the rules keep count)
    W.lockAway = id => { const S = T.scoops.find(s => s.id === id); if (!S || !S.held.length) return null; const b = S.held.shift(); b.mode = 'gone'; W.balls = W.balls.filter(q => q !== b); emit('locked', { id, ball: b.id }); return b; };
    // a locked ball comes back down: a new ball in the scoop, ejected at once
    W.spawnEject = id => { const S = T.scoops.find(s => s.id === id); if (!S) return null; const b = newBall(S.x, S.y); b.mode = 'held'; b.held = id; S.held.push(b); W.eject(id); return b; };
    W.armKicker = (id, on) => { const k = T.kickers.find(q => q.id === id); if (k) k.armed = !!on; };
    W.ballsIn = () => W.balls.filter(b => b.mode !== 'gone').length;
    W.heldIn = id => { const S = T.scoops.find(s => s.id === id); return S ? S.held.length : 0; };

    /* ---- the flippers ---- */
    function stepFlipper(f, dt) {
      const sg = f.sgn; // + means toward up
      let tau;
      if (f.on) { const ramp = clamp((W.t - f.tOn) / f.ramp, 0, 1); const toUp = (f.up - f.a) * sg; tau = sg * (toUp > .002 ? f.torque * (.75 + .25 * ramp) * ramp : f.hold); }
      else tau = -sg * f.ret;
      f.w += tau / f.I * dt;
      f.a += f.w * dt;
      // the stops
      const over = (f.a - f.up) * sg, under = (f.rest - f.a) * sg;
      if (over > 0) { f.a = f.up; if (f.w * sg > 0) { if (f.w * sg > 8) emit('flipStop', { id: f.id, v: Math.abs(f.w) }); f.w = -f.w * .18; } f.eos = true; }
      else if (under > 0) { f.a = f.rest; if (f.w * sg < 0) { if (-f.w * sg > 8) emit('flipRest', { id: f.id, v: Math.abs(f.w) }); f.w = -f.w * .12; } f.eos = false; }
      else f.eos = false;
    }

    /* ---- contacts ---- */
    // the impulse at a contact: n points from the surface to the ball's centre; (svx, svy) the surface's velocity at the point;
    // invMassS: the surface's inverse effective mass along n (0 = rigid); returns the normal impulse
    function contact(b, nx, ny, svx, svy, m, invS, kind) {
      // the contact point is −BR·n from the centre: its velocity v + ω × r, r = (−BR nx, −BR ny, 0)
      const rx = -BR * nx, ry = -BR * ny;
      const ux = b.vx + (b.wy * 0 - b.wz * ry) - svx, uy = b.vy + (b.wz * rx - b.wx * 0) - svy, uz = b.vz + (b.wx * ry - b.wy * rx);
      const un = ux * nx + uy * ny;
      if (un >= 0) return 0;
      const sp = -un;
      let e = m.e / (1 + m.fall * Math.max(0, sp - 300) / 1000);
      if (sp < 40) e = 0;                       // resting: no micro-bounces
      const Jn = (1 + e) * sp / (1 + invS);
      b.vx += Jn * nx; b.vy += Jn * ny;
      // friction: the tangential slip (3D)
      let tx = ux - un * nx, ty = uy - un * ny, tz = uz; const ts = hyp(tx, ty, tz);
      if (ts > 1e-6) {
        const Jt = Math.min(m.mu * Jn, ts / 3.5);   // (3.5 = 1/m + R²/I for a solid sphere: the impulse that ends the slip)
        tx /= ts; ty /= ts; tz /= ts;
        const jx = -Jt * tx, jy = -Jt * ty, jz = -Jt * tz * .5;
        b.vx += jx; b.vy += jy; b.vz += jz;
        // Δω = r × J / I
        b.wx += (ry * jz - 0 * jy) / I_BALL; b.wy += (0 * jx - rx * jz) / I_BALL; b.wz += (rx * jy - ry * jx) / I_BALL;
      }
      if (b.vz < 0 && b.z <= .01) b.vz = 0;
      return Jn;
    }
    function hitEvent(b, p, sp, x, y) { if (sp > 120 && W.t - (b['h' + p.n] || 0) > .04) { b['h' + p.n] = W.t; emit('hit', { ball: b.id, kind: p.kind, id: p.id, snd: p.m.snd, v: sp, x, y }); } }

    function collideStatic(b) {
      const [ci, cj] = cellOf(b.x, b.y); if (ci < 0 || cj < 0 || ci >= NX || cj >= NY) return;
      const L = grid[cj * NX + ci];
      for (let k = 0; k < L.length; k++) {
        const p = L[k]; if (!p.on || b.z > p.h) continue;
        let qx, qy, d, rr;
        if (p.t === 's') { const c = segClosest(b.x, b.y, p.ax, p.ay, p.bx, p.by); qx = c[0]; qy = c[1]; } else { qx = p.x; qy = p.y; }
        let dx = b.x - qx, dy = b.y - qy; d = hyp(dx, dy); rr = p.r + BR;
        if (d >= rr) continue;
        if (p.kind === 'gate') { const G2 = T.gates.find(g => g.p === p); const ex = p.bx - p.ax, ey = p.by - p.ay, side = (b.x - p.ax) * ey - (b.y - p.ay) * ex; const vcross = b.vx * ey - b.vy * ex; if (G2 && vcross * G2.dir < 0) /* one-way: it swings open only for a ball moving the allowed way */ { G2.open = 1; if (W.t - (G2.t || 0) > .25) { G2.t = W.t; emit('gate', { id: p.id, ball: b.id }); } continue; } }
        if (d < 1e-6) { dx = 0; dy = 1; d = 1; }
        const nx = dx / d, ny = dy / d, pen = rr - d;
        b.x += nx * pen; b.y += ny * pen;
        const vn = -(b.vx * nx + b.vy * ny);
        const J = contact(b, nx, ny, 0, 0, p.m, 0, p.kind);
        // balanced on the crown of a post (or a wall's end): no real ball stays there, a hair of imperfection tips it off
        if (ny > .9 && hyp(b.vx, b.vy) < 30 && (p.t !== 's' || (qx === p.ax && qy === p.ay) || (qx === p.bx && qy === p.by))) b.vx += (nx > 0 || (nx === 0 && rnd() < .5) ? 1 : -1) * .05;   // (per 1/2400 s step: about 120 mm/s², a half-degree of unevenness)
        if (J > 0) {
          hitEvent(b, p, vn, qx, qy);
          if (p.kind === 'bumper') { const B2 = T.bumpers.find(q => q.p === p); if (B2 && W.t - B2.t > .06 && !W.tilted) { B2.t = W.t; const out = b.vx * nx + b.vy * ny, k = p.kick * (.92 + rnd() * .16); if (out < k) { b.vx += nx * (k - out); b.vy += ny * (k - out); } emit('sw', { id: p.id, dev: 'bumper', ball: b.id, x: p.x, y: p.y }); } }
          else if (p.kind === 'sling') { const S = T.slings.find(q => q.p === p); if (S && vn > 160 && W.t - S.t > .09 && !W.tilted) { S.t = W.t; const out = b.vx * nx + b.vy * ny, k = p.kick * (.94 + rnd() * .12); if (out < k) { b.vx += nx * (k - out); b.vy += ny * (k - out); } emit('sw', { id: p.id, dev: 'sling', ball: b.id }); } }
          else if (p.kind === 'target') { const S = T.targets.find(q => q.p === p); if (S && vn > 90 && W.t - S.t > .15) { S.t = W.t; emit('sw', { id: p.id, dev: 'target', ball: b.id, v: vn }); } }
          else if (p.kind === 'drop') { const S = T.drops.find(q => q.p === p); if (S && !S.down && vn > 220) { S.down = true; S.t = W.t; p.on = false; emit('sw', { id: p.id, dev: 'drop', ball: b.id, v: vn, bank: S.bank }); } }
          else if (p.id && p.kind !== 'wall') emit('sw', { id: p.id, dev: p.kind, ball: b.id, v: vn });
        }
      }
    }
    function collideFlippers(b) {
      for (let i = 0; i < T.flippers.length; i++) {
        const f = T.flippers[i]; if (b.z > 30) continue;
        if (hyp(b.x - f.x, b.y - f.y) > f.L + f.r0 + BR + 4) continue;
        const [sd, nx, ny] = flipperSD(f, b.x, b.y, f.a);
        if (sd >= BR) continue;
        const pen = BR - sd; b.x += nx * pen; b.y += ny * pen;
        // the contact point and the flipper's surface velocity there (ω × r)
        const cx = b.x - nx * BR - f.x, cy = b.y - ny * BR - f.y;
        const svx = -f.w * cy, svy = f.w * cx;
        // the lever arm: r × n (2D scalar); an impulse J along n turns the flipper by −J (r × n) / I. At a stop, pushed into it: rigid
        const arm = cx * ny - cy * nx;
        let invS = arm * arm / f.I;
        const push = -arm;   // a positive J (along n, onto the ball) pushes the flipper's angle by (−arm)·J/I
        const atUp = Math.abs(f.a - f.up) < 1e-3, atRest = Math.abs(f.a - f.rest) < 1e-3;
        if ((atUp && f.on && push * f.sgn > 0) || (atRest && push * f.sgn < 0)) invS = 0;
        const vrel = (b.vx - svx) * nx + (b.vy - svy) * ny;
        const J = contact(b, nx, ny, svx, svy, f.mat, invS, 'flipper');
        if (J > 0) {
          if (invS > 0) f.w += push * J / f.I;
          if (-vrel > 150 && W.t - (b['f' + i] || 0) > .05) { b['f' + i] = W.t; emit('hit', { ball: b.id, kind: 'flipper', id: f.id, snd: 'flipper', v: -vrel }); }
          b.onFlip = f.id; b.onFlipT = W.t;
        }
      }
    }
    // the moving targets: a capsule across the track at the carriage, moving (its velocity goes into the contact)
    function collideMovers(b) {
      for (const M of T.movers) {
        if (M.h < .6 || b.z > 26) continue;
        const ex = M.p1[0] - M.p0[0], ey = M.p1[1] - M.p0[1], el = hyp(ex, ey), ux = ex / el, uy = ey / el;
        const ax = M.x - ux * M.w / 2, ay = M.y - uy * M.w / 2, bx = M.x + ux * M.w / 2, by = M.y + uy * M.w / 2;
        if (hyp(b.x - M.x, b.y - M.y) > M.w / 2 + M.r + BR + 2) continue;
        const [qx, qy] = segClosest(b.x, b.y, ax, ay, bx, by); let dx = b.x - qx, dy = b.y - qy, d = hyp(dx, dy); const rr = M.r + BR;
        if (d >= rr) continue; if (d < 1e-6) { dx = 0; dy = -1; d = 1; }
        const nx = dx / d, ny = dy / d; b.x += nx * (rr - d); b.y += ny * (rr - d);
        const vn = -((b.vx - M.vx) * nx + (b.vy - M.vy) * ny);
        const J = contact(b, nx, ny, M.vx, M.vy, M.m, 0, 'mover');
        if (J > 0) { if (vn > 120 && W.t - (b['mv' + M.id] || 0) > .04) { b['mv' + M.id] = W.t; emit('hit', { ball: b.id, kind: 'target', id: M.id, snd: 'target', v: vn }); } if (vn > 90 && W.t - M.t > .2) { M.t = W.t; emit('sw', { id: M.id, dev: 'mover', ball: b.id, v: vn, below: ny < -.3 }); } }
      }
    }
    function stepMovers(dt) {
      for (const M of T.movers) {
        M.h = clamp(M.h + (M.up ? dt / .25 : -dt / .2), 0, 1);
        const ex = M.p1[0] - M.p0[0], ey = M.p1[1] - M.p0[1], el = hyp(ex, ey);
        let v = 0;
        if (M.up && M.h >= 1 && M.park > W.t) {
          // parked: it runs to the nearer end and waits there (out of the way of a ball the rules are about to eject)
          const to = M.pos < .5 ? 0 : 1, d = to - M.pos; if (Math.abs(d) > 1e-4) { v = Math.sign(d) * M.speed * 1.4; M.pos += v / el * dt; if ((to - M.pos) * Math.sign(d) <= 0) { M.pos = to; v = 0; M.dir = to ? -1 : 1; } }
        } else if (M.up && M.h >= 1) {
          if (M.wait > 0) M.wait -= dt;
          else {
            // a smooth stroke: full speed in the middle, easing into each end (≈ 18 mm), a short pause there
            const edge = Math.min(M.pos, 1 - M.pos) * el, k = clamp(edge / 18, .18, 1);
            v = M.dir * M.speed * k; M.pos += v / el * dt;
            if (M.pos >= 1) { M.pos = 1; M.dir = -1; M.wait = M.pause; } else if (M.pos <= 0) { M.pos = 0; M.dir = 1; M.wait = M.pause; }
          }
        }
        M.x = M.p0[0] + ex * M.pos; M.y = M.p0[1] + ey * M.pos; M.vx = ex / el * v; M.vy = ey / el * v;
      }
      for (const L of T.lifts) { L.h = clamp(L.h + (L.up ? dt / .12 : -dt / .12), 0, 1); const on = L.h > .5; L.ps.forEach(p => { p.on = on; }); }
      for (const r of T.rails) if (r.branch) r.div = clamp(r.div + (r.divOn ? dt / .15 : -dt / .15), 0, 1);
    }
    function collidePlunger(b, dt) {
      const P = T.plunger; if (!P) return;
      if (Math.abs(b.x - P.x) > P.w / 2 || b.z > 20) return;
      const tipY = P.y + P.pos, d = b.y - tipY;
      if (d < BR && d > -BR) {
        b.y = tipY + BR; const sv = P.state === 'fire' ? P.v : P.state === 'pull' ? -60 : 0;
        const un = b.vy - sv; if (un < 0) { const e = sv > 0 ? .25 : .05; b.vy = sv - un * e; b.vx *= .9; }
      }
    }
    function stepPlunger(dt) {
      const P = T.plunger; if (!P) return;
      if (P.state === 'pull') { const to = -P.max * P.pull; P.pos += clamp(to - P.pos, -dt * 200, dt * 200); }
      else if (P.state === 'fire') { P.pos += P.v * dt; if (P.pos >= 0) { P.pos = 0; P.state = 'rest'; P.v = 0; P.pull = 0; emit('plungeEnd', {}); } }
      else if (P.pos < 0) P.pos = Math.min(0, P.pos + dt * 300);
    }

    /* ---- the playfield: gravity, rolling, sliding, flight ---- */
    function stepBallPF(b, dt) {
      b.vy -= gS * dt;
      if (b.z > 0 || b.vz > 0) {   // in the air (a jump off a ramp, a hop off a wall)
        b.vz -= gC * dt; b.z += b.vz * dt;
        if (b.z <= 0) { b.z = 0; if (b.vz < -120) { emit('land', { ball: b.id, v: -b.vz }); b.vz = -b.vz * PF.e; if (b.vz < 60) b.vz = 0; } else b.vz = 0; }
      }
      if (b.z <= .01) {
        // contact with the playfield: the contact point's velocity u = v + ω × (0, 0, −R)
        const ux = b.vx - BR * b.wy, uy = b.vy + BR * b.wx, us = hyp(ux, uy);
        if (us > 1e-3) {
          const Jmax = PF.muS * gC * dt, Jstop = us / 3.5, J = Math.min(Jmax, Jstop), jx = -J * ux / us, jy = -J * uy / us;
          b.vx += jx; b.vy += jy;
          // Δω = r × J / I, r = (0, 0, −R)
          b.wx += (BR * jy) / I_BALL; b.wy += (-BR * jx) / I_BALL;
        }
        // rolling resistance (keeps the rolling state)
        const v = hyp(b.vx, b.vy); if (v > 1e-3) { const k = Math.max(0, 1 - PF.roll * gC * dt / v); b.vx *= k; b.vy *= k; b.wx *= k; b.wy *= k; }
        b.wz *= Math.max(0, 1 - PF.spinDecay * dt);
      }
      b.x += b.vx * dt; b.y += b.vy * dt;
    }

    /* ---- the rails ---- */
    function railPos(r, s) {
      s = clamp(s, 0, r.len); let i = 1; while (i < r.cum.length - 1 && r.cum[i] < s) i++;
      const a = r.path[i - 1], c = r.path[i], k = (s - r.cum[i - 1]) / Math.max(1e-6, r.cum[i] - r.cum[i - 1]);
      const d = r.cum[i] - r.cum[i - 1] || 1;
      return { x: a[0] + (c[0] - a[0]) * k, y: a[1] + (c[1] - a[1]) * k, z: a[2] + (c[2] - a[2]) * k, tx: (c[0] - a[0]) / d, ty: (c[1] - a[1]) / d, tz: (c[2] - a[2]) / d, i };
    }
    function stepRailPos(b) { const q = railPos(b.rail, b.s); b.x = q.x; b.y = q.y; b.z = q.z; b.vx = q.tx * b.u; b.vy = q.ty * b.u; b.vz = q.tz * b.u; }
    function railCurv(r, i) { if (i < 2 || i >= r.path.length) return 0; const a = r.path[i - 2], b = r.path[i - 1], c = r.path[i]; const d1 = hyp(b[0] - a[0], b[1] - a[1]), d2 = hyp(c[0] - b[0], c[1] - b[1]); if (!d1 || !d2) return 0; const t1 = Math.atan2(b[1] - a[1], b[0] - a[0]), t2 = Math.atan2(c[1] - b[1], c[0] - b[0]); let da = t2 - t1; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; return Math.abs(da) / ((d1 + d2) / 2); }
    function enterRails(b, ox, oy) {
      for (const r of T.rails) {
        const [ax, ay] = r.entry.a, [bx, by] = r.entry.b, ex = bx - ax, ey = by - ay;
        const s0 = (ox - ax) * ey - (oy - ay) * ex, s1 = (b.x - ax) * ey - (b.y - ay) * ex;
        if (!(s0 < 0 && s1 >= 0) || b.z > 10) continue;   // crossed from the left of a→b to the right (into the mouth)
        const L2 = ex * ex + ey * ey, t = ((b.x - ax) * ex + (b.y - ay) * ey) / L2; if (t < 0 || t > 1) continue;
        const nL = Math.sqrt(L2), nx = ey / nL, ny = -ex / nL, u = b.vx * nx + b.vy * ny;
        if (u <= 0) continue;
        b.mode = 'rail'; b.rail = r; b.s = 0; b.u = u * r.made; b.lat = (t - .5) * nL; b.vz = 0;
        emit('railIn', { id: r.id, ball: b.id, v: u });
        return true;
      }
      return false;
    }
    function stepRail(b, dt) {
      const r = b.rail, p = railPos(r, b.s), s0 = b.s;
      // gravity along the path (rolling: 5/7), rolling drag, the side drag in curves (the ball pressed against the wall)
      const gT = (0 * p.tx) + (-gS * p.ty) + (-gC * p.tz);
      const kap = railCurv(r, p.i);
      let a = gT * 5 / 7 - Math.sign(b.u) * (r.drag * gC + r.side * b.u * b.u * kap);
      // never rest on a level stretch: a ball almost stopped rolls off toward the nearer end (back out early, on past the middle)
      if (Math.abs(b.u) < 25 && Math.abs(gT) < 40) a += (b.s > r.len * .5 ? 1 : -1) * 260;
      b.u += a * dt; b.s += b.u * dt;
      b.lat *= Math.max(0, 1 - dt * 6);
      // the diverter: switched (and swung over) when the ball reaches it → on along the branch
      if (r.branch && r.div > .9 && b.u > 0 && s0 < r.branch.s0 && b.s >= r.branch.s0) { b.rail = r.branch; b.s -= r.branch.s0; emit('railDiv', { id: r.id, ball: b.id }); return stepRailPos(b); }
      // a ball rolling back up a branch (it never should) returns to its parent rail at the fork
      if (r.parent && b.s <= 0 && b.u <= 0) { b.rail = r.parent; b.s = r.branch ? 0 : r.parent.branch.s0 + b.s; return stepRailPos(b); }
      const q = railPos(r, b.s);
      b.x = q.x; b.y = q.y; b.z = q.z; b.vx = q.tx * b.u; b.vy = q.ty * b.u; b.vz = q.tz * b.u;
      // rolling spin along the path
      b.wx = -b.vy / BR; b.wy = b.vx / BR;
      if (b.s <= 0 && b.u <= 0) {   // ran back out of the mouth
        const [ax, ay] = r.entry.a, [bx, by] = r.entry.b, ex = bx - ax, ey = by - ay, nL = hyp(ex, ey), nx = ey / nL, ny = -ex / nL;
        b.mode = 'pf'; b.rail = null; b.z = 0; b.vz = 0; b.x = (ax + bx) / 2 + ex / nL * b.lat - nx * 2; b.y = (ay + by) / 2 + ey / nL * b.lat - ny * 2; b.vx = nx * b.u * .9; b.vy = ny * b.u * .9;
        emit('railOut', { id: r.id, ball: b.id, made: false });
      } else if (b.s >= r.len && r.into) {
        // the rail ends in a scoop (the ball drops into it from above)
        const S = T.scoops.find(s2 => s2.id === r.into); b.mode = 'held'; b.rail = null; b.held = S.id; b.x = S.x; b.y = S.y; b.z = 0; b.vx = b.vy = b.vz = 0; b.wx = b.wy = b.wz = 0; S.held.push(b);
        emit('railOut', { id: r.parent ? r.parent.id : r.id, ball: b.id, made: true, div: true, v: Math.abs(b.u) });
        emit('sw', { id: S.id, dev: 'scoop', ball: b.id, v: 0, via: r.parent ? r.parent.id : r.id });
      } else if (b.s >= r.len) {
        const X = r.exit || {}; b.mode = 'pf'; b.rail = null;
        const v = Math.abs(b.u) * (X.k != null ? X.k : .8), d = X.dir != null ? X.dir : Math.atan2(q.ty, q.tx);
        b.x = X.at ? X.at[0] : q.x; b.y = X.at ? X.at[1] : q.y; b.z = X.z != null ? X.z : 0; b.vx = Math.cos(d) * v; b.vy = Math.sin(d) * v; b.vz = X.vz || 0;
        emit('railOut', { id: r.id, ball: b.id, made: true, v: Math.abs(b.u) });
        emit('sw', { id: r.id, dev: 'ramp', ball: b.id });
      }
    }

    /* ---- triggers (rollovers, spinners, scoops, kickers) ---- */
    function triggers(b, ox, oy) {
      if (b.z > 8) return;
      for (const R of T.rollovers) { const inside = hyp(b.x - R.x, b.y - R.y) < R.r + 4; if (inside && !R.in.has(b.id)) { R.in.add(b.id); emit('sw', { id: R.id, dev: 'rollover', ball: b.id, vy: b.vy }); } else if (!inside && hyp(b.x - R.x, b.y - R.y) > R.r + 10) R.in.delete(b.id); }
      for (const S of T.spinners) {
        const [ax, ay] = S.a, [bx, by] = S.b, ex = bx - ax, ey = by - ay, s0 = (ox - ax) * ey - (oy - ay) * ex, s1 = (b.x - ax) * ey - (b.y - ay) * ex;
        if (s0 * s1 < 0) { const L2 = ex * ex + ey * ey, t = ((b.x - ax) * ex + (b.y - ay) * ey) / L2; if (t >= -.1 && t <= 1.1) { const nL = Math.sqrt(L2), vn = (b.vx * ey - b.vy * ex) / nL; S.w += vn / 9; emit('sw', { id: S.id, dev: 'spinnerHit', ball: b.id, v: Math.abs(vn) }); b.vx *= 1 - S.drag; b.vy *= 1 - S.drag; } }
      }
      for (const S of T.scoops) {
        if (b.noScoop > W.t) continue;   // just ejected: let it leave
        const d = hyp(b.x - S.x, b.y - S.y);
        if (d < S.r * .55) {
          const v = hyp(b.vx, b.vy);
          if (v < S.vmax) { b.mode = 'held'; b.held = S.id; b.x = S.x; b.y = S.y; b.vx = b.vy = b.vz = 0; b.wx = b.wy = b.wz = 0; S.held.push(b); emit('sw', { id: S.id, dev: 'scoop', ball: b.id, v }); return; }
          else if (W.t - (S.t || 0) > .2) { S.t = W.t; emit('hit', { ball: b.id, kind: 'scoopLip', id: S.id, snd: 'metal', v }); const k = .55; b.vx *= -k * .6; b.vy *= -k; }
        }
      }
      for (const M of T.magnets) {
        if (!M.armed || W.tilted || hyp(b.x - M.x, b.y - M.y) > M.r) continue;
        M.armed = false; b.mode = 'mag'; b.held = M.id; b.mag = { M, t0: W.t, x0: b.x, y0: b.y, v: hyp(b.vx, b.vy) }; b.vx = b.vy = b.vz = 0;
        emit('sw', { id: M.id, dev: 'magnet', ball: b.id }); return;
      }
      for (const K of T.kickers) {
        if (hyp(b.x - K.x, b.y - K.y) < K.r && W.t - K.t > .5) {
          if (K.armed && !W.tilted) { K.t = W.t; b.vx = Math.cos(K.dir) * K.v; b.vy = Math.sin(K.dir) * K.v; emit('sw', { id: K.id, dev: 'kicker', ball: b.id, fired: true }); }
          else if (!K.armed && W.t - K.t > .5) { K.t = W.t; emit('sw', { id: K.id, dev: 'kicker', ball: b.id, fired: false }); }
        }
      }
    }
    function ballBall() {
      const B = W.balls;
      for (let i = 0; i < B.length; i++) { const a = B[i]; if (a.mode !== 'pf') continue;
        for (let j = i + 1; j < B.length; j++) { const c = B[j]; if (c.mode !== 'pf' || Math.abs(a.z - c.z) > BR) continue;
          const dx = c.x - a.x, dy = c.y - a.y, d = hyp(dx, dy); if (d >= 2 * BR || d < 1e-6) continue;
          const nx = dx / d, ny = dy / d, pen = 2 * BR - d; a.x -= nx * pen / 2; a.y -= ny * pen / 2; c.x += nx * pen / 2; c.y += ny * pen / 2;
          const vn = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny; if (vn >= 0) continue;
          const e = MATS.ball.e, J = -(1 + e) * vn / 2;
          a.vx -= J * nx; a.vy -= J * ny; c.vx += J * nx; c.vy += J * ny;
          if (-vn > 120) emit('hit', { ball: a.id, kind: 'ball', snd: 'ball', v: -vn });
        } }
    }

    /* ---- the magnet's catch and its ride: the ball is pulled onto the magnet, held, then carried along the ride ---- */
    function stepMag(b, dt) {
      const g = b.mag, M = g.M, t = W.t - g.t0;
      if (b.mode === 'mag') {
        const k = Math.min(1, t / .1), e = 1 - (1 - k) * (1 - k);
        b.x = g.x0 + (M.x - g.x0) * e; b.y = g.y0 + (M.y - g.y0) * e; b.z = 0;
        b.wx *= Math.max(0, 1 - dt * 20); b.wy *= Math.max(0, 1 - dt * 20);
        if (t >= M.hold) { if (M.ride) { const P = [[M.x, M.y, 0]].concat(M.ride), cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2])); b.mode = 'carry'; g.P = P; g.cum = cum; g.t1 = W.t; emit('carry', { id: M.id, ball: b.id }); } else release(b, M.x, M.y, 0); }
        return;
      }
      // the ride: eased in and out along the path (a slow lift, a fast swing, a gentle set-down)
      const k = clamp((W.t - g.t1) / M.rideT, 0, 1), e = k * k * (3 - 2 * k), L = g.cum[g.cum.length - 1];
      const q = polyAt(g.P, g.cum, e * L), ox = b.x, oy = b.y, oz = b.z;
      b.x = q.x; b.y = q.y; b.z = q.z;
      const vx = (b.x - ox) / dt, vy = (b.y - oy) / dt; b.wx = -vy / BR; b.wy = vx / BR; b.vz = (b.z - oz) / dt;
      if (k >= 1) { const [a, v] = M.out; release(b, b.x, b.y, b.z); b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; b.vz = 0; emit('release', { id: M.id, ball: b.id }); }
    }
    function release(b, x, y, z) { b.mode = 'pf'; b.held = null; b.x = x; b.y = y; b.z = z; b.vx = b.vy = b.vz = 0; b.mag = null; }
    W.carrying = () => W.balls.find(b => b.mode === 'carry' || b.mode === 'mag') || null;

    /* ---- one fixed step ---- */
    function sub(dt) {
      W.t += dt;
      for (const f of T.flippers) stepFlipper(f, dt);
      stepPlunger(dt);
      for (const S of T.spinners) { S.ang += S.w * dt; const d = S.w; S.w -= Math.sign(S.w) * Math.min(Math.abs(S.w), (2 + Math.abs(S.w) * .9) * dt); if (Math.floor(S.ang / Math.PI) !== Math.floor((S.ang - d * dt) / Math.PI)) emit('sw', { id: S.id, dev: 'spinner' }); }
      for (const G2 of T.gates) G2.open = Math.max(0, G2.open - dt * 4);
      stepMovers(dt);
      for (let i = 0; i < W.balls.length; i++) {
        const b = W.balls[i];
        if (b.mode === 'rail') { stepRail(b, dt); continue; }
        if (b.mode === 'mag' || b.mode === 'carry') { stepMag(b, dt); continue; }
        if (b.mode !== 'pf') continue;
        const ox = b.x, oy = b.y;
        stepBallPF(b, dt);
        if (enterRails(b, ox, oy)) continue;
        for (let it = 0; it < 2; it++) { collideStatic(b); collideFlippers(b); collidePlunger(b, dt); if (T.movers.length) collideMovers(b); }
        triggers(b, ox, oy);
        if (b.y < T.drainY) { b.mode = 'gone'; emit('drain', { ball: b.id }); }
      }
      if (W.balls.length > 1) ballBall();
      W.balls = W.balls.filter(b => b.mode !== 'gone');
      W.stats.steps++;
    }
    // advance by dt seconds (the page's frame time): fixed steps, more when fast
    let acc = 0;
    W.step = (dt) => {
      if (W.frozen) return W.flush();
      acc += Math.min(dt, .1);
      while (acc >= STEP) {
        acc -= STEP;
        let vmax = 0; for (const b of W.balls) { const v = hyp(b.vx, b.vy); if (v > vmax) vmax = v; }
        let fw = 0; for (const f of T.flippers) fw = Math.max(fw, Math.abs(f.w) * (f.L + f.r1));
        if (vmax > W.stats.maxV) W.stats.maxV = vmax;
        const n = clamp(Math.ceil((vmax + fw) * STEP / 2.2), 1, MAXSUB);
        for (let k = 0; k < n; k++) sub(STEP / n);
      }
      // the nudge (the cabinet springs back) and the tilt bob settling
      // (mm, mm/s; a damped spring integrated implicitly, so it stays stable at any frame time)
      const N = W.nudge, k = 26 * 26, c = 2 * .45 * 26, h = Math.min(dt, .05), den = 1 + c * h + k * h * h;
      N.vx = (N.vx - (k * N.x) * h) / den; N.vy = (N.vy - (k * N.y) * h) / den; N.x += N.vx * h; N.y += N.vy * h;
      if (!isFinite(N.x + N.y + N.vx + N.vy)) N.x = N.y = N.vx = N.vy = 0;
      W.tiltBob = Math.max(0, W.tiltBob - dt * 900);
      return W.flush();
    };
    W.flush = () => { const e = W.ev; W.ev = []; return e; };
    W.rollSpeed = b => hyp(b.vx, b.vy, b.vz);
    return W;
  }

  const api = { Builder, World, BR, G, STEP, MATS, PF, flipperSD, segClosest, rng };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PinPhys = api;
})(typeof self !== 'undefined' ? self : this);
