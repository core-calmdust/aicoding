/* FIZZ FORCE — level grid and Pip's movement. Pure logic (no drawing), shared with tools/bitbox-fizz-reach.js so the
   reachability check runs the exact same physics as the game.
   A stage is a long strip of 16px tiles, 13 rows tall (the playfield is y 16..224 on screen). y grows downward; a floor
   in row r has its top at y = 16r; Pip's y is his feet, x his centre.
   Reach (held jump, no fizz): 37px up (2 tiles + a little), about 4 tiles across. Beyond that Pip flies on the can:
   B held opens it and the spray pushes him the other way (spray down = up, spray back-and-down = up and forward), for as
   long as the pressure lasts; a fuller can pushes harder. tools/bitbox-fizz-reach.js measures what that reaches. */
(function () {
'use strict';
const TS = 16, ROWS = 13;
const T = { E: 0, SOLID: 1, PLAT: 2, CONVL: 3, CONVR: 4, ICE: 5, CRATE: 6, SYRUP: 7, SPIKE: 8 };
const K = {
  WALK: 1.55, ACC: 0.24, DEC: 0.3, SKID: 0.42, ICE_ACC: 0.045, ICE_DEC: 0.022, AIR_ACC: 0.2, AIR_RUN: 1.65,
  JUMP: 4.75, G_UP: 0.3, G_APEX: 0.16, G_CUT: 0.75, G_DOWN: 0.46, MAXFALL: 4.6,
  // the spray: thrust against the aim, stronger with a fuller can; gravity is gentler while it pushes; pressure drains
  THRUST0: 0.3, THRUST1: 0.15, SPRAY_G: 0.27, SPRAY_VUP: 2.3, SPRAY_VDN: 3.6, SPRAY_VX: 2.3, GROUND_KICK: 0.9, BRACE: 0.45, DRAIN: 4.4,
  VENT: 0.62, VENT_MAX: 3.4,                     // steam vents push upward (stage 3)
  CONV: 0.7, COYOTE: 6, BUFFER: 8, HALFW: 5, BODY: 20,
  SHAKE_WIN: 14,                                 // a lever reversal within this many frames of the last one keeps the shake going
};
const PRESS_MAX = 400, SEG = 100;

const CH = { '#': T.SOLID, '=': T.PLAT, '<': T.CONVL, '>': T.CONVR, I: T.ICE, x: T.CRATE, '~': T.SYRUP, '^': T.SPIKE, p: T.SOLID, r: T.SOLID };
// entity letters (everything else on the map that is not a tile): see stages.js
const ENT = { w: 'walker', h: 'hopper', d: 'drone', t: 'turret', T: 'tank', b: 'bomber', s: 'spinner',
  c: 'can', o: 'cap', g: 'gold', H: 'heart', U: 'oneup', P: 'press', v: 'vent', S: 'sign', K: 'check', B: 'boss', F: 'flag' };

function makeLevel(def) {
  const rows = def.map;                       // ROWS strings of equal length (already joined from the stage's chunks)
  const W = rows[0].length;
  const g = new Uint8Array(W * ROWS), hp = new Uint8Array(W * ROWS);
  const L = { g, hp, W, H: ROWS, def, ents: [], vents: [], presses: [], signs: [], checks: [], start: null, boss: null, look: rows.map(r => r) };
  let signN = 0;
  for (let r = 0; r < ROWS; r++) {
    if (rows[r].length !== W) throw new Error(`stage ${def.name}: row ${r} is ${rows[r].length} wide, not ${W}`);
    for (let c = 0; c < W; c++) {
      const ch = rows[r][c];
      if (CH[ch] != null) { g[r * W + c] = CH[ch]; if (ch === 'x') hp[r * W + c] = 3; continue; }
      if (ch === '.' || ch === ' ') continue;
      if (ch === '@') { L.start = { x: c * TS + 8, y: (r + 1) * TS }; continue; }
      const k = ENT[ch]; if (!k) throw new Error(`stage ${def.name}: unknown '${ch}' at ${c},${r}`);
      const x = c * TS + 8, y = (r + 1) * TS;
      if (k === 'vent') continue;   // gathered per column below
      if (k === 'press') { L.presses.push({ x: c * TS, top: r * TS, c, r }); continue; }
      if (k === 'sign') { L.signs.push({ x: c * TS, y: r * TS, i: signN++ }); continue; }
      if (k === 'check') { L.checks.push({ x: c * TS + 8, y, c }); continue; }
      if (k === 'boss') { L.boss = { c, x: c * TS }; continue; }
      L.ents.push({ type: k, x, y, c, r });
    }
  }
  // vents: each column of 'v' cells is one updraft, from its lowest cell (the nozzle sits on the floor under it) to its top
  for (let c = 0; c < W; c++) {
    let r = 0;
    while (r < ROWS) {
      if (rows[r][c] !== 'v') { r++; continue; }
      const r0 = r; while (r < ROWS && rows[r][c] === 'v') r++;
      L.vents.push({ x0: c * TS, x1: c * TS + TS, top: r0 * TS, bot: r * TS, c });
    }
  }
  L.signs.sort((a, b) => a.x - b.x).forEach((s, i) => { s.i = i; });   // in the order they are met, left to right
  if (!L.start) throw new Error(`stage ${def.name}: no start '@'`);
  return L;
}
const tile = (L, c, r) => (c < 0 || c >= L.W ? T.SOLID : r < 0 ? T.E : r >= ROWS ? T.E : L.g[r * L.W + c]);
const isSolid = v => v === T.SOLID || v === T.CONVL || v === T.CONVR || v === T.ICE || v === T.CRATE;
const isTop = v => isSolid(v) || v === T.PLAT;
const isHurt = v => v === T.SPIKE;

// the floor under feet at exactly y (a tile top), or null
function floorAt(L, x, y, pass) {
  if (y % TS !== 0) return null;
  const r = y / TS, x0 = x - K.HALFW + 1, x1 = x + K.HALFW - 1;
  let best = null;
  for (const c of [Math.floor(x0 / TS), Math.floor(x1 / TS)]) {
    const v = tile(L, c, r);
    if (isSolid(v) || (v === T.PLAT && !pass)) { if (!best || v === T.ICE || (best !== T.ICE && (v === T.CONVL || v === T.CONVR))) best = v; }
  }
  return best;
}
function boxHitsSolid(L, x, y) {
  const x0 = Math.floor((x - K.HALFW) / TS), x1 = Math.floor((x + K.HALFW - 0.01) / TS);
  const y0 = Math.floor((y - K.BODY) / TS), y1 = Math.floor((y - 0.01) / TS);
  for (let r = y0; r <= y1; r++) for (let c = x0; c <= x1; c++) if (isSolid(tile(L, c, r))) return true;
  return false;
}
function inVent(L, P) { for (const v of L.vents) if (P.x > v.x0 + 2 && P.x < v.x1 - 2 && P.y > v.top && P.y - K.BODY < v.bot) return v; return null; }

function newPlayer(L) {
  return { x: L.start.x, y: L.start.y, vx: 0, vy: 0, face: 1, st: 'ground', coyote: 0, buf: 0, spray: 0, ax: 1, ay: 0, pass: 0,
    shake: 0, lastRev: -99, lastDir: 0, revN: 0, t: 0, onFloor: T.SOLID, minX: 0 };
}

/* one 60 Hz step. inp: { l, r, u, d, jp (A pressed this step), jh (A held), spray (B held and pressure left),
   pow (0..1: how full the can is) }. While spraying the lever aims (8 ways; none = straight ahead) and Pip is pushed the
   opposite way. Returns events: 'jump', 'land', 'lift' (the spray took him off the ground), 'rev' (a shake). */
function step(P, inp, L) {
  const ev = [];
  P.t++;
  // ---- the shake: quick reversals of the lever. Two in a row (each within SHAKE_WIN frames) plant the feet and
  // shake the can; every further reversal counts. Only on the ground.
  const dir = inp.l && !inp.r ? -1 : inp.r && !inp.l ? 1 : 0;
  if (dir && dir !== P.lastDir) {
    if (P.lastDir && P.t - P.lastRev <= K.SHAKE_WIN) { P.revN++; if (P.revN >= 2 && !inp.spray) { P.shake = 12; ev.push('rev'); } }
    else P.revN = P.lastDir ? 1 : 0;
    P.lastRev = P.t;
  }
  if (dir) P.lastDir = dir;
  if (P.t - P.lastRev > K.SHAKE_WIN && !dir) { P.revN = 0; P.lastDir = 0; }
  if (P.shake > 0) P.shake--;
  const spraying = !!inp.spray;
  if (spraying) { P.shake = 0; P.revN = 0; }
  const shaking = P.shake > 0;

  // ---- horizontal
  const ground = P.st === 'ground', ice = ground && P.onFloor === T.ICE;
  let want = shaking || spraying ? 0 : dir;
  if (inp.d && ground && !shaking) want = 0;                     // ↓ on the ground: stand still (↓+A drops)
  if (dir && !shaking && !spraying) P.face = dir;
  // the spray's aim: the lever (8 ways), or straight ahead; Pip turns to face a sideways aim
  if (spraying) {
    let ax = (inp.r ? 1 : 0) - (inp.l ? 1 : 0), ay = (inp.d ? 1 : 0) - (inp.u ? 1 : 0);
    if (!ax && !ay) ax = P.face;
    if (ax) P.face = ax;
    const n = Math.hypot(ax, ay); P.ax = ax / n; P.ay = ay / n;
  }
  P.spray = spraying ? P.spray + 1 : 0;
  const thrust = spraying ? K.THRUST0 + K.THRUST1 * (inp.pow || 0) : 0;
  if (ground) {
    const acc = ice ? K.ICE_ACC : want && Math.sign(P.vx) !== want && Math.abs(P.vx) > 0.2 ? K.SKID : K.ACC;
    const dec = ice ? K.ICE_DEC : K.DEC;
    if (want) { P.vx += want * acc; if (Math.abs(P.vx) > K.WALK) P.vx = Math.sign(P.vx) * Math.max(K.WALK, Math.abs(P.vx) - dec); }
    else if (P.vx > 0) P.vx = Math.max(0, P.vx - dec); else if (P.vx < 0) P.vx = Math.min(0, P.vx + dec);
    if (shaking && !ice) P.vx *= 0.5;
    if (spraying && P.ax) { P.vx -= P.ax * thrust * K.GROUND_KICK; if (Math.abs(P.vx) > K.BRACE) P.vx = Math.sign(P.vx) * K.BRACE; }   // braced: only a slow slide back
  } else if (spraying) {
    P.vx -= P.ax * thrust; if (Math.abs(P.vx) > K.SPRAY_VX) P.vx = Math.sign(P.vx) * K.SPRAY_VX;
    if (!P.ax) P.vx *= 0.97;
  } else {
    const cap = Math.max(K.AIR_RUN, Math.abs(P.vx) - 0.04);   // speed from a spray bleeds off slowly
    if (want) { P.vx += want * K.AIR_ACC; if (Math.abs(P.vx) > cap) P.vx = Math.sign(P.vx) * cap; }
    else P.vx *= 0.97;
  }
  let push = 0;
  if (ground && P.onFloor === T.CONVL) push = -K.CONV; else if (ground && P.onFloor === T.CONVR) push = K.CONV;
  // move x (pixel-safe: never step into a wall)
  let dx = P.vx + push;
  const sx = Math.sign(dx); let left = Math.abs(dx);
  while (left > 0) {
    const s = Math.min(1, left); const nx = P.x + sx * s;
    if (boxHitsSolid(L, nx, P.y) || nx - K.HALFW < P.minX) { if (sx) P.vx = 0; break; }
    P.x = nx; left -= s;
  }

  // ---- jump / jet
  if (inp.jp) P.buf = K.BUFFER; else if (P.buf > 0) P.buf--;
  if (P.pass > 0) P.pass--;
  if (P.st === 'ground' || P.coyote > 0) {
    if (P.buf > 0 && !(inp.d && P.st === 'ground' && P.onFloor === T.PLAT)) {
      P.vy = -K.JUMP; P.st = 'air'; P.coyote = 0; P.buf = 0; ev.push('jump'); P.shake = 0;
    } else if (P.buf > 0 && inp.d && P.onFloor === T.PLAT) {   // ↓ + A on a catwalk: drop through
      P.pass = 10; P.st = 'air'; P.vy = 1; P.buf = 0; P.y += 1;
    }
  }
  // spraying down from the ground lifts off
  if (spraying && P.st === 'ground' && P.ay > 0.3 && thrust * P.ay > 0.2) { P.st = 'air'; P.vy = -1.2; P.y -= 1; ev.push('lift'); }

  // ---- vertical
  if (P.st !== 'ground') {
    let g;
    if (spraying) g = K.SPRAY_G - P.ay * thrust;
    else if (P.vy < 0) g = inp.jh ? (P.vy > -1.2 ? K.G_APEX : K.G_UP) : K.G_CUT;
    else g = inp.jh && P.vy < 1.2 ? K.G_APEX : K.G_DOWN;
    P.vy += g;
    const vent = inVent(L, P);
    if (vent) { P.vy -= K.VENT + Math.max(0, g) * 0.5; if (P.vy < -K.VENT_MAX) P.vy = -K.VENT_MAX; }
    if (spraying) P.vy = Math.max(-K.SPRAY_VUP, Math.min(K.SPRAY_VDN, P.vy));
    if (P.vy > K.MAXFALL) P.vy = K.MAXFALL;
    // move y pixel by pixel
    let dy = P.vy; const sy = Math.sign(dy); let rest = Math.abs(dy);
    while (rest > 0) {
      const s = Math.min(1, rest), ny = P.y + sy * s;
      if (sy > 0) {
        // landing: crossing a tile top
        const top = Math.floor(ny / TS) * TS;
        if (P.y <= top && ny >= top) { const f = floorAt(L, P.x, top, P.pass > 0); if (f != null) { P.y = top; P.vy = 0; land(P, f); ev.push('land'); break; } }
        P.y = ny;
      } else {
        if (boxHitsSolid(L, P.x, ny)) { P.vy = 0; P.y = Math.ceil((ny - K.BODY) / TS) * TS + K.BODY; break; }
        P.y = ny;
      }
      rest -= s;
    }
  } else {
    const f = floorAt(L, P.x, P.y, false);
    if (f == null) { P.st = 'air'; P.coyote = K.COYOTE; P.vy = 0; }
    else P.onFloor = f;
  }
  if (P.st === 'air' && P.coyote > 0) P.coyote--;
  if (vented(L, P) && P.st === 'ground') { P.st = 'air'; P.vy = -1; }
  return ev;
}
function vented(L, P) { const v = inVent(L, P); return v && P.y <= v.bot && P.y > v.bot - 4; }
function land(P, f) { P.st = 'ground'; P.onFloor = f; P.coyote = 0; }

window.FizzPhys = { T, K, TS, ROWS, PRESS_MAX, SEG, makeLevel, step, tile, isSolid, isTop, isHurt, floorAt, boxHitsSolid, newPlayer, inVent };
})();
