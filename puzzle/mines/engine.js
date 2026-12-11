/* MinesEngine — キノコスイーパー (a no-guess mine-finding puzzle) for the 世界のボドゲ大百科. No DOM: page, worker and node.
   A board: w × h cells (w ≤ 10: the board is kept "portrait"; a landscape screen shows it turned), n hidden bomb mushrooms.
   A number = how many of its 8 neighbours hide a mushroom. Every board here is made so that it can be solved by reasoning alone
   from its start cell (marked on the board, a 0 that opens wide): the generator runs the logical solver below and keeps only boards
   it finishes without a guess (or moves mushrooms off the frontier until it does).
   Packed form (stages.json / daily): { w, h, s: [x, y] start, m: 'mushroom indices in base 36, 2 chars each', d: difficulty,
     k: hardest technique (1 basic · 2 pair/subset · 3 chains · 4 the count), c: clicks needed, tm: ★3 target time (0.1 s) }
   The solver's techniques (what a hint explains, what the lessons teach):
     1 basic      a number whose hidden neighbours are all mushrooms (count = hidden) or all safe (count = flags)
     2 pair       two numbers that share cells (the 1-1 and 1-2 patterns, subsets)
     3 chain      several numbers together (every arrangement of a frontier group agrees on a cell)
     4 count      the number of mushrooms left decides the last cells
   Integer arithmetic only: the daily boards are built on each device and must come out the same everywhere. */
(function (root) {
'use strict';
// ------------------------------------------------------------------ random (seeded, exact across engines)
function rng(seed) {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = n => Math.floor(f() * n);
  return f;
}
function hash(str) { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0; return h; }

// ------------------------------------------------------------------ geometry
// Square boards (no g): 8 neighbours. Hive boards (g = a shape letter, 2026-12-05 ハチの巣版): hexagonal cells, pointy top, rows
// offset like a honeycomb (odd rows shifted half a cell to the right), 6 neighbours. A hive board lives on a w × h grid with a
// shape mask: cells outside the shape are "void" — never part of the puzzle (no number, never a bee, counted as opened, no neighbours).
// The solver only ever looks at P.nb, so the same reasoning (and the same no-guess guarantee) works on both.
const NB = {};
function nbrs(w, h) {
  const key = w + 'x' + h; if (NB[key]) return NB[key];
  const L = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < w && Y < h) a.push(Y * w + X); }
    L.push(a);
  }
  return (NB[key] = L);
}
// hex: offset (x, y) ↔ axial (q, r) for odd-r rows
const toAx = (x, y) => [x - ((y - (y & 1)) >> 1), y];
const hexDist = (a, b) => { const dq = a[0] - b[0], dr = a[1] - b[1]; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; };
const HEX_D = [[[1, 0], [-1, 0], [-1, -1], [0, -1], [-1, 1], [0, 1]], [[1, 0], [-1, 0], [0, -1], [1, -1], [0, 1], [1, 1]]];
// the shapes: c comb (a long comb: odd rows one cell shorter, so both sides zigzag evenly) · x hexagon · f flower (a hexagon of
// radius 2 with six petals of radius 1) · h heart · d donut (a hexagon with a hexagonal hole) — each a mask on its own w × h
function shapeMask(g, w, h) {
  const N = w * h, on = new Uint8Array(N);
  const ctr = toAx((w - 1) >> 1, (h - 1) >> 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, a = toAx(x, y), R = Math.min(w - 1, h - 1) >> 1, dc = hexDist(a, ctr);
    if (g === 'c') on[i] = (y & 1) && x === w - 1 ? 0 : 1;
    else if (g === 'x') on[i] = dc <= R ? 1 : 0;
    else if (g === 'd') on[i] = dc <= R && dc > Math.max(1, R >> 2) ? 1 : 0;
    else if (g === 'f') { if (dc <= R - 3) on[i] = 1; else { const k = R - 1; for (const [dq, dr] of [[k, 0], [-k, 0], [0, k], [0, -k], [k, -k], [-k, k]]) if (hexDist(a, [ctr[0] + dq, ctr[1] + dr]) <= 1) { on[i] = 1; break; } } }
    else if (g === 'h') { // a heart: two round lobes on top and a point below (cell centres in board units)
      const px = x + (y & 1) * .5, py = y * .866, cx = (w - .5) / 2, rr = w / 4.15, cy = rr - .3, by = (h - 1) * .866, half = rr * 1.92;
      const lobe = (px - cx + rr * .95) ** 2 + (py - cy) ** 2 <= rr * rr || (px - cx - rr * .95) ** 2 + (py - cy) ** 2 <= rr * rr;
      on[i] = lobe || (py >= cy && Math.abs(px - cx) <= (by - py) / (by - cy) * half + .32) ? 1 : 0;
    } else on[i] = 1;
  }
  return on;
}
const GEO = {};
function geom(g, w, h) {
  if (!g) return { nb: nbrs(w, h), on: null, voids: 0 };
  const key = g + w + 'x' + h; if (GEO[key]) return GEO[key];
  const on = shapeMask(g, w, h), nb = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = []; if (on[y * w + x]) for (const [dx, dy] of HEX_D[y & 1]) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < w && Y < h && on[Y * w + X]) a.push(Y * w + X); }
    nb.push(a);
  }
  let voids = 0; for (let i = 0; i < w * h; i++) voids += on[i] ? 0 : 1;
  return (GEO[key] = { nb, on, voids });
}

// ------------------------------------------------------------------ puzzle in / out
const b36 = n => n.toString(36).padStart(2, '0');
function pack(P) {
  const J = { w: P.w, h: P.h, s: [P.s % P.w, Math.floor(P.s / P.w)], m: Array.from(P.mines, (v, i) => v ? b36(i) : '').join('') };
  if (P.g) J.g = P.g;
  ['d', 'k', 'c', 'tm', 'id', 'q'].forEach(k => { if (P[k] != null) J[k] = P[k]; });
  return J;
}
function parse(J) {
  const w = J.w, h = J.h, N = w * h, mines = new Uint8Array(N);
  for (let i = 0; i + 1 < J.m.length; i += 2) mines[parseInt(J.m.slice(i, i + 2), 36)] = 1;
  return finish({ w, h, g: J.g || '', s: J.s[1] * w + J.s[0], mines, d: J.d, k: J.k, c: J.c, tm: J.tm || 0, id: J.id || null, q: J.q });
}
function finish(P) {
  const N = P.w * P.h, G = geom(P.g, P.w, P.h), nb = G.nb, num = new Uint8Array(N);
  let n = 0;
  for (let i = 0; i < N; i++) { if (P.mines[i]) { n++; continue; } let c = 0; for (const j of nb[i]) c += P.mines[j]; num[i] = c; }
  P.n = n; P.num = num; P.N = N; P.nb = nb; P.on = G.on; P.voids = G.voids; P.hex = !!P.g; P.safe = N - n - G.voids;
  return P;
}
// knowledge with every void cell already "opened" (they hold nothing and touch nothing)
function blankK(P) { const K = new Uint8Array(P.N); if (P.on) for (let i = 0; i < P.N; i++) if (!P.on[i]) K[i] = 1; return K; }
const realOpen = (P, K) => { let o = 0; for (let i = 0; i < P.N; i++) if (K[i] === 1) o++; return o - (P.voids || 0); };

// ------------------------------------------------------------------ play state (the player's board)
// open[i]: 1 opened · flag[i]: 1 flagged. reveal() returns the cells opened, each with its distance from the tapped cell
// (the ripple of the cascade), in breadth-first order.
function newState(P) { const open = new Uint8Array(P.N); if (P.on) for (let i = 0; i < P.N; i++) if (!P.on[i]) open[i] = 1; return { open, flag: new Uint8Array(P.N), opened: P.voids || 0, boom: -1, moves: [] }; }
function reveal(P, st, i) {
  if (st.open[i] || st.flag[i]) return [];
  if (P.mines[i]) { st.boom = i; return [{ i, d: 0, boom: 1 }]; }
  const out = [], q = [i], dist = new Map([[i, 0]]);
  st.open[i] = 1; st.opened++;
  for (let k = 0; k < q.length; k++) {
    const c = q[k], d = dist.get(c); out.push({ i: c, d });
    if (P.num[c] !== 0 || (P.stop && P.stop[c])) continue;   // (変わり種 variant.js) a special cell never spreads; a 0 spreads only to what it counts (P.fnb: walls)
    for (const j of (P.fnb || P.nb)[c]) if (!st.open[j] && !st.flag[j] && !P.mines[j]) { st.open[j] = 1; st.opened++; dist.set(j, d + 1); q.push(j); }
  }
  return out;
}
// chord: a number whose flags around it match opens the rest of its neighbours (a wrong flag → the mushroom goes off)
function chord(P, st, i) {
  if (P.vchord) return P.vchord(P, st, i);   // (変わり種) weights and longer reaches: variant.js
  if (!st.open[i] || !P.num[i]) return null;
  let f = 0; const hid = [];
  for (const j of P.nb[i]) { if (st.flag[j]) f++; else if (!st.open[j]) hid.push(j); }
  if (f !== P.num[i] || !hid.length) return null;
  const out = [];
  for (const j of hid) { if (P.mines[j]) { st.boom = j; out.push({ i: j, d: 0, boom: 1 }); return out; } }
  hid.forEach(j => reveal(P, st, j).forEach(o => { out.push({ i: o.i, d: o.d + 1 }); }));
  return out;
}
const solved = (P, st) => st.opened - (P.voids || 0) >= P.safe && st.boom < 0;

// ------------------------------------------------------------------ the logical solver
// K: knowledge, 0 hidden · 1 opened (safe, number known) · 2 known mushroom. step() finds the easiest deduction from K;
// solveFrom() runs steps until the board is done (or stuck) and records each step's technique.
function frontierCons(P, K) {
  // constraints: for every opened number touching hidden cells, { c: hidden cells, n: mushrooms still among them, at: the number }
  const cons = [];
  for (let i = 0; i < P.N; i++) {
    if (K[i] !== 1) continue;
    let m = 0; const c = [];
    for (const j of P.nb[i]) { if (K[j] === 2) m++; else if (K[j] === 0) c.push(j); }
    if (c.length) cons.push({ c, n: P.num[i] - m, at: i });
  }
  return cons;
}
function step(P, K, opts) {
  const maxT = (opts && opts.maxTech) || 4, budget = (opts && opts.budget) || 400000;
  const cons = frontierCons(P, K);
  // 1 basic
  for (const C of cons) {
    if (C.n === 0) return { tech: 1, safe: C.c.slice(), mines: [], from: [C.at] };
    if (C.n === C.c.length) return { tech: 1, safe: [], mines: C.c.slice(), from: [C.at] };
  }
  if (maxT < 2) return null;
  // 2 pair / subset: for two numbers sharing hidden cells, how many mushrooms the shared part can hold
  const byCell = new Map(); cons.forEach((C, k) => C.c.forEach(j => { if (!byCell.has(j)) byCell.set(j, []); byCell.get(j).push(k); }));
  for (let a = 0; a < cons.length; a++) {
    const A = cons[a], seen = new Set();
    for (const j of A.c) for (const b of byCell.get(j)) {
      if (b === a || seen.has(b)) continue; seen.add(b);
      const B = cons[b], inB = new Set(B.c), I = A.c.filter(x => inB.has(x)), inI = new Set(I);
      const Ao = A.c.filter(x => !inI.has(x)), Bo = B.c.filter(x => !inI.has(x));
      const lo = Math.max(0, A.n - Ao.length, B.n - Bo.length), hi = Math.min(I.length, A.n, B.n);
      // A's own part holds A.n − (shared); B's likewise
      const safe = [], mines = [];
      if (Ao.length) { if (A.n - lo === 0) safe.push(...Ao); else if (A.n - hi === Ao.length) mines.push(...Ao); }
      if (Bo.length) { if (B.n - lo === 0) safe.push(...Bo); else if (B.n - hi === Bo.length) mines.push(...Bo); }
      if (hi === 0) safe.push(...I); else if (lo === I.length) mines.push(...I);
      if (safe.length || mines.length) return { tech: 2, safe: [...new Set(safe)], mines: [...new Set(mines)], from: [A.at, B.at] };
    }
  }
  if (maxT < 3) return null;
  // 3 chains: every arrangement of a frontier group (cells linked by shared numbers) that fits all its numbers
  const groups = groupsOf(cons, byCell);
  const sols = [];
  for (const g of groups) {
    const r = enumGroup(P, cons, g, budget);
    if (!r) { sols.push(null); continue; }
    sols.push(r);
    const safe = [], mines = [];
    r.cells.forEach((c, k) => { if (r.mineCnt[k] === 0) safe.push(c); else if (r.mineCnt[k] === r.total) mines.push(c); });
    if (safe.length || mines.length) return { tech: 3, safe, mines, from: [...new Set(g.flatMap(k => [cons[k].at]))] };
  }
  if (maxT < 4) return null;
  // 4 the count: the mushrooms left fix how many the frontier holds; the cells away from every number take the rest
  if (sols.some(s => !s)) return null;
  let known = 0, hidden = 0; for (let i = 0; i < P.N; i++) { if (K[i] === 2) known++; if (K[i] === 0) hidden++; }
  const R = P.n - known, front = new Set(); sols.forEach(s => s.cells.forEach(c => front.add(c)));
  const inner = []; for (let i = 0; i < P.N; i++) if (K[i] === 0 && !front.has(i)) inner.push(i);
  // combine the groups: the totals each can hold (with how many arrangements), then which totals leave a count the inside can take
  let dist = new Map([[0, 1]]);
  for (const s of sols) { const nd = new Map(); for (const [t0, w0] of dist) for (const [k, w1] of s.byK) nd.set(t0 + k, (nd.get(t0 + k) || 0) + w0 * w1); dist = nd; }
  const okT = [...dist.keys()].filter(T => R - T >= 0 && R - T <= inner.length);
  if (!okT.length) return null;
  const safe = [], mines = [];
  if (inner.length) { if (okT.every(T => R - T === 0)) safe.push(...inner); else if (okT.every(T => R - T === inner.length)) mines.push(...inner); }
  // a frontier cell that is a mushroom (or safe) in every arrangement whose total fits
  sols.forEach((s, gi) => {
    // totals of the other groups
    let od = new Map([[0, 1]]);
    sols.forEach((o, oj) => { if (oj === gi) return; const nd = new Map(); for (const [t0, w0] of od) for (const [k, w1] of o.byK) nd.set(t0 + k, (nd.get(t0 + k) || 0) + w0 * w1); od = nd; });
    const fitK = new Set(); for (const [k] of s.byK) for (const [t0] of od) { const T = k + t0; if (R - T >= 0 && R - T <= inner.length) fitK.add(k); }
    s.cells.forEach((c, ci) => {
      let anyM = false, anyS = false;
      for (const k of fitK) { const m = s.cellK[ci].get(k) || 0, tot = s.byK.get(k); if (m > 0) anyM = true; if (m < tot) anyS = true; }
      if (fitK.size && !anyM) safe.push(c); else if (fitK.size && !anyS) mines.push(c);
    });
  });
  if (safe.length || mines.length) return { tech: 4, safe: [...new Set(safe)], mines: [...new Set(mines)], from: [] };
  return null;
}
function groupsOf(cons, byCell) {
  const seen = new Uint8Array(cons.length), out = [];
  for (let s = 0; s < cons.length; s++) {
    if (seen[s]) continue; const g = [s]; seen[s] = 1;
    for (let k = 0; k < g.length; k++) for (const j of cons[g[k]].c) for (const b of byCell.get(j)) if (!seen[b]) { seen[b] = 1; g.push(b); }
    out.push(g);
  }
  return out;
}
// every arrangement of one group: cells (ordered so numbers close early), per cell how many arrangements hold a mushroom there,
// and the arrangements counted by their number of mushrooms (byK) and per cell by that number (cellK) for the count technique
function enumGroup(P, cons, g, budget) {
  const cellSet = new Set(); g.forEach(k => cons[k].c.forEach(c => cellSet.add(c)));
  // order: breadth-first along the numbers, so each number's cells are decided close together
  const cells = [], placed = new Set();
  g.forEach(k => cons[k].c.forEach(c => { if (!placed.has(c)) { placed.add(c); cells.push(c); } }));
  if (cells.length > 64) return null;
  const idx = new Map(cells.map((c, k) => [c, k]));
  const C = g.map(k => ({ c: cons[k].c.map(c => idx.get(c)), n: cons[k].n }));
  const last = C.map(x => Math.max(...x.c));   // a number is checked once its last cell is set
  const byLast = cells.map(() => []); C.forEach((x, k) => byLast[last[k]].push(k));
  const cellOf = cells.map(() => []); C.forEach((x, k) => x.c.forEach(ci => cellOf[ci].push(k)));
  const val = new Int8Array(cells.length), cur = new Int32Array(C.length), left = C.map(x => x.c.length);
  const mineCnt = new Array(cells.length).fill(0), byK = new Map(), cellK = cells.map(() => new Map());
  let total = 0, nodes = 0, mines = 0, aborted = false;
  const rec = i => {
    if (aborted) return;
    if (++nodes > budget) { aborted = true; return; }
    if (i === cells.length) {
      total++; byK.set(mines, (byK.get(mines) || 0) + 1);
      for (let k = 0; k < cells.length; k++) if (val[k]) { mineCnt[k]++; cellK[k].set(mines, (cellK[k].get(mines) || 0) + 1); }
      return;
    }
    for (let v = 0; v <= 1; v++) {
      let ok = true;
      for (const k of cellOf[i]) { const nc = cur[k] + v, nl = left[k] - 1; if (nc > C[k].n || nc + nl < C[k].n) { ok = false; break; } }
      if (!ok) continue;
      val[i] = v; mines += v;
      for (const k of cellOf[i]) { cur[k] += v; left[k]--; }
      rec(i + 1);
      for (const k of cellOf[i]) { cur[k] -= v; left[k]++; }
      mines -= v; val[i] = 0;
    }
  };
  rec(0);
  if (aborted || !total) return null;
  return { cells, mineCnt, total, byK, cellK };
}
// apply a deduction to K (opening safe cells floods zeros, as the player's tap would)
function applyStep(P, K, s) {
  const opened = [];
  s.mines.forEach(i => { K[i] = 2; });
  const flood = i => { if (K[i] === 1) return; const q = [i]; K[i] = 1; opened.push(i); for (let k = 0; k < q.length; k++) { const c = q[k]; if (P.num[c]) continue; for (const j of P.nb[c]) if (K[j] === 0) { K[j] = 1; opened.push(j); q.push(j); } } };
  s.safe.forEach(i => { if (P.mines[i]) throw new Error('solver error'); if (K[i] !== 1) flood(i); });
  return opened;
}
function knowFrom(P, open) { const K = new Uint8Array(P.N); for (let i = 0; i < P.N; i++) if (open[i]) K[i] = 1; return K; }
// from the start cell to the end: { ok, steps: [{tech, n}], tech: hardest, cnt: [_, t1, t2, t3, t4], clicks }
function solveFrom(P, opts) {
  const K = blankK(P);
  const start = opts && opts.K ? opts.K : null;
  if (start) K.set(start); else { applyStep(P, K, { safe: [P.s], mines: [] }); }
  const cnt = [0, 0, 0, 0, 0], steps = []; let clicks = 1, tech = 1, guard = 0;
  for (;;) {
    if (realOpen(P, K) >= P.safe) return { ok: true, steps, tech, cnt, clicks };
    const s = step(P, K, opts);
    if (!s) return { ok: false, steps, tech, cnt, clicks, K };
    cnt[s.tech]++; tech = Math.max(tech, s.tech);
    // clicks: safe cells the player must tap (a cascade opens the rest of a zero region by itself)
    const before = new Uint8Array(K);
    const order = s.safe.slice();
    order.forEach(i => { if (K[i] !== 1) { clicks++; applyStep(P, K, { safe: [i], mines: [] }); } });
    applyStep(P, K, { safe: [], mines: s.mines });
    steps.push({ tech: s.tech, n: s.safe.length + s.mines.length });
    if (++guard > P.N * 4) return { ok: false, steps, tech, cnt, clicks, K };
    void before;
  }
}

// every cell decided by what is known now (each frontier group's arrangements agree on it; with count, also the count of mushrooms
// left) — the lessons' targets: { safe: [], mines: [] }
function forced(P, K, count) {
  const cons = frontierCons(P, K), byCell = new Map(); cons.forEach((C, k) => C.c.forEach(j => { if (!byCell.has(j)) byCell.set(j, []); byCell.get(j).push(k); }));
  const safe = [], mines = [];
  for (const g of groupsOf(cons, byCell)) { const r = enumGroup(P, cons, g, 2e6); if (!r) continue; r.cells.forEach((c, k) => { if (r.mineCnt[k] === 0) safe.push(c); else if (r.mineCnt[k] === r.total) mines.push(c); }); }
  if (count && !safe.length && !mines.length) { const s = step(P, K, { maxTech: 4 }); if (s) return { safe: s.safe, mines: s.mines }; }
  return { safe, mines };
}
// ------------------------------------------------------------------ hint (from the player's board)
// first a wrong flag (a flag on a safe cell, in view of an opened number), then the easiest deduction: the cells it decides
// (safe cells to open, mushrooms to flag) and the numbers it comes from, with the technique for the explanation
function hint(P, st) {
  if (P.vhint) return P.vhint(P, st);   // (変わり種) variant.js's solver
  for (let i = 0; i < P.N; i++) if (st.flag[i] && !P.mines[i] && P.nb[i].some(j => st.open[j])) return { tech: 0, wrongFlag: i, safe: [], mines: [], from: [] };
  const K = knowFrom(P, st.open);
  const s = step(P, K);
  if (!s) return null;
  // prefer showing a cell the player has not handled: a mushroom already flagged is no news
  s.mines = s.mines.filter(i => !st.flag[i]);
  if (!s.safe.length && !s.mines.length) {
    // the deduction only confirmed flags already there: look one step further with them counted as known
    const K2 = new Uint8Array(K); for (let i = 0; i < P.N; i++) if (st.flag[i] && P.mines[i]) K2[i] = 2;
    const s2 = step(P, K2); if (s2) { s2.mines = s2.mines.filter(i => !st.flag[i]); return s2; }
  }
  return s;
}

// ------------------------------------------------------------------ the generator
// the start cell and its 3×3 stay clear (the first tap is a 0 and opens), the rest are drawn at random; then the solver runs and,
// while it is stuck, a mushroom touching the explored area is moved into the unexplored part (repair), up to a limit, else a new draw
const sqStart = (w, h, R) => { const sx = Math.floor(w * 0.25) + R.int(Math.max(1, Math.ceil(w * 0.5))), sy = Math.floor(h * 0.25) + R.int(Math.max(1, Math.ceil(h * 0.5))); return sy * w + sx; };
function generate(o) {
  const w = o.w, h = o.h, g = o.g || '', N = w * h, n = o.n, R = rng(o.seed >>> 0), G = geom(g, w, h), nb = G.nb, on = G.on;
  const cells = N - G.voids;
  const minOpen = o.minOpen != null ? o.minOpen : Math.max(8, Math.ceil((cells - n) * 0.145));   // at least 14.5 % of the safe cells (rounded up: 13.5 % slipped through before)
  const full = g ? 6 : 8;
  // the start: a cell with all its neighbours on the board, near the middle half of the shape, varied by the seed
  const starts = [];
  if (!o.start) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if ((on && !on[i]) || nb[i].length < full) continue; if (x >= Math.floor(w * .25) && x < Math.ceil(w * .75) && y >= Math.floor(h * .25) && y < Math.ceil(h * .75)) starts.push(i); }
  if (!o.start && !starts.length) for (let i = 0; i < N; i++) if ((!on || on[i]) && nb[i].length >= full) starts.push(i);
  for (let attempt = 0; attempt < (o.tries || 60); attempt++) {
    // (square boards keep the draw they always had: today's square boards must come out the same)
    const s = o.start ? o.start[1] * w + o.start[0] : g ? starts[R.int(starts.length)] : sqStart(w, h, R);
    const keep = new Uint8Array(N); keep[s] = 1; nb[s].forEach(j => { keep[j] = 1; });
    const free = []; for (let i = 0; i < N; i++) if (!keep[i] && (!on || on[i])) free.push(i);
    if (free.length < n) return null;
    for (let i = free.length - 1; i > 0; i--) { const j = R.int(i + 1), t = free[i]; free[i] = free[j]; free[j] = t; }
    const mines = new Uint8Array(N); for (let k = 0; k < n; k++) mines[free[k]] = 1;
    let P = finish({ w, h, g, s, mines });
    // a wide first opening
    const K0 = blankK(P); applyStep(P, K0, { safe: [s], mines: [] });
    if (realOpen(P, K0) < minOpen) continue;
    for (let rep = 0; rep <= (o.repairs != null ? o.repairs : 40); rep++) {
      const r = solveFrom(P, { maxTech: o.maxTech || 4, budget: o.budget || 60000 });
      if (r.ok) {
        if (o.accept && !o.accept(P, r)) break;
        P.k = r.tech; P.c = r.clicks; P.cnt = r.cnt; P.steps = r.steps.length;
        return P;
      }
      // repair: a mushroom on the frontier (hidden, next to an opened number) moves to a hidden cell away from every opened cell
      const K = r.K, front = [], far = [];
      for (let i = 0; i < N; i++) { if (K[i] !== 0) continue; const touch = nb[i].some(j => K[j] === 1 && (!on || on[j])); if (touch) { if (P.mines[i]) front.push(i); } else if (!P.mines[i] && !keep[i]) far.push(i); }
      if (!front.length || !far.length) break;
      const a = front[R.int(front.length)], b = far[R.int(far.length)];
      const m2 = new Uint8Array(P.mines); m2[a] = 0; m2[b] = 1;
      P = finish({ w, h, g, s, mines: m2 });
      // the opening must stay wide (moving a mushroom can close it)
      const K1 = blankK(P); applyStep(P, K1, { safe: [s], mines: [] });
      if (realOpen(P, K1) < minOpen) break;
    }
  }
  return null;
}

// ------------------------------------------------------------------ difficulty and the ★3 time
// D: the work the board asks for — cells to tap, and the thinking per technique (a pair reading costs more than a basic one,
// a chain more, a count the most), over the size; used for the order of the stages and the target times
function metrics(P, r) {
  r = r || solveFrom(P);
  const c = r.cnt, D = r.clicks * 0.15 + c[1] * 0.12 + c[2] * 1.1 + c[3] * 2.6 + c[4] * 4;
  return { D: Math.round(D * 10) / 10, k: r.tech, clicks: r.clicks, cnt: c };
}
// target time (ms): a focused first try, 6 in 10 reach it: a tap ~0.55 s, the reading per step by technique, a short look at the start
function parTime(P, r) {
  r = r || solveFrom(P);
  const c = r.cnt, flags = P.n * 0.35;   // most players flag some of the mushrooms
  const t = 1.6 + r.clicks * 0.62 + flags * 0.5 + c[1] * 0.42 + c[2] * 2.4 + c[3] * 5.5 + c[4] * 8;
  return Math.round(t * 1.25 * 1000);
}

// ------------------------------------------------------------------ daily (built on the device: same seed → same board)
// GEN_V names this generator; changing the generator changes future dailies only (the date is part of the seed).
const GEN_V = 4;   // 4 (2026-12-05): today's boards are hive boards (ハチの巣版) — a small hexagon, a comb, a bigger comb
const GEN_V_OLD = 3;   // 3 (2026-12-05): the square tiers one step easier (ユーザー「デイリーが全体的に難しすぎる」)
const DAILY = {
  // easy: the basic reading only on a small hexagon; normal: a comb with a few more readings; hard: a bigger comb that needs more than
  // the basic reading once (a pair, a chain or the count) — kept a step below the stage masters (2026-12-05「デイリーは易しめに」)
  e: { g: 'x', w: 9, h: 9, n: 8, t: 1, need: r => r.cnt[1] >= 5 && r.clicks >= 4 },
  m: { g: 'c', w: 8, h: 11, n: 13, t: 4, need: r => r.cnt[1] >= 10 && r.clicks >= 6 },
  h: { g: 'c', w: 9, h: 13, n: 21, t: 4, need: r => r.cnt[2] + r.cnt[3] + r.cnt[4] >= 1 && r.cnt[1] >= 14 },
};
function daily(date, tier) {
  const D = DAILY[tier];
  for (let k = 0; k < 40; k++) {
    const seed = hash('mines:' + GEN_V + ':' + date + ':' + tier + ':' + k);
    // (2026-12-05 独立レビュー14) ふつう no longer needs the count of bees left — from tomorrow (today's boards stay as they were played)
    const mt = tier === 'm' && date >= '2026-12-06' ? 3 : D.t;
    const P = generate({ w: D.w, h: D.h, g: D.g || '', n: D.n, seed, maxTech: mt, accept: (P0, r) => D.need(r) && (mt > 1 || r.cnt[2] === 0), tries: 30 });
    if (P) { P.id = 'd:' + date + ':' + tier; const r = solveFrom(P); P.d = metrics(P, r).D; P.tm = Math.round(parTime(P, r) / 100); return P; }
  }
  return generate({ w: D.w, h: D.h, g: D.g || '', n: D.n, seed: hash('mines:fallback:' + date + tier), maxTech: 4 });
}
// time attack: a fresh board each try (a random seed), the same sizes as the three daily tiers
function timeAttack(tier, seed) {
  const D = TA[tier];
  for (let k = 0; k < 40; k++) { const P = generate({ w: D.w, h: D.h, g: D.g || '', n: D.n, seed: (seed + k * 7919) >>> 0, maxTech: 4, tries: 30 }); if (P) return P; }
  return null;
}
const TA = { s: { w: 8, h: 10, n: 12 }, m: { w: 9, h: 14, n: 25 }, l: { w: 10, h: 18, n: 40 }, l2: { w: 10, h: 15, n: 34 },   // (2026-12-06) the big square board is l2 (10×15: a phone's cells were under 32 px at 10×18); l stays for the old records only, its own ranking (mines/ta/l)
  // the hive (2026-12-05): small hexagon · long comb · big comb, and the other shapes (flower, heart, donut)
  hs: { g: 'x', w: 9, h: 9, n: 9 }, hm: { g: 'c', w: 9, h: 13, n: 19 }, hl: { g: 'c', w: 10, h: 17, n: 32 },
  hf: { g: 'f', w: 11, h: 11, n: 9 }, hh: { g: 'h', w: 11, h: 10, n: 10 }, hd: { g: 'd', w: 11, h: 11, n: 14 } };

// (2026-12-11 ユーザー「全てのパズルゲームで、ルールを追加した場合はデイリーのふつう〜難しいに取り入れて欲しい（入って無い普通のステージ
// だけの日があってもよい）」) 変わり種の日: shared/dailyvar.js picks the days and the rule (ふつう 3 days a week, むずかしい 4, two days a week
// ordinary for both); the boards come from daily-var.json (tools/gen-daily-var.js: pools per tier and rule, the tier's own difficulty).
// A rule added later: a new entry from a future date (the days before keep theirs) and its pools.
const DVAR_PLAN = [{ from: '2026-12-12', m: ['shape', 'line', 'axis', 'far', 'ring'], h: ['shape', 'line', 'axis', 'far', 'ring', 'mix'] }];
const DSUB = 2;   // (2026-12-05) the daily cache's sub-version: 2 = ふつう without the count from 2026-12-06 (a board kept from before is made again)
const API = { DSUB, rng, hash, nbrs, geom, shapeMask, toAx, hexDist, blankK, pack, parse, finish, newState, reveal, chord, solved, frontierCons, step, forced, enumGroup, groupsOf, applyStep, knowFrom, solveFrom, hint, generate, metrics, parTime, daily, DAILY, timeAttack, TA, GEN_V, DVAR_PLAN };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.MinesEngine = API;
})(typeof window !== 'undefined' ? window : globalThis);
