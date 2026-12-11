/* ROLLER BLAZE — skating physics and the level geometry. No DOM: tools/bitbox-roller-check.js runs it under Node with
   the same numbers the game uses (claude/bitbox-roller-spec.md §4, §8).
   A level is a list of surfaces along x (screen y grows downwards; y is the top of a surface, the player's y is her feet):
     solid {x0, x1, y}       ground and blocks: stand on top, the sides are walls (a step of up to STEP px is climbed)
     ramp  {x0, x1, y, h}    rises from y (at x0) to y-h (at x1) on top of the ground; leaving its lip launches you
     plat  {x0, x1, y}       one-way: land on it from above, pass through from below
     rail  {x0, x1, y}       grind it: caught when your feet cross it falling
   Where no solid lies under x there is a pit. */
(function () {
'use strict';
const K = {
  ACC: 0.07, ACC_HI: 0.035, FRICT: 0.008, BRAKE: 0.14, TOP0: 2.2, TOP_STEP: 0.28, CRUISE: 1.2,
  JUMP: 4.5, G_UP: 0.22, G_UPREL: 0.5, G_DOWN: 0.32, VMAX: 6,
  RAMP_V: 2.8, RAMP_K: 0.7, GRIND_ACC: 0.015, POP: 4.0, POP_VX: 0.35,
  AIR_ACC: 0.05, AIR_TO: 1.6, STEP: 8, H: 22, HC: 14, W: 8, FALL_Y: 270,
};
const PH = {
  K,
  // build the lookup arrays once per level
  level(def) {
    const L = { len: def.len, solid: [], ramp: [], plat: [], rail: [] };
    for (const s of def.geo) L[s.k].push(s);
    for (const k of ['solid', 'ramp', 'plat', 'rail']) L[k].sort((a, b) => a.x0 - b.x0);
    return L;
  },
  // the top of solid ground / ramp at x (Infinity over a pit)
  ground(L, x) {
    let y = Infinity;
    for (const s of L.solid) { if (s.x0 > x) break; if (x < s.x1 && s.y < y) y = s.y; }
    for (const r of L.ramp) { if (r.x0 > x) break; if (x < r.x1) { const ry = r.y - r.h * (x - r.x0) / (r.x1 - r.x0); if (ry < y) y = ry; } }
    return y;
  },
  rampAt(L, x) { for (const r of L.ramp) { if (r.x0 > x) break; if (x < r.x1) return r; } return null; },
  // the highest solid top over [x-W/2, x+W/2] (for walls)
  wallTop(L, x) { return Math.min(PH.ground(L, x - K.W / 2), PH.ground(L, x + K.W / 2)); },
  top(lv) { return K.TOP0 + lv * K.TOP_STEP; },
  // one 60 Hz step. P: {x, y, vx, vy, on: 'ground'|'air'|'grind', sup (platform/rail ref index), ...}; inp: {r, l, jp, jh, d}
  // lv: the FLOW level 0..7 (top speed). Returns events: {land, launch, grind, ungrind, wall, jump, pop, fall}
  step(L, P, inp, lv, o) {
    o = o || {};
    const ev = {}, top = PH.top(lv) * (o.spd || 1);
    // speed along the ground (also on rails, where only the push is missing)
    if (P.on !== 'air') {
      if (inp.l) P.vx = Math.max(0, P.vx - K.BRAKE);
      else if (inp.r && P.on === 'ground') { if (P.vx < top) P.vx = Math.min(top, P.vx + (P.vx < K.CRUISE ? K.ACC * 1.6 : P.vx > top * 0.8 ? K.ACC_HI : K.ACC)); }
      else if (P.on === 'ground') P.vx = Math.max(0, P.vx - K.FRICT);
      if (P.vx > top) P.vx = Math.max(top, P.vx - 0.02);   // above top speed (after a hit to FLOW) eases down
    }
    if (P.on === 'grind') {
      const r = L.rail[P.sup];
      P.vx = Math.min(top + 0.3, P.vx + K.GRIND_ACC);
      if (inp.jp) { P.on = 'air'; P.vy = -K.POP; P.vx += K.POP_VX; P.jh = true; ev.pop = true; }
      else {
        P.x += P.vx;
        if (P.x > r.x1 || P.x < r.x0) { P.on = 'air'; P.vy = 0; P.jh = false; ev.ungrind = true; }
        else P.y = r.y;
        return ev;
      }
    }
    if (P.on === 'ground') {
      if (inp.jp) { P.on = 'air'; P.vy = -K.JUMP; P.jh = true; ev.jump = true; }
      else {
        const nx = P.x + P.vx, here = P.sup >= 0 ? null : PH.ground(L, nx);
        if (P.sup >= 0) {   // on a one-way platform
          const p = L.plat[P.sup];
          const gy = PH.ground(L, nx);
          if (gy < P.y - K.STEP) { P.vx = 0; ev.wall = true; }
          else if (gy <= P.y + 0.01) { P.x = nx; P.y = gy; P.sup = -1; }
          else if (nx > p.x1 || nx < p.x0) { P.x = nx; P.on = 'air'; P.vy = 0; P.jh = false; P.sup = -1; }
          else P.x = nx;
          return ev;
        }
        const r0 = PH.rampAt(L, P.x);
        if (here < P.y - K.STEP) { P.vx = 0; ev.wall = true; }   // a wall
        else if (here <= P.y + 3) { P.x = nx; P.y = here; }       // follow the ground (steps and slopes)
        else {
          P.x = nx;
          if (r0 && !PH.rampAt(L, nx) && P.vx > 0.5) {           // off the lip of a ramp: launch
            P.on = 'air'; P.vy = -(K.RAMP_V + P.vx * K.RAMP_K); P.jh = false; P.ramp = true; ev.launch = true;
          } else { P.on = 'air'; P.vy = 0; P.jh = false; }
        }
        return ev;
      }
    }
    // in the air: a little steering (→ pushes up to cruising speed, ← eases off), so a standing jump still gets you onto a ledge
    if (P.jh && !inp.jh) P.jh = false;
    if (inp.r && P.vx < K.AIR_TO) P.vx = Math.min(K.AIR_TO, P.vx + K.AIR_ACC);
    else if (inp.l) P.vx = Math.max(0, P.vx - K.AIR_ACC);
    P.vy += P.vy < 0 ? (P.jh ? K.G_UP : P.ramp ? K.G_UP : K.G_UPREL) : K.G_DOWN;
    if (P.vy > K.VMAX) P.vy = K.VMAX;
    const ox = P.x, oy = P.y;
    let nx = P.x + P.vx; const ny = P.y + P.vy;
    // walls: the solid at nx stands above the feet
    const wt = PH.ground(L, nx + K.W / 2);
    if (wt < Math.min(oy, ny) - 1 && P.vx > 0) {
      // the toes are over a ledge and the feet only a little below its top: step up onto it (no corner catches)
      if (ny - wt <= K.STEP && P.vy > -1) { P.x = nx + K.W / 2; P.y = wt; P.on = 'ground'; P.sup = -1; P.vy = 0; P.ramp = false; ev.land = true; return ev; }
      nx = P.x; P.vx = 0; ev.wall = true;
    }
    P.x = nx; P.y = ny;
    if (P.vy >= 0) {
      // rails first (they sit above the ground), then one-way platforms, then the ground
      for (let i = 0; i < L.rail.length; i++) { const r = L.rail[i]; if (P.x >= r.x0 && P.x <= r.x1 && oy <= r.y && P.y >= r.y && !o.noRail) { P.on = 'grind'; P.sup = i; P.y = r.y; P.vy = 0; P.ramp = false; ev.grind = true; return ev; } }
      for (let i = 0; i < L.plat.length; i++) { const p = L.plat[i]; if (P.x >= p.x0 && P.x <= p.x1 && oy <= p.y && P.y >= p.y) { P.on = 'ground'; P.sup = i; P.y = p.y; P.vy = 0; P.ramp = false; ev.land = true; return ev; } }
      const gy = PH.ground(L, P.x);
      if (P.y >= gy && oy <= gy + K.STEP + Math.max(0, P.vy)) { P.on = 'ground'; P.sup = -1; P.y = gy; P.vy = 0; P.ramp = false; ev.land = true; return ev; }
      if (P.y > K.FALL_Y) ev.fall = true;
    }
    return ev;
  },
  spawn(x, L) { return { x, y: PH.ground(L, x), vx: 0, vy: 0, on: 'ground', sup: -1, jh: false, ramp: false }; },
};
if (typeof window !== 'undefined') window.RollerPhys = PH; else module.exports = PH;
})();
