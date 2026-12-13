/* RAPID RAFTERS — the river and the raft (window.RapidRiver). claude/bitbox-rapid-spec.md §3–§5.
   Shared by the game and by the checker (tools/bitbox-rapid-check.js), so the bot rides the very same water.
   World: x 0..240 across the screen; y is the distance travelled down the river (grows downstream; the screen shows
   larger y higher up, so the raft goes up the screen). The river is kept in rows of 4 px: the two banks, an island
   (when there is one), the base speed and the zone flags. Everything that moves is a function of the frame t. */
(function () {
'use strict';
const W = 240, ROW = 4;
const F_RAPIDS = 1, F_DARK = 2, F_LOW = 4, F_GORGE = 8, F_CALM = 16, F_STORM = 32;
const ZONE = { rapids: F_RAPIDS, dark: F_DARK, low: F_LOW, gorge: F_GORGE, calm: F_CALM, storm: F_STORM };

/* ---------------- tuning (the raft) ---------------- */
const BASE = 0.85;           // the river's base speed (px per frame at speed 1 in a 120 px channel)
const K = 0.04;              // how fast the raft takes on the water's speed (heavy: about 25 frames)
const THR_X = 0.072;         // ← → paddling
const THR_UP = 0.03, THR_DN = 0.032;   // ↑ paddle on, ↓ hold back
const VX_MAX = 2.4, VY_MIN = 0, VY_MAX = 4.2;
const HOP_V = 2.6, GRAV = 0.17, HOP_LOCK = 8;   // B: about 30 frames in the air, 20 px up
const BIG_V = 3.5, BIG_VY = 2.7;                 // over a waterfall's lip while in the air
const LIP_LATE = 8;                              // a hop pressed this many frames after going over the lip still counts
const FALL_H = 30;                               // a waterfall's drop, in y
const LOG_W = 5, RAFT_HH = 11;                    // one log is 5 px wide; the raft is 22 px long
const halfW = logs => logs * LOG_W / 2 + 1;
// more logs, a faster raft (こあ2 2026-12-13「丸太を取れば取るほど早くなる」): it rides the current harder and paddles on
// harder. Four logs (the start) is the river's own speed; each log more or less is 7 %. The price: a wider raft.
const speedOf = logs => 1 + (logs - 4) * 0.07;

/* ---------------- helpers ---------------- */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = k => k * k * (3 - 2 * k);
const hsh = (i, k) => { let x = (Math.imul(i + 1, 374761393) + Math.imul(k + 7, 668265263)) >>> 0; x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };

/* ---------------- building a level from a stage def ----------------
   def: { len, shape: [[y, L, R], ...] (bank keyframes), isles: [[y0, y1, cx, w], ...] (an island grows from a point at y0,
   is w wide in the middle and closes at y1), speed: [[y, v], ...], zones: [[y0, y1, 'rapids'|'dark'|'low'|'gorge'|'calm'|'storm'], ...],
   falls: [y, ...], objs: [[kind, x, y, ...], ...], wiggle (bank roughness in px) } */
function makeLevel(def, o) {
  o = o || {};
  const len = def.len, n = Math.ceil(len / ROW) + 64;
  const Lb = new Float32Array(n), Rb = new Float32Array(n), IL = new Float32Array(n), IR = new Float32Array(n), SP = new Float32Array(n), FL = new Uint8Array(n);
  const keys = def.shape;
  for (let i = 0; i < n; i++) {
    const y = i * ROW; let k = 0; while (k < keys.length - 2 && keys[k + 1][0] <= y) k++;
    const a = keys[k], b = keys[Math.min(k + 1, keys.length - 1)], s = b[0] > a[0] ? smooth(clamp((y - a[0]) / (b[0] - a[0]), 0, 1)) : 0;
    const wg = def.wiggle == null ? 3 : def.wiggle;
    Lb[i] = a[1] + (b[1] - a[1]) * s + Math.sin(y / 37 + 1.3) * wg * 0.6 + Math.sin(y / 13) * wg * 0.4;
    Rb[i] = a[2] + (b[2] - a[2]) * s + Math.sin(y / 41 + 4.1) * wg * 0.6 + Math.sin(y / 11 + 2) * wg * 0.4;
    IL[i] = IR[i] = -1; SP[i] = 1;
  }
  for (const [y0, y1, cx, w] of def.isles || []) {
    for (let y = y0; y <= y1; y += ROW) {
      const i = y / ROW | 0; if (i < 0 || i >= n) continue;
      const k = (y - y0) / (y1 - y0), sh = Math.min(1, Math.sin(k * Math.PI) * 1.6), hw = w / 2 * Math.sqrt(sh) + Math.sin(y / 17) * 1.5 * sh;
      if (hw < 1) continue;
      IL[i] = cx - hw; IR[i] = cx + hw;
    }
  }
  const spk = def.speed && def.speed.length ? def.speed : [[0, 1]];
  for (let i = 0; i < n; i++) {
    const y = i * ROW; let k = 0; while (k < spk.length - 2 && spk[k + 1][0] <= y) k++;
    const a = spk[k], b = spk[Math.min(k + 1, spk.length - 1)], s = b[0] > a[0] ? smooth(clamp((y - a[0]) / (b[0] - a[0]), 0, 1)) : 0;
    SP[i] = (a[1] + (b[1] - a[1]) * s) * (o.speed || 1) * BASE;
  }
  for (const [y0, y1, z] of def.zones || []) for (let i = Math.max(0, y0 / ROW | 0); i < Math.min(n, Math.ceil(y1 / ROW)); i++) FL[i] |= ZONE[z];
  const L = { def, len, n, Lb, Rb, IL, IR, SP, FL, rocks: [], jams: [], whirls: [], falls: (def.falls || []).map(y => ({ y, h: FALL_H })), objs: [], easy: !!o.easy };
  for (const ob of def.objs || []) {
    const [k, x, y] = ob;
    if (o.easy && ob.hard) continue;
    if (k === 'R' || k === 'r') L.rocks.push({ x, y, r: ob[3] || 7, tall: k === 'R', id: L.rocks.length, seed: hsh(x | 0, y | 0) });
    else if (k === 'J') L.jams.push({ x0: x, x1: ob[3], y, h: 6 });
    else if (k === 'W') L.whirls.push({ x, y, r: ob[3] || 16 });
    else L.objs.push(ob);
  }
  L.rocks.sort((a, b) => a.y - b.y); L.rocks.forEach((r, i) => r.id = i);
  return L;
}
const rowOf = (L, y) => clamp(Math.floor(y / ROW), 0, L.n - 1);
const flags = (L, y) => L.FL[rowOf(L, y)];
// the water channel the point is in: [a, b]
function channel(L, x, y) {
  const i = rowOf(L, y), il = L.IL[i];
  if (il >= 0) { const ir = L.IR[i]; return x < (il + ir) / 2 ? [L.Lb[i], il] : [ir, L.Rb[i]]; }
  return [L.Lb[i], L.Rb[i]];
}
function inWater(L, x, y, pad) {
  const i = rowOf(L, y); pad = pad || 0;
  if (x < L.Lb[i] + pad || x > L.Rb[i] - pad) return false;
  if (L.IL[i] >= 0 && x > L.IL[i] - pad && x < L.IR[i] + pad) return false;
  return true;
}
// rocks near a y (sorted by y; a binary search for the first one at y0)
function rocksNear(L, y0, y1) {
  const R = L.rocks; let lo = 0, hi = R.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (R[m].y < y0) lo = m + 1; else hi = m; }
  const out = []; for (let k = lo; k < R.length && R[k].y <= y1; k++) out.push(R[k]); return out;
}

/* ---------------- the flow ----------------
   out = { x, y } the water's velocity, f (0..1 how fast — for the colour and SURF), rap (in white water) */
const OUT = { x: 0, y: 0, f: 0, rap: 0, eddy: 0 };
function flow(L, x, y, t, out) {
  out = out || OUT;
  if (L.hook && L.hook(x, y, t, out)) return out;   // a boss's arena brings its own water
  const i = rowOf(L, y), fl = L.FL[i];
  const [a, b] = channel(L, x, y), w = Math.max(8, b - a), c = (a + b) / 2;
  let u = L.SP[i] * clamp(Math.sqrt(120 / w), 0.75, 1.5);
  const s = clamp((x - c) / (w / 2), -1, 1);
  u *= 1 - 0.55 * s * s;
  // the channel bends: the water follows the middle line
  const i0 = Math.max(0, i - 3), i1 = Math.min(L.n - 1, i + 3);
  const cOf = k => { const il = L.IL[k]; if (il >= 0) { const ir = L.IR[k]; return x < (il + ir) / 2 ? (L.Lb[k] + il) / 2 : (ir + L.Rb[k]) / 2; } return (L.Lb[k] + L.Rb[k]) / 2; };
  const slope = (cOf(i1) - cOf(i0)) / ((i1 - i0) * ROW || 1);
  let vx = u * slope * 1.1 + (c - x) * 0.002, vy = u, rap = 0;
  if (fl & F_RAPIDS) {
    rap = 1; vy *= 1.45;
    vx += 0.55 * Math.sin(y / 23 + t / 19 + x / 29) * Math.sin(y / 9 - t / 13);
  }
  if (fl & F_CALM) vy *= 0.75;
  // rocks: water splits in front of a rock (a soft push around it) and stalls in the eddy behind it
  let eddy = 0;
  for (const r of rocksNear(L, y - r_REACH, y + r_REACH)) {
    const dx = x - r.x, dy = y - r.y, R = r.r;
    if (dy < 0 && dy > -3.2 * R - 10) {               // upstream of it: the pillow
      const reach = R + 16, ad = Math.abs(dx);
      if (ad < reach) { const k = (1 - ad / reach) * (1 + dy / (3.2 * R + 10)); vx += (dx >= 0 ? 1 : -1) * 0.9 * u * k; vy *= 1 - 0.25 * k; }
    } else if (dy >= 0 && dy < 4.5 * R + 8) {            // downstream of it: the eddy
      const reach = R * 1.15 + 3, ad = Math.abs(dx);
      if (ad < reach) { const k = (1 - dy / (4.5 * R + 8)) * Math.min(1, (reach - ad) / 5); eddy = Math.max(eddy, k); vy *= 1 - 0.9 * k; vx += -dx * 0.012 * k; }
    }
  }
  for (const wh of L.whirls) {
    const dx = x - wh.x, dy = y - wh.y, d = Math.hypot(dx, dy);
    if (d < wh.r + 10 && d > 0.1) { const k = 1 - Math.max(0, d - wh.r) / 10, m = 1.6 * k; vx += (-dy / d) * m - dx / d * 0.5 * k; vy += (dx / d) * m - dy / d * 0.5 * k - u * 0.7 * k; }
  }
  out.x = vx; out.y = vy; out.f = clamp((vy - 0.64) / 1.3, 0, 1); out.rap = rap; out.eddy = eddy;
  return out;
}
const r_REACH = 60;

/* ---------------- the raft ----------------
   R: { x, y, vx, vy, z, vz, logs, lock, air, spin, fall, inv, ... }; inp: { l, r, u, d, hop }
   Returns a list of events: ['rock', rock, side] ['bank'] ['bigair'] ['drop'] ['splash'] ['jam'] ['ceiling'] ['whirl'] */
function newRaft(x, y, logs) { return { x, y, vx: 0, vy: 1, z: 0, vz: 0, logs: logs || 4, lock: 0, air: 0, spin: 0, fall: 0, ang: 0, inv: 0, hopT: 0, ceil: 0, whirl: 0 }; }
function stepRaft(L, R, inp, t, ev) {
  ev = ev || [];
  const hw = halfW(R.logs), w = flow(L, R.x, R.y, t);
  const ctl = R.fall <= 0 && R.spin <= 0;
  let ax = 0, ay = 0;
  if (ctl) {
    const air = R.z > 0 ? 0.55 : 1;
    if (inp.l) ax -= THR_X * air; if (inp.r) ax += THR_X * air;
    if (inp.u) ay += THR_UP * air; if (inp.d) ay -= THR_DN * air;
  }
  if (R.fall > 18 - LIP_LATE && inp.hop && R.lip) {   // a hop just after the lip: still a big air (forgiving timing)
    R.fall = 0; R.z = 1; R.vz = BIG_V; R.vy = Math.max(R.vy, BIG_VY); R.air = 2; ev.push(['bigair', R.lip]);
  }
  if (R.fall > 0) {                  // going down a waterfall
    R.fall--; R.vy = 2.4; R.vx *= 0.9; R.z = -Math.sin((1 - R.fall / 18) * Math.PI) * 6;
    if (R.fall === 0) { R.z = 0; R.spin = 30; ev.push(['splash']); }
  } else if (R.z > 0 || R.vz > 0) {  // in the air: keep the speed, a little paddling
    R.vx += ax; R.vy += ay * 0.5;
    R.vz -= GRAV; R.z += R.vz;
    if (R.z <= 0) { R.z = 0; R.vz = 0; R.lock = HOP_LOCK; R.air = 0; ev.push(['land']); }
  } else {
    const k = R.spin > 0 ? K * 1.6 : K;
    const sp = L.hook ? 1 : speedOf(R.logs), wy = w.y > 0 ? w.y * sp : w.y;
    R.vx += (w.x - R.vx) * k + ax; R.vy += (wy - R.vy) * k + (ay > 0 ? ay * sp : ay);
    if (R.spin > 0) R.spin--;
    if (R.lock > 0) R.lock--;
    if (inp.hop && ctl && R.lock <= 0) { R.vz = HOP_V; R.z = 0.01; R.air = 1; R.hopT = 0; ev.push(['hop']); }
  }
  R.vx = clamp(R.vx, -VX_MAX, VX_MAX); R.vy = clamp(R.vy, L.hook ? -VX_MAX : VY_MIN, VY_MAX);
  const y0 = R.y;
  R.x += R.vx; R.y += R.vy;
  // waterfalls
  for (const f of L.falls) if (y0 < f.y && R.y >= f.y && R.fall <= 0) {
    if (R.z > 0.5) { R.vz = BIG_V; R.vy = Math.max(R.vy, BIG_VY); R.air = 2; ev.push(['bigair', f]); }
    else { R.fall = 18; R.vz = 0; R.lip = f; ev.push(['drop', f]); }
  }
  // the banks and the island: pushed back in, never hurt
  const fly = R.air === 2 && R.z > 0;
  for (const yy of [R.y - RAFT_HH + 2, R.y, R.y + RAFT_HH - 2]) {
    const i = rowOf(L, yy), il = L.IL[i];
    let a = L.Lb[i], b = L.Rb[i];
    if (il >= 0) { if (R.x < (il + L.IR[i]) / 2) b = il; else a = L.IR[i]; }
    if (R.x - hw < a + 1) { R.x = a + 1 + hw; if (R.vx < 0) R.vx = -R.vx * 0.3; R.vy *= 0.97; if (!fly) ev.push(['bank']); }
    if (R.x + hw > b - 1) { R.x = b - 1 - hw; if (R.vx > 0) R.vx = -R.vx * 0.3; R.vy *= 0.97; if (!fly) ev.push(['bank']); }
  }
  // rocks (low ones only while on the water)
  for (const r of rocksNear(L, R.y - RAFT_HH - 16, R.y + RAFT_HH + 16)) {
    if (!r.tall && R.z > 0.5) continue;
    if (R.z > 9 && R.air === 2) continue;   // a big air clears everything
    const cx = clamp(r.x, R.x - hw, R.x + hw), cy = clamp(r.y, R.y - RAFT_HH, R.y + RAFT_HH), dx = r.x - cx, dy = r.y - cy, d = Math.hypot(dx, dy);
    if (d < r.r) {
      // push out along the shortest way and bounce
      const ox = R.x - r.x, oy = R.y - r.y, sx = hw + r.r - Math.abs(ox), sy = RAFT_HH + r.r - Math.abs(oy);
      if (sx < sy) { R.x += (ox >= 0 ? 1 : -1) * (sx + 0.5); R.vx = (ox >= 0 ? 1 : -1) * Math.max(0.9, Math.abs(R.vx) * 0.6); }
      else { R.y += (oy >= 0 ? 1 : -1) * (sy + 0.5); R.vy = oy >= 0 ? Math.max(R.vy, 0.6) : -0; R.vx += (ox >= 0 ? 1 : -1) * 0.7; }
      ev.push(['rock', r, ox >= 0 ? -1 : 1]);
    }
  }
  // log jams: low walls across part of the river
  for (const j of L.jams) {
    if (R.z > 0.5) continue;
    if (R.x + hw > j.x0 && R.x - hw < j.x1 && R.y + RAFT_HH > j.y && R.y - RAFT_HH < j.y + j.h) {
      R.y = j.y - RAFT_HH - 0.5; R.vy = Math.min(R.vy, 0) ; R.vx *= 0.9; ev.push(['jam', j]);
    }
  }
  // the low cave ceiling: a hop there bumps the crew's heads
  if (R.z > 4 && (flags(L, R.y) & F_LOW)) { if (!R.ceil) { R.ceil = 1; ev.push(['ceiling']); } R.vz = Math.min(R.vz, -1); }
  if (R.z <= 0) R.ceil = 0;
  // whirlpools spin the raft
  R.whirl = 0;
  if (R.z <= 0) for (const wh of L.whirls) if (Math.hypot(R.x - wh.x, R.y - wh.y) < wh.r) { R.whirl = 1; R.ang += 0.15; }
  if (R.spin > 0) R.ang += 0.3; else if (!R.whirl) R.ang *= 0.85;
  if (R.inv > 0) R.inv--;
  return ev;
}

window.RapidRiver = { W, ROW, F_RAPIDS, F_DARK, F_LOW, F_GORGE, F_CALM, F_STORM, K, THR_X, LOG_W, RAFT_HH, FALL_H, halfW, speedOf, hsh, clamp,
  makeLevel, rowOf, flags, channel, inWater, rocksNear, flow, newRaft, stepRaft };
})();
