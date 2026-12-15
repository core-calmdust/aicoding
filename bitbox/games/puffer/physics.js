/* PUFFER RISE — how Popo swims (shared by game.js and tools/bitbox-puffer-check.js). claude/bitbox-puffer-spec.md §2.
   Popo is a disc of radius 5 (squeezed flat) … 11 (puffed full). Her size sz (0 … 1) sets everything: puffed she
   floats up and her spikes stand, but she is big and the currents shove her about; flat she sinks, slips through a
   2-tile slot and holds against a current. With no button she slowly lets the water out and sinks.
   Collisions are a box of half-size r − 1 against the 8 px tile grid, one axis at a time. Plain numbers only (the
   state is JSON). */
(function () {
'use strict';
const T = 8, COLS = 30;
const SOLID = { '#': 1, '%': 1, '^': 1, E: 1, e: 1 };
const CUR = { '>': [1, 0], '<': [-1, 0], '!': [0, -1], v: [0, 1] };
const rad = sz => 5 + sz * 6;
const spiky = sz => sz >= 0.5;
// the level: the map's rows and what is placed on it
function level(def) {
  const rows = def.map, H = rows.length, ents = [];
  for (let r = 0; r < H; r++) for (let c = 0; c < COLS; c++) {
    const ch = rows[r][c];
    if ('SBJFEe*bV'.includes(ch)) ents.push({ k: ch, c, r, x: c * T + 4, y: r * T + 4, i: ents.length });
  }
  return { def, rows, H, ents };
}
const tile = (L, c, r) => (r < 0 ? '#' : r >= L.H ? '#' : c < 0 || c >= COLS ? '#' : L.rows[r][c]);
const solid = (L, c, r, gate) => { const ch = tile(L, c, r); return !!SOLID[ch] || (gate && ch === '='); };
// does a box (centre x, y, half-size h) touch rock?
function boxHit(L, x, y, h, gate) {
  const c0 = Math.floor((x - h) / T), c1 = Math.floor((x + h - 0.001) / T), r0 = Math.floor((y - h) / T), r1 = Math.floor((y + h - 0.001) / T);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (solid(L, c, r, gate)) return true;
  return false;
}
// the urchin she is touching (the box grown by 1), or null
function urchin(L, x, y, h) {
  const c0 = Math.floor((x - h - 1) / T), c1 = Math.floor((x + h + 1) / T), r0 = Math.floor((y - h - 1) / T), r1 = Math.floor((y + h + 1) / T);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (tile(L, c, r) === '^') return { x: c * T + 4, y: r * T + 4 };
  return null;
}
const at = (L, x, y) => tile(L, Math.floor(x / T), Math.floor(y / T));
// one frame. inp = { l, r, puff (held), sink (held), sinkP (pressed this frame) }, o = { gate, pace } → events
function step(P, inp, L, o) {
  o = o || {}; const ev = {}, gate = !!o.gate;
  const was = P.sz;
  // the size: A blows up (if there is room), B lets the water out fast, nothing lets it seep out
  let want = P.sz;
  if (inp.sink) want = Math.max(0, P.sz - 0.09);
  else if (inp.puff) want = Math.min(1, P.sz + 0.045);
  else want = Math.max(0, P.sz - 0.008);
  if (want > P.sz) {
    const h = rad(want) - 1;
    if (!boxHit(L, P.x, P.y, h, gate)) P.sz = want;
    else {
      // squeezed: try to shuffle clear by a pixel or two, else she stays the size she is
      let ok = false;
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1], [0, 2], [0, -2], [2, 0], [-2, 0]]) {
        if (!boxHit(L, P.x + dx, P.y + dy, h, gate)) { P.x += dx; P.y += dy; P.sz = want; ok = true; break; }
      }
      if (!ok) ev.squeeze = 1;
    }
  } else P.sz = want;
  if (inp.sinkP && was > 0.15) { P.vy += 1.1; ev.spurt = 1; }
  if (was < 1 && P.sz >= 1) ev.full = 1;
  // float and sink
  P.vy += -(P.sz - 0.3) * 0.17;
  // the currents (the bigger she is, the harder they push)
  const cu = CUR[at(L, P.x, P.y)];
  if (cu) { const k = 0.035 + 0.1 * P.sz; P.vx += cu[0] * k; P.vy += cu[1] * k * (cu[1] < 0 ? 1.1 : 1); ev.cur = 1; }
  // fins
  const mv = (inp.r ? 1 : 0) - (inp.l ? 1 : 0), mx = 1.5 - 0.55 * P.sz;
  if (mv) { P.dir = mv; if (P.vx * mv < mx) P.vx = Math.min(mx, P.vx * mv + 0.11 - 0.04 * P.sz) * mv; }
  else P.vx *= cu ? 0.97 : 0.9;
  P.vx = Math.max(-2.4, Math.min(2.4, P.vx));
  P.vy *= 0.95; P.vy = Math.max(-2.3, Math.min(2.5, P.vy));
  // move, one axis at a time, backing out of rock
  const h = rad(P.sz) - 1;
  P.x += P.vx;
  if (boxHit(L, P.x, P.y, h, gate)) { const s = Math.sign(P.vx) || 1; let n = 0; while (boxHit(L, P.x, P.y, h, gate) && n++ < 12) P.x -= s * 0.5; if (Math.abs(P.vx) > 0.8) ev.bumpX = 1; P.vx *= -0.25; }
  P.y += P.vy; P.ground = 0;
  if (boxHit(L, P.x, P.y, h, gate)) { const s = Math.sign(P.vy) || 1; let n = 0; while (boxHit(L, P.x, P.y, h, gate) && n++ < 12) P.y -= s * 0.5; if (s > 0) P.ground = 1; if (Math.abs(P.vy) > 0.9) ev.bumpY = 1; P.vy *= -0.2; }
  return ev;
}
window.PufferPhys = { T, COLS, rad, spiky, level, tile, solid, boxHit, urchin, at, step, CUR };
})();
