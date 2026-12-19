/* HotaruEngine — ほたるのよる (a lights-out puzzle on a meadow of fireflies at night) for the 世界のボドゲ大百科. No DOM: page, worker and node.
   An n × n meadow of leaves; on each leaf sits a firefly that glows or rests. Tap a leaf: the firefly on it and on the leaves next to it
   (up, down, left, right) all change — the glowing ones go to sleep, the sleeping ones light up. Put every firefly to sleep.
   The order of the taps does not matter, and tapping the same leaf twice changes nothing: a puzzle is a set of leaves to tap once,
   and the fewest taps is a number the page can show (the ★★★ target).
   Variant flags (all read the same way):
     x in b — いけ (ponds): no leaf there; a tap passes over it
     k: 'x' — ななめ (diagonal): a tap changes its own leaf and the four leaves on its corners
     q: 3   — ふたいろ (three steps): a firefly is dark → green → gold → dark; a tap moves it one step on
   Packed form (stages.json / daily): { n, b: one char a cell — '0' resting, '1' glowing (green), '2' gold (q 3), 'x' pond — k?, q?,
   m (the fewest taps), d?, kk? (the technique a person needs), tl? }. Everything the generator decides is integer arithmetic on a
   seeded random — the same seed builds the same meadow on every device. */
(function (root) {
'use strict';
// ------------------------------------------------------------------ random (seeded, exact across engines)
function rng(seed) {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = n => Math.floor(f() * n);
  f.pick = a => a[Math.floor(f() * a.length)];
  f.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  return f;
}
function hash(str) { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0; return h; }
const PLUS = [[1, 0], [-1, 0], [0, 1], [0, -1]], DIAG = [[1, 1], [-1, 1], [1, -1], [-1, -1]];

// ------------------------------------------------------------------ puzzle in / out
/* hole: a pond (no leaf). nb[i]: the leaves a tap on i changes (i itself first). init: each leaf's firefly at the start (0 … q-1).
   cells: the leaves, in reading order. block = hole (the page's name for "nothing to tap here"). */
function parse(J) {
  const n = J.n, N = n * n, q = J.q === 3 ? 3 : 2, k = J.k === 'x' ? 'x' : '+';
  const hole = new Uint8Array(N), init = new Int8Array(N);
  for (let i = 0; i < N; i++) { const c = J.b[i]; if (c === 'x') hole[i] = 1; else init[i] = Math.min(q - 1, +c | 0); }
  const nb = [], cells = [];
  for (let i = 0; i < N; i++) {
    if (hole[i]) { nb.push([]); continue; }
    cells.push(i); const x = i % n, y = (i / n) | 0, a = [i];
    for (const [dx, dy] of (k === 'x' ? DIAG : PLUS)) { const u = x + dx, v = y + dy; if (u >= 0 && v >= 0 && u < n && v < n && !hole[v * n + u]) a.push(v * n + u); }
    nb.push(a);
  }
  const P = { J, n, N, q, k, hole, block: hole, init, nb, cells, K: cells.length, units: [] };
  P.must = Uint8Array.from(hole, h => h ? 0 : 1);
  return P;
}
function pack(P) { const J = { n: P.n, b: Array.from(P.init, (v, i) => P.hole[i] ? 'x' : String(v)).join('') }; if (P.k === 'x') J.k = 'x'; if (P.q === 3) J.q = 3; return J; }

// ------------------------------------------------------------------ the state: how many times each leaf was tapped (mod q)
function newState(P) { return { m: new Int8Array(P.N), hist: [], base: 0 }; }
function clone(st) { return { m: Int8Array.from(st.m), hist: st.hist.slice(), base: st.base | 0 }; }
function canSet(P, st, i, v) { return i >= 0 && i < P.N && !P.hole[i] && v >= 0 && v < P.q; }
function set(P, st, i, v) { if (!canSet(P, st, i, v) || st.m[i] === v) return false; st.hist.push([[i, st.m[i]]]); st.m[i] = v; return true; }
function press(P, st, i) { if (i < 0 || i >= P.N || P.hole[i]) return false; st.hist.push([[i, st.m[i]]]); st.m[i] = (st.m[i] + 1) % P.q; return true; }
function setMany(P, st, list) { const g = []; for (const [i, v] of list) if (canSet(P, st, i, v) && st.m[i] !== v) { g.push([i, st.m[i]]); st.m[i] = v; } if (g.length) st.hist.push(g); return g.length; }
function undo(P, st) { const g = st.hist.pop(); if (!g) return null; for (let k = g.length - 1; k >= 0; k--) st.m[g[k][0]] = g[k][1]; return g; }
// the taps made so far (a tap undone is not counted; a puzzle put back after a reload counts its taps once)
const moves = st => st.hist.length + (st.base | 0);
// the fireflies now: the start plus every tap's change
function lights(P, m) {
  const L = Int8Array.from(P.init);
  for (const i of P.cells) { const t = m[i]; if (t) for (const j of P.nb[i]) L[j] = (L[j] + t) % P.q; }
  return L;
}
function check(P, st) { const lit = lights(P, st.m); let on = 0; for (const i of P.cells) if (lit[i]) on++; return { lit, on, bad: new Uint8Array(P.N), full: [] }; }
function done(P, st) { const L = lights(P, st.m); for (const i of P.cells) if (L[i]) return false; return true; }
const starCount = st => { let c = 0; for (let i = 0; i < st.m.length; i++) if (st.m[i]) c++; return c; };

// ------------------------------------------------------------------ the answer: linear algebra mod q (2 or 3)
/* A x ≡ −L (mod q): x[i] how many times to tap leaf i. Gaussian elimination over GF(q) gives one answer and the taps that change
   nothing (the kernel: 4 × 4 has four of them, 5 × 5 two); every answer is the one plus a mix of those. The fewest taps: try the mixes. */
const inv = (a, q) => q === 2 ? 1 : (a === 1 ? 1 : 2);
function eliminate(P, L) {
  const C = P.cells, m = C.length, q = P.q, col = new Map(C.map((c, k) => [c, k]));
  const A = [];   // rows: one per leaf j — the taps that change it, = -L[j]
  for (let r = 0; r < m; r++) A.push(new Int8Array(m + 1));
  for (let k = 0; k < m; k++) for (const j of P.nb[C[k]]) A[col.get(j)][k] = 1;
  for (let r = 0; r < m; r++) A[r][m] = (q - L[C[r]] % q) % q;
  const piv = []; let r = 0;
  for (let c = 0; c < m && r < m; c++) {
    let p = -1; for (let i = r; i < m; i++) if (A[i][c]) { p = i; break; }
    if (p < 0) continue;
    if (p !== r) { const t = A[p]; A[p] = A[r]; A[r] = t; }
    const R = A[r], iv = inv(R[c], q);
    if (iv !== 1) for (let j = c; j <= m; j++) R[j] = (R[j] * iv) % q;
    for (let i = 0; i < m; i++) if (i !== r && A[i][c]) { const f = A[i][c], X = A[i]; for (let j = c; j <= m; j++) if (R[j]) X[j] = ((X[j] - f * R[j]) % q + q) % q; }
    piv.push(c); r++;
  }
  for (let i = r; i < m; i++) if (A[i][m]) return null;   // no answer
  const isP = new Uint8Array(m); piv.forEach(c => { isP[c] = 1; });
  const x0 = new Int8Array(m); piv.forEach((c, i) => { x0[c] = A[i][m]; });
  const kern = [];
  for (let f = 0; f < m; f++) { if (isP[f]) continue; const v = new Int8Array(m); v[f] = 1; piv.forEach((c, i) => { if (A[i][f]) v[c] = (q - A[i][f]) % q; }); kern.push(v); }
  return { x0, kern, m };
}
const wOf = x => { let w = 0; for (let i = 0; i < x.length; i++) w += x[i]; return w; };
/* the fewest taps from the fireflies L (default: the start): { x (by cell, 0 … q-1), w (taps), d (the kernel's size), n (answers with w taps) } */
function solveFrom(P, L) {
  const E = eliminate(P, L || P.init); if (!E) return null;
  const { x0, kern, m } = E, q = P.q, d = kern.length;
  let best = x0, bw = wOf(x0), ties = 1;
  const total = Math.pow(q, d);
  if (d && total <= 65536) {
    const c = new Int8Array(d), x = new Int8Array(m);
    for (let t = 1; t < total; t++) {
      for (let k = 0; k < d; k++) { if (++c[k] < q) break; c[k] = 0; }
      x.set(x0); for (let k = 0; k < d; k++) if (c[k]) { const v = kern[k], f = c[k]; for (let i = 0; i < m; i++) if (v[i]) x[i] = (x[i] + f * v[i]) % q; }
      const w = wOf(x); if (w < bw) { bw = w; best = Int8Array.from(x); ties = 1; } else if (w === bw) ties++;
    }
  }
  const out = new Int8Array(P.N); P.cells.forEach((c, k) => { out[c] = best[k]; });
  return { x: out, w: bw, d, n: ties };
}
// the page's word: an array by cell (1 = tap this leaf, 2 = tap it twice)
function solve(P) { const S = solveFrom(P); if (!S) return null; P.par = S.w; P.stars = S.w; return S.x; }

// ------------------------------------------------------------------ the techniques (what a person needs to see it)
/* f じゅうじ (cross): a tap whose whole shape glows is easy to see — tap the middle of a glowing cross
   d かさなり (overlap): two shapes that share a leaf leave a hole in each other (or touch and eat two) — a cross that is almost whole
   c おいかけ (chase): row by row from one side, tap under every glowing firefly; the last row comes out dark
   t ためし (trial): the chase leaves a row lit at the far side: those leaves tell which taps go in the first row, then chase again
   tech(P) → 1 … 4: the first of these that solves the puzzle as a person would (the answer guides the order, never a guess). */
function readable(P, L, i, slack) { const a = P.nb[i]; let lit = 0, v0 = -1, same = true; for (const j of a) { if (L[j]) { lit++; if (v0 < 0) v0 = L[j]; else if (L[j] !== v0) same = false; } } return lit >= a.length - slack && (P.q === 2 || same || slack > 0); }
// a person without the answer: tap the leaf that puts the most fireflies to sleep (a whole glowing cross first, slack 0; any tap that
// leaves fewer lit, slack 2), again and again — true when that ends dark within the fewest taps (+ room)
function gain(P, L, i) { let g = 0; for (const j of P.nb[i]) g += L[j] === 0 ? -1 : L[j] === P.q - 1 ? 1 : 0; return g; }
function greedy(P, x, slack, room) {
  const L = Int8Array.from(P.init), q = P.q; let w = 0; for (const i of P.cells) w += x[i];
  for (let t = 0; t <= w + (room || 0); t++) {
    let on = 0; for (const i of P.cells) if (L[i]) on++;
    if (!on) return true;
    let pick = -1, best = 0;
    for (const i of P.cells) { if (!readable(P, L, i, slack)) continue; const g = gain(P, L, i); if (g > best) { best = g; pick = i; } }
    if (pick < 0) return false;
    for (const j of P.nb[pick]) L[j] = (L[j] + 1) % q;
  }
  return false;
}
// the chase from one of the four sides (side 0 top → down, 1 bottom → up, 2 left → right, 3 right → left): its taps when it ends dark, else 0
function chase(P, side) {
  if (P.k !== '+') return false;
  const n = P.n, L = Int8Array.from(P.init), q = P.q, at = (r, c) => side === 0 ? r * n + c : side === 1 ? (n - 1 - r) * n + c : side === 2 ? c * n + r : c * n + (n - 1 - r);
  let w = 0;
  for (let r = 0; r < n - 1; r++) for (let c = 0; c < n; c++) { const i = at(r, c), j = at(r + 1, c); if (P.hole[i] || !L[i]) continue; if (P.hole[j]) return 0; const t = (q - L[i]) % q; w += t; for (const k of P.nb[j]) L[k] = (L[k] + t) % q; }
  for (const i of P.cells) if (L[i]) return 0; return w;
}
function tech(P, S) {
  S = S || solveFrom(P); if (!S) return 0;
  if (greedy(P, S.x, 0, 0)) return 1;
  if (greedy(P, S.x, 2, 0)) return 2;
  for (let s = 0; s < 4; s++) { const c = chase(P, s); if (c && c <= S.w) return 3; }   // (a chase that takes more taps than the fewest is no ★★★ way)
  return 4;
}
const TNAME = ['', 'f', 'd', 'c', 't'];
// for the hero's demo and the rules tour: a person's order of taps (the readable ones first, then by rows)
function solveLogic(P) {
  const S = solveFrom(P); if (!S) return { ok: false, steps: [], maxT: 0 };
  const L = Int8Array.from(P.init), left = Int8Array.from(S.x), steps = [], q = P.q;
  for (let guard = 0; guard < 600; guard++) {
    let pick = -1;
    for (const slack of [0, 1, 2]) { for (const i of P.cells) if (left[i] && readable(P, L, i, slack)) { pick = i; break; } if (pick >= 0) break; }
    if (pick < 0) for (const i of P.cells) if (left[i]) { pick = i; break; }
    if (pick < 0) break;
    for (const j of P.nb[pick]) L[j] = (L[j] + 1) % q; left[pick]--; steps.push({ i: pick, v: 2 });
  }
  return { ok: true, steps, s: S.x, w: S.w, maxT: tech(P, S) };
}

// ------------------------------------------------------------------ hints
/* the fewest taps from where the board is now: one of them (a whole glowing cross first: the easiest to see), and how many are left */
function hint(P, st) {
  const L = lights(P, st.m); let on = 0; for (const i of P.cells) if (L[i]) on++;
  if (!on) return { kind: 'done' };
  const S = solveFrom(P, L); if (!S) return null;
  let pick = -1; for (const i of P.cells) if (S.x[i] && readable(P, L, i, 0)) { pick = i; break; }
  if (pick < 0) for (const i of P.cells) if (S.x[i] && readable(P, L, i, 1)) { pick = i; break; }
  const key = pick >= 0 ? 'cross' : 'p';
  if (pick < 0) for (const i of P.cells) if (S.x[i]) { pick = i; break; }
  return { kind: 'step', i: pick, v: S.x[pick], key, left: S.w, d: S.w, cells: P.nb[pick].slice() };
}

// ------------------------------------------------------------------ how hard, how good
/* D (difficulty, ~0–12): the meadow's size, the taps, how they overlap, the technique. q (quality, 0–100): the taps spread over
   the meadow (not one corner), shapes that touch (worth reading), not too many leaves lit or dark. */
function metrics(P, S, T) {
  S = S || solveFrom(P); T = T || tech(P, S);
  const n = P.n, pr = P.cells.filter(i => S.x[i]);
  let touch = 0, near = 0;
  for (let a = 0; a < pr.length; a++) for (let b = a + 1; b < pr.length; b++) { const i = pr[a], j = pr[b], dx = Math.abs(i % n - j % n), dy = Math.abs(((i / n) | 0) - ((j / n) | 0)); if (P.k === 'x' ? (dx === 1 && dy === 1) : dx + dy === 1) touch++; else if (P.k === 'x' ? (dx + dy === 2 && dx !== dy) || (dx === 2 && dy === 2) || (dx + dy === 2) : dx + dy === 2) near++; }
  let on = 0; for (const i of P.cells) if (P.init[i]) on++;
  const D = Math.min(20, (n - 3) * .7 + S.w * .32 + (touch + near * .5) * .12 + (T - 1) * 1.3 + (P.q === 3 ? 1 : 0) + (P.k === 'x' ? .6 : 0));
  const q4 = [0, 0, 0, 0]; for (const i of pr) q4[((i % n) * 2 >= n ? 1 : 0) + ((((i / n) | 0) * 2 >= n) ? 2 : 0)]++;
  const spread = pr.length > 1 ? 1 - (Math.max(...q4) - Math.min(...q4)) / pr.length : .5;
  const fill = on / P.K, fillS = Math.max(0, 1 - Math.abs(fill - .45) * 2.2);
  const link = pr.length > 1 ? Math.min(1, (touch + near) / (pr.length * .8)) : 0;
  const q = Math.round(100 * (.35 * spread + .35 * fillS + .3 * link));
  return { D: +D.toFixed(2), q, w: S.w, T, touch, near, on };
}

// ------------------------------------------------------------------ the generator
/* 1 the meadow: ponds (variants), symmetric under a half turn, cfg.pond of the leaves
   2 the answer: cfg.k taps on random leaves (twice on some for q 3); the fireflies are what those taps light on a dark meadow
   3 keep it if the technique is the one asked for and it is worth playing (J.m: the fewest taps, which may be fewer than cfg.k) */
function build(R, cfg) {
  const n = cfg.n, N = n * n, b = new Array(N).fill('0');
  if (cfg.pond) { for (let i = 0; i < N; i++) { const j = N - 1 - i; if (j < i) break; if (R() < cfg.pond) { b[i] = 'x'; b[j] = 'x'; } } }
  const J0 = { n, b: b.join('') }; if (cfg.kx) J0.k = 'x'; if (cfg.q3) J0.q = 3;
  const P0 = parse(J0); if (P0.K < n * n * .6) return null;
  if (cfg.pond && P0.K === N) return null;
  // a pond must not cut the meadow apart (every leaf reachable from another along the shape of a tap)
  if (cfg.pond) { const seen = new Uint8Array(N), st = [P0.cells[0]]; seen[st[0]] = 1; let c = 1; while (st.length) { const i = st.pop(); for (const j of P0.nb[i]) if (!seen[j]) { seen[j] = 1; c++; st.push(j); } } if (c < P0.K) return null; }
  const k = cfg.k[0] + R.int(cfg.k[1] - cfg.k[0] + 1), C = R.shuffle(P0.cells.slice()), x = new Int8Array(N);
  if (k > C.length) return null;
  for (let t = 0; t < k; t++) x[C[t]] = cfg.q3 && R() < .4 ? 2 : 1;
  const L = lights(P0, x);
  return Object.assign({}, J0, { b: Array.from(L, (v, i) => P0.hole[i] ? 'x' : String(v)).join('') });
}
function generate(seed, cfg, tries) {
  const R = rng(seed); tries = tries || 300;
  for (let t = 0; t < tries; t++) {
    const J = build(R, cfg); if (!J) continue;
    const P = parse(J); let on = 0; for (const i of P.cells) if (P.init[i]) on++;
    if (on < 2 || on > P.K - 1) continue;
    const S = solveFrom(P); if (!S || S.w < (cfg.minW || 1)) continue;
    if (S.d > (cfg.maxKer == null ? 8 : cfg.maxKer)) continue;
    const T = tech(P, S);
    if (cfg.T && (T < cfg.T[0] || T > cfg.T[1])) continue;
    const M = metrics(P, S, T);
    if (cfg.D && (M.D < cfg.D[0] || M.D > cfg.D[1])) continue;
    if (cfg.minQ && M.q < cfg.minQ) continue;
    J.m = S.w; J.d = M.D; J.kk = TNAME[T];
    J.M = M;
    return J;
  }
  return null;
}

// ------------------------------------------------------------------ daily (built on the device when the pool cannot be read)
const GEN_V = 1;
const DAILY = {
  e: { n: 5, k: [4, 6], T: [1, 2], minQ: 40 },
  m: { n: 6, k: [7, 10], T: [3, 3], minQ: 40 },
  h: { n: 7, k: [10, 14], T: [4, 4], minQ: 35 },
};
function daily(date, tier) {
  for (let r = 0; r < 12; r++) {
    const seed = hash('hotaru:' + GEN_V + ':' + date + ':' + tier + (r ? ':' + r : ''));
    const J = generate(seed, DAILY[tier], 120); if (J) { delete J.M; return J; }
  }
  const J = generate(hash('hotaru:' + GEN_V + ':' + date + ':' + tier + ':easy'), Object.assign({}, DAILY[tier], { T: null, minQ: 0 }), 400);
  if (J) delete J.M; return J;
}
// 変わり種の日 (shared/dailyvar.js): the rules of the ふつう / むずかしい days; the boards come from daily-var.json
const DVAR_PLAN = [{ from: '2026-12-21', m: ['pond', 'dia', 'col3'], h: ['pond', 'dia', 'col3', 'mix'] }];

const api = { DVAR_PLAN, rng, hash, parse, pack, newState, clone, canSet, set, press, setMany, undo, moves, lights, check, done, starCount,
  eliminate, solveFrom, solve, tech, TNAME, greedy, chase, solveLogic, hint, metrics, build, generate, daily, DAILY, GEN_V };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.HotaruEngine = api;
})(typeof self !== 'undefined' ? self : this);
