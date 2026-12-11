/* にょろろんアナゴン — how alike two rooms look and play (0 … 1). Used by tools/pick.js (choose and order the stages so that alike
   rooms do not come close together) and tools/test.js (the check). claude/nobiru-quality.md「似ている面・変化」.
   sim = .55 × shape + .25 × path + .20 × marks
   - shape: rooms of the same size (or turned): the walls' overlap (Jaccard of the wall cells, best of the 8 turns / mirrors; two
     rooms without walls are 1); rooms of other sizes: .25 × how close their areas and proportions are
   - path: the answer's rhythm — the shares of its straight runs (1, 2, 3, 4, 5+ cells) and how often it turns: 1 − 2.5 × distance
   - marks: how many of each rule mark (pipes, arrows, cross, corner, rug cells / 3, snacks): 1 − the difference / the total */
'use strict';
const E = require('../engine.js');
const cache = new WeakMap();
function feat(J) {
  if (cache.has(J)) return cache.get(J);
  const P = E.parse(J), w = J.w, h = J.h;
  const walls = []; for (let i = 0; i < P.n; i++) if (P.wall[i]) walls.push(i);
  const forms = [];
  for (let t = 0; t < 8; t++) { const W = t & 4 ? h : w, H = t & 4 ? w : h, set = new Set();
    for (const i of walls) { let x = i % w, y = (i / w) | 0; if (t & 1) x = w - 1 - x; if (t & 2) y = h - 1 - y; if (t & 4) [x, y] = [y, x]; set.add(y * W + x); }
    forms.push({ W, H, set }); }
  const sol = P.sol || E.solve(P), runs = [0, 0, 0, 0, 0]; let turns = 0, run = 0, last = -1;
  for (let i = 1; i < sol.length; i++) { if (P.warp[sol[i - 1]] === sol[i] && !E.isAdj(P, sol[i - 1], sol[i])) { if (run) runs[Math.min(4, run - 1)]++; run = 0; last = -1; continue; }
    const d = E.dirOf(P, sol[i - 1], sol[i]); if (d === last) run++; else { if (run) runs[Math.min(4, run - 1)]++; if (last >= 0) turns++; run = 1; last = d; } }
  if (run) runs[Math.min(4, run - 1)]++;
  const tot = runs.reduce((a, b) => a + b, 0) || 1;
  const path = runs.map(v => v / tot).concat([turns / Math.max(1, sol.length - 2)]);
  let arrow = 0, cross = 0, corner = 0, zone = 0, food = 0, warp = 0, tun = 0, gate = 0, sw = 0;
  for (let i = 0; i < P.n; i++) { if (P.arr[i] >= 0) arrow++; if (P.str[i] === 1) cross++; if (P.str[i] === 2) corner++; if (P.zone[i] >= 0) zone++; if (P.food[i]) food++; if (P.warp[i] >= 0) warp++; if (P.tun[i]) tun++; if (P.gate[i]) gate++; if (P.swc[i]) sw++; }
  const f = { w, h, area: P.n, forms, path, marks: [warp, arrow, cross, corner, zone / 3, food, tun, gate, sw, P.goal >= 0 ? 1 : 0] };
  cache.set(J, f); return f;
}
const cos = (a, b) => { let d = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; } if (!x && !y) return 1; if (!x || !y) return 0; return d / Math.sqrt(x * y); };
function shapeSim(A, B) {
  const a = feat(A), b = feat(B);
  const same = (a.w === b.w && a.h === b.h) || (a.w === b.h && a.h === b.w);
  if (!same) { const ar = Math.min(a.area, b.area) / Math.max(a.area, b.area), pr = Math.min(a.w / a.h, b.w / b.h) / Math.max(a.w / a.h, b.w / b.h); return .25 * ar * pr; }
  const A0 = a.forms[0]; let best = 0;
  for (const F of b.forms) { if (F.W !== A0.W || F.H !== A0.H) continue; let inter = 0; for (const v of A0.set) if (F.set.has(v)) inter++; const uni = A0.set.size + F.set.size - inter; best = Math.max(best, uni ? inter / uni : 1); }
  return best;
}
const pathSim = (p, q) => { let d = 0; for (let i = 0; i < p.length; i++) d += (p[i] - q[i]) ** 2; return Math.max(0, 1 - 2.5 * Math.sqrt(d)); };
const markSim = (p, q) => { let d = 0, t = 0; for (let i = 0; i < p.length; i++) { d += Math.abs(p[i] - q[i]); t += p[i] + q[i]; } return t ? 1 - d / t : 1; };
function sim(A, B) { const a = feat(A), b = feat(B); return .55 * shapeSim(A, B) + .25 * pathSim(a.path, b.path) + .2 * markSim(a.marks, b.marks); }
module.exports = { sim, shapeSim, feat };
