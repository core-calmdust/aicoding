/* さんすうクロス（mathcross） — engine
   Arithmetic crossword: equations "a op b = c" (and, at the top level, "a op b op c = d") run across and down
   a grid and cross at number cells. Fill the blanks so that every equation holds.
   · Numbers are whole numbers 1 or more. Nothing negative, division only when it divides exactly.
   · Two-operator equations use the usual order: × and ÷ before + and −, otherwise left to right
     (every step must stay a whole number 0 or more).
   Layout: a "lattice" — number cells sit at even rows and even columns (node (i, j) = cell (2i, 2j)), operators and "="
   at the odd positions in between, so a horizontal and a vertical equation can only meet at a number cell.
   Generator: answer first (random operators, then values with backtracking), then blanks are taken out one by one
   while the logical solver below still solves the grid. The solver never guesses: it only uses
     depth 1 — an equation with one blank (or one equation alone that pins a cell, e.g. □ + □ = 2),
     depth n — the smallest group of n connected equations whose joint consistency pins a cell.
   Because every deduction is sound, "solved by the solver" means "exactly one answer" — no trial and error is needed.
   Browser: window.MathCrossEngine · Node: module.exports */
(function (root) {
'use strict';

/* ---------- random ---------- */
function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hashStr(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
const rngOf = seed => mulberry32(typeof seed === 'number' ? seed : hashStr(String(seed)));
const pick = (R, a) => a[Math.floor(R() * a.length)];
function shuffle(R, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ---------- arithmetic ---------- */
const ADD = '+', SUB = '-', MUL = '*', DIV = '/';
const hi = o => o === MUL || o === DIV, isMul = hi;
function ap(o, a, b) {   // one step; null when not a whole number ≥ 0
  if (a == null || b == null) return null;
  let r;
  if (o === ADD) r = a + b; else if (o === SUB) r = a - b; else if (o === MUL) r = a * b;
  else { if (b <= 0 || a % b) return null; r = a / b; }
  return r >= 0 && Number.isSafeInteger(r) ? r : null;
}
// left-hand side of an equation: vals = operands (2 or 3), ops (1 or 2)
function lhs(vals, ops) {
  if (ops.length === 1) return ap(ops[0], vals[0], vals[1]);
  if (hi(ops[1]) && !hi(ops[0])) return ap(ops[0], vals[0], ap(ops[1], vals[1], vals[2]));
  return ap(ops[1], ap(ops[0], vals[0], vals[1]), vals[2]);
}
// x in "x o other = res" (xLeft) or "other o x = res"
function inv(o, res, other, xLeft) {
  if (res == null || other == null) return null;
  let x;
  if (o === ADD) x = res - other;
  else if (o === SUB) x = xLeft ? res + other : other - res;
  else if (o === MUL) { if (other === 0 || res % other) return null; x = res / other; }
  else { if (xLeft) x = res * other; else { if (res === 0 || other % res) return null; x = other / res; } }
  return x >= 0 && Number.isSafeInteger(x) ? x : null;
}
// all values of the equation (operands…, result) with one unknown at index k → that value, or null
function solveFor(vals, ops, k) {
  const n = vals.length, last = n - 1;
  let x;
  if (k === last) x = lhs(vals.slice(0, last), ops);
  else if (ops.length === 1) x = inv(ops[0], vals[2], vals[1 - k], k === 0);
  else {
    const [a, b, c] = vals, d = vals[3];
    if (hi(ops[1]) && !hi(ops[0])) {          // a o1 (b o2 c)
      if (k === 0) x = inv(ops[0], d, ap(ops[1], b, c), true);
      else { const R = inv(ops[0], d, a, false); x = k === 1 ? inv(ops[1], R, c, true) : inv(ops[1], R, b, false); }
    } else {                                   // (a o1 b) o2 c
      if (k === 2) x = inv(ops[1], d, ap(ops[0], a, b), false);
      else { const L = inv(ops[1], d, c, true); x = k === 0 ? inv(ops[0], L, b, true) : inv(ops[0], L, a, false); }
    }
  }
  if (x == null || x < 1) return null;
  const t = vals.slice(); t[k] = x;
  return holds(t, ops) ? x : null;
}
const holds = (vals, ops) => { const n = vals.length, r = lhs(vals.slice(0, n - 1), ops); return r != null && r >= 1 && r === vals[n - 1] && vals.every(v => v >= 1); };

/* ---------- shapes ----------
   An equation in lattice units: [i, j, dir ('h' | 'v'), nodes (3 = one operator, 4 = two operators)].
   Same-line equations keep one empty node (three empty cells) between them. */
const H = (i, j, n = 3) => [i, j, 'h', n], V = (i, j, n = 3) => [i, j, 'v', n];
const ring = (i, j, k = 3) => [H(i, j, k), H(i + k - 1, j, k), V(i, j, k), V(i, j + k - 1, k)];
const SHAPES = {
  // id: [equations, tier (0 small … 3 large)]
  bar:      [[H(0, 0)], 0],
  plus:     [[H(1, 0), V(0, 1)], 0],
  ell:      [[H(0, 0), V(0, 0)], 0],
  tee:      [[H(0, 0), V(0, 1)], 0],
  corner:   [[H(2, 0), V(0, 2)], 0],
  ibeam:    [[H(0, 0), V(0, 1), H(2, 0)], 1],
  hbar:     [[V(0, 0), V(0, 2), H(1, 0)], 1],
  cup:      [[V(0, 0), V(0, 2), H(2, 0)], 1],
  zig:      [[H(0, 0), V(0, 2), H(2, 2)], 1],
  ring:     [ring(0, 0), 1],
  stairs:   [[H(0, 0), V(0, 2), H(2, 2), V(2, 4), H(4, 4)], 2],
  ladder:   [[V(0, 0), V(0, 2), H(0, 0), H(1, 0), H(2, 0)], 2],
  window:   [[...ring(0, 0), H(1, 0), V(0, 1)], 2],   // 田
  flag:     [[...ring(0, 0), H(1, 2), V(0, 4)], 2],
  twin:     [[...ring(0, 0), H(1, 2), ...ring(0, 4)], 2],
  tower:    [[...ring(0, 0), V(2, 1), ...ring(4, 0)], 2],
  key:      [[...ring(0, 0), V(2, 1), H(4, 0), V(4, 2)], 2],
  crossWin: [[...ring(2, 2), H(3, 0), H(3, 4), V(0, 3), V(4, 3)], 3],   // 十字窓
  four:     [[...ring(0, 0), ...ring(0, 4), ...ring(4, 0), ...ring(4, 4), H(1, 2), H(5, 2), V(2, 1), V(2, 5)], 3],   // four rings joined
  steps3:   [[...ring(0, 0), H(1, 2), ...ring(0, 4), V(2, 5), ...ring(4, 4)], 3],
  chain4:   [[...ring(0, 0), ...ring(0, 4), ...ring(4, 0), ...ring(4, 4), H(1, 2), V(2, 5), H(5, 2)], 3],   // four rings in a U chain
  snake:    [[...ring(0, 0), H(1, 2), V(0, 4), H(2, 4), V(2, 6), H(4, 4), V(4, 4), H(6, 4)], 3],
  // two operators (7 cells long)
  plus4:    [[H(1, 0, 4), V(0, 1, 4)], 2],
  ell4:     [[H(0, 0, 4), V(0, 0, 4), H(3, 0, 4)], 2],
  ring4:    [ring(0, 0, 4), 3],
  ring4x:   [[...ring(0, 0, 4), V(0, 2), H(2, 0)], 3],
  comb4:    [[H(0, 0, 4), V(0, 1), V(0, 3), H(2, 3)], 2],
  step4:    [[H(0, 0, 4), V(0, 3, 4), H(3, 3), V(0, 0)], 2],
};
const SHAPE_IDS = Object.keys(SHAPES);
// a shape turned or mirrored (s = 0..7: bit 1 swap rows and columns, bit 2 flip rows, bit 4 flip columns). Equations still
// read left to right and top to bottom, so the crossing cells change their roles (2026-12-02, stage variety)
function transformShape(eqs, s) {
  const out = eqs.map(e => {
    const ps = eqNodes(e).map(([i, j]) => { let x = i, y = j; if (s & 1) [x, y] = [y, x]; if (s & 2) x = -x; if (s & 4) y = -y; return [x, y]; });
    const h = ps.every(p => p[0] === ps[0][0]);
    return h ? [ps[0][0], Math.min(...ps.map(p => p[1])), 'h', e[3]] : [Math.min(...ps.map(p => p[0])), ps[0][1], 'v', e[3]];
  });
  return normalize(out);
}

// a random shape grown from one equation (free play "おまかせ"), within maxW × maxH nodes
function growShape(R, opt) {
  const maxW = opt.maxW || 7, maxH = opt.maxH || 7, target = opt.eqs || 6, two = opt.two || 0;
  for (let tries = 0; tries < 200; tries++) {
    const eqs = [];
    const first = R() < .5 ? H(0, 0, R() < two ? 4 : 3) : V(0, 0, R() < two ? 4 : 3);
    eqs.push(first);
    let guard = 0;
    while (eqs.length < target && guard++ < 400) {
      const L = layout(eqs), nodes = [...L.nodeSet].map(k => k.split(',').map(Number));
      const [ni, nj] = pick(R, nodes), n = R() < two ? 4 : 3, dir = R() < .5 ? 'h' : 'v', pos = Math.floor(R() * n);
      const e = dir === 'h' ? H(ni, nj - pos, n) : V(ni - pos, nj, n);
      const cand = eqs.concat([e]);
      if (!validShape(cand)) continue;
      const b = bounds(cand); if (b.w > maxW || b.h > maxH) continue;
      // only equations that add at least one new node and meet the grid at exactly one node (keeps it a tree + some rings)
      eqs.push(e);
    }
    if (eqs.length >= Math.min(target, 3)) return normalize(eqs);
  }
  return SHAPES.ring[0];
}
const eqNodes = e => { const [i, j, d, n] = e, a = []; for (let k = 0; k < n; k++) a.push(d === 'h' ? [i, j + k] : [i + k, j]); return a; };
function bounds(eqs) { let mi = 1e9, mj = 1e9, xi = -1e9, xj = -1e9; for (const e of eqs) for (const [i, j] of eqNodes(e)) { mi = Math.min(mi, i); mj = Math.min(mj, j); xi = Math.max(xi, i); xj = Math.max(xj, j); } return { mi, mj, w: xj - mj + 1, h: xi - mi + 1 }; }
function normalize(eqs) { const b = bounds(eqs); return eqs.map(([i, j, d, n]) => [i - b.mi, j - b.mj, d, n]); }
function validShape(eqs) {
  // same line: keep ≥ 1 empty node (3 empty cells) between; never the same equation twice; every node in ≤ 1 equation per direction
  for (let a = 0; a < eqs.length; a++) for (let b = a + 1; b < eqs.length; b++) {
    const [i1, j1, d1, n1] = eqs[a], [i2, j2, d2, n2] = eqs[b];
    if (d1 !== d2) continue;
    if (d1 === 'h' ? i1 !== i2 : j1 !== j2) continue;
    const s1 = d1 === 'h' ? j1 : i1, s2 = d1 === 'h' ? j2 : i2;
    const lo = s1 < s2 ? [s1, n1] : [s2, n2], hiS = s1 < s2 ? s2 : s1;
    if (hiS < lo[0] + lo[1] + 1) return false;
  }
  // connected
  const L = layout(eqs), seen = new Set([0]), st = [0];
  while (st.length) { const k = st.pop(); for (const m of L.adjEq[k]) if (!seen.has(m)) { seen.add(m); st.push(m); } }
  return seen.size === eqs.length;
}
function layout(eqs) {
  const nodeSet = new Set(), byNode = {};
  eqs.forEach((e, k) => eqNodes(e).forEach(([i, j]) => { const key = i + ',' + j; nodeSet.add(key); (byNode[key] = byNode[key] || []).push(k); }));
  const adjEq = eqs.map(() => new Set());
  for (const key in byNode) for (const a of byNode[key]) for (const b of byNode[key]) if (a !== b) adjEq[a].add(b);
  return { nodeSet, byNode, adjEq };
}

/* ---------- the board model ----------
   build(shape) → { W, H (cells), nodes: [[r, c]], eqs: [{ nodes: [node idx…], cells: [[r, c]…], dir, n }] } */
function build(shape) {
  const b = bounds(shape), idx = {}, nodes = [];
  const eqs = shape.map(e => {
    const ns = eqNodes(e).map(([i, j]) => { const k = (i - b.mi) + ',' + (j - b.mj); if (!(k in idx)) { idx[k] = nodes.length; nodes.push([2 * (i - b.mi), 2 * (j - b.mj)]); } return idx[k]; });
    const [i, j, d, n] = e, cells = [];
    for (let t = 0; t < 2 * n - 1; t++) cells.push(d === 'h' ? [2 * (i - b.mi), 2 * (j - b.mj) + t] : [2 * (i - b.mi) + t, 2 * (j - b.mj)]);
    return { nodes: ns, cells, dir: d, n };
  });
  const eqOf = nodes.map(() => []); eqs.forEach((e, k) => e.nodes.forEach(v => eqOf[v].push(k)));
  return { W: 2 * b.w - 1, H: 2 * b.h - 1, nodes, eqs, eqOf };
}

/* ---------- difficulty ---------- */
const DIFF = {
  // ops: allowed operators; max: largest number anywhere; mul: largest factor in × / divisor in ÷;
  // waves: rounds of the chain at least (fewer open starts score higher); variety: kinds of steps at least;
  // blank: share of number cells left blank [min, max] (v3 2026-12-01: every puzzle is solved by the chain alone)
  easy:   { ops: [ADD, SUB],           w: [5, 4],       max: 20,  mul: 0,  waves: 2, variety: 2, blank: [.30, .55], passes: 4 },
  normal: { ops: [ADD, SUB, MUL],      w: [4, 3, 3],    max: 50,  mul: 9,  waves: 5, variety: 4, blank: [.45, .80], passes: 8, starts: 3, build: 1 },
  hard:   { ops: [ADD, SUB, MUL, DIV], w: [3, 3, 3, 2], max: 99,  mul: 12, waves: 8, variety: 4, blank: [.48, .85], passes: 8, starts: 2, build: 1, pair: 1 },
  order:  { ops: [ADD, SUB, MUL, DIV], w: [3, 3, 3, 2], max: 60,  mul: 9,  waves: 3, variety: 3, blank: [.36, .75], passes: 6 },   // two-operator equations, gentle (chapter 7)
  // 変わり種 (2026-12-02, mathcross/variants.js): × ÷ only; numbers in the hundreds
  muldiv: { ops: [MUL, DIV],           w: [1, 1],       max: 99,  mul: 12, waves: 4, variety: 3, blank: [.40, .80], passes: 8, starts: 3, build: 1 },
  big3:   { ops: [ADD, SUB, MUL],      w: [5, 5, 2],    max: 999, mul: 9,  waves: 4, variety: 3, blank: [.40, .80], passes: 8, starts: 3, build: 1 },
  expert: { ops: [ADD, SUB, MUL, DIV], w: [3, 3, 3, 2], max: 120, mul: 12, waves: 10, variety: 4, blank: [.50, .88], passes: 12, starts: 2, build: 1, pair: 1 },
};
const wpick = (R, a, w) => { let s = 0; for (const x of w) s += x; let r = R() * s; for (let k = 0; k < a.length; k++) { r -= w[k]; if (r < 0) return a[k]; } return a[a.length - 1]; };

/* ---------- answer ---------- */
// plant (v5, pair levels): eq1 = "y × 1 = y" read as "□ × □ = c" (y a crossing cell, the 1 on a cell of eq1 alone) and eq2 =
// "y − k = □" through y with k large: the divisors of c that are at least k leave y = c alone — a prime-number style deduction
function plantSpot(B, R) {
  const c = [];
  B.eqs.forEach((e, k1) => { if (e.n !== 3) return; const y = e.nodes[0], b = e.nodes[1]; if (B.eqOf[b].length !== 1 || B.eqOf[y].length !== 2) return; const k2 = B.eqOf[y].find(k => k !== k1); if (B.eqs[k2].n === 3 && B.eqs[k2].nodes[0] === y) c.push({ k1, k2, y, b }); });
  return c.length ? c[Math.floor(R() * c.length)] : null;
}
function makeAnswer(B, D, R, plant) {
  for (let attempt = 0; attempt < 60; attempt++) {
    const ops = B.eqs.map(e => { const o = []; for (let k = 0; k < e.n - 2; k++) o.push(wpick(R, D.ops, D.w)); return o; });
    if (plant) { ops[plant.k1] = [MUL]; ops[plant.k2] = [SUB]; }
    // an equation must not be "x − x" style trivial: handled by value ranges (results ≥ 1)
    const role = B.nodes.map(() => ({ fac: false }));   // operand of × / ÷ divisor → keep small
    B.eqs.forEach((e, k) => ops[k].forEach((o, t) => { if (o === MUL) { role[e.nodes[t]].fac = true; role[e.nodes[t + 1]].fac = true; } if (o === DIV) role[e.nodes[t + 1]].fac = true; }));
    // order: BFS from a random node
    const order = [], seen = new Set(), start = Math.floor(R() * B.nodes.length), q = [start]; seen.add(start);
    while (q.length) { const v = q.shift(); order.push(v); for (const k of shuffle(R, B.eqOf[v].slice())) for (const u of B.eqs[k].nodes) if (!seen.has(u)) { seen.add(u); q.push(u); } }
    const val = new Array(B.nodes.length).fill(null);
    let budget = 4000;
    const one = plant ? plant.b : -1;
    const okEq = k => { const e = B.eqs[k], vs = e.nodes.map(v => val[v]); if (vs.some(x => x == null)) return true; if (!holds(vs, ops[k])) return false;
      // keep it pleasant: no ×1, ÷1, no "a ÷ a"
      for (let t = 0; t < ops[k].length; t++) { const o = ops[k][t]; if (plant && k === plant.k1) break; if ((o === MUL || o === DIV) && (vs[t] === 1 || vs[t + 1] === 1)) return false; if (o === DIV && vs[t] === vs[t + 1] && e.n === 3) return false; }
      if (e.n === 4) { const lo = hi(ops[k][1]) && !hi(ops[k][0]) ? ap(ops[k][1], vs[1], vs[2]) : ap(ops[k][0], vs[0], vs[1]); if (!(lo >= 1)) return false; }   // no step through 0 (3 − 3 + 7)
      return true; };
    const forced = v => { for (const k of B.eqOf[v]) { const e = B.eqs[k], vs = e.nodes.map(u => val[u]), at = e.nodes.indexOf(v); if (vs.filter((x, t) => t !== at && x == null).length === 0) { return solveFor(vs, ops[k], at); } } return undefined; };
    const dfs = p => {
      if (budget-- <= 0) return false;
      if (p === order.length) return true;
      const v = order[p], f = forced(v);
      let cands;
      if (f !== undefined) { if (f == null || f > D.max || (v === one && f !== 1)) return false; cands = [f]; }
      else if (v === one) cands = [1];
      else if (plant && v === plant.y) { const P = [7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97, 25, 49, 35, 77].filter(x => x <= D.max); cands = shuffle(R, P).slice(0, 8); }
      else if (plant && v === B.eqs[plant.k2].nodes[1] && val[plant.y] != null) { const y = val[plant.y]; let mp = 1; for (let d = 2; d < y; d++) if (y % d === 0) mp = d; cands = []; for (let x = mp + 1; x < y; x++) cands.push(x); shuffle(R, cands); cands = cands.slice(0, 8); if (!cands.length) return false; }
      else {
        const top = role[v].fac ? Math.min(D.mul, D.max) : Math.max(4, Math.round(D.max * (R() < .5 ? .5 : 1)));
        const lo = role[v].fac ? 2 : 1;
        cands = []; for (let x = lo; x <= top; x++) cands.push(x);
        shuffle(R, cands); cands = cands.slice(0, 10);
      }
      for (const x of cands) {
        val[v] = x;
        if (B.eqOf[v].every(okEq) && dfs(p + 1)) return true;
      }
      val[v] = null; return false;
    };
    if (dfs(0) && val.every(x => x != null && x >= 1 && x <= D.max)) return { ops, val };
  }
  return null;
}

/* ---------- logical solver ----------
   dom: null = "any whole number ≥ 1", or a sorted array of the values still possible */
const ENUM_LIMIT = 30000;
const range = (a, b) => { const r = []; for (let x = a; x <= b; x++) r.push(x); return r; };
const divisorsOf = set => { const s = new Set(); for (const c of set) for (let d = 1; d * d <= c; d++) if (c % d === 0) { s.add(d); s.add(c / d); } return [...s].sort((a, b) => a - b); };
const inter = (a, b) => a == null ? b : b == null ? a : a.filter(x => b.includes(x));
const sameDom = (a, b) => a === b || (a && b && a.length === b.length && a.every((x, i) => x === b[i]));
// revise one equation: returns false on contradiction; doms is a Map var → dom; changed: Set of vars that narrowed
function revise(B, ops, k, doms, changed) {
  const e = B.eqs[k], vs = e.nodes, o = ops[k], n = vs.length;
  const D = vs.map(v => doms.get(v));
  const unk = []; for (let t = 0; t < n; t++) if (!(D[t] && D[t].length === 1)) unk.push(t);
  if (!unk.length) { return holds(D.map(d => d[0]), o); }
  const set = (t, nd) => { nd = nd.slice().sort((a, b) => a - b); if (!nd.length) return false; if (!sameDom(D[t], nd)) { doms.set(vs[t], nd); D[t] = nd; changed.add(vs[t]); } return true; };
  const tops = unk.filter(t => D[t] == null);
  // bounds when two or more cells are still "anything"
  if (tops.length >= 2) {
    if (n === 3) {
      const [A, Bd, C] = D, mx = a => a[a.length - 1];
      if (o[0] === ADD && C) { const r = range(1, mx(C) - 1); if (!set(0, inter(A, r)) || !set(1, inter(Bd, r))) return false; }
      else if (o[0] === SUB && A) { const r = range(1, mx(A) - 1); if (!set(1, inter(Bd, r)) || !set(2, inter(C, r))) return false; }
      else if (o[0] === MUL && C) { const r = divisorsOf(C); if (!set(0, inter(A, r)) || !set(1, inter(Bd, r))) return false; }
      else if (o[0] === DIV && A) { const r = divisorsOf(A); if (!set(1, inter(Bd, r)) || !set(2, inter(C, r))) return false; }
      else return true;
    } else {
      if (D[3] && o.every(x => x === ADD || x === MUL)) { const r = range(1, D[3][D[3].length - 1]); for (let t = 0; t < 3; t++) if (!set(t, inter(D[t], r))) return false; }
      else return true;
    }
    if (unk.filter(t => D[t] == null).length >= 2) return true;
  }
  // enumerate all but one (the open one, or the largest), solve for that one
  let tgt = unk.find(t => D[t] == null);
  if (tgt == null) tgt = unk.reduce((a, t) => D[t].length > D[a].length ? t : a, unk[0]);
  const others = []; for (let t = 0; t < n; t++) if (t !== tgt) others.push(t);
  let prod = 1; for (const t of others) prod *= D[t] ? D[t].length : Infinity;
  if (prod > ENUM_LIMIT) return true;
  const sup = vs.map(() => new Set()), cur = new Array(n), tset = D[tgt] ? new Set(D[tgt]) : null;
  const rec = p => {
    if (p === others.length) { const x = solveFor(cur, o, tgt); if (x != null && (!tset || tset.has(x))) { cur[tgt] = x; for (let t = 0; t < n; t++) sup[t].add(cur[t]); cur[tgt] = undefined; } return; }
    const t = others[p]; for (const x of D[t]) { cur[t] = x; rec(p + 1); }
  };
  rec(0);
  for (let t = 0; t < n; t++) if (!set(t, [...sup[t]])) return false;
  return true;
}
// arc consistency over a set of equations, starting from the known values
function ac(B, ops, eqList, val) {
  const doms = new Map();
  for (const k of eqList) for (const v of B.eqs[k].nodes) if (!doms.has(v)) doms.set(v, val[v] != null ? [val[v]] : null);
  let queue = eqList.slice(), inQ = new Set(queue), guard = 0;
  while (queue.length && guard++ < 5000) {
    const k = queue.shift(); inQ.delete(k);
    const ch = new Set();
    if (!revise(B, ops, k, doms, ch)) return null;
    for (const v of ch) for (const m of B.eqOf[v]) if (m !== k && eqList.includes(m) && !inQ.has(m)) { queue.push(m); inQ.add(m); }
  }
  return doms;
}
/* solve(B, ops, given[]) → { solved, val, steps: [{ v, x, depth, eqs }], maxDepth, stuck }
   given: array of numbers or null. opts.maxDepth: give up when a deeper deduction would be needed. */
function solve(B, ops, given, opts) {
  opts = opts || {};
  const maxDepth = opts.maxDepth || 99, val = given.slice(), steps = [];
  let mx = 0, stuck = 0, sumDepth = 0;
  const unknownIn = k => B.eqs[k].nodes.filter(v => val[v] == null);
  for (let guard = 0; guard < 500; guard++) {
    // depth 1: an equation with a single blank
    let moved = true;
    while (moved) {
      moved = false;
      for (let k = 0; k < B.eqs.length; k++) {
        const u = unknownIn(k); if (u.length !== 1) continue;
        const e = B.eqs[k], at = e.nodes.indexOf(u[0]), x = solveFor(e.nodes.map(v => val[v]), ops[k], at);
        if (x == null) return { solved: false, contradiction: true, val, steps, maxDepth: mx, stuck };
        val[u[0]] = x; steps.push({ v: u[0], x, depth: 1, eqs: [k], kinds: [at === e.nodes.length - 1 ? 'calc' : ops[k].some(isMul) ? 'backMul' : 'backAdd'] }); mx = Math.max(mx, 1); moved = true;
      }
    }
    const open = []; for (let v = 0; v < val.length; v++) if (val[v] == null) open.push(v);
    if (!open.length) return { solved: true, val, steps, maxDepth: mx, stuck, sumDepth };
    // the smallest group of connected equations that pins one blank
    const cache = new Map();
    let best = null;
    for (let r = 1; r <= B.eqs.length && !best; r++) {
      let grew = false;
      for (const v of open) {
        // equations within r hops of v (through blank cells)
        let set = new Set(B.eqOf[v]);
        for (let h = 1; h < r; h++) { const add = []; for (const k of set) for (const u of unknownIn(k)) for (const m of B.eqOf[u]) if (!set.has(m)) add.push(m); add.forEach(m => set.add(m)); }
        const list = [...set].sort((a, b) => a - b); if (list.length > maxDepth) continue;
        if (r > 1 && list.length > (best ? best.eqs.length : 1e9)) continue;
        grew = true;
        const key = list.join(',');
        let doms = cache.get(key); if (doms === undefined) { doms = ac(B, ops, list, val); cache.set(key, doms); }
        if (doms === null) return { solved: false, contradiction: true, val, steps, maxDepth: mx, stuck };
        const d = doms.get(v);
        if (d && d.length === 1 && (!best || list.length < best.eqs.length)) best = { v, x: d[0], eqs: list };
      }
      if (!grew) break;
    }
    if (!best) return { solved: false, val, steps, maxDepth: mx, stuck };
    const dp = best.eqs.length, kinds = new Set();
    // what kind of reasoning the step is (claude/mathcross-spec.md「推理の種類」): narrowing a × / ÷ equation to its factors,
    // bounding a + / − equation, a crossing cell pinned by its two equations, a longer chain / elimination over 3+ equations
    for (const k of best.eqs) if (unknownIn(k).length >= 2) kinds.add(ops[k].some(isMul) ? 'cand' : 'range');
    if (dp === 2 && best.eqs.every(k => B.eqs[k].nodes.includes(best.v))) kinds.add('cross');
    if (dp >= 3) kinds.add('elim');
    val[best.v] = best.x;
    steps.push({ v: best.v, x: best.x, depth: dp, eqs: best.eqs, kinds: [...kinds] }); mx = Math.max(mx, dp); sumDepth += dp;
    if (dp >= 2) stuck++;
  }
  return { solved: false, val, steps, maxDepth: mx, stuck };
}

// the kinds of reasoning a solve needed (no plain calculation): backAdd backMul cand range cross elim
const KINDS = ['calcAdd', 'calcMul', 'backAdd', 'backMul', 'cross', 'order', 'pair'];
const varietyOf = s => { const k = new Set(); s.steps.forEach(st => (st.kinds || []).forEach(x => { k.add(x); })); return k; };

/* one chain step is proved to have exactly one answer over 0, 1, 2, … (v4 2026-12-01):
   walk from the unknown up to the "=" — every operation on that path must be one-to-one in the unknown:
   + and − always; × needs the other factor ≠ 0; ÷ with the unknown as the dividend needs the divisor ≠ 0;
   ÷ with the unknown as the divisor needs the dividend ≠ 0 and the quotient ≠ 0 (0 ÷ x = 0 holds for every x).
   The unknown as the result of the left side is always unique. Returns '' when proved, otherwise the reason. */
function stepProof(vals, ops, at) {
  const n = vals.length;
  if (at === n - 1) return '';
  const res = vals[n - 1];
  const chk = (o, side, other, out) => {   // the unknown part is on `side` ('L' | 'R') of operation o; other = the other operand's value
    if (o === MUL && !(other > 0)) return '× by 0';
    if (o === DIV && side === 'L' && !(other > 0)) return '÷ by 0';
    if (o === DIV && side === 'R' && (!(other > 0) || !(out > 0))) return '0 ÷ x';
    return '';
  };
  if (ops.length === 1) return chk(ops[0], at === 0 ? 'L' : 'R', vals[1 - at], res);
  const [a, b, c] = vals;
  if (hi(ops[1]) && !hi(ops[0])) {          // a o1 (b o2 c) = d
    const R = at === 0 ? null : inv(ops[0], res, a, false);
    if (at === 0) return chk(ops[0], 'L', ap(ops[1], b, c), res);
    return chk(ops[0], 'R', a, res) || chk(ops[1], at === 1 ? 'L' : 'R', at === 1 ? c : b, R);
  }
  const L = at === 2 ? null : inv(ops[1], res, c, true);   // (a o1 b) o2 c = d
  if (at === 2) return chk(ops[1], 'R', ap(ops[0], a, b), res);
  return chk(ops[1], 'L', c, res) || chk(ops[0], at === 0 ? 'L' : 'R', at === 0 ? b : a, L);
}
// empirical second proof for one step: count x in 0..cap that satisfy the single equation (must be exactly 1)
function stepCount(vals, ops, at, cap) { let n = 0; const t = vals.slice(); for (let x = 0; x <= cap && n < 2; x++) { t[at] = x; if (holdsZ(t, ops)) n++; } return n; }

/* v5 (2026-12-01, HARD / EXPERT only): the pair step — two one-operator equations crossing at a cell y, each with two
   unknowns, fix y together. For an equation the set of values y can take (over 0, 1, 2, …, the other unknown free) is worked out
   exactly: it is finite only for  ? + ? = c,  a − ? = ?,  ? × ? = c (c ≥ 1),  a ÷ ? = ? (a ≥ 1)  (bounded by c or a, or the divisors);
   otherwise it is tested value by value. y is fixed when the finite set of one equation has exactly one value the other allows. */
const divisorsList = n => { const a = []; for (let d = 1; d <= n; d++) if (n % d === 0) a.push(d); return a; };
function canY(vals, o, ay, aw, y) {
  const t = vals.slice(); t[ay] = y; let w;
  if (aw === 2) w = ap(o, t[0], t[1]); else w = inv(o, t[2], t[1 - aw], aw === 0);
  if (w == null || w < 0) return false; t[aw] = w; return holdsZ(t, [o]);
}
function ySet(vals, o, ay, aw) {   // exact finite set of y, or null (infinite)
  const K = [0, 1, 2].find(i => i !== ay && i !== aw), kv = vals[K];
  let fin = null;
  if (o === ADD && K === 2) fin = range(0, kv);
  else if (o === SUB && K === 0) fin = range(0, kv);
  else if (o === MUL && K === 2 && kv > 0) fin = divisorsList(kv);
  else if (o === DIV && K === 0 && kv > 0) fin = divisorsList(kv);
  return fin ? fin.filter(y => canY(vals, o, ay, aw, y)) : null;
}
function pairStep(B, ops, val) {
  for (let v = 0; v < val.length; v++) {
    if (val[v] != null || B.eqOf[v].length !== 2) continue;
    const [k1, k2] = B.eqOf[v], E1 = B.eqs[k1], E2 = B.eqs[k2];
    if (E1.n !== 3 || E2.n !== 3) continue;
    const u1 = E1.nodes.filter(u => val[u] == null), u2 = E2.nodes.filter(u => val[u] == null);
    if (u1.length !== 2 || u2.length !== 2) continue;
    const v1 = E1.nodes.map(u => val[u]), v2 = E2.nodes.map(u => val[u]);
    const a1 = E1.nodes.indexOf(v), w1 = E1.nodes.indexOf(u1.find(u => u !== v)), a2 = E2.nodes.indexOf(v), w2 = E2.nodes.indexOf(u2.find(u => u !== v));
    const S1 = ySet(v1, ops[k1][0], a1, w1), S2 = ySet(v2, ops[k2][0], a2, w2);
    if (!S1 && !S2) continue;
    let cand = S1 && S2 ? S1.filter(y => S2.includes(y)) : S1 ? S1.filter(y => canY(v2, ops[k2][0], a2, w2, y)) : S2.filter(y => canY(v1, ops[k1][0], a1, w1, y));
    if (cand.length === 1 && cand[0] >= 1) return { v, x: cand[0], eqs: [k1, k2], pv: [v1, v2], pa: [[a1, w1], [a2, w2]], bound: Math.max(S1 ? Math.max(0, ...S1) : 0, S2 ? Math.max(0, ...S2) : 0) };
  }
  return null;
}

/* ---------- the chain solver (2026-12-01 v3, the rule the puzzles are made by) ----------
   Answers are judged over every whole number 0 or more, with no upper limit and no help from the tiles.
   A blank is fixed only by an equation in which it is the one unknown left: its value then follows by one inverse step,
   which has exactly one solution (all known numbers are 1 or more). A puzzle is accepted only if this chain fills every
   blank — so it has exactly one answer, and each blank can be found in turn without guessing or holding two unknowns at once.
   waves: rounds of the chain (all equations solvable at the same time are one round); starts: equations open at the start;
   kinds: calcAdd / calcMul (working out the right-hand side), backAdd / backMul (working back to an operand),
   cross (an equation opened by a number found across the crossing), order (a two-operator equation). */
function chain(B, ops, given, opts) {
  const usePair = !!(opts && opts.pair); let pairs = 0;
  const val = given.slice(), steps = [], from = val.map(x => x != null ? 'g' : null);
  let waves = 0, starts = 0, readySum = 0;
  for (;;) {
    const ready = [];
    for (let k = 0; k < B.eqs.length; k++) { const u = B.eqs[k].nodes.filter(v => val[v] == null); if (u.length === 1) ready.push([k, u[0]]); }
    if (!ready.length) {
      const ps = usePair ? pairStep(B, ops, val) : null;
      if (!ps) break;
      waves++; pairs++; val[ps.v] = ps.x; from[ps.v] = 'p';
      steps.push({ v: ps.v, x: ps.x, depth: 2, eqs: ps.eqs, kinds: ['pair'], wave: waves, pair: ps });
      continue;
    }
    waves++; readySum += ready.length; if (waves === 1) starts = ready.length;
    const now = [];
    for (const [k, v] of ready) {
      if (val[v] != null) continue;
      const e = B.eqs[k], at = e.nodes.indexOf(v), vs = e.nodes.map(u => val[u]), x = solveFor(vs, ops[k], at);
      if (x == null) return { solved: false, contradiction: true, val, steps, waves, starts };
      if (stepProof(vs, ops[k], at)) continue;   // not provably one answer: this equation does not fix the cell
      const kinds = [];
      if (e.n === 4) kinds.push('order');
      else if (at === 2) kinds.push(isMul(ops[k][0]) ? 'calcMul' : 'calcAdd'); else kinds.push(isMul(ops[k][0]) ? 'backMul' : 'backAdd');
      if (e.nodes.some(u => u !== v && from[u] != null && from[u] !== 'g' && from[u] !== 'p' && B.eqs[from[u]].dir !== e.dir)) kinds.push('cross');
      now.push([v, x, k]); steps.push({ v, x, depth: 1, eqs: [k], kinds, wave: waves, vs, at });
    }
    for (const [v, x, k] of now) { val[v] = x; from[v] = k; }
  }
  const solved = val.every(x => x != null) && B.eqs.every((e, k) => holds(e.nodes.map(v => val[v]), ops[k]));
  return { solved, val, steps, waves, starts, pairs, width: waves ? readySum / waves : 0 };
}
const holdsZ = (vals, ops) => { const n = vals.length, r = lhs(vals.slice(0, n - 1), ops); return r != null && r === vals[n - 1] && vals.every(v => v >= 0); };

// v4: build the givens up from nothing so the chain has few entry points ("where do I start?" becomes part of the puzzle):
// start from one equation with one blank, then add the given that lets the chain run furthest while opening the fewest new
// starting equations; finally drop every given the chain does not need.
function buildUp(B, ops, val, R, co) {
  const N = val.length, given = val.map(() => null);
  const e0 = B.eqs[Math.floor(R() * B.eqs.length)], skip = e0.nodes[Math.floor(R() * e0.nodes.length)];
  e0.nodes.forEach(v => { if (v !== skip) given[v] = val[v]; });
  for (let guard = 0; guard < N; guard++) {
    const s = chain(B, ops, given, co); if (s.solved) break;
    const open = []; for (let v = 0; v < N; v++) if (s.val[v] == null) open.push(v);
    let best = null;
    for (const v of shuffle(R, open).slice(0, 14)) {
      given[v] = val[v]; const t = chain(B, ops, given, co); given[v] = null;
      const got = t.val.filter(x => x != null).length, sc = got - t.starts * 2.5 + R() * .6;
      if (!best || sc > best.sc) best = { v, sc };
    }
    if (!best) break; given[best.v] = val[best.v];
  }
  for (const v of shuffle(R, range(0, N - 1))) { if (given[v] == null) continue; const keep = given[v], s0 = chain(B, ops, given, co).starts; given[v] = null; const t = chain(B, ops, given, co); if (!t.solved || t.starts > s0) given[v] = keep; }
  return given;
}
/* ---------- puzzle ----------
   generate({ diff, shape (id or equation list), seed }) → puzzle object (see pack()) */
function shapeFor(id, R, diff, size) {
  if (Array.isArray(id)) return id;
  if (id && SHAPES[id]) return SHAPES[id][0];
  const two = diff === 'expert' || diff === 'order' ? .5 : 0;
  // size (free play, 2026-12-02): s = 3-4 equations within 5 × 5 points, m = 5-6 within 6 × 6, l = 7-9 within 7 × 7
  const Z = { s: [3, 2, 5], m: [5, 2, 6], l: [7, 3, 7] }[size];
  if (Z) return growShape(R, { maxW: Z[2], maxH: Z[2], eqs: Z[0] + Math.floor(R() * Z[1]), two });
  return growShape(R, { maxW: 7, maxH: 7, eqs: 4 + Math.floor(R() * 5), two });
}
function generate(o) {
  const t0 = Date.now(), diff = o.diff || 'easy', D = o.tune ? Object.assign({}, DIFF[diff], o.tune) : DIFF[diff], CO = { pair: !!D.pair }, R = rngOf(o.seed != null ? o.seed : Math.floor(Math.random() * 2 ** 31));
  let bestP = null;
  for (let round = 0; round < (o.rounds || 40); round++) {
    const shape = shapeFor(o.shape, R, diff, o.size);
    if (!validShape(shape)) throw new Error('bad shape ' + o.shape);
    const B = build(shape);
    if (diff !== 'expert' && diff !== 'order' && B.eqs.some(e => e.n === 4)) continue;
    const plant = D.pair ? plantSpot(B, R) : null;
    const ans = makeAnswer(B, D, R, plant); if (!ans) continue;
    // take blanks out (several orders; the longest chain that meets the targets is kept)
    for (let pass = 0; pass < (D.passes || 4); pass++) {
      let given, order = shuffle(R, range(0, B.nodes.length - 1));
      if (D.build && pass % 2 === 0) given = buildUp(B, ans.ops, ans.val, R, CO);
      else { given = ans.val.slice(); for (const v of order) { const keep = given[v]; given[v] = null; if (!chain(B, ans.ops, given, CO).solved) given[v] = keep; } }
      let s = chain(B, ans.ops, given, CO);
      if (!s.solved) continue;
      const bl = order.filter(v => given[v] == null);
      while (bl.length && given.filter(x => x == null).length / B.nodes.length > D.blank[1]) { const v = bl.pop(); given[v] = ans.val[v]; }
      s = chain(B, ans.ops, given, CO);
      const share = given.filter(x => x == null).length / B.nodes.length, vari = s.solved ? varietyOf(s).size : 0;
      const ok = s.solved && s.waves >= D.waves && share >= D.blank[0] && vari >= D.variety && s.starts <= (D.starts || 99) + (B.eqs.length >= 16 ? 1 : 0) && (!D.pair || s.pairs >= 1);
      const score = (ok ? 1e6 : 0) + Math.min(s.pairs || 0, 3) * 150 + s.waves * 100 + vari * 30 - s.starts * 60 + share * 10;
      if (!bestP || score > bestP.score) bestP = { score, ok, shape, B, ops: ans.ops, val: ans.val, given: given.slice(), s };
    }
    if (bestP && bestP.ok) break;
  }
  if (!bestP) return null;
  return pack(bestP, diff, Date.now() - t0, o);
}
function pack(p, diff, ms, o) {
  const { B } = p;
  return {
    v: 1, diff, shape: p.shape, W: B.W, H: B.H,
    ops: p.ops, ans: p.val, given: p.given,
    tiles: p.given.map((x, v) => x == null ? p.val[v] : null).filter(x => x != null).sort((a, b) => a - b),
    meta: { waves: p.s.waves, starts: p.s.starts, pairs: p.s.pairs || 0, width: +(p.s.width || 0).toFixed(2), depth: 1, stuck: 0, work: p.s.waves, variety: p.s.solved ? varietyOf(p.s).size : 0, kinds: p.s.solved ? [...varietyOf(p.s)].join(' ') : '', blanks: p.given.filter(x => x == null).length, nodes: B.nodes.length, eqs: B.eqs.length, ok: p.ok, ms, shapeId: typeof o.shape === 'string' ? o.shape : 'random' },
  };
}
// compact string form (daily / stages files): shape|ops|ans|givenmask|diff
function encode(P) {
  const sh = P.shape.map(([i, j, d, n]) => i.toString(36) + j.toString(36) + d + n).join('.');
  const ops = P.ops.map(o => o.join('')).join('.');
  return [sh, ops, P.ans.join(','), P.given.map(x => x == null ? '0' : '1').join(''), P.diff, P.meta.waves || 0, P.meta.starts || 0].join('|');
}
function decode(s) {
  const [sh, ops, ans, mask, diff, depth, stuck] = s.split('|');
  const shape = sh.split('.').map(t => [parseInt(t[0], 36), parseInt(t[1], 36), t[2], +t[3]]);
  const B = build(shape), A = ans.split(',').map(Number), O = ops.split('.').map(t => t.split(''));
  const given = A.map((x, i) => mask[i] === '1' ? x : null);
  return { v: 1, diff, shape, W: B.W, H: B.H, ops: O, ans: A, given, tiles: given.map((x, v) => x == null ? A[v] : null).filter(x => x != null).sort((a, b) => a - b), meta: { depth: 1, stuck: 0, waves: +depth, blanks: given.filter(x => x == null).length, nodes: B.nodes.length, eqs: B.eqs.length } };
}
// the board model of a puzzle (cached on the object)
const model = P => P._B || Object.defineProperty(P, '_B', { value: build(P.shape), enumerable: false })._B;
// a hint for the player's current entries: { v, x, eqs, depth } (the next logical step), or a wrong cell first
function hint(P, cur) {
  const B = model(P);
  for (let v = 0; v < cur.length; v++) if (cur[v] != null && P.given[v] == null && cur[v] !== P.ans[v]) return { wrong: v };
  const g = P.given.map((x, v) => x != null ? x : cur[v] != null ? cur[v] : null);
  const s = chain(B, P.ops, g, coOf(P));
  const st = s.steps[0];
  return st ? { v: st.v, x: st.x, eqs: st.eqs, depth: st.depth, pair: !!st.pair } : null;
}
// check a full or partial entry list: per equation, true (holds) / false (filled and wrong) / null (not filled)
function eqState(P, cur) {
  const B = model(P);
  return B.eqs.map((e, k) => { const vs = e.nodes.map(v => P.given[v] != null ? P.given[v] : cur[v]); if (vs.some(x => x == null)) return null; return holds(vs, P.ops[k]); });
}
// brute-force cross-check (tests): count answers with every blank in 0..cap (stops at 2). strict: plain enumeration in a fixed
// order with no shortcut (independent of the chain solver; small puzzles); otherwise a cell is forced when it is the last unknown
// of an equation and the free cells are enumerated over 0..cap.
function countBrute(P, cap, strict, budget) {
  const B = model(P), val = P.given.slice(), open = []; for (let v = 0; v < val.length; v++) if (val[v] == null) open.push(v);
  let n = 0, left = budget || Infinity;
  const okAt = v => B.eqOf[v].every(k => { const e = B.eqs[k], vs = e.nodes.map(u => val[u]); return vs.some(x => x == null) || holdsZ(vs, P.ops[k]); });
  const rec = () => {
    if (n >= 2 || --left < 0) return;
    let v = -1;
    for (const u of open) if (val[u] == null) {
      if (!strict) for (const k of B.eqOf[u]) { const e = B.eqs[k], vs = e.nodes.map(w => val[w]); if (vs.filter(x => x == null).length === 1) { v = u; break; } }
      if (v >= 0) break;
    }
    if (v < 0) { let best = 1e9; for (const u of open) if (val[u] == null) { const c = B.eqOf[u].reduce((a, k) => a + B.eqs[k].nodes.filter(w => val[w] == null).length, 0); if (c < best) { best = c; v = u; } } if (v < 0) { n++; return; } }
    for (let x = 0; x <= cap; x++) { val[v] = x; if (okAt(v)) rec(); if (n >= 2) break; }
    val[v] = null;
  };
  rec();
  return left < 0 && n < 2 ? -1 : n;   // -1: gave up (budget)
}
const coOf = P => ({ pair: !!(DIFF[P.diff] && DIFF[P.diff].pair) });
// a pair step checked by plain enumeration: the y in 0..cap for which some w1, w2 in 0..cap satisfy both equations (must be 1)
function pairCount(ps, ops, cap) {
  const [k1, k2] = ps.eqs, [a1, w1] = ps.pa[0], [a2, w2] = ps.pa[1]; let n = 0;
  const ok = (vals, o, ay, aw, y) => { const t = vals.slice(); t[ay] = y; for (let w = 0; w <= cap; w++) { t[aw] = w; if (holdsZ(t, [o])) return true; } return false; };
  for (let y = 0; y <= cap && n < 2; y++) if (ok(ps.pv[0], ops[k1][0], a1, w1, y) && ok(ps.pv[1], ops[k2][0], a2, w2, y)) n++;
  return n;
}
// every step of the chain proved (operation rules) and counted (0..cap): returns the number of steps that fail either
function proveAll(P, cap) {
  const s = chain(model(P), P.ops, P.given, coOf(P)); let bad = 0;
  if (!s.solved) return -1;
  for (const st of s.steps) {
    if (st.pair) { if (pairCount(st.pair, P.ops, cap) !== 1 || st.pair.bound > cap) bad++; continue; }
    const o = P.ops[st.eqs[0]]; if (stepProof(st.vs, o, st.at) || stepCount(st.vs, o, st.at, cap) !== 1) bad++;
  }
  return bad;
}
// symbolic check: no unknown keeps a degree of freedom — every blank is the last unknown of some equation at some point of the chain
const freeCells = P => { const s = chain(model(P), P.ops, P.given, coOf(P)); return s.val.map((x, v) => x == null ? v : -1).filter(v => v >= 0); };

// the target time (ms) for ★3: a focused player's time, built from the chain a person follows (claude/mathcross-spec.md 「目標タイム」).
// each step: think by its kind (+1s for a 2-digit answer, +1.5s more for 3 digits) + typing; each round: finding the next equation
// (1s + 0.12s per equation on the board); blanks the chain cannot reach (a variant's own rule) 10s; blank operators 6s; 4s to read.
const THINK = { calcAdd: 2, calcMul: 3, backAdd: 3, backMul: 4, order: 6, pair: 20 };
function targetTime(P) {
  const s = chain(model(P), P.ops, P.given, coOf(P)), eqs = model(P).eqs.length;
  let T = 4, left = P.given.filter(x => x == null).length;
  for (const st of s.steps) { const k = st.kinds.find(x => THINK[x]) || 'calcAdd', d = String(st.x).length; T += THINK[k] + (st.x >= 10 ? 1 : 0) + (st.x >= 100 ? 1.5 : 0) + 1 + 0.3 * (d - 1); left--; }
  T += s.waves * (1 + 0.12 * eqs) + Math.max(0, left) * 10 + (P.opb ? P.opb.length * 6 : 0);
  return Math.max(20, Math.ceil(T / 5) * 5) * 1000;
}

const OPS_TXT = { '+': '+', '-': '−', '*': '×', '/': '÷' };
const api = { targetTime, transformShape, normalize, bounds, eqNodes, KINDS, varietyOf, chain, stepProof, stepCount, proveAll, holdsZ, freeCells, mulberry32, hashStr, rngOf, shuffle, ap, lhs, inv, solveFor, holds, SHAPES, SHAPE_IDS, growShape, validShape, build, DIFF, makeAnswer, solve, generate, encode, decode, model, hint, eqState, countBrute, OPS_TXT };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MathCrossEngine = api;
})(typeof window !== 'undefined' ? window : this);
