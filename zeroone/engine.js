/* ZeroEngine — ゼロイチならべ (a binary / "0 and 1" grid puzzle) for the 世界のボドゲ大百科. No DOM: page, worker and node.
   Fill every cell of the grid with 0 or 1:
     1. no three of the same digit next to each other in a row or a column,
     2. every row and every column holds as many 0s as 1s,
     3. no two rows are the same, and no two columns are the same.
   Variant rules (変わり種): marks between two cells ('=' the same digit, '×' different digits) and blocks (each thick-bordered block
   holds as many 0s as 1s: rectangles bx, or uneven shapes rg). (A diagonal rule was tried and dropped: with the three rules it leaves
   no grid at all — checked by full search, 2026-12-10.)
   Packed form (stages.json / variants.json / daily): { w, h, p: '.0..1…' (w × h, '.' empty), m?: [mark codes], bx?: [bw, bh],
   rg?: 'aab…' (w × h, a letter per block), d?, q?, k?, tm?, tl? } — a mark code is cell × 4 + dir × 2 + t (dir 0: the cell to the
   right, 1: the cell below; t 0 '=', 1 '×').
   Everything the generator decides is integer arithmetic on a seeded random — the daily puzzle is built on each device. */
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

// ------------------------------------------------------------------ the lines' patterns
// pats(L): every line of length L with L/2 ones and no three alike in a row, as a bit mask (bit j = the j-th cell)
const PAT = {};
function pats(L) {
  if (PAT[L]) return PAT[L];
  const out = [];
  const rec = (j, v, ones, run, last) => {
    if (j === L) { if (ones === L / 2) out.push(v); return; }
    for (let b = 0; b < 2; b++) {
      const r = b === last ? run + 1 : 1; if (r > 2) continue;
      const o = ones + b; if (o > L / 2 || (j + 1 - o) > L / 2) continue;
      rec(j + 1, b ? v | (1 << j) : v, o, r, b);
    }
  };
  rec(0, 0, 0, 0, -1);
  return (PAT[L] = Int32Array.from(out));
}

// ------------------------------------------------------------------ puzzle in / out
function parse(J) {
  const W = J.w, H = J.h, N = W * H, G = new Int8Array(N).fill(-1), s = J.p || '';
  for (let i = 0; i < N; i++) { const c = s[i]; if (c === '0') G[i] = 0; else if (c === '1') G[i] = 1; }
  const marks = (J.m || []).map(c => { const i = c >> 2, dir = (c >> 1) & 1, t = c & 1; return { a: i, b: dir ? i + W : i + 1, t, dir }; });
  const rows = [], cols = [];
  for (let y = 0; y < H; y++) { const r = []; for (let x = 0; x < W; x++) r.push(y * W + x); rows.push(r); }
  for (let x = 0; x < W; x++) { const c = []; for (let y = 0; y < H; y++) c.push(y * W + x); cols.push(c); }
  // lines: the rows, then the columns (o: 0 a row, 1 a column; k: its index); each with the marks inside it ([j, t, mark]: cells j, j+1)
  const lines = rows.map((cells, k) => ({ o: 0, k, cells })).concat(cols.map((cells, k) => ({ o: 1, k, cells })));
  lines.forEach(L => { L.mk = []; });
  marks.forEach((m, mi) => { if (m.dir) lines[H + (m.a % W)].mk.push([Math.floor(m.a / W), m.t, mi]); else lines[Math.floor(m.a / W)].mk.push([m.a % W, m.t, mi]); });
  // the triples: three cells side by side in a row or a column (T[3]: 0 row, 1 column)
  const trip = [];
  for (const L of lines) for (let j = 0; j + 2 < L.cells.length; j++) trip.push([L.cells[j], L.cells[j + 1], L.cells[j + 2], L.o]);
  // the count groups: every line, then the blocks (regOf: a cell's block, -1 none)
  const groups = lines.map((L, li) => ({ cells: L.cells, half: L.cells.length / 2, line: li }));
  const bx = J.bx ? [J.bx[0], J.bx[1]] : null, rg = J.rg || '', regOf = regions(W, H, bx, rg), blocks = [];
  for (let i = 0; i < N; i++) if (regOf[i] >= 0) { (blocks[regOf[i]] = blocks[regOf[i]] || []).push(i); }
  blocks.forEach((c, b) => groups.push({ cells: c, half: c.length / 2, block: b }));
  const P = { W, H, N, G, marks, rows, cols, lines, trip, groups, blocks, regOf, bx, rg, tm: J.tm || 0, d: J.d || 0, k: J.k || 0, tl: J.tl || 0, J };
  P.given = 0; for (let i = 0; i < N; i++) if (G[i] >= 0) P.given++;
  P.rules = { eq: marks.length > 0, bx: !!bx, rg: !!rg };
  return P;
}
// a cell's block: rectangles of bw × bh, or the letters of rg ('a' = block 0 …); -1 everywhere without blocks
function regions(W, H, bx, rg) {
  const r = new Int16Array(W * H).fill(-1);
  if (rg) { for (let i = 0; i < W * H; i++) r[i] = rg.charCodeAt(i) - 97; }
  else if (bx) { const nx = W / bx[0]; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) r[y * W + x] = Math.floor(y / bx[1]) * nx + Math.floor(x / bx[0]); }
  return r;
}
/* uneven blocks of the same size: start from the rectangles and trade cells across the borders many times (a trade keeps both blocks
   in one piece and the same size), so every block becomes its own shape */
function unevenBlocks(R, W, H, bx, turns) {
  const r = regions(W, H, bx, ''), N = W * H, nb = (W / bx[0]) * (H / bx[1]);
  const nbr = i => { const x = i % W, y = (i / W) | 0, o = []; if (x > 0) o.push(i - 1); if (x + 1 < W) o.push(i + 1); if (y > 0) o.push(i - W); if (y + 1 < H) o.push(i + W); return o; };
  const whole = b => { let s = -1, n = 0; for (let i = 0; i < N; i++) if (r[i] === b) { n++; if (s < 0) s = i; } const seen = new Set([s]), q = [s]; while (q.length) { const c = q.pop(); for (const d of nbr(c)) if (r[d] === b && !seen.has(d)) { seen.add(d); q.push(d); } } return seen.size === n; };
  for (let t = 0; t < (turns || N * 30); t++) {
    const a = R.int(N), ns = nbr(a).filter(d => r[d] !== r[a]); if (!ns.length) continue;
    const b = R.pick(ns), ra = r[a], rb = r[b];
    // a cell of ra next to rb goes to rb, and a cell of rb next to ra (another one) to ra
    const back = []; for (let i = 0; i < N; i++) if (r[i] === rb && i !== b && nbr(i).some(d => r[d] === ra && d !== a)) back.push(i);
    if (!back.length) continue; const c = R.pick(back);
    r[a] = rb; r[c] = ra; if (!whole(ra) || !whole(rb)) { r[a] = ra; r[c] = rb; }
  }
  let s = ''; for (let i = 0; i < N; i++) s += String.fromCharCode(97 + r[i]); void nb; return s;
}
function pack(P, v, extra) {
  let p = ''; for (let i = 0; i < P.N; i++) p += v[i] < 0 ? '.' : String(v[i]);
  const J = { w: P.W, h: P.H, p }; if (P.marks.length) J.m = P.marks.map(m => m.a * 4 + m.dir * 2 + m.t); if (P.rg) J.rg = P.rg; else if (P.bx) J.bx = P.bx.slice();
  return Object.assign(J, extra || {});
}

// ------------------------------------------------------------------ the player's grid
function newState(P) { return { v: Int8Array.from(P.G), hist: [] }; }
function clone(st) { return { v: Int8Array.from(st.v), hist: st.hist.slice() }; }
// set a cell (-1 clears it); a given cannot change. Returns the old value, or null when nothing changed
function set(P, st, i, val) {
  if (P.G[i] >= 0) return null; const old = st.v[i]; if (old === val) return null;
  st.hist.push([i, old]); st.v[i] = val; return old;
}
// several cells in one move (a drag): one undo step
function setMany(P, st, list) {
  const ch = []; for (const [i, val] of list) { if (P.G[i] >= 0 || st.v[i] === val) continue; ch.push([i, st.v[i]]); st.v[i] = val; }
  if (ch.length) st.hist.push(ch.length === 1 ? ch[0] : ch); return ch.length;
}
// take back the last move: the cells it changed
function undo(P, st) {
  const h = st.hist.pop(); if (!h) return null;
  if (Array.isArray(h[0])) { for (let k = h.length - 1; k >= 0; k--) st.v[h[k][0]] = h[k][1]; return h.map(x => x[0]); }
  st.v[h[0]] = h[1]; return [h[0]];
}
const next = v => v < 0 ? 0 : v === 0 ? 1 : -1;   // a tap: empty → 0 → 1 → empty
function filled(P, v) { for (let i = 0; i < P.N; i++) if (v[i] < 0) return false; return true; }
// a complete line as a bit mask (-1: not complete)
function lineBits(L, v) { let b = 0; for (let j = 0; j < L.cells.length; j++) { const x = v[L.cells[j]]; if (x < 0) return -1; if (x) b |= 1 << j; } return b; }
/* what is wrong on the grid (the board shows it): bad (cells of three alike), over (groups with too many of one digit), mk (marks
   broken), dup (lines: two complete rows / columns alike) */
function errors(P, v) {
  const bad = new Set(), over = [], mk = [], dup = [];
  for (const T of P.trip) { const a = v[T[0]]; if (a >= 0 && a === v[T[1]] && a === v[T[2]]) { bad.add(T[0]); bad.add(T[1]); bad.add(T[2]); } }
  P.groups.forEach((g, gi) => { let z = 0, o = 0; for (const i of g.cells) { if (v[i] === 0) z++; else if (v[i] === 1) o++; } if (z > g.half || o > g.half) over.push(gi); });
  P.marks.forEach((m, mi) => { const a = v[m.a], b = v[m.b]; if (a >= 0 && b >= 0 && (a === b) !== (m.t === 0)) mk.push(mi); });
  for (let o = 0; o < 2; o++) { const seen = new Map(); P.lines.forEach((L, li) => { if (L.o !== o) return; const b = lineBits(L, v); if (b < 0) return; if (seen.has(b)) dup.push(seen.get(b), li); else seen.set(b, li); }); }
  return { bad, over, mk, dup: [...new Set(dup)], any: bad.size > 0 || over.length > 0 || mk.length > 0 || dup.length > 0 };
}
function done(P, st) { return filled(P, st.v) && !errors(P, st.v).any; }
// a group's progress (the counters by the board)
function count(cells, v) { let z = 0, o = 0; for (const i of cells) { if (v[i] === 0) z++; else if (v[i] === 1) o++; } return { z, o, n: cells.length }; }

// ------------------------------------------------------------------ the person's techniques
/* 1 ならび (two alike side by side, or with one cell between them → the third is the other digit; a mark too)
   2 かぞえる (a line, or a block, already has half of one digit → the rest are the other)
   3 よみきり (the whole line read at once: of every way the line can still be filled, the cells that come out the same in all)
   4 おなじ列なし (a way that would make the line the same as a finished line of its kind is out: what the ways left decide)
   5 もしも (try a digit, follow the plain steps to a dead end → the other digit) */
const TNAME = ['', 'pair', 'count', 'line', 'unique', 'trial'];
// a line's ways (patterns) that fit what is known and the line's marks, optionally not one of the finished lines in avoid
function linePats(P, L, D, avoid) {
  const n = L.cells.length, A = pats(n); let km = 0, kv = 0;
  for (let j = 0; j < n; j++) { const x = D[L.cells[j]]; if (x >= 0) { km |= 1 << j; if (x) kv |= 1 << j; } }
  const out = [];
  for (let q = 0; q < A.length; q++) { const p = A[q]; if ((p & km) !== kv) continue;
    let ok = true; for (const [j, t] of L.mk) { const same = ((p >> j) & 1) === ((p >> (j + 1)) & 1); if (same !== (t === 0)) { ok = false; break; } }
    if (!ok) continue; if (avoid && avoid.has(p)) continue; out.push(p); }
  return out;
}
function passPair(P, D) {
  const ch = [], put = new Set();
  for (let ti = 0; ti < P.trip.length; ti++) { const T = P.trip[ti], a = D[T[0]], b = D[T[1]], c = D[T[2]];
    if (a >= 0 && a === b && c < 0 && !put.has(T[2])) { ch.push({ i: T[2], v: 1 - a, t: 1, why: { tri: ti } }); put.add(T[2]); }
    else if (b >= 0 && b === c && a < 0 && !put.has(T[0])) { ch.push({ i: T[0], v: 1 - b, t: 1, why: { tri: ti } }); put.add(T[0]); }
    else if (a >= 0 && a === c && b < 0 && !put.has(T[1])) { ch.push({ i: T[1], v: 1 - a, t: 1, why: { tri: ti } }); put.add(T[1]); } }
  P.marks.forEach((m, mi) => { const a = D[m.a], b = D[m.b];
    if (a >= 0 && b < 0 && !put.has(m.b)) { ch.push({ i: m.b, v: m.t ? 1 - a : a, t: 1, why: { mk: mi } }); put.add(m.b); }
    else if (b >= 0 && a < 0 && !put.has(m.a)) { ch.push({ i: m.a, v: m.t ? 1 - b : b, t: 1, why: { mk: mi } }); put.add(m.a); } });
  return ch;
}
function passCount(P, D) {
  const ch = [], put = new Set();
  P.groups.forEach((g, gi) => { let z = 0, o = 0, u = 0; for (const i of g.cells) { if (D[i] === 0) z++; else if (D[i] === 1) o++; else u++; }
    if (!u) return; const v = z === g.half ? 1 : o === g.half ? 0 : -1; if (v < 0) return;
    for (const i of g.cells) if (D[i] < 0 && !put.has(i)) { ch.push({ i, v, t: 2, why: { grp: gi } }); put.add(i); } });
  return ch;
}
function finishedLines(P, D, o) { const s = new Set(); for (const L of P.lines) { if (L.o !== o) continue; const b = lineBits(L, D); if (b >= 0) s.add(b); } return s; }
function passLine(P, D, uniq) {
  const ch = [], put = new Set(), fin = uniq ? [finishedLines(P, D, 0), finishedLines(P, D, 1)] : null;
  P.lines.forEach((L, li) => {
    const n = L.cells.length; let u = 0; for (const i of L.cells) if (D[i] < 0) u++; if (!u) return;
    const out = linePats(P, L, D, uniq ? fin[L.o] : null); if (!out.length) { ch.dead = true; return; }
    let and = -1, or = 0; for (const p of out) { and &= p; or |= p; }
    // with the rule of finished lines: only what that rule decides is this step (the rest the line gives by itself)
    let band = 0, bor = -1; if (uniq) { const base = linePats(P, L, D, null); band = -1; bor = 0; for (const p of base) { band &= p; bor |= p; } }
    for (let j = 0; j < n; j++) { const i = L.cells[j]; if (D[i] >= 0 || put.has(i)) continue;
      const one = (and >> j) & 1, zero = !((or >> j) & 1);
      if (!one && !zero) continue;
      if (uniq && (((band >> j) & 1) || !((bor >> j) & 1))) continue;
      ch.push({ i, v: one ? 1 : 0, t: uniq ? 4 : 3, why: { line: li, ways: out.length } }); put.add(i); }
  });
  return ch;
}
// any rule broken by the known cells (a dead end)
function broken(P, D) {
  for (const T of P.trip) { const a = D[T[0]]; if (a >= 0 && a === D[T[1]] && a === D[T[2]]) return true; }
  for (const g of P.groups) { let z = 0, o = 0; for (const i of g.cells) { if (D[i] === 0) z++; else if (D[i] === 1) o++; } if (z > g.half || o > g.half) return true; }
  for (const m of P.marks) { const a = D[m.a], b = D[m.b]; if (a >= 0 && b >= 0 && (a === b) !== (m.t === 0)) return true; }
  for (let o = 0; o < 2; o++) { const s = new Set(); for (const L of P.lines) { if (L.o !== o) continue; const b = lineBits(L, D); if (b < 0) continue; if (s.has(b)) return true; s.add(b); } }
  return false;
}
// the plain steps (1 – maxT, at most 4) to their end → { dead, n: the rounds taken }
function propagate(P, D, maxT, limit) {
  let n = 0;
  for (let guard = 0; guard < 2000; guard++) {
    if (broken(P, D)) return { dead: true, n };
    let ch = passPair(P, D);
    if (!ch.length && maxT >= 2) ch = passCount(P, D);
    if (!ch.length && maxT >= 3) { ch = passLine(P, D, false); if (ch.dead) return { dead: true, n }; }
    if (!ch.length && maxT >= 4) { ch = passLine(P, D, true); if (ch.dead) return { dead: true, n }; }
    if (!ch.length) return { dead: false, n };
    for (const c of ch) D[c.i] = c.v; n++;
    if (limit && n >= limit) return { dead: false, n, cut: true };
  }
  return { dead: false, n };
}
// もしも: a cell and a digit that run into a dead end with the plain steps; the shortest chase wins (what a person finds)
function passTrial(P, D, maxDepth) {
  let best = null; const lim = maxDepth || 30;
  for (let i = 0; i < P.N; i++) { if (D[i] >= 0) continue;
    for (let v = 0; v < 2; v++) { const E = Int8Array.from(D); E[i] = v; const r = propagate(P, E, 4, best ? Math.min(best.depth - 1, lim) : lim);
      if (r.dead && (!best || r.n + 1 < best.depth)) best = { i, v: 1 - v, t: 5, depth: r.n + 1, why: { tryV: v } }; }
    if (best && best.depth <= 2) break; }
  return best ? [best] : [];
}
/* solve as a person would, the easiest technique first; each round applies every step of the easiest technique that gives any
   (a もしも round, one). → { ok, rounds: [{ t, n, depth }], maxT, D } */
function solveLogic(P, o) {
  o = o || {}; const maxT = o.maxT || 5, D = Int8Array.from(o.from || P.G), rounds = [];
  const top = () => rounds.reduce((a, r) => Math.max(a, r.t), 0);
  for (let guard = 0; guard < 4000; guard++) {
    if (broken(P, D)) return { ok: false, dead: true, rounds, maxT: top(), D };
    let ch = passPair(P, D);
    if (!ch.length && maxT >= 2) ch = passCount(P, D);
    if (!ch.length && maxT >= 3) { ch = passLine(P, D, false); if (ch.dead) return { ok: false, dead: true, rounds, maxT: top(), D }; }
    if (!ch.length && maxT >= 4) { ch = passLine(P, D, true); if (ch.dead) return { ok: false, dead: true, rounds, maxT: top(), D }; }
    if (!ch.length && maxT >= 5) ch = passTrial(P, D, o.maxDepth);
    if (!ch.length) break;
    for (const c of ch) D[c.i] = c.v;
    rounds.push({ t: ch[0].t, n: ch.length, depth: ch[0].depth || 0 });
  }
  const ok = filled(P, D) && !broken(P, D);
  return { ok, rounds, maxT: top(), D };
}
// the solutions, up to limit (a search with the plain steps; for the checks)
function countSolutions(P, limit, budget) {
  limit = limit || 2; budget = budget || 200000; let n = 0, nodes = 0, first = null, aborted = false;
  const go = D => {
    if (n >= limit || aborted) return; if (++nodes > budget) { aborted = true; return; }
    const r = propagate(P, D, 3); if (r.dead) return;
    let pick = -1; for (let i = 0; i < P.N; i++) if (D[i] < 0) { pick = i; break; }
    if (pick < 0) { if (!broken(P, D)) { n++; if (!first) first = Int8Array.from(D); } return; }
    for (let v = 0; v < 2; v++) { const E = Int8Array.from(D); E[pick] = v; go(E); }
  };
  go(Int8Array.from(P.G));
  return { n, aborted, sol: first };
}
function solve(P) { const L = solveLogic(P, { maxT: 5 }); if (L.ok) return L.D; const c = countSolutions(P, 1, 400000); return c.sol; }

// ------------------------------------------------------------------ the hint
/* a wrong digit first (a cell not as in the answer); else the next step a person can read from the grid as it is, with the cells it is
   read from (the three cells, the line, the block, the mark); else the next cell of the answer */
function hint(P, st, sol) {
  sol = sol || P.sol || (P.sol = solve(P)); if (!sol) return null;
  for (let i = 0; i < P.N; i++) if (st.v[i] >= 0 && st.v[i] !== sol[i]) return { kind: 'wrong', i };
  const D = Int8Array.from(st.v); if (filled(P, D)) return { kind: 'done' };
  let ch = passPair(P, D);
  if (!ch.length) ch = passCount(P, D);
  if (!ch.length) ch = passLine(P, D, false);
  if (!ch.length) ch = passLine(P, D, true);
  if (!ch.length) ch = passTrial(P, D, 60);
  const c = ch.find(x => sol[x.i] === x.v);
  if (c) return Object.assign({ kind: 'step' }, c, { cells: whyCells(P, c) });
  for (let i = 0; i < P.N; i++) if (D[i] < 0) return { kind: 'step', i, v: sol[i], t: 0, cells: [] };
  return { kind: 'done' };
}
function whyCells(P, c) {
  const w = c.why || {};
  if (w.tri != null) return P.trip[w.tri].slice(0, 3);
  if (w.mk != null) { const m = P.marks[w.mk]; return [m.a, m.b]; }
  if (w.grp != null) return P.groups[w.grp].cells.slice();
  if (w.line != null) return P.lines[w.line].cells.slice();
  return [c.i];
}

// ------------------------------------------------------------------ measures
const TW = [0, 1, 1.6, 3.2, 4.2, 7];
function metrics(P, L) {
  L = L || solveLogic(P);
  const R = L.rounds; let work = 0;
  for (const r of R) work += TW[r.t] * (1 + Math.log2(1 + r.n) * .3) + (r.t === 5 ? Math.min(5, r.depth * .25) : 0);
  const hard = R.filter(r => r.t >= 3).length, trials = R.filter(r => r.t === 5).length, first = R.length ? R[0].n : 0;
  const empty = P.N - P.given;
  const D = Math.log2(1 + work) * 1.2 + Math.log2(1 + empty) * .5 + hard * .05 + trials * .3;
  // quality parts (0–1): a slow opening, a long chain of small steps, several techniques, few givens, givens spread over the grid,
  // 0s and 1s given alike, no single round that fills most of the grid
  const opening = 1 - Math.min(1, first / Math.max(4, empty * .3));
  const chain = Math.min(1, R.length / Math.max(6, empty * .3));
  const tech = new Set(R.map(r => r.t)).size / Math.max(1, Math.min(4, L.maxT || 1));
  const giv = P.given / P.N, sparse = Math.max(0, Math.min(1, (.55 - giv) / .3));
  let rws = 0, cls = 0, g0 = 0, g1 = 0;
  for (const r of P.rows) if (r.some(i => P.G[i] >= 0)) rws++;
  for (const c of P.cols) if (c.some(i => P.G[i] >= 0)) cls++;
  for (let i = 0; i < P.N; i++) { if (P.G[i] === 0) g0++; else if (P.G[i] === 1) g1++; }
  const spread = (rws / P.H + cls / P.W) / 2, bal = g0 + g1 ? 1 - Math.abs(g0 - g1) / (g0 + g1) : 1;
  const big = Math.min(1, R.reduce((a, r) => Math.max(a, r.n), 0) / Math.max(6, empty * .4)), small = 1 - big * .6;
  const q = 100 * (.17 * opening + .2 * chain + .15 * Math.min(1, tech) + .18 * sparse + .12 * spread + .08 * bal + .1 * small);
  return { D: +D.toFixed(2), q: Math.round(q), first, rounds: R.length, hard, trials, maxT: L.maxT, given: P.given };
}

// ------------------------------------------------------------------ the generator
/* 1. a full grid that keeps every rule: row by row from the lines' patterns (each column within its count and free of three alike, no
      row twice, the diagonal and block rules when on); at the end no column twice.
   2. the clues: every digit given (and, with marks, a share of the marks between neighbours), then taken away one by one in a random
      order while a person can still solve it with the allowed techniques (so the answer stays the only one). */
function fullGrid(R, W, H, o) {
  o = o || {}; const A = Array.from(pats(W)), half = H / 2, reg = o.regOf && o.regOf.some(x => x >= 0) ? o.regOf : null;
  const rHalf = reg ? (() => { const n = []; reg.forEach(b => { n[b] = (n[b] || 0) + 1; }); return n.map(x => x / 2); })() : null;
  const bit = (p, x) => (p >> x) & 1;
  for (let attempt = 0; attempt < 80; attempt++) {
    const rows = [], c1 = new Int8Array(W), r1 = reg ? new Int16Array(rHalf.length) : null, r0 = reg ? new Int16Array(rHalf.length) : null; let nodes = 0;
    const ord = []; for (let y = 0; y < H; y++) ord.push(R.shuffle(A.slice()));
    const fits = (y, p) => {
      for (const q of rows) if (q === p) return false;
      for (let x = 0; x < W; x++) { const b = bit(p, x), ones = c1[x] + b, zeros = (y + 1) - ones; if (ones > half || zeros > half) return false;
        if (y >= 2 && bit(rows[y - 1], x) === b && bit(rows[y - 2], x) === b) return false; }
      if (reg) { const a1 = new Map(), a0 = new Map(); for (let x = 0; x < W; x++) { const g = reg[y * W + x], b = bit(p, x), m = b ? a1 : a0; m.set(g, (m.get(g) || 0) + 1); }
        for (const [g, k] of a1) if (r1[g] + k > rHalf[g]) return false; for (const [g, k] of a0) if (r0[g] + k > rHalf[g]) return false; }
      return true;
    };
    const go = y => {
      if (++nodes > 20000) return false;
      if (y === H) { const s = new Set(); for (let x = 0; x < W; x++) { let c = 0; for (let yy = 0; yy < H; yy++) c |= bit(rows[yy], x) << yy; if (s.has(c)) return false; s.add(c); } return true; }
      const add = (p, d) => { for (let x = 0; x < W; x++) { const b = bit(p, x); c1[x] += b * d; if (reg) { if (b) r1[reg[y * W + x]] += d; else r0[reg[y * W + x]] += d; } } };
      for (const p of ord[y]) { if (!fits(y, p)) continue; rows.push(p); add(p, 1); if (go(y + 1)) return true; rows.pop(); add(p, -1); }
      return false;
    };
    if (go(0)) { const v = new Int8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) v[y * W + x] = bit(rows[y], x); return v; }
  }
  return null;
}
function withClues(P0, giv, marks) { let p = ''; for (let i = 0; i < P0.N; i++) p += giv[i] < 0 ? '.' : String(giv[i]); const J = { w: P0.W, h: P0.H, p }; if (marks.length) J.m = marks.map(m => m.a * 4 + m.dir * 2 + m.t); if (P0.rg) J.rg = P0.rg; else if (P0.bx) J.bx = P0.bx.slice(); return parse(J); }
/* cfg: { w, h, maxT, needT, sym, bx (rectangular blocks [bw, bh]), rg (with bx: the blocks made uneven), mk (share of the neighbour pairs
   given as marks), keep (a share of the cells given back after the thinning: easier boards), maxDepth } */
function build(R, cfg) {
  const W = cfg.w, H = cfg.h, rg = cfg.bx && cfg.rg ? unevenBlocks(R, W, H, cfg.bx) : '';
  const sol = fullGrid(R, W, H, { regOf: cfg.bx ? regions(W, H, cfg.bx, rg) : null }); if (!sol) return null;
  const J0 = { w: W, h: H, p: Array.from(sol).join('') }; if (rg) J0.rg = rg; else if (cfg.bx) J0.bx = cfg.bx.slice();
  if (cfg.mk) { const ms = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x;
      if (x + 1 < W && R() < cfg.mk) ms.push(i * 4 + (sol[i] === sol[i + 1] ? 0 : 1));
      if (y + 1 < H && R() < cfg.mk) ms.push(i * 4 + 2 + (sol[i] === sol[i + W] ? 0 : 1)); }
    J0.m = ms; }
  const P0 = parse(J0), maxT = cfg.maxT || 4, giv = Int8Array.from(sol);
  const ok = (g2, ms) => solveLogic(withClues(P0, g2, ms), { maxT, maxDepth: cfg.maxDepth }).ok;
  let marks = P0.marks;
  // thin: a random order of the cells (and the marks), each taken away if a person can still solve it
  // (cfg.sym: the givens stay point-symmetric — a cell and its half-turn partner go together)
  const order = R.shuffle(Array.from({ length: W * H }, (_, i) => i));
  for (const i of order) { const j = cfg.sym ? W * H - 1 - i : i; if (cfg.sym && j < i) continue;
    const k = giv[i], k2 = giv[j]; giv[i] = -1; giv[j] = -1; if (!ok(giv, marks)) { giv[i] = k; giv[j] = k2; } }
  if (marks.length) { const keep = new Set(marks.map((_, j) => j));
    for (const j of R.shuffle(marks.map((_, q) => q))) { keep.delete(j); if (!ok(giv, marks.filter((_, q) => keep.has(q)))) keep.add(j); }
    marks = marks.filter((_, q) => keep.has(q)); }
  if (cfg.keep) { const empty = R.shuffle(Array.from({ length: W * H }, (_, i) => i).filter(i => giv[i] < 0)); const n = Math.round(W * H * cfg.keep); for (let q = 0; q < n && q < empty.length; q++) giv[empty[q]] = sol[empty[q]]; }
  const P = withClues(P0, giv, marks); P.sol = sol;
  return P;
}
function generate(seed, cfg, tries) {
  const R = rng(seed); tries = tries || 30;
  for (let t = 0; t < tries; t++) {
    const P = build(R, cfg); if (!P) continue;
    const L = solveLogic(P, { maxT: cfg.maxT || 4, maxDepth: cfg.maxDepth });
    if (!L.ok) continue;
    if (cfg.needT && L.maxT < cfg.needT) continue;
    if (cfg.minHard && L.rounds.filter(r => r.t >= 3).length < cfg.minHard) continue;
    if (cfg.needMk && P.marks.length < cfg.needMk) continue;
    const M = metrics(P, L);
    if (cfg.D && (M.D < cfg.D[0] || M.D > cfg.D[1])) continue;
    if (cfg.minQ && M.q < cfg.minQ) continue;
    const J = pack(P, P.G, { d: M.D, q: M.q, k: L.maxT }); Object.defineProperty(J, 'M', { value: M, enumerable: false });
    return J;
  }
  return null;
}

// ------------------------------------------------------------------ daily (built on the device: same seed → same puzzle)
// GEN_V names this generator; changing the generator changes future dailies only (the date is part of the seed).
const GEN_V = 1;
const DAILY = {
  e: { w: 6, h: 6, maxT: 2, keep: .06 },
  m: { w: 8, h: 8, maxT: 3, needT: 2 },
  h: { w: 10, h: 10, maxT: 4, needT: 3 },
};
// if a seed finds nothing, the next seed of the same day (…:<tier>:1, :2 …) tries again; every device follows the same order
function daily(date, tier) {
  for (let r = 0; r < 12; r++) {
    const seed = hash('zeroone:' + GEN_V + ':' + date + ':' + tier + (r ? ':' + r : ''));
    const J = generate(seed, DAILY[tier], 6); if (J) return J;
  }
  return generate(hash('zeroone:' + GEN_V + ':' + date + ':' + tier + ':easy'), Object.assign({}, DAILY[tier], { needT: 0 }), 40);
}
/* 変わり種の日 (the puzzle portals' rule: ふつう / むずかしい take a variant rule some days of the week — shared/dailyvar.js picks the
   days and the rule; the puzzles come from daily-var.json, tools/gen-daily-var.js). A rule added later: a new entry from a future date. */
const DVAR_PLAN = [{ from: '2026-12-12', m: ['eq', 'bx', 'rg'], h: ['eq', 'bx', 'rg', 'mix'] }];

const api = { DVAR_PLAN, rng, hash, pats, regions, unevenBlocks, parse, pack, newState, clone, set, setMany, undo, next, filled, lineBits, errors, done, count,
  TNAME, linePats, passPair, passCount, passLine, passTrial, broken, propagate, solveLogic, countSolutions, solve, hint, whyCells, metrics,
  fullGrid, build, generate, daily, DAILY, GEN_V };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.ZeroEngine = api;
})(typeof self !== 'undefined' ? self : this);
