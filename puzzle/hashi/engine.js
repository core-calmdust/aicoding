/* HashiEngine — 橋をかけろ (bridges / hashiwokakero-type puzzle) for the 世界のボドゲ大百科. No DOM: page, worker and node.
   Islands on a grid carry numbers. Join them with bridges: straight across or down, between two islands that see each other,
   never over another island or across another bridge, at most two between the same pair (three in the variant 'mb3').
   Each island has exactly as many bridges as its number, and every island is joined into one network.
   Variant flags: mb (most bridges on one pair, default 2), nl (no loops: the network is a tree), '?' islands (number 0 = any).
   Packed form (stages.json / daily): { w, h, i: [[x, y, n] …], mb?, nl?, tm?, d?, k?, q? }.
   Everything the generator decides is integer arithmetic on a seeded random — the daily puzzle is built on each device. */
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
// islands sorted top→bottom, left→right; edges: every pair of islands that see each other (right / down); crossings between them
function parse(J) {
  const I = J.i.map(r => ({ x: r[0], y: r[1], n: r[2] | 0 })).sort((a, b) => a.y - b.y || a.x - b.x);
  const W = J.w, H = J.h, N = I.length, at = new Int16Array(W * H).fill(-1);
  I.forEach((p, k) => { at[p.y * W + p.x] = k; });
  const edges = [], adj = I.map(() => [-1, -1, -1, -1]);   // dirs: 0 right, 1 down, 2 left, 3 up
  for (let k = 0; k < N; k++) {
    const p = I[k];
    for (let x = p.x + 1; x < W; x++) { const j = at[p.y * W + x]; if (j >= 0) { if (x - p.x > 1) { adj[k][0] = adj[j][2] = edges.length; edges.push({ a: k, b: j, h: 1, x0: p.x, x1: x, y0: p.y, y1: p.y }); } break; } }
    for (let y = p.y + 1; y < H; y++) { const j = at[y * W + p.x]; if (j >= 0) { if (y - p.y > 1) { adj[k][1] = adj[j][3] = edges.length; edges.push({ a: k, b: j, h: 0, x0: p.x, x1: p.x, y0: p.y, y1: y }); } break; } }
  }
  const E = edges.length, cross = edges.map(() => []);
  for (let e = 0; e < E; e++) { const A = edges[e]; if (!A.h) continue;
    for (let f = 0; f < E; f++) { const B = edges[f]; if (B.h) continue; if (A.x0 < B.x0 && B.x0 < A.x1 && B.y0 < A.y0 && A.y0 < B.y1) { cross[e].push(f); cross[f].push(e); } } }
  const inc = I.map((_, k) => adj[k].filter(e => e >= 0));
  const P = { W, H, N, I, edges, E, adj, inc, cross, at, mb: J.mb || 2, nl: J.nl ? 1 : 0, tm: J.tm || 0, d: J.d || 0, k: J.k || 0, tl: J.tl || 0, J };
  P.need = I.map(p => p.n > 0 ? p.n : -1);
  P.total = I.reduce((a, p) => a + Math.max(0, p.n), 0) / 2;
  P.rules = { mb3: P.mb > 2, nl: !!P.nl, q: I.some(p => p.n <= 0) };
  return P;
}
function pack(P) {
  const J = { w: P.W, h: P.H, i: P.I.map(p => [p.x, p.y, p.n]) };
  if (P.mb !== 2) J.mb = P.mb; if (P.nl) J.nl = 1;
  ['tm', 'd', 'k', 'q', 'tl'].forEach(k => { if (P[k] != null && P[k] !== 0 && k in P) J[k] = P[k]; });
  return J;
}

// ------------------------------------------------------------------ playing state
function newState(P) { return { br: new Int8Array(P.E), hist: [] }; }
function clone(st) { return { br: Int8Array.from(st.br), hist: st.hist.slice() }; }
const other = (P, e, k) => P.edges[e].a === k ? P.edges[e].b : P.edges[e].a;
// the bridge f that blocks e (a crossing bridge already built), or -1
function blocker(P, st, e) { for (const f of P.cross[e]) if (st.br[f] > 0) return f; return -1; }
function sumAt(P, st, k) { let s = 0; for (const e of P.inc[k]) s += st.br[e]; return s; }
function canSet(P, st, e, v) { return v >= 0 && v <= P.mb && (v === 0 || blocker(P, st, e) < 0); }
function set(P, st, e, v) { if (!canSet(P, st, e, v) || st.br[e] === v) return false; st.hist.push([e, st.br[e]]); st.br[e] = v; return true; }
// the next count of a bridge on a tap / drag: 0 → 1 → … → mb → 0
const nextCount = (P, st, e) => (st.br[e] + 1) % (P.mb + 1);
function undo(P, st) { const h = st.hist.pop(); if (!h) return null; st.br[h[0]] = h[1]; return h; }
// islands joined by built bridges: comp[k] = component id
function comps(P, br) {
  const comp = new Int16Array(P.N).fill(-1); let c = 0;
  for (let s = 0; s < P.N; s++) { if (comp[s] >= 0) continue; const q = [s]; comp[s] = c;
    while (q.length) { const k = q.pop(); for (const e of P.inc[k]) if (br[e] > 0) { const j = other(P, e, k); if (comp[j] < 0) { comp[j] = c; q.push(j); } } }
    c++; }
  return { comp, n: c };
}
function hasLoop(P, br) { let used = 0; for (let e = 0; e < P.E; e++) if (br[e] > 0) used++; return used > P.N - comps(P, br).n; }
function done(P, st) {
  for (let k = 0; k < P.N; k++) { const s = sumAt(P, st, k); if (P.need[k] > 0 ? s !== P.need[k] : s === 0) return false; }
  if (comps(P, st.br).n !== 1) return false;
  if (P.nl && hasLoop(P, st.br)) return false;
  return true;
}
// what the board shows of an island: 'ok' (its number reached), 'over', or ''
function islandState(P, st, k) { if (P.need[k] < 0) return sumAt(P, st, k) > 0 ? 'ok' : ''; const s = sumAt(P, st, k); return s === P.need[k] ? 'ok' : s > P.need[k] ? 'over' : ''; }

// ------------------------------------------------------------------ the logic solver (a person's steps, in levels)
// Domains lo[e] ≤ bridges ≤ hi[e]. The levels of the steps a person takes:
//   1 fill     — an island whose number equals what its neighbours can still take (or that already has its number): all forced
//   2 least    — an island with more than its other neighbours can give: at least one (or two) to this one
//   3 isolate  — a bridge that would close off a finished group from the rest (1–1, 2=2 …), or a loop in a no-loop puzzle
//   4 link     — a group with a single way out must take it (the network has to be one)
//   5 trial    — suppose a bridge, follow the easy steps, meet a contradiction: the other way it is
const TNAME = ['', 'fill', 'least', 'isolate', 'link', 'trial'];
function initDom(P) {
  const lo = new Int8Array(P.E), hi = new Int8Array(P.E);
  for (let e = 0; e < P.E; e++) { const A = P.edges[e], ca = P.need[A.a], cb = P.need[A.b]; hi[e] = Math.min(P.mb, ca < 0 ? 9 : ca, cb < 0 ? 9 : cb); }
  return { lo, hi };
}
// a contradiction in the domains (anything a person would see as impossible)
function broken(P, D) {
  const { lo, hi } = D;
  for (let e = 0; e < P.E; e++) if (lo[e] > hi[e]) return true;
  for (let e = 0; e < P.E; e++) if (lo[e] > 0) for (const f of P.cross[e]) if (lo[f] > 0) return true;
  for (let k = 0; k < P.N; k++) { let a = 0, b = 0; for (const e of P.inc[k]) { a += lo[e]; b += hi[e]; } if (P.need[k] > 0 ? (a > P.need[k] || b < P.need[k]) : b === 0) return true; }
  // the network: everything reachable over possible bridges
  const C = comps(P, hi); if (C.n > 1 && P.N > 1) return true;
  // a finished group closed off from the rest
  if (closedGroup(P, lo)) return true;
  if (P.nl && hasLoop(P, lo)) return true;
  return false;
}
// a group joined by sure bridges whose islands all have their numbers, while other islands exist
// (with at) the size of the closed group that holds island 'at' (0 when that group is not closed)
function closedGroup(P, lo, at) {
  const C = comps(P, lo); if (C.n <= 1) return at == null ? false : 0;
  const full = new Uint8Array(C.n).fill(1), size = new Int16Array(C.n);
  for (let k = 0; k < P.N; k++) { size[C.comp[k]]++; if (P.need[k] < 0) { full[C.comp[k]] = 0; continue; } let a = 0; for (const e of P.inc[k]) a += lo[e]; if (a !== P.need[k]) full[C.comp[k]] = 0; }
  if (at != null) return full[C.comp[at]] ? size[C.comp[at]] : 0;
  for (let c = 0; c < C.n; c++) if (full[c]) return true;
  return false;
}
// one pass of a level over the whole puzzle; returns the changes [{e, lo, hi, t, k (the island or edge it came from)}]
function crossFix(P, D, out) {
  const { lo, hi } = D;
  for (let e = 0; e < P.E; e++) if (lo[e] > 0) for (const f of P.cross[e]) if (hi[f] > 0) { hi[f] = 0; out.push({ e: f, lo: lo[f], hi: 0, t: 1, k: -1, by: e }); }
}
function passBounds(P, D, level) {
  const { lo, hi } = D, out = [];
  crossFix(P, D, out);
  for (let k = 0; k < P.N; k++) {
    const n = P.need[k], es = P.inc[k]; let sl = 0, sh = 0; for (const e of es) { sl += lo[e]; sh += hi[e]; }
    if (n < 0) { // a '?' island: it must have at least one bridge
      if (level >= 2 && sl === 0) { const live = es.filter(e => hi[e] > 0); if (live.length === 1 && lo[live[0]] < 1) { lo[live[0]] = 1; out.push({ e: live[0], lo: 1, hi: hi[live[0]], t: 2, k }); } }
      continue;
    }
    if (sl === sh) continue;
    const fill = sh === n || sl === n;
    if (fill) { for (const e of es) { const v = sh === n ? hi[e] : lo[e]; if (lo[e] !== v || hi[e] !== v) { lo[e] = hi[e] = v; out.push({ e, lo: v, hi: v, t: 1, k }); } } continue; }
    for (const e of es) {
      const nl = n - (sh - hi[e]), nh = n - (sl - lo[e]);
      if (nh < hi[e]) { hi[e] = Math.max(lo[e], nh); out.push({ e, lo: lo[e], hi: hi[e], t: 1, k }); sh = 0; for (const f of es) sh += hi[f]; }
      if (level >= 2 && nl > lo[e]) { lo[e] = Math.min(hi[e], nl); out.push({ e, lo: lo[e], hi: hi[e], t: 2, k }); sl = 0; for (const f of es) sl += lo[f]; }
    }
    if (out.length) crossFix(P, D, out);
  }
  return out;
}
// isolation: would this bridge (at its most) finish a group that is closed off? then not that many
/* isolation: would this bridge (at its most) finish a group that is closed off? then not that many.
   small (level 3, ひとりぼっち禁止): the group it would close has at most 3 islands — the 1–1, 2=2 and little triangles a person
   sees at a glance; any bigger closed group is the network's reasoning (level 4, ひとつなぎ, with the single way out) */
function passIsolate(P, D, big) {
  const { lo, hi } = D, out = [];
  for (let e = 0; e < P.E; e++) {
    if (hi[e] <= lo[e]) continue;
    // a loop in a no-loop puzzle
    if (!big && P.nl && lo[e] === 0) { const C = comps(P, lo); if (C.comp[P.edges[e].a] === C.comp[P.edges[e].b]) { hi[e] = 0; out.push({ e, lo: 0, hi: 0, t: 3, k: -1, loop: 1 }); continue; } }
    while (hi[e] > lo[e]) {
      const keep = lo[e]; lo[e] = hi[e];
      const sz = closedGroup(P, lo, P.edges[e].a); lo[e] = keep;
      if (!sz || (!big && sz > 3)) break;
      hi[e]--; out.push({ e, lo: lo[e], hi: hi[e], t: big && sz > 3 ? 4 : 3, k: P.edges[e].a });
    }
  }
  return out;
}
// link: a bridge the network cannot do without (a bridge of the graph of possible bridges that splits the islands)
function passLink(P, D) {
  const { lo, hi } = D, out = [], N = P.N;
  const disc = new Int32Array(N).fill(-1), low = new Int32Array(N); let time = 0;
  const cut = [];
  const dfs = (u, pe) => {
    disc[u] = low[u] = time++;
    for (const e of P.inc[u]) { if (hi[e] <= 0 || e === pe) continue; const v = other(P, e, u);
      if (disc[v] < 0) { dfs(v, e); low[u] = Math.min(low[u], low[v]); if (low[v] > disc[u]) cut.push(e); }
      else low[u] = Math.min(low[u], disc[v]); }
  };
  dfs(0, -1);
  for (const e of cut) if (lo[e] < 1) { lo[e] = 1; out.push({ e, lo: 1, hi: hi[e], t: 4, k: -1 }); }
  return out;
}
// everything up to a level, to a fixed point (no trial); false on a contradiction
function propagate(P, D, maxT, log) {
  for (let guard = 0; guard < 400; guard++) {
    let ch = passBounds(P, D, Math.min(2, maxT));
    if (!ch.length && maxT >= 3) ch = passIsolate(P, D);
    if (!ch.length && maxT >= 4) ch = passLink(P, D);
    if (!ch.length && maxT >= 4) ch = passIsolate(P, D, true);
    if (log) for (const c of ch) log.push(c);
    if (broken(P, D)) return false;
    if (!ch.length) return true;
  }
  return true;
}
const decided = (P, D) => { for (let e = 0; e < P.E; e++) if (D.lo[e] !== D.hi[e]) return false; return true; };
const cloneD = D => ({ lo: Int8Array.from(D.lo), hi: Int8Array.from(D.hi) });
// trial: suppose a value at an end of a domain; propagate (levels 1–4); a contradiction removes it. depth: how far the chase ran.
function passTrial(P, D) {
  const out = [];
  const tryV = (e, v) => { const T = cloneD(D); T.lo[e] = T.hi[e] = v; const log = []; const ok = propagate(P, T, 4, log); return ok ? null : log.length + 1; };
  // the cheapest contradictions first: try every open edge, keep the one with the shortest chase
  let best = null;
  for (let e = 0; e < P.E; e++) {
    if (D.lo[e] === D.hi[e]) continue;
    for (const v of [D.hi[e], D.lo[e]]) { const d = tryV(e, v); if (d != null && (!best || d < best.d)) best = { e, v, d }; }
  }
  if (!best) return out;
  const { e, v, d } = best;
  if (v === D.hi[e]) D.hi[e]--; else D.lo[e]++;
  out.push({ e, lo: D.lo[e], hi: D.hi[e], t: 5, k: -1, depth: d, tried: v });
  return out;
}
/* a person's solve: in rounds, always the easiest level that moves something. Returns { ok, steps, rounds, maxT, D }.
   rounds: [{ t, n (changes) }] — the shape of the solve (how many easy openings, where the hard steps sit). */
function solveLogic(P, opt) {
  opt = opt || {}; const maxT = opt.maxT || 5;
  const D = opt.D ? cloneD(opt.D) : initDom(P), steps = [], rounds = [];
  let top = 0;
  for (let guard = 0; guard < 3000; guard++) {
    if (decided(P, D)) break;
    let ch = passBounds(P, D, 1);
    if (!ch.length && maxT >= 2) ch = passBounds(P, D, 2);
    if (!ch.length && maxT >= 3) ch = passIsolate(P, D);
    if (!ch.length && maxT >= 4) ch = passLink(P, D);
    if (!ch.length && maxT >= 4) ch = passIsolate(P, D, true);
    if (!ch.length && maxT >= 5) ch = passTrial(P, D);
    if (!ch.length) break;
    const t = Math.max(...ch.map(c => c.t)); top = Math.max(top, t);
    rounds.push({ t, n: ch.length, depth: ch[0].depth || 0 }); for (const c of ch) steps.push(c);
    if (broken(P, D)) return { ok: false, steps, rounds, maxT: top, D, broken: true };
  }
  const ok = decided(P, D) && !broken(P, D) && fullCheck(P, D.lo);
  return { ok, steps, rounds, maxT: top, D };
}
function fullCheck(P, br) {
  for (let k = 0; k < P.N; k++) { let s = 0; for (const e of P.inc[k]) s += br[e]; if (P.need[k] > 0 ? s !== P.need[k] : s === 0) return false; }
  for (let e = 0; e < P.E; e++) if (br[e] > 0) for (const f of P.cross[e]) if (br[f] > 0) return false;
  if (comps(P, br).n !== 1) return false;
  if (P.nl && hasLoop(P, br)) return false;
  return true;
}
// ------------------------------------------------------------------ every solution (to prove there is exactly one)
function countSolutions(P, limit, budget) {
  limit = limit || 2; let nodes = 0; budget = budget || 400000;
  const sols = [];
  const rec = D => {
    if (sols.length >= limit || nodes > budget) return;
    nodes++;
    if (!propagate(P, D, 4)) return;
    let pick = -1, w = 99;
    for (let e = 0; e < P.E; e++) { const d = D.hi[e] - D.lo[e]; if (d > 0 && d < w) { w = d; pick = e; if (d === 1) break; } }
    if (pick < 0) { if (fullCheck(P, D.lo)) sols.push(Int8Array.from(D.lo)); return; }
    for (let v = D.hi[pick]; v >= D.lo[pick] && sols.length < limit; v--) { const T = cloneD(D); T.lo[pick] = T.hi[pick] = v; rec(T); }
  };
  rec(initDom(P));
  return { n: sols.length, sols, aborted: nodes > budget };
}
function solve(P) { const r = countSolutions(P, 1); return r.n ? r.sols[0] : null; }

// ------------------------------------------------------------------ hint: a wrong bridge, or the next step a person can take
// knowledge = the start plus the bridges built that are right; returns
//   { kind: 'wrong', e }                      a built bridge the solution does not have (or too many on it)
//   { kind: 'step', e, v, t, k, depth }       build bridge e up to v (t = the level of the step, k = the island it is read from)
//   { kind: 'done' } when nothing is left
function hint(P, st, sol) {
  sol = sol || P.sol || (P.sol = solve(P));
  if (!sol) return null;
  for (let e = 0; e < P.E; e++) if (st.br[e] > sol[e]) return { kind: 'wrong', e };
  const D = initDom(P);
  for (let e = 0; e < P.E; e++) if (st.br[e] > D.lo[e]) D.lo[e] = st.br[e];
  for (let guard = 0; guard < 3000; guard++) {
    let ch = passBounds(P, D, 1);
    if (!ch.length) ch = passBounds(P, D, 2);
    if (!ch.length) ch = passIsolate(P, D);
    if (!ch.length) ch = passLink(P, D);
    if (!ch.length) ch = passIsolate(P, D, true);
    if (!ch.length) ch = passTrial(P, D);
    if (!ch.length) break;
    const add = ch.filter(c => c.lo > st.br[c.e]).sort((a, b) => a.t - b.t)[0];
    if (add) { const v = sol[add.e] > st.br[add.e] ? Math.max(st.br[add.e] + 1, Math.min(add.lo, sol[add.e])) : add.lo; return { kind: 'step', e: add.e, v, t: add.t, k: add.k, depth: add.depth || 0 }; }
  }
  // nothing a person can read (should not happen on a checked puzzle): the next missing bridge of the solution
  for (let e = 0; e < P.E; e++) if (st.br[e] < sol[e]) return { kind: 'step', e, v: st.br[e] + 1, t: 0, k: P.edges[e].a, depth: 0 };
  return { kind: 'done' };
}

// ------------------------------------------------------------------ how hard, how good
/* D (difficulty, ~0–12): the work of the solve — the levels of its rounds, the trial depths, how few openings there are and how
   many islands. q (quality, 0–100): a puzzle worth playing — few free openings, a steady chain of reasoning, the techniques of its
   level actually needed, doubles and a spread of numbers, islands spread over the whole board. */
const TW = [0, 1, 1.7, 3.2, 3.6, 7];
function metrics(P, L) {
  L = L || solveLogic(P);
  const R = L.rounds, nE = Math.max(1, L.steps.filter(s => s.lo === s.hi).length);
  let work = 0; for (const r of R) work += TW[r.t] * (1 + Math.log2(1 + r.n) * .25) + (r.t === 5 ? Math.min(4, r.depth * .18) : 0);
  const hard = R.filter(r => r.t >= 3).length, trials = R.filter(r => r.t === 5).length;
  const first = R.length ? R[0].n : 0;
  const D = Math.log2(1 + work) * 1.25 + Math.log2(1 + P.N) * .45 + hard * .12 + trials * .35;
  // quality parts (each 0–1)
  const tech = new Set(R.map(r => r.t)).size / 5;
  const opening = 1 - Math.min(1, first / Math.max(4, P.E * .5));
  const chain = Math.min(1, R.length / Math.max(6, P.N * .55));
  let dbl = 0, ones = 0; const sol = L.D.lo; let built = 0;
  for (let e = 0; e < P.E; e++) { if (sol[e] === 2) dbl++; if (sol[e] === 1) ones++; if (sol[e]) built++; }
  const dblR = built ? dbl / built : 0, dblS = 1 - Math.min(1, Math.abs(dblR - .38) / .38);
  const nums = new Set(P.I.map(p => p.n)).size, numS = Math.min(1, (nums - 1) / 5);
  const rows = new Set(P.I.map(p => p.y)).size / P.H, cols = new Set(P.I.map(p => p.x)).size / P.W, spread = Math.min(1, (rows + cols) / 1.7);
  const dens = P.N / (P.W * P.H), densS = 1 - Math.min(1, Math.abs(dens - .27) / .2);
  const unused = P.E - built, decoy = Math.min(1, unused / Math.max(3, P.N * .35));   // edges that stay empty: the choices that make it a puzzle
  const big = P.I.filter(p => p.n >= 5).length, bigS = Math.min(1, big / Math.max(2, P.N * .12));
  const q = 100 * (.18 * opening + .16 * chain + .12 * tech + .1 * dblS + .1 * numS + .1 * spread + .08 * densS + .1 * decoy + .06 * bigS);
  return { D: +D.toFixed(2), q: Math.round(q), first, rounds: R.length, hard, trials, maxT: L.maxT, dbl, built };
}

// ------------------------------------------------------------------ the generator
/* Grow a network from one island: an island sends a bridge in a free direction to a new island 2+ cells away (the cells between
   empty — not islands, not bridges — and the new island with no island beside it). Then some extra bridges between islands that
   see each other (loops: the puzzle gets choices). Numbers = bridges. Keep it only if it has exactly one solution and a person can
   solve it with the levels asked for (and needs the top one). */
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
/* shapes a board can take (cfg.mask): the islands stay inside it — a ring with an open middle, a diamond, a cross, an hourglass,
   an L, two lobes; with cfg.sym the islands (and their numbers) are mirrored left↔right ('m') or turned a half round ('r') */
const MASKS = {
  ring: (x, y, W, H) => { const cx = (W - 1) / 2, cy = (H - 1) / 2; return Math.abs(x - cx) > W * .2 || Math.abs(y - cy) > H * .2; },
  diamond: (x, y, W, H) => Math.abs(x - (W - 1) / 2) / ((W + 1) / 2) + Math.abs(y - (H - 1) / 2) / ((H + 1) / 2) <= 1.02,
  cross: (x, y, W, H) => Math.abs(x - (W - 1) / 2) <= W * .22 || Math.abs(y - (H - 1) / 2) <= H * .22,
  hourglass: (x, y, W, H) => { const t = Math.abs(y - (H - 1) / 2) / ((H - 1) / 2); return Math.abs(x - (W - 1) / 2) <= (W - 1) / 2 * (.3 + .7 * t) + .5; },
  ell: (x, y, W, H) => x < W * .45 || y > H * .55,
  lobes: (x, y, W, H) => { const r = Math.min(W, H) * .52; return Math.hypot(x - W * .28, y - H * .3) < r || Math.hypot(x - W * .72, y - H * .7) < r; },
};
function build(R, cfg) {
  const W = cfg.w, H = cfg.h, cell = new Int8Array(W * H), isl = [], deg = [], br = new Map(), at = new Int16Array(W * H).fill(-1);   // cell: 0 empty, 1 island, 2 bridge
  const key = (a, b) => a < b ? a * 1000 + b : b * 1000 + a;
  const M = cfg.mask ? MASKS[cfg.mask] : null, sym = cfg.sym || '';
  const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H && (!M || M(x, y, W, H));
  const free = (x, y) => x >= 0 && y >= 0 && x < W && y < H && cell[y * W + x] === 0;
  const lonely = (x, y, skip) => { for (let d = 0; d < 4; d++) { const u = x + DX[d], v = y + DY[d]; if (u >= 0 && v >= 0 && u < W && v < H && cell[v * W + u] === 1 && at[v * W + u] !== skip) return false; } return true; };
  const add = (x, y) => { cell[y * W + x] = 1; at[y * W + x] = isl.length; isl.push([x, y]); deg.push(0); return isl.length - 1; };
  const mir = (x, y) => sym === 'm' ? [W - 1 - x, y] : sym === 'r' ? [W - 1 - x, H - 1 - y] : [x, y];
  const mdir = d => sym === 'm' ? [2, 1, 0, 3][d] : sym === 'r' ? (d + 2) % 4 : d;
  const target = cfg.n[0] + R.int(cfg.n[1] - cfg.n[0] + 1), mb = cfg.mb || 2, maxDeg = mb * 4;
  const p2 = cfg.p2 != null ? cfg.p2 : .4;
  const cnt = () => { const r = R(); return mb === 3 ? (r < p2 * .45 ? 3 : r < p2 ? 2 : 1) : (r < p2 ? 2 : 1); };
  // the first island (and its mirror)
  for (let t = 0; t < 200 && !isl.length; t++) { const x = R.int(W), y = R.int(H); if (!inside(x, y)) continue; const [mx, my] = mir(x, y); if (!inside(mx, my)) continue;
    add(x, y); if (sym && (mx !== x || my !== y)) { if (Math.abs(mx - x) + Math.abs(my - y) < 2) { isl.length = 0; deg.length = 0; cell.fill(0); at.fill(-1); continue; } add(mx, my); } }
  if (!isl.length) return null;
  // a bridge from island a in direction d, length L: the cells it crosses and its far end, if free
  const path = (a, d, L) => { const [x0, y0] = isl[a], cs = []; for (let s = 1; s < L; s++) { const x = x0 + DX[d] * s, y = y0 + DY[d] * s; if (!free(x, y)) return null; cs.push([x, y]); }
    const x = x0 + DX[d] * L, y = y0 + DY[d] * L; if (!free(x, y) || !inside(x, y) || !lonely(x, y)) return null; return { cs, x, y }; };
  const pickA = () => { if (!cfg.hub) return R.int(isl.length); let tot = 0; const w = deg.map(v => (v + 1) * (v + 1)); w.forEach(v => { tot += v; }); let r = R() * tot; for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return i; } return isl.length - 1; };
  let fails = 0;
  while (isl.length < target && fails < 4000) {
    const a = pickA(), d = R.int(4);
    const maxL = Math.min(cfg.maxLen || 6, d % 2 ? H : W), L = 2 + R.int(Math.max(1, maxL - 1));
    const p1 = path(a, d, L); if (!p1) { fails++; continue; }
    const c = Math.min(cnt(), maxDeg - deg[a]); if (c <= 0) { fails++; continue; }
    if (sym) {
      const [mx, my] = mir(isl[a][0], isl[a][1]), a2 = at[my * W + mx]; if (a2 < 0) { fails++; continue; }
      const [tx, ty] = mir(p1.x, p1.y);
      if (tx === p1.x && ty === p1.y) { fails++; continue; }   // the new island on the axis: its mirror is itself (skip, keeps it simple)
      // the two new paths must not touch each other
      const own = new Set(p1.cs.map(q => q[0] + ',' + q[1]).concat([p1.x + ',' + p1.y]));
      p1.cs.forEach(([x, y]) => { cell[y * W + x] = 2; }); const b = add(p1.x, p1.y);
      const p2b = a2 === a ? null : path(a2, mdir(d), L);
      if (!p2b || own.has(p2b.x + ',' + p2b.y) || p2b.cs.some(q => own.has(q[0] + ',' + q[1])) || Math.abs(p2b.x - p1.x) + Math.abs(p2b.y - p1.y) < 2 || maxDeg - deg[a2] < c) {
        // undo the first half
        p1.cs.forEach(([x, y]) => { cell[y * W + x] = 0; }); cell[p1.y * W + p1.x] = 0; at[p1.y * W + p1.x] = -1; isl.pop(); deg.pop(); fails++; continue; }
      p2b.cs.forEach(([x, y]) => { cell[y * W + x] = 2; }); const b2 = add(p2b.x, p2b.y);
      br.set(key(a, b), [a, b, c]); deg[a] += c; deg[b] += c; br.set(key(a2, b2), [a2, b2, c]); deg[a2] += c; deg[b2] += c;
      continue;
    }
    p1.cs.forEach(([x, y]) => { cell[y * W + x] = 2; });
    const b = add(p1.x, p1.y); br.set(key(a, b), [a, b, c]); deg[a] += c; deg[b] += c;
  }
  if (isl.length < cfg.n[0]) return null;
  // extra bridges between islands that see each other over empty cells (mirrored too on a symmetric board)
  const pe = cfg.extra != null ? cfg.extra : .35;
  const extraAt = (a, d) => { const [x0, y0] = isl[a]; let s = 1; while (free(x0 + DX[d] * s, y0 + DY[d] * s)) s++;
    const x = x0 + DX[d] * s, y = y0 + DY[d] * s; if (s < 2 || x < 0 || y < 0 || x >= W || y >= H || cell[y * W + x] !== 1) return null; return { b: at[y * W + x], s }; };
  const mark = (a, d, s) => { const [x0, y0] = isl[a]; for (let k = 1; k < s; k++) cell[(y0 + DY[d] * k) * W + x0 + DX[d] * k] = 2; };
  for (let a = 0; a < isl.length; a++) for (let d = 0; d < 2; d++) {
    const q = extraAt(a, d); if (!q || br.has(key(a, q.b)) || R() >= pe) continue;
    const c = Math.min(cnt(), maxDeg - deg[a], maxDeg - deg[q.b]); if (c <= 0) continue;
    if (sym) { const [mx, my] = mir(isl[a][0], isl[a][1]), [nx, ny] = mir(isl[q.b][0], isl[q.b][1]), a2 = at[my * W + mx], b2 = at[ny * W + nx];
      if (key(a2, b2) !== key(a, q.b)) { const md = mdir(d) % 2 === 0 ? (isl[b2][0] > isl[a2][0] ? 0 : 2) : (isl[b2][1] > isl[a2][1] ? 1 : 3), q2 = extraAt(a2, md);
        if (!q2 || q2.b !== b2 || br.has(key(a2, b2)) || maxDeg - deg[a2] < c || maxDeg - deg[b2] < c) continue;
        mark(a, d, q.s); br.set(key(a, q.b), [a, q.b, c]); deg[a] += c; deg[q.b] += c; mark(a2, md, q2.s); br.set(key(a2, b2), [a2, b2, c]); deg[a2] += c; deg[b2] += c; continue; } }
    mark(a, d, q.s); br.set(key(a, q.b), [a, q.b, c]); deg[a] += c; deg[q.b] += c;
  }
  if (deg.some(v => v > maxDeg)) return null;
  // crop to the islands' box (a symmetric board keeps its symmetry: crop the same on both sides)
  const xs = isl.map(p => p[0]), ys = isl.map(p => p[1]);
  let mx = Math.min(...xs), my = Math.min(...ys), Mx = Math.max(...xs), My = Math.max(...ys);
  const w = Mx - mx + 1, h = My - my + 1;
  if (w < (cfg.minW || cfg.w - 1) || h < (cfg.minH || cfg.h - 1)) return null;
  const J = { w, h, i: isl.map((p, k) => [p[0] - mx, p[1] - my, deg[k]]) };
  if (mb !== 2) J.mb = mb;
  if (cfg.nl) J.nl = 1;
  if (cfg.nl && br.size > isl.length - 1) return null;
  return J;
}
// '?' islands: hide some numbers while the puzzle stays unique (the generator's variant)
function hideSome(R, J, n) {
  const idx = J.i.map((_, k) => k); const out = JSON.parse(JSON.stringify(J)); let hid = 0;
  for (let t = 0; t < idx.length * 2 && hid < n; t++) {
    const k = idx[R.int(idx.length)]; if (out.i[k][2] <= 0) continue;
    const keep = out.i[k][2]; out.i[k][2] = 0;
    const P = parse(out), c = countSolutions(P, 2, 60000);
    if (c.n === 1 && !c.aborted) hid++; else out.i[k][2] = keep;
  }
  return hid ? out : null;
}
function generate(seed, cfg, tries) {
  const R = rng(seed); tries = tries || 300;
  for (let t = 0; t < tries; t++) {
    let J = build(R, cfg); if (!J) continue;
    if (cfg.hide) { J = hideSome(R, J, cfg.hide); if (!J) continue; }
    const P = parse(J);
    if (P.N < cfg.n[0]) continue;
    const c = countSolutions(P, 2, cfg.budget || 150000);
    if (c.n !== 1 || c.aborted) continue;
    const L = solveLogic(P, { maxT: cfg.maxT || 5 });
    if (!L.ok) continue;
    if (cfg.needT && L.maxT < cfg.needT) continue;
    if (cfg.maxDepth && L.rounds.some(r => r.t === 5 && r.depth > cfg.maxDepth)) continue;
    if (cfg.minHard && L.rounds.filter(r => r.t >= 3).length < cfg.minHard) continue;
    const M = metrics(P, L);
    if (cfg.D && (M.D < cfg.D[0] || M.D > cfg.D[1])) continue;
    if (cfg.minQ && M.q < cfg.minQ) continue;
    J.d = M.D; J.q = M.q; J.k = L.maxT;
    J.M = M;
    return J;
  }
  return null;
}

// ------------------------------------------------------------------ daily (built on the device: same seed → same puzzle)
// GEN_V names this generator; changing the generator changes future dailies only (the date is part of the seed).
const GEN_V = 3;   // 2 (2026-12-04): the split of ひとりぼっち禁止 (small groups) and ひとつなぎ (big ones), the retries
// 3 (2026-12-05 ユーザー「デイリーが全体的に難しすぎる。今の『かんたん』が『ふつう』くらいでよい」): every tier one step down —
// ふつう is the old かんたん, むずかしい the old ふつう, and かんたん a new, smaller one (6×6, ぴったり・すくなくとも1本 only)
const DAILY = {
  e: { w: 6, h: 6, n: [8, 11], maxT: 2, p2: .34, extra: .25, maxLen: 4 },
  m: { w: 7, h: 7, n: [12, 15], maxT: 3, p2: .38, extra: .3, maxLen: 5 },
  h: { w: 8, h: 10, n: [19, 23], maxT: 4, needT: 3, p2: .4, extra: .4, maxLen: 6 },
};
// (2026-12-04 review: a hard one could not be built on 4–5 days a year) if a seed finds nothing, the next seed of the same day
// (…:<tier>:1, :2 …) tries again; every device follows the same order, so the puzzle stays the same everywhere
function daily(date, tier) {
  for (let r = 0; r < 12; r++) {
    const seed = hash('hashi:' + GEN_V + ':' + date + ':' + tier + (r ? ':' + r : ''));
    const J = generate(seed, DAILY[tier], 400); if (J) return J;
  }
  return generate(hash('hashi:' + GEN_V + ':' + date + ':' + tier + ':easy'), Object.assign({}, DAILY[tier], { needT: 0 }), 2000);
}

// (2026-12-11 ユーザー「全てのパズルゲームで、ルールを追加した場合はデイリーのふつう〜難しいに取り入れて欲しい（入って無い普通のステージ
// だけの日があってもよい）」) 変わり種の日: shared/dailyvar.js picks the days and the rule (ふつう 3 days a week, むずかしい 4, two days a week
// ordinary for both); the puzzles come from daily-var.json (tools/gen-daily-var.js: the tier's own sea with the rule on, the tier's difficulty).
// A rule added later: a new entry from a future date (the days before keep theirs) and its pools.
const DVAR_PLAN = [{ from: '2026-12-12', m: ['mb3', 'nl', 'q'], h: ['mb3', 'nl', 'q', 'mix'] }];

const api = { DVAR_PLAN, MASKS, rng, hash, parse, pack, newState, clone, other, blocker, sumAt, canSet, set, nextCount, undo, comps, hasLoop, done, islandState,
  TNAME, initDom, broken, propagate, solveLogic, countSolutions, solve, fullCheck, hint, metrics, build, generate, hideSome, daily, DAILY, GEN_V };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.HashiEngine = api;
})(typeof self !== 'undefined' ? self : this);
