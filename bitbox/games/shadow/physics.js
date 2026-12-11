/* SHADOWPLAY — the lamp, the shadows it throws on the wall, and Kage who walks on them. Shared by the game and by
   tools/bitbox-shadow-check.js (Node), so the check runs exactly the physics the player gets (claude/bitbox-shadow-spec.md §3).
   The wall is the world (x right, y down, 224 px high). Every room (zone) has one lamp. Things in front of the wall are
   convex polygons given where their shadow falls when the lamp hangs at the room's reference point; a thing at rate r
   (how much nearer the lamp than the wall it stands) throws its shadow shifted by -r × (how far the lamp has moved).
   A thing with a back face and a front face (r0 ≠ r1) throws the hull of both: its shadow stretches as the lamp swings.
   Each frame the visible strip of wall is rasterised into a mask (0 = lit wall, 255 = fixed wall pieces, n = thing n),
   and Kage, the monsters and the light all read that mask: what you see is exactly what you stand on. */
(function (root) {
'use strict';
const WH = 224;
const K = {
  VMAX: 1.6, ACC: 0.24, DEC: 0.32, AIRACC: 0.17, AIRDRAG: 0.02,
  JUMP: 4.15, G_HOLD: 0.2, G_REL: 0.46, G_FALL: 0.3, VFALL: 4.6,
  COYOTE: 6, BUFFER: 8, STEP: 3, SNAP: 4,
  LAMPV: 1.8, LAMPA: 0.22, LAMPV0: 0.5,
  BW: 8, BH: 15,              // Kage's box: 8 wide, 15 tall, feet on the row y
};

/* ---------------- geometry ---------------- */
function hull(P) {
  const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  up.pop(); lo.pop(); return lo.concat(up);
}
// fill a convex polygon (pixel centres inside) into the mask, only in columns [xa, xb)
function fillConvex(M, poly, id, xa, xb) {
  let y0 = 1e9, y1 = -1e9; for (const q of poly) { if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; }
  const ya = Math.max(0, Math.ceil(y0 - 0.5)), yb = Math.min(WH - 1, Math.floor(y1 - 0.5)); if (ya > yb) return;
  const n = poly.length, w = M.w, d = M.d, X0 = M.x0;
  xa = Math.max(xa, X0); xb = Math.min(xb, X0 + w);
  for (let y = ya; y <= yb; y++) {
    const yc = y + 0.5; let lo = 1e9, hi = -1e9;
    for (let i = 0; i < n; i++) {
      const a = poly[i], b = poly[(i + 1) % n];
      if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) { const x = a[0] + (yc - a[1]) * (b[0] - a[0]) / (b[1] - a[1]); if (x < lo) lo = x; if (x > hi) hi = x; }
    }
    if (lo > hi) continue;
    const pa = Math.max(xa, Math.ceil(lo - 0.5)), pb = Math.min(xb - 1, Math.floor(hi - 0.5)), row = y * w - X0;
    for (let x = pa; x <= pb; x++) d[row + x] = id;
  }
}

/* ---------------- things in front of the wall ---------------- */
// the moving toys: rot (spins about cx,cy), swing (a pendulum), slide (there and back), bob (up and down)
function animAt(an, t) {
  if (!an) return null;
  const ph = an.ph || 0;
  if (an.k === 'rot') return { a: (an.a0 || 0) + an.w * t, cx: an.cx, cy: an.cy, dx: 0, dy: 0 };
  if (an.k === 'swing') return { a: an.amp * Math.sin(2 * Math.PI * (t / an.per + ph)), cx: an.cx, cy: an.cy, dx: 0, dy: 0 };
  if (an.k === 'orbit') { const a = (an.a0 || 0) + an.w * t; return { a: 0, cx: 0, cy: 0, dx: an.rad * Math.cos(a) - an.rad * Math.cos(an.a0 || 0), dy: an.rad * Math.sin(a) - an.rad * Math.sin(an.a0 || 0) }; }
  const s = 0.5 - 0.5 * Math.cos(2 * Math.PI * (t / an.per + ph));
  return { a: 0, cx: 0, cy: 0, dx: (an.dx || 0) * s, dy: (an.dy || 0) * s };
}
function fwd(T, x, y) {
  if (!T) return [x, y];
  if (T.a) { const c = Math.cos(T.a), s = Math.sin(T.a), u = x - T.cx, v = y - T.cy; return [T.cx + u * c - v * s, T.cy + u * s + v * c]; }
  return [x + T.dx, y + T.dy];
}
function inv(T, x, y) {
  if (!T) return [x, y];
  if (T.a) { const c = Math.cos(-T.a), s = Math.sin(-T.a), u = x - T.cx, v = y - T.cy; return [T.cx + u * c - v * s, T.cy + u * s + v * c]; }
  return [x - T.dx, y - T.dy];
}
// the shadow of one part: its polygon moved by the toy's motion, then shifted by the lamp (front and back faces)
function partShadow(p, T, lx, ly) {
  const a = [], s0 = -p.r0, s1 = -p.r1;
  for (const q of p.pts) { const [x, y] = fwd(T, q[0], q[1]); a.push([x + s0 * lx, y + s0 * ly]); if (p.r1 !== p.r0) a.push([x + s1 * lx, y + s1 * ly]); }
  return p.r1 !== p.r0 ? hull(a) : a;
}
function zoneAt(L, x) { const Z = L.zones; for (let i = 0; i < Z.length; i++) if (x < Z[i].x1) return i; return Z.length - 1; }
// lamp offset from the room's reference point
function lampD(L, st, zi) { const z = L.zones[zi], lp = st.lamps[zi]; return [lp[0] - z.ref[0], lp[1] - z.ref[1]]; }

/* ---------------- the mask: the strip of wall [x0, x0+w) ---------------- */
function raster(L, st, x0, w, M) {
  if (!M || M.w !== w) M = { w, h: WH, d: new Uint8Array(w * WH), e: new Uint8Array(w * WH), ids: [] };
  M.x0 = x0; M.d.fill(0); M.e.fill(0); M.ids.length = 0; M.st = st;
  for (const s of L.solids) {
    if (s.x + s.w <= x0 || s.x >= x0 + w) continue;
    const xa = Math.max(x0, s.x), xb = Math.min(x0 + w, s.x + s.w), ya = Math.max(0, s.y), yb = Math.min(WH, s.y + s.h);
    for (let y = ya; y < yb; y++) M.d.fill(255, y * w + xa - x0, y * w + xb - x0);
  }
  L.zones.forEach((z, zi) => {
    if (z.x1 <= x0 || z.x0 >= x0 + w) return;
    const [lx, ly] = lampD(L, st, zi);
    z.objs.forEach((o, oi) => {
      if (o.gone && o.gone(st)) return;
      const id = M.ids.push({ zi, oi }); if (id > 250) throw new Error('too many shadows on screen');
      const T = animAt(o.anim, st.t);
      const xa = Math.max(z.x0, o.cx0 != null ? o.cx0 : -1e9), xb = Math.min(z.x1, o.cx1 != null ? o.cx1 : 1e9);
      for (const p of o.parts) fillConvex(p.deco ? { w: M.w, d: M.e, x0: M.x0 } : M, partShadow(p, p.still ? null : T, lx, ly), id, xa, xb);
    });
  });
  return M;
}
function at(M, x, y) {
  x = Math.floor(x); y = Math.floor(y);
  if (y < 0 || y >= WH) return 0;
  if (x < 0) return 255;
  const i = x - M.x0; if (i < 0 || i >= M.w) return 0;
  return M.d[y * M.w + i];
}
// where a point on a thing's shadow goes between two states (for carrying Kage along on a moving shadow)
function follow(L, ref, stA, stB, x, y) {
  const z = L.zones[ref.zi], o = z.objs[ref.oi], rc = o.rc != null ? o.rc : (o.parts[0].r0 + o.parts[0].r1) / 2;
  const [ax, ay] = lampD(L, stA, ref.zi), [bx, by] = lampD(L, stB, ref.zi);
  const [px, py] = inv(animAt(o.anim, stA.t), x + rc * ax, y + rc * ay);
  const [qx, qy] = fwd(animAt(o.anim, stB.t), px, py);
  return [qx - rc * bx, qy - rc * by];
}

/* ---------------- Kage ---------------- */
function newKage(x, y) { return { x, y, vx: 0, vy: 0, gnd: 0, face: 1, coy: 0, buf: 0, jumping: false, air: 0, inv: 0 }; }
function hit(M, L, xi, yi) {
  const W = L.W;
  for (let y = yi - K.BH; y < yi; y++) {
    if (y < 0) continue; if (y >= WH) break;
    for (let x = xi - 4; x < xi + 4; x++) { if (x < 0 || x >= W) return 255; const v = at(M, x, y); if (v) return v; }
  }
  return 0;
}
// what Kage stands on: the solid right under his feet (the centre first)
function under(M, L, xi, yi) {
  if (yi < 0 || yi >= WH) return 0;
  const c = at(M, xi, yi) || at(M, xi - 1, yi); if (c) return c;
  for (let x = xi - 4; x < xi + 4; x++) { const v = at(M, x, yi); if (v) return v; }
  return 0;
}
function ref(M, id) { return id && id !== 255 ? M.ids[id - 1] : null; }
// after the wall moved under or around him: free him with the smallest push (up first, then the way it moved)
function unstick(P, M, L, pref) {
  const xi = Math.round(P.x), yi = Math.round(P.y);
  if (!hit(M, L, xi, yi)) return true;
  for (let u = 1; u <= 10; u++) if (!hit(M, L, xi, yi - u)) { P.y = yi - u; if (P.vy > 0) P.vy = 0; return true; }
  const sd = pref || P.face || 1;
  for (let d = 1; d <= 12; d++) for (const s of [sd, -sd]) {
    if (!hit(M, L, xi + s * d, yi)) { P.x = xi + s * d; return true; }
    for (let u = 1; u <= 6; u++) if (!hit(M, L, xi + s * d, yi - u)) { P.x = xi + s * d; P.y = yi - u; return true; }
  }
  for (let d = 1; d <= 8; d++) if (!hit(M, L, xi, yi + d)) { P.y = yi + d; return true; }
  return false;
}
// one 60 Hz step. inp: { l, r, jp (A pressed), jh (A held), lamp (B held: the pad moves the lamp, not Kage) }
function step(P, inp, M, L) {
  const ev = {};
  const wasG = !!P.gnd;
  const dir = inp.lamp ? 0 : (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
  if (dir) { P.vx += dir * (wasG ? K.ACC : K.AIRACC); if (Math.abs(P.vx) > K.VMAX) P.vx = Math.sign(P.vx) * K.VMAX; P.face = dir; }
  else if (wasG) { const d = Math.min(Math.abs(P.vx), K.DEC); P.vx -= Math.sign(P.vx) * d; }
  else P.vx *= 1 - K.AIRDRAG;
  if (inp.jp) P.buf = K.BUFFER; else if (P.buf > 0) P.buf--;
  if (wasG) P.coy = K.COYOTE; else if (P.coy > 0) P.coy--;
  if (P.buf > 0 && P.coy > 0) { P.vy = -K.JUMP; P.jumping = true; P.buf = 0; P.coy = 0; P.gnd = 0; ev.jump = 1; }
  if (!P.gnd) { const g = P.vy < 0 ? (inp.jh && P.jumping ? K.G_HOLD : K.G_REL) : K.G_FALL; P.vy = Math.min(K.VFALL, P.vy + g); }
  // across, a pixel at a time; small bumps (up to STEP) are stepped over on the ground
  let xi = Math.round(P.x), yi = Math.round(P.y);
  const tx = Math.round(P.x + P.vx); P.x += P.vx;
  while (xi !== tx) {
    const s = Math.sign(tx - xi);
    if (!hit(M, L, xi + s, yi)) { xi += s; continue; }
    let up = 0; if (P.gnd) for (let u = 1; u <= K.STEP; u++) if (!hit(M, L, xi + s, yi - u)) { up = u; break; }
    if (up) { xi += s; yi -= up; P.y = yi; continue; }
    P.x = xi; P.vx = 0; ev.wall = s; break;
  }
  // down / up
  const ty = Math.round(P.y + P.vy); let landed = false;
  if (P.gnd && P.vy >= 0) { P.vy = 0; }
  else {
    P.y += P.vy;
    while (yi !== ty) {
      const s = Math.sign(ty - yi);
      if (!hit(M, L, xi, yi + s)) { yi += s; continue; }
      P.y = yi; if (s > 0) landed = true; else ev.bonk = 1; P.vy = 0; break;
    }
  }
  // standing? (feet on the row y): follow slopes down a few pixels, step onto the ground found
  let g = P.vy >= 0 ? under(M, L, xi, yi) : 0;
  if (!g && wasG && P.vy >= 0) for (let d = 1; d <= K.SNAP; d++) { if (hit(M, L, xi, yi + d)) break; const u = under(M, L, xi, yi + d); if (u) { yi += d; P.y = yi; g = u; break; } }
  if (g && P.vy >= 0) {
    if (!wasG && (landed || P.air > 2)) ev.land = P.air;
    P.gnd = g; P.vy = 0; P.jumping = false; P.air = 0; P.y = yi;
  } else { P.gnd = 0; P.air++; }
  if (P.y > WH + 20) ev.fall = 1;
  return ev;
}

/* ---------------- the lamp ---------------- */
// hold B: the pad swings the lamp about its room's box (a soft start for fine aiming)
function stepLamp(lp, vel, dx, dy, box) {
  const ev = {};
  for (const [k, d] of [[0, dx], [1, dy]]) {
    if (!d) { vel[k] = 0; continue; }
    if (Math.sign(vel[k]) !== d) vel[k] = d * K.LAMPV0;
    vel[k] = d * Math.min(K.LAMPV, Math.abs(vel[k]) + K.LAMPA);
    const lo = box[k], hi = box[k + 2], n = lp[k] + vel[k];
    if (n < lo || n > hi) { if ((d < 0 && lp[k] > lo) || (d > 0 && lp[k] < hi)) ev.edge = 1; lp[k] = Math.max(lo, Math.min(hi, n)); vel[k] = 0; }
    else lp[k] = n;
  }
  return ev;
}
// the whole wall moving one frame: the lamp (if it moved) and the toys' motion carry Kage along on what he stands on,
// and push him out of what moves into him. If the lamp would crush him, the lamp stays where it was (it "won't go").
// Returns the new mask, and blocked = true when the lamp move was refused.
function advance(L, P, stOld, stNew, Mold, x0, w, Mnew) {
  let M = raster(L, stNew, x0, w, Mnew), blocked = false;
  const carryFrom = st => {
    const r = ref(Mold, P.gnd);
    if (r && P.vy >= 0) {
      const [nx, ny] = follow(L, r, stOld, st, P.x, P.y);
      const dx = nx - P.x, dy = ny - P.y;
      if (Math.abs(dx) < 12 && Math.abs(dy) < 12) return [dx, dy];
    }
    return [0, 0];
  };
  const save = { x: P.x, y: P.y, vy: P.vy };
  let [dx, dy] = carryFrom(stNew);
  P.x += dx; P.y += dy;
  const settle = () => {
    if (!unstick(P, M, L, Math.sign(dx) || P.face)) return false;
    // keep his feet on the thing that carried him (it may have dropped a little faster than he did)
    if (P.gnd && P.vy >= 0) { const xi = Math.round(P.x); let yi = Math.round(P.y); if (!under(M, L, xi, yi)) for (let d = 1; d <= 6; d++) { if (hit(M, L, xi, yi + d)) break; if (under(M, L, xi, yi + d)) { P.y = yi + d; break; } } }
    return true;
  };
  if (!settle()) {
    const moved = stNew.lamps.some((l, i) => l[0] !== stOld.lamps[i][0] || l[1] !== stOld.lamps[i][1]);
    if (moved) {
      stNew.lamps = stOld.lamps.map(l => l.slice()); blocked = true;
      M = raster(L, stNew, x0, w, M); Object.assign(P, save);
      [dx, dy] = carryFrom(stNew); P.x += dx; P.y += dy;
      if (!settle()) P.squeezed = 1;
    } else P.squeezed = 1;
  }
  return { M, blocked };
}
const clone = st => ({ t: st.t, lamps: st.lamps.map(l => l.slice()) });

/* ---------------- one frame of the wall: the lamp, the toys, Kage (the game and the check both run this) ---------------- */
const MW = 384;   // the mask covers the screen and 32 px either side
function world(L) {
  const Wd = { L, st: { t: 0, lamps: L.zones.map(z => z.start.slice()) }, P: newKage(L.start[0], L.start[1]), lv: [0, 0], M: null, M2: null, x0: 0 };
  return Wd;
}
function mask(Wd, camX) { Wd.x0 = Math.floor(camX) - 32; Wd.M = raster(Wd.L, Wd.st, Wd.x0, MW, Wd.M); return Wd.M; }
// inp: { l, r, u, d, jp, jh, lamp }; camX: the left edge of the screen in the world
function tick(Wd, inp, camX) {
  const L = Wd.L, P = Wd.P, st0 = Wd.st, st1 = clone(st0); st1.t++;
  const ev = {}, zi = zoneAt(L, P.x);
  if (inp.lamp && !P.dead) {
    const e = stepLamp(st1.lamps[zi], Wd.lv, (inp.r ? 1 : 0) - (inp.l ? 1 : 0), (inp.d ? 1 : 0) - (inp.u ? 1 : 0), L.zones[zi].box);
    if (e.edge) ev.edge = 1;
  } else { Wd.lv[0] = Wd.lv[1] = 0; }
  if (!Wd.M) mask(Wd, camX);
  const x0 = Math.floor(camX) - 32;
  P.squeezed = 0;
  const r = advance(L, P, st0, st1, Wd.M, x0, MW, Wd.M2);
  Wd.M2 = Wd.M; Wd.M = r.M; Wd.x0 = x0; Wd.st = st1;
  if (r.blocked) ev.blocked = 1;
  if (st1.lamps[zi][0] !== st0.lamps[zi][0] || st1.lamps[zi][1] !== st0.lamps[zi][1]) ev.lampMoved = 1;
  Object.assign(ev, step(P, inp, Wd.M, L));
  return ev;
}

/* ---------------- the pilot: plays a stage's written way through (stages.js sol) ----------------
   Used by tools/bitbox-shadow-check.js (every stage must be played to its goal) and by the attract demo.
   pilot(L)(Wd) gives this frame's input, null once the route is done, and throws when a step fails. */
function pilot(L) {
  let ci = 0, sub = null;
  const make = c => {
    const k = c[0];
    if (k === 'go') {
      const x = c[1]; let best = 1e9, since = 0, ph = 0, n = 0;
      return Wd => {
        const P = Wd.P;
        if (ph === 0) {
          const dx = x - P.x;
          if (Math.abs(dx) <= 1.2 || (Math.abs(P.vx) > 0.6 && Math.abs(dx) < 6 && Math.sign(dx) === Math.sign(P.vx))) ph = 1;
          else {
            if (Math.abs(dx) < best - 1) { best = Math.abs(dx); since = 0; } else if (++since > 60) throw new Error('stuck at x ' + P.x.toFixed(1) + ' y ' + P.y.toFixed(0));
            return { [dx > 0 ? 'r' : 'l']: 1 };
          }
        }
        if (P.gnd && Math.abs(P.vx) < 0.05) return true;
        if (++n > 240) throw new Error('never settled near x ' + P.x.toFixed(0));
        return {};
      };
    }
    if (k === 'jump') {
      // jump toward x (A held `hold` frames); landing short on something on the way is fine: walk on, and jump again
      // when a wall stops him (at most 3 more times)
      const x = c[1], hold = c[2] || 20; let d = null, ph = 0, n = 0, tries = 0, lastX = 0, still = 0;
      const past = P => d === 'r' ? P.x >= x - 2 : P.x <= x + 2;
      return Wd => {
        const P = Wd.P;
        if (d == null) d = x > P.x ? 'r' : 'l';
        if (ph === 0) { ph = 1; n = 0; return { [d]: 1, jp: 1, jh: 1 }; }
        if (ph === 1) {
          if (n === 0 && P.gnd) throw new Error('could not take off at x ' + P.x.toFixed(1));
          n++;
          if (P.gnd && n >= 4) { ph = past(P) ? 3 : 2; still = 0; lastX = Math.abs(x - P.x); }
          else { if (n > 400) throw new Error('timeout in the air'); return Object.assign(past(P) ? {} : { [d]: 1 }, { jh: n < hold ? 1 : 0 }); }
        }
        if (ph === 2) {   // landed short: walk on; a wall (no progress on the ground) means jump again
          if (past(P)) ph = 3;
          else {
            const dist = Math.abs(x - P.x);
            if (dist < lastX - 0.5) { lastX = dist; still = 0; } else if (P.gnd && ++still > 5) { if (++tries > 3) throw new Error('could not get past x ' + P.x.toFixed(1) + ' y ' + P.y.toFixed(0)); ph = 0; return {}; }
            if (++n > 1200) throw new Error('timeout');
            return { [d]: 1 };
          }
        }
        if (P.gnd && Math.abs(P.vx) < 0.05) return true;
        if (++n > 1600) throw new Error('never settled');
        return {};
      };
    }
    if (k === 'lamp') {
      let n = 0, zi = -1, prev = null, same = 0;
      return Wd => {
        if (zi < 0) zi = zoneAt(Wd.L, Wd.P.x);
        const lp = Wd.st.lamps[zi], dx = c[1] - lp[0], dy = c[2] - lp[1];
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) { if (n >= 0) { n = -1; return {}; } return true; }
        if (prev && prev[0] === lp[0] && prev[1] === lp[1]) { if (++same > 3) throw new Error('the lamp is blocked at ' + lp.map(v => v.toFixed(0))); } else same = 0;
        prev = lp.slice();
        if (++n > 600) throw new Error('lamp never got there');
        const i = { lamp: 1 }; if (Math.abs(dx) >= 1) i[dx > 0 ? 'r' : 'l'] = 1; if (Math.abs(dy) >= 1) i[dy > 0 ? 'd' : 'u'] = 1;
        return i;
      };
    }
    if (k === 'waitGnd') {
      // c[5] (fresh): it must come into the window (if it is there already, wait till it has gone and comes again)
      const [, xa, xb, ya, yb, fresh] = c; let n = 0, armed = !fresh;
      return Wd => {
        let seen = false;
        for (let x = xa; x <= xb && !seen; x++) for (let y = ya; y <= yb; y++) { const v = at(Wd.M, x, y); if (v && v !== 255 && !at(Wd.M, x, y - 1)) { seen = true; break; } }
        if (seen && armed) return true;
        if (!seen) armed = true;
        if (++n > 1200) throw new Error('nothing came'); return {};
      };
    }
    if (k === 'waitX') { let n = 0; return Wd => { if (Wd.P.x >= c[1]) return true; if (++n > 1500) throw new Error('never carried to x ' + c[1] + ' (at ' + Wd.P.x.toFixed(0) + ')'); return {}; }; }
    if (k === 'waitY') { let n = 0; return Wd => { if (Wd.P.gnd && Wd.P.y <= c[1]) return true; if (++n > 1500) throw new Error('never lifted to y ' + c[1] + ' (at ' + Wd.P.y.toFixed(0) + ')'); return {}; }; }
    if (k === 'wait') { let n = 0; return () => ++n > c[1] ? true : {}; }
    if (k === 'ride') return () => true;
    throw new Error('unknown step ' + k);
  };
  const fn = Wd => {
    for (let guard = 0; guard < 50; guard++) {
      if (ci >= L.sol.length) return null;
      if (!sub) sub = make(L.sol[ci]);
      let r;
      try { r = sub(Wd); } catch (e) { e.step = ci; throw e; }
      if (r === true) { ci++; sub = null; continue; }
      return r;
    }
    return {};
  };
  fn.step = () => ci;
  return fn;
}

root.ShadowPhys = { pilot, K, WH, MW, world, mask, tick, hull, fillConvex, raster, at, hit, under, step, stepLamp, advance, newKage, animAt, fwd, partShadow, zoneAt, lampD, follow, unstick, clone };
})(typeof window !== 'undefined' ? window : globalThis);
