// 立体四目並べ (cube4/) — engine. Pure JS: Node (module.exports), the browser (window.Cube4Engine) and a Worker (onmessage).
// The board is an n×n×n cube; a cell is i = x + n·y + n²·z (z = the layer, 0 = the bottom). A line is n cells in a row along one of
// the 13 directions (3 axes, 6 face diagonals, 4 space diagonals): 4×4×4 has 76 lines, 3×3×3 49, 5×5×5 109.
// Variants (RULES): 1 = 4×4×4 free placement (the standard), 2 = 4×4×4 with gravity (a piece drops down its column),
// 3 = 3×3×3, 4 = 5×5×5. The first to fill a line wins; a full cube with no line is a draw.
// AI: negamax αβ with a transposition table, iterative deepening, threat extensions, and a threat-space search (VCF: a chain of
// threats — every move makes a line of n−1 that the opponent must block — ending in a double threat). The top level as the first
// player on the standard cube also reads the opening book (BOOK, made by tools/solve.js: a proof that the first player wins).
(function (root) {
'use strict';

const RULES = {
  1: { id: 1, n: 4, grav: false, key: 'std' },
  2: { id: 2, n: 4, grav: true, key: 'grav' },
  3: { id: 3, n: 3, grav: false, key: 'mini' },
  4: { id: 4, n: 5, grav: false, key: 'big' },
};
const RULE_IDS = [1, 2, 3, 4];
const rule = z => RULES[z] || RULES[1];

// ---------- seeded random numbers ----------
function hashStr(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; }
function rng(seed) { let a = (typeof seed === 'string' ? hashStr(seed) : seed) >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- geometry (cached per n) ----------
const GEOS = {};
function geo(n) {
  if (GEOS[n]) return GEOS[n];
  const N = n * n * n, idx = (x, y, z) => x + n * y + n * n * z, lines = [], dirs = [];
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
    if (!dx && !dy && !dz) continue;
    const f = dx || dy || dz; if (f < 0) continue;   // one of each ± pair
    dirs.push([dx, dy, dz]);
  }
  for (const [dx, dy, dz] of dirs) {
    for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) {
      const ex = x + dx * (n - 1), ey = y + dy * (n - 1), ez = z + dz * (n - 1);
      if (ex < 0 || ex >= n || ey < 0 || ey >= n || ez < 0 || ez >= n) continue;
      // the start of the line (the previous cell off the cube)
      const px = x - dx, py = y - dy, pz = z - dz;
      if (px >= 0 && px < n && py >= 0 && py < n && pz >= 0 && pz < n) continue;
      const L = []; for (let k = 0; k < n; k++) L.push(idx(x + dx * k, y + dy * k, z + dz * k));
      lines.push({ cells: L, d: [dx, dy, dz], kind: (dx ? 1 : 0) + (dy ? 1 : 0) + (dz ? 1 : 0) });   // kind 1 = straight, 2 = face diagonal, 3 = space diagonal
    }
  }
  const L = lines.length, LC = new Int16Array(L * n);
  lines.forEach((l, i) => l.cells.forEach((c, k) => { LC[i * n + k] = c; }));
  const cl = Array.from({ length: N }, () => []);
  lines.forEach((l, i) => l.cells.forEach(c => cl[c].push(i)));
  const CLo = new Int32Array(N + 1), CL = new Int16Array(lines.length * n);
  { let o = 0; for (let c = 0; c < N; c++) { CLo[c] = o; for (const li of cl[c]) CL[o++] = li; } CLo[N] = o; }
  const deg = cl.map(a => a.length);
  const xyz = c => [c % n, Math.floor(c / n) % n, Math.floor(c / (n * n))];
  // the symmetries: permutations of the cells that map lines to lines (4×4×4: 192 — the 48 of the cube × the 4 "inside-out" maps)
  const syms = symmetries(n, lines, N);
  // zobrist keys
  const r = rng('cube4-z' + n), Z = [new Uint32Array(N * 2), new Uint32Array(N * 2)];
  for (let i = 0; i < N * 2; i++) { Z[0][i] = (r() * 4294967296) >>> 0; Z[1][i] = (r() * 4294967296) >>> 0; }
  return (GEOS[n] = { n, N, L, lines, LC, cl, CLo, CL, deg, xyz, idx, syms, Z });
}
function symmetries(n, lines, N) {
  const key = new Set(lines.map(l => l.cells.slice().sort((a, b) => a - b).join(',')));
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  // value maps applied to every coordinate: all permutations of 0..n-1 that keep "is a line" (tested by brute force on the line set)
  const vals = [];
  const permute = (a, k, out) => { if (k === a.length) { out.push(a.slice()); return; } for (let i = k; i < a.length; i++) { [a[k], a[i]] = [a[i], a[k]]; permute(a, k + 1, out); [a[k], a[i]] = [a[i], a[k]]; } };
  const all = []; permute(Array.from({ length: n }, (_, i) => i), 0, all);
  const out = [], seen = new Set();
  // the same value map σ on every axis, then each axis may be reversed, then the axes permuted (tested on the line set)
  const rev = v => n - 1 - v;
  for (const p of perms) for (const sg of all) for (let rf = 0; rf < 8; rf++) {
    const P = new Int16Array(N), f = [rf & 1, rf & 2, rf & 4];
    for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) {
      const c = [x, y, z], q = [0, 1, 2].map(a => { const v = sg[c[p[a]]]; return f[a] ? rev(v) : v; });
      P[x + n * y + n * n * z] = q[0] + n * q[1] + n * n * q[2];
    }
    const k = P.join(','); if (seen.has(k)) continue;
    let ok = true;
    for (const l of lines) { const m = l.cells.map(c => P[c]).sort((a, b) => a - b).join(','); if (!key.has(m)) { ok = false; break; } }
    if (ok) { seen.add(k); out.push(P); }
  }
  return out;
}

// ---------- the position ----------
// b: 0 empty · 1 the first player · 2 the second; c0 / c1: per line, how many of player 1 / 2; h: per column (gravity) the height
class Pos {
  constructor(z) {
    const R = rule(z), G = geo(R.n);
    this.z = R.id; this.R = R; this.G = G; this.n = R.n; this.N = G.N; this.grav = R.grav;
    this.b = new Int8Array(G.N); this.c = [null, new Int8Array(G.L), new Int8Array(G.L)];
    this.h = new Int8Array(R.n * R.n); this.ply = 0; this.mv = []; this.win = 0; this.winLine = -1;
    this.hh = 0; this.hl = 0; this.sw = 0;   // (sw: a 'pass' flips whose turn it is — the solver's null move)
  }
  clone() { const p = new Pos(this.z); p.b.set(this.b); p.c[1].set(this.c[1]); p.c[2].set(this.c[2]); p.h.set(this.h); p.ply = this.ply; p.mv = this.mv.slice(); p.win = this.win; p.winLine = this.winLine; p.hh = this.hh; p.hl = this.hl; p.sw = this.sw; return p; }
  side() { return ((this.ply + this.sw) & 1) ? 2 : 1; }
  legal(c) { if (c < 0 || c >= this.N || this.b[c] || this.win) return false; if (!this.grav) return true; const nn = this.n * this.n; return Math.floor(c / nn) === this.h[c % nn]; }
  moves() { const out = []; if (this.win || this.ply >= this.N) return out; if (this.grav) { const nn = this.n * this.n; for (let col = 0; col < nn; col++) if (this.h[col] < this.n) out.push(col + nn * this.h[col]); } else for (let c = 0; c < this.N; c++) if (!this.b[c]) out.push(c); return out; }
  // the cell a tap on column col (gravity) lands in
  drop(col) { const nn = this.n * this.n; return this.h[col] < this.n ? col + nn * this.h[col] : -1; }
  play(c) {
    const p = this.side(), G = this.G, cc = this.c[p];
    this.b[c] = p; this.mv.push(c); this.ply++;
    if (this.grav) this.h[c % (this.n * this.n)]++;
    this.hh ^= G.Z[0][c * 2 + p - 1]; this.hl ^= G.Z[1][c * 2 + p - 1];
    for (let o = G.CLo[c], e = G.CLo[c + 1]; o < e; o++) { const li = G.CL[o]; if (++cc[li] === this.n && !this.win) { this.win = p; this.winLine = li; } }
  }
  undo() {
    const c = this.mv.pop(); if (c == null) return; const p = this.b[c], G = this.G, cc = this.c[p];
    this.b[c] = 0; this.ply--;
    if (this.grav) this.h[c % (this.n * this.n)]--;
    this.hh ^= G.Z[0][c * 2 + p - 1]; this.hl ^= G.Z[1][c * 2 + p - 1];
    for (let o = G.CLo[c], e = G.CLo[c + 1]; o < e; o++) cc[G.CL[o]]--;
    if (this.win) { this.win = 0; this.winLine = -1; for (let li = 0; li < G.L; li++) { if (this.c[1][li] === this.n) { this.win = 1; this.winLine = li; break; } if (this.c[2][li] === this.n) { this.win = 2; this.winLine = li; break; } } }
  }
  full() { return this.ply >= this.N; }
  over() { return !!this.win || this.full(); }
  // the empty cell of each line where p has n−1 and the other none (p would win there). playable: only cells one can play now
  threats(p, playable) {
    const G = this.G, n = this.n, cp = this.c[p], co = this.c[3 - p], out = [];
    for (let li = 0; li < G.L; li++) {
      if (cp[li] !== n - 1 || co[li]) continue;
      for (let k = 0; k < n; k++) { const c = G.LC[li * n + k]; if (!this.b[c]) { if ((!playable || this.legal(c)) && !out.includes(c)) out.push(c); break; } }
    }
    return out;
  }
  // the lines p has filled (for the glow)
  lineCells(li) { const n = this.n; return Array.from(this.G.LC.subarray(li * n, li * n + n)); }
  key() { return this.mv.join('.'); }
  static from(z, moves) { const p = new Pos(z); for (const c of moves) { if (!p.legal(c)) break; p.play(c); } return p; }
}

// ---------- the canonical form (the same position under the cube's symmetries) ----------
function canon(pos) {
  const S = pos.G.syms, N = pos.N; let best = null, bs = -1;
  for (let s = 0; s < S.length; s++) {
    const P = S[s];
    // compare lexicographically cell by cell of the image (string-free)
    if (best === null) { best = new Int8Array(N); for (let c = 0; c < N; c++) best[P[c]] = pos.b[c]; bs = s; continue; }
    const img = new Int8Array(N); for (let c = 0; c < N; c++) img[P[c]] = pos.b[c];
    let d = 0; for (let c = 0; c < N; c++) { if (img[c] !== best[c]) { d = img[c] - best[c]; break; } }
    if (d < 0) { best = img; bs = s; }
  }
  let k = ''; for (let c = 0; c < N; c++) k += best[c];
  return { key: k, sym: bs };
}
// the inverse of symmetry s applied to a cell of the canonical board
function unsym(G, s, c) { const P = G.syms[s]; for (let i = 0; i < P.length; i++) if (P[i] === c) return i; return -1; }
function bookKey(pos) { const k = canon(pos); let s = ''; for (let i = 0; i < k.key.length; i += 2) s += String.fromCharCode(48 + (+k.key[i]) * 3 + (+(k.key[i + 1] || 0))); return { key: s, sym: k.sym }; }

// ---------- threat-space search (VCF) ----------
// Can `a` (to move) win by a chain of forcing moves? Returns the number of a's moves to the win (1 = wins now) or 0.
// Every move of a makes at least one line of n−1 (or is the forced block of the other's single threat and makes one);
// the other must answer on the one threat cell (no win of its own is open: a blocks every threat first); two threats = the win.
function vcf(pos, a, depth, budget) {
  const st = { nodes: 0, budget: budget || 20000 };
  const r = vcfRec(pos, a, depth, st);
  return r ? r : 0;
}
function vcfRec(pos, a, depth, st) {
  if (++st.nodes > st.budget) return 0;
  const d = 3 - a, n = pos.n, G = pos.G;
  if (pos.threats(a, true).length) return 1;
  if (depth <= 1) return 0;
  const D = pos.threats(d, true);
  if (D.length >= 2) return 0;
  let cand;
  if (D.length === 1) cand = [D[0]];
  else {
    cand = []; const ca = pos.c[a], cd = pos.c[d], sc = new Map();
    for (let li = 0; li < G.L; li++) {
      if (ca[li] !== n - 2 || cd[li]) continue;
      for (let k = 0; k < n; k++) { const c = G.LC[li * n + k]; if (!pos.b[c] && (!pos.grav || pos.legal(c))) sc.set(c, (sc.get(c) || 0) + 1); }
    }
    cand = [...sc.keys()].sort((x, y) => (sc.get(y) - sc.get(x)) || (G.deg[y] - G.deg[x]));
  }
  let best = 0;
  for (const m of cand) {
    if (!pos.legal(m)) continue;
    pos.play(m);
    if (pos.win === a) { pos.undo(); return 1; }
    const T = pos.threats(a, true);
    let r = 0;
    if (T.length >= 2) r = 2;
    else if (T.length === 1) {
      const t = T[0];
      if (pos.threats(d, true).length === 0 || true) {
        pos.play(t);
        if (pos.win !== d) { const q = vcfRec(pos, a, depth - 1, st); if (q) r = q + 1; }
        pos.undo();
      }
    }
    pos.undo();
    if (r && (!best || r < best)) { best = r; if (best <= 2) break; }
    if (st.nodes > st.budget) break;
  }
  return best;
}
// the whole chain: [a1, d1, a2, d2, …, aw] (a's moves and the forced answers; the last two of a's are the double threat and the win)
function vcfPath(pos, a, depth, budget) {
  const st = { nodes: 0, budget: budget || 20000 }, path = [];
  const ok = pathRec(pos, a, depth, st, path);
  return ok ? path : null;
}
function pathRec(pos, a, depth, st, path) {
  if (++st.nodes > st.budget) return false;
  const d = 3 - a, n = pos.n, G = pos.G;
  const W = pos.threats(a, true); if (W.length) { path.push(W[0]); return true; }
  if (depth <= 1) return false;
  const D = pos.threats(d, true); if (D.length >= 2) return false;
  let cand;
  if (D.length === 1) cand = [D[0]];
  else { const sc = new Map(); for (let li = 0; li < G.L; li++) { if (pos.c[a][li] !== n - 2 || pos.c[d][li]) continue; for (let k = 0; k < n; k++) { const c = G.LC[li * n + k]; if (!pos.b[c] && pos.legal(c)) sc.set(c, (sc.get(c) || 0) + 1); } } cand = [...sc.keys()].sort((x, y) => (sc.get(y) - sc.get(x)) || (G.deg[y] - G.deg[x])); }
  for (const m of cand) {
    if (!pos.legal(m)) continue;
    pos.play(m);
    const T = pos.threats(a, true);
    if (T.length >= 2) { pos.undo(); path.push(m, -1, T[0]); return true; }   // (-1: the other blocks either; the win is on the other)
    if (T.length === 1) {
      pos.play(T[0]);
      if (pos.win !== d) { path.push(m, T[0]); if (pathRec(pos, a, depth - 1, st, path)) { pos.undo(); pos.undo(); return true; } path.length -= 2; }
      pos.undo();
    }
    pos.undo();
    if (st.nodes > st.budget) break;
  }
  return false;
}
// replay a chain after the other has made a move (the solver's relevance check): true if a still wins by it
function replay(pos, a, path) {
  const d = 3 - a; let k = 0, made = 0, ok = false;
  for (; k < path.length; k += 2) {
    const m = path[k];
    if (pos.threats(a, true).length) { ok = true; break; }
    { const Dt = pos.threats(d, true); if (Dt.length >= 2 || (Dt.length === 1 && Dt[0] !== m)) break; }
    if (!pos.legal(m)) break;
    pos.play(m); made++;
    if (pos.win === a) { ok = true; break; }
    const T = pos.threats(a, true);
    if (T.length >= 2) { ok = true; break; }
    if (T.length !== 1) break;
    pos.play(T[0]); made++;
    if (pos.win === d) break;
  }
  while (made--) pos.undo();
  return ok;
}
// the first move of a's VCF (or -1)
function vcfMove(pos, a, depth, budget) {
  const st = { nodes: 0, budget: budget || 20000 };
  const T = pos.threats(a, true); if (T.length) return { m: T[0], len: 1 };
  const d = 3 - a, n = pos.n, G = pos.G, D = pos.threats(d, true);
  if (D.length >= 2) return null;
  let cand;
  if (D.length === 1) cand = [D[0]];
  else { const sc = new Map(); for (let li = 0; li < G.L; li++) { if (pos.c[a][li] !== n - 2 || pos.c[d][li]) continue; for (let k = 0; k < n; k++) { const c = G.LC[li * n + k]; if (!pos.b[c] && pos.legal(c)) sc.set(c, (sc.get(c) || 0) + 1); } } cand = [...sc.keys()].sort((x, y) => (sc.get(y) - sc.get(x)) || (G.deg[y] - G.deg[x])); }
  let best = null;
  for (const m of cand) {
    pos.play(m); let r = 0;
    const Ta = pos.threats(a, true);
    if (Ta.length >= 2) r = 2; else if (Ta.length === 1) { pos.play(Ta[0]); if (pos.win !== d) { const q = vcfRec(pos, a, depth - 1, st); if (q) r = q + 1; } pos.undo(); }
    pos.undo();
    if (r && (!best || r < best.len)) { best = { m, len: r }; if (r <= 2) break; }
    if (st.nodes > st.budget) break;
  }
  return best;
}

// ---------- evaluation ----------
const WIN = 100000;
function weights(n) { const w = [0]; for (let k = 1; k < n; k++) w.push(Math.round(Math.pow(5.2, k - 1))); return w; }
const WT = {};
function evaluate(pos, p) {
  const G = pos.G, n = pos.n, W = WT[n] || (WT[n] = weights(n)), cp = pos.c[p], co = pos.c[3 - p];
  let s = 0, tp = 0, to = 0;
  for (let li = 0; li < G.L; li++) {
    const a = cp[li], b = co[li];
    if (a && !b) { s += W[a]; if (a === n - 1) tp++; }
    else if (b && !a) { s -= W[b] * 1.12; if (b === n - 1) to++; }
  }
  // the cells on 7 lines (corners and the inner core) are worth holding
  return s + (tp >= 2 ? 400 : 0) - (to >= 2 ? 500 : 0);
}

// ---------- αβ search ----------
const TTN = 1 << 18;
class Searcher {
  constructor() { this.tk = new Uint32Array(TTN); this.tv = new Int32Array(TTN); this.td = new Int8Array(TTN); this.tf = new Int8Array(TTN); this.tm = new Int16Array(TTN); this.hist = new Int32Array(125); }
  clear() { this.tk.fill(0); this.td.fill(0); this.hist.fill(0); }
  order(pos, p, list, ttm) {
    const G = pos.G, n = pos.n, cp = pos.c[p], co = pos.c[3 - p], W = WT[n] || (WT[n] = weights(n));
    const sc = new Float64Array(list.length);
    for (let i = 0; i < list.length; i++) {
      const c = list[i]; let s = G.deg[c] * 2 + this.hist[c] / 64;
      for (let o = G.CLo[c], e = G.CLo[c + 1]; o < e; o++) { const li = G.CL[o], a = cp[li], b = co[li]; if (!b) s += W[a + 1 > n - 1 ? n - 1 : a + 1] * (a === n - 2 ? 3 : 1); if (!a) s += W[b] * .9; }
      if (c === ttm) s += 1e9;
      sc[i] = s;
    }
    const idx = list.map((_, i) => i).sort((x, y) => sc[y] - sc[x]);
    return idx.map(i => list[i]);
  }
  search(pos, depth, alpha, beta, ply, st) {
    if (++st.nodes > st.max || ((st.nodes & 31) === 0 && st.deadline && Date.now() > st.deadline)) { st.abort = true; return 0; }
    const p = pos.side(), o = 3 - p;
    if (pos.full()) return 0;
    const mine = pos.threats(p, true); if (mine.length) { if (ply === 0) st.best = mine[0]; return WIN - ply - 1; }
    const theirs = pos.threats(o, true);
    if (theirs.length >= 2) { if (ply === 0) st.best = theirs[0]; return -(WIN - ply - 2); }
    let list;
    if (theirs.length === 1) { list = [theirs[0]]; depth += 1; }   // (a forced block: extend)
    else {
      if (depth <= 0) {
        if (st.vcf && !pos.grav) { const v = vcf(pos, p, st.vcf, 600); if (v) return WIN - ply - 2 * v; }
        return evaluate(pos, p);
      }
      list = pos.moves();
    }
    const slot = pos.hl & (TTN - 1); let ttm = -1;
    if (this.tk[slot] === (pos.hh | 1) >>> 0) {
      ttm = this.tm[slot];
      if (this.td[slot] >= depth && ply > 0) { const v = this.tv[slot], f = this.tf[slot]; if (f === 0) return v; if (f === 1 && v >= beta) return v; if (f === 2 && v <= alpha) return v; }
    }
    if (list.length > 1) list = this.order(pos, p, list, ttm);
    if (ply === 0 && st.rootFilter) list = st.rootFilter(list);
    let best = -WIN * 2, bm = list[0], a0 = alpha;
    for (let i = 0; i < list.length; i++) {
      const m = list[i]; pos.play(m);
      let v;
      if (pos.win) v = WIN - ply - 1;
      else if (i === 0) v = -this.search(pos, depth - 1, -beta, -alpha, ply + 1, st);
      else { v = -this.search(pos, depth - 1, -alpha - 1, -alpha, ply + 1, st); if (v > alpha && v < beta && !st.abort) v = -this.search(pos, depth - 1, -beta, -alpha, ply + 1, st); }
      pos.undo();
      if (st.abort) return 0;
      if (ply === 0 && st.rootScores) st.rootScores.set(m, v);
      if (v > best) { best = v; bm = m; if (ply === 0) st.best = m; }
      if (v > alpha) alpha = v;
      if (alpha >= beta) { this.hist[m] += depth * depth; break; }
    }
    this.tk[slot] = (pos.hh | 1) >>> 0; this.tv[slot] = best; this.td[slot] = depth; this.tm[slot] = bm;
    this.tf[slot] = best <= a0 ? 2 : best >= beta ? 1 : 0;
    return best;
  }
}
const SR = new Searcher();

// ---------- levels (Lv.1–20) ----------
// depth: αβ depth (plies) · vcf: the threat chain depth at the leaves and at the root · miss: chance to overlook the opponent's
// threat (low levels) · noise: random spread on the root scores · book: the opening book as the first player
const LEVELS = [null,
  { depth: 0, vcf: 0, miss: .55, noise: 900, win: .5 },      // 1 入門: often misses a threat, plays almost anywhere
  { depth: 0, vcf: 0, miss: .4, noise: 600, win: .7 },       // 2
  { depth: 1, vcf: 0, miss: .3, noise: 420, win: .85 },      // 3
  { depth: 1, vcf: 0, miss: .2, noise: 300, win: 1 },        // 4
  { depth: 2, vcf: 0, miss: .12, noise: 220, win: 1 },       // 5
  { depth: 2, vcf: 2, miss: .06, noise: 160, win: 1 },       // 6
  { depth: 2, vcf: 3, miss: .03, noise: 110, win: 1 },       // 7
  { depth: 3, vcf: 3, miss: 0, noise: 80, win: 1 },          // 8
  { depth: 3, vcf: 4, miss: 0, noise: 50, win: 1, ms: 500 },          // 9
  { depth: 3, vcf: 5, miss: 0, noise: 30, win: 1, ms: 600 },          // 10
  { depth: 4, vcf: 5, miss: 0, noise: 20, win: 1, ms: 700 },          // 11
  { depth: 4, vcf: 6, miss: 0, noise: 12, win: 1, rootVcf: 6, ms: 800 },   // 12
  { depth: 4, vcf: 7, miss: 0, noise: 6, win: 1, rootVcf: 8, ms: 900 },    // 13
  { depth: 5, vcf: 7, miss: 0, noise: 3, win: 1, rootVcf: 10, ms: 900 },    // 14
  { depth: 5, vcf: 8, miss: 0, noise: 0, win: 1, rootVcf: 12, ms: 1200 },   // 15
  { depth: 6, vcf: 8, miss: 0, noise: 0, win: 1, rootVcf: 14, ms: 1500, def: 1 },   // 16
  { depth: 6, vcf: 9, miss: 0, noise: 0, win: 1, rootVcf: 16, ms: 1800, def: 1 },   // 17
  { depth: 7, vcf: 10, miss: 0, noise: 0, win: 1, rootVcf: 18, ms: 2200, def: 1 },  // 18
  { depth: 8, vcf: 10, miss: 0, noise: 0, win: 1, rootVcf: 22, ms: 2600, def: 1, book: 1 },  // 19
  { depth: 9, vcf: 12, miss: 0, noise: 0, win: 1, rootVcf: 30, ms: 3200, def: 1, book: 1 },  // 20 最上級: the book's sure win as the first player
];
let BOOK = null;   // { key → cell on the canonical board } (tools/solve.js)
function setBook(b) { BOOK = b || null; }
function bookMove(pos) {
  if (!BOOK || pos.z !== 1 || pos.side() !== 1) return -1;
  const k = bookKey(pos), m = BOOK[k.key]; if (m == null) return -1;
  const c = unsym(pos.G, k.sym, m);
  return pos.legal(c) ? c : -1;
}

// the AI's move. opts: { level, rnd (a random function), ms }
function think(pos0, opts) {
  const o = opts || {}, lv = LEVELS[Math.max(1, Math.min(20, o.level | 0 || 10))], r = o.rnd || Math.random;
  const pos = pos0.clone(), p = pos.side(), q = 3 - p, legal = pos.moves();
  if (!legal.length) return { move: -1 };
  if (legal.length === 1) return { move: legal[0], why: 'only' };
  // a win now (the low levels sometimes look past it)
  const mine = pos.threats(p, true);
  if (mine.length && r() < lv.win) return { move: mine[0], why: 'win', score: WIN };
  // the opponent's threat (a low level may miss it)
  const theirs = pos.threats(q, true);
  if (theirs.length && r() >= lv.miss) {
    if (theirs.length === 1) {
      // blocking is forced — unless a lost position: then the block anyway (the slowest loss)
      return { move: theirs[0], why: 'block' };
    }
    return { move: resist(pos, theirs), why: 'lost' };
  }
  // the book (the first player's proof)
  if (lv.book) { const b = bookMove(pos); if (b >= 0) return { move: b, why: 'book' }; }
  // a threat chain to the win
  if (lv.rootVcf && !pos.grav) { const v = vcfMove(pos, p, lv.rootVcf, 60000); if (v) return { move: v.m, why: 'vcf', len: v.len, score: WIN - 2 * v.len }; }
  else if (lv.vcf >= 2 && !pos.grav) { const v = vcfMove(pos, p, lv.vcf, 4000); if (v) return { move: v.m, why: 'vcf', len: v.len }; }
  // the level's search
  if (lv.depth <= 0) {
    // a quick look: each move scored by the static evaluation after it, plus noise
    let best = -1, bv = -Infinity;
    for (const m of legal) { pos.play(m); const v = -evaluate(pos, q) + (r() - .5) * lv.noise * 2; pos.undo(); if (v > bv) { bv = v; best = m; } }
    return { move: best, why: 'eval' };
  }
  const st = { nodes: 0, max: 4e6, vcf: lv.vcf, best: legal[0], rootScores: new Map(), deadline: lv.ms ? Date.now() + (o.ms || lv.ms) : 0 };
  // (the defence: at the top levels, moves that hand the opponent a threat chain are dropped first)
  if (lv.def && !pos.grav) st.rootFilter = list => { const keep = list.filter(m => { pos.play(m); const bad = vcf(pos, q, Math.min(10, lv.vcf + 2), 1500) > 0; pos.undo(); return !bad; }); return keep.length ? keep : list; };
  let move = legal[0], score = 0;
  SR.hist.fill(0);
  for (let d = 1; d <= lv.depth; d++) {
    st.rootScores = new Map(); st.abort = false;
    const v = SR.search(pos, d, -WIN * 2, WIN * 2, 0, st);
    if (st.abort) break;
    move = st.best; score = v;
    if (Math.abs(v) > WIN - 200) break;
  }
  if (lv.noise && st.rootScores.size > 1 && Math.abs(score) < WIN - 200) {
    let best = move, bv = -Infinity;
    for (const [m, v] of st.rootScores) { if (v < -WIN + 200) continue; const x = v + (r() - .5) * lv.noise * 2; if (x > bv) { bv = x; best = m; } }
    move = best;
  }
  return { move, score, why: 'search', nodes: st.nodes };
}
// a lost position (two threats against): block the one that takes longest to lose / makes a threat of our own
function resist(pos, theirs) {
  const p = pos.side();
  let best = theirs[0], bv = -1;
  for (const c of theirs) { if (!pos.legal(c)) continue; pos.play(c); const mk = pos.threats(p, true).length; pos.undo(); if (mk > bv) { bv = mk; best = c; } }
  return best;
}
// a hint for the side to move: the best move by a strong search (fast)
function hint(pos) { return think(pos, { level: 16, ms: 700 }); }

// ---------- the static analysis used by the coach / lessons ----------
function lineInfo(pos) {
  const G = pos.G, n = pos.n, out = [];
  for (let li = 0; li < G.L; li++) out.push({ li, a: pos.c[1][li], b: pos.c[2][li], cells: Array.from(G.LC.subarray(li * n, li * n + n)), kind: G.lines[li].kind });
  return out;
}

const api = { RULES, RULE_IDS, rule, geo, Pos, canon, bookKey, unsym, vcf, vcfMove, vcfPath, replay, evaluate, think, hint, resist, LEVELS, setBook, bookMove, lineInfo, rng, hashStr, WIN, Searcher };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else if (typeof window !== 'undefined') window.Cube4Engine = api;
// Worker: { type: 'think', z, moves, level, id } → { id, move, why }; { type: 'book', book }
if (typeof window === 'undefined' && typeof self !== 'undefined' && typeof importScripts === 'function') {
  self.Cube4Engine = api;
  self.onmessage = e => {
    const d = e.data || {};
    if (d.type === 'book') { setBook(d.book); return; }
    if (d.type === 'think') { const pos = Pos.from(d.z, d.moves || []); const r = think(pos, { level: d.level, ms: d.ms }); self.postMessage({ id: d.id, move: r.move, why: r.why, score: r.score }); }
    if (d.type === 'vcf') { const pos = Pos.from(d.z, d.moves || []); const r = vcfMove(pos, pos.side(), d.depth || 16, d.budget || 60000); self.postMessage({ id: d.id, r }); }
  };
}
})(typeof window !== 'undefined' ? window : globalThis);
