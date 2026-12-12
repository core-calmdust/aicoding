/* FLARE DIVE (id 'flare') — the shaft's grid and Flint's movement. Pure logic (no drawing), shared with
   tools/bitbox-flare-check.js so the descent check runs the exact same physics as the game.
   The shaft is 240px wide = 30 tiles of 8px, as deep as its stage. y grows downward; a floor in row r has its top at
   y = 8r; Flint's y is his feet. claude/bitbox-flare-spec.md §3.
   - rock (#) is solid; ledges (=) are stood on from above and passed through from below (↓ + A drops through);
     crumbling rock (B) gives way a moment after it is stood on (or when a flare hits it); webs (W) hold like a ledge
     until fire burns them; spikes (^) and lava (v) hurt; water (w) slows everything.
   - in the air a thrown flare kicks Flint back up a little (the stall) — the one way to slow a fall; holding ↓ dives
     faster. Landing on rock refills the flares. */
(function () {
'use strict';
const T = { E: 0, SOLID: 1, PLAT: 2, CRUMB: 3, WEB: 4, SPIKE: 5, WATER: 6, LAVA: 7, BEACON: 8 };
const W = 30, TS = 8;
const K = {
  WALK: 1.5, AIR: 1.45,
  JUMP: 3.9, G_UP: 0.2, G_CUT: 0.5, G_DOWN: 0.24, MAXFALL: 3.4,
  DIVE_G: 0.4, DIVE_MAX: 5.0,               // holding ↓ in the air
  STALL: 0.9, STALL_CAP: -0.9,              // a flare thrown in the air: the fall stops and he lifts a little
  WATER_G: 0.06, WATER_MAX: 1.1, SWIM: 1.9, WATER_WALK: 0.95, BREACH: 3.2,
  HALFW: 4, BODY: 14,
  COYOTE: 5, BUFFER: 6, DROP: 10,
  BOUNCE: 3.3,                              // off an enemy's back
};

// a stage is built from chunks (rows of 30 characters) stacked top to bottom — stages.js
const CH_T = { '#': T.SOLID, '=': T.PLAT, B: T.CRUMB, W: T.WEB, '^': T.SPIKE, w: T.WATER, v: T.LAVA, E: T.BEACON };
const THINGS = { L: 'lantern', l: 'lantern', f: 'fungus', '*': 'gem', O: 'biggem', H: 'heart', U: 'pouch', C: 'crystal' };
const FOES = { b: 'bat', s: 'slug', x: 'spine', m: 'moth', d: 'dangler', e: 'eel', g: 'shade', k: 'crab', r: 'ember' };
function makeLevel(def, chunks) {
  const rows = [];
  for (const id of def.chunks) {
    const c = id[0] === '~' && chunks[id.slice(1)] ? chunks[id.slice(1)].map(r => [...r].reverse().join('')) : chunks[id]; if (!c) throw new Error('flare: no chunk ' + id);
    for (const r of c) { if (r.length !== W) throw new Error('flare: chunk ' + id + ' row ' + JSON.stringify(r) + ' is ' + r.length + ' wide'); rows.push(r); }
  }
  const H = rows.length, g = new Uint8Array(W * H);
  const L = { g, W, H, def, things: [], spawns: [], start: null, beacon: null, arena: null };
  rows.forEach((row, r) => {
    for (let c = 0; c < W; c++) {
      const ch = row[c], x = c * TS + 4, y = r * TS + TS;
      if (CH_T[ch] != null) g[r * W + c] = CH_T[ch];
      else if (THINGS[ch]) { L.things.push({ k: THINGS[ch], x, y, c, r, pre: ch === 'l' ? 1 : 0 }); if (ch === 'C') g[r * W + c] = T.SOLID; }
      else if (FOES[ch]) L.spawns.push({ type: FOES[ch], x, y, c, r });
      else if (ch === 'P') L.start = { x, y };
      else if (ch === '@') L.arena = { x, y, r };   // a boss: where its arena's floor is
      else if (ch === 'X') L.beacon = { x, y, r };   // the beacon brazier (its feet on the floor below)
      // the water of a pool carries the things in it: a gem or a foe on 'w' rows is in water
      if (ch !== 'w' && (THINGS[ch] || FOES[ch]) && ((row[c - 1] === 'w') || (row[c + 1] === 'w'))) g[r * W + c] = T.WATER;
    }
  });
  if (!L.start) L.start = { x: 120, y: 8 * 4 };
  return L;
}
const tile = (L, c, r) => (c < 0 || c >= W ? T.SOLID : r < 0 ? T.E : r >= L.H ? T.SOLID : L.g[r * W + c]);
const solid = v => v === T.SOLID || v === T.CRUMB || v === T.WEB || v === T.BEACON;
const top = v => solid(v) || v === T.PLAT;
const at = (L, x, y) => tile(L, Math.floor(x / TS), Math.floor(y / TS));
// the tiles under the feet at y (a floor whose top is y): the one the body stands on most
function floorAt(L, x, y, dropping) {
  if (y % TS !== 0) return -1;
  const r = y / TS, cs = [Math.floor((x - K.HALFW + 1) / TS), Math.floor((x + K.HALFW - 1) / TS)];
  for (const c of cs) { const v = tile(L, c, r); if (solid(v) || (v === T.PLAT && !dropping)) return r * W + c; }
  return -1;
}
const blockedX = (L, x, y) => { for (const yy of [y - 1, y - 7, y - K.BODY + 1]) if (solid(at(L, x, yy))) return true; return false; };
const inWater = (L, x, y) => at(L, x, y - 6) === T.WATER;

function newPlayer(L) { return { x: L.start.x, y: L.start.y, vx: 0, vy: 0, gnd: true, face: 1, drop: 0, coy: 0, buf: 0, wet: 0, stand: -1, jumping: 0 }; }

/* one 60 Hz step. inp: { l, r, d, jp (A pressed), jh (A held), stall (a flare thrown in the air this frame) }.
   Returns the events: jump, land, swim, splash, bump, drop */
function step(P, inp, L) {
  const ev = [];
  const wet = inWater(L, P.x, P.y);
  if (wet && !P.wet) ev.push('splash');
  // breaking the surface on a stroke up: a hop out of the water (onto the bank)
  if (!wet && P.wet && P.vy < 0) { P.vy = Math.min(P.vy, -K.BREACH); P.jumping = 1; ev.push('breach'); }
  P.wet = wet ? 1 : 0;
  const dir = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
  if (dir) P.face = dir;
  const sp = wet ? K.WATER_WALK : P.gnd ? K.WALK : K.AIR;
  P.vx = dir * sp;
  if (P.drop > 0) P.drop--;
  if (inp.jp) P.buf = K.BUFFER; else if (P.buf > 0) P.buf--;
  if (P.gnd) P.coy = K.COYOTE; else if (P.coy > 0) P.coy--;
  // jump / drop through a ledge / swim
  if (P.buf > 0 && (P.gnd || P.coy > 0) && !wet) {
    const under = P.stand >= 0 ? L.g[P.stand] : -1;
    if (inp.d && under === T.PLAT) { P.drop = K.DROP; P.gnd = false; P.coy = 0; P.buf = 0; P.y += 1; ev.push('drop'); }
    else { P.vy = -K.JUMP; P.gnd = false; P.coy = 0; P.buf = 0; P.jumping = 1; ev.push('jump'); }
  } else if (wet && inp.jp) { P.vy = -K.SWIM; P.gnd = false; P.buf = 0; ev.push('swim'); }
  if (inp.stall && !P.gnd) { P.vy = Math.min(P.vy * 0.25, 0) - K.STALL; if (P.vy < K.STALL_CAP - 0.6) P.vy = K.STALL_CAP - 0.6; P.jumping = 0; }
  // gravity
  if (!P.gnd) {
    if (wet) { P.vy = Math.min(K.WATER_MAX, P.vy + K.WATER_G); if (P.vy < -K.SWIM) P.vy = -K.SWIM; }
    else if (P.vy < 0) { P.vy += P.jumping && inp.jh ? K.G_UP : K.G_CUT; }
    else if (inp.d) P.vy = Math.min(K.DIVE_MAX, P.vy + K.DIVE_G);
    else P.vy = Math.min(Math.max(K.MAXFALL, P.vy - 0.15), P.vy + K.G_DOWN);   // after a dive the fall eases back
  }
  // x
  if (P.vx) {
    const nx = P.x + P.vx, edge = nx + Math.sign(P.vx) * K.HALFW;
    if (!blockedX(L, edge, P.y)) P.x = nx;
    else P.x = P.vx > 0 ? Math.floor(edge / TS) * TS - K.HALFW - 0.01 : Math.floor(edge / TS) * TS + TS + K.HALFW + 0.01;
  }
  // y
  if (P.gnd) {
    // walking off the edge
    const f = floorAt(L, P.x, P.y, P.drop > 0);
    if (f < 0) { P.gnd = false; P.stand = -1; P.vy = Math.max(P.vy, 0.3); }
    else P.stand = f;
  }
  if (!P.gnd) {
    const oy = P.y, ny = P.y + P.vy;
    if (P.vy > 0) {
      let landed = false;
      for (let r = Math.floor(oy / TS) + 1; r * TS <= ny; r++) {
        const f = floorAt(L, P.x, r * TS, P.drop > 0);
        if (f >= 0) { P.y = r * TS; P.vy = 0; P.gnd = true; P.stand = f; P.jumping = 0; landed = true; ev.push('land'); break; }
      }
      if (!landed) P.y = ny;
    } else {
      P.y = ny;
      const head = P.y - K.BODY;
      for (const xx of [P.x - K.HALFW + 1, P.x + K.HALFW - 1]) if (solid(at(L, xx, head))) { P.y = (Math.floor(head / TS) + 1) * TS + K.BODY; P.vy = 0; P.jumping = 0; ev.push('bump'); break; }
    }
  }
  return ev;
}
// what hurts where Flint stands: 'spike' / 'lava' / null
function hazard(L, P) {
  for (const xx of [P.x - 3, P.x + 3]) for (const yy of [P.y - 2, P.y - 7]) {
    const v = at(L, xx, yy);
    if (v === T.LAVA) return 'lava';
    if (v === T.SPIKE && (yy % TS) >= 3) return 'spike';
  }
  return null;
}

window.FlarePhys = { T, K, W, TS, makeLevel, tile, solid, top, at, floorAt, inWater, newPlayer, step, hazard };
})();
