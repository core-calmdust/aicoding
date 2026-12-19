/* FloeEngine — ペンギンすべり (an ice-floe pushing puzzle) for the 世界のボドゲ大百科. No DOM: page, worker and node.
   A frozen pond on an n × n board, closed by its edge. The penguin walks the ice one cell at a time. It shoves a crate that stands
   next to it: the crate slides over the ice until something stops it (a rock, another crate, the edge) — or until it reaches an
   open hole, falls in and plugs it, so the hole becomes floor the penguin can cross. The penguin stays where it stood. Plug every
   hole to clear the pond. The count is the number of shoves (歩くのは数えない); ★3 is the fewest.
   Cells (J.b, n*n characters):
     .  ice           #  rock          o  hole (open water: one crate plugs it)
     ,  snow (変わり種 ゆき: a sliding crate stops on it; the penguin walks it)        O  deep hole (変わり種 ふかい穴: two crates)
     B  a crate on ice      H  a stone on ice (変わり種 おもい石: moves one cell only, plugs a hole like a crate)
     P  the penguin on ice
   Flags: ps — ペンギンもすべる: the penguin slides too (a step goes on until something stops it; it stops in front of a crate, a
   rock, an open hole, the edge, and on snow); tl — a time limit (seconds, タイムアタック); o — the fewest shoves; d / q / S — the
   difficulty, the fun score and the size of the search; kk — the hardest idea the board asks for (1..4).
   Everything the generator decides is integer arithmetic on a seeded random — the daily puzzle can be built on each device. */
(function (root) {
'use strict';
function rng(seed) {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = n => Math.floor(f() * n);
  f.pick = a => a[Math.floor(f() * a.length)];
  f.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  return f;
}
function hash(str) { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0; return h; }
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];   // 0 right · 1 down · 2 left · 3 up
const ICE = 0, ROCK = 1, HOLE = 2, SNOW = 4;    // c[i]: the ground. A hole's depth is cap0[i] (1, or 2 for a deep hole)
const CRATE = 1, STONE = 2;

// ------------------------------------------------------------------ puzzle in / out
function parse(J) {
  const n = J.n, N = n * n, b = J.b;
  const c = new Uint8Array(N), cap0 = new Int8Array(N), blk0 = new Int8Array(N);
  let pen0 = -1; const holes = [];
  for (let i = 0; i < N; i++) {
    const ch = b[i];
    if (ch === '#') c[i] = ROCK;
    else if (ch === 'o' || ch === 'O') { c[i] = HOLE; cap0[i] = ch === 'O' ? 2 : 1; holes.push(i); }
    else if (ch === ',') c[i] = SNOW;
    else if (ch === 'B') blk0[i] = CRATE;
    else if (ch === 'H') blk0[i] = STONE;
    else if (ch === 'P') pen0 = i;
  }
  // the step to the next cell in each direction (-1 off the board)
  const nx = new Int16Array(N * 4).fill(-1);
  for (let i = 0; i < N; i++) { const x = i % n, y = (i / n) | 0; for (let d = 0; d < 4; d++) { const X = x + DX[d], Y = y + DY[d]; if (X >= 0 && Y >= 0 && X < n && Y < n) nx[i * 4 + d] = Y * n + X; } }
  let K = 0; holes.forEach(i => { K += cap0[i]; });
  let nb = 0; for (let i = 0; i < N; i++) if (blk0[i]) nb++;
  return { n, N, J, c, cap0, blk0, pen0, holes, K, nb, nx, ps: !!J.ps, o: J.o | 0 };
}
function pack(P, st) {
  st = st || null; let s = '';
  for (let i = 0; i < P.N; i++) {
    const cp = st ? st.cap[i] : P.cap0[i], bk = st ? st.blk[i] : P.blk0[i], pen = st ? st.pen : P.pen0;
    if (P.c[i] === ROCK) s += '#';
    else if (P.c[i] === HOLE && cp > 0) s += P.cap0[i] === 2 && cp === 2 ? 'O' : 'o';
    else if (bk) s += bk === STONE ? 'H' : 'B';
    else if (i === pen) s += 'P';
    else s += P.c[i] === SNOW ? ',' : '.';
  }
  return s;
}

// ------------------------------------------------------------------ the state, and the moves
// st: { pen, blk (cell → 0 | crate | stone), cap (cell → room left in a hole), hist: [snapshots before each shove], anchor (where the
// penguin stood after the last shove: undo puts it back there), log: [[cell, dir] …] (the shoves, for saving) }
function newState(P) { return { pen: P.pen0, anchor: P.pen0, blk: Int8Array.from(P.blk0), cap: Int8Array.from(P.cap0), hist: [], log: [] }; }
function clone(st) { return { pen: st.pen, anchor: st.anchor, blk: Int8Array.from(st.blk), cap: Int8Array.from(st.cap), hist: st.hist.slice(), log: st.log.slice() }; }
const free = (P, st, i) => i >= 0 && P.c[i] !== ROCK && !st.blk[i] && !(P.c[i] === HOLE && st.cap[i] > 0);   // the penguin can stand here
// where the penguin can walk (plain mode): a flood over free cells
function reach(P, st, from) {
  const N = P.N, seen = new Uint8Array(N), q = new Int16Array(N); let h = 0, t = 0;
  from = from == null ? st.pen : from; if (from < 0) return seen;
  seen[from] = 1; q[t++] = from;
  while (h < t) { const i = q[h++]; for (let d = 0; d < 4; d++) { const j = P.nx[i * 4 + d]; if (j >= 0 && !seen[j] && free(P, st, j)) { seen[j] = 1; q[t++] = j; } } }
  return seen;
}
// ペンギンもすべる: the cell a slide from i in d ends on (i itself when the first cell is not free)
function slideEnd(P, st, i, d) {
  let p = i;
  for (;;) { const j = P.nx[p * 4 + d]; if (j < 0 || !free(P, st, j)) return p; p = j; if (P.c[p] === SNOW) return p; }
}
// ペンギンもすべる: every cell the penguin can reach by slides (and the slide that first gets there, for the path)
function reachSlide(P, st, from) {
  const N = P.N, seen = new Uint8Array(N), prev = new Int16Array(N).fill(-1), q = [];
  from = from == null ? st.pen : from; seen[from] = 1; q.push(from);
  for (let h = 0; h < q.length; h++) { const i = q[h]; for (let d = 0; d < 4; d++) { const j = slideEnd(P, st, i, d); if (j !== i && !seen[j]) { seen[j] = 1; prev[j] = i; q.push(j); } } }
  seen.prev = prev; return seen;
}
const reachOf = (P, st, from) => P.ps ? reachSlide(P, st, from) : reach(P, st, from);
// a shove of the block at p in direction d (the penguin on p - d). → null, or what happens: { from, to (the block's last cell), path
// (the cells it crosses, p first), fell (the hole it fills, or -1), kind }
function shoveResult(P, st, p, d) {
  const k = st.blk[p]; if (!k) return null;
  const from = P.nx[p * 4 + ((d + 2) & 3)]; if (from < 0) return null;
  const path = [p]; let q = p, fell = -1;
  for (let step = 0; ; step++) {
    const j = P.nx[q * 4 + d];
    if (j < 0 || P.c[j] === ROCK || st.blk[j]) break;
    if (P.c[j] === HOLE && st.cap[j] > 0) { fell = j; path.push(j); break; }
    q = j; path.push(j);
    if (k === STONE || P.c[q] === SNOW) break;
  }
  if (path.length < 2) return null;
  return { from, to: fell >= 0 ? fell : q, path, fell, kind: k };
}
// the shoves open to the penguin now: [{ p, d, from, r }]
function shoves(P, st, R) {
  R = R || reachOf(P, st); const out = [];
  for (let p = 0; p < P.N; p++) { if (!st.blk[p]) continue;
    for (let d = 0; d < 4; d++) { const from = P.nx[p * 4 + ((d + 2) & 3)]; if (from < 0 || !R[from]) continue; const r = shoveResult(P, st, p, d); if (r) out.push({ p, d, from, r }); } }
  return out;
}
// apply a shove (the penguin is taken to its spot): → the result, or null
function shove(P, st, p, d, R) {
  const r = shoveResult(P, st, p, d); if (!r) return null;
  if (R !== false) { R = R || reachOf(P, st); if (!R[r.from]) return null; }
  st.hist.push({ pen: st.anchor, blk: Int8Array.from(st.blk), cap: Int8Array.from(st.cap) });
  st.log.push([p, d]);
  const k = st.blk[p]; st.blk[p] = 0;
  if (r.fell >= 0) st.cap[r.fell]--; else st.blk[r.to] = k;
  st.pen = r.from; st.anchor = r.from;
  return r;
}
// one step of the penguin (keys, a swipe): a walk of one cell, a slide (ペンギンもすべる), or a shove of the block in front
// → { type: 'walk' | 'slide' | 'shove' | 'none', to, r }
function step(P, st, d) {
  const j = P.nx[st.pen * 4 + d]; if (j < 0) return { type: 'none' };
  if (st.blk[j]) { const r = shove(P, st, j, d, false); return r ? { type: 'shove', r, to: st.pen } : { type: 'none' }; }
  if (!free(P, st, j)) return { type: 'none' };
  if (P.ps) { const e = slideEnd(P, st, st.pen, d); const from = st.pen; st.pen = e; return { type: 'slide', to: e, from }; }
  const from = st.pen; st.pen = j; return { type: 'walk', to: j, from };
}
// the way the penguin walks from its cell to t (cells, first excluded); slides: the cells where each slide ends
function walkPath(P, st, t) {
  if (t === st.pen) return [];
  if (P.ps) { const R = reachSlide(P, st); if (!R[t]) return null; const out = []; let x = t; while (x !== st.pen && x >= 0) { out.unshift(x); x = R.prev[x]; } return out; }
  const N = P.N, prev = new Int16Array(N).fill(-2), q = [st.pen]; prev[st.pen] = -1;
  for (let h = 0; h < q.length; h++) { const i = q[h]; if (i === t) break; for (let d = 0; d < 4; d++) { const j = P.nx[i * 4 + d]; if (j >= 0 && prev[j] === -2 && free(P, st, j)) { prev[j] = i; q.push(j); } } }
  if (prev[t] === -2) return null;
  const out = []; let x = t; while (x !== st.pen) { out.unshift(x); x = prev[x]; } return out;
}
function undo(P, st) { const g = st.hist.pop(); if (!g) return null; st.log.pop(); st.pen = g.pen; st.anchor = g.pen; st.blk = g.blk; st.cap = g.cap; return g; }
function holesLeft(P, st) { let c = 0; for (const i of P.holes) c += st.cap[i]; return c; }
function blocksLeft(P, st) { let c = 0; for (let i = 0; i < P.N; i++) if (st.blk[i]) c++; return c; }
const done = (P, st) => holesLeft(P, st) === 0;
function replay(P, log) { const st = newState(P); for (const [p, d] of log) { if (!shove(P, st, p, d)) return null; } return st; }

// ------------------------------------------------------------------ search (fewest shoves): breadth first over the shove graph
// A compact state for the search: [pen, room of hole 0, room of hole 1, …, block, block, …] with block = cell * 3 + kind, sorted.
// The key puts the penguin on the first cell of its walk area (the exact cell when it slides).
function keyOf(P, st, R) {
  let pen = st.pen;
  if (!P.ps) { R = R || reach(P, st); for (let i = 0; i < P.N; i++) if (R[i]) { pen = i; break; } }
  let s = String.fromCharCode(pen + 1);
  for (const h of P.holes) s += String.fromCharCode(48 + st.cap[h]);
  for (let i = 0; i < P.N; i++) if (st.blk[i]) s += String.fromCharCode(i * 3 + st.blk[i] + 64);
  return s;
}
function toC(P, st) { const a = [st.pen]; for (const h of P.holes) a.push(st.cap[h]); for (let i = 0; i < P.N; i++) if (st.blk[i]) a.push(i * 3 + st.blk[i]); return a; }
function fromC(P, a) { const st = { pen: a[0], anchor: a[0], blk: new Int8Array(P.N), cap: Int8Array.from(P.cap0), hist: [], log: [] }; const H = P.holes.length;
  for (let k = 0; k < H; k++) st.cap[P.holes[k]] = a[1 + k]; for (let k = 1 + H; k < a.length; k++) st.blk[(a[k] / 3) | 0] = a[k] % 3; return st; }
// the search's working buffers (one board at a time)
function searcher(P) {
  const N = P.N, H = P.holes.length, occ = new Int8Array(N), hidx = new Int8Array(N).fill(-1), seen = new Int32Array(N), q = new Int16Array(N), nx = P.nx, c = P.c;
  P.holes.forEach((h, k) => { hidx[h] = k; });
  let stamp = 0; const caps = new Int8Array(H);
  const load = a => { occ.fill(0); for (let k = 0; k < H; k++) caps[k] = a[1 + k]; for (let k = 1 + H; k < a.length; k++) occ[(a[k] / 3) | 0] = a[k] % 3; };
  const freeC = i => c[i] !== ROCK && !occ[i] && !(hidx[i] >= 0 && caps[hidx[i]] > 0);
  // the walk area from pen: marks seen[] with the stamp; returns its first cell
  function flood(pen) {
    stamp++; let h = 0, t = 0, mn = pen; seen[pen] = stamp; q[t++] = pen;
    if (P.ps) {
      while (h < t) { const i = q[h++]; for (let d = 0; d < 4; d++) { let p = i; for (;;) { const j = nx[p * 4 + d]; if (j < 0 || !freeC(j)) break; p = j; if (c[p] === SNOW) break; } if (p !== i && seen[p] !== stamp) { seen[p] = stamp; q[t++] = p; } } }
      return pen;
    }
    while (h < t) { const i = q[h++]; if (i < mn) mn = i; for (let d = 0; d < 4; d++) { const j = nx[i * 4 + d]; if (j >= 0 && seen[j] !== stamp && freeC(j)) { seen[j] = stamp; q[t++] = j; } } }
    return mn;
  }
  // the children of a: [[child array, block index, dir, end cell, fell]…]
  function children(a) {
    load(a); flood(a[0]); const out = [], st0 = stamp;
    for (let k = 1 + H; k < a.length; k++) {
      const p = (a[k] / 3) | 0, kind = a[k] % 3;
      for (let d = 0; d < 4; d++) {
        const from = nx[p * 4 + ((d + 2) & 3)]; if (from < 0 || seen[from] !== st0) continue;
        let qq = p, fell = -1, moved = false;
        for (;;) { const j = nx[qq * 4 + d]; if (j < 0 || c[j] === ROCK || occ[j]) break;
          const hk = hidx[j]; if (hk >= 0 && caps[hk] > 0) { fell = j; moved = true; break; }
          qq = j; moved = true; if (kind === STONE || c[qq] === SNOW) break; }
        if (!moved) continue;
        const b = a.slice(); b[0] = from;
        if (fell >= 0) { b[1 + hidx[fell]]--; b.splice(k, 1); }
        else { b[k] = qq * 3 + kind; // keep the blocks sorted
          const blk = b.slice(1 + H).sort((x, y) => x - y); for (let m = 0; m < blk.length; m++) b[1 + H + m] = blk[m]; }
        out.push([b, p, d, fell >= 0 ? fell : qq, fell]);
      }
    }
    return out;
  }
  function key(a) { load(a); const pen = flood(a[0]); let s = String.fromCharCode(pen + 1); for (let k = 1; k < a.length; k++) s += String.fromCharCode(a[k] + 48); return s; }
  const isDone = a => { for (let k = 0; k < H; k++) if (a[1 + k] > 0) return false; return true; };
  const roomLeft = a => { let r = 0; for (let k = 0; k < H; k++) r += a[1 + k]; return r; };
  return { children, key, isDone, roomLeft, H };
}
// solve(P, st?, opt) → { o, sol: [[p, d] …], S, aborted } (o = -1: no way). opt: { max (states), full (explore everything: metrics) }
function solve(P, st0, opt) {
  opt = opt || {}; const MAX = opt.max || 400000;
  const X = searcher(P), H = X.H, a0 = toC(P, st0 || newState(P));
  if (X.isDone(a0)) return { o: 0, sol: [], S: 1 };
  const key = new Map(), S = [a0], par = [-1], mv = [null], dep = [0];
  key.set(X.key(a0), 0);
  let goal = -1, aborted = false; const edges = opt.full ? [] : null;
  for (let h = 0; h < S.length; h++) {
    if (S.length > MAX) { aborted = true; break; }
    const ch = X.children(S[h]), out = edges ? [] : null;
    for (const [b, p, d] of ch) {
      if (b.length - 1 - H < X.roomLeft(b)) { if (out) out.push(-1); continue; }
      const k = X.key(b); let id = key.get(k);
      if (id == null) { id = S.length; key.set(k, id); S.push(b); par.push(h); mv.push([p, d]); dep.push(dep[h] + 1); if (goal < 0 && X.isDone(b)) { goal = id; if (!opt.full) break; } }
      if (out) out.push(id);
    }
    if (edges) edges[h] = out;
    if (goal >= 0 && !opt.full) break;
  }
  const res = { o: -1, sol: null, S: S.length, aborted };
  if (goal >= 0) { const sol = []; for (let x = goal; par[x] >= 0; x = par[x]) sol.unshift(mv[x]); res.o = dep[goal]; res.sol = sol; }
  if (edges) res.graph = { S, edges, dep, par, mv, X };
  return res;
}
// the next shove on a fewest way from st (or 'wrong': no way from here)
function hint(P, st) {
  if (done(P, st)) return { kind: 'done' };
  const r = solve(P, st, { max: 250000 });
  if (r.o < 0) return r.aborted ? { kind: 'busy' } : { kind: 'wrong' };
  const [p, d] = r.sol[0], from = P.nx[p * 4 + ((d + 2) & 3)];
  return { kind: 'step', p, d, from, left: r.o };
}

// ------------------------------------------------------------------ how good a board is: difficulty D and fun q (0..100)
// From the whole graph: the distance to the goal of every state (backwards), the states with no way (traps), and along one fewest way
// how many of the open shoves are wrong at each turn (narrow), how often a block stops on another block (stoppers), how many
// different fewest ways there are (ways), how much the variant's own thing is used (mech).
function metrics(P, opt) {
  opt = opt || {};
  const r = solve(P, null, { full: true, max: opt.max || 300000 });
  if (r.o < 0 || r.aborted) return null;
  const { S, edges, X } = r.graph, M = S.length;
  // the distance to the goal: BFS backwards over the edges
  const rev = Array.from({ length: M }, () => []);
  for (let h = 0; h < M; h++) { const e = edges[h]; if (!e) continue; for (const t of e) if (t >= 0) rev[t].push(h); }
  const dist = new Int32Array(M).fill(-1), q = [];
  for (let h = 0; h < M; h++) if (X.isDone(S[h])) { dist[h] = 0; q.push(h); }
  for (let k = 0; k < q.length; k++) { const x = q[k]; for (const y of rev[x]) if (dist[y] < 0) { dist[y] = dist[x] + 1; q.push(y); } }
  let dead = 0; for (let h = 0; h < M; h++) if (dist[h] < 0) dead++;
  // the number of fewest ways (capped)
  const ways = new Float64Array(M); for (let h = 0; h < M; h++) if (dist[h] === 0) ways[h] = 1;
  const order = Array.from({ length: M }, (_, i) => i).filter(i => dist[i] >= 0).sort((a, b) => dist[a] - dist[b]);
  for (const h of order) { if (dist[h] === 0) continue; let w = 0; for (const t of edges[h] || []) if (t >= 0 && dist[t] === dist[h] - 1) w += ways[t]; ways[h] = Math.min(1e6, w); }
  // along one fewest way
  let cur = 0, cross = 0, narrow = 0, traps = 0, turns = 0, stoppers = 0, snowStop = 0, stonePush = 0, deepUse = 0, slideLen = 0, single = 0;
  const used = new Map();
  while (dist[cur] > 0) {
    const e = edges[cur], s = fromC(P, S[cur]), ch = X.children(S[cur]);
    let good = 0, bad = 0, nxt = -1, mvIdx = -1;
    e.forEach((t, k) => { if (t >= 0 && dist[t] === dist[cur] - 1) { good++; if (nxt < 0) { nxt = t; mvIdx = k; } } else { bad++; if (t < 0 || dist[t] < 0) traps++; } });
    turns++; narrow += bad / Math.max(1, good + bad); if (good === 1) single++;
    const c0 = ch[mvIdx], m = { p: c0[1], d: c0[2] }, rr = shoveResult(P, s, m.p, m.d); slideLen += rr.path.length - 1;
    used.set(m.p, (used.get(m.p) || 0) + 1);
    if (rr.fell < 0) { const j = P.nx[rr.to * 4 + m.d]; if (j >= 0 && s.blk[j]) stoppers++; if (P.c[rr.to] === SNOW) snowStop++; }
    if (rr.kind === STONE) stonePush++;
    { let plugged = false; for (const hh of P.holes) if (s.cap[hh] < P.cap0[hh]) { plugged = true; break; }
      if (plugged) { const s2 = { pen: s.pen, blk: s.blk, cap: Int8Array.from(P.cap0) }; const R2 = reachOf(P, s2); if (!R2[m.p - DX[m.d] - DY[m.d] * P.n]) cross++; } }
    if (rr.fell >= 0 && P.cap0[rr.fell] === 2) deepUse++;
    cur = nxt;
  }
  const o = r.o, k = P.nb;
  narrow = narrow / Math.max(1, turns);
  const deadFrac = dead / M;
  // fun: a board where each crate travels more than once, the wrong shove is tempting and traps are near, the blocks lean on each other
  let q2 = 16;
  q2 += Math.min(22, Math.max(0, o - k) * 3.2);
  q2 += narrow * 26;
  q2 += Math.min(10, traps * 1.6);
  q2 += Math.min(10, stoppers * 4);
  q2 += ways[0] <= 1 ? 9 : ways[0] <= 3 ? 5 : ways[0] <= 8 ? 2 : 0;
  q2 += Math.min(6, single * 1.2);
  q2 += Math.min(5, cross * 2.5);
  if (P.J.v === 'snow') q2 += Math.min(6, snowStop * 3) - (snowStop ? 0 : 12);
  if (P.J.v === 'stone') q2 += Math.min(6, stonePush * 2) - (stonePush ? 0 : 12);
  if (P.J.v === 'deep') q2 += deepUse >= 2 ? 6 : -12;
  const maxUse = Math.max(...used.values());
  if (maxUse >= 3) q2 += 3;
  // a first shove that plugs a hole straight away and stays on a fewest way is free
  q2 = Math.max(0, Math.min(100, q2));
  const D = o * 0.9 + Math.log2(M) * 0.9 + narrow * 9 + deadFrac * 4 + (ways[0] <= 1 ? 1.5 : 0);
  // the idea a board asks for most: t (a wrong shove is a trap: think ahead) · o (the order: plug a hole to cross it) · s (a stopper) · p (slide)
  const kk = narrow > .6 && traps >= 4 && o >= 9 ? 't' : cross ? 'o' : stoppers ? 's' : 'p';
  return { o, S: M, D: +D.toFixed(2), q: Math.round(q2), narrow: +narrow.toFixed(3), traps, stoppers, cross, ways: ways[0], dead: +deadFrac.toFixed(3), kk, snowStop, stonePush, deepUse, sol: r.sol };
}

// ------------------------------------------------------------------ generator: a random pond, then a climb that makes it better
// cfg: { n, k (crates), rocks [lo, hi] (share of cells), oMin, oMax, v ('' | snow | deep | stone | ps), iters, qMin }
function gen0(R, cfg) {
  const n = cfg.n, N = n * n, b = new Array(N).fill('.');
  // the shore: some corners and edges taken by rock, so the pond is not always a square
  const cut = R.int(3);
  for (let c = 0; c < cut; c++) { const cx = R.int(2) ? 0 : n - 1, cy = R.int(2) ? 0 : n - 1, w = 1 + R.int(Math.max(1, n >> 2)), h = 1 + R.int(Math.max(1, n >> 2));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = cx ? n - 1 - x : x, Y = cy ? n - 1 - y : y; b[Y * n + X] = '#'; } }
  const share = cfg.rocks[0] + R() * (cfg.rocks[1] - cfg.rocks[0]);
  const want = Math.round(N * share); let rocks = b.filter(x => x === '#').length;
  for (let t = 0; rocks < want && t < N * 4; t++) { const i = R.int(N); if (b[i] === '.') { b[i] = '#'; rocks++; } }
  const floor = () => { const a = []; for (let i = 0; i < N; i++) if (b[i] === '.') a.push(i); return a; };
  const put = ch => { const f = floor(); if (!f.length) return false; b[R.pick(f)] = ch; return true; };
  const H = cfg.h || cfg.k, deep = cfg.v === 'deep' ? 1 + (H >= 5 ? 1 : 0) : 0;
  let holes = H - deep * 2; for (let i = 0; i < deep; i++) put('O'); for (let i = 0; i < holes; i++) put('o');
  const stones = cfg.v === 'stone' ? Math.max(1, Math.round(cfg.k * .4)) : 0;
  for (let i = 0; i < cfg.k; i++) put(i < stones ? 'H' : 'B');
  if (cfg.v === 'snow') { const ns = 2 + R.int(Math.max(2, n - 3)); for (let i = 0; i < ns; i++) put(','); }
  put('P');
  return b;
}
const charsOf = b => b.join('');
// one change: a rock moved, a crate or a hole or the penguin moved, snow moved
function mutate(R, b, cfg) {
  const n = cfg.n, N = n * n, a = b.slice();
  const kinds = cfg.v === 'snow' ? ['#', '#', 'B', 'o', 'P', ',', ','] : cfg.v === 'stone' ? ['#', '#', 'B', 'H', 'o', 'P'] : cfg.v === 'deep' ? ['#', '#', 'B', 'o', 'O', 'P'] : ['#', '#', '#', 'B', 'B', 'o', 'P'];
  for (let tries = 0; tries < 20; tries++) {
    const ch = R.pick(kinds), src = []; for (let i = 0; i < N; i++) if (a[i] === ch) src.push(i);
    const dst = []; for (let i = 0; i < N; i++) if (a[i] === '.') dst.push(i);
    if (!dst.length) return a;
    if (ch === '#' && R() < .3) { // add or take away a rock
      if (R() < .5 && src.length > 2) a[R.pick(src)] = '.'; else a[R.pick(dst)] = '#'; return a; }
    if (!src.length) continue;
    const s = R.pick(src);
    // mostly a short move (a nearby cell), sometimes anywhere
    let d;
    if (R() < .7) { const x = s % n, y = (s / n) | 0, near = dst.filter(j => Math.abs(j % n - x) + Math.abs(((j / n) | 0) - y) <= 2); d = near.length ? R.pick(near) : R.pick(dst); } else d = R.pick(dst);
    a[d] = ch; a[s] = '.';
    return a;
  }
  return a;
}
// every free cell reachable from the penguin once the holes are plugged (no closed-off pockets of ice)
function tidy(J) {
  const P = parse(J), st = newState(P); P.holes.forEach(h => { st.cap[h] = 0; }); st.blk.fill(0);
  const R = reach(P, st); let ok = true; for (let i = 0; i < P.N; i++) if (P.c[i] !== ROCK && !R[i]) ok = false;
  return ok;
}
// the climb: first the fewest shoves into the wanted range (a quick search), then, inside the range, the fun score (the whole graph)
function generate(seed, cfg) {
  const R = rng(seed), cap = cfg.max || 60000;
  const mk = b => { const J = { n: cfg.n, b: charsOf(b) }; if (cfg.v === 'ps') J.ps = 1; if (cfg.v && cfg.v !== 'ps') J.v = cfg.v; return J; };
  const inR = o => o >= cfg.oMin && o <= cfg.oMax;
  const evalB = b => {
    const J = mk(b); if (!tidy(J)) return { s: -1e9, J };
    const P = parse(J), r = solve(P, null, { max: cap });
    if (r.o < 0) return { s: -1e9, J };
    if (!inR(r.o)) return { s: r.o < cfg.oMin ? r.o * 3 - cfg.oMin * 3 - 40 : -40 - (r.o - cfg.oMax) * 3, J, o: r.o };
    const m = metrics(P, { max: cap * 2 }); if (!m) return { s: -60, J, o: r.o };
    if (cfg.v === 'ps' && false) return null;
    return { s: m.q + (cfg.dTarget ? -Math.abs(m.D - cfg.dTarget) * 1.2 : 0), J, o: r.o, m };
  };
  let best = null;
  const iters = cfg.iters || 120, goal = cfg.qMin != null ? cfg.qMin + 6 : 88;
  for (let start = 0; start < (cfg.starts || 2); start++) {
    let b = gen0(R, cfg), cur = evalB(b);
    for (let t = 0; t < 15 && cur.s <= -1e9; t++) { b = gen0(R, cfg); cur = evalB(b); }
    for (let it = 0; it < iters; it++) {
      const nb = mutate(R, b, cfg), nx = evalB(nb);
      const T = 2.2 * (1 - it / iters) + .3;
      if (nx.s >= cur.s || R() < Math.exp((nx.s - cur.s) / T)) { b = nb; cur = nx; }
      if (cur.m && (!best || cur.s > best.s)) best = cur;
      if (best && best.m.q >= goal && it > iters * .3) break;
    }
    if (best && best.m.q >= goal) break;
  }
  if (!best) return null;
  const m = best.m;
  return Object.assign({}, best.J, { o: m.o, d: m.D, q: m.q, S: m.S, kk: m.kk });
}

// ------------------------------------------------------------------ daily (built on the device when the data has no board for the day)
const GEN_V = 1;
const DAILY = {
  e: { n: 6, k: 2, rocks: [.1, .2], oMin: 4, oMax: 7, iters: 50, starts: 2 },
  m: { n: 7, k: 3, rocks: [.1, .2], oMin: 7, oMax: 11, iters: 70, starts: 2 },
  h: { n: 8, k: 4, rocks: [.1, .2], oMin: 11, oMax: 18, iters: 90, starts: 2 },
};
function daily(date, tier) {
  for (let r = 0; r < 6; r++) {
    const J = generate(hash('floe:' + GEN_V + ':' + date + ':' + tier + (r ? ':' + r : '')), DAILY[tier]); if (J) return J;
  }
  return generate(hash('floe:' + GEN_V + ':' + date + ':' + tier + ':easy'), Object.assign({}, DAILY[tier], { oMin: 2 }));
}
// 変わり種の日 (shared/dailyvar.js): the rules of the ふつう / むずかしい days; the boards come from daily-var.json
const DVAR_PLAN = [{ from: '2026-12-20', m: ['snow', 'stone', 'deep'], h: ['snow', 'stone', 'deep', 'ps'] }];

const api = { DVAR_PLAN, DX, DY, ICE, ROCK, HOLE, SNOW, CRATE, STONE, rng, hash, parse, pack, newState, clone, free, reach, reachSlide, reachOf, slideEnd,
  shoveResult, shoves, shove, step, walkPath, undo, holesLeft, blocksLeft, done, replay, keyOf, solve, hint, metrics, gen0, mutate, tidy, generate, daily, DAILY, GEN_V };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.FloeEngine = api;
})(typeof self !== 'undefined' ? self : this);
