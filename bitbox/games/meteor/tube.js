/* METEOR SURF — the wave: the course of a stage and its shape (claude/bitbox-meteor-spec.md §3).
   The wave is a pipe of light of radius 1 (the unit of the world). A course is a list of sections; it is laid out into
   one entry a unit of length: how much the pipe turns (yaw) and climbs (pitch) over that unit, and how far round its
   wall goes (the lip angle, from the bottom: a half-pipe is about 105°, a barrel — the wave curling right over — is
   180°, closed). bend(s, out) works out, for the camera standing at s, where the axis of the pipe is at each distance
   ahead (relative to the camera's own axis), which is all the renderer and the projection need.
   No state here: the course arrays are built once per stage from the stage's sections. */
(function () {
'use strict';
const ZMAX = 96;           // how far ahead the pipe is drawn (units)
const BSTEP = 0.5;         // the bend table's step
const BN = Math.ceil(ZMAX / BSTEP) + 2;
const DEG = Math.PI / 180;

// build(sections): sections = [{ n, yaw, pitch, lip, lip0?, tag? }] (yaw/pitch per unit in degrees, lip in degrees,
// lip0: the lip at the start of the section, else the last one's, eased to lip across the section)
function build(secs) {
  let n = 0; for (const s of secs) n += s.n;
  const C = { N: n, YAW: new Float32Array(n), PIT: new Float32Array(n), LIP: new Float32Array(n), TAG: new Array(n).fill(''), secs };
  let i = 0, lip = (secs[0] && secs[0].lip) || 105, yaw = 0, pit = 0;
  for (const s of secs) {
    const l0 = s.lip0 != null ? s.lip0 : lip, l1 = s.lip != null ? s.lip : lip;
    const y0 = yaw, y1 = s.yaw || 0, p0 = pit, p1 = s.pitch || 0, ease = Math.min(s.n, s.ease || 24);
    for (let k = 0; k < s.n; k++, i++) {
      const q = s.n > 1 ? k / (s.n - 1) : 1, e = q * q * (3 - 2 * q), qe = Math.min(1, k / ease), ee = qe * qe * (3 - 2 * qe);
      C.LIP[i] = (l0 + (l1 - l0) * e) * DEG;
      C.YAW[i] = (y0 + (y1 - y0) * ee) * DEG;   // turns ease in from the last section's, so the pipe never kinks
      C.PIT[i] = (p0 + (p1 - p0) * ee) * DEG;
      C.TAG[i] = s.tag || '';
    }
    lip = l1; yaw = y1; pit = p1;
  }
  return C;
}
const at = (A, s) => { const N = A.length, f = Math.floor(s), q = s - f, i = ((f % N) + N) % N; return A[i] + (A[(i + 1) % N] - A[i]) * q; };
const lipAt = (C, s) => at(C.LIP, s);

// bend(C, s, look, out): the axis of the pipe ahead of a camera at s, in the camera's axis frame, every BSTEP:
// out.X[k], out.Y[k] = the axis' offset at z = k·BSTEP; out.H[k], out.P[k] = how far its heading has turned (rad);
// out.L[k] = the lip there. look: the heading the camera looks along, as the pipe's heading at s + look (it looks a
// little into a turn, as a surfer does)
function bend(C, s, look, out) {
  out = out || { X: new Float32Array(BN), Y: new Float32Array(BN), H: new Float32Array(BN), P: new Float32Array(BN), L: new Float32Array(BN), n: BN, step: BSTEP, zmax: ZMAX };
  // the camera's heading relative to the pipe at s: the turn over the look-ahead
  let h0 = 0, p0 = 0; for (let z = 0; z < look; z += BSTEP) { h0 += at(C.YAW, s + z) * BSTEP; p0 += at(C.PIT, s + z) * BSTEP; }
  h0 *= 0.5; p0 *= 0.5;
  let x = 0, y = 0, h = -h0, p = -p0;
  for (let k = 0; k < BN; k++) {
    const z = k * BSTEP;
    out.X[k] = x; out.Y[k] = y; out.H[k] = h; out.P[k] = p; out.L[k] = at(C.LIP, s + z);
    h += at(C.YAW, s + z) * BSTEP; p += at(C.PIT, s + z) * BSTEP;
    x += Math.sin(h) * BSTEP; y += Math.sin(p) * BSTEP;
  }
  out.h0 = h0; out.p0 = p0;
  return out;
}
// the bend at any z (linear between the table's steps)
function bz(B, A, z) {
  const f = z / BSTEP; if (f <= 0) return A[0]; const i = f | 0; if (i >= BN - 1) return A[BN - 1] + (A[BN - 1] - A[BN - 2]) * (f - BN + 1);
  return A[i] + (A[i + 1] - A[i]) * (f - i);
}

/* a seeded random for the course's furniture (so a stage is always the same wave) */
function rnd(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 12), 0x297a2d39); t ^= t >>> 15; return (t >>> 0) / 4294967296; }; }

window.MeteorTube = { build, bend, bz, lipAt, at, rnd, ZMAX, BSTEP, BN, DEG };
})();
