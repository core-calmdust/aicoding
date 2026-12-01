/* hand-made figures → packed puzzles, and the checks every figure must pass (node tools/check.js) */
const H = require('../engine.js');
function build(S) {
  const names = Object.keys(S.n), id = {}; names.forEach((k, i) => { id[k] = i; });
  const n = names.map(k => S.n[k].slice());
  const e = S.e.trim().split(/\s+/).map(tok => {
    const m = tok.match(/^(\w+)([-~=>])(\w+)(?:@(-?\d+),(-?\d+))?$/); if (!m) throw new Error(S.k + ': bad line ' + tok);
    const a = id[m[1]], b = id[m[3]]; if (a == null || b == null) throw new Error(S.k + ': unknown point in ' + tok);
    let f = m[2] === '=' ? '2' : m[2] === '>' ? '>' : ''; const r = [a, b];
    if (m[2] === '~') { f += 'q'; r.push(f, +m[4], +m[5]); } else if (f) r.push(f);
    return r;
  });
  return { n, e, t: S.k };
}
// tangent of a line at one of its ends (unit-free)
function tan(P, k, v) { const E = P.edges[k], o = E.a === v ? E.b : E.a, A = P.nodes[v]; const T = E.q || P.nodes[o]; return [T[0] - A[0], T[1] - A[1]]; }
function check(J) {
  const P = H.parse(J), errs = [];
  const odd = P.deg.filter(d => d & 1).length; if (odd > 2) errs.push('odd points: ' + odd);
  if (!H.solve(P)) errs.push('no one-stroke solution');
  // angles at each point ≥ 20°
  P.nodes.forEach((p, v) => { const ks = P.adj[v]; for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) { const u = tan(P, ks[i], v), w = tan(P, ks[j], v);
    const ang = Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1]) / Math.hypot(...u) / Math.hypot(...w)))) * 180 / Math.PI;
    if (ang < 20) errs.push(`angle ${ang.toFixed(1)}° at point ${v}`); } });
  // straight lines passing over a point
  P.edges.forEach((E, k) => { if (E.q) return; const A = P.nodes[E.a], B = P.nodes[E.b], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    P.nodes.forEach((Q, v) => { if (v === E.a || v === E.b) return; const t = ((Q[0] - A[0]) * (B[0] - A[0]) + (Q[1] - A[1]) * (B[1] - A[1])) / L / L; if (t <= 0 || t >= 1) return;
      const d = Math.abs((B[0] - A[0]) * (Q[1] - A[1]) - (B[1] - A[1]) * (Q[0] - A[0])) / L; if (d < 5) errs.push(`line ${k} passes point ${v} (${d.toFixed(1)})`); }); });
  return errs;
}
module.exports = { build, check };
