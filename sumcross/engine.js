/* SumEngine — サムクロス (a cross-sums / "number crossword" puzzle) for the 世界のボドゲ大百科. No DOM: page, worker and node.
   A grid of blocks and white cells. Every row of white cells between blocks (a "run", across or down) has a number on the block
   before it. Put 1–9 in the white cells: each run adds up to its number and uses no digit twice.
   Variant rules (each one line, each read straight from the clues):
     x   かけ算    — the numbers are products, not sums
     mix まぜこぜ  — some numbers (marked ×) are products, the rest sums
     e   偶数マス  — shaded cells hold even digits, plain cells odd ones
     n   不等号    — a < between two neighbours points to the smaller digit
     q   はてな    — some numbers are hidden (?): the run still uses no digit twice
     time         — the ordinary rule against the clock
   Packed form (stages.json / daily): { w, h, a: "row-major: '#' a block, '1'…'9' a white cell's answer",
     p?: [run …] product runs | x?: 1 every run a product, qh?: [run …] hidden numbers, e?: 1 parity shading, iq?: [g*2+dir …]
     (dir 0: the cell and the one to its right, 1: the one below; the sign follows the answer), tm?, d?, q?, k?, tl?, kind? }.
   Runs are numbered across first (row by row), then down (column by column). Everything the generator decides is integer
   arithmetic on a seeded random, so a daily puzzle is the same on every device. */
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

// ------------------------------------------------------------------ digit sets: a 10-bit mask, bit d for the digit d (1…9)
const FULL = 0x3fe, EVEN = (1 << 2) | (1 << 4) | (1 << 6) | (1 << 8), ODD = FULL & ~EVEN;
const PC = new Uint8Array(1024), DSUM = new Uint8Array(1024), DPROD = new Int32Array(1024), LOW = new Int8Array(1024), HIGH = new Int8Array(1024);
for (let m = 0; m < 1024; m++) {
  let c = 0, s = 0, p = 1, lo = 0, hi = 0;
  for (let d = 1; d <= 9; d++) if (m & (1 << d)) { c++; s += d; p *= d; if (!lo) lo = d; hi = d; }
  PC[m] = c; DSUM[m] = s; DPROD[m] = p; LOW[m] = lo; HIGH[m] = hi;
}
const digitsOf = m => { const a = []; for (let d = 1; d <= 9; d++) if (m & (1 << d)) a.push(d); return a; };
const single = m => PC[m] === 1 ? LOW[m] : 0;
// every set of n distinct digits: by size; then by sum and by product
const BY_N = [...Array(10)].map(() => []);
for (let m = 2; m < 1024; m += 2) if (!(m & 1)) BY_N[PC[m]].push(m);
const SUMC = {}, PRODC = {};
for (let n = 1; n <= 9; n++) for (const m of BY_N[n]) {
  const ks = n + ':' + DSUM[m], kp = n + ':' + DPROD[m];
  (SUMC[ks] || (SUMC[ks] = [])).push(m); (PRODC[kp] || (PRODC[kp] = [])).push(m);
}
// the sets a run may use, from its number alone (op 's' sum, 'p' product, 'h' hidden)
function combos(op, n, c) { return op === 'h' ? BY_N[n] : (op === 'p' ? PRODC[n + ':' + c] : SUMC[n + ':' + c]) || []; }

// ------------------------------------------------------------------ puzzle in / out
function parse(J) {
  const W = J.w, H = J.h, A = J.a, at = new Int16Array(W * H).fill(-1), cells = [], ans = [];
  for (let g = 0; g < W * H; g++) if (A[g] !== '#') { at[g] = cells.length; cells.push(g); ans.push(A[g] === '.' ? 0 : +A[g]); }
  const N = cells.length, runs = [], cr = cells.map(() => [-1, -1]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {   // across
    const g = y * W + x; if (at[g] < 0 || (x > 0 && at[g - 1] >= 0)) continue;
    const cs = []; for (let k = x; k < W && at[y * W + k] >= 0; k++) cs.push(at[y * W + k]);
    if (cs.length > 1) { cs.forEach(i => { cr[i][0] = runs.length; }); runs.push({ dir: 0, cells: cs, cg: x > 0 ? g - 1 : -1 }); }
  }
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {   // down
    const g = y * W + x; if (at[g] < 0 || (y > 0 && at[g - W] >= 0)) continue;
    const cs = []; for (let k = y; k < H && at[k * W + x] >= 0; k++) cs.push(at[k * W + x]);
    if (cs.length > 1) { cs.forEach(i => { cr[i][1] = runs.length; }); runs.push({ dir: 1, cells: cs, cg: y > 0 ? g - W : -1 }); }
  }
  const prod = new Set(J.x ? runs.map((_, r) => r) : (J.p || [])), hid = new Set(J.qh || []);
  runs.forEach((R, r) => {
    R.n = R.cells.length; R.op = hid.has(r) ? 'h' : prod.has(r) ? 'p' : 's'; R.px = prod.has(r);
    let s = 0, p = 1; for (const i of R.cells) { s += ans[i]; p *= ans[i]; }
    R.c = J.c && J.c[r] != null ? J.c[r] : (R.op === 'p' ? p : R.op === 's' ? s : 0);
    R.sum = s; R.prod = p; R.sets = combos(R.op, R.n, R.c);
  });
  // the parity shading (variant e): 2 even, 1 odd, 0 none
  const par = new Int8Array(N); if (J.e) for (let i = 0; i < N; i++) par[i] = ans[i] % 2 ? 1 : 2;
  // inequalities: { lo, hi } — the digit in lo is smaller
  const iq = [], iqOf = cells.map(() => []);
  for (const v of (J.iq || [])) { const g = v >> 1, g2 = g + ((v & 1) ? W : 1), a = at[g], b = at[g2]; if (a < 0 || b < 0) continue;
    const k = iq.length; iq.push(ans[a] < ans[b] ? { lo: a, hi: b, g, dir: v & 1 } : { lo: b, hi: a, g, dir: v & 1 }); iqOf[a].push(k); iqOf[b].push(k); }
  const P = { W, H, N, cells, at, ans, runs, R: runs.length, cr, par, iq, iqOf, x: J.x ? 1 : 0, mix: !!(J.p && J.p.length), e: J.e ? 1 : 0,
    tm: J.tm || 0, d: J.d || 0, k: J.k || 0, tl: J.tl || 0, J };
  // the clue blocks: grid index → { a: across run, d: down run }
  P.clue = new Map(); runs.forEach((R, r) => { if (R.cg < 0) return; const o = P.clue.get(R.cg) || { a: -1, d: -1 }; if (R.dir) o.d = r; else o.a = r; P.clue.set(R.cg, o); });
  P.rules = { x: !!J.x, mix: P.mix, e: !!J.e, n: iq.length > 0, q: hid.size > 0 };
  P.init = cells.map((_, i) => par[i] === 2 ? EVEN : par[i] === 1 ? ODD : FULL);
  return P;
}
function pack(P) {
  const J = { w: P.W, h: P.H, a: P.J.a };
  ['x', 'p', 'qh', 'e', 'iq', 'tm', 'd', 'k', 'q', 'tl', 'kind'].forEach(k => { if (P.J[k] != null) J[k] = P.J[k]; });
  return J;
}

// ------------------------------------------------------------------ playing state: a digit and the pencil marks of every cell
function newState(P) { return { v: new Int8Array(P.N), m: new Uint16Array(P.N), hist: [] }; }
function clone(st) { return { v: Int8Array.from(st.v), m: Uint16Array.from(st.m), hist: st.hist.slice() }; }
// one move: [cell, old digit, old marks, …] — a move may change several cells (a digit clears its marks and those it rules out)
function setDigit(P, st, i, d, tidy) {
  if (i < 0 || i >= P.N || d < 0 || d > 9 || (st.v[i] === d && !st.m[i])) return false;
  const h = [[i, st.v[i], st.m[i]]]; st.v[i] = d; st.m[i] = 0;
  if (d && tidy) for (const r of P.cr[i]) if (r >= 0) for (const j of P.runs[r].cells) if (j !== i && !st.v[j] && (st.m[j] & (1 << d))) { h.push([j, 0, st.m[j]]); st.m[j] &= ~(1 << d); }
  st.hist.push(h); return true;
}
function toggleMark(P, st, i, d) { if (i < 0 || st.v[i] || d < 1 || d > 9) return false; st.hist.push([[i, 0, st.m[i]]]); st.m[i] ^= 1 << d; return true; }
function clearCell(P, st, i) { if (i < 0 || (!st.v[i] && !st.m[i])) return false; st.hist.push([[i, st.v[i], st.m[i]]]); st.v[i] = 0; st.m[i] = 0; return true; }
function undo(P, st) { const h = st.hist.pop(); if (!h) return null; for (let k = h.length - 1; k >= 0; k--) { const [i, v, m] = h[k]; st.v[i] = v; st.m[i] = m; } return h; }

// ------------------------------------------------------------------ checking a run, a cell, the board
// a run's state for the page: 'ok' (full and right), 'bad' (a digit twice, too much, or full and wrong), '' (still open)
function runState(P, st, r) {
  const R = P.runs[r]; let s = 0, p = 1, seen = 0, full = true, dup = false;
  for (const i of R.cells) { const d = st.v[i]; if (!d) { full = false; continue; } if (seen & (1 << d)) dup = true; seen |= 1 << d; s += d; p *= d; }
  if (dup) return 'bad';
  if (R.op === 's') { if (s > R.c) return 'bad'; if (full) return s === R.c ? 'ok' : 'bad'; }
  else if (R.op === 'p') { if (R.c % p) return 'bad'; if (full) return p === R.c ? 'ok' : 'bad'; }
  else if (full) return 'ok';
  return '';
}
// the cells that break a rule as they stand (a digit twice in a run, a parity, an inequality)
function clashes(P, st) {
  const bad = new Set();
  P.runs.forEach(R => { const at = {}; for (const i of R.cells) { const d = st.v[i]; if (!d) continue; if (at[d] != null) { bad.add(i); bad.add(at[d]); } else at[d] = i; } });
  if (P.e) for (let i = 0; i < P.N; i++) if (st.v[i] && !(P.init[i] & (1 << st.v[i]))) bad.add(i);
  for (const q of P.iq) if (st.v[q.lo] && st.v[q.hi] && st.v[q.lo] >= st.v[q.hi]) { bad.add(q.lo); bad.add(q.hi); }
  return bad;
}
function done(P, st) {
  for (let i = 0; i < P.N; i++) if (!st.v[i]) return false;
  if (clashes(P, st).size) return false;
  for (let r = 0; r < P.R; r++) if (runState(P, st, r) !== 'ok') return false;
  return true;
}
const filled = (P, st) => { let n = 0; for (let i = 0; i < P.N; i++) if (st.v[i]) n++; return n; };

// ------------------------------------------------------------------ the human solver: candidates, narrowed by five techniques
// 1 のこり1マス (last)  — a digit placed is used up in its runs; a run with one empty cell gets what is missing; a < keeps order
// 2 ひとつだけの組 (unique) — a number that only one set of digits can make (3 in two: 1+2) keeps those digits in its cells
// 3 入る数のはば (range) — what can go in a run at all: the digits of every set that makes the number (15 in two: 6–9)
// 4 組み合わせ (combos)  — every way to fill the run with the candidates its cells still have: what no way uses goes
// 5 もしも (trial)       — put a candidate in and follow 1–4; a contradiction rules it out
const TNAME = ['', 'last', 'unique', 'range', 'combo', 'trial'];
const TL = ['', 'f', 'u', 'r', 'k', 't'];   // the letters of the levels (stages.json L.r)
function initDom(P, st) {
  const D = Uint16Array.from(P.init);
  if (st) for (let i = 0; i < P.N; i++) if (st.v[i]) D[i] = 1 << st.v[i];
  return D;
}
const solvedD = (P, D) => { for (let i = 0; i < P.N; i++) if (PC[D[i]] !== 1) return false; return true; };
// a run: the digits fixed in it, their sum and product, and the cells still open
function runFix(R, D) { let fm = 0, s = 0, p = 1, open = 0, dup = false; for (const i of R.cells) { const d = single(D[i]); if (d) { if (fm & (1 << d)) dup = true; fm |= 1 << d; s += d; p *= d; } else open++; } return { fm, s, p, open, dup }; }
// what the open cells may still make: the sets of `open` digits not yet used that make what is left of the number
function restSets(R, f) {
  if (R.op === 'h') return null;
  if (R.op === 's') { const c = R.c - f.s; return c > 0 ? (SUMC[f.open + ':' + c] || []).filter(m => !(m & f.fm)) : []; }
  if (R.c % f.p) return []; return (PRODC[f.open + ':' + (R.c / f.p)] || []).filter(m => !(m & f.fm));
}
// narrow D[i] to m; log the change (the technique and the run that made it)
function cut(D, i, m, why, r) { const v = D[i] & m; if (v === D[i]) return false; D[i] = v; if (why) why[i] = r; return true; }
// the board breaks a rule (an empty cell, a digit twice, a run that cannot be made, a < turned round)
function broken(P, D) {
  for (let i = 0; i < P.N; i++) if (!D[i]) return true;
  for (const R of P.runs) { const f = runFix(R, D); if (f.dup) return true; if (R.op !== 'h') { const S = f.open ? restSets(R, f) : null; if (f.open ? !S.length : (R.op === 's' ? f.s !== R.c : f.p !== R.c)) return true; } }
  for (const q of P.iq) if (LOW[D[q.lo]] >= HIGH[D[q.hi]]) return true;
  return false;
}
// one sweep of a technique over the board; returns whether anything changed
function pass(P, D, t, why) {
  let ch = false;
  if (t === 1) {
    for (let r = 0; r < P.R; r++) { const R = P.runs[r], f = runFix(R, D); if (f.dup) continue;
      if (f.fm) for (const i of R.cells) if (!single(D[i])) ch = cut(D, i, ~f.fm, why, r) || ch;
      if (f.open === 1 && R.op !== 'h') { const i = R.cells.find(j => !single(D[j])); const v = R.op === 's' ? R.c - f.s : (R.c % f.p ? 0 : R.c / f.p); ch = cut(D, i, v >= 1 && v <= 9 ? 1 << v : 0, why, r) || ch; } }
    for (const q of P.iq) { const a = D[q.lo], b = D[q.hi];
      ch = cut(D, q.lo, (1 << HIGH[b]) - 1, why, -2 - q.lo) || ch;      // lo < the largest hi can be
      ch = cut(D, q.hi, ~((1 << (LOW[a] + 1)) - 1), why, -2 - q.hi) || ch; }   // hi > the smallest lo can be
    return ch;
  }
  if (t === 2 || t === 3) {
    for (let r = 0; r < P.R; r++) { const R = P.runs[r], f = runFix(R, D); if (f.dup || !f.open) continue;
      const S = restSets(R, f); if (!S) continue;
      if (t === 2 && S.length !== 1) continue;
      let u = 0; for (const m of S) u |= m;
      for (const i of R.cells) if (!single(D[i])) ch = cut(D, i, u, why, r) || ch; }
    return ch;
  }
  if (t === 4) {
    const sup = new Uint16Array(9);
    for (let r = 0; r < P.R; r++) { const R = P.runs[r]; if (!gac(R, D, sup)) { for (const i of R.cells) D[i] = 0; return true; }
      R.cells.forEach((i, j) => { ch = cut(D, i, sup[j], why, r) || ch; }); }
    return ch;
  }
  return false;
}
// generalised arc consistency on one run: sup[j] = the digits of cell j that some full filling of the run uses.
// First the sets that can still make the number (they hold every digit already placed, and every cell can take one of them);
// then a walk over the digits used by cells 0…k-1, fin(m) (the rest can be filled) memoised by stamp.
const FIN = new Int8Array(1024), STAMP = new Int32Array(1024), VIA = new Int32Array(1024), LV = new Int32Array(1024); let stampN = 0;
const LA = new Uint16Array(1024), LB = new Uint16Array(1024);
function gac(R, D, sup) {
  const n = R.n, cs = R.cells, my = ++stampN; let un = 0, fm = 0;
  for (const i of cs) { un |= D[i]; if (PC[D[i]] === 1) fm |= D[i]; }
  let U = 0, cnt = 0;
  for (const m of R.sets) { if ((m & fm) !== fm || (m & ~un)) continue; let ok = true; for (const i of cs) if (!(D[i] & m)) { ok = false; break; } if (!ok) continue; U |= m; cnt++; VIA[m] = my; }
  if (!cnt) return false;
  const op = R.op, c = R.c;
  const fin = m => {
    if (STAMP[m] === my) return FIN[m] === 1;
    const k = PC[m]; let r = false;
    if (k === n) r = VIA[m] === my;
    else if (op === 'h' || (op === 's' ? DSUM[m] < c : c % DPROD[m] === 0)) { let free = D[cs[k]] & U & ~m; while (free) { const b = free & -free; free ^= b; if (fin(m | b)) { r = true; break; } } }
    STAMP[m] = my; FIN[m] = r ? 1 : 2; return r;
  };
  sup.fill(0, 0, n);
  if (!fin(0)) return false;
  let A = LA, B = LB, na = 1, nb; A[0] = 0;
  for (let k = 0; k < n; k++) {
    const lv = ++stampN; nb = 0;
    for (let q = 0; q < na; q++) { const m = A[q]; let free = D[cs[k]] & U & ~m; while (free) { const b = free & -free; free ^= b; const mb = m | b; if (fin(mb)) { sup[k] |= b; if (LV[mb] !== lv) { LV[mb] = lv; B[nb++] = mb; } } } }
    const T = A; A = B; B = T; na = nb;
  }
  return true;
}
// the fast fixpoint of 1–4 for the search and the generator: a queue of runs; a run whose cell changed is looked at again.
// Same result as propagate(P, D, 4); returns false on a contradiction.
const SUP = new Uint16Array(9);
function prop(P, D, cells) {
  const inQ = new Uint8Array(P.R), q = [];
  const touch = i => { for (const r of P.cr[i]) if (r >= 0 && !inQ[r]) { inQ[r] = 1; q.push(r); } };
  const ineq = i => {   // the < marks round cell i; true when all hold
    const st = [i];
    while (st.length) { const c = st.pop(); for (const k of P.iqOf[c]) { const e = P.iq[k], a = D[e.lo], b = D[e.hi];
      const na = a & ((1 << HIGH[b]) - 1), nb = b & ~((1 << (LOW[a] + 1)) - 1);
      if (!na || !nb) return false;
      if (na !== a) { D[e.lo] = na; touch(e.lo); st.push(e.lo); }
      if (nb !== b) { D[e.hi] = nb; touch(e.hi); st.push(e.hi); } } }
    return true;
  };
  if (cells) { for (const i of cells) { touch(i); if (P.iq.length && !ineq(i)) return false; } }
  else { for (let r = 0; r < P.R; r++) { inQ[r] = 1; q.push(r); } for (let i = 0; i < P.N; i++) if (P.iqOf[i].length && !ineq(i)) return false; }
  while (q.length) {
    const r = q.pop(); inQ[r] = 0; const R = P.runs[r];
    if (!gac(R, D, SUP)) return false;
    for (let j = 0; j < R.n; j++) { const i = R.cells[j], nv = D[i] & SUP[j]; if (nv === D[i]) continue; if (!nv) return false; D[i] = nv;
      for (const r2 of P.cr[i]) if (r2 >= 0 && r2 !== r && !inQ[r2]) { inQ[r2] = 1; q.push(r2); }
      if (P.iqOf[i].length && !ineq(i)) return false; }
  }
  return true;
}
// follow techniques 1…maxT until nothing changes (no trial); returns the sweeps it took, or -(sweeps+1) on a contradiction
function propagate(P, D, maxT, cap) {
  let n = 0; cap = cap || 1e9;
  for (;;) {
    if (broken(P, D)) return -(n + 1);
    let ch = false; for (let t = 1; t <= Math.min(4, maxT); t++) if (pass(P, D, t)) { ch = true; break; }
    if (!ch) return n; if (++n > cap) return n;
  }
}
// trial: a candidate that leads (by 1–4) to a contradiction goes. The shortest such contradiction first.
function passTrial(P, D, why) {
  let best = null;
  for (let sz = 2; sz <= 3 && !best; sz++) for (let i = 0; i < P.N; i++) { if (PC[D[i]] !== sz) continue;
    for (const d of digitsOf(D[i])) { const E = Uint16Array.from(D); E[i] = 1 << d; if (prop(P, E, [i])) continue;
      const F = Uint16Array.from(D); F[i] = 1 << d; const n = propagate(P, F, 4, 40), dep = n < 0 ? -n : 41;
      if (!best || dep < best.depth) best = { i, d, depth: dep }; } }
  if (!best) return null;
  cut(D, best.i, ~(1 << best.d), why, -1); return best;
}
// the whole human solve: round by round, the easiest technique that moves anything; returns the rounds and what they placed
function solveLogic(P, opt) {
  opt = opt || {}; const maxT = opt.maxT || 5, D = opt.D ? Uint16Array.from(opt.D) : initDom(P, opt.st), rounds = [];
  let guard = 0;
  while (!solvedD(P, D) && guard++ < 2000) {
    if (broken(P, D)) return { ok: false, rounds, D, broken: true };
    const before = Uint16Array.from(D); let used = 0, depth = 0;
    for (let t = 1; t <= Math.min(4, maxT); t++) if (pass(P, D, t)) { used = t; break; }
    if (!used && maxT >= 5) { const tr = passTrial(P, D); if (tr) { used = 5; depth = tr.depth; } }
    if (!used) break;
    const placed = []; for (let i = 0; i < P.N; i++) if (PC[D[i]] === 1 && PC[before[i]] > 1) placed.push(i);
    rounds.push({ t: used, placed, cut: [...D].reduce((a, v, i) => a + PC[before[i]] - PC[v], 0), depth });
  }
  const ok = solvedD(P, D) && !broken(P, D);
  return { ok, rounds, D, maxT: rounds.reduce((a, r) => Math.max(a, r.t), 0) };
}

// ------------------------------------------------------------------ how many solutions (search with 1+4 at every node)
function countSolutions(P, limit, budget, extra) {
  limit = limit || 2; budget = budget || 200000;
  const sols = []; let nodes = 0;
  const go = (D, ch) => {
    if (sols.length >= limit || nodes++ > budget) return;
    if (!prop(P, D, ch)) return;
    let bi = -1, bs = 99; for (let i = 0; i < P.N; i++) { const c = PC[D[i]]; if (c > 1 && c < bs) { bs = c; bi = i; if (c === 2) break; } }
    if (bi < 0) { sols.push(Array.from(D, single)); return; }
    for (const d of digitsOf(D[bi])) { const E = Uint16Array.from(D); E[bi] = 1 << d; go(E, [bi]); if (sols.length >= limit) return; }
  };
  const D0 = extra ? Uint16Array.from(extra) : initDom(P); go(D0, null);
  return { n: sols.length, sols, aborted: nodes > budget };
}
function solve(P) { return P.ans.slice(); }

// ------------------------------------------------------------------ the hint: a wrong digit first; else the next cell a person can read
// { kind: 'wrong', i } | { kind: 'step', i, d, t, r: the run it is read from (-1: trial, -2-i: an inequality), sets: the run's sets }
function hint(P, st) {
  for (let i = 0; i < P.N; i++) if (st.v[i] && st.v[i] !== P.ans[i]) return { kind: 'wrong', i };
  const D = initDom(P, st), why = new Int16Array(P.N).fill(-1);
  // the empty cells in the order a person meets them: the round that fixes them, the easiest technique of that round
  for (let guard = 0; guard < 400; guard++) {
    const before = Uint16Array.from(D); let used = 0;
    for (let t = 1; t <= 4; t++) if (pass(P, D, t, why)) { used = t; break; }
    if (!used) { const tr = passTrial(P, D, why); if (tr) used = 5; }
    if (!used) break;
    let pick = -1;
    for (let i = 0; i < P.N; i++) if (!st.v[i] && PC[D[i]] === 1 && PC[before[i]] > 1) { if (pick < 0 || (P.ans[i] && why[i] >= 0 && why[pick] < 0)) pick = i; }
    if (pick >= 0) { const r = why[pick]; return { kind: 'step', i: pick, d: P.ans[pick], t: used, r, sets: r >= 0 ? combos(P.runs[r].op, P.runs[r].n, P.runs[r].c).map(digitsOf) : null }; }
    if (solvedD(P, D)) break;
  }
  for (let i = 0; i < P.N; i++) if (!st.v[i]) return { kind: 'step', i, d: P.ans[i], t: 0, r: P.cr[i][0] >= 0 ? P.cr[i][0] : P.cr[i][1], sets: null };
  return { kind: 'done' };
}

// ------------------------------------------------------------------ difficulty and interest
// D: the rounds weighted by their technique (a trial by its depth too) and the cells to fill. q (0–100): how good the puzzle is to
// play — few cells readable at the start, a long chain, several techniques, varied numbers and run lengths, the board well used.
const TW = [0, .35, 1, 1.5, 2.6, 5.5];
function metrics(P, L) {
  L = L || solveLogic(P);
  const R = L.rounds; let work = 0, trials = 0, deep = 0;
  R.forEach(r => { work += TW[r.t] * (1 + Math.min(3, r.placed.length) * .15); if (r.t === 5) { trials++; deep = Math.max(deep, r.depth); } });
  const first = R.length ? R[0].placed.length + (R[1] && R[1].t <= 2 ? R[1].placed.length : 0) : 0;
  const D = Math.log2(1 + work) * 1.3 + P.N * .035 + trials * .35 + deep * .08;
  const used = new Set(R.map(r => r.t)), clues = P.runs.filter(x => x.op !== 'h').map(x => x.c);
  const distinct = new Set(clues).size / Math.max(1, clues.length), lens = new Set(P.runs.map(x => x.n)).size;
  const uniq = P.runs.filter(x => x.op !== 'h' && combos(x.op, x.n, x.c).length === 1).length / Math.max(1, P.R);
  const density = P.N / ((P.W - 1) * (P.H - 1));
  let q = 40;
  q += Math.min(22, R.length * .9);
  q += used.size * 4;
  q -= Math.max(0, first - 2) * 2.2;
  q += distinct * 10 + Math.min(4, lens) * 2;
  q -= Math.max(0, uniq - .45) * 30;
  q += Math.min(8, (density - .45) * 40);
  return { D: +D.toFixed(2), q: Math.max(0, Math.min(100, Math.round(q))), first, rounds: R.length, trials, deep, maxT: L.maxT || 0, uniq: +uniq.toFixed(2) };
}

// ------------------------------------------------------------------ the generator: a shape, a filling, the numbers, unique by repair
// shape kinds (the look of a board): sym (half-turn symmetric), mirror (left-right), stairs (the classic diagonal), frame (a hole in
// the middle), free (no symmetry)
function shape(R, cfg) {
  const W = cfg.w, H = cfg.h, kind = cfg.kind || 'sym', inner = (W - 1) * (H - 1);
  const twin = g => { const x = g % W, y = (g / W) | 0; if (kind === 'free') return -1; const a = W - x, b = kind === 'mirror' ? y : H - y; return a >= 1 && b >= 1 && a < W && b < H ? b * W + a : -1; };
  const runLen = (wh, g, dx) => { const x = g % W, y = (g / W) | 0; let a = 0, b = 0;
    if (dx) { while (x - a - 1 >= 1 && wh[g - a - 1]) a++; while (x + b + 1 < W && wh[g + b + 1]) b++; }
    else { while (y - a - 1 >= 1 && wh[g - (a + 1) * W]) a++; while (y + b + 1 < H && wh[g + (b + 1) * W]) b++; }
    return a + b + 1; };
  const valid = wh => {
    let first = -1, n = 0;
    for (let g = 0; g < W * H; g++) if (wh[g]) { n++; if (first < 0) first = g; if (runLen(wh, g, 1) < 2 || runLen(wh, g, 0) < 2) return false; }
    if (!n) return false;
    const seen = new Uint8Array(W * H), q = [first]; seen[first] = 1; let k = 0;
    while (q.length) { const g = q.pop(); k++; for (const h of [g - 1, g + 1, g - W, g + W]) if (h >= 0 && h < W * H && wh[h] && !seen[h] && (Math.abs((h % W) - (g % W)) <= 1)) { seen[h] = 1; q.push(h); } }
    return k === n;
  };
  const longest = wh => { let best = null; for (let g = 0; g < W * H; g++) if (wh[g]) for (const dx of [1, 0]) { const L = runLen(wh, g, dx); if (L > cfg.maxLen && (!best || L > best.L)) best = { g, dx, L }; } return best; };
  for (let tries = 0; tries < 300; tries++) {
    const wh = new Uint8Array(W * H); let nb = 0;
    for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) wh[y * W + x] = 1;
    const put = (g, v) => { const t = twin(g); wh[g] = v; if (t >= 0) wh[t] = v; };
    // the look: the classic staircase leaves two corners empty; the frame a hole in the middle
    if (kind === 'stairs') { const cut = (W + H) * (.22 + R() * .1); for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) if ((W - x) + y < cut || x + (H - y) < cut) wh[y * W + x] = 0; }
    if (kind === 'frame') { const cx = (W / 2) | 0, cy = (H / 2) | 0, rx = W > 8 ? 1 : 0, ry = H > 8 ? 1 : 0; for (let y = cy - ry; y <= cy; y++) for (let x = cx - rx; x <= cx; x++) put(y * W + x, 0); }
    if (!valid(wh) && kind !== 'stairs' && kind !== 'frame') continue;
    // a staircase or a frame may leave single cells: block them
    for (let it = 0; it < 20 && !valid(wh); it++) for (let g = 0; g < W * H; g++) if (wh[g] && (runLen(wh, g, 1) < 2 || runLen(wh, g, 0) < 2)) put(g, 0);
    if (!valid(wh)) continue;
    for (let g = 0; g < W * H; g++) if (!wh[g] && g % W && g >= W) nb++;
    const target = Math.round(inner * (cfg.dens != null ? cfg.dens : .2) * (.85 + R() * .3));
    for (let at = 0; at < 600; at++) {
      const L = longest(wh);
      if (!L && nb >= target) break;
      let g;
      if (L && (nb >= target || R() < .6)) { const ks = [0, L.L - 1]; for (let k = 2; k <= L.L - 3; k++) ks.push(k, k); const k = R.pick(ks); let h = L.g; const step = L.dx ? 1 : W;
        while ((L.dx ? h % W > 1 : h >= 2 * W) && wh[h - step]) h -= step; g = h + k * step; }
      else g = (1 + R.int(H - 1)) * W + 1 + R.int(W - 1);
      if (!wh[g]) continue;
      const t = twin(g); put(g, 0);
      if (valid(wh)) { nb += t >= 0 && t !== g ? 2 : 1; } else put(g, 1);
    }
    if (longest(wh)) continue;
    let n = 0; for (let g = 0; g < W * H; g++) n += wh[g];
    if (n < cfg.n[0] || n > cfg.n[1]) continue;
    return wh;
  }
  return null;
}
// fill the white cells with digits (each run distinct; product runs avoid 1 where it makes too many ways); prefer: the digits the
// last filling had (the repair), and extremes (more numbers with one set) by cfg.ext
function fill(R, P0, cfg, prefer, ban) {
  const N = P0.N, v = new Int8Array(N), order = [...Array(N).keys()];
  // most-crossed cells first, then by position (a steady order keeps the repair local)
  order.sort((a, b) => P0.cells[a] - P0.cells[b]);
  let nodes = 0;
  const can = (i, d) => { for (const r of P0.cr[i]) { if (r < 0) continue; for (const j of P0.runs[r].cells) if (j !== i && v[j] === d) return false; } return !(ban && ban[i] === d); };
  const go = k => {
    if (k === N) return true; if (nodes++ > 20000) return false;
    const i = order[k]; let ds = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    for (let a = 8; a > 0; a--) { const b = R.int(a + 1); [ds[a], ds[b]] = [ds[b], ds[a]]; }
    if (cfg.ext && R() < cfg.ext) ds.sort((a, b) => Math.abs(b - 5) - Math.abs(a - 5));
    if (prefer && prefer[i]) { ds = ds.filter(d => d !== prefer[i]); ds.unshift(prefer[i]); }
    for (const d of ds) { if (!can(i, d)) continue; v[i] = d; if (go(k + 1)) return true; v[i] = 0; }
    return false;
  };
  return go(0) ? v : null;
}
const toA = (W, H, wh, P0, v) => { let s = ''; for (let g = 0; g < W * H; g++) s += wh[g] ? String(v[P0.at[g]]) : '#'; return s; };
// is the answer the only one? Deduction (1–4) first — a board it fills has one answer — then a search from where deduction stopped.
function uniq(P, budget) {
  const D = initDom(P); if (!prop(P, D)) return { n: 0 };
  if (solvedD(P, D)) return { n: 1, D };
  const C = countSolutions(P, 2, budget || 40000, D); C.D = D; return C;
}
// how far deduction (1–4) gets on an answer: placed cells count most, then the candidates left
function reach(P, maxT) { const D = initDom(P); if ((maxT || 4) >= 4 ? !prop(P, D) : propagate(P, D, maxT) < 0) return -1e9; let s = 0; for (let i = 0; i < P.N; i++) s += PC[D[i]] === 1 ? 12 : -PC[D[i]]; return s; }
// change one cell of the answer to a digit its runs do not use (the numbers follow the answer): of a few tries, the one that lets
// deduction go furthest
function nudge(R, P, v, cells, J, k) {
  let best = null;
  for (let t = 0; t < k.n; t++) {
    const i = R.pick(cells); let used = 0;
    for (const r of P.cr[i]) if (r >= 0) for (const j of P.runs[r].cells) used |= 1 << v[j];
    const free = digitsOf(FULL & ~used); if (!free.length) continue;
    // (was a sort whose comparator drew from R: how often it is called is up to the browser, so the same seed gave other boards on
    // other devices, and even from one call to the next once the page had warmed up. The same idea without it: a far-from-5 digit, ties by R)
    let top = null; if (k.ext && R() < k.ext) { const far = Math.max(...free.map(x => Math.abs(x - 5))); top = free.filter(x => Math.abs(x - 5) === far); }
    const d = k.ext && R() < k.ext ? (top ? R.pick(top) : free[0]) : R.pick(free), old = v[i]; v[i] = d;
    const sc = reach(parse(Object.assign({}, J, { a: J.a.slice(0, P.cells[i]) + d + J.a.slice(P.cells[i] + 1) })), k.t);
    v[i] = old; if (!best || sc > best.sc) best = { i, d, sc };
  }
  if (!best) return false; v[best.i] = best.d; return true;
}
// make one puzzle: cfg { w, h, n: [min, max] white cells, maxLen, dens, kind, ext, maxT, needT, D: [lo, hi], minQ, op: 'x' | 'mix' | 'e' | 'n' | 'q', hide }
const ST = { shape: 0, fill: 0, uniq: 0, logic: 0, needT: 0, q: 0, D: 0, Ds: [] };
function generate(seed, cfg, tries) {
  const R = rng(seed); tries = tries || 60;
  for (let t = 0; t < tries; t++) {
    const wh = shape(R, cfg); if (!wh) { ST.shape++; continue; }
    let a0 = ''; for (let g = 0; g < cfg.w * cfg.h; g++) a0 += wh[g] ? '.' : '#';
    const P0 = parse({ w: cfg.w, h: cfg.h, a: a0 });
    if (P0.runs.some(x => x.n > 9)) continue;
    const v = fill(R, P0, cfg); if (!v) { ST.fill++; continue; }
    const extra = {};
    if (cfg.op === 'x') extra.x = 1;
    if (cfg.op === 'mix') { const p = []; P0.runs.forEach((x, r) => { if (x.n <= 3 && R() < .42) p.push(r); }); if (p.length < 2) continue; extra.p = p; }
    if (cfg.op === 'x' && P0.runs.some(x => x.n > 3)) continue;   // a product of four or more digits is too long for a clue
    if (cfg.op === 'e') extra.e = 1;
    if (cfg.op === 'n') extra.iq = [];
    let J = null;
    for (let rep = 0; rep < (cfg.reps || 40); rep++) {
      const cand = Object.assign({}, extra, { w: cfg.w, h: cfg.h, a: toA(cfg.w, cfg.h, wh, P0, v) });
      if (extra.iq) cand.iq = extra.iq.slice();
      const P = parse(cand), mt = Math.min(4, cfg.maxT || 5), D = initDom(P);
      if (mt >= 4 ? !prop(P, D) : propagate(P, D, mt) < 0) break;
      if (solvedD(P, D)) { J = cand; break; }
      const C = countSolutions(P, 2, 40000, D);
      if (C.aborted || !C.n) break;
      if (C.n === 1 && (cfg.maxT || 5) >= 5) { J = cand; break; }
      let diff = [];
      if (C.n === 1) { for (let i = 0; i < P.N; i++) if (PC[D[i]] > 1) diff.push(i); }
      else { const s2 = C.sols[0].every((d, i) => d === P.ans[i]) ? C.sols[1] : C.sols[0]; for (let i = 0; i < P.N; i++) if (s2[i] !== P.ans[i]) diff.push(i);
      if (cfg.op === 'n' && R() < .85) {   // a < between two neighbours whose order the other answer turns round
        const opts = []; for (const i of diff) for (const r of P.cr[i]) if (r >= 0) { const cs = P.runs[r].cells, k = cs.indexOf(i); for (const j of [cs[k - 1], cs[k + 1]]) if (j != null) {
          const lo = Math.min(P.cells[i], P.cells[j]), hi = Math.max(P.cells[i], P.cells[j]);
          if (Math.sign(P.ans[i] - P.ans[j]) !== Math.sign(s2[i] - s2[j])) opts.push(lo * 2 + (hi - lo === 1 ? 0 : 1)); } }
        if (opts.length) { const o = R.pick(opts); if (!extra.iq.includes(o)) extra.iq.push(o); continue; }
      } }
      if (!nudge(R, P, v, diff, cand, { n: cfg.nk || 14, t: mt, ext: cfg.ext })) break;
    }
    if (!J) { ST.uniq++; continue; }
    if (cfg.op === 'n' && J.iq.length < 2) { // at least two marks: add one more where it shortens the solve
      const P = parse(J), opts = []; P.runs.forEach(x => { for (let k = 1; k < x.n; k++) { const a = P.cells[x.cells[k - 1]], b = P.cells[x.cells[k]]; opts.push(a * 2 + (b - a === 1 ? 0 : 1)); } });
      while (J.iq.length < 2) { const o = R.pick(opts); if (!J.iq.includes(o)) J.iq.push(o); }
    }
    if (J.iq) J.iq.sort((a, b) => a - b);
    // hidden numbers: hide what can go while the answer stays one and the solve stays in reach
    if (cfg.op === 'q') {
      const P = parse(J), rs = [...Array(P.R).keys()].filter(r => P.runs[r].cg >= 0); for (let a = rs.length - 1; a > 0; a--) { const b = R.int(a + 1); [rs[a], rs[b]] = [rs[b], rs[a]]; }
      const qh = [], want = Math.max(2, Math.round(P.R * (cfg.hide || .2)));
      for (const r of rs) { if (qh.length >= want) break; const Q = parse(Object.assign({}, J, { qh: [...qh, r] }));
        const C = uniq(Q, 20000); if (C.n !== 1 || C.aborted) continue; if (!solveLogic(Q, { maxT: cfg.maxT || 5 }).ok) continue; qh.push(r); }
      if (qh.length < 2) continue; J.qh = qh.sort((a, b) => a - b);
    }
    const P = parse(J), L = solveLogic(P, { maxT: cfg.maxT || 5 });
    if (!L.ok) { ST.logic++; continue; }
    if (cfg.needT && L.maxT < cfg.needT) { ST.needT++; continue; }
    if (cfg.op === 'e') { const Q = parse(Object.assign({}, J, { e: 0 })); if (uniq(Q, 20000).n === 1 && !cfg.loose) continue; }   // the shading must matter
    const M = metrics(P, L);
    if (cfg.minQ && M.q < cfg.minQ) { ST.q++; continue; }
    if (cfg.D && (M.D < cfg.D[0] || M.D > cfg.D[1])) { ST.D++; ST.Ds.push(M.D); continue; }
    J.d = M.D; J.q = M.q; J.k = L.maxT; if (cfg.kind) J.kind = cfg.kind;
    return J;
  }
  return null;
}

// ------------------------------------------------------------------ today's puzzles (made on the device from the date)
// GEN_V names this generator; changing the generator changes future dailies only (the date is part of the seed).
const GEN_V = 1;
const DAILY = {
  e: { w: 6, h: 6, n: [12, 18], maxLen: 4, dens: .16, maxT: 3, ext: .35, kind: 'sym', D: [2.2, 4.6] },
  m: { w: 8, h: 8, n: [24, 36], maxLen: 5, dens: .2, maxT: 4, needT: 3, ext: .2, kind: 'sym', D: [3.6, 6.4] },
  h: { w: 9, h: 10, n: [38, 54], maxLen: 6, dens: .2, maxT: 5, needT: 4, ext: .1, kind: 'sym', D: [5, 9.5] },
};
const KINDS = ['sym', 'sym', 'mirror', 'stairs', 'frame'];
function daily(date, tier) {
  for (let r = 0; r < 14; r++) {
    const seed = hash('sumcross:' + GEN_V + ':' + date + ':' + tier + (r ? ':' + r : ''));
    const ks = DAILY[tier].w >= 8 ? KINDS : KINDS.filter(k => k !== 'frame'), cfg = Object.assign({}, DAILY[tier], { kind: ks[hash(date + tier + r) % ks.length] });
    const J = generate(seed, cfg, 30); if (J) return J;
  }
  return generate(hash('sumcross:' + GEN_V + ':' + date + ':' + tier + ':easy'), Object.assign({}, DAILY[tier], { needT: 0, D: null }), 200);
}
// 変わり種の日 (addendum「今日の問題に変わり種ルールを混ぜる」): shared/dailyvar.js picks the days and the rule; the boards come from daily-var.json
const DVAR_PLAN = [{ from: '2026-12-12', m: ['x', 'e', 'n'], h: ['x', 'e', 'n', 'q', 'mix'] }];

const api = { DVAR_PLAN, rng, hash, FULL, EVEN, ODD, PC, DSUM, DPROD, LOW, HIGH, digitsOf, single, combos, parse, pack, newState, clone, setDigit, toggleMark,
  clearCell, undo, runState, clashes, done, filled, TNAME, TL, initDom, broken, pass, gac, prop, propagate, solveLogic, countSolutions, solve, hint, metrics,
  shape, fill, uniq, reach, nudge, generate, ST, daily, DAILY, GEN_V, KINDS };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.SumEngine = api;
})(typeof self !== 'undefined' ? self : this);
