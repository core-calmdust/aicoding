// 立体四目並べ (cube4/) — engine. Pure JS: Node (module.exports), the browser (window.Cube4Engine) and a Worker (onmessage).
// The game of the 16 posts (2026-11-30, remade): a square base with 4×4 = 16 upright posts; a player drops a bead down any post
// that has room (4 beads a post), so a bead always rests on the one below (gravity). The first to get 4 of their own in a row —
// along a row, a post (upright), a diagonal of one level, a diagonal across the levels, or a long diagonal of the cube — wins:
// 76 lines. A full cube with no line is a draw. (The family of Score Four (Funtastic 1968, Lakeside in the 1970s); the free
// placement of the 4×4×4 tic-tac-toe is not played here.)
// A cell is i = x + 4·y + 16·z (z = the level, 0 = the bottom); a post is x + 4·y; the cell a post takes next is post + 16·h[post].
// AI: negamax PVS αβ with a transposition table and iterative deepening over the 16 posts (the Connect Four way), a gravity-aware
// threat-space search (VCF: a chain of threats — each one the other must block at once — ending in a double threat or two threats
// stacked on one post) and an evaluation that knows the parity of the levels: in the end of a game the posts fill up in turns, so
// the first player gets the 1st and 3rd levels and the second player the 2nd and 4th — a threat on "one's own" level is worth more.
(function (root) {
'use strict';

const RULES = { 1: { id: 1, n: 4, grav: true, key: 'std' } };
const RULE_IDS = [1];
const rule = () => RULES[1];

// ---------- seeded random numbers ----------
function hashStr(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; }
function rng(seed) { let a = (typeof seed === 'string' ? hashStr(seed) : seed) >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- geometry ----------
let GEO = null;
function geo() {
  if (GEO) return GEO;
  const n = 4, N = 64, idx = (x, y, z) => x + n * y + n * n * z, lines = [], dirs = [];
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
    if (!dx && !dy && !dz) continue;
    const f = dx || dy || dz; if (f < 0) continue;   // one of each ± pair
    dirs.push([dx, dy, dz]);
  }
  for (const [dx, dy, dz] of dirs) {
    for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) {
      const ex = x + dx * (n - 1), ey = y + dy * (n - 1), ez = z + dz * (n - 1);
      if (ex < 0 || ex >= n || ey < 0 || ey >= n || ez < 0 || ez >= n) continue;
      const px = x - dx, py = y - dy, pz = z - dz;
      if (px >= 0 && px < n && py >= 0 && py < n && pz >= 0 && pz < n) continue;
      const L = []; for (let k = 0; k < n; k++) L.push(idx(x + dx * k, y + dy * k, z + dz * k));
      // kind: 1 a row of one level · 2 a post (upright) · 3 a diagonal of one level · 4 a slant across the levels · 5 a long diagonal
      const nz = (dx ? 1 : 0) + (dy ? 1 : 0) + (dz ? 1 : 0);
      const kind = nz === 3 ? 5 : nz === 1 ? (dz ? 2 : 1) : (dz ? 4 : 3);
      lines.push({ cells: L, d: [dx, dy, dz], kind });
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
  // the 8 symmetries of the square base (the levels stay put: gravity)
  const syms = [];
  for (let s = 0; s < 8; s++) {
    const P = new Int16Array(N);
    for (let c = 0; c < N; c++) { let [x, y, z] = xyz(c); if (s & 1) x = 3 - x; if (s & 2) y = 3 - y; if (s & 4) { const t = x; x = y; y = t; } P[c] = idx(x, y, z); }
    syms.push(P);
  }
  const r = rng('cube4-z4'), Z = [new Uint32Array(N * 2), new Uint32Array(N * 2)];
  for (let i = 0; i < N * 2; i++) { Z[0][i] = (r() * 4294967296) >>> 0; Z[1][i] = (r() * 4294967296) >>> 0; }
  return (GEO = { n, N, L, lines, LC, cl, CLo, CL, deg, xyz, idx, syms, Z });
}

// ---------- the position ----------
// b: 0 empty · 1 the first player · 2 the second; c[1] / c[2]: per line, how many beads of each; h: per post the height
class Pos {
  constructor() {
    const R = RULES[1], G = geo();
    this.z = 1; this.R = R; this.G = G; this.n = 4; this.N = 64; this.grav = true;
    this.b = new Int8Array(64); this.c = [null, new Int8Array(G.L), new Int8Array(G.L)];
    this.h = new Int8Array(16); this.ply = 0; this.mv = []; this.win = 0; this.winLine = -1;
    this.hh = 0; this.hl = 0;
  }
  clone() { const p = new Pos(); p.b.set(this.b); p.c[1].set(this.c[1]); p.c[2].set(this.c[2]); p.h.set(this.h); p.ply = this.ply; p.mv = this.mv.slice(); p.win = this.win; p.winLine = this.winLine; p.hh = this.hh; p.hl = this.hl; return p; }
  side() { return (this.ply & 1) ? 2 : 1; }
  legal(c) { return c >= 0 && c < 64 && !this.b[c] && !this.win && (c >> 4) === this.h[c & 15]; }
  moves() { const out = []; if (this.win || this.ply >= 64) return out; for (let col = 0; col < 16; col++) if (this.h[col] < 4) out.push(col + 16 * this.h[col]); return out; }
  // the cell a bead dropped down post col lands in (-1: the post is full)
  drop(col) { return this.h[col] < 4 ? col + 16 * this.h[col] : -1; }
  play(c) {
    const p = this.side(), G = this.G, cc = this.c[p];
    this.b[c] = p; this.mv.push(c); this.ply++; this.h[c & 15]++;
    this.hh ^= G.Z[0][c * 2 + p - 1]; this.hl ^= G.Z[1][c * 2 + p - 1];
    for (let o = G.CLo[c], e = G.CLo[c + 1]; o < e; o++) { const li = G.CL[o]; if (++cc[li] === 4 && !this.win) { this.win = p; this.winLine = li; } }
  }
  undo() {
    const c = this.mv.pop(); if (c == null) return; const p = this.b[c], G = this.G, cc = this.c[p];
    this.b[c] = 0; this.ply--; this.h[c & 15]--;
    this.hh ^= G.Z[0][c * 2 + p - 1]; this.hl ^= G.Z[1][c * 2 + p - 1];
    for (let o = G.CLo[c], e = G.CLo[c + 1]; o < e; o++) cc[G.CL[o]]--;
    if (this.win) { this.win = 0; this.winLine = -1; for (let li = 0; li < G.L; li++) { if (this.c[1][li] === 4) { this.win = 1; this.winLine = li; break; } if (this.c[2][li] === 4) { this.win = 2; this.winLine = li; break; } } }
  }
  full() { return this.ply >= 64; }
  over() { return !!this.win || this.full(); }
  // the empty cell of each line where p has 3 and the other none (p would win there). playable: only the cells a bead lands in now
  threats(p, playable) {
    const G = this.G, cp = this.c[p], co = this.c[3 - p], out = [];
    for (let li = 0; li < G.L; li++) {
      if (cp[li] !== 3 || co[li]) continue;
      for (let k = 0; k < 4; k++) { const c = G.LC[li * 4 + k]; if (!this.b[c]) { if ((!playable || this.legal(c)) && !out.includes(c)) out.push(c); break; } }
    }
    return out;
  }
  lineCells(li) { return Array.from(this.G.LC.subarray(li * 4, li * 4 + 4)); }
  key() { return this.mv.join('.'); }
  static from(z, moves) { const p = new Pos(); for (const c of moves || []) { if (!p.legal(c)) break; p.play(c); } return p; }
}
// the canonical key (the 8 symmetries of the base) — for dropping duplicate puzzles
function canon(pos) {
  const S = pos.G.syms; let best = null;
  for (const P of S) { const img = new Int8Array(64); for (let c = 0; c < 64; c++) img[P[c]] = pos.b[c]; const k = img.join(''); if (best === null || k < best) best = k; }
  return { key: best };
}

// ---------- threat-space search (VCF), gravity-aware ----------
// Can `a` (to move) win by a chain of forcing moves? Each move of a makes a threat the other must block at once (or two: the win);
// a move that lets the other win first — its own threat opened on the cell above — is no good. Returns a's moves to the win or 0.
// (A threat with a second one of a's right above it on the same post: the block opens the cell above, and a wins there.)
function forcingCands(pos, a) {
  const d = 3 - a, G = pos.G, sc = new Map();
  for (let li = 0; li < G.L; li++) {
    if (pos.c[a][li] !== 2 || pos.c[d][li]) continue;
    for (let k = 0; k < 4; k++) { const c = G.LC[li * 4 + k]; if (pos.legal(c)) sc.set(c, (sc.get(c) || 0) + 1); }
  }
  return [...sc.keys()].sort((x, y) => (sc.get(y) - sc.get(x)) || (G.deg[y] - G.deg[x]));
}
// after a's move m: 0 = not forcing / refuted; 2 = a double threat that the other cannot meet; or { block } the forced answer
function afterMove(pos, a) {
  const d = 3 - a;
  if (pos.win === a) return 1;
  if (pos.threats(d, true).length) return 0;            // the other wins first (our bead opened its cell)
  const T = pos.threats(a, true);
  if (T.length >= 2) return 2;
  if (T.length === 1) return { block: T[0] };
  return 0;
}
function vcf(pos, a, depth, budget) { const st = { nodes: 0, budget: budget || 20000 }; return vcfRec(pos, a, depth, st) || 0; }
function vcfRec(pos, a, depth, st) {
  if (++st.nodes > st.budget) return 0;
  const d = 3 - a;
  if (pos.threats(a, true).length) return 1;
  if (depth <= 1) return 0;
  const D = pos.threats(d, true);
  if (D.length >= 2) return 0;
  const cand = D.length === 1 ? [D[0]] : forcingCands(pos, a);
  let best = 0;
  for (const m of cand) {
    if (!pos.legal(m)) continue;
    pos.play(m);
    const f = afterMove(pos, a); let r = 0;
    if (f === 1) r = 1; else if (f === 2) r = 2;
    else if (f && f.block != null) {
      pos.play(f.block);
      if (pos.win !== d) { const q = vcfRec(pos, a, depth - 1, st); if (q) r = q + 1; }
      pos.undo();
    }
    pos.undo();
    if (r && (!best || r < best)) { best = r; if (best <= 2) break; }
    if (st.nodes > st.budget) break;
  }
  return best;
}
// the whole chain: [a1, d1, a2, d2, …, aw] (-1: the other blocks either of two threats; the win is on the other)
function vcfPath(pos, a, depth, budget) { const st = { nodes: 0, budget: budget || 20000 }, path = []; return pathRec(pos, a, depth, st, path) ? path : null; }
function pathRec(pos, a, depth, st, path) {
  if (++st.nodes > st.budget) return false;
  const d = 3 - a;
  const W = pos.threats(a, true); if (W.length) { path.push(W[0]); return true; }
  if (depth <= 1) return false;
  const D = pos.threats(d, true); if (D.length >= 2) return false;
  const cand = D.length === 1 ? [D[0]] : forcingCands(pos, a);
  // shortest first: try each depth bound in turn
  for (const m of cand) {
    if (!pos.legal(m)) continue;
    pos.play(m);
    const f = afterMove(pos, a);
    if (f === 2) { const T = pos.threats(a, true); pos.undo(); path.push(m, -1, T[0]); return true; }
    if (f && f.block != null) {
      pos.play(f.block);
      if (pos.win !== d) { path.push(m, f.block); if (pathRec(pos, a, depth - 1, st, path)) { pos.undo(); pos.undo(); return true; } path.length -= 2; }
      pos.undo();
    }
    pos.undo();
    if (st.nodes > st.budget) break;
  }
  return false;
}
function shortestPath(pos, a, maxL, budget) { for (let L = 1; L <= maxL; L++) { const p = vcfPath(pos, a, L, budget); if (p) return p; } return null; }
// replay a chain: true if a still wins by it from here
function replay(pos, a, path) {
  const d = 3 - a; let k = 0, made = 0, ok = false;
  for (; k < path.length; k += 2) {
    const m = path[k];
    if (pos.threats(a, true).length) { ok = true; break; }
    { const Dt = pos.threats(d, true); if (Dt.length >= 2 || (Dt.length === 1 && Dt[0] !== m)) break; }
    if (!pos.legal(m)) break;
    pos.play(m); made++;
    const f = afterMove(pos, a);
    if (f === 1 || f === 2) { ok = true; break; }
    if (!f) break;
    pos.play(f.block); made++;
    if (pos.win === d) break;
  }
  while (made--) pos.undo();
  return ok;
}
// the first move of a's shortest VCF (or null)
function vcfMove(pos, a, depth, budget) {
  const st = { nodes: 0, budget: budget || 20000 };
  const T = pos.threats(a, true); if (T.length) return { m: T[0], len: 1 };
  const d = 3 - a, D = pos.threats(d, true);
  if (D.length >= 2) return null;
  const cand = D.length === 1 ? [D[0]] : forcingCands(pos, a);
  let best = null;
  for (const m of cand) {
    pos.play(m); let r = 0;
    const f = afterMove(pos, a);
    if (f === 1) r = 1; else if (f === 2) r = 2;
    else if (f && f.block != null) { pos.play(f.block); if (pos.win !== d) { const q = vcfRec(pos, a, depth - 1, st); if (q) r = q + 1; } pos.undo(); }
    pos.undo();
    if (r && (!best || r < best.len)) { best = { m, len: r }; if (r <= 2) break; }
    if (st.nodes > st.budget) break;
  }
  return best;
}

// ---------- evaluation ----------
const WIN = 100000;
const W3 = [0, 1, 6, 30];   // a line with k of one's own and none of the other's
// good level for p's threat (0-based z): the first player's are the 1st and 3rd levels (z 0, 2), the second player's the 2nd and 4th
const goodZ = (p, z) => (p === 1) === ((z & 1) === 0);
let EVP = 1;   // the weight of the threats' levels in the evaluation (the level's `par`, 0..1)
function evaluate(pos, p) {
  const G = pos.G, cp = pos.c[p], co = pos.c[3 - p], o = 3 - p;
  let s = 0;
  // the lowest threat cell of each side per post (the one that will matter first)
  const lowP = new Int8Array(16).fill(9), lowO = new Int8Array(16).fill(9);
  for (let li = 0; li < G.L; li++) {
    const a = cp[li], b = co[li];
    if (a && !b) { s += W3[a]; if (a === 3) { for (let k = 0; k < 4; k++) { const c = G.LC[li * 4 + k]; if (!pos.b[c]) { const z = c >> 4; if (z < lowP[c & 15]) lowP[c & 15] = z; break; } } } }
    else if (b && !a) { s -= W3[b] * 1.1; if (b === 3) { for (let k = 0; k < 4; k++) { const c = G.LC[li * 4 + k]; if (!pos.b[c]) { const z = c >> 4; if (z < lowO[c & 15]) lowO[c & 15] = z; break; } } } }
  }
  for (let col = 0; col < 16; col++) {
    const zp = lowP[col], zo = lowO[col];
    if (zp < 9) s += EVP * (zp < zo ? 1 : .35) * (goodZ(p, zp) ? 90 : 35);
    if (zo < 9) s -= EVP * (zo < zp ? 1 : .35) * (goodZ(o, zo) ? 100 : 40);
  }
  return s;
}

// ---------- αβ search ----------
const TTN = 1 << 20;
class Searcher {
  constructor() { this.tk = new Uint32Array(TTN); this.tv = new Int32Array(TTN); this.td = new Int8Array(TTN); this.tf = new Int8Array(TTN); this.tm = new Int8Array(TTN); this.hist = new Int32Array(64); }
  clear() { this.tk.fill(0); this.td.fill(0); this.hist.fill(0); }
  order(pos, p, list, ttm) {
    const G = pos.G, cp = pos.c[p], co = pos.c[3 - p], o = 3 - p;
    const sc = new Float64Array(list.length);
    for (let i = 0; i < list.length; i++) {
      const c = list[i]; let s = G.deg[c] * 2 + this.hist[c] / 64;
      for (let k = G.CLo[c], e = G.CLo[c + 1]; k < e; k++) { const li = G.CL[k], a = cp[li], b = co[li]; if (!b) s += W3[a + 1 > 3 ? 3 : a + 1] * (a === 2 ? 3 : 1); if (!a) s += W3[b] * .9; }
      // under the other's threat: the bead would hand it the cell above
      if (c < 48 && this.isThreat(pos, o, c + 16)) s -= 5000;
      if ((c & 63) === ttm) s += 1e9;
      sc[i] = s;
    }
    const idx = list.map((_, i) => i).sort((x, y) => sc[y] - sc[x]);
    return idx.map(i => list[i]);
  }
  isThreat(pos, p, c) { const G = pos.G, cp = pos.c[p], co = pos.c[3 - p]; for (let k = G.CLo[c], e = G.CLo[c + 1]; k < e; k++) { const li = G.CL[k]; if (cp[li] === 3 && !co[li]) return true; } return false; }
  search(pos, depth, alpha, beta, ply, st) {
    if (++st.nodes > st.max || ((st.nodes & 255) === 0 && st.deadline && Date.now() > st.deadline)) { st.abort = true; return 0; }
    const p = pos.side(), o = 3 - p;
    if (pos.full()) return 0;
    const mine = pos.threats(p, true); if (mine.length) { if (ply === 0) st.best = mine[0]; return WIN - ply - 1; }
    const theirs = pos.threats(o, true);
    if (theirs.length >= 2) { if (ply === 0) st.best = theirs[0]; return -(WIN - ply - 2); }
    let list;
    if (theirs.length === 1) { list = [theirs[0]]; if (ply < 40) depth += 1; }   // (a forced block: extend)
    else {
      if (depth <= 0) {
        if (st.vcf) { const v = vcf(pos, p, st.vcf, 300); if (v) return WIN - ply - 2 * v; }
        return evaluate(pos, p);
      }
      list = pos.moves();
    }
    // the remaining cells cap the result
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
// depth: αβ depth (plies) · vcf: the threat chain depth at the leaves · rootVcf: a threat chain looked for first · miss: chance to
// overlook the other's threat · trap: chance to drop a bead right under the other's threat (the gravity blunder) · noise: random
// spread on the root scores · ms: the time cap per move
const LEVELS = [null,
  { depth: 0, vcf: 0, miss: .6, trap: .6, noise: 900, win: .5 },     // 1 入門
  { depth: 0, vcf: 0, miss: .45, trap: .45, noise: 600, win: .7 },   // 2
  { depth: 1, vcf: 0, miss: .3, trap: .3, noise: 400, win: .85 },    // 3
  { depth: 1, vcf: 0, miss: .18, trap: .15, noise: 280, win: 1 },    // 4
  { depth: 2, vcf: 0, miss: .1, trap: .08, noise: 200, win: 1 },     // 5
  { depth: 3, vcf: 0, miss: .06, trap: .04, noise: 160, win: 1 },    // 6
  // Lv.7–12: the search is limited by nodes — the same strength on any device and under any load (a time cap 3.5 s only as a safety) — about ×3 a level, with a root noise shrinking to 0 (a random pick among the moves within ±noise of the
  // best, from the last finished iteration). 12 levels, not 20 (2026-11-30): in 40 paired games a level ×1.6–2 more nodes did not
  // win reliably (several reversals within the noise of 40 games; 330 000 vs 80 000 nodes: 45%, 160 000 vs 330 000: 49%), so the ladder keeps only
  // steps that stay apart (cube4/tools/bench2.js, 40 games a pair from random openings, the colours swapped).
  { nodes: 1000, vcf: 2, miss: .02, noise: 40, win: 1, rootVcf: 4 },   // 7
  { nodes: 3000, vcf: 3, noise: 25, win: 1, rootVcf: 6 },              // 8
  { nodes: 9000, vcf: 4, noise: 12, win: 1, rootVcf: 8 },              // 9
  { nodes: 20000, vcf: 4, noise: 6, win: 1, rootVcf: 10 },             // 10
  { nodes: 40000, vcf: 5, noise: 2, win: 1, rootVcf: 12 },             // 11
  { nodes: 90000, vcf: 5, win: 1, rootVcf: 16 },                       // 12 最上級
];
const MAXLV = LEVELS.length - 1;
LEVELS.forEach(l => { if (!l) return; l.miss = l.miss || 0; l.trap = l.trap || 0; l.noise = l.noise || 0; if (l.nodes) { l.depth = 40; l.ms = l.ms || 3500; } });

// the AI's move. opts: { level, rnd (a random function), ms }
function think(pos0, opts) {
  const o = opts || {}, lv = LEVELS[Math.max(1, Math.min(MAXLV, o.level | 0 || 10))], r = o.rnd || Math.random;
  const pos = pos0.clone(), p = pos.side(), q = 3 - p, legal = pos.moves();
  EVP = lv.par != null ? lv.par : 1;
  if (!legal.length) return { move: -1 };
  if (legal.length === 1) return { move: legal[0], why: 'only' };
  const mine = pos.threats(p, true);
  if (mine.length && r() < lv.win) return { move: mine[0], why: 'win', score: WIN };
  const theirs = pos.threats(q, true);
  if (theirs.length && r() >= lv.miss) {
    if (theirs.length === 1) return { move: theirs[0], why: 'block' };
    return { move: resist(pos, theirs), why: 'lost' };
  }
  // never under the other's threat (the low levels sometimes do)
  const safe = legal.filter(m => !(m < 48 && SR.isThreat(pos, q, m + 16)));
  const pool = safe.length && r() >= lv.trap ? safe : legal;
  if (lv.rootVcf) { const v = vcfMove(pos, p, lv.rootVcf, Math.min(40000, (lv.nodes || 40000) / 2)); if (v) return { move: v.m, why: 'vcf', len: v.len, score: WIN - 2 * v.len }; }
  if (lv.depth <= 0) {
    let best = pool[0], bv = -Infinity;
    for (const m of pool) { pos.play(m); const v = -evaluate(pos, q) + (r() - .5) * lv.noise * 2; pos.undo(); if (v > bv) { bv = v; best = m; } }
    return { move: best, why: 'eval' };
  }
  const st = { nodes: 0, max: lv.nodes || 2e7, vcf: lv.vcf, best: pool[0], rootScores: new Map(), deadline: lv.ms ? Date.now() + (o.ms || lv.ms) : 0 };
  if (pool !== legal) st.rootFilter = list => list.filter(m => pool.includes(m));
  let move = pool[0], score = 0;
  SR.hist.fill(0);
  let done = null;   // (the root scores of the last finished iteration: an aborted one has only some of the moves)
  for (let d = 1; d <= lv.depth; d++) {
    st.rootScores = new Map(); st.abort = false;
    const v = SR.search(pos, d, -WIN * 2, WIN * 2, 0, st);
    if (st.abort) break;
    move = st.best; score = v; done = st.rootScores;
    if (Math.abs(v) > WIN - 200) break;
    if (d + pos.ply >= 64) break;
  }
  if (lv.noise && done && done.size > 1 && Math.abs(score) < WIN - 200) {
    let best = move, bv = -Infinity;
    for (const [m, v] of done) { if (v < -WIN + 200) continue; const x = v + (r() - .5) * lv.noise * 2; if (x > bv) { bv = x; best = m; } }
    move = best;
  }
  return { move, score, why: 'search', nodes: st.nodes };
}
// a lost position (two threats against): block the one that makes a threat of our own
function resist(pos, theirs) {
  const p = pos.side();
  let best = theirs[0], bv = -1;
  for (const c of theirs) { if (!pos.legal(c)) continue; pos.play(c); const mk = pos.threats(p, true).length; pos.undo(); if (mk > bv) { bv = mk; best = c; } }
  return best;
}
function hint(pos) { return think(pos, { level: 11, ms: 700 }); }
// the cells right under the other's threats (dropping a bead there hands it the win) — for the coach and the hint
function traps(pos, p) { const q = 3 - p, out = []; for (const m of pos.moves()) if (m < 48 && SR.isThreat(pos, q, m + 16)) out.push(m); return out; }
function lineInfo(pos) {
  const G = pos.G, out = [];
  for (let li = 0; li < G.L; li++) out.push({ li, a: pos.c[1][li], b: pos.c[2][li], cells: Array.from(G.LC.subarray(li * 4, li * 4 + 4)), kind: G.lines[li].kind });
  return out;
}

const api = { MAXLV, RULES, RULE_IDS, rule, geo, Pos, canon, vcf, vcfMove, vcfPath, shortestPath, replay, evaluate, think, hint, resist, traps, goodZ, LEVELS, lineInfo, rng, hashStr, WIN, Searcher };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else if (typeof window !== 'undefined') window.Cube4Engine = api;
// Worker: { type: 'think', moves, level, id } → { id, move, why }; { type: 'vcf', moves, depth } → { id, r }
if (typeof window === 'undefined' && typeof self !== 'undefined' && typeof importScripts === 'function') {
  self.Cube4Engine = api;
  self.onmessage = e => {
    const d = e.data || {};
    if (d.type === 'think') { const pos = Pos.from(1, d.moves || []); const r = think(pos, { level: d.level, ms: d.ms }); self.postMessage({ id: d.id, move: r.move, why: r.why, score: r.score }); }
    if (d.type === 'vcf') { const pos = Pos.from(1, d.moves || []); const r = vcfMove(pos, pos.side(), d.depth || 16, d.budget || 60000); self.postMessage({ id: d.id, r }); }
  };
}
})(typeof window !== 'undefined' ? window : globalThis);
