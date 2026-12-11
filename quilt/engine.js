/* QuiltEngine — ほしぞらパッチワーク (a star-placement puzzle on a patchwork) for the 世界のボドゲ大百科. No DOM: page, worker and node.
   An n × n quilt is cut into n patches. Sew K stars (1 or 2) into every row, every column and every patch; no two stars touch,
   not even at a corner. Variant flags:
     h  — 当て布 (patched cells): cells that take no star
     c  — かず (number cells): a cell with a number takes no star, and that many stars touch it (8 around)
     a  — やじるし (arrows): an arrow cell takes no star, and at least one star lies the way it points
     dg — ななめOK: stars may touch at a corner (never side by side)
   Packed form (stages.json / daily): { n, k, r: 'region digit per cell', h?: [cells], c?: [[cell, v]], a?: [[cell, dir]], dg?, tm?, d?, q?, kind?, tl? }
   dir: 0 right, 1 down, 2 left, 3 up. Everything the generator decides is integer arithmetic on a seeded random — the daily puzzle
   is built on each device. */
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
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
const popc = m => { let c = 0; while (m) { m &= m - 1; c++; } return c; };

// ------------------------------------------------------------------ puzzle in / out
function parse(J) {
  const n = J.n, N = n * n, K = J.k || 1, dg = J.dg ? 1 : 0;
  const reg = new Int8Array(N);
  for (let i = 0; i < N; i++) reg[i] = parseInt(J.r[i], 36);
  let R = 0; for (let i = 0; i < N; i++) R = Math.max(R, reg[i] + 1);
  const block = new Uint8Array(N), hole = new Uint8Array(N), clue = new Int8Array(N).fill(-1), arr = new Int8Array(N).fill(-1);
  (J.h || []).forEach(i => { hole[i] = 1; block[i] = 1; });
  (J.c || []).forEach(([i, v]) => { clue[i] = v; block[i] = 1; });
  (J.a || []).forEach(([i, d]) => { arr[i] = d; block[i] = 1; });
  // the cells a star forbids (8 around, or the 4 beside it with ななめOK) and the 8 around (number cells)
  const nb = [], ring = [];
  for (let i = 0; i < N; i++) {
    const x = i % n, y = (i / n) | 0, a = [], b = [];
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { if (!u && !v) continue; const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= n || Y >= n) continue;
      b.push(Y * n + X); if (!dg || !u || !v) a.push(Y * n + X); }
    nb.push(a); ring.push(b);
  }
  // units: rows, columns, patches (exactly K), number cells (exactly v), arrows (at least 1)
  const units = [];
  for (let y = 0; y < n; y++) { const c = []; for (let x = 0; x < n; x++) c.push(y * n + x); units.push({ kind: 'row', id: y, cells: c, need: K, ex: 1 }); }
  for (let x = 0; x < n; x++) { const c = []; for (let y = 0; y < n; y++) c.push(y * n + x); units.push({ kind: 'col', id: x, cells: c, need: K, ex: 1 }); }
  for (let r = 0; r < R; r++) { const c = []; for (let i = 0; i < N; i++) if (reg[i] === r) c.push(i); units.push({ kind: 'reg', id: r, cells: c, need: K, ex: 1 }); }
  for (let i = 0; i < N; i++) if (clue[i] >= 0) units.push({ kind: 'num', id: i, cells: ring[i].slice(), need: clue[i], ex: 1 });
  for (let i = 0; i < N; i++) if (arr[i] >= 0) { const c = []; let x = i % n + DX[arr[i]], y = ((i / n) | 0) + DY[arr[i]]; while (x >= 0 && y >= 0 && x < n && y < n) { c.push(y * n + x); x += DX[arr[i]]; y += DY[arr[i]]; } units.push({ kind: 'arr', id: i, cells: c, need: 1, ex: 0 }); }
  const uOf = Array.from({ length: N }, () => []);
  units.forEach((u, k) => u.cells.forEach(i => uOf[i].push(k)));
  const P = { n, N, K, R, dg, reg, block, hole, clue, arr, nb, ring, units, uOf, tm: J.tm || 0, d: J.d || 0, q: J.q || 0, tl: J.tl || 0, kind: J.kind || '', J };
  P.rules = { hole: hole.some(v => v), num: clue.some(v => v >= 0), arrow: arr.some(v => v >= 0), diag: !!dg, k2: K > 1 };
  P.stars = n * K;
  return P;
}
function pack(P) {
  const J = { n: P.n, k: P.K, r: Array.from(P.reg, v => v.toString(36)).join('') };
  const h = [], c = [], a = [];
  for (let i = 0; i < P.N; i++) { if (P.hole[i]) h.push(i); if (P.clue[i] >= 0) c.push([i, P.clue[i]]); if (P.arr[i] >= 0) a.push([i, P.arr[i]]); }
  if (h.length) J.h = h; if (c.length) J.c = c; if (a.length) J.a = a; if (P.dg) J.dg = 1;
  return J;
}

// ------------------------------------------------------------------ playing state: 0 blank, 1 ×, 2 ★
function newState(P) { return { m: new Int8Array(P.N), hist: [] }; }
function clone(st) { return { m: Int8Array.from(st.m), hist: st.hist.slice() }; }
function canSet(P, st, i, v) { return i >= 0 && i < P.N && !P.block[i] && v >= 0 && v <= 2; }
// one cell (one undo step)
function set(P, st, i, v) { if (!canSet(P, st, i, v) || st.m[i] === v) return false; st.hist.push([[i, st.m[i]]]); st.m[i] = v; return true; }
// several cells as one undo step (a drag, a hint's marks): [[i, v] …]
function setMany(P, st, list) {
  const g = []; for (const [i, v] of list) { if (!canSet(P, st, i, v) || st.m[i] === v) continue; g.push([i, st.m[i]]); st.m[i] = v; }
  if (g.length) st.hist.push(g); return g.length;
}
// a tap: blank → × → ★ → blank (or blank → ★ → × → blank with the setting 'starFirst')
const nextMark = (P, st, i, starFirst) => starFirst ? [2, 0, 1][st.m[i]] : [1, 2, 0][st.m[i]];
function undo(P, st) { const g = st.hist.pop(); if (!g) return null; for (let k = g.length - 1; k >= 0; k--) st.m[g[k][0]] = g[k][1]; return g; }
function starCount(st) { let c = 0; for (let i = 0; i < st.m.length; i++) if (st.m[i] === 2) c++; return c; }
// what the board shows: bad[i] = 1 a star that breaks a rule (touches a star, too many in a line / patch); unit fullness for the pips
function check(P, st) {
  const bad = new Uint8Array(P.N), full = new Int8Array(P.units.length), m = st.m;
  for (let i = 0; i < P.N; i++) if (m[i] === 2) for (const j of P.nb[i]) if (m[j] === 2) { bad[i] = 1; bad[j] = 1; }
  P.units.forEach((u, k) => {
    let s = 0, open = 0; for (const i of u.cells) { if (m[i] === 2) s++; else if (m[i] === 0 && !P.block[i]) open++; }
    full[k] = s > u.need && u.ex ? 2 : (s === u.need || (!u.ex && s >= u.need)) ? 1 : (s + open < u.need ? 3 : 0);   // 0 open, 1 done, 2 too many, 3 can't be reached
    if (full[k] === 2 && u.kind !== 'num' && u.kind !== 'arr') for (const i of u.cells) if (m[i] === 2) bad[i] = 1;
  });
  return { bad, full };
}
function done(P, st) {
  const m = st.m;
  for (let i = 0; i < P.N; i++) if (m[i] === 2) { if (P.block[i]) return false; for (const j of P.nb[i]) if (m[j] === 2) return false; }
  for (const u of P.units) { let s = 0; for (const i of u.cells) if (m[i] === 2) s++; if (u.ex ? s !== u.need : s < u.need) return false; }
  return true;
}
// the cells a star at i rules out by its own (touching) — the board marks these lightly with the setting 'auto ×'
function autoX(P, st) {
  const o = new Uint8Array(P.N), m = st.m;
  for (let i = 0; i < P.N; i++) if (m[i] === 2) for (const j of P.nb[i]) o[j] = 1;
  P.units.forEach(u => { if (!u.ex || u.kind === 'num') return; let s = 0; for (const i of u.cells) if (m[i] === 2) s++; if (s >= u.need) for (const i of u.cells) if (m[i] !== 2) o[i] = 1; });
  for (let i = 0; i < P.N; i++) if (m[i] === 2 || P.block[i]) o[i] = 0;
  return o;
}

// ------------------------------------------------------------------ the logic solver (a person's steps, in levels)
/* Cell values in the solver: 0 open, 1 no star, 2 star. The levels of the steps a person takes:
     1 fill    — a star rules out the cells around it; a line / patch with its stars is full; one with just enough room is all stars
     2 touch   — a star here would leave a line or patch without room for its stars: no star here
     3 line    — a patch whose open cells all lie in one row (column) gets that row's stars: the rest of the row is out (and back)
     4 count   — j patches squeezed into j rows (columns) take all their stars: the other cells of those rows are out (and back)
     5 trial   — suppose a star, follow the steps, meet a contradiction: no star there (or a star where 'no star' breaks) */
const TNAME = ['', 'fill', 'touch', 'line', 'count', 'trial'];
function initS(P) { const s = new Int8Array(P.N); for (let i = 0; i < P.N; i++) if (P.block[i]) s[i] = 1; return s; }
function uCount(P, s, u) { let st = 0, op = 0; for (const i of u.cells) { if (s[i] === 2) st++; else if (s[i] === 0) op++; } return [st, op]; }
// can 'need' more stars go into these open cells (none touching each other)? need ≤ 2 checked exactly, more by count
function roomFor(P, cells, need) {
  if (need <= 0) return true; if (cells.length < need) return false; if (need === 1) return true;
  if (need === 2) { for (let a = 0; a < cells.length; a++) for (let b = a + 1; b < cells.length; b++) if (!P.nb[cells[a]].includes(cells[b])) return true; return false; }
  // need ≥ 3 (number cells): greedy
  const pick = []; for (const c of cells) if (!pick.some(p => P.nb[p].includes(c))) pick.push(c);
  return pick.length >= need;
}
function broken(P, s) {
  for (let i = 0; i < P.N; i++) if (s[i] === 2) { if (P.block[i]) return true; for (const j of P.nb[i]) if (s[j] === 2) return true; }
  for (const u of P.units) {
    const [st, op] = uCount(P, s, u);
    if (u.ex && st > u.need) return true;
    if (st < u.need) { const open = u.cells.filter(i => s[i] === 0); if (!roomFor(P, open, u.need - st)) return true; }
  }
  return false;
}
// level 1, to the end: returns the steps [{i, v, t: 1, u, why}] (why: 'nb' beside a star, 'full', 'room')
function fill(P, s, out) {
  let ch = true, guard = 0;
  while (ch && guard++ < 400) {
    ch = false;
    for (let i = 0; i < P.N; i++) if (s[i] === 2) for (const j of P.nb[i]) if (s[j] === 0) { s[j] = 1; out.push({ i: j, v: 1, t: 1, u: -1, by: i, why: 'nb' }); ch = true; }
    for (let k = 0; k < P.units.length; k++) {
      const u = P.units[k], [st, op] = uCount(P, s, u); if (!op) continue;
      if (u.ex && st >= u.need) { for (const i of u.cells) if (s[i] === 0) { s[i] = 1; out.push({ i, v: 1, t: 1, u: k, why: 'full' }); } ch = true; continue; }
      if (st < u.need && st + op === u.need) { for (const i of u.cells) if (s[i] === 0) { s[i] = 2; out.push({ i, v: 2, t: 1, u: k, why: 'room' }); } ch = true; break; }
    }
  }
}
// level 2: one cell at a time — a star at c breaks the room of some unit
function passTouch(P, s, out) {
  let got = false;
  const need = P.units.map(u => { const [st] = uCount(P, s, u); return u.need - st; });
  for (let c = 0; c < P.N; c++) {
    if (s[c]) continue;
    const gone = new Set(P.nb[c]); gone.add(c);
    // only the units that touch c or its neighbours can lose room
    const ks = new Set(); for (const j of gone) for (const k of P.uOf[j]) ks.add(k);
    for (const k of ks) {
      const u = P.units[k], inU = P.uOf[c].includes(k);
      const nd = need[k] - (inU ? 1 : 0);
      if (u.ex && nd < 0) { s[c] = 1; out.push({ i: c, v: 1, t: 2, u: k }); got = true; break; }
      if (nd <= 0) continue;
      const open = []; for (const i of u.cells) if (s[i] === 0 && !gone.has(i)) open.push(i);
      if (!roomFor(P, open, nd)) { s[c] = 1; out.push({ i: c, v: 1, t: 2, u: k }); got = true; break; }
    }
  }
  return got;
}
// the units of a kind that still need stars, with their open cells' row / column masks
function openInfo(P, s) {
  const n = P.n;
  return P.units.map(u => {
    const [st, op] = uCount(P, s, u); let rm = 0, cm = 0;
    for (const i of u.cells) if (s[i] === 0) { rm |= 1 << ((i / n) | 0); cm |= 1 << (i % n); }
    return { need: u.need - st, op, rm, cm };
  });
}
// level 3 (j = 1) and level 4 (j ≥ 2): patches inside rows / columns, rows / columns inside patches
function passCount(P, s, out, jmin, jmax) {
  const n = P.n, I = openInfo(P, s), U = P.units;
  const rows = [], cols = [], regs = [];
  U.forEach((u, k) => { if (I[k].need <= 0 || !I[k].op) return; if (u.kind === 'row') rows.push(k); else if (u.kind === 'col') cols.push(k); else if (u.kind === 'reg') regs.push(k); });
  const lineOf = (dir, idx) => dir === 'rm' ? idx : n + idx;   // unit index of row idx / column idx
  // A: a set of patches whose open cells lie in exactly |A|-worth of rows (by stars needed): the rest of those rows is out
  const tryA = (set, dir) => {
    let mask = 0, need = 0; for (const k of set) { mask |= I[k][dir]; need += I[k].need; }
    let lneed = 0; const lines = []; for (let b = 0; b < n; b++) if (mask >> b & 1) { const k = lineOf(dir, b); lneed += Math.max(0, I[k].need); lines.push(k); }
    if (lneed !== need) return false;
    const inSet = new Set(); set.forEach(k => U[k].cells.forEach(i => inSet.add(i)));
    const hits = []; for (const k of lines) for (const i of U[k].cells) if (s[i] === 0 && !inSet.has(i)) hits.push(i);
    if (!hits.length) return false;
    const t = set.length === 1 ? 3 : 4;
    hits.forEach(i => { s[i] = 1; out.push({ i, v: 1, t, u: set[0], set: set.slice(), lines, why: 'in' }); });
    return true;
  };
  // B: a set of rows (columns) whose open cells lie in patches needing the same number of stars: the rest of those patches is out
  const tryB = (set) => {
    const rset = new Set(), inSet = new Set(); let need = 0;
    for (const k of set) { need += I[k].need; for (const i of U[k].cells) if (s[i] === 0) { rset.add(2 * n + P.reg[i]); inSet.add(i); } }
    let rneed = 0; for (const k of rset) rneed += Math.max(0, I[k].need);
    if (rneed !== need) return false;
    const hits = []; for (const k of rset) for (const i of U[k].cells) if (s[i] === 0 && !inSet.has(i)) hits.push(i);
    if (!hits.length) return false;
    const t = set.length === 1 ? 3 : 4;
    hits.forEach(i => { s[i] = 1; out.push({ i, v: 1, t, u: set[0], set: set.slice(), lines: Array.from(rset), why: 'out' }); });
    return true;
  };
  const subsets = (arr, j, f) => { const a = []; const rec = (st) => { if (a.length === j) return f(a); for (let x = st; x < arr.length; x++) { a.push(arr[x]); if (rec(x + 1)) return true; a.pop(); } return false; }; return rec(0); };
  for (let j = jmin; j <= jmax; j++) {
    if (subsets(regs, j, a => tryA(a, 'rm') || tryA(a, 'cm'))) return true;
    if (subsets(rows, j, a => tryB(a))) return true;
    if (subsets(cols, j, a => tryB(a))) return true;
  }
  return false;
}
// levels 1–4 until stuck (or broken); used by the trial level
function easy(P, s, maxT, out) {
  for (let g = 0; g < 600; g++) {
    fill(P, s, out); if (broken(P, s)) return false;
    if (maxT >= 2 && passTouch(P, s, out)) continue;
    if (maxT >= 3 && passCount(P, s, out, 1, 1)) continue;
    if (maxT >= 4 && passCount(P, s, out, 2, Math.min(4, P.R - 2))) continue;
    break;
  }
  return !broken(P, s);
}
// level 5: suppose (a star, then a blank), follow levels 1–4; a contradiction decides the cell
function passTrial(P, s, out, inner) {
  inner = inner || 3;
  // the cells of the tightest units first (where a guess runs into a wall soonest)
  const tight = new Float32Array(P.N);
  P.units.forEach(u => { const [st, op] = uCount(P, s, u); if (!op || st >= u.need) return; const w = (u.need - st) / op; for (const i of u.cells) if (s[i] === 0) tight[i] = Math.max(tight[i], w); });
  const order = []; for (let c = 0; c < P.N; c++) if (!s[c]) order.push(c);
  order.sort((a, b) => tight[b] - tight[a] || a - b);
  for (const c of order) {
    for (const v of [2, 1]) {
      const t = Int8Array.from(s); t[c] = v; const log = [];
      if (!easy(P, t, inner, log)) { s[c] = 3 - v; out.push({ i: c, v: 3 - v, t: 5, u: -1, depth: log.length + 1, guess: v }); return true; }
    }
  }
  return false;
}
function solveLogic(P, opt) {
  opt = opt || {}; const maxT = opt.maxT || 5;
  const s = opt.from ? Int8Array.from(opt.from) : initS(P), steps = [], rounds = [];
  let top = 0;
  for (let guard = 0; guard < 2000; guard++) {
    const before = steps.length;
    fill(P, s, steps);
    if (steps.length > before) { rounds.push({ t: 1, n: steps.length - before }); top = Math.max(top, 1); }
    if (broken(P, s)) return { ok: false, steps, rounds, maxT: top, s, broken: true };
    if (s.every(v => v)) break;
    let t = 0, b2 = steps.length;
    if (maxT >= 2 && passTouch(P, s, steps)) t = 2;
    else if (maxT >= 3 && passCount(P, s, steps, 1, 1)) t = 3;
    else if (maxT >= 4 && passCount(P, s, steps, 2, Math.min(4, P.R - 2))) t = 4;
    else if (maxT >= 5 && passTrial(P, s, steps)) t = 5;
    if (!t) break;
    const r = { t, n: steps.length - b2 }; if (t === 5) r.depth = steps[steps.length - 1].depth; rounds.push(r); top = Math.max(top, t);
  }
  const ok = s.every(v => v) && !broken(P, s);
  return { ok, steps, rounds, maxT: top, s };
}

// ------------------------------------------------------------------ the counting solver (row by row, bit masks)
/* rows' star patterns: K stars, none side by side, none on a blocked cell. A pattern under the row above must not touch it
   (8 around; with ななめOK only straight below). Columns and patches never take more than K; a patch closes with exactly K
   once its last row passes; number cells and arrows are checked as soon as their cells are known. */
function patterns(P) {
  if (P._pat) return P._pat;
  const n = P.n, K = P.K, out = [];
  for (let y = 0; y < n; y++) {
    let allow = 0; for (let x = 0; x < n; x++) if (!P.block[y * n + x]) allow |= 1 << x;
    const a = [];
    const rec = (x, m, c) => { if (c === K) { a.push(m); return; } for (let u = x; u < n; u++) if (allow >> u & 1) rec(u + 2, m | 1 << u, c + 1); };
    rec(0, 0, 0); out.push(a);
  }
  return (P._pat = out);
}
function countSolutions(P, limit, budget) {
  limit = limit || 2; budget = budget || 2e6;
  const n = P.n, K = P.K, pat = patterns(P), reg = P.reg;
  const col = new Int8Array(n), rc = new Int8Array(P.R), last = new Int8Array(P.R), rows = new Int32Array(n), sols = [];
  for (let i = 0; i < P.N; i++) last[reg[i]] = Math.max(last[reg[i]], (i / n) | 0);
  // the most stars a patch can still take below row y: rowsLeft[r][y] = rows after y that hold cells of r (× K, capped by cells)
  const capAfter = Array.from({ length: P.R }, () => new Int8Array(n + 1));
  for (let r = 0; r < P.R; r++) for (let y = n - 1; y >= 0; y--) { let c = 0; for (let x = 0; x < n; x++) if (reg[y * n + x] === r && !P.block[y * n + x]) c++; capAfter[r][y] = capAfter[r][y + 1] + Math.min(K, Math.ceil(c / 2)); }
  const clues = [], arrs = [];
  for (let i = 0; i < P.N; i++) { if (P.clue[i] >= 0) clues.push(i); if (P.arr[i] >= 0) arrs.push(i); }
  const has = (x, y) => x >= 0 && y >= 0 && x < n && y < n && (rows[y] >> x & 1);
  const clueAt = (i, y) => { const cx = i % n, cy = (i / n) | 0; let c = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if ((u || v) && cy + v <= y && has(cx + u, cy + v)) c++; return c; };
  let nodes = 0;
  const rec = y => {
    if (sols.length >= limit || nodes > budget) return;
    if (y === n) {
      for (let x = 0; x < n; x++) if (col[x] !== K) return;
      for (const i of arrs) { const d = P.arr[i]; let x = i % n + DX[d], yy = ((i / n) | 0) + DY[d], ok = false; while (x >= 0 && yy >= 0 && x < n && yy < n) { if (rows[yy] >> x & 1) { ok = true; break; } x += DX[d]; yy += DY[d]; } if (!ok) return; }
      sols.push(Array.from(rows)); return;
    }
    const above = y ? rows[y - 1] : 0, near = P.dg ? above : (above | above << 1 | above >> 1);
    for (const m of pat[y]) {
      nodes++;
      if (m & near) continue;
      let ok = true;
      for (let x = 0; x < n && ok; x++) if (m >> x & 1) { if (col[x] >= K) ok = false; }
      if (!ok) continue;
      // patches
      for (let x = 0; x < n; x++) if (m >> x & 1) rc[reg[y * n + x]]++;
      for (let r = 0; r < P.R && ok; r++) { if (rc[r] > K) ok = false; else if (rc[r] + capAfter[r][y + 1] < K) ok = false; }
      if (ok) {
        for (let x = 0; x < n; x++) if (m >> x & 1) col[x]++;
        // columns: room left (stars in a column are never in adjacent rows)
        const left = n - 1 - y;
        for (let x = 0; x < n && ok; x++) if (col[x] + Math.ceil(left / 2) < K) ok = false;
        rows[y] = m;
        if (ok) for (const i of clues) { const cy = (i / n) | 0; if (cy > y + 1 || cy < y - 1) continue; const c = clueAt(i, y); if (c > P.clue[i] || (y >= cy + 1 || y === n - 1) && c !== P.clue[i]) { ok = false; break; } }
        if (ok) rec(y + 1);
        rows[y] = 0;
        for (let x = 0; x < n; x++) if (m >> x & 1) col[x]--;
      }
      for (let x = 0; x < n; x++) if (m >> x & 1) rc[reg[y * n + x]]--;
      if (sols.length >= limit || nodes > budget) return;
    }
  };
  rec(0);
  return { n: sols.length, sols: sols.map(r => toCells(P, r)), aborted: nodes > budget };
}
function toCells(P, rows) { const a = new Int8Array(P.N); for (let y = 0; y < P.n; y++) for (let x = 0; x < P.n; x++) if (rows[y] >> x & 1) a[y * P.n + x] = 1; return a; }
function solve(P) { const r = countSolutions(P, 1); return r.n ? r.sols[0] : null; }

// ------------------------------------------------------------------ the hint: a wrong mark, or the next step a person can read
function hint(P, st, sol) {
  sol = sol || P.sol || (P.sol = solve(P));
  if (!sol) return null;
  for (let i = 0; i < P.N; i++) { if (st.m[i] === 2 && !sol[i]) return { kind: 'wrong', i }; if (st.m[i] === 1 && sol[i]) return { kind: 'wrong', i }; }
  const s = initS(P); for (let i = 0; i < P.N; i++) if (st.m[i]) s[i] = st.m[i];
  const shown = i => st.m[i] !== 0;
  // the player's own stars rule out their neighbours and full lines without telling: skip those, unless nothing else is left
  let quiet = null;
  for (let guard = 0; guard < 400; guard++) {
    const log = []; fill(P, s, log);
    for (const c of log) if (!shown(c.i)) { if (c.why === 'room') return step(P, c); if (!quiet) quiet = c; }
    if (s.every(v => v)) break;
    const l2 = [];
    if (passTouch(P, s, l2) || passCount(P, s, l2, 1, 1) || passCount(P, s, l2, 2, Math.min(4, P.R - 2)) || passTrial(P, s, l2)) { const c = l2.find(c => !shown(c.i)); if (c) return step(P, c); continue; }
    break;
  }
  if (quiet) return step(P, quiet);
  for (let i = 0; i < P.N; i++) if (sol[i] && st.m[i] !== 2) return { kind: 'step', i, v: 2, t: 0, cells: [] };
  return { kind: 'done' };
}
function step(P, c) {
  const cells = [];
  if (c.u >= 0) P.units[c.u].cells.forEach(i => cells.push(i));
  if (c.set) c.set.forEach(k => P.units[k].cells.forEach(i => { if (!cells.includes(i)) cells.push(i); }));
  if (c.by != null) cells.push(c.by);
  const uk = c.u >= 0 ? P.units[c.u].kind : '';
  return { kind: 'step', i: c.i, v: c.v, t: c.t, why: c.why || '', uk, cells, lines: c.lines || [], set: c.set || [], depth: c.depth || 0 };
}

// ------------------------------------------------------------------ how hard, how good
/* D (difficulty, ~0–12): the work of the solve — the levels of its rounds, trial depths, the size and stars. q (quality, 0–100):
   a puzzle worth playing — no free start (a patch of K cells), a steady chain, the level's techniques used, patches of many
   sizes and shapes, the stars spread. */
const TW = [0, 1, 1.6, 2.6, 3.8, 6.5];
function metrics(P, L) {
  L = L || solveLogic(P);
  const R = L.rounds;
  let work = 0; for (const r of R) work += TW[r.t] * (1 + Math.log2(1 + r.n) * .2) + (r.t === 5 ? Math.min(3, (r.depth || 1) * .12) : 0);
  const hard = R.filter(r => r.t >= 3).length, trials = R.filter(r => r.t === 5).length;
  const D = Math.min(15, work / Math.max(6, P.N * .14) * 1.5 + P.K * .5 + (P.n - 5) * .2 + trials * .1);
  // the start: patches that are filled with no thought (as small as their stars) give the game away
  const sizes = []; for (let r = 0; r < P.R; r++) sizes.push(P.units[2 * P.n + r].cells.filter(i => !P.block[i]).length);
  const free = sizes.filter(z => z <= (P.K > 1 ? 3 : 1)).length;
  const opening = Math.max(0, 1 - free * .45);
  const techs = new Set(R.map(r => r.t)).size, tech = Math.min(1, techs / Math.min(5, Math.max(2, L.maxT)));
  // a steady chain: few huge free rounds, many small ones
  const big = R.filter(r => r.t === 1 && r.n > P.n * 1.6).length, chain = Math.max(0, Math.min(1, R.length / (P.n * 1.4)) - big * .1);
  const avg = P.N / P.R, sd = Math.sqrt(sizes.reduce((a, z) => a + (z - avg) * (z - avg), 0) / sizes.length) / avg;
  const sizeS = Math.min(1, sd / .45) * (Math.max(...sizes) < P.N * .3 ? 1 : .6);
  // shape: patches that are not plain rectangles (count turns of the outline roughly by the bounding box fill)
  let odd = 0; for (let r = 0; r < P.R; r++) { const cs = P.units[2 * P.n + r].cells; let x0 = 99, x1 = -1, y0 = 99, y1 = -1; cs.forEach(i => { const x = i % P.n, y = (i / P.n) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }); if (cs.length < (x1 - x0 + 1) * (y1 - y0 + 1) * .85) odd++; }
  const shape = Math.min(1, odd / (P.R * .6));
  const deep = R.filter(r => r.t >= Math.max(2, L.maxT - 1)).length;   // rounds at the puzzle's own top levels (a small board's touch, a big one's count / trial)
  const q = 100 * (.22 * opening + .2 * chain + .16 * tech + .16 * sizeS + .14 * shape + .12 * Math.min(1, deep / 3));
  return { D: +D.toFixed(2), q: Math.round(q), rounds: R.length, hard, trials, maxT: L.maxT };
}

// ------------------------------------------------------------------ the generator
/* 1 a random answer: K stars a row, K a column, none touching (row by row, random order, backtracking)
   2 patches grown from the stars (K = 2: grow one blob per star, then pair touching blobs into patches)
   3 while a second answer exists: break it — move one of its extra stars' cells into a neighbouring patch (that patch then holds
     too many of the second answer's stars), or, in the variants, put a patched cell / a number / an arrow that the second answer
     breaks and the first keeps
   4 keep it if a person can solve it with the levels asked for (and needs the top one) */
function answer(R, n, K, dg, block) {
  const rows = new Int32Array(n), col = new Int8Array(n), pat = [];
  for (let y = 0; y < n; y++) { let allow = 0; for (let x = 0; x < n; x++) if (!block || !block[y * n + x]) allow |= 1 << x; const a = []; const rec = (x, m, c) => { if (c === K) { a.push(m); return; } for (let u = x; u < n; u++) if (allow >> u & 1) rec(u + 2, m | 1 << u, c + 1); }; rec(0, 0, 0); pat.push(a); }
  let nodes = 0;
  const rec = y => {
    if (y === n) return true;
    if (++nodes > 20000) return false;
    const above = y ? rows[y - 1] : 0, near = dg ? above : (above | above << 1 | above >> 1), left = n - 1 - y;
    const order = R.shuffle(pat[y].slice());
    for (const m of order) {
      if (m & near) continue;
      let ok = true; for (let x = 0; x < n; x++) if (m >> x & 1 && col[x] >= K) { ok = false; break; }
      if (!ok) continue;
      for (let x = 0; x < n; x++) if (m >> x & 1) col[x]++;
      for (let x = 0; x < n; x++) if (col[x] + Math.ceil(left / 2) < K) { ok = false; break; }
      rows[y] = m;
      if (ok && rec(y + 1)) return true;
      for (let x = 0; x < n; x++) if (m >> x & 1) col[x]--;
    }
    rows[y] = 0; return false;
  };
  return rec(0) ? rows : null;
}
// grow regions from seeds: seeds [[cells …] …] → reg (Int8Array, -1 none), every cell taken. style: 'blob' compact, 'snake' long, 'mix'
function grow(R, n, seeds, style, skew) {
  const N = n * n, reg = new Int8Array(N).fill(-1), size = new Int16Array(seeds.length), want = [];
  seeds.forEach((cs, r) => { cs.forEach(i => { reg[i] = r; size[r]++; }); want.push(1 + R() * (skew || 1.6)); });
  let left = N - seeds.reduce((a, c) => a + c.length, 0), guard = 0;
  while (left > 0 && guard++ < N * 60) {
    // pick a region (weighted by its wish to grow, against its size), then a free cell beside it
    let tot = 0; const w = []; for (let r = 0; r < seeds.length; r++) { const v = want[r] / (1 + size[r] * (style === 'blob' ? .6 : .25)); w.push(v); tot += v; }
    let x = R() * tot, r = 0; for (; r < w.length - 1; r++) { x -= w[r]; if (x <= 0) break; }
    const cand = [];
    for (let i = 0; i < N; i++) if (reg[i] === r) { const cx = i % n, cy = (i / n) | 0; for (let d = 0; d < 4; d++) { const u = cx + DX[d], v = cy + DY[d]; if (u < 0 || v < 0 || u >= n || v >= n) continue; const j = v * n + u; if (reg[j] < 0) cand.push(j); } }
    if (!cand.length) { want[r] *= .2; if (want.every(v => v < 1e-4)) break; continue; }
    let j;
    if (style === 'snake') { // prefer cells with few neighbours of the same region (long arms)
      const sc = cand.map(c => { const cx = c % n, cy = (c / n) | 0; let k = 0; for (let d = 0; d < 4; d++) { const u = cx + DX[d], v = cy + DY[d]; if (u >= 0 && v >= 0 && u < n && v < n && reg[v * n + u] === r) k++; } return k; });
      const best = Math.min(...sc), pool = cand.filter((_, k) => sc[k] === best); j = R.pick(R() < .75 ? pool : cand);
    } else if (style === 'blob') {
      const sc = cand.map(c => { const cx = c % n, cy = (c / n) | 0; let k = 0; for (let d = 0; d < 4; d++) { const u = cx + DX[d], v = cy + DY[d]; if (u >= 0 && v >= 0 && u < n && v < n && reg[v * n + u] === r) k++; } return k; });
      const best = Math.max(...sc), pool = cand.filter((_, k) => sc[k] === best); j = R.pick(R() < .7 ? pool : cand);
    } else j = R.pick(cand);
    reg[j] = r; size[r]++; left--;
  }
  // cells nobody reached (closed in): give them to any neighbour region
  for (let pass = 0; pass < N && reg.some(v => v < 0); pass++) for (let i = 0; i < N; i++) if (reg[i] < 0) { const cx = i % n, cy = (i / n) | 0; for (let d = 0; d < 4; d++) { const u = cx + DX[d], v = cy + DY[d]; if (u >= 0 && v >= 0 && u < n && v < n && reg[v * n + u] >= 0) { reg[i] = reg[v * n + u]; break; } } }
  return reg;
}
function connected(n, reg, r, skip) {
  const N = n * n; let start = -1, cnt = 0;
  for (let i = 0; i < N; i++) if (reg[i] === r && i !== skip) { cnt++; if (start < 0) start = i; }
  if (!cnt) return false;
  const seen = new Uint8Array(N), q = [start]; seen[start] = 1; let got = 1;
  while (q.length) { const i = q.pop(), cx = i % n, cy = (i / n) | 0; for (let d = 0; d < 4; d++) { const u = cx + DX[d], v = cy + DY[d]; if (u < 0 || v < 0 || u >= n || v >= n) continue; const j = v * n + u; if (j === skip || seen[j] || reg[j] !== r) continue; seen[j] = 1; got++; q.push(j); } }
  return got === cnt;
}
// the cells that go with i when i leaves its patch A: i and every piece of A − i that holds none of A's answer stars (null when
// A's stars would be split apart)
function cutOff(n, reg, A, i, sol) {
  const N = n * n, seen = new Uint8Array(N), out = [i]; let starPieces = 0;
  for (let s0 = 0; s0 < N; s0++) {
    if (reg[s0] !== A || s0 === i || seen[s0]) continue;
    const piece = [s0], q = [s0]; seen[s0] = 1; let st = 0;
    while (q.length) { const c = q.pop(); if (sol[c]) st++; const cx = c % n, cy = (c / n) | 0; for (let d = 0; d < 4; d++) { const u = cx + DX[d], v = cy + DY[d]; if (u < 0 || v < 0 || u >= n || v >= n) continue; const j = v * n + u; if (j === i || seen[j] || reg[j] !== A) continue; seen[j] = 1; piece.push(j); q.push(j); } }
    if (st) starPieces++; else out.push(...piece);
  }
  return starPieces === 1 ? out : null;
}
// patches for an answer: K = 1 grow from each star; K = 2 grow one blob per star and pair touching blobs
function patches(R, n, K, stars, style, skew) {
  if (K === 1) return grow(R, n, stars.map(i => [i]), style, skew);
  for (let t = 0; t < 30; t++) {
    const blob = grow(R, n, stars.map(i => [i]), style, skew), S = stars.length;
    const adj = Array.from({ length: S }, () => new Set());
    for (let i = 0; i < n * n; i++) { const x = i % n, y = (i / n) | 0; if (x + 1 < n && blob[i] !== blob[i + 1]) { adj[blob[i]].add(blob[i + 1]); adj[blob[i + 1]].add(blob[i]); } if (y + 1 < n && blob[i] !== blob[i + n]) { adj[blob[i]].add(blob[i + n]); adj[blob[i + n]].add(blob[i]); } }
    // a random perfect matching on the blobs' touching graph (fewest options first)
    const mate = new Int16Array(S).fill(-1);
    const rec = () => {
      let pick = -1, best = 99;
      for (let a = 0; a < S; a++) if (mate[a] < 0) { let c = 0; for (const b of adj[a]) if (mate[b] < 0) c++; if (c < best) { best = c; pick = a; } }
      if (pick < 0) return true; if (!best) return false;
      const opts = R.shuffle(Array.from(adj[pick]).filter(b => mate[b] < 0));
      for (const b of opts) { mate[pick] = b; mate[b] = pick; if (rec()) return true; mate[pick] = -1; mate[b] = -1; }
      return false;
    };
    if (!rec()) continue;
    const id = new Int8Array(S).fill(-1); let c = 0; for (let a = 0; a < S; a++) if (id[a] < 0) { id[a] = id[mate[a]] = c++; }
    return Int8Array.from(blob, b => id[b]);
  }
  return null;
}
function build(R, cfg) {
  const n = cfg.n, K = cfg.k || 1, N = n * n, dg = cfg.dg ? 1 : 0;
  // patched cells chosen first (the answer avoids them)
  let block = null;
  const rows = answer(R, n, K, dg, block); if (!rows) return null;
  const sol = toCells({ n, N }, rows), stars = []; for (let i = 0; i < N; i++) if (sol[i]) stars.push(i);
  const style = cfg.style || R.pick(['blob', 'mix', 'snake', 'mix']);
  const reg = patches(R, n, K, R.shuffle(stars.slice()), style, cfg.skew); if (!reg) return null;
  const J = { n, k: K, r: '' }; if (dg) J.dg = 1;
  const holes = [], nums = [], arrows = [];
  const write = () => { J.r = Array.from(reg, v => v.toString(36)).join(''); if (holes.length) J.h = holes.slice().sort((a, b) => a - b); if (nums.length) J.c = nums.slice(); if (arrows.length) J.a = arrows.slice(); };
  const used = new Uint8Array(N);
  // the variants' own marks, a few at the start (they make the board look like their rule even before the repair)
  const free = () => { const a = []; for (let i = 0; i < N; i++) if (!sol[i] && !used[i]) a.push(i); return a; };
  const countAround = (i, a) => { let c = 0; for (const j of P0.ring[i]) if (a[j]) c++; return c; };
  let P0 = parse(Object.assign({}, J, { r: Array.from(reg, v => v.toString(36)).join('') }));
  const addNum = (i, a) => { used[i] = 1; nums.push([i, countAround(i, a || sol)]); };
  const lineHas = (i, d, a) => { let x = i % n + DX[d], y = ((i / n) | 0) + DY[d]; while (x >= 0 && y >= 0 && x < n && y < n) { if (a[y * n + x]) return true; x += DX[d]; y += DY[d]; } return false; };
  const addArrow = (i, d) => { used[i] = 1; arrows.push([i, d]); };
  if (cfg.v === 'hole') { const f = R.shuffle(free()); for (let k = 0; k < (cfg.hole0 || 2); k++) { holes.push(f[k]); used[f[k]] = 1; } }
  if (cfg.v === 'num') { const f = R.shuffle(free()); for (let k = 0; k < (cfg.num0 || 1); k++) addNum(f[k]); }
  if (cfg.v === 'arrow') { const f = R.shuffle(free()); for (let k = 0, t = 0; k < (cfg.arr0 || 1) && t < f.length; t++) { const i = f[t], ds = R.shuffle([0, 1, 2, 3]).filter(d => lineHas(i, d, sol)); if (ds.length) { addArrow(i, ds[0]); k++; } } }
  const marks = () => holes.length + nums.length + arrows.length;
  // the repair
  for (let it = 0; it < (cfg.iters || 80); it++) {
    write();
    const P = parse(J); P0 = P;
    const c = countSolutions(P, 2, cfg.budget || 400000);
    if (cfg.dbg) cfg.dbg.push(c.n + (c.aborted ? 'A' : ''));
    if (c.aborted) return null;
    if (c.n === 1) return J;
    if (!c.n) return null;
    const s2 = c.sols[0].every((v, i) => v === sol[i]) ? c.sols[1] : c.sols[0];
    const extra = []; for (let i = 0; i < N; i++) if (s2[i] && !sol[i]) extra.push(i);
    R.shuffle(extra);
    let fixed = false;
    const markMax = cfg.marks || 0, useMark = cfg.v && cfg.v !== 'diag' && cfg.v !== 'time' && marks() < markMax && R() < (cfg.markP != null ? cfg.markP : .7);
    if (useMark) {
      if (cfg.v === 'hole') { const i = extra.find(i => !used[i]); if (i != null) { holes.push(i); used[i] = 1; fixed = true; } }
      if (cfg.v === 'num') { const cand = R.shuffle(free()).filter(i => countAround(i, sol) !== countAround(i, s2)); if (cand.length) { addNum(cand[0]); fixed = true; } }
      if (cfg.v === 'arrow') { for (const i of R.shuffle(free())) { const ds = R.shuffle([0, 1, 2, 3]).filter(d => lineHas(i, d, sol) && !lineHas(i, d, s2)); if (ds.length) { addArrow(i, ds[0]); fixed = true; break; } } }
    }
    if (!fixed) for (const i of extra) {
      const x = i % n, y = (i / n) | 0, opts = [], A = reg[i];
      for (let d = 0; d < 4; d++) { const u = x + DX[d], v = y + DY[d]; if (u < 0 || v < 0 || u >= n || v >= n) continue; const r2 = reg[v * n + u]; if (r2 !== A && !opts.includes(r2)) opts.push(r2); }
      if (!opts.length) continue;
      // the part of the patch cut off by i (without the patch's own stars) goes along with i
      const move = cutOff(n, reg, A, i, sol); if (!move) continue;
      const B = R.pick(opts); move.forEach(j => { reg[j] = B; }); fixed = true; break;
    }
    if (!fixed) { if (cfg.dbg) cfg.dbg.push('NF'); return null; }
  }
  return null;
}
function generate(seed, cfg, tries) {
  const R = rng(seed); tries = tries || 200;
  for (let t = 0; t < tries; t++) {
    const J = build(R, cfg); if (!J) continue;
    const P = parse(J);
    // a patch too small to think about (K cells, or a straight 1★ patch of one cell) only on the easiest boards
    if (!cfg.tiny) { let tiny = 0; for (let r = 0; r < P.R; r++) if (P.units[2 * P.n + r].cells.filter(i => !P.block[i]).length <= (P.K === 1 ? 1 : 3)) tiny++; if (tiny > (cfg.maxTiny || 0)) continue; }
    const L = solveLogic(P, { maxT: cfg.maxT || 5 });
    if (!L.ok) continue;
    if (cfg.needT && L.maxT < cfg.needT) continue;
    if (cfg.maxDepth && L.rounds.some(r => r.t === 5 && r.depth > cfg.maxDepth)) continue;
    if (cfg.minHard && L.rounds.filter(r => r.t >= 3).length < cfg.minHard) continue;
    if (cfg.trials != null && L.rounds.filter(r => r.t === 5).length > cfg.trials && cfg.trials > 0) continue;
    const M = metrics(P, L);
    if (cfg.D && (M.D < cfg.D[0] || M.D > cfg.D[1])) continue;
    if (cfg.minQ && M.q < cfg.minQ) continue;
    J.d = M.D; J.q = M.q; J.kk = L.maxT;
    J.M = M;
    return J;
  }
  return null;
}

// ------------------------------------------------------------------ daily (built on the device: same seed → same puzzle)
const GEN_V = 1;
const DAILY = {
  e: { n: 6, k: 1, maxT: 2, needT: 2, style: 'mix', iters: 60 },
  m: { n: 8, k: 1, maxT: 4, needT: 3, iters: 80 },
  h: { n: 9, k: 2, maxT: 5, needT: 4, maxDepth: 30, iters: 100 },
};
function daily(date, tier) {
  for (let r = 0; r < 12; r++) {
    const seed = hash('quilt:' + GEN_V + ':' + date + ':' + tier + (r ? ':' + r : ''));
    const J = generate(seed, DAILY[tier], 60); if (J) { delete J.M; J.kk = 'fnlct'[J.kk - 1] || 'f'; return J; }
  }
  const J = generate(hash('quilt:' + GEN_V + ':' + date + ':' + tier + ':easy'), Object.assign({}, DAILY[tier], { needT: 0 }), 400);
  if (J) { delete J.M; J.kk = 'fnlct'[J.kk - 1] || 'f'; } return J;
}
// 変わり種の日 (shared/dailyvar.js): the rules of the ふつう / むずかしい days; the boards come from daily-var.json
const DVAR_PLAN = [{ from: '2026-12-13', m: ['hole', 'num', 'diag'], h: ['hole', 'num', 'diag', 'arrow'] }];

const api = { DVAR_PLAN, rng, hash, parse, pack, newState, clone, canSet, set, setMany, nextMark, undo, starCount, check, done, autoX,
  TNAME, initS, broken, fill, passTouch, passCount, passTrial, solveLogic, countSolutions, solve, hint, metrics, answer, grow, patches, build, generate, daily, DAILY, GEN_V };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.QuiltEngine = api;
})(typeof self !== 'undefined' ? self : this);
