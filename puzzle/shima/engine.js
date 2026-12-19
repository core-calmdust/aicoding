/* ShimaEngine — なみまのしまじま (an island-and-sea puzzle) for the 世界のボドゲ大百科. No DOM: page, worker and node.
   An n × n chart of the sea. Some squares hold a number. Paint the sea so that
     every island (squares joined side by side that are not sea) holds exactly one number, and as many squares as that number;
     all the sea is joined into one, side by side;
     the sea never fills a 2 × 2 block (no pools).
   Variant flags:
     '?' (value 0 in the packed form) — ハテナ: an island whose size is not told (one or more squares)
     rc — しかくいしま: every island is a rectangle
     hn — はなれじま: islands never touch, not even at a corner
   Packed form (stages.json / daily): { n, c: [[cell, v] …] (v 0 = '?'), rc?, hn?, tm?, d?, q?, kk?, kind?, tl? }
   Playing state: m[i] 0 blank, 1 ・ (land, marked), 2 sea. Everything the generator decides is integer arithmetic on a seeded
   random — the daily puzzle can be built on each device. */
(function (root) {
'use strict';
// ------------------------------------------------------------------ random (seeded, exact across engines)
function rng(seed) {
  let s = typeof seed === 'string' ? hash(seed) : seed >>> 0;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = n => Math.floor(f() * n);
  f.pick = a => a[Math.floor(f() * a.length)];
  f.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  return f;
}
function hash(str) { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0; return h; }
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];

// ------------------------------------------------------------------ the chart's geometry (cached per size)
const GEO = {};
function geom(n) {
  if (GEO[n]) return GEO[n];
  const N = n * n, nb = [], dg = [];
  for (let i = 0; i < N; i++) {
    const x = i % n, y = (i / n) | 0, a = [], d = [];
    for (let k = 0; k < 4; k++) { const u = x + DX[k], v = y + DY[k]; if (u >= 0 && v >= 0 && u < n && v < n) a.push(v * n + u); }
    for (const [u, v] of [[x - 1, y - 1], [x + 1, y - 1], [x - 1, y + 1], [x + 1, y + 1]]) if (u >= 0 && v >= 0 && u < n && v < n) d.push(v * n + u);
    nb.push(a); dg.push(d);
  }
  // the 2 × 2 blocks (as their four cells) and the blocks each cell is in
  const blocks = [], inB = Array.from({ length: N }, () => []);
  for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) { const i = y * n + x, q = [i, i + 1, i + n, i + n + 1]; blocks.push(q); q.forEach(c => inB[c].push(blocks.length - 1)); }
  return (GEO[n] = { n, N, nb, dg, blocks, inB });
}

// ------------------------------------------------------------------ puzzle in / out
function parse(J) {
  const n = J.n, G = geom(n), N = G.N;
  const clue = new Int16Array(N), block = new Uint8Array(N), clues = [];
  (J.c || []).forEach(([i, v]) => { clue[i] = v > 0 ? v : -1; block[i] = 1; clues.push(i); });
  clues.sort((a, b) => a - b);
  const hat = clues.some(i => clue[i] < 0);
  let total = 0; clues.forEach(i => { if (clue[i] > 0) total += clue[i]; });
  const P = { n, N, nb: G.nb, dg: G.dg, blocks: G.blocks, inB: G.inB, clue, block, clues, K: clues.length,
    rect: J.rc ? 1 : 0, hanare: J.hn ? 1 : 0, hat, total: hat ? -1 : total, sea: hat ? -1 : N - total,
    tm: J.tm || 0, d: J.d || 0, q: J.q || 0, tl: J.tl || 0, kind: J.kind || '', J };
  P.rules = { hatena: hat, rect: !!P.rect, hanare: !!P.hanare };
  P.stars = P.sea > 0 ? P.sea : N - P.K;
  return P;
}
function pack(P) {
  const J = { n: P.n, c: P.clues.map(i => [i, P.clue[i] > 0 ? P.clue[i] : 0]) };
  if (P.rect) J.rc = 1; if (P.hanare) J.hn = 1; return J;
}

// ------------------------------------------------------------------ playing state: 0 blank, 1 ・ (land), 2 sea
function newState(P) { return { m: new Int8Array(P.N), hist: [] }; }
function clone(st) { return { m: Int8Array.from(st.m), hist: st.hist.slice() }; }
function canSet(P, st, i, v) { return i >= 0 && i < P.N && !P.block[i] && v >= 0 && v <= 2; }
function set(P, st, i, v) { if (!canSet(P, st, i, v) || st.m[i] === v) return false; st.hist.push([[i, st.m[i]]]); st.m[i] = v; return true; }
function setMany(P, st, list) {
  const g = []; for (const [i, v] of list) { if (!canSet(P, st, i, v) || st.m[i] === v) continue; g.push([i, st.m[i]]); st.m[i] = v; }
  if (g.length) st.hist.push(g); return g.length;
}
// a tap: blank → sea → ・ → blank (or blank → ・ → sea → blank with the setting 'dot first')
const nextMark = (P, st, i, dotFirst) => dotFirst ? [1, 2, 0][st.m[i]] : [2, 1, 0][st.m[i]];
function undo(P, st) { const g = st.hist.pop(); if (!g) return null; for (let k = g.length - 1; k >= 0; k--) st.m[g[k][0]] = g[k][1]; return g; }
function starCount(st) { let c = 0; for (let i = 0; i < st.m.length; i++) if (st.m[i] === 2) c++; return c; }

/* what the board shows. The land the player has made: the squares not painted (blank, ・ and the numbers), split by the sea into
   pieces. bad[i] = 1 a square that breaks a rule for sure: a 2 × 2 of sea; a piece with two numbers; a piece with no blank left that
   has no number or the wrong size (or, しかく, is not a rectangle); a piece already too small for its number; a marked island (the
   number and its ・ joined) larger than its number. isle[k] for each number (P.clues[k]): 0 open, 1 its piece is finished and right,
   2 wrong */
function check(P, st) {
  const N = P.N, m = st.m, bad = new Uint8Array(N), isle = new Int8Array(P.K), pools = [];
  for (const q of P.blocks) if (m[q[0]] === 2 && m[q[1]] === 2 && m[q[2]] === 2 && m[q[3]] === 2) { pools.push(q[0]); q.forEach(c => { bad[c] = 1; }); }
  const kOf = new Int16Array(N).fill(-1); P.clues.forEach((c, k) => { kOf[c] = k; });
  const seen = new Uint8Array(N);
  for (let s0 = 0; s0 < N; s0++) {
    if (m[s0] === 2 || seen[s0]) continue;
    const cells = [s0], q = [s0]; seen[s0] = 1;
    while (q.length) { const c = q.pop(); for (const j of P.nb[c]) { if (m[j] === 2 || seen[j]) continue; seen[j] = 1; cells.push(j); q.push(j); } }
    const ks = cells.filter(c => P.block[c]), anyBlank = cells.some(c => m[c] === 0 && !P.block[c]);
    let wrong = false;
    if (ks.length > 1) wrong = true;
    else if (ks.length === 1) { const v = P.clue[ks[0]]; if (v > 0 && cells.length < v) wrong = true; }
    if (!anyBlank) { if (!ks.length) wrong = true; else if (ks.length === 1) { const v = P.clue[ks[0]]; if (v > 0 && cells.length !== v) wrong = true; if (P.rect && !isRect(P, cells)) wrong = true; } }
    if (ks.length === 1) isle[kOf[ks[0]]] = wrong ? 2 : !anyBlank ? 1 : 0;
    else ks.forEach(c => { isle[kOf[c]] = 2; });
    // two numbers in one piece: only the numbers and the ・ show it (a blank square in between is not the player's mark)
    if (wrong) cells.forEach(c => { if (!anyBlank || m[c] === 1 || P.block[c]) bad[c] = 1; });
  }
  // a marked island (numbers and ・ joined) larger than its number, or holding two numbers
  const mk = new Uint8Array(N);
  for (let s0 = 0; s0 < N; s0++) {
    if (!(m[s0] === 1 || P.block[s0]) || mk[s0]) continue;
    const cells = [s0], q = [s0]; mk[s0] = 1;
    while (q.length) { const c = q.pop(); for (const j of P.nb[c]) { if (!(m[j] === 1 || P.block[j]) || mk[j]) continue; mk[j] = 1; cells.push(j); q.push(j); } }
    const ks = cells.filter(c => P.block[c]);
    if (ks.length > 1 || (ks.length === 1 && P.clue[ks[0]] > 0 && cells.length > P.clue[ks[0]])) { cells.forEach(c => { bad[c] = 1; }); ks.forEach(c => { isle[kOf[c]] = 2; }); }
  }
  return { bad, isle, pools, full: isle };
}
function isRect(P, cells) {
  const n = P.n; let x0 = n, y0 = n, x1 = -1, y1 = -1;
  for (const c of cells) { const x = c % n, y = (c / n) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return (x1 - x0 + 1) * (y1 - y0 + 1) === cells.length;
}
// the whole answer is right: s[i] 2 sea, anything else land
function valid(P, s) {
  const N = P.N;
  for (const q of P.blocks) if (s[q[0]] === 2 && s[q[1]] === 2 && s[q[2]] === 2 && s[q[3]] === 2) return false;
  for (let i = 0; i < N; i++) if (P.block[i] && s[i] === 2) return false;
  const seen = new Int16Array(N).fill(-1); let id = 0, seaN = 0;
  for (let s0 = 0; s0 < N; s0++) {
    if (seen[s0] >= 0) continue;
    const sea = s[s0] === 2, cells = [s0], q = [s0]; seen[s0] = id;
    while (q.length) { const c = q.pop(); for (const j of P.nb[c]) { if (seen[j] >= 0 || (s[j] === 2) !== sea) continue; seen[j] = id; cells.push(j); q.push(j); } }
    if (sea) { if (++seaN > 1) return false; }
    else {
      const ks = cells.filter(c => P.block[c]); if (ks.length !== 1) return false;
      const v = P.clue[ks[0]]; if (v > 0 && cells.length !== v) return false;
      if (P.rect && !isRect(P, cells)) return false;
    }
    id++;
  }
  if (P.hanare) for (let i = 0; i < N; i++) if (s[i] !== 2) for (const j of P.dg[i]) if (s[j] !== 2 && seen[j] !== seen[i]) return false;
  return true;
}
function done(P, st) { const s = new Int8Array(P.N); for (let i = 0; i < P.N; i++) s[i] = st.m[i] === 2 ? 2 : 1; return valid(P, s); }
// the squares the player's own finished islands rule out (their blank shore): the board marks these lightly with 'auto'
function autoX(P, st) {
  const o = new Uint8Array(P.N), m = st.m, mk = new Uint8Array(P.N);
  for (const c0 of P.clues) {
    const v = P.clue[c0]; if (v <= 0 || mk[c0]) continue;
    const cells = [c0], q = [c0]; mk[c0] = 1;
    while (q.length) { const c = q.pop(); for (const j of P.nb[c]) { if (mk[j] || !(m[j] === 1 || P.block[j])) continue; mk[j] = 1; cells.push(j); q.push(j); } }
    if (cells.length !== v || cells.filter(c => P.block[c]).length !== 1) continue;
    for (const c of cells) { for (const j of P.nb[c]) if (m[j] === 0 && !P.block[j]) o[j] = 1; if (P.hanare) for (const j of P.dg[c]) if (m[j] === 0 && !P.block[j]) o[j] = 1; }
  }
  return o;
}

// ------------------------------------------------------------------ the logic solver (a person's steps, in levels)
/* Solver values: 0 open, 1 land, 2 sea. The levels:
     1 きほん     (k) — a finished island is ringed by sea; a square between two numbers is sea; an island (or a piece of land) with
                       one way out goes that way; a piece of sea with one way out goes that way; しかく: an island fills its box
     2 いけ       (p) — three seas of a 2 × 2 make the fourth land
     3 とどかない (u) — a square no number can reach is sea; when all the land (or all the sea) is counted, the rest follows
     4 かたち     (r) — try every shape an island can still take: a square in all of them is land, a square beside all of them is sea;
                       a square the sea cannot do without (else it splits) is sea
     5 もしも     (t) — suppose land (or sea), follow the steps, meet a contradiction: it is the other */
const TNAME = ['', 'kihon', 'ike', 'reach', 'shape', 'trial'];
const LETTERS = 'kpurt';
function initS(P) { const s = new Int8Array(P.N); for (let i = 0; i < P.N; i++) if (P.block[i]) s[i] = 1; return s; }
// the pieces of known land: cid[i] the piece; each piece: its cells, its number (-1 none, -2 two or more), v, its open shore ex
function comps(P, s) {
  const N = P.N, cid = new Int16Array(N).fill(-1), list = [], mark = stamp(P);
  for (let s0 = 0; s0 < N; s0++) {
    if (s[s0] !== 1 || cid[s0] >= 0) continue;
    const k = list.length, cells = [s0], q = [s0]; cid[s0] = k; let clue = -1, many = false;
    while (q.length) { const c = q.pop(); if (P.block[c]) { if (clue >= 0) many = true; else clue = c; } for (const j of P.nb[c]) { if (s[j] !== 1 || cid[j] >= 0) continue; cid[j] = k; cells.push(j); q.push(j); } }
    const ex = [];
    const tag = ++P._st;
    for (const c of cells) for (const j of P.nb[c]) if (s[j] === 0 && mark[j] !== tag) { mark[j] = tag; ex.push(j); }
    list.push({ k, cells, clue: many ? -2 : clue, v: clue >= 0 && !many ? P.clue[clue] : 0, ex });
  }
  return { cid, list };
}
function stamp(P) { if (!P._mk) { P._mk = new Int32Array(P.N); P._st = 0; } if (P._st > 2e9) { P._mk.fill(0); P._st = 0; } return P._mk; }
function seaComps(P, s) {
  const N = P.N, sid = new Int16Array(N).fill(-1), list = [], mark = stamp(P);
  for (let s0 = 0; s0 < N; s0++) {
    if (s[s0] !== 2 || sid[s0] >= 0) continue;
    const k = list.length, cells = [s0], q = [s0]; sid[s0] = k;
    while (q.length) { const c = q.pop(); for (const j of P.nb[c]) { if (s[j] !== 2 || sid[j] >= 0) continue; sid[j] = k; cells.push(j); q.push(j); } }
    const ex = [], tag = ++P._st; for (const c of cells) for (const j of P.nb[c]) if (s[j] === 0 && mark[j] !== tag) { mark[j] = tag; ex.push(j); }
    list.push({ cells, ex });
  }
  return { sid, list };
}
function bbox(P, cells) { const n = P.n; let x0 = n, y0 = n, x1 = -1, y1 = -1; for (const c of cells) { const x = c % n, y = (c / n) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return [x0, y0, x1, y1]; }
/* reach: for each numbered piece A, how far its island can still grow (its number less its size; '?' without end), walking through
   open squares and pieces of land with no number, never onto a square beside another numbered piece (that would join them; with
   はなれじま not at a corner either). can[i] = 1 when some island could take square i (only: the pieces to walk from). */
function reach(P, s, C, only) {
  const N = P.N, can = new Uint8Array(N), dist = new Int16Array(N);
  const near = (c, A) => { for (const j of P.nb[c]) { const k = C.cid[j]; if (k >= 0 && k !== A && C.list[k].clue >= 0) return true; } if (P.hanare) for (const j of P.dg[c]) { const k = C.cid[j]; if (k >= 0 && k !== A && C.list[k].clue >= 0) return true; } return false; };
  for (const A of C.list) {
    if (A.clue < 0) continue; if (only && !only.has(A.k)) continue;
    const r = A.v > 0 ? A.v - A.cells.length : 1e4; if (r < 0) continue;
    dist.fill(-1); const q = []; for (const c of A.cells) { dist[c] = 0; can[c] = 1; q.push(c); }
    for (let h = 0; h < q.length; h++) {
      const c = q[h]; if (dist[c] >= r) continue;
      for (const j of P.nb[c]) {
        if (dist[j] >= 0 || s[j] === 2) continue;
        const k = C.cid[j]; if (k >= 0 && k !== A.k && C.list[k].clue >= 0) continue;
        if (near(j, A.k)) continue;
        dist[j] = dist[c] + 1; can[j] = 1; q.push(j);
      }
    }
  }
  return can;
}
function broken(P, s, C) {
  const N = P.N;
  for (const q of P.blocks) if (s[q[0]] === 2 && s[q[1]] === 2 && s[q[2]] === 2 && s[q[3]] === 2) return true;
  C = C || comps(P, s);
  for (const A of C.list) {
    if (A.clue === -2) return true;
    if (A.v > 0 && A.cells.length > A.v) return true;
    if (!A.ex.length) { if (A.clue < 0) return true; if (A.v > 0 && A.cells.length < A.v) return true; if (P.rect && !isRect(P, A.cells)) return true; }
    if (P.rect) { const [x0, y0, x1, y1] = bbox(P, A.cells), area = (x1 - x0 + 1) * (y1 - y0 + 1); if (A.v > 0 && area > A.v) return true;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (s[y * P.n + x] === 2) return true; }
  }
  if (P.hanare) for (let i = 0; i < N; i++) if (s[i] === 1) for (const j of P.dg[i]) {
    if (s[j] !== 1) continue; const a = C.cid[i], b = C.cid[j]; if (a === b) continue;
    if (C.list[a].clue >= 0 && C.list[b].clue >= 0) return true;
    const x = i % P.n, y = (i / P.n) | 0, u = j % P.n, v = (j / P.n) | 0, c1 = y * P.n + u, c2 = v * P.n + x;
    if (s[c1] === 2 && s[c2] === 2) return true;
  }
  // the sea in one piece: every sea square in one piece of (sea and open)
  { const seen = new Uint8Array(N); let found = false;
    for (let s0 = 0; s0 < N; s0++) { if (s[s0] !== 2 || seen[s0]) continue; if (found) return true; found = true;
      const q = [s0]; seen[s0] = 1; while (q.length) { const c = q.pop(); for (const j of P.nb[c]) { if (seen[j] || s[j] === 1) continue; seen[j] = 1; q.push(j); } } } }
  if (!P.hat) { let land = 0, sea = 0; for (let i = 0; i < N; i++) { if (s[i] === 1) land++; else if (s[i] === 2) sea++; } if (land > P.total || sea > P.sea) return true; }
  // a piece of land with no number that no island can reach
  if (C.list.some(A => A.clue === -1)) { const can = reach(P, s, C); for (const A of C.list) if (A.clue === -1 && !A.cells.some(c => can[c])) return true; }
  return false;
}
// --- level 1: one sweep of the basic steps (all found at once from one look; returns true when something was found)
function passBasic(P, s, out) {
  const C = comps(P, s); let got = false;
  const put = (i, v, why, by, cells) => { if (s[i] !== 0) return; s[i] = v; got = true; if (out) out.push({ i, v, t: 1, why, by, cells }); };
  for (const A of C.list) {
    if (A.clue >= 0 && A.v > 0 && A.cells.length === A.v) {
      for (const j of A.ex) put(j, 2, 'full', A.clue, A.cells);
      if (P.hanare) for (const c of A.cells) for (const j of P.dg[c]) if (s[j] === 0) put(j, 2, 'full', A.clue, A.cells);
    }
  }
  // a square touching two numbered pieces (side by side; with はなれじま also at a corner)
  for (let i = 0; i < P.N; i++) {
    if (s[i] !== 0) continue;
    let a = -1, two = false;
    const look = j => { const k = C.cid[j]; if (k < 0 || C.list[k].clue < 0) return; if (a < 0) a = k; else if (a !== k) two = true; };
    for (const j of P.nb[i]) look(j); if (P.hanare) for (const j of P.dg[i]) look(j);
    if (two) { const cells = []; for (const j of P.nb[i].concat(P.hanare ? P.dg[i] : [])) if (C.cid[j] >= 0) cells.push(j); put(i, 2, 'two', -1, cells); }
  }
  for (const A of C.list) {
    if (A.ex.length !== 1) continue;
    if (A.clue >= 0 && A.v > 0 && A.cells.length < A.v) put(A.ex[0], 1, 'exit', A.clue, A.cells);
    else if (A.clue === -1) put(A.ex[0], 1, 'exit', -1, A.cells);
  }
  const S = seaComps(P, s);
  for (const B of S.list) {
    if (B.ex.length !== 1) continue;
    const more = S.list.length > 1 || (P.sea > 0 && B.cells.length < P.sea);
    if (more) put(B.ex[0], 2, 'sea', -1, B.cells);
  }
  if (P.rect) for (const A of C.list) {
    const [x0, y0, x1, y1] = bbox(P, A.cells);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (s[y * P.n + x] === 0) put(y * P.n + x, 1, 'rect', A.clue, A.cells);
  }
  return got;
}
function basic(P, s, out) { let g = false; for (let k = 0; k < P.N && passBasic(P, s, out); k++) g = true; return g; }
// --- level 2: no pools
function passPool(P, s, out) {
  let got = false;
  for (const q of P.blocks) {
    let sea = 0, op = -1; for (const c of q) { if (s[c] === 2) sea++; else if (s[c] === 0) op = c; }
    if (sea === 3 && op >= 0) { s[op] = 1; got = true; if (out) out.push({ i: op, v: 1, t: 2, why: 'pool', by: -1, cells: q.filter(c => c !== op) }); }
  }
  return got;
}
// --- level 3: unreachable squares, and counting
function passReach(P, s, out) {
  const C = comps(P, s), can = reach(P, s, C); let got = false;
  for (let i = 0; i < P.N; i++) if (s[i] === 0 && !can[i]) { s[i] = 2; got = true; if (out) out.push({ i, v: 2, t: 3, why: 'far', by: -1, cells: [] }); }
  if (got || P.hat) return got;
  let land = 0, sea = 0; for (let i = 0; i < P.N; i++) { if (s[i] === 1) land++; else if (s[i] === 2) sea++; }
  if (sea === P.sea) { for (let i = 0; i < P.N; i++) if (s[i] === 0) { s[i] = 1; got = true; if (out) out.push({ i, v: 1, t: 3, why: 'count', by: -1, cells: [] }); } }
  else if (land === P.total) { for (let i = 0; i < P.N; i++) if (s[i] === 0) { s[i] = 2; got = true; if (out) out.push({ i, v: 2, t: 3, why: 'count', by: -1, cells: [] }); } }
  return got;
}
/* --- level 4: the shapes an island can still take. For a numbered piece A (a known number, at most SHAPE_CAP squares still to come),
   every way to finish it: a joined set of its size holding A, of open squares and whole pieces of land with no number, touching no
   other numbered piece; its open shore becomes sea, which must not make a pool; しかく: a rectangle; はなれじま: no other land at its
   corners. null when there are too many to try. */
const SHAPE_CAP = 9, SHAPE_MAX = 4000;
function shapes(P, s, C, A) {
  const v = A.v, N = P.N; if (v <= 0) return null; const need = v - A.cells.length; if (need < 0) return []; if (need > SHAPE_CAP) return null;
  const inS = new Uint8Array(N), tried = new Uint8Array(N), out = []; let nodes = 0, over = false;
  const bad = c => { if (s[c] === 2) return true; const k = C.cid[c]; if (k >= 0 && k !== A.k && C.list[k].clue >= 0) return true;
    for (const j of P.nb[c]) { const kk = C.cid[j]; if (kk >= 0 && kk !== A.k && C.list[kk].clue >= 0) return true; }
    if (P.hanare) for (const j of P.dg[c]) { const kk = C.cid[j]; if (kk >= 0 && kk !== A.k && C.list[kk].clue >= 0) return true; } return false; };
  let size = 0; const cur = [];
  const add = c => { inS[c] = 1; cur.push(c); size++; };
  A.cells.forEach(add);
  const finish = () => {
    // the shore (open, beside the set) becomes sea: no pool, no other land beside
    const shore = [], inSh = new Set();
    for (const c of cur) for (const j of P.nb[c]) { if (inS[j]) continue; if (s[j] === 1) return; if (s[j] === 0 && !inSh.has(j)) { inSh.add(j); shore.push(j); } }
    if (P.hanare) for (const c of cur) for (const j of P.dg[c]) { if (inS[j]) continue; if (s[j] === 1) return; if (s[j] === 0 && !inSh.has(j)) { inSh.add(j); shore.push(j); } }
    if (P.rect && !isRect(P, cur)) return;
    const isSea = c => s[c] === 2 || inSh.has(c);
    for (const c of shore) for (const b of P.inB[c]) { const q = P.blocks[b]; if (isSea(q[0]) && isSea(q[1]) && isSea(q[2]) && isSea(q[3])) return; }
    out.push({ cells: cur.slice(), shore });
  };
  const rec = untried => {
    if (over) return;
    if (size === v) { finish(); return; }
    const mine = [];
    while (untried.length) {
      const c = untried.pop(); mine.push(c);
      if (++nodes > SHAPE_MAX) { over = true; break; }
      // c and every piece of land with no number beside it (they join)
      const take = [c], seenK = new Set(), inT = new Set([c]);
      const k0 = C.cid[c]; if (k0 >= 0) { seenK.add(k0); C.list[k0].cells.forEach(x => { if (!inS[x] && !inT.has(x)) { inT.add(x); take.push(x); } }); }
      for (const x0 of take.slice()) for (const j of P.nb[x0]) { const k = C.cid[j]; if (k >= 0 && !inS[j] && !seenK.has(k)) { seenK.add(k); C.list[k].cells.forEach(x => { if (!inS[x] && !inT.has(x)) { inT.add(x); take.push(x); } }); } }
      tried[c] = 1;
      if (size + take.length > v) continue;
      if (P.rect) { const bb = bbox(P, cur.concat(take)); if ((bb[2] - bb[0] + 1) * (bb[3] - bb[1] + 1) > v) continue; }
      const before = cur.length; take.forEach(add);
      const nu = untried.slice(), mark = new Set(nu);
      for (const x of take) for (const j of P.nb[x]) if (!inS[j] && !tried[j] && !mark.has(j) && !bad(j)) { mark.add(j); nu.push(j); }
      rec(nu);
      while (cur.length > before) { const x = cur.pop(); inS[x] = 0; size--; }
      if (over) break;
    }
    mine.forEach(c => { tried[c] = 0; });
  };
  const u0 = [], m0 = new Set(); for (const c of A.cells) for (const j of P.nb[c]) if (!inS[j] && !m0.has(j) && !bad(j)) { m0.add(j); u0.push(j); }
  rec(u0);
  return over ? null : out;
}
function passShape(P, s, out) {
  const C = comps(P, s), N = P.N; let got = false;
  const union = new Uint8Array(N), known = new Set();
  for (const A of C.list) {
    if (A.clue < 0 || A.v <= 0 || A.cells.length >= A.v) continue;
    const sh = shapes(P, s, C, A); if (!sh) continue;
    if (!sh.length) return 'broken';
    known.add(A.k);
    const cnt = new Uint16Array(N), sc = new Uint16Array(N);
    for (const S of sh) { for (const c of S.cells) { cnt[c]++; union[c] = 1; } for (const c of S.shore) sc[c]++; }
    for (let i = 0; i < N; i++) {
      if (s[i] !== 0) continue;
      if (cnt[i] === sh.length) { s[i] = 1; got = true; if (out) out.push({ i, v: 1, t: 4, why: 'shape', by: A.clue, cells: A.cells.slice() }); }
      else if (sc[i] === sh.length) { s[i] = 2; got = true; if (out) out.push({ i, v: 2, t: 4, why: 'shore', by: A.clue, cells: A.cells.slice() }); }
    }
    if (got) return true;
  }
  // squares no island can take (the islands tried above by their shapes, the others by their reach)
  const others = new Set(C.list.filter(A => A.clue >= 0 && !known.has(A.k)).map(A => A.k));
  const can = reach(P, s, C, others);
  for (const A of C.list) if (known.has(A.k) || (A.clue >= 0 && A.v > 0 && A.cells.length >= A.v)) A.cells.forEach(c => { union[c] = 1; });
  for (let i = 0; i < N; i++) if (s[i] === 0 && !union[i] && !can[i]) { s[i] = 2; got = true; if (out) out.push({ i, v: 2, t: 4, why: 'far', by: -1, cells: [] }); }
  if (got) return true;
  // a square the sea cannot do without: taking it as land would split the sea
  let anySea = false; for (let i = 0; i < N; i++) if (s[i] === 2) { anySea = true; break; }
  if (anySea) for (let c = 0; c < N; c++) {
    if (s[c] !== 0) continue;
    const seen = new Uint8Array(N); seen[c] = 1; let parts = 0;
    for (let s0 = 0; s0 < N && parts < 2; s0++) { if (s[s0] !== 2 || seen[s0]) continue; parts++;
      const q = [s0]; seen[s0] = 1; while (q.length) { const x = q.pop(); for (const j of P.nb[x]) { if (seen[j] || s[j] === 1) continue; seen[j] = 1; q.push(j); } } }
    if (parts >= 2) { s[c] = 2; if (out) out.push({ i: c, v: 2, t: 4, why: 'cut', by: -1, cells: [] }); return true; }
  }
  return got;
}
// levels 1–maxT until stuck (or broken); used by the trial level and the counting solver
function easy(P, s, maxT, out) {
  for (let g = 0; g < 4000; g++) {
    basic(P, s, out); if (broken(P, s)) return false;
    if (maxT >= 2 && passPool(P, s, out)) continue;
    if (maxT >= 3 && passReach(P, s, out)) continue;
    if (maxT >= 4) { const r = passShape(P, s, out); if (r === 'broken') return false; if (r) continue; }
    break;
  }
  return !broken(P, s);
}
// level 5: suppose (land, then sea), follow levels 1–inner; a contradiction decides the square
function passTrial(P, s, out, inner) {
  inner = inner || 3;
  // the squares beside unfinished islands first (where a guess runs into a wall soonest)
  const C = comps(P, s), w = new Float32Array(P.N);
  for (const A of C.list) { const left = A.v > 0 ? A.v - A.cells.length : 2; if (left <= 0) continue; for (const c of A.ex) w[c] = Math.max(w[c], 2 + 1 / (A.ex.length + left)); }
  for (const q of P.blocks) { let sea = 0; for (const c of q) if (s[c] === 2) sea++; if (sea >= 2) for (const c of q) if (s[c] === 0) w[c] = Math.max(w[c], 1 + sea * .2); }
  const order = []; for (let c = 0; c < P.N; c++) if (!s[c]) order.push(c);
  order.sort((a, b) => w[b] - w[a] || a - b);
  for (const c of order) {
    for (const v of [1, 2]) {
      const t = Int8Array.from(s); t[c] = v; const log = [];
      if (!easy(P, t, inner, log)) { s[c] = 3 - v; if (out) out.push({ i: c, v: 3 - v, t: 5, why: 'trial', by: -1, cells: [], depth: log.length + 1, guess: v }); return true; }
    }
  }
  return false;
}
function solveLogic(P, opt) {
  opt = opt || {}; const maxT = opt.maxT || 5;
  const s = opt.from ? Int8Array.from(opt.from) : initS(P), steps = [], rounds = [];
  let top = 0;
  for (let guard = 0; guard < 3000; guard++) {
    const before = steps.length;
    basic(P, s, steps);
    if (steps.length > before) { rounds.push({ t: 1, n: steps.length - before }); top = Math.max(top, 1); }
    if (broken(P, s)) return { ok: false, steps, rounds, maxT: top, s, broken: true };
    if (s.every(v => v)) break;
    let t = 0; const b2 = steps.length;
    if (maxT >= 2 && passPool(P, s, steps)) t = 2;
    else if (maxT >= 3 && passReach(P, s, steps)) t = 3;
    else if (maxT >= 4) { const r = passShape(P, s, steps); if (r === 'broken') return { ok: false, steps, rounds, maxT: top, s, broken: true }; if (r) t = 4; }
    if (!t && maxT >= 5 && passTrial(P, s, steps, opt.inner)) t = 5;
    if (!t) break;
    const r = { t, n: steps.length - b2 }; if (t === 5) r.depth = steps[steps.length - 1].depth; rounds.push(r); top = Math.max(top, t);
  }
  const ok = s.every(v => v) && valid(P, s);
  return { ok, steps, rounds, maxT: top, s };
}

// ------------------------------------------------------------------ the counting solver (steps 1–3, then a guess, both ways)
function countSolutions(P, limit, budget) {
  limit = limit || 2; budget = budget || 2e5;
  const sols = []; let nodes = 0;
  const rec = s => {
    if (sols.length >= limit || nodes > budget) return;
    nodes++;
    if (!easy(P, s, 3)) return;
    let pick = -1, best = -1;
    const C = comps(P, s);
    for (const A of C.list) { if (A.v > 0 && A.cells.length >= A.v) continue; const sc = 10 - Math.min(9, A.ex.length); for (const c of A.ex) if (sc > best) { best = sc; pick = c; } }
    if (pick < 0) for (let i = 0; i < P.N; i++) if (!s[i]) { pick = i; break; }
    if (pick < 0) { if (valid(P, s)) sols.push(Int8Array.from(s, v => v === 2 ? 1 : 0)); return; }
    for (const v of [1, 2]) { const t = Int8Array.from(s); t[pick] = v; rec(t); if (sols.length >= limit || nodes > budget) return; }
  };
  rec(initS(P));
  return { n: sols.length, sols, aborted: nodes > budget };
}
// another answer than t (1 sea, 0 land): the search tries the other way first at every guess. { sol | null, aborted }
function findOther(P, t, budget) {
  budget = budget || 6e4; let nodes = 0, got = null;
  const rec = s => {
    if (got || nodes > budget) return;
    nodes++;
    if (!easy(P, s, 3)) return;
    let pick = -1, best = -1;
    const C = comps(P, s);
    for (const A of C.list) { if (A.v > 0 && A.cells.length >= A.v) continue; const sc = 10 - Math.min(9, A.ex.length); for (const c of A.ex) if (sc > best) { best = sc; pick = c; } }
    if (pick < 0) for (let i = 0; i < P.N; i++) if (!s[i]) { pick = i; break; }
    if (pick < 0) { if (valid(P, s)) { let diff = false; for (let i = 0; i < P.N; i++) if ((s[i] === 2 ? 1 : 0) !== t[i]) { diff = true; break; } if (diff) got = Int8Array.from(s, v => v === 2 ? 1 : 0); } return; }
    const first = t[pick] ? 1 : 2;   // t says sea → try land first
    for (const v of [first, 3 - first]) { const u = Int8Array.from(s); u[pick] = v; rec(u); if (got || nodes > budget) return; }
  };
  rec(initS(P));
  return { sol: got, aborted: !got && nodes > budget };
}
// the answer: 1 sea, 0 land
function solve(P) { const L = solveLogic(P); if (L.ok) return Int8Array.from(L.s, v => v === 2 ? 1 : 0); const r = countSolutions(P, 1, 4e5); return r.n ? r.sols[0] : null; }

// ------------------------------------------------------------------ the hint: a wrong mark, or the next step a person can read
function hint(P, st, sol) {
  sol = sol || P.sol || (P.sol = solve(P));
  if (!sol) return null;
  for (let i = 0; i < P.N; i++) { if (st.m[i] === 2 && !sol[i]) return { kind: 'wrong', i }; if (st.m[i] === 1 && sol[i]) return { kind: 'wrong', i }; }
  const s = initS(P); for (let i = 0; i < P.N; i++) if (st.m[i]) s[i] = st.m[i];
  const shown = i => st.m[i] !== 0 || P.block[i];
  for (let guard = 0; guard < 600; guard++) {
    const log = [];
    if (passBasic(P, s, log) || passPool(P, s, log) || passReach(P, s, log) || passShape(P, s, log) === true || passTrial(P, s, log)) {
      const c = log.find(c => !shown(c.i)); if (c) return step(P, c); continue;
    }
    break;
  }
  for (let i = 0; i < P.N; i++) if (sol[i] && st.m[i] !== 2) return { kind: 'step', i, v: 2, t: 0, why: '', cells: [] };
  return { kind: 'done' };
}
function step(P, c) { return { kind: 'step', i: c.i, v: c.v, t: c.t, why: c.why || '', by: c.by == null ? -1 : c.by, cells: (c.cells || []).slice(), depth: c.depth || 0, uk: '' }; }

// ------------------------------------------------------------------ how hard, how good
/* D (difficulty, ~0–15): the work of the solve — the levels of its rounds, trial depths, the size. q (quality, 0–100): a puzzle worth
   playing — a slow start (not half the chart decided by the first sweep), a steady chain of small steps, the level's techniques used,
   islands of many sizes, numbers spread over the chart, not too many 1s. */
const TW = [0, 1, 1.5, 2.2, 3.4, 6];
function metrics(P, L) {
  L = L || solveLogic(P);
  const R = L.rounds;
  let work = 0; for (const r of R) work += TW[r.t] * (1 + Math.log2(1 + r.n) * .2) + (r.t === 5 ? Math.min(3, (r.depth || 1) * .1) : 0);
  const hard = R.filter(r => r.t >= 3).length, trials = R.filter(r => r.t === 5).length;
  const D = Math.min(15, work / Math.max(6, P.N * .12) * 1.6 + (P.n - 5) * .25 + trials * .12 + (P.rect || P.hanare ? .3 : 0));
  const first = R.length && R[0].t === 1 ? R[0].n : 0, opening = Math.max(0, Math.min(1, 1.25 - first / (P.N * .5)));
  const techs = new Set(R.map(r => r.t)).size, tech = Math.min(1, techs / Math.min(5, Math.max(2, L.maxT)));
  const big = R.filter(r => r.n > P.N * .22).length, chain = Math.max(0, Math.min(1, R.length / (P.n * 1.1)) - big * .12);
  const sz = P.clues.map(i => P.clue[i]).filter(v => v > 0);
  const avg = sz.length ? sz.reduce((a, b) => a + b, 0) / sz.length : 2, sd = sz.length ? Math.sqrt(sz.reduce((a, z) => a + (z - avg) * (z - avg), 0) / sz.length) / avg : .6;
  const sizeS = Math.min(1, sd / .5), ones = sz.filter(v => v === 1).length, oneS = Math.max(0, 1 - Math.max(0, ones - P.n * .25) * .25);
  // the numbers spread: the share of the chart's nine parts that hold a number
  const g = 3, has = new Set(); P.clues.forEach(i => has.add(Math.floor((i % P.n) * g / P.n) + g * Math.floor(((i / P.n) | 0) * g / P.n))); const spread = has.size / (g * g);
  const deep = R.filter(r => r.t >= Math.max(2, L.maxT - 1)).length;
  const q = 100 * (.2 * opening + .2 * chain + .14 * tech + .14 * sizeS + .1 * oneS + .1 * spread + .12 * Math.min(1, deep / 3));
  return { D: +D.toFixed(2), q: Math.round(q), rounds: R.length, hard, trials, maxT: L.maxT };
}

// ------------------------------------------------------------------ the generator
/* 1 islands grown at random (sizes from cfg.sizes), never touching each other (はなれじま: not at a corner; しかく: rectangles), while
     the sea stays in one piece
   2 the pools that are left are filled: a square of the pool joins an island beside it, or becomes a new island of 1
   3 a number in every island (a random square of it; ハテナ: some numbers become '?')
   4 kept if a person can solve it with the levels asked for (the logic decides every square: then the answer is the only one); when
     the logic gets stuck, the number of an island near the stuck squares moves to another square of its island, and it is tried again */
function seaOk(n, isl, N) {
  let start = -1, cnt = 0; for (let i = 0; i < N; i++) if (isl[i] < 0) { cnt++; if (start < 0) start = i; }
  if (!cnt) return false; const G = geom(n), seen = new Uint8Array(N), q = [start]; seen[start] = 1; let got = 1;
  while (q.length) { const c = q.pop(); for (const j of G.nb[c]) if (!seen[j] && isl[j] < 0) { seen[j] = 1; got++; q.push(j); } }
  return got === cnt;
}
// しかく: the squares a rectangular island k must take to cover square x too (its box grown to hold x); null when that box would
// take a square of another island, touch one, or hold more than cap squares
function rectGrow(n, isl, cells, k, x, cap, hn) {
  const G = geom(n); let x0 = x % n, x1 = x0, y0 = (x / n) | 0, y1 = y0;
  for (const c of cells) { const u = c % n, v = (c / n) | 0; if (u < x0) x0 = u; if (u > x1) x1 = u; if (v < y0) y0 = v; if (v > y1) y1 = v; }
  if ((x1 - x0 + 1) * (y1 - y0 + 1) > cap) return null;
  const add = [];
  for (let y = y0; y <= y1; y++) for (let u = x0; u <= x1; u++) { const i = y * n + u; if (isl[i] === k) continue; if (isl[i] >= 0) return null; add.push(i); }
  for (const i of add) { for (const j of G.nb[i]) if (isl[j] >= 0 && isl[j] !== k) return null; if (hn) for (const j of G.dg[i]) if (isl[j] >= 0 && isl[j] !== k) return null; }
  return add;
}
function layout(R, cfg) {
  const n = cfg.n, N = n * n, G = geom(n), isl = new Int16Array(N).fill(-1), sizes = [];
  const [smin, smax] = cfg.sizes || [1, Math.max(3, n - 1)], frac = cfg.frac || .42, hn = !!cfg.hn, rc = !!cfg.rc;
  const free = (c, k) => { if (isl[c] >= 0) return false; for (const j of G.nb[c]) if (isl[j] >= 0 && isl[j] !== k) return false; if (hn) for (const j of G.dg[c]) if (isl[j] >= 0 && isl[j] !== k) return false; return true; };
  let land = 0, guard = 0;
  const pickSize = () => { const w = cfg.skew || 1.3; return smin + Math.floor(Math.pow(R(), w) * (smax - smin + 1)); };
  while (land < frac * N && guard++ < N * 6) {
    const c = R.int(N); if (!free(c, -1)) continue;
    const k = sizes.length, want = pickSize(); isl[c] = k; if (!seaOk(n, isl, N)) { isl[c] = -1; continue; }
    const cells = [c];
    if (rc) {
      // a rectangle grown side by side
      let x0 = c % n, x1 = x0, y0 = (c / n) | 0, y1 = y0;
      for (let t = 0; t < 14 && cells.length < want; t++) {
        const d = R.int(4), nx0 = x0 - (d === 2 ? 1 : 0), nx1 = x1 + (d === 0 ? 1 : 0), ny0 = y0 - (d === 3 ? 1 : 0), ny1 = y1 + (d === 1 ? 1 : 0);
        if (nx0 < 0 || ny0 < 0 || nx1 >= n || ny1 >= n) continue;
        const add = []; for (let y = ny0; y <= ny1; y++) for (let x = nx0; x <= nx1; x++) { const i = y * n + x; if (isl[i] !== k) add.push(i); }
        if (cells.length + add.length > want || !add.every(i => free(i, k))) continue;
        add.forEach(i => { isl[i] = k; }); if (!seaOk(n, isl, N)) { add.forEach(i => { isl[i] = -1; }); continue; }
        add.forEach(i => cells.push(i)); x0 = nx0; x1 = nx1; y0 = ny0; y1 = ny1;
      }
    } else {
      for (let t = 0; t < want * 8 && cells.length < want; t++) {
        const fr = []; for (const x of cells) for (const j of G.nb[x]) if (free(j, k) && !fr.includes(j)) fr.push(j);
        if (!fr.length) break; const j = R.pick(fr); isl[j] = k; if (!seaOk(n, isl, N)) { isl[j] = -1; continue; } cells.push(j);
      }
    }
    sizes.push(cells.length); land += cells.length;
  }
  // fill the pools left: a square of the pool joins the island beside it, joins two islands into one, or becomes a new island of 1
  const merge = (a, b) => { for (let i = 0; i < N; i++) if (isl[i] === b) isl[i] = a; sizes[a] += sizes[b]; sizes[b] = 0; };
  for (let it = 0; it < N * 2; it++) {
    const pool = G.blocks.find(q => q.every(c => isl[c] < 0)); if (!pool) break;
    let fixed = false;
    const opts = R.shuffle(pool.slice());
    for (let pass = 0; pass < 2 && !fixed; pass++) for (const c of opts) {
      const ks = new Set(); for (const j of G.nb[c]) if (isl[j] >= 0) ks.add(isl[j]); if (hn) for (const j of G.dg[c]) if (isl[j] >= 0) ks.add(isl[j]);
      const arr = [...ks];
      if (pass === 0 && arr.length > 1) continue;
      if (rc && arr.length) { if (arr.length > 1) continue; const k = arr[0], cells = []; for (let i = 0; i < N; i++) if (isl[i] === k) cells.push(i);
        const add = rectGrow(n, isl, cells, k, c, smax + (pass ? 3 : 1), hn); if (!add) continue; add.forEach(i => { isl[i] = k; }); if (seaOk(n, isl, N)) { sizes[k] += add.length; fixed = true; break; } add.forEach(i => { isl[i] = -1; }); continue; }
      if (arr.length === 0) { const k = sizes.length; isl[c] = k; if (seaOk(n, isl, N)) { sizes.push(1); fixed = true; break; } isl[c] = -1; continue; }
      const tot = arr.reduce((a, k) => a + sizes[k], 1); if (tot > smax + (pass ? 3 : 1)) continue;
      if (hn && arr.length > 1) continue;
      const k = arr[0]; isl[c] = k; if (!seaOk(n, isl, N)) { isl[c] = -1; continue; }
      sizes[k]++; for (const k2 of arr.slice(1)) merge(k, k2); fixed = true; break;
    }
    if (!fixed) return null;
  }
  // number the islands again (merged ones leave gaps)
  const map = new Int16Array(sizes.length).fill(-1), isles = [];
  for (let i = 0; i < N; i++) if (isl[i] >= 0) { if (map[isl[i]] < 0) { map[isl[i]] = isles.length; isles.push([]); } isl[i] = map[isl[i]]; isles[isl[i]].push(i); }
  return { isl, isles };
}
/* the repair is a walk guided by the logic: solve as far as the levels allow, look at the squares left undecided, and change the
   plan there — a sea square becomes land (a new island of 1, or one more square of the island beside it), a land square becomes sea
   (its island one smaller), or an island's number moves to another of its squares; keep the change when the logic decides at least as
   many squares. Done when the logic decides every square: the answer is then the only one. */
function build(R, cfg) {
  const L = layout(R, cfg); if (!L) return null;
  const n = cfg.n, N = n * n, G = geom(n), isl = L.isl, isles = L.isles, hn = !!cfg.hn, rc = !!cfg.rc, smax = cfg.gmax || (cfg.sizes || [1, n])[1];
  const pos = isles.map(a => R.pick(a));
  const hatK = new Set(); if (cfg.hat) R.shuffle(isles.map((_, k) => k).filter(k => isles[k].length > 1)).slice(0, cfg.hat).forEach(k => hatK.add(k));
  const write = () => { const J = { n, c: [] }; isles.forEach((a, k) => { if (a.length) J.c.push([pos[k], hatK.has(k) ? 0 : a.length]); }); J.c.sort((a, b) => a[0] - b[0]); if (rc) J.rc = 1; if (hn) J.hn = 1; return J; };
  const mt = cfg.maxT || 5, low = Math.min(mt, 4), need = cfg.needT || 0;
  const evalJ = () => {
    const J = write(), P = parse(J), L4 = solveLogic(P, { maxT: low }); let d = 0; for (let i = 0; i < N; i++) if (L4.s[i]) d++;
    if (L4.broken) return { bad: true };
    if (L4.ok) return need >= 5 && mt >= 5 ? { J, d: -1, s: L4.s } : { J, d, ok: true, s: L4.s };
    if (mt >= 5 && d >= N * (cfg.thr || .55)) { const L5 = solveLogic(P, { maxT: 5 }); if (L5.ok) return { J, d, ok: true, s: L4.s }; }
    return { J, d, s: L4.s };
  };
  const others = (c, k) => { for (const j of G.nb[c]) if (isl[j] >= 0 && isl[j] !== k) return true; if (hn) for (const j of G.dg[c]) if (isl[j] >= 0 && isl[j] !== k) return true; return false; };
  const connected = a => { if (a.length < 2) return true; const set = new Set(a), seen = new Set([a[0]]), q = [a[0]]; while (q.length) { const c = q.pop(); for (const j of G.nb[c]) if (set.has(j) && !seen.has(j)) { seen.add(j); q.push(j); } } return seen.size === a.length; };
  const isRectA = a => { let x0 = n, y0 = n, x1 = -1, y1 = -1; for (const c of a) { const x = c % n, y = (c / n) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return (x1 - x0 + 1) * (y1 - y0 + 1) === a.length; };
  const poolNear = c => G.inB[c].some(b => G.blocks[b].every(x => isl[x] < 0));
  let cur = evalJ(); if (cur.bad) return null;
  const iters = cfg.iters || 60;
  for (let it = 0; it < iters && !cur.ok; it++) {
    const U = []; for (let i = 0; i < N; i++) if (!cur.s[i]) U.push(i);
    if (!U.length) return null;
    const x = R.pick(U), undo = [];
    const r = R();
    if (isl[x] < 0) {
      // sea → land
      const ks = new Set(); for (const j of G.nb[x]) if (isl[j] >= 0) ks.add(isl[j]); if (hn) for (const j of G.dg[x]) if (isl[j] >= 0) ks.add(isl[j]);
      if (ks.size > 1) continue;
      if (ks.size === 1) {
        const k = [...ks][0]; if (isles[k].length >= smax + 2 || (hn && others(x, k))) continue;
        const add = rc ? rectGrow(n, isl, isles[k], k, x, smax + 2, hn) : [x]; if (!add || !add.length) continue;
        add.forEach(i => { isl[i] = k; }); if (!seaOk(n, isl, N)) { add.forEach(i => { isl[i] = -1; }); continue; }
        const a0 = isles[k]; isles[k] = a0.concat(add); undo.push(() => { add.forEach(i => { isl[i] = -1; }); isles[k] = a0; });
      } else {
        if (R() > (cfg.newP != null ? cfg.newP : .35)) continue;
        const k = isles.length; isl[x] = k; if (!seaOk(n, isl, N)) { isl[x] = -1; continue; }
        isles.push([x]); pos.push(x); undo.push(() => { isl[x] = -1; isles.pop(); pos.pop(); });
      }
    } else if (cfg.hat && hatK.has(isl[x]) && hatK.size > (cfg.hatMin || 1) && r < .3) {
      // a '?' that leaves too much open: tell its size
      const k = isl[x]; hatK.delete(k); undo.push(() => { hatK.add(k); });
    } else if (r < .45) {
      // move the number of x's island onto x (or elsewhere in it)
      const k = isl[x]; if (isles[k].length < 2) continue; const old = pos[k]; pos[k] = pos[k] === x ? R.pick(isles[k].filter(c => c !== x)) : x;
      undo.push(() => { pos[k] = old; });
    } else {
      // land → sea (its island one smaller)
      const k = isl[x], a = isles[k]; if (a.length < 2 || pos[k] === x) continue;
      let cut = [x];
      if (rc) { const xs = a.map(c => c % n), ys = a.map(c => (c / n) | 0), u = x % n, v = (x / n) | 0, X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys);
        const opt = []; if (u === X0 || u === X1) opt.push(a.filter(c => c % n === u)); if (v === Y0 || v === Y1) opt.push(a.filter(c => ((c / n) | 0) === v)); if (!opt.length) continue; cut = R.pick(opt); }
      const rest = a.filter(c => !cut.includes(c)); if (!rest.length || cut.includes(pos[k]) || !connected(rest)) continue;
      cut.forEach(c => { isl[c] = -1; }); if (cut.some(poolNear)) { cut.forEach(c => { isl[c] = k; }); continue; }
      isles[k] = rest; undo.push(() => { cut.forEach(c => { isl[c] = k; }); isles[k] = a; });
    }
    const nx = evalJ();
    if (nx.bad) { undo.forEach(f => f()); continue; }
    if (nx.ok || nx.d >= cur.d || R() < .08) cur = nx; else undo.forEach(f => f());
  }
  if (!cur.ok) return null;
  return cur.J;
}
function generate(seed, cfg, tries) {
  const R = rng(seed); tries = tries || 60;
  for (let t = 0; t < tries; t++) {
    const J = build(R, cfg); if (!J) continue;
    if (cfg.hat && J.c.filter(c => c[1] === 0).length < (cfg.hatMin || 1)) continue;
    const P = parse(J), L = solveLogic(P, { maxT: cfg.maxT || 5 });
    if (!L.ok) continue;
    if (cfg.needT && L.maxT < cfg.needT) continue;
    if (cfg.maxDepth && L.rounds.some(r => r.t === 5 && r.depth > cfg.maxDepth)) continue;
    if (cfg.trials != null && cfg.trials > 0 && L.rounds.filter(r => r.t === 5).length > cfg.trials) continue;
    const M = metrics(P, L);
    if (cfg.D && (M.D < cfg.D[0] || M.D > cfg.D[1])) continue;
    if (cfg.minQ && M.q < cfg.minQ) continue;
    J.d = M.D; J.q = M.q; J.kk = L.maxT; J.M = M;
    return J;
  }
  return null;
}

// ------------------------------------------------------------------ daily (built on the device: same seed → same puzzle)
const GEN_V = 1;
const DAILY = {
  e: { n: 6, sizes: [1, 5], frac: .4, maxT: 3, needT: 2, iters: 160 },
  m: { n: 8, sizes: [1, 6], gmax: 8, frac: .4, maxT: 4, needT: 3, iters: 160 },
  h: { n: 10, sizes: [1, 5], gmax: 9, frac: .4, maxT: 5, needT: 4, maxDepth: 40, iters: 160 },
};
const kkLetter = t => LETTERS[(t | 0) - 1] || 'k';
function daily(date, tier) {
  for (let r = 0; r < 12; r++) {
    const seed = hash('shima:' + GEN_V + ':' + date + ':' + tier + (r ? ':' + r : ''));
    const J = generate(seed, DAILY[tier], 40); if (J) { delete J.M; J.kk = kkLetter(J.kk); return J; }
  }
  const J = generate(hash('shima:' + GEN_V + ':' + date + ':' + tier + ':easy'), Object.assign({}, DAILY[tier], { needT: 0 }), 300);
  if (J) { delete J.M; J.kk = kkLetter(J.kk); } return J;
}
// 変わり種の日 (shared/dailyvar.js): the rules of the ふつう / むずかしい days; the boards come from daily-var.json
const DVAR_PLAN = [{ from: '2026-12-20', m: ['hatena', 'rect', 'hanare'], h: ['hatena', 'rect', 'hanare', 'mix'] }];

const api = { DVAR_PLAN, rng, hash, geom, parse, pack, newState, clone, canSet, set, setMany, nextMark, undo, starCount, check, done, valid, autoX,
  TNAME, LETTERS, kkLetter, initS, comps, broken, basic, passBasic, passPool, passReach, passShape, shapes, passTrial, easy, solveLogic, countSolutions, findOther, solve, hint, metrics,
  layout, build, generate, daily, DAILY, GEN_V };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.ShimaEngine = api;
})(typeof self !== 'undefined' ? self : this);
