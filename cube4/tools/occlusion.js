// 立体四目並べ — how much of each bead shows: node cube4/tools/occlusion.js
// A full board (64 beads) under an orthographic camera at the play view's pitch, turned to each of the 8 allowed angles
// (-.42 + k·45°, atlas/games/cube4.js snapYaw): for every bead the share of its disc not covered by a nearer bead.
// Prints the worst and the mean share per angle, and the same for straight-on (0°) for comparison.
'use strict';
const S = 1.2, R = .25, V = .58, PITCH = .75;   // (atlas/models/cube4.js GEO, the kit's framing)
function vis(yaw) {
  const P = [];
  for (let c = 0; c < 64; c++) { const x = (c % 4 - 1.5) * S, z = ((c >> 2 & 3) - 1.5) * S, y = (c >> 4) * V;
    const xr = x * Math.cos(yaw) - z * Math.sin(yaw), zr = x * Math.sin(yaw) + z * Math.cos(yaw);
    P.push({ u: xr, w: y * Math.cos(PITCH) - zr * Math.sin(PITCH), d: zr * Math.cos(PITCH) + y * Math.sin(PITCH) }); }
  let worst = 1, sum = 0;
  for (const a of P) { let tot = 0, ok = 0;
    for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) { const du = i / 8 * R, dw = j / 8 * R; if (du * du + dw * dw > R * R) continue; tot++;
      if (!P.some(b => b !== a && b.d > a.d && (a.u + du - b.u) ** 2 + (a.w + dw - b.w) ** 2 < R * R)) ok++; }
    const f = ok / tot; worst = Math.min(worst, f); sum += f; }
  return { worst, mean: sum / 64 };
}
let all = 1;
for (let k = 0; k < 8; k++) { const y = -.42 + k * Math.PI / 4, r = vis(y); all = Math.min(all, r.worst); console.log(`turn ${(y * 180 / Math.PI).toFixed(0).padStart(4)}°: worst bead ${(r.worst * 100).toFixed(0)}% visible, mean ${(r.mean * 100).toFixed(0)}%`); }
const z = vis(0); console.log(`(straight on 0°: worst ${(z.worst * 100).toFixed(0)}%, mean ${(z.mean * 100).toFixed(0)}% — not used)`);
console.log(`worst over the allowed turns: ${(all * 100).toFixed(0)}%`);
