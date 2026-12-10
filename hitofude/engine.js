/* HitofudeEngine — ひとふでライン (one-stroke line puzzle) for the 世界のボドゲ大百科. No DOM: page, worker and node.
   A puzzle: points (nodes) and lines (edges); draw every line exactly once (a double line twice) in one stroke — an Euler trail.
   Extra rules (stages from LEVEL 7 on):
     one-way   edge.dir = 1 → only from a to b
     double    edge.cnt = 2 → drawn twice (shown as two parallel lines)
     colour    pot[node] = 1 | 2 → arriving at (or starting from) that point dips the pen in that ink; a coloured line
               (edge.col = 1 | 2) can only be drawn with that ink; plain lines take any ink. The pen starts with no ink (0).
   Packed form (stages.json / daily): { n: [[x, y] …], e: [[a, b, flags?, qx?, qy?] …], p: [[node, col] …]?, t?: name key }
     flags: '>' one-way a→b, '2' double, 'r' / 'b' colour 1 / 2, 'q' curve (quadratic, control point qx, qy follows).
   Coordinates are integers (the generator works on a square lattice ×10, the hand-made shapes on 0–100) so every test the
   generator makes is exact integer arithmetic — the daily puzzle is built on each device and must come out the same. */
(function (root) {
'use strict';
// ------------------------------------------------------------------ random (seeded, exact across engines)
function rng(seed) {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = n => Math.floor(f() * n);
  f.pick = a => a[Math.floor(f() * a.length)];
  return f;
}
function hash(str) { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0; return h; }

// ------------------------------------------------------------------ puzzle in / out
function parse(J) {
  const nodes = J.n.map(p => [p[0], p[1]]);
  const edges = J.e.map(r => {
    const f = typeof r[2] === 'string' ? r[2] : '';
    const E = { a: r[0], b: r[1], dir: f.includes('>') ? 1 : 0, cnt: f.includes('2') ? 2 : 1, col: f.includes('r') ? 1 : f.includes('b') ? 2 : 0, q: null,
      gate: f.includes('g') ? 1 : 0, hid: f.includes('h') ? 1 : 0, ord: 0 };
    if (f.includes('q')) E.q = [r[3], r[4]];
    return E;
  });
  const pot = nodes.map(() => 0);
  (J.p || []).forEach(([i, c]) => { pot[i] = c; });
  // variant rules (変わり種): numbered lines (o), keys (k) for the locked lines, go-straight points (x), warp pairs (w),
  // the mirror (mx: x ↔ mx − x), strokes (sk), a time limit (tl, s); the target time of ★3 (tm, tenths of a second)
  (J.o || []).forEach(([k, n]) => { edges[k].ord = n; });
  const X = { key: nodes.map(() => 0), str: nodes.map(() => 0), wp: nodes.map(() => -1) };
  (J.k || []).forEach(v => { X.key[v] = 1; });
  (J.x || []).forEach(v => { X.str[v] = 1; });
  (J.w || []).forEach(([a, b]) => { X.wp[a] = b; X.wp[b] = a; });
  return finish(Object.assign({ nodes, edges, pot, t: J.t || null, id: J.id || null, mx: J.mx != null ? J.mx : null, sk: J.sk || 1, tl: J.tl || 0, tm: J.tm || 0, vr: J.v || null }, X));
}
function pack(P) {
  const J = { n: P.nodes.map(p => [p[0], p[1]]), e: P.edges.map(E => {
    let f = (E.dir ? '>' : '') + (E.cnt === 2 ? '2' : '') + (E.col === 1 ? 'r' : E.col === 2 ? 'b' : '') + (E.gate ? 'g' : '') + (E.hid ? 'h' : '') + (E.q ? 'q' : '');
    const r = [E.a, E.b]; if (f) r.push(f); if (E.q) r.push(E.q[0], E.q[1]); return r; }) };
  const p = []; P.pot.forEach((c, i) => { if (c) p.push([i, c]); }); if (p.length) J.p = p;
  const o = []; P.edges.forEach((E, k) => { if (E.ord) o.push([k, E.ord]); }); if (o.length) J.o = o;
  if (P.key && P.key.some(x => x)) J.k = P.key.map((x, i) => x ? i : -1).filter(i => i >= 0);
  if (P.str && P.str.some(x => x)) J.x = P.str.map((x, i) => x ? i : -1).filter(i => i >= 0);
  if (P.wp && P.wp.some(x => x >= 0)) { const w = []; P.wp.forEach((b, a) => { if (b > a) w.push([a, b]); }); J.w = w; }
  if (P.mx != null) J.mx = P.mx;
  if (P.sk > 1) J.sk = P.sk;
  if (P.tl) J.tl = P.tl;
  if (P.tm) J.tm = P.tm;
  if (P.vr) J.v = P.vr;
  if (P.t) J.t = P.t;
  return J;
}
function finish(P) {
  const N = P.nodes.length;
  if (!P.key) { P.key = P.nodes.map(() => 0); P.str = P.nodes.map(() => 0); P.wp = P.nodes.map(() => -1); }
  if (P.sk == null) P.sk = 1;
  P.adj = P.nodes.map(() => []);
  P.edges.forEach((E, k) => { P.adj[E.a].push(k); if (E.b !== E.a) P.adj[E.b].push(k); });
  P.total = P.edges.reduce((s, E) => s + E.cnt, 0);
  P.deg = P.nodes.map((_, i) => P.adj[i].reduce((s, k) => s + P.edges[k].cnt, 0));
  P.rules = { oneway: P.edges.some(E => E.dir), dbl: P.edges.some(E => E.cnt === 2), col: P.pot.some(c => c) };
  const R = P.rules;
  R.ord = P.edges.some(E => E.ord); R.gate = P.edges.some(E => E.gate); R.hid = P.edges.some(E => E.hid);
  R.str = P.str.some(x => x); R.warp = P.wp.some(x => x >= 0); R.mir = P.mx != null; R.two = P.sk > 1; R.time = !!P.tl;
  R.vx = R.ord || R.gate || R.str || R.warp || R.mir || R.two;   // anything the plain search / pruning must know about
  P.ordN = P.edges.reduce((m, E) => Math.max(m, E.ord || 0), 0);
  if (R.mir) {   // the mirror image of every point and line (x ↔ mx − x)
    const at = new Map(P.nodes.map((p, i) => [p[0] + ',' + p[1], i]));
    P.mn = P.nodes.map(p => { const j = at.get((P.mx - p[0]) + ',' + p[1]); return j == null ? -1 : j; });
    const ek = new Map(); P.edges.forEach((E, k) => { ek.set(Math.min(E.a, E.b) + ',' + Math.max(E.a, E.b) + (E.q ? ',' + E.q.join(',') : ''), k); });
    P.me = P.edges.map(E => { const a = P.mn[E.a], b = P.mn[E.b]; if (a < 0 || b < 0) return -1; const q = E.q ? ',' + (P.mx - E.q[0]) + ',' + E.q[1] : ''; const j = ek.get(Math.min(a, b) + ',' + Math.max(a, b) + q); return j == null ? -1 : j; });
  }
  P.N = N;
  return P;
}
// the direction of line k as it leaves point v (towards its far end, or its curve's control point) — integers
function tanAt(P, k, v) { const E = P.edges[k], o = E.a === v ? E.b : E.a, A = P.nodes[v], T = E.q || P.nodes[o]; return [T[0] - A[0], T[1] - A[1]]; }
// straight on through v: the line out leaves exactly opposite to where the line in arrived from
function straightOn(P, kin, kout, v) { const a = tanAt(P, kin, v), b = tanAt(P, kout, v); return a[0] * b[1] - a[1] * b[0] === 0 && a[0] * b[0] + a[1] * b[1] < 0; }
const other = (E, v) => E.a === v ? E.b : E.a;

// ------------------------------------------------------------------ play state
// st: { rem: remaining passes per edge, path: [{ e, from, to, ink }], head: node | -1, ink, start }
//   variants: ord (numbered lines drawn so far), key (the key picked up), lifts ([{ i: path length, v, h: head before }] —
//   the later strokes of ふたふで), the mirror pen is always at P.mn[head]
function newState(P) { return { rem: P.edges.map(E => E.cnt), path: [], head: -1, ink: 0, start: -1, ord: 0, key: 0, lifts: [] }; }
function startAt(P, st, v) { st.head = v; st.start = v; st.ink = P.pot[v] || 0; st.key = P.key && P.key[v] ? 1 : 0; }
function canTake(P, st, k, from) {
  const E = P.edges[k];
  if (st.rem[k] <= 0) return false;
  if (E.a !== from && E.b !== from) return false;
  if (E.dir && from !== E.a) return false;
  if (E.col && st.ink !== E.col) return false;
  if (!P.rules.vx) return true;
  if (E.ord && E.ord !== (st.ord || 0) + 1) return false;
  if (E.gate && !st.key) return false;
  if (P.rules.mir) { const m = P.me[k]; if (m < 0 || m === k || st.rem[m] <= 0) return false; }
  if (P.str[from]) {   // arrived here along a line (not started or lifted here): go straight on
    const lm = st.path[st.path.length - 1], lf = st.lifts && st.lifts[st.lifts.length - 1];
    if (lm && lm.to === from && lm.at === from && !(lf && lf.i === st.path.length) && !straightOn(P, lm.e, k, from)) return false;
  }
  return true;
}
function moves(P, st) { if (st.head < 0) return []; return P.adj[st.head].filter(k => canTake(P, st, k, st.head)); }
function take(P, st, k) {
  const from = st.head, to = other(P.edges[k], from);
  st.rem[k]--; const m = { e: k, from, to, ink: st.ink, pass: P.edges[k].cnt - st.rem[k] };
  let at = to;
  if (P.rules.vx) {
    m.ord = st.ord || 0; m.key = st.key || 0;
    if (P.edges[k].ord) st.ord = (st.ord || 0) + 1;
    if (P.key[to]) st.key = 1;
    if (P.rules.mir) { const j = P.me[k]; st.rem[j]--; m.e2 = j; m.pass2 = P.edges[j].cnt - st.rem[j]; }
    if (P.wp[to] >= 0) at = P.wp[to];   // a warp point: the pen comes out at its twin
  }
  m.at = at; st.path.push(m);
  st.head = at; if (P.pot[to]) st.ink = P.pot[to];
  return to;
}
// undo the last step: a line (returns the move) or, for ふたふで, the lift of the pen (returns { lift: true, v })
function undo(P, st) {
  const lf = st.lifts && st.lifts[st.lifts.length - 1];
  if (lf && lf.i === st.path.length) { st.lifts.pop(); st.head = lf.h; st.ink = lf.ink || 0; st.key = lf.key || 0; return { lift: true, v: lf.v, to: lf.h }; }
  const m = st.path.pop(); if (!m) return null;
  st.rem[m.e]++; st.head = m.from; st.ink = m.ink;
  if (m.e2 != null) st.rem[m.e2]++;
  if (m.ord != null) { st.ord = m.ord; st.key = m.key; }
  return m;
}
// ふたふで: lift the pen and start the next stroke at v (the stroke so far has at least one line)
function canLift(P, st, v) {
  if (P.sk <= 1 || st.head < 0 || !st.path.length) return false;
  if ((st.lifts ? st.lifts.length : 0) + 1 >= P.sk) return false;
  const lf = st.lifts[st.lifts.length - 1]; if (lf && lf.i === st.path.length) return false;
  if (v === st.head) return false;
  return P.adj[v].some(k => st.rem[k] > 0);
}
function lift(P, st, v) { st.lifts.push({ i: st.path.length, v, h: st.head, ink: st.ink, key: st.key }); st.head = v; st.ink = P.pot[v] || 0; if (P.key[v]) st.key = 1; }
const strokesLeft = (P, st) => (P.sk || 1) - (st.lifts ? st.lifts.length : 0);   // including the one in hand
const remaining = st => st.rem.reduce((s, x) => s + x, 0);
const done = st => st.head >= 0 && remaining(st) === 0;
function clone(st) { return { rem: st.rem.slice(), path: st.path.slice(), head: st.head, ink: st.ink, start: st.start, ord: st.ord || 0, key: st.key || 0, lifts: (st.lifts || []).slice() }; }

// ------------------------------------------------------------------ solver
// necessary conditions on what is left: connected to the pen, and 0 odd points (or 2 with the pen on one of them)
function feasible(P, rem, cur) {
  const N = P.N; let odd = 0, curOdd = false, any = false;
  const d = new Int32Array(N);
  for (let k = 0; k < P.edges.length; k++) { const r = rem[k]; if (!r) continue; any = true; const E = P.edges[k]; d[E.a] += r; d[E.b] += r; }
  if (!any) return true;
  for (let i = 0; i < N; i++) if (d[i] & 1) { odd++; if (i === cur) curOdd = true; }
  if (odd > 2 || (odd === 2 && !curOdd)) return false;
  if (!d[cur]) return false;
  // connectivity over the edges still to draw
  const seen = new Uint8Array(N), stack = [cur]; seen[cur] = 1;
  while (stack.length) { const v = stack.pop(); for (const k of P.adj[v]) if (rem[k]) { const w = other(P.edges[k], v); if (!seen[w]) { seen[w] = 1; stack.push(w); } } }
  for (let i = 0; i < N; i++) if (d[i] && !seen[i]) return false;
  return true;
}
// the same test for the variant rules (a necessary condition each time): warp twins and mirror pairs are folded into one point,
// a mirror pair of lines counts once; with strokes left (ふたふで) up to 2 odd points per stroke and one piece per stroke
function feasibleX(P, st) {
  const N = P.N, rem = st.rem, rep = v => { if (P.rules.warp && P.wp[v] >= 0) v = Math.min(v, P.wp[v]); if (P.rules.mir && P.mn[v] >= 0) v = Math.min(v, P.mn[v]); return v; };
  const d = new Int32Array(N); let any = false;
  for (let k = 0; k < P.edges.length; k++) { const r = rem[k]; if (!r) continue; if (P.rules.mir && P.me[k] < k) continue; any = true; const E = P.edges[k]; d[rep(E.a)] += r; d[rep(E.b)] += r; }
  if (!any) return true;
  const cur = rep(st.head), sl = strokesLeft(P, st);
  let odd = 0, curOdd = false; for (let i = 0; i < N; i++) if (d[i] & 1) { odd++; if (i === cur) curOdd = true; }
  if (sl <= 1) { if (odd > 2 || (odd === 2 && !curOdd)) return false; if (!d[cur]) return false; }
  else if (odd > 2 * sl) return false;
  // pieces of what is left (over folded points)
  const seen = new Uint8Array(N); let pieces = 0, curIn = false;
  for (let s0 = 0; s0 < N; s0++) {
    if (!d[s0] || seen[s0]) continue; pieces++; const stack = [s0]; seen[s0] = 1;
    while (stack.length) { const v = stack.pop(); if (v === cur) curIn = true;
      for (const u of (rep(v) === v ? [v].concat(P.wp[v] >= 0 && P.rules.warp ? [P.wp[v]] : []).concat(P.rules.mir && P.mn[v] >= 0 ? [P.mn[v]] : []) : [v]))
        for (const k of P.adj[u]) if (rem[k]) { const w = rep(other(P.edges[k], u)); if (!seen[w]) { seen[w] = 1; stack.push(w); } } }
  }
  if (sl <= 1) return pieces === 1 && curIn;
  return pieces <= sl;
}
// depth-first search with a table of dead states; budget = node visits (returns undefined when it runs out)
// (variants: ふたふで may lift the pen — a step { lift: v } in the answer)
function solveFrom(P, st0, budget = 400000) {
  const st = clone(st0); st.path = st0.path.slice(); const base = st.path.length, lifts0 = st.lifts.length;
  const dead = new Set(); let steps = 0;
  const vx = P.rules.vx;
  const key = vx ? () => { const lm = st.path[st.path.length - 1]; return st.head + ':' + st.ink + ':' + st.ord + ':' + st.key + ':' + st.lifts.length + ':' + (P.str[st.head] && lm ? lm.e : '') + ':' + st.rem.join(''); }
    : () => st.head + ':' + st.ink + ':' + st.rem.join('');
  const plain = !P.rules.oneway && !P.rules.col && !vx;
  const out = [];
  function go() {
    if (remaining(st) === 0) return true;
    if (++steps > budget) throw 0;
    if (vx ? !feasibleX(P, st) : !feasible(P, st.rem, st.head)) return false;
    const K = key(); if (dead.has(K)) return false;
    const ms = moves(P, st);
    for (const k of ms) { take(P, st, k); out.push({ e: k, from: st.path[st.path.length - 1].from, to: st.path[st.path.length - 1].to }); if (go()) return true; out.pop(); undo(P, st); }
    if (P.sk > 1) for (let v = 0; v < P.N; v++) if (canLift(P, st, v)) { lift(P, st, v); out.push({ lift: v }); if (go()) return true; out.pop(); undo(P, st); }
    if (!plain || dead.size < 200000) dead.add(K);
    return false;
  }
  try { return go() ? out.slice() : null; }
  catch (e) { return undefined; }
}
// every point the stroke can start from (by the parity rule first, then searched)
function startCandidates(P) {
  if (P.rules.vx && (P.rules.warp || P.rules.mir || P.sk > 1 || P.rules.str || P.rules.gate || P.rules.ord)) return P.nodes.map((_, i) => i).filter(i => P.deg[i] > 0 && (!P.rules.mir || P.mn[i] >= 0));
  const odd = []; for (let i = 0; i < P.N; i++) if (P.deg[i] & 1) odd.push(i);
  if (odd.length === 2) return odd;
  if (odd.length === 0) return P.nodes.map((_, i) => i).filter(i => P.deg[i] > 0);
  return [];
}
function solve(P, opts = {}) {
  const starts = opts.start != null ? [opts.start] : startCandidates(P);
  for (const s of starts) { const st = newState(P); startAt(P, st, s); const r = solveFrom(P, st, opts.budget); if (r) return { start: s, path: r }; }
  return null;
}
function solvableStarts(P, budget) {
  return startCandidates(P).filter(s => { const st = newState(P); startAt(P, st, s); return !!solveFrom(P, st, budget); });
}
// hint: from the drawn path, the longest prefix that can still be finished, and its next line
function hint(P, st) {
  if (st.head < 0) { const r = solve(P); return r ? { back: 0, start: r.start, next: r.path[0] } : null; }
  const s = clone(st);
  for (let back = 0; ; back++) {
    const r = solveFrom(P, s, 120000);
    if (r) return { back, start: s.start, next: r[0] || null };
    if (!s.path.length && !(s.lifts && s.lifts.length)) break;
    undo(P, s);
  }
  // nothing from this start: begin again elsewhere
  const r = solve(P); return r ? { back: st.path.length + (st.lifts ? st.lifts.length : 0), restart: true, start: r.start, next: r.path[0] } : null;
}

// ------------------------------------------------------------------ geometry (integers)
const cross = (ax, ay, bx, by) => ax * by - ay * bx;
function segCross(p1, p2, p3, p4) {   // proper crossing (not at a shared end)
  if (p1 === p3 || p1 === p4 || p2 === p3 || p2 === p4) return false;
  const d1 = cross(p4[0] - p3[0], p4[1] - p3[1], p1[0] - p3[0], p1[1] - p3[1]);
  const d2 = cross(p4[0] - p3[0], p4[1] - p3[1], p2[0] - p3[0], p2[1] - p3[1]);
  const d3 = cross(p2[0] - p1[0], p2[1] - p1[1], p3[0] - p1[0], p3[1] - p1[1]);
  const d4 = cross(p2[0] - p1[0], p2[1] - p1[1], p4[0] - p1[0], p4[1] - p1[1]);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}
function crossings(P) {
  let x = 0; const E = P.edges;
  for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) {
    if (E[i].q || E[j].q) continue;
    const A = P.nodes[E[i].a], B = P.nodes[E[i].b], C = P.nodes[E[j].a], D = P.nodes[E[j].b];
    if (E[i].a === E[j].a || E[i].a === E[j].b || E[i].b === E[j].a || E[i].b === E[j].b) continue;
    if (segCross(A, B, C, D)) x++;
  }
  return x;
}
// two directions closer than ~25° (tan² 25° ≈ 0.2174 → 46/211): input would be ambiguous
function tooClose(ux, uy, vx, vy) { const d = ux * vx + uy * vy, c = cross(ux, uy, vx, vy); return d > 0 && c * c * 211 < d * d * 46; }

// ------------------------------------------------------------------ metrics (difficulty)
// a random player: random start among all points, then a random allowed line each time until stuck
function playouts(P, R, n = 400, validOnly = false) {
  const starts = validOnly ? startCandidates(P) : P.nodes.map((_, i) => i);
  if (!starts.length) return 0;
  let ok = 0;
  for (let t = 0; t < n; t++) {
    const st = newState(P); startAt(P, st, starts[R.int(starts.length)]);
    for (;;) { const ms = moves(P, st); if (!ms.length) break; take(P, st, ms[R.int(ms.length)]); }
    if (remaining(st) === 0) ok++;
  }
  return ok / n;
}
function metrics(P, seed = 7, n = 400) {
  const R = rng(seed);
  const odd = P.deg.filter(d => d & 1).length;
  const pAny = playouts(P, R, n, false), pIn = playouts(P, R, n, true);
  const X = crossings(P);
  const lo = x => -Math.log2(Math.max(x, 1 / 800));
  // difficulty: how hard random play finds it (from a right start, and from anywhere), size, crossings, rules
  const rules = (P.rules.oneway ? 1 : 0) + (P.rules.dbl ? 1 : 0) + (P.rules.col ? 1.5 : 0);
  const D = lo(pIn) * 1.0 + lo(pAny) * 0.35 + P.total * 0.09 + X * 0.18 + rules * 0.6;
  return { odd, pAny: +pAny.toFixed(3), pIn: +pIn.toFixed(3), X, E: P.total, N: P.N, D: +D.toFixed(2) };
}

// ------------------------------------------------------------------ generator
// cfg: { w, h (lattice size), len: [min, max] passes, dbl, oneway, pots, colEdges, maxX, sym, closed? }
const STEPS = [[1, 0], [0, 1], [1, 1], [1, -1], [2, 1], [1, 2], [2, -1], [1, -2]];
function latticeEdges(w, h) {
  const at = (x, y) => y * w + x, out = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (const [dx, dy] of STEPS) {
    const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
    out.push([at(x, y), at(X, Y), dx, dy]);
  }
  return out;
}
function genWalk(R, cfg) {
  const w = cfg.w, h = cfg.h, L = latticeEdges(w, h), byNode = Array.from({ length: w * h }, () => []);
  L.forEach((l, k) => { byNode[l[0]].push(k); byNode[l[1]].push(k); });
  const pos = i => [i % w, (i / w) | 0];
  const used = new Map();   // lattice edge → passes
  const visits = new Int32Array(w * h);
  const target = cfg.len[0] + R.int(cfg.len[1] - cfg.len[0] + 1);
  let dbl = cfg.dbl || 0;
  // the first point: away from the very corner most of the time
  let cur = R.int(w * h); const start = cur; visits[cur] = 1;
  const trail = [];
  const dirAt = (v, k) => { const l = L[k]; return l[0] === v ? [l[2], l[3]] : [-l[2], -l[3]]; };
  const okAngle = (v, k) => { const [ux, uy] = dirAt(v, k); for (const j of byNode[v]) { if (j === k || !used.has(j)) continue; const [vx, vy] = dirAt(v, j); if (tooClose(ux, uy, vx, vy)) return false; } return true; };
  // lines may not cross a line already there at a sharp angle near a point… keep it simple: limit the number of crossings
  let X = 0;
  const crossesWith = k => { let c = 0; const l = L[k], A = pos(l[0]), B = pos(l[1]); for (const j of used.keys()) { if (j === k) continue; const m = L[j]; if (m[0] === l[0] || m[0] === l[1] || m[1] === l[0] || m[1] === l[1]) continue; if (segCross(A, B, pos(m[0]), pos(m[1]))) c++; } return c; };
  for (let s = 0; s < target; s++) {
    const cand = [];
    for (const k of byNode[cur]) {
      const u = used.get(k) || 0, nxt = L[k][0] === cur ? L[k][1] : L[k][0];
      if (u >= 2 || (u === 1 && (dbl <= 0 || s < 2))) continue;
      if (u === 0 && !okAngle(cur, k)) continue;
      if (u === 0 && !okAngle(nxt, k)) continue;
      let wt = 1;
      const len2 = L[k][2] * L[k][2] + L[k][3] * L[k][3];
      wt *= len2 === 1 ? 1.3 : len2 === 2 ? 1.0 : cfg.knight != null ? cfg.knight : .45;
      if (visits[nxt]) wt *= cfg.revisit || 1.8;   // come back to points already there: degree 4+, a compact figure
      if (u === 1) wt *= 0.6;
      let cx = 0; if (u === 0) { cx = crossesWith(k); if (X + cx > (cfg.maxX != null ? cfg.maxX : 99)) continue; wt *= cx ? (cfg.crossW != null ? cfg.crossW : .7) : 1; }
      cand.push([k, wt, cx, u]);
    }
    if (!cand.length) break;
    let tot = cand.reduce((a, c) => a + c[1], 0), r = R() * tot, pick = cand[0];
    for (const c of cand) { r -= c[1]; if (r <= 0) { pick = c; break; } }
    const [k, , cx, u] = pick; if (u === 1) dbl--; X += cx;
    used.set(k, u + 1);
    const nxt = L[k][0] === cur ? L[k][1] : L[k][0];
    trail.push({ k, from: cur, to: nxt });
    cur = nxt; visits[cur]++;
  }
  if (trail.length < cfg.len[0]) return null;
  // build the puzzle: points = the lattice points touched, renumbered
  const idx = new Map(), nodes = [];
  const id = v => { if (!idx.has(v)) { idx.set(v, nodes.length); const [x, y] = pos(v); nodes.push([x * 10, y * 10]); } return idx.get(v); };
  id(start);
  const eIdx = new Map(), edges = [];
  trail.forEach(t => { if (!eIdx.has(t.k)) { eIdx.set(t.k, edges.length); const l = L[t.k]; edges.push({ a: id(l[0]), b: id(l[1]), dir: 0, cnt: used.get(t.k), col: 0, q: null }); } });
  const P = finish({ nodes, edges, pot: nodes.map(() => 0), t: null });
  const sol = trail.map(t => ({ e: eIdx.get(t.k), from: idx.get(t.from), to: idx.get(t.to) }));
  return { P, sol };
}
// symmetric figures (they look drawn by hand): lines are added in mirror pairs ('m': left ↔ right, 'r': half-turn),
// grown from the middle so the figure stays in one piece, then the odd points are paired off (a line between two odd
// points, removing one, or doubling one) until at most two are left — the start and the end.
function genSym(R, cfg) {
  const w = cfg.w, h = cfg.h, L = latticeEdges(w, h), NN = w * h;
  const pos = i => [i % w, (i / w) | 0], at = (x, y) => y * w + x;
  const mir = cfg.sym === 'r' ? (v => { const [x, y] = pos(v); return at(w - 1 - x, h - 1 - y); }) : (v => { const [x, y] = pos(v); return at(w - 1 - x, y); });
  const key = (a, b) => a < b ? a + ',' + b : b + ',' + a, kIdx = new Map(); L.forEach((l, k) => kIdx.set(key(l[0], l[1]), k));
  const mk = k => kIdx.get(key(mir(L[k][0]), mir(L[k][1])));
  const byNode = Array.from({ length: NN }, () => []); L.forEach((l, k) => { byNode[l[0]].push(k); byNode[l[1]].push(k); });
  const cnt = new Map(), deg = new Int32Array(NN);
  const dirAt = (v, k) => { const l = L[k]; return l[0] === v ? [l[2], l[3]] : [-l[2], -l[3]]; };
  const angleOk = (k, extra) => { for (const v of [L[k][0], L[k][1]]) { const [ux, uy] = dirAt(v, k); for (const j of byNode[v]) { if (j === k || !(cnt.has(j) || j === extra)) continue; const [vx, vy] = dirAt(v, j); if (tooClose(ux, uy, vx, vy)) return false; } } return true; };
  const xOf = (k, extra) => { let c = 0; const l = L[k], A = pos(l[0]), B = pos(l[1]); const chk = j => { const m = L[j]; if (m[0] === l[0] || m[0] === l[1] || m[1] === l[0] || m[1] === l[1]) return; if (segCross(A, B, pos(m[0]), pos(m[1]))) c++; }; for (const j of cnt.keys()) chk(j); if (extra != null && extra !== k) chk(extra); return c; };
  let X = 0, total = 0, dbl = cfg.dbl || 0;
  const add = (k, n = 1) => { cnt.set(k, (cnt.get(k) || 0) + n); deg[L[k][0]] += n; deg[L[k][1]] += n; total += n; };
  const del = k => { const n = cnt.get(k); cnt.delete(k); deg[L[k][0]] -= n; deg[L[k][1]] -= n; total -= n; };
  const maxX = cfg.maxX != null ? cfg.maxX : 99;
  // the seed point: on the axis (mirror) / near the centre (half-turn)
  const axis = []; for (let v = 0; v < NN; v++) if (mir(v) === v) axis.push(v);
  let s0 = axis.length ? R.pick(axis) : R.int(NN);
  const inG = v => deg[v] > 0 || v === s0 || v === mir(s0);
  const target = cfg.len[0] + R.int(cfg.len[1] - cfg.len[0] + 1);
  // grow: cheap candidates first (lines touching the figure, by length and whether they close a loop), then the picked one
  // is checked (mirror free, angles, crossings) — rejection sampling instead of checking every lattice line every step
  for (let guard = 0; guard < 400 && total < target; guard++) {
    const seenK = new Set(), cand = [];
    for (let v = 0; v < NN; v++) { if (!inG(v)) continue; for (const k of byNode[v]) { if (seenK.has(k) || cnt.has(k)) continue; seenK.add(k);
      const a = L[k][0], b = L[k][1], len2 = L[k][2] * L[k][2] + L[k][3] * L[k][3];
      let wt = len2 === 1 ? 1.25 : len2 === 2 ? 1 : (cfg.knight != null ? cfg.knight : .35);
      if (inG(a) && inG(b)) wt *= cfg.close != null ? cfg.close : 2.2;
      cand.push([k, wt]); } }
    let pick = null;
    while (cand.length) {
      let r = R() * cand.reduce((s2, c) => s2 + c[1], 0), j = 0;
      for (; j < cand.length - 1; j++) { r -= cand[j][1]; if (r <= 0) break; }
      const k = cand[j][0], m = mk(k); cand.splice(j, 1);
      if (m === undefined || cnt.has(m)) continue;
      if (!angleOk(k, m === k ? null : m) || (m !== k && !angleOk(m, k))) continue;
      const cx = xOf(k, null) + (m !== k ? xOf(m, k) : 0); if (X + cx > maxX) continue;
      if (cx && (cfg.crossW != null ? cfg.crossW : .8) < 1 && R() > (cfg.crossW != null ? cfg.crossW : .8)) continue;
      pick = [k, m, cx]; break;
    }
    if (!pick) break;
    add(pick[0]); if (pick[1] !== pick[0]) add(pick[1]); X += pick[2];
  }
  // pair off the odd points
  const connected = () => { const vs = []; for (let v = 0; v < NN; v++) if (deg[v]) vs.push(v); if (!vs.length) return false; const seen = new Set([vs[0]]), st = [vs[0]]; while (st.length) { const v = st.pop(); for (const k of byNode[v]) if (cnt.has(k)) { const w2 = L[k][0] === v ? L[k][1] : L[k][0]; if (!seen.has(w2)) { seen.add(w2); st.push(w2); } } } return seen.size === vs.length; };
  const want = cfg.closed ? 0 : 2;
  for (let it = 0; it < 40; it++) {
    const odd = []; for (let v = 0; v < NN; v++) if (deg[v] & 1) odd.push(v);
    if (odd.length <= want && (cfg.closed == null || odd.length === want || !cfg.closed)) break;
    const oddS = new Set(odd), opts = [];
    for (let k = 0; k < L.length; k++) {
      const a = L[k][0], b = L[k][1]; if (!oddS.has(a) || !oddS.has(b)) continue;
      const m = mk(k); if (m === undefined) continue;
      if (!cnt.has(k) && !cnt.has(m)) { if (angleOk(k, m === k ? null : m) && (m === k || angleOk(m, k)) && X + xOf(k) + (m !== k ? xOf(m, k) : 0) <= maxX + 1) opts.push(['add', k, m, 3]); }
      else if (cnt.has(k) && cnt.get(k) === 1 && (m === k || cnt.get(m) === 1)) { opts.push(['del', k, m, 2]); if (dbl >= (m === k ? 1 : 2)) opts.push(['dbl', k, m, 2]); }
    }
    if (!opts.length) return null;
    const o = R.pick(opts);
    if (o[0] === 'add') { add(o[1]); if (o[2] !== o[1]) add(o[2]); }
    else if (o[0] === 'dbl') { add(o[1]); if (o[2] !== o[1]) add(o[2]); dbl -= o[2] === o[1] ? 1 : 2; }
    else { del(o[1]); if (o[2] !== o[1]) del(o[2]); if (!connected()) { add(o[1]); if (o[2] !== o[1]) add(o[2]); } }
  }
  const odd = []; for (let v = 0; v < NN; v++) if (deg[v] & 1) odd.push(v);
  if (odd.length > 2 || (cfg.closed && odd.length) || !connected()) return null;
  // build the puzzle
  const idx = new Map(), nodes = [];
  const id = v => { if (!idx.has(v)) { idx.set(v, nodes.length); const [x, y] = pos(v); nodes.push([x * 10, y * 10]); } return idx.get(v); };
  const ks = [...cnt.keys()].sort((a, b) => a - b), edges = [];
  // shuffle the line order (the solver's first answer would otherwise follow the lattice order)
  for (let i = ks.length - 1; i > 0; i--) { const j = R.int(i + 1); const t = ks[i]; ks[i] = ks[j]; ks[j] = t; }
  ks.forEach(k => edges.push({ a: id(L[k][0]), b: id(L[k][1]), dir: 0, cnt: cnt.get(k), col: 0, q: null }));
  const P = finish({ nodes, edges, pot: nodes.map(() => 0), t: null });
  return P;
}
// mark lines one-way along the known solution; dip points and coloured lines along it too
function decorate(R, P, sol, cfg) {
  const ow = cfg.oneway || 0;
  if (ow) {
    const cand = P.edges.map((E, k) => k).filter(k => P.edges[k].cnt === 1);
    for (let i = 0; i < ow && cand.length; i++) {
      const k = cand.splice(R.int(cand.length), 1)[0], m = sol.find(s => s.e === k), E = P.edges[k];
      if (m.from !== E.a) { const t = E.a; E.a = E.b; E.b = t; }
      E.dir = 1;
    }
  }
  const pots = cfg.pots || 0;
  if (pots) {
    // pots on points the trail visits, alternating colours along the trail
    const order = [sol[0].from].concat(sol.map(s => s.to));
    const seen = []; order.forEach(v => { if (!seen.includes(v)) seen.push(v); });
    const chosen = [];
    const pool = seen.slice(1);   // not the very first point most of the time (the start is easier to spot then)
    for (let i = 0; i < pots && pool.length; i++) chosen.push(pool.splice(R.int(pool.length), 1)[0]);
    chosen.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    chosen.forEach((v, i) => { P.pot[v] = 1 + (i % 2); });
    // the ink along the trail
    let ink = P.pot[order[0]] || 0; const inkAt = [];
    sol.forEach(s => { inkAt.push(ink); if (P.pot[s.to]) ink = P.pot[s.to]; });
    const colourable = [...new Set(sol.map((s, i) => inkAt[i] ? s.e : -1).filter(k => k >= 0))]
      .filter(k => sol.every((s, i) => s.e !== k || inkAt[i] === inkAt[sol.findIndex(t => t.e === k)]));   // a double line drawn with one ink both times
    const nc = Math.min(colourable.length, cfg.colEdges || 0);
    for (let i = 0; i < nc; i++) { const k = colourable.splice(R.int(colourable.length), 1)[0]; P.edges[k].col = inkAt[sol.findIndex(s => s.e === k)]; }
  }
  finish(P);
  return P;
}
// centre the figure on its own box (lattice units ×10), drop empty rows/columns
function tidy(P) {
  const xs = P.nodes.map(p => p[0]), ys = P.nodes.map(p => p[1]), mx = Math.min(...xs), my = Math.min(...ys);
  P.nodes.forEach(p => { p[0] -= mx; p[1] -= my; });
  return P;
}
function generate(seed, cfg, tries = 400) {
  const R = rng(seed);
  for (let t = 0; t < tries; t++) {
    let P, sol;
    if (cfg.sym) {
      P = genSym(R, cfg); if (!P) continue;
      const s = solve(P, { budget: 200000 }); if (!s) continue;
      sol = s.path;
    } else { const g = genWalk(R, cfg); if (!g) continue; P = g.P; sol = g.sol; }
    if (P.N < (cfg.minN || 4)) continue;
    const xs = P.nodes.map(p => p[0]), ys = P.nodes.map(p => p[1]);
    const bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys);
    if (bw < 10 || bh < 10) continue;
    if (cfg.closed != null) { const odd = P.deg.filter(d => d & 1).length; if (cfg.closed ? odd !== 0 : odd !== 2) continue; }
    decorate(R, P, sol, cfg);
    if (cfg.pots && !P.rules.col) continue;
    if ((cfg.colEdges || 0) > 0 && !P.edges.some(E => E.col)) continue;
    if (cfg.dbl && !P.rules.dbl) continue;
    tidy(P);
    if (!knightClear(P)) continue;
    if (!solve(P, { budget: 200000 })) continue;
    // a quick look first (100 plays) to drop figures clearly outside the band, then the full measure
    if (cfg.D) { const q = metrics(P, seed + t, 100); if (q.D < cfg.D[0] - 1.2 || q.D > cfg.D[1] + 1.2) continue; }
    const M = metrics(P, seed + t);
    if (cfg.D && (M.D < cfg.D[0] || M.D > cfg.D[1])) continue;
    if (cfg.minX != null && M.X < cfg.minX) continue;
    P.M = M;
    return P;
  }
  return null;
}

// a knight's-move line (2×1) passes 0.45 of a lattice step from the two lattice points beside its middle: if either is a point
// of the figure, the line reads as running past that point and a finger on it comes within snapping distance — not allowed
function knightClear(P) {
  const at = new Set(P.nodes.map(p => p[0] + ',' + p[1]));
  for (const E of P.edges) {
    if (E.q) continue;
    const A = P.nodes[E.a], B = P.nodes[E.b], dx = (B[0] - A[0]) / 10, dy = (B[1] - A[1]) / 10;
    if (!((Math.abs(dx) === 2 && Math.abs(dy) === 1) || (Math.abs(dx) === 1 && Math.abs(dy) === 2))) continue;
    const sx = Math.sign(dx), sy = Math.sign(dy);
    const pts = Math.abs(dx) === 2 ? [[A[0] + sx * 10, A[1]], [A[0] + sx * 10, A[1] + sy * 10]] : [[A[0], A[1] + sy * 10], [A[0] + sx * 10, A[1] + sy * 10]];
    if (pts.some(q => at.has(q[0] + ',' + q[1]))) return false;
  }
  return true;
}
// ------------------------------------------------------------------ daily (built on the device: same seed → same puzzle)
// GEN_V names this generator; changing the generator changes future dailies only (the date is part of the seed).
const GEN_V = 1;
const DAILY = {
  e: { w: 4, h: 5, len: [11, 15], maxX: 2, D: [2.6, 4.6] },
  m: { w: 5, h: 5, len: [17, 22], dbl: 2, maxX: 4, D: [5.4, 8.2] },
  h: { w: 5, h: 5, len: [16, 21], oneway: 2, dbl: 2, maxX: 4, D: [7.8, 10.8] },
};
function daily(date, tier) {
  const seed = hash('hitofude:' + GEN_V + ':' + date + ':' + tier);
  // symmetric figures like the stages: mirror or half-turn by the seed (the hard one always half-turn)
  const cfg = Object.assign({ sym: tier === 'h' || (seed & 1) ? 'r' : 'm' }, DAILY[tier]);
  return generate(seed, cfg, 600);
}

// (2026-12-11 ユーザー「全てのパズルゲームで、ルールを追加した場合はデイリーのふつう〜難しいに取り入れて欲しい（入って無い普通のステージ
// だけの日があってもよい）」) 変わり種の日: shared/dailyvar.js picks the days and the rule (ふつう 3 days a week, むずかしい 4, two days a week
// ordinary for both); the figures come from daily-var.json (tools/gen-daily-var.js: the variant sets' makers, the tier's difficulty).
// A rule added later: a new entry from a future date (the days before keep theirs) and its pools.
const DVAR_PLAN = [{ from: '2026-12-12', m: ['ord', 'mir', 'warp', 'gate', 'str', 'hid'], h: ['ord', 'two', 'warp', 'gate', 'str', 'hid'] }];

const api = { DVAR_PLAN, rng, hash, parse, pack, finish, newState, startAt, canTake, moves, take, undo, remaining, done, clone, other, canLift, lift, strokesLeft, feasibleX, tanAt, straightOn,
  knightClear, feasible, solveFrom, solve, startCandidates, solvableStarts, hint, crossings, segCross, metrics, playouts, generate, genWalk, decorate, daily, DAILY, GEN_V, tooClose };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.HitofudeEngine = api;
})(typeof self !== 'undefined' ? self : this);
