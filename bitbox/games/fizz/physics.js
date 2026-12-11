/* FIZZ FORCE — level grid and Pip's movement. Pure logic (no drawing), shared with tools/bitbox-fizz-reach.js so the
   reachability check runs the exact same physics as the game.
   A stage is a long strip of 16px tiles, 13 rows tall (the playfield is y 16..224 on screen). y grows downward; a floor
   in row r has its top at y = 16r; Pip's y is his feet, x his centre.
   Reach (held jump, no fizz): 37px up (2 tiles + a little), about 4 tiles across. The fizz jet (A again in the air, one
   gauge segment) adds ~52px more from wherever it is fired: 5 tiles in all. Gaps of 6+ tiles need the jet. */
(function () {
'use strict';
const TS = 16, ROWS = 13;
const T = { E: 0, SOLID: 1, PLAT: 2, CONVL: 3, CONVR: 4, ICE: 5, CRATE: 6, SYRUP: 7, SPIKE: 8 };
const K = {
  WALK: 1.55, ACC: 0.24, DEC: 0.3, SKID: 0.42, ICE_ACC: 0.045, ICE_DEC: 0.022, AIR_ACC: 0.2, AIR_RUN: 1.65,
  JUMP: 4.75, G_UP: 0.3, G_APEX: 0.16, G_CUT: 0.75, G_DOWN: 0.46, MAXFALL: 4.6,
  JET: 5.0, JET_G: 0.24, JET_DRIFT: 1.95,         // the fizz jet: a second, higher jump from the air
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
  return { x: L.start.x, y: L.start.y, vx: 0, vy: 0, face: 1, st: 'ground', coyote: 0, buf: 0, jetUsed: false, jetT: 0, pass: 0,
    shake: 0, lastRev: -99, lastDir: 0, revN: 0, t: 0, onFloor: T.SOLID, minX: 0 };
}

/* one 60 Hz step. inp: { l, r, u, d, jp (A pressed this step), jh (A held), jet (allowed: the game checks the gauge) }.
   Returns events: 'jump', 'jet', 'land', 'rev' (a lever reversal while shaking), 'skid'. */
function step(P, inp, L) {
  const ev = [];
  P.t++;
  // ---- the shake: quick reversals of the lever. Two in a row (each within SHAKE_WIN frames) plant the feet and
  // shake the can; every further reversal counts. Only on the ground.
  const dir = inp.l && !inp.r ? -1 : inp.r && !inp.l ? 1 : 0;
  if (dir && dir !== P.lastDir) {
    if (P.lastDir && P.t - P.lastRev <= K.SHAKE_WIN) { P.revN++; if (P.st === 'ground' && P.revN >= 2) { P.shake = 12; ev.push('rev'); } }
    else P.revN = P.lastDir ? 1 : 0;
    P.lastRev = P.t;
  }
  if (dir) P.lastDir = dir;
  if (P.t - P.lastRev > K.SHAKE_WIN && !dir) { P.revN = 0; P.lastDir = 0; }
  if (P.shake > 0) P.shake--;
  const shaking = P.shake > 0 && P.st === 'ground';

  // ---- horizontal
  const ground = P.st === 'ground', ice = ground && P.onFloor === T.ICE;
  let want = shaking ? 0 : dir;
  if (inp.d && ground && !shaking) want = 0;                     // ↓ on the ground: stand still (↓+B rush, ↓+A drop)
  if (dir && !shaking) P.face = dir;
  if (ground) {
    const acc = ice ? K.ICE_ACC : want && Math.sign(P.vx) !== want && Math.abs(P.vx) > 0.2 ? K.SKID : K.ACC;
    const dec = ice ? K.ICE_DEC : K.DEC;
    if (want) { P.vx += want * acc; if (Math.abs(P.vx) > K.WALK) P.vx = Math.sign(P.vx) * Math.max(K.WALK, Math.abs(P.vx) - dec); }
    else if (P.vx > 0) P.vx = Math.max(0, P.vx - dec); else if (P.vx < 0) P.vx = Math.min(0, P.vx + dec);
    if (shaking && !ice) P.vx *= 0.5;
  } else {
    const cap = P.jetT > 0 ? K.JET_DRIFT : K.AIR_RUN;
    if (want) { P.vx += want * K.AIR_ACC; if (Math.abs(P.vx) > cap) P.vx = Math.sign(P.vx) * cap; }
    else P.vx *= 0.96;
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
      P.vy = -K.JUMP; P.st = 'air'; P.coyote = 0; P.buf = 0; P.jetUsed = false; ev.push('jump'); P.shake = 0;
    } else if (P.buf > 0 && inp.d && P.onFloor === T.PLAT) {   // ↓ + A on a catwalk: drop through
      P.pass = 10; P.st = 'air'; P.vy = 1; P.buf = 0; P.y += 1;
    }
  } else if (inp.jp && !P.jetUsed && inp.jet && P.vy > -2.6) {
    P.vy = -K.JET; P.jetUsed = true; P.jetT = 24; P.buf = 0; ev.push('jet');
  }
  if (P.jetT > 0) P.jetT--;

  // ---- vertical
  if (P.st !== 'ground') {
    let g;
    if (P.jetT > 0) g = K.JET_G;
    else if (P.vy < 0) g = inp.jh ? (P.vy > -1.2 ? K.G_APEX : K.G_UP) : K.G_CUT;
    else g = inp.jh && P.vy < 1.2 ? K.G_APEX : K.G_DOWN;
    P.vy += g;
    const vent = inVent(L, P);
    if (vent) { P.vy -= K.VENT + g * 0.5; if (P.vy < -K.VENT_MAX) P.vy = -K.VENT_MAX; P.jetUsed = false; }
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
        if (boxHitsSolid(L, P.x, ny)) { P.vy = 0; P.y = Math.ceil((ny - K.BODY) / TS) * TS + K.BODY; if (P.jetT > 0) P.jetT = 0; break; }
        P.y = ny;
      }
      rest -= s;
    }
  } else {
    const f = floorAt(L, P.x, P.y, false);
    if (f == null) { P.st = 'air'; P.coyote = K.COYOTE; P.vy = 0; P.jetUsed = false; }
    else P.onFloor = f;
  }
  if (P.st === 'air' && P.coyote > 0) P.coyote--;
  if (vented(L, P) && P.st === 'ground') { P.st = 'air'; P.vy = -1; }
  return ev;
}
function vented(L, P) { const v = inVent(L, P); return v && P.y <= v.bot && P.y > v.bot - 4; }
function land(P, f) { P.st = 'ground'; P.onFloor = f; P.jetUsed = false; P.jetT = 0; P.coyote = 0; }

window.FizzPhys = { T, K, TS, ROWS, PRESS_MAX, SEG, makeLevel, step, tile, isSolid, isTop, isHurt, floorAt, boxHitsSolid, newPlayer, inVent };
})();
