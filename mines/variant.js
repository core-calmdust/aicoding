/* はちみつスイーパー — 変わり種 (variant rules, 2026-12-08 ユーザー「形状ではなく、特殊なマップチップがあったりとか、ゲームとして幅が出るようなやつ」).
   Hive boards (hexagonal cells) with one extra rule each. Every board is made so that it can be solved by reasoning alone, by the
   solver below (the same four techniques as the stages, generalised: a number is a constraint "the bees in these cells, each counted
   with its weight, add up to one of these values"), and only boards where the rule is really used are kept.
     pot    蜜つぼ    marked cells (seen from the start) — a bee in a pot counts 2 in the numbers around it
     bud    つぼみ    some safe cells open as a bud: no number at all (they say nothing)
     far    遠見の花  some safe cells open as a sunflower: its number counts the bees within two cells (18 around it)
     prank  いたずら  some safe cells open as a prank: its number is one off — one more or one less than the bees around it
     zone   花壇      flower beds (seen from the start) with the number of bees inside each
     line   光の道    some safe cells open as a beam: its number counts the bees in a straight line, the way its arrow points
   A variant board is an ordinary MinesEngine puzzle plus: v (rule), mk (per cell: 0 · 1 pot · 2 bud · 3 far · 4 prank), pk (prank:
   −1 / +1), zones [{ c: cells, n }], view (the cells each number counts), wt (a bee's weight), stop (cells that never cascade).
   The play helpers (reveal / chord / hint / solved) of the engine look at P.stop / P.vchord / P.vhint, so the board and the page
   play a variant through the same calls. Packed: the engine's form + v, mk ('<cell><type>' base 36, 3 chars each), pk ('+'/'−' per
   prank cell, in cell order), z (zones: cells in base 36, 2 chars each, joined by '.'). No DOM: page and node. */
(function (root) {
'use strict';
const E = root.MinesEngine || (typeof require !== 'undefined' ? require('./engine.js') : null);
const RULES = ['pot', 'bud', 'far', 'prank', 'zone', 'line', 'star', 'axis', 'ring', 'fan', 'wall', 'rows'];
const MK = { pot: 1, bud: 2, far: 3, prank: 4, line: 5, star: 6, axis: 7, ring: 8, fan: 9, chain: 10, apart: 11 };
// (2026-12-08 third round, ユーザー「ルールが複雑すぎる。アイディアの光るルールを」: the number still counts the six cells round it — nothing
// far to trace — and its mark adds one fact about how those bees sit)
//   chain  つながり  the bees round this number sit side by side, in one unbroken run
//   apart  ばらばら  no two of the bees round this number are side by side
// the six places round a cell, in turn (−1: off the board), and the two facts
function ringOf(P, i) { const x = i % P.w, y = (i / P.w) | 0, out = []; for (let q = 0; q < 6; q++) { const [dx, dy] = HEX_D[y & 1][ROUND[q]], X = x + dx, Y = y + dy, j = Y * P.w + X; out.push(X < 0 || Y < 0 || X >= P.w || Y >= P.h || (P.on && !P.on[j]) ? -1 : j); } return out; }
const isChain = a => { let n = 0, cut = 0; for (let q = 0; q < 6; q++) { if (a[q]) { n++; if (!a[(q + 1) % 6]) cut++; } } return n <= 1 || n === 6 || cut === 1; };
const isApart = a => { for (let q = 0; q < 6; q++) if (a[q] && a[(q + 1) % 6]) return false; return true; };
const shapeOk = (P, i, mines) => { const a = ringOf(P, i).map(j => j >= 0 && mines[j] ? 1 : 0); return P.mk[i] === 10 ? isChain(a) : P.mk[i] === 11 ? isApart(a) : true; };
// (2026-12-08 second round, ユーザー「直線的に推理出来ないルールは実装すべきではない」: every clue is an exact count)
//   star  ほしの目    a safe cell opens as a star: its number counts the bees on all six straight lines from it, to the edges
//   axis  てんびん    a safe cell opens as a balance: its number counts one straight line both ways (an axis)
//   ring  ドーナツ    a safe cell opens as a ring: its number counts only the 12 cells two away (not the 6 around it)
//   fan   うちわ      a safe cell opens as a fan: its number counts only the 3 cells on the side it faces
//   wall  仕切り      walls between some neighbouring cells, seen from the start: no number counts across a wall
//   rows  列のヒント  some rows show at their end how many bees they hold
// the six ways in turn round the compass (E, NE, NW, W, SW, SE as indices into HEX_D): a fan's three, an axis's two halves
const ROUND = [0, 3, 2, 1, 4, 5], OPP = [1, 0, 5, 4, 3, 2];
// the six ways on the hive (the engine's order: E, W, NW, NE, SW, SE; odd rows sit half a cell to the right)
const HEX_D = [[[1, 0], [-1, 0], [-1, -1], [0, -1], [-1, 1], [0, 1]], [[1, 0], [-1, 0], [0, -1], [1, -1], [0, 1], [1, 1]]];
// a fan's three cells: the way d (a ROUND index) and the two beside it
function fanOf(P, i, d) { const x = i % P.w, y = (i / P.w) | 0, out = []; for (const k of [d + 5, d, d + 1]) { const [dx, dy] = HEX_D[y & 1][ROUND[k % 6]], X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= P.w || Y >= P.h) continue; const j = Y * P.w + X; if (P.on && !P.on[j]) continue; out.push(j); } return out; }
function lineOf(P, i, d) { const out = []; let x = i % P.w, y = (i / P.w) | 0; for (;;) { const [dx, dy] = HEX_D[y & 1][d]; x += dx; y += dy; if (x < 0 || y < 0 || x >= P.w || y >= P.h) break; const j = y * P.w + x; if (P.on && !P.on[j]) break; out.push(j); } return out; }
const b36 = n => n.toString(36).padStart(2, '0');

// the cells within two of a cell (hive: the 6 around and the 12 beyond)
function far2(nb, i) { const s = new Set(); nb[i].forEach(j => { s.add(j); nb[j].forEach(k => s.add(k)); }); s.delete(i); return [...s].sort((a, b) => a - b); }

// ------------------------------------------------------------------ the puzzle
function finishV(P) {
  E.finish(P);
  const N = P.N, mk = P.mk || (P.mk = new Uint8Array(N)), pk = P.pk || (P.pk = new Int8Array(N)), dir = P.dir || (P.dir = new Int8Array(N));
  P.view = []; P.wt = new Uint8Array(N); P.stop = new Uint8Array(N);
  const walls = P.walls || (P.walls = new Set()), cut = (a, b) => walls.has(a < b ? a + ',' + b : b + ',' + a);
  P.vsp = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    P.wt[i] = P.v === 'pot' && mk[i] === 1 ? 2 : 1;
    let v;
    switch (mk[i]) {
      case 3: v = far2(P.nb, i); break;
      case 5: v = lineOf(P, i, dir[i]); break;
      case 6: v = [0, 1, 2, 3, 4, 5].flatMap(d => lineOf(P, i, d)); break;
      case 7: v = lineOf(P, i, dir[i]).concat(lineOf(P, i, OPP[dir[i]])); break;
      case 8: { const n1 = new Set(P.nb[i]); v = far2(P.nb, i).filter(j => !n1.has(j)); break; }
      case 9: v = fanOf(P, i, dir[i]); break;
      default: v = walls.size ? P.nb[i].filter(j => !cut(i, j)) : P.nb[i];
    }
    P.view.push(v); if (mk[i] >= 2) P.stop[i] = 1;
    if (mk[i] >= 3 || v.length !== P.nb[i].length) P.vsp[i] = 1;
  }
  if (walls.size) P.fnb = P.view; else delete P.fnb;
  const num = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    if (P.mines[i] || (P.on && !P.on[i])) continue;
    if (mk[i] === 2) continue;   // a bud says nothing
    let c = 0; for (const j of P.view[i]) if (P.mines[j]) c += P.wt[j];
    if (mk[i] === 4) {   // a prank: one off, kept inside what the cells could hold
      let max = 0; for (const j of P.view[i]) max += P.wt[j];
      if (!pk[i]) pk[i] = 1;
      if (c + pk[i] < 0) pk[i] = 1; if (c + pk[i] > max) pk[i] = -1;
      c += pk[i];
    }
    num[i] = c;
  }
  P.num = num;
  P.zones = (P.zones || []).map(z => ({ c: z.c, row: z.row, n: z.c.reduce((a, j) => a + P.mines[j], 0) }));
  P.zid = new Int16Array(N).fill(-1); P.zones.forEach((z, k) => z.c.forEach(j => { P.zid[j] = k; }));
  P.vchord = vchord; P.vhint = vhint;
  return P;
}
function pack(P) {
  const J = E.pack(P); J.v = P.v;
  let m = '', p = '', dr = ''; for (let i = 0; i < P.N; i++) if (P.mk[i]) { m += b36(i) + P.mk[i].toString(36); if (P.mk[i] === 4) p += P.pk[i] > 0 ? '+' : '-'; if (P.mk[i] === 5 || P.mk[i] === 7 || P.mk[i] === 9) dr += P.dir[i]; }
  if (m) J.mk = m; if (p) J.pk = p; if (dr) J.dr = dr;
  if (P.walls && P.walls.size) J.wl = [...P.walls].map(e => e.split(',').map(x => b36(+x)).join('')).join('');
  if (P.rows) J.rw = P.rows.join('.');
  if (P.zones && P.zones.length && !P.rows) J.z = P.zones.map(z => z.c.map(b36).join('')).join('.');
  if (P.sp != null) J.sp = P.sp;
  return J;
}
function parse(J) {
  const w = J.w, h = J.h, N = w * h, mines = new Uint8Array(N), mk = new Uint8Array(N), pk = new Int8Array(N), dir = new Int8Array(N);
  for (let i = 0; i + 1 < J.m.length; i += 2) mines[parseInt(J.m.slice(i, i + 2), 36)] = 1;
  let q = 0, qd = 0; const ps = J.pk || '', ds = J.dr || '';
  if (J.mk) for (let i = 0; i + 2 < J.mk.length + 1; i += 3) { const c = parseInt(J.mk.slice(i, i + 2), 36), t = parseInt(J.mk[i + 2], 36); mk[c] = t; if (t === 4) pk[c] = ps[q++] === '-' ? -1 : 1; if (t === 5 || t === 7 || t === 9) dir[c] = +ds[qd++]; }
  const zones = J.z ? J.z.split('.').map(s => { const c = []; for (let i = 0; i + 1 < s.length; i += 2) c.push(parseInt(s.slice(i, i + 2), 36)); return { c }; }) : [];
  const walls = new Set(); if (J.wl) for (let i = 0; i + 3 < J.wl.length + 1; i += 4) { const a = parseInt(J.wl.slice(i, i + 2), 36), b = parseInt(J.wl.slice(i + 2, i + 4), 36); walls.add(a < b ? a + ',' + b : b + ',' + a); }
  const rows = J.rw ? J.rw.split('.').map(Number) : null;
  if (rows) rows.forEach(y => { const c = []; for (let x = 0; x < w; x++) c.push(y * w + x); zones.push({ c, row: y }); });
  return finishV({ w, h, g: J.g || '', s: J.s[1] * w + J.s[0], mines, mk, pk, dir, zones, walls, rows, v: J.v, d: J.d, k: J.k, c: J.c, tm: J.tm || 0, id: J.id || null, sp: J.sp });
}

// ------------------------------------------------------------------ constraints and the solver
// K: 0 hidden · 1 opened · 2 known bee. A constraint: { c: hidden cells, w: their weights, A: the sums allowed, at: the number's
// cell (zones: −1 − zone), sp: the rule is in it }
function consOf(P, K) {
  const out = [];
  for (let i = 0; i < P.N; i++) {
    if (K[i] !== 1 || P.mines[i] || P.mk[i] === 2 || (P.on && !P.on[i])) continue;
    let m = 0; const c = [], w = [];
    for (const j of P.view[i]) { if (K[j] === 2) m += P.wt[j]; else if (K[j] === 0) { c.push(j); w.push(P.wt[j]); } }
    if (!c.length) continue;
    const vals = P.mk[i] === 4 ? [P.num[i] - 1, P.num[i] + 1] : [P.num[i]];
    const C = { c, w, A: vals.map(v => v - m).filter(v => v >= 0), at: i, sp: !!P.vsp[i] || w.some(x => x > 1) };
    if (P.mk[i] === 10 || P.mk[i] === 11) {   // the shape: the ring's places as known bee (1), known safe or off the board (0), or the place of a hidden cell in c
      const ring = ringOf(P, i), base = ring.map(j => j >= 0 && K[j] === 2 ? 1 : 0), at = ring.map(j => j >= 0 && K[j] === 0 ? c.indexOf(j) : -1), test = P.mk[i] === 10 ? isChain : isApart;
      C.pred = bits => test(base.map((b, q) => at[q] >= 0 ? bits[at[q]] : b));
    }
    out.push(C);
  }
  (P.zones || []).forEach((z, k) => {
    let m = 0; const c = []; z.c.forEach(j => { if (K[j] === 2) m++; else if (K[j] === 0) c.push(j); });
    if (c.length) out.push({ c, w: c.map(() => 1), A: [z.n - m], at: -1 - k, sp: true });
  });
  // (2026-12-08 third round: rules about the bees themselves, said in one line)
  //   alone  ひとりぼっち  no two bees are next to each other
  //   pair   なかよし      every bee has exactly one bee next to it (they live in twos)
  //   room   へや          the board is cut into rooms, and every room holds exactly one bee (zones, n = 1)
  // told to the solver per hidden cell on the frontier (next to an opened cell or a known bee): the cell weighs 7, the hidden cells
  // round it 1 each — "not a bee, or a bee with the right company"
  if (P.v === 'alone' || P.v === 'pair') {
    const pair = P.v === 'pair';
    for (let i = 0; i < P.N; i++) {
      if (P.on && !P.on[i]) continue;
      if (K[i] === 2 && pair) { let m = 0; const c = []; for (const j of P.nb[i]) { if (K[j] === 2) m++; else if (K[j] === 0) c.push(j); } if (c.length) out.push({ c, w: c.map(() => 1), A: [1 - m].filter(v => v >= 0), at: -1000 - i, sp: true, bee: i }); continue; }
      if (K[i] !== 0) continue;
      let m = 0, front = false; const c = [i], w = [7];
      for (const j of P.nb[i]) { if (K[j] === 2) { m++; front = true; } else if (K[j] === 0) { c.push(j); w.push(1); } else if (!P.on || P.on[j]) front = true; }
      if (!front) continue;
      const A = [0, 1, 2, 3, 4, 5, 6].slice(0, c.length);   // not a bee: anything round it
      if (pair) { if (m <= 1) A.push(7 + 1 - m); } else if (m === 0) A.push(7);   // a bee: one more bee beside it (pair) / none (alone)
      out.push({ c, w, A, at: -1000 - i, sp: true, cell: i });
    }
  }
  return out;
}
// every arrangement of the cells of some constraints that fits them all: per cell how many arrangements hold a bee, the total, and
// the arrangements by their number of bees (byK, cellK: for the count of bees left)
function enumC(list, budget) {
  const cells = [], idx = new Map();
  list.forEach(C => C.c.forEach(c => { if (!idx.has(c)) { idx.set(c, cells.length); cells.push(c); } }));
  if (cells.length > 72) return null;
  const C = list.map(x => ({ c: x.c.map(c => idx.get(c)), w: x.w, A: x.A, pred: x.pred })), left = C.map(x => x.c.length);
  const cellOf = cells.map(() => []); C.forEach((x, k) => x.c.forEach((ci, q) => cellOf[ci].push([k, x.w[q]])));
  const cur = new Int32Array(C.length), rem = new Int32Array(C.length); C.forEach((x, k) => { rem[k] = x.w.reduce((a, b) => a + b, 0); });
  const val = new Int8Array(cells.length), mineCnt = new Array(cells.length).fill(0), byK = new Map(), cellK = cells.map(() => new Map());
  let total = 0, nodes = 0, mines = 0, aborted = false;
  const fits = k => { const lo = cur[k], hi = cur[k] + rem[k]; for (const a of C[k].A) if (a >= lo && a <= hi) return true; return false; };
  const rec = i => {
    if (aborted) return; if (++nodes > budget) { aborted = true; return; }
    if (i === cells.length) { total++; byK.set(mines, (byK.get(mines) || 0) + 1); for (let k = 0; k < cells.length; k++) if (val[k]) { mineCnt[k]++; cellK[k].set(mines, (cellK[k].get(mines) || 0) + 1); } return; }
    for (let v = 0; v <= 1; v++) {
      for (const [k, w] of cellOf[i]) { cur[k] += v * w; rem[k] -= w; left[k]--; }
      let ok = true; for (const [k] of cellOf[i]) if (!fits(k)) { ok = false; break; }
      val[i] = v;
      // a clue about the shape (つながり・ばらばら): checked once all its cells are set
      if (ok) for (const [k] of cellOf[i]) if (C[k].pred && left[k] === 0 && !C[k].pred(C[k].c.map(ci => val[ci]))) { ok = false; break; }
      if (ok) { mines += v; rec(i + 1); mines -= v; }
      val[i] = 0;
      for (const [k, w] of cellOf[i]) { cur[k] -= v * w; rem[k] += w; left[k]++; }
    }
  };
  rec(0);
  if (aborted || !total) return null;
  return { cells, mineCnt, total, byK, cellK };
}
// the same knowledge without the rule: special numbers say nothing, shape marks only count (the evaluation asks "would the player be stuck without the rule?")
const consPlain = (P, K) => consOf(P, K).filter(C => C.pred || !C.sp).map(C => C.pred ? Object.assign({}, C, { pred: null, sp: false }) : C);
const forcedOf = r => { const safe = [], mines = []; r.cells.forEach((c, k) => { if (r.mineCnt[k] === 0) safe.push(c); else if (r.mineCnt[k] === r.total) mines.push(c); }); return { safe, mines }; };
function step(P, K, opts) {
  const maxT = (opts && opts.maxTech) || 4, budget = (opts && opts.budget) || 300000;
  const cons = (opts && opts.cons) || consOf(P, K);
  // 1 one number (or one bed) alone
  for (const C of cons) { const r = enumC([C], budget); if (!r) continue; const f = forcedOf(r); if (f.safe.length || f.mines.length) {
    // a shape mark counts as "the rule was used" only when the count alone would not have said as much
    let sp = C.sp; if (C.pred) { const r0 = enumC([Object.assign({}, C, { pred: null })], budget), f0 = r0 ? forcedOf(r0) : { safe: [], mines: [] }; sp = f0.safe.length !== f.safe.length || f0.mines.length !== f.mines.length; }
    return { tech: 1, safe: f.safe, mines: f.mines, from: [C.at].filter(x => x >= 0), sp }; } }
  if (maxT < 2) return null;
  // 2 two that share cells
  const byCell = new Map(); cons.forEach((C, k) => C.c.forEach(j => { if (!byCell.has(j)) byCell.set(j, []); byCell.get(j).push(k); }));
  for (let a = 0; a < cons.length; a++) {
    const seen = new Set();
    for (const j of cons[a].c) for (const b of byCell.get(j)) {
      if (b <= a || seen.has(b)) continue; seen.add(b);
      const r = enumC([cons[a], cons[b]], budget); if (!r) continue; const f = forcedOf(r);
      if (f.safe.length || f.mines.length) return { tech: 2, safe: f.safe, mines: f.mines, from: [cons[a].at, cons[b].at].filter(x => x >= 0), sp: cons[a].sp || cons[b].sp };
    }
  }
  if (maxT < 3) return null;
  // 3 a whole group linked by shared cells
  const groups = E.groupsOf(cons, byCell), sols = [];
  for (const g of groups) {
    const r = enumC(g.map(k => cons[k]), budget * 3); sols.push(r); if (!r) continue;
    const f = forcedOf(r);
    if (f.safe.length || f.mines.length) return { tech: 3, safe: f.safe, mines: f.mines, from: [...new Set(g.map(k => cons[k].at))].filter(x => x >= 0), sp: g.some(k => cons[k].sp) };
  }
  if (maxT < 4 || sols.some(s => !s)) return null;
  // 4 the bees left
  let known = 0; for (let i = 0; i < P.N; i++) if (K[i] === 2) known++;
  const R = P.n - known, front = new Set(); sols.forEach(s => s.cells.forEach(c => front.add(c)));
  const inner = []; for (let i = 0; i < P.N; i++) if (K[i] === 0 && !front.has(i) && (!P.on || P.on[i])) inner.push(i);
  const comb = skip => { let d = new Map([[0, 1]]); sols.forEach((s, j) => { if (j === skip) return; const nd = new Map(); for (const [t0, w0] of d) for (const [k, w1] of s.byK) nd.set(t0 + k, (nd.get(t0 + k) || 0) + w0 * w1); d = nd; }); return d; };
  const okT = [...comb(-1).keys()].filter(T => R - T >= 0 && R - T <= inner.length);
  if (!okT.length) return null;
  const safe = [], mines = [];
  if (inner.length) { if (okT.every(T => R - T === 0)) safe.push(...inner); else if (okT.every(T => R - T === inner.length)) mines.push(...inner); }
  sols.forEach((s, gi) => {
    const od = comb(gi), fitK = new Set(); for (const [k] of s.byK) for (const [t0] of od) { const T = k + t0; if (R - T >= 0 && R - T <= inner.length) fitK.add(k); }
    s.cells.forEach((c, ci) => { let anyM = false, anyS = false; for (const k of fitK) { const m = s.cellK[ci].get(k) || 0, tot = s.byK.get(k); if (m > 0) anyM = true; if (m < tot) anyS = true; } if (fitK.size && !anyM) safe.push(c); else if (fitK.size && !anyS) mines.push(c); });
  });
  if (safe.length || mines.length) return { tech: 4, safe: [...new Set(safe)], mines: [...new Set(mines)], from: [], sp: cons.some(C => C.sp) };
  return null;
}
// opening a cell as the player's tap does: a plain 0 opens its neighbours; a bud, a sunflower or a prank never spreads
function applyStep(P, K, s) {
  s.mines.forEach(i => { K[i] = 2; });
  const flood = i => { const q = [i]; K[i] = 1; for (let k = 0; k < q.length; k++) { const c = q[k]; if (P.num[c] || P.stop[c]) continue; for (const j of (P.fnb || P.nb)[c]) if (K[j] === 0) { K[j] = 1; q.push(j); } } };
  s.safe.forEach(i => { if (P.mines[i]) throw new Error('variant solver error'); if (K[i] !== 1) flood(i); });
}
const realOpen = (P, K) => { let o = 0; for (let i = 0; i < P.N; i++) if (K[i] === 1) o++; return o - (P.voids || 0); };
function solveFrom(P, opts) {
  const K = E.blankK(P); applyStep(P, K, { safe: [P.s], mines: [] });
  const cnt = [0, 0, 0, 0, 0]; let clicks = 1, tech = 1, sp = 0, guard = 0; const steps = [];
  for (;;) {
    if (realOpen(P, K) >= P.safe) return { ok: true, steps, tech, cnt, clicks, sp };
    const s = step(P, K, opts);
    if (!s) return { ok: false, steps, tech, cnt, clicks, sp, K };
    if (opts && opts.keys && s.sp) s.key = !step(P, K, Object.assign({}, opts, { cons: consPlain(P, K) }));   // without the rule: nothing to do here
    // (buds) a deduction the bud made harder: it decides a cell next to an opened bud (the clue that is missing there)
    if (P.v === 'bud' && s.tech >= 2 && s.safe.concat(s.mines).some(c => P.nb[c].some(j => K[j] === 1 && P.mk[j] === 2))) s.sp = true;
    cnt[s.tech]++; tech = Math.max(tech, s.tech); if (s.sp) sp++;
    s.safe.forEach(i => { if (K[i] !== 1) { clicks++; applyStep(P, K, { safe: [i], mines: [] }); } });
    applyStep(P, K, { safe: [], mines: s.mines });
    steps.push({ tech: s.tech, n: s.safe.length + s.mines.length, sp: !!s.sp, key: !!s.key });
    if (++guard > P.N * 4) return { ok: false, steps, tech, cnt, clicks, sp, K };
  }
}

// ------------------------------------------------------------------ play: chord and hint (called by the engine's own)
// chord on a plain number, a sunflower or a beam: when the flags it counts (a pot's flag counting 2) make its number, open the rest
// it counts (a prank's number is one off, so it never chords; a bud has none)
function vchord(P, st, i) {
  if (!st.open[i] || P.mines[i] || P.mk[i] === 2 || P.mk[i] === 4 || !P.num[i]) return null;
  let f = 0; const hid = [];
  for (const j of P.view[i]) { if (st.flag[j]) f += P.wt[j]; else if (!st.open[j]) hid.push(j); }
  if (f !== P.num[i] || !hid.length) return null;
  const out = [];
  for (const j of hid) if (P.mines[j]) { st.boom = j; out.push({ i: j, d: 0, boom: 1 }); return out; }
  hid.forEach(j => E.reveal(P, st, j).forEach(o => { out.push({ i: o.i, d: o.d + 1 }); }));
  return out;
}
// the shape mark (つながり・ばらばら) a step leans on: the one of the numbers it reads whose mark, taken away, would leave less
// decided (−1: the counts alone say it — the hint then speaks of the numbers only)
function shapeUse(P, K, s) {
  const ms = (s.from || []).filter(i => P.mk[i] === 10 || P.mk[i] === 11); if (!ms.length) return -1;
  const cons = consOf(P, K).filter(C => s.from.includes(C.at)), cnt = r => { if (!r) return 0; const f = forcedOf(r); return f.safe.length + f.mines.length; };
  const all = cnt(enumC(cons, 900000));
  for (const m of ms) if (cnt(enumC(cons.map(C => C.at === m ? Object.assign({}, C, { pred: null }) : C), 900000)) < all) return m;
  return -1;
}
function vhint(P, st) {
  for (let i = 0; i < P.N; i++) if (st.flag[i] && !P.mines[i] && (P.view[i].some(j => st.open[j]) || P.nb[i].some(j => st.open[j]) || P.zid[i] >= 0)) return { tech: 0, wrongFlag: i, safe: [], mines: [], from: [] };
  const K = E.knowFrom(P, st.open);
  const s = step(P, K); if (!s) return null;
  s.shape = shapeUse(P, K, s);
  s.mines = s.mines.filter(i => !st.flag[i]);
  if (!s.safe.length && !s.mines.length) { const K2 = new Uint8Array(K); for (let i = 0; i < P.N; i++) if (st.flag[i] && P.mines[i]) K2[i] = 2; const s2 = step(P, K2); if (s2) { s2.shape = shapeUse(P, K2, s2); s2.mines = s2.mines.filter(i => !st.flag[i]); return s2; } }
  return s;
}

// ------------------------------------------------------------------ the generator
// o: { v, g, w, h, n, seed, rate (marked cells, of the free ones), zones: [count, min size, max size], minSp (steps that use the rule),
//      maxTech, need(r) }
function generate(o) {
  const w = o.w, h = o.h, g = o.g || 'c', N = w * h, n = o.n, R = E.rng(o.seed >>> 0), G = E.geom(g, w, h), nb = G.nb, on = G.on;
  const cells = N - G.voids, minOpen = Math.max(8, Math.ceil((cells - n) * 0.145)), full = 6;
  const starts = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if ((on && !on[i]) || nb[i].length < full) continue; if (x >= Math.floor(w * .25) && x < Math.ceil(w * .75) && y >= Math.floor(h * .25) && y < Math.ceil(h * .75)) starts.push(i); }
  const opened0 = P => { const K = E.blankK(P); applyStep(P, K, { safe: [P.s], mines: [] }); return realOpen(P, K); };
  for (let attempt = 0; attempt < (o.tries || 80); attempt++) {
    const s = starts[R.int(starts.length)], keep = new Uint8Array(N); keep[s] = 1; nb[s].forEach(j => { keep[j] = 1; });
    const free = []; for (let i = 0; i < N; i++) if (!keep[i] && (!on || on[i])) free.push(i);
    for (let i = free.length - 1; i > 0; i--) { const j = R.int(i + 1), t = free[i]; free[i] = free[j]; free[j] = t; }
    const mines = new Uint8Array(N); let roomZ = null;
    if (o.v === 'alone') { let k = 0; for (const i of free) { if (k >= n) break; if (nb[i].some(j => mines[j])) continue; mines[i] = 1; k++; } if (k < n) continue; }
    else if (o.v === 'pair') { let k = 0; for (const i of free) { if (k >= n - 1) break; if (mines[i] || nb[i].some(j => mines[j])) continue; const js = nb[i].filter(j => !keep[j] && (!on || on[j]) && !mines[j] && !nb[j].some(q => q !== i && mines[q])); if (!js.length) continue; const j = js[R.int(js.length)]; mines[i] = 1; mines[j] = 1; k += 2; } if (k < n - 1) continue; }
    else if (o.v === 'room') {   // rooms grown from seeds spread over the board, about o.size cells each; one bee in each, outside the start
      const live = []; for (let i = 0; i < N; i++) if (!on || on[i]) live.push(i);
      const cnt = Math.max(2, Math.round(live.length / (o.size || 6))), room = new Int16Array(N).fill(-1), order = live.slice();
      for (let i = order.length - 1; i > 0; i--) { const j = R.int(i + 1), t = order[i]; order[i] = order[j]; order[j] = t; }
      const seeds = []; for (const i of order) { if (seeds.length >= cnt) break; if (seeds.some(q => q === i || nb[q].includes(i))) continue; seeds.push(i); }
      const cells = seeds.map((q, k) => { room[q] = k; return [q]; });
      for (let left = live.length - seeds.length, guard = 0; left > 0 && guard < N * 4; guard++) {   // the smallest room that can still grow takes a free cell beside it
        let best = -1; cells.forEach((c, k) => { if ((best < 0 || c.length < cells[best].length || (c.length === cells[best].length && R() < .5)) && c.some(a => nb[a].some(b => room[b] < 0 && (!on || on[b])))) best = k; });
        if (best < 0) break;
        const fr = []; cells[best].forEach(a => nb[a].forEach(b => { if (room[b] < 0 && (!on || on[b]) && !fr.includes(b)) fr.push(b); }));
        const b = fr[R.int(fr.length)]; room[b] = best; cells[best].push(b); left--;
      }
      if (live.some(i => room[i] < 0)) continue;
      let ok = true; cells.forEach(c => { const f = c.filter(a => !keep[a]); if (!f.length) { ok = false; return; } mines[f[R.int(f.length)]] = 1; });
      if (!ok) continue;
      roomZ = cells.map(c => ({ c: c.sort((a, b) => a - b) }));
    }
    else for (let k = 0; k < n; k++) mines[free[k]] = 1;
    const ruleB = o.v === 'alone' || o.v === 'pair' || o.v === 'room';
    const mk = new Uint8Array(N), pk = new Int8Array(N), dir = new Int8Array(N), walls = new Set(); let zones = [], rows = null;
    if (o.v === 'pot') {   // pots: a third on bees, the rest on free cells
      const np = Math.round(free.length * o.rate), onB = free.filter(i => mines[i]), off = free.filter(i => !mines[i]);
      onB.slice(0, Math.round(np / 3)).forEach(i => { mk[i] = 1; }); off.slice(0, np - Math.round(np / 3)).forEach(i => { mk[i] = 1; });
    } else if (o.v === 'zone') {
      const [cnt, lo, hi] = o.zones, used = new Uint8Array(N); keep.forEach((v, i) => { if (v) used[i] = 1; });
      for (let z = 0, tries = 0; z < cnt && tries < 200; tries++) {
        const seed = free[R.int(free.length)]; if (used[seed]) continue;
        const size = lo + R.int(hi - lo + 1), c = [seed]; used[seed] = 1;
        while (c.length < size) { const fr = []; c.forEach(a => nb[a].forEach(b => { if (!used[b] && (!on || on[b]) && !fr.includes(b)) fr.push(b); })); if (!fr.length) break; const b = fr[R.int(fr.length)]; used[b] = 1; c.push(b); }
        if (c.length < lo) { c.forEach(a => { used[a] = 0; }); continue; }
        // a bed keeps a cell of air round it (beds never touch: their outlines stay apart)
        c.forEach(a => nb[a].forEach(b => { used[b] = 1; }));
        zones.push({ c: c.sort((a, b) => a - b) }); z++;
      }
    } else if (o.v === 'wall') {   // walls: a share of the edges between two live cells (never round the start)
      for (let i = 0; i < N; i++) { if (on && !on[i]) continue; for (const j of nb[i]) if (j > i && !(keep[i] && keep[j]) && R() < o.rate) walls.add(i + ',' + j); }
    } else if (o.v === 'rows') {   // row clues: a share of the rows, spread over the board
      const ys = [...Array(h).keys()]; for (let k = ys.length - 1; k > 0; k--) { const j = R.int(k + 1), t = ys[k]; ys[k] = ys[j]; ys[j] = t; }
      rows = ys.slice(0, Math.max(1, Math.round(h * o.rate))).sort((a, b) => a - b);
    } else {   // bud · far · prank · line · star · axis · ring · fan: on safe cells away from the start
      // (mix: each marked cell takes one of the rules in o.mix, at random)
      const t0 = MK[o.v], cand = free.filter(i => !mines[i]); cand.slice(0, Math.round(cand.length * o.rate)).forEach(i => {
        const Q = { w, h, on }, nm = o.mix ? o.mix[R.int(o.mix.length)] : o.v, t = o.mix ? MK[nm] || 0 : t0;
        let tt = t;
        if (t === 10 || t === 11 || nm === 'shape') { const a = ringOf(Q, i).map(j => j >= 0 && mines[j] ? 1 : 0), nn = a.reduce((x, y) => x + y, 0); if (nn < 2) return; if (nm === 'shape') tt = isChain(a) ? 10 : isApart(a) ? 11 : 0; if (!tt || !(tt === 10 ? isChain(a) : isApart(a))) return; }
        if (t === 7) { const ways = [0, 2, 3].filter(d => lineOf(Q, i, d).length + lineOf(Q, i, OPP[d]).length >= 4); if (!ways.length) return; dir[i] = ways[R.int(ways.length)]; }
        if (t === 9) { const ways = [0, 1, 2, 3, 4, 5].filter(d => fanOf(Q, i, d).length === 3); if (!ways.length) return; dir[i] = ways[R.int(ways.length)]; }
        if (t === 5) { const Q = { w, h, on }, ways = [0, 1, 2, 3, 4, 5].filter(d => lineOf(Q, i, d).length >= 3); if (!ways.length) return; dir[i] = ways[R.int(ways.length)]; }
        mk[i] = tt; if (t === 4) pk[i] = R() < .5 ? -1 : 1; });
    }
    const rowZ = () => roomZ ? roomZ.map(z => ({ c: z.c })) : rows ? rows.map(y => { const c = []; for (let x = 0; x < w; x++) c.push(y * w + x); return { c, row: y }; }) : zones.map(z => ({ c: z.c }));
    let P = finishV({ w, h, g, s, mines, mk, pk, dir, zones: rowZ(), walls, rows, v: o.v });
    if (opened0(P) < minOpen) continue;
    let placed = 0;
    for (let rep = 0; rep <= (o.repairs != null ? o.repairs : 50); rep++) {
      const r = solveFrom(P, { maxTech: o.maxTech || 4, budget: o.budget || 120000, keys: o.keys });
      if (r.ok) {
        if (r.sp < (o.minSp || 0) || (o.need && !o.need(r, P))) break;
        P.k = r.tech; P.c = r.clicks; P.cnt = r.cnt; P.sp = r.sp; P.r = r;
        return P;
      }
      // repair: a bee on the frontier moves to a hidden cell away from every opened cell (never onto a bud, sunflower or prank cell)
      const K = r.K, front = [], far = [];
      // (shape marks, o.place) stuck: first a mark where it is the key — an opened number beside hidden cells whose bees do sit in a run
      // (or apart), tried one by one until one of them gives the next step; only when none does, a bee moves
      if (o.place && placed < 60) {
        const cs = []; for (let i = 0; i < N; i++) if (K[i] === 1 && !P.mines[i] && !mk[i] && P.num[i] >= 2 && (!on || on[i]) && nb[i].some(j => K[j] === 0)) cs.push(i);
        for (let k = cs.length - 1; k > 0; k--) { const j = R.int(k + 1), t = cs[k]; cs[k] = cs[j]; cs[j] = t; }
        let hit = false;
        for (const i of cs) {
          const a = ringOf(P, i).map(j => j >= 0 && P.mines[j] ? 1 : 0), t = isChain(a) ? 10 : isApart(a) ? 11 : 0;
          if (!t || (o.v === 'chain' && t !== 10) || (o.v === 'apart' && t !== 11)) continue;
          mk[i] = t; P.vsp[i] = 1;
          if (step(P, K, { maxTech: o.maxTech || 4, budget: o.budget || 120000 })) { hit = true; placed++; break; }
          mk[i] = 0; P.vsp[i] = 0;
        }
        if (hit) { rep--; continue; }
      }
      for (let i = 0; i < N; i++) { if (K[i] !== 0 || (on && !on[i])) continue; const touch = nb[i].some(j => K[j] === 1); if (touch) { if (P.mines[i]) front.push(i); } else if (!P.mines[i] && !keep[i] && mk[i] < 2) far.push(i); }
      if (ruleB || !front.length || !far.length) break;   // (the bees of a rule about the bees themselves are not moved one by one)
      const a = front[R.int(front.length)], b = far[R.int(far.length)], m2 = new Uint8Array(P.mines); m2[a] = 0; m2[b] = 1;
      P = finishV({ w, h, g, s, mines: m2, mk, pk: new Int8Array(pk), dir, zones: rowZ(), walls, rows, v: o.v });
      // a bee that moved may have broken a shape mark (or left its number under 2): that mark comes off
      { let ch = false; for (let i = 0; i < N; i++) if ((mk[i] === 10 || mk[i] === 11) && (P.num[i] < 2 || !shapeOk(P, i, m2))) { mk[i] = 0; ch = true; } if (ch) P = finishV({ w, h, g, s, mines: m2, mk, pk: new Int8Array(pk), dir, zones: rowZ(), walls, rows, v: o.v }); }
      if (opened0(P) < minOpen) break;
    }
  }
  return null;
}

const API = { consPlain, RULES, MK, HEX_D, ROUND, OPP, ringOf, isChain, isApart, shapeOk, fanOf, lineOf, finishV, pack, parse, consOf, enumC, step, applyStep, solveFrom, vchord, vhint, generate, far2 };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.MinesVariant = API;
})(typeof window !== 'undefined' ? window : globalThis);
