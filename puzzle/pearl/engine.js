/* PearlEngine — パールめぐり (a loop puzzle with white and black pearls) for the 世界のボドゲ大百科. No DOM: page, worker and node.
   An n × n tray of cells. Draw one closed loop through the centres of the cells (up, down, left, right), never crossing or touching
   itself, through every pearl.
     white pearl ○ — the loop goes straight through it, and turns in the cell just before or just after it (at least one)
     black pearl ● — the loop turns on it, and goes straight on through the next cell on both sides
   Variant flags:
     holes 'x'   — かたちの盤: cells the loop never enters (the tray's shape)
     gray 'g'    — 灰色の真珠: a pearl that keeps either rule (white's or black's)
     all         — ぜんぶめぐる: the loop visits every cell that is not a hole
   Packed form (stages.json / daily): { n, p: 'cell chars ('.' empty, 'w', 'b', 'g', 'x' hole)', all?, tm?, d?, q?, kk?, kind?, tl? }
   Edges join the centres of two cells side by side: across y*(n-1)+x (x → x+1), down n*(n-1) + y*n+x (y → y+1).
   Playing state: m[e] 0 blank, 1 line, 2 × (no line). Everything the generator decides is integer arithmetic on a seeded random —
   the daily puzzle can be built on each device. */
(function (root) {
'use strict';
// ------------------------------------------------------------------ random (seeded, exact across engines)
function rng(seed) {
  let s = typeof seed === "string" ? hash(seed) : seed >>> 0;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = n => Math.floor(f() * n);
  f.pick = a => a[Math.floor(f() * a.length)];
  f.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  return f;
}
function hash(str) { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0; return h; }
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
const PCH = { '.': 0, w: 1, b: 2, g: 3, x: 0 };

// ------------------------------------------------------------------ the tray's geometry (cached per size)
const GEO = {};
function geom(n) {
  if (GEO[n]) return GEO[n];
  const N = n * n, nH = n * (n - 1), E = 2 * nH, ce = new Int32Array(N * 4).fill(-1), ends = new Int32Array(E * 2);
  for (let y = 0; y < n; y++) for (let x = 0; x < n - 1; x++) { const e = y * (n - 1) + x, a = y * n + x; ends[e * 2] = a; ends[e * 2 + 1] = a + 1; ce[a * 4] = e; ce[(a + 1) * 4 + 2] = e; }
  for (let y = 0; y < n - 1; y++) for (let x = 0; x < n; x++) { const e = nH + y * n + x, a = y * n + x; ends[e * 2] = a; ends[e * 2 + 1] = a + n; ce[a * 4 + 1] = e; ce[(a + n) * 4 + 3] = e; }
  const step = (c, d) => { if (c < 0) return -1; const x = c % n + DX[d], y = ((c / n) | 0) + DY[d]; return x < 0 || y < 0 || x >= n || y >= n ? -1 : y * n + x; };
  return (GEO[n] = { n, N, nH, E, ce, ends, step });
}

// ------------------------------------------------------------------ puzzle in / out
function parse(J) {
  const n = J.n, G = geom(n), N = G.N;
  const pearl = new Int8Array(N), hole = new Uint8Array(N);
  for (let i = 0; i < N; i++) { const ch = J.p[i] || '.'; pearl[i] = PCH[ch] || 0; if (ch === 'x') hole[i] = 1; }
  const block = new Uint8Array(G.E);   // edges that touch a hole: no line ever
  for (let e = 0; e < G.E; e++) if (hole[G.ends[e * 2]] || hole[G.ends[e * 2 + 1]]) block[e] = 1;
  const pearls = []; for (let i = 0; i < N; i++) if (pearl[i]) pearls.push(i);
  const P = { n, N, E: G.E, M: G.E, nH: G.nH, ce: G.ce, ends: G.ends, step: G.step, pearl, hole, block, pearls, K: pearls.length, all: J.all ? 1 : 0,
    tm: J.tm || 0, d: J.d || 0, q: J.q || 0, tl: J.tl || 0, kind: J.kind || '', J };
  P.opts = pearlOptions(P);
  P.rules = { hole: hole.some(v => v), gray: pearl.some(v => v === 3), all: !!P.all };
  P.cells = 0; for (let i = 0; i < N; i++) if (!hole[i]) P.cells++;
  P.free = 0; for (let e = 0; e < G.E; e++) if (!block[e]) P.free++;
  return P;
}
function pack(P) {
  let p = ''; for (let i = 0; i < P.N; i++) p += P.hole[i] ? 'x' : '.wbg'[P.pearl[i]];
  const J = { n: P.n, p }; if (P.all) J.all = 1; return J;
}
/* the ways a pearl can be met: each { k: 'w'|'b', on: [edges with a line], off: [edges with no line] }. A white pearl: straight across
   or straight down, the two edges beside it ×, and on one side (or both) the loop turns in the next cell (the edge going on is ×;
   at the tray's edge the loop turns there anyway). A black pearl: two arms of two edges each, at a right angle, the other two ×. */
function pearlOptions(P) {
  const { ce, step } = P, out = [];
  const E = (c, d) => c < 0 ? -1 : ce[c * 4 + d];
  for (let c = 0; c < P.N; c++) {
    const k = P.pearl[c]; if (!k) { out.push(null); continue; }
    const o = [];
    if (k === 1 || k === 3) for (const [d1, d2] of [[0, 2], [1, 3]]) {
      const e1 = E(c, d1), e2 = E(c, d2); if (e1 < 0 || e2 < 0 || P.block[e1] || P.block[e2]) continue;
      const off = [E(c, (d1 + 1) % 4), E(c, (d1 + 3) % 4)].filter(e => e >= 0);
      const f1 = E(step(c, d1), d1), f2 = E(step(c, d2), d2);
      if (f1 < 0 || f2 < 0 || P.block[f1] || P.block[f2]) o.push({ k: 'w', on: [e1, e2], off });
      else { o.push({ k: 'w', on: [e1, e2], off: off.concat([f1]) }); o.push({ k: 'w', on: [e1, e2], off: off.concat([f2]) }); }
    }
    if (k === 2 || k === 3) for (const dx of [0, 2]) for (const dy of [1, 3]) {
      const a1 = E(c, dx), a2 = E(step(c, dx), dx), b1 = E(c, dy), b2 = E(step(c, dy), dy);
      if ([a1, a2, b1, b2].some(e => e < 0 || P.block[e])) continue;
      o.push({ k: 'b', on: [a1, a2, b1, b2], off: [E(c, (dx + 2) % 4), E(c, (dy + 2) % 4)].filter(e => e >= 0) });
    }
    out.push(o);
  }
  return out;
}

// ------------------------------------------------------------------ playing state: 0 blank, 1 line, 2 ×
function newState(P) { return { m: new Int8Array(P.E), hist: [] }; }
function clone(st) { return { m: Int8Array.from(st.m), hist: st.hist.slice() }; }
function canSet(P, st, i, v) { return i >= 0 && i < P.E && !P.block[i] && v >= 0 && v <= 2; }
function set(P, st, i, v) { if (!canSet(P, st, i, v) || st.m[i] === v) return false; st.hist.push([[i, st.m[i]]]); st.m[i] = v; return true; }
// several edges as one undo step (a drag, a hint's marks): [[e, v] …]
function setMany(P, st, list) {
  const g = []; for (const [i, v] of list) { if (!canSet(P, st, i, v) || st.m[i] === v) continue; g.push([i, st.m[i]]); st.m[i] = v; }
  if (g.length) st.hist.push(g); return g.length;
}
function undo(P, st) { const g = st.hist.pop(); if (!g) return null; for (let k = g.length - 1; k >= 0; k--) st.m[g[k][0]] = g[k][1]; return g; }
function lineCount(st) { let c = 0; for (let i = 0; i < st.m.length; i++) if (st.m[i] === 1) c++; return c; }
// a cell's lines (value 1) and blanks
function degOf(P, s, c) { let L = 0, U = 0; for (let d = 0; d < 4; d++) { const e = P.ce[c * 4 + d]; if (e < 0) continue; if (s[e] === 1) L++; else if (s[e] === 0) U++; } return [L, U]; }
const lineDirs = (P, s, c) => { const o = []; if (c < 0) return o; for (let d = 0; d < 4; d++) { const e = P.ce[c * 4 + d]; if (e >= 0 && s[e] === 1) o.push(d); } return o; };
const straightAt = (P, s, c) => { const ds = lineDirs(P, s, c); return ds.length === 2 && (ds[0] + 2) % 4 === ds[1]; };
// the pieces of line: a piece id per cell (no line: -1); each piece's cells, its lines, whether it is closed
function pieces(P, s) {
  const comp = new Int32Array(P.N).fill(-1), list = [];
  for (let c0 = 0; c0 < P.N; c0++) {
    if (comp[c0] >= 0) continue; const [L0] = degOf(P, s, c0); if (!L0) continue;
    const id = list.length, cells = [c0], st = [c0]; comp[c0] = id; let lines = 0, ends = 0, over = false;
    while (st.length) { const c = st.pop(); let L = 0; for (let d = 0; d < 4; d++) { const e = P.ce[c * 4 + d]; if (e < 0 || s[e] !== 1) continue; L++; const o = P.ends[e * 2] === c ? P.ends[e * 2 + 1] : P.ends[e * 2]; if (comp[o] < 0) { comp[o] = id; cells.push(o); st.push(o); } }
      lines += L; if (L === 1) ends++; if (L > 2) over = true; }
    list.push({ cells, lines: lines / 2, ends, closed: !ends && !over, over });
  }
  return { comp, list };
}
// a pearl's rule on a finished loop (gray: either)
function pearlOk(P, s, c) {
  const ds = lineDirs(P, s, c); if (ds.length !== 2) return false;
  const str = (ds[0] + 2) % 4 === ds[1], k = P.pearl[c];
  const white = () => { if (!str) return false; return !straightAt(P, s, P.step(c, ds[0])) || !straightAt(P, s, P.step(c, ds[1])); };
  const black = () => { if (str) return false; return ds.every(d => straightAt(P, s, P.step(c, d))); };
  if (k === 1) return white(); if (k === 2) return black(); return white() || black();
}
// what the board shows: cells where a rule is broken (a branch, a pearl met the wrong way) and a loop closed too soon
function check(P, st) {
  const s = st.m, bad = new Uint8Array(P.N), loop = [];
  const full = c => degOf(P, s, c)[0] === 2;
  for (let c = 0; c < P.N; c++) {
    const [L] = degOf(P, s, c); if (L > 2) bad[c] = 1;
    const k = P.pearl[c]; if (!k || L !== 2) continue;
    const ds = lineDirs(P, s, c), str = (ds[0] + 2) % 4 === ds[1], a = P.step(c, ds[0]), b = P.step(c, ds[1]);
    const w = str && !(full(a) && full(b) && straightAt(P, s, a) && straightAt(P, s, b));
    const bl = !str && !((full(a) && !straightAt(P, s, a)) || (full(b) && !straightAt(P, s, b)));
    if ((k === 1 && !w) || (k === 2 && !bl) || (k === 3 && !w && !bl)) bad[c] = 1;
  }
  const pc = pieces(P, s); let tot = 0; pc.list.forEach(p => { tot += p.lines; });
  pc.list.forEach(p => { if (p.closed && p.lines < tot) p.cells.forEach(c => { bad[c] = 1; loop.push(c); }); });
  return { bad, loop };
}
function done(P, st) {
  const s = st.m; let tot = 0;
  for (let e = 0; e < P.E; e++) if (s[e] === 1) { if (P.block[e]) return false; tot++; }
  if (tot < 4) return false;
  for (let c = 0; c < P.N; c++) { const [L] = degOf(P, s, c); if (L !== 0 && L !== 2) return false; if (must(P, c) && L !== 2) return false; }
  const pc = pieces(P, s); if (pc.list.length !== 1 || !pc.list[0].closed) return false;
  for (const c of P.pearls) if (!pearlOk(P, s, c)) return false;
  return true;
}
// the cells that must be met: pearls (and every cell of ぜんぶめぐる)
const must = (P, c) => !P.hole[c] && (P.pearl[c] > 0 || P.all > 0);

// ------------------------------------------------------------------ the logic solver (a person's steps, in levels)
/* Edge values in the solver: 0 open, 1 line, 2 ×. The levels:
     1 basic — a cell with two lines takes no more; a line with one way on goes on; a cell with one way in is a dead end (×);
               a pearl: the ways it can still be met agree on an edge (white straight, black's arms, the × beside them)
     2 loop  — a line must not close on itself before every piece and pearl is on it: the edge that would close it is ×
     3 look  — try each way a pearl can be met; a way that runs into a contradiction (levels 1–2) is out
     4 trial — suppose a line (or ×) on an edge, follow levels 1–3; a contradiction decides the edge */
const TNAME = ['', 'basic', 'loop', 'look', 'trial'];
function initS(P) { const s = new Int8Array(P.E); for (let e = 0; e < P.E; e++) if (P.block[e]) s[e] = 2; return s; }
function optOk(P, s, o) {
  for (const e of o.on) if (s[e] === 2) return false;
  for (const e of o.off) if (s[e] === 1) return false;
  // the cells the way touches must not get a third line, nor a line with no way on
  for (const e0 of o.on) for (const c of [P.ends[e0 * 2], P.ends[e0 * 2 + 1]]) {
    let L = 0, U = 0;
    for (let d = 0; d < 4; d++) { const e = P.ce[c * 4 + d]; if (e < 0) continue; const v = o.on.includes(e) ? 1 : o.off.includes(e) ? 2 : s[e]; if (v === 1) L++; else if (v === 0) U++; }
    if (L > 2 || (L === 1 && !U)) return false;
  }
  return true;
}
const liveOpts = (P, s, c) => P.opts[c].filter(o => optOk(P, s, o));
function broken(P, s) {
  for (let c = 0; c < P.N; c++) {
    if (P.hole[c]) continue;
    const [L, U] = degOf(P, s, c);
    if (L > 2 || (L === 1 && !U)) return true;
    if (must(P, c) && L + U < 2) return true;
  }
  for (const c of P.pearls) if (!liveOpts(P, s, c).length) return true;
  const pc = pieces(P, s); let tot = 0; pc.list.forEach(p => { tot += p.lines; });
  for (const p of pc.list) if (p.closed) {
    if (p.lines < tot) return true;
    for (const c of P.pearls) if (pc.comp[c] < 0) return true;
    if (P.all) for (let c = 0; c < P.N; c++) if (!P.hole[c] && pc.comp[c] < 0) return true;
  }
  return false;
}
function solved(P, s) { for (let e = 0; e < P.E; e++) if (!s[e]) return false; return done(P, { m: s }); }
// level 1, to the end
function basic(P, s, out) {
  let ch = true, guard = 0;
  while (ch && guard++ < 500) {
    ch = false;
    for (let c = 0; c < P.N; c++) {
      if (P.hole[c]) continue;
      const [L, U] = degOf(P, s, c); if (!U) continue;
      let v = 0, why = '';
      if (L >= 2) { v = 2; why = 'full'; } else if (L === 1 && U === 1) { v = 1; why = 'go'; }
      else if (!L && U === 1 && !must(P, c)) { v = 2; why = 'dead'; } else if (!L && U === 2 && must(P, c)) { v = 1; why = P.pearl[c] ? 'pearl2' : 'all'; }
      if (!v) continue;
      for (let d = 0; d < 4; d++) { const e = P.ce[c * 4 + d]; if (e >= 0 && !s[e]) { s[e] = v; out.push({ e, v, t: 1, c, why }); } }
      ch = true;
    }
    for (const c of P.pearls) {
      const os = liveOpts(P, s, c); if (!os.length) return;
      const k = P.pearl[c], why = k === 1 ? 'white' : k === 2 ? 'black' : 'gray';
      for (const [e, v] of common(os)) if (!s[e]) { s[e] = v; out.push({ e, v, t: 1, c, why, by: c }); ch = true; }
    }
  }
}
// the edges every one of these ways agrees on
function common(os) {
  const cand = new Map(); if (!os.length) return cand;
  for (const e of os[0].on) cand.set(e, 1); for (const e of os[0].off) cand.set(e, 2);
  for (let i = 1; i < os.length && cand.size; i++) for (const [e, v] of [...cand]) { const o = os[i]; const w = o.on.includes(e) ? 1 : o.off.includes(e) ? 2 : 0; if (w !== v) cand.delete(e); }
  return cand;
}
// level 2: the edge that would close a loop too soon
function passLoop(P, s, out) {
  const pc = pieces(P, s); let tot = 0; pc.list.forEach(p => { tot += p.lines; });
  for (let e = 0; e < P.E; e++) {
    if (s[e]) continue;
    const a = P.ends[e * 2], b = P.ends[e * 2 + 1], ca = pc.comp[a];
    if (ca < 0 || ca !== pc.comp[b]) continue;
    // closing here is the whole puzzle only if this piece holds every line and every pearl (every cell with ぜんぶめぐる)
    const p = pc.list[ca]; let full = p.lines === tot;
    if (full) for (const c of P.pearls) if (pc.comp[c] !== ca) { full = false; break; }
    if (full && P.all) for (let c = 0; c < P.N; c++) if (!P.hole[c] && pc.comp[c] !== ca) { full = false; break; }
    if (full) continue;
    s[e] = 2; out.push({ e, v: 2, t: 2, c: a, why: 'loop', piece: p.cells.slice() }); return true;   // one at a time: the pieces change
  }
  return false;
}
function easy(P, s, maxT, out) {
  for (let g = 0; g < 800; g++) {
    basic(P, s, out); if (broken(P, s)) return false;
    if (maxT >= 2 && passLoop(P, s, out)) continue;
    if (maxT >= 3 && passLook(P, s, out, 2)) continue;
    break;
  }
  return !broken(P, s);
}
// level 3: each way a pearl can be met, followed by levels 1–2
function passLook(P, s, out, inner) {
  inner = inner || 2;
  for (const c of P.pearls) {
    const os = liveOpts(P, s, c); if (os.length < 2) continue;
    const keep = [];
    for (const o of os) { const t = Int8Array.from(s); for (const e of o.on) t[e] = 1; for (const e of o.off) t[e] = 2; if (easy(P, t, inner, [])) keep.push(o); }
    if (keep.length === os.length || !keep.length) continue;
    let got = false;
    for (const [e, v] of common(keep)) if (!s[e]) { s[e] = v; out.push({ e, v, t: 3, c, by: c, why: 'look', out: os.length - keep.length }); got = true; }
    if (got) return true;
  }
  return false;
}
// level 4: suppose a line, then a ×, on an edge next to what is drawn
function passTrial(P, s, out, inner) {
  inner = inner || 2;
  const near = new Float32Array(P.E), order = [];
  for (let e = 0; e < P.E; e++) { if (s[e]) continue; order.push(e); for (const c of [P.ends[e * 2], P.ends[e * 2 + 1]]) { const [L] = degOf(P, s, c); near[e] += L * 2 + (P.pearl[c] ? 1.5 : 0); } }
  order.sort((a, b) => near[b] - near[a] || a - b);
  for (const e of order) {
    for (const v of [1, 2]) {
      const t = Int8Array.from(s); t[e] = v; const log = [];
      if (!easy(P, t, inner, log)) { s[e] = 3 - v; out.push({ e, v: 3 - v, t: 4, c: P.ends[e * 2], why: 'trial', depth: log.length + 1, guess: v }); return true; }
    }
  }
  return false;
}
function solveLogic(P, opt) {
  opt = opt || {}; const maxT = opt.maxT || 4;
  const s = opt.from ? Int8Array.from(opt.from) : initS(P), steps = [], rounds = [];
  let top = 0;
  for (let guard = 0; guard < 3000; guard++) {
    const before = steps.length;
    basic(P, s, steps);
    if (steps.length > before) { rounds.push({ t: 1, n: steps.length - before }); top = Math.max(top, 1); }
    if (broken(P, s)) return { ok: false, steps, rounds, maxT: top, s, broken: true };
    if (s.every(v => v)) break;
    let t = 0; const b2 = steps.length;
    if (maxT >= 2 && passLoop(P, s, steps)) t = 2;
    else if (maxT >= 3 && passLook(P, s, steps)) t = 3;
    else if (maxT >= 4 && passTrial(P, s, steps, opt.inner)) t = 4;
    if (!t) break;
    const r = { t, n: steps.length - b2 }; if (t === 4) r.depth = steps[steps.length - 1].depth; rounds.push(r); top = Math.max(top, t);
  }
  return { ok: solved(P, s), steps, rounds, maxT: top, s };
}

// ------------------------------------------------------------------ the counting solver (search, levels 1–2 between guesses)
function countSolutions(P, limit, budget, from) {
  limit = limit || 2; budget = budget || 100000;
  const sols = []; let nodes = 0, out = false;
  const rec = s => {
    if (sols.length >= limit || out) return;
    if (++nodes > budget) { out = true; return; }
    if (!easy(P, s, 2, [])) return;
    if (s.every(v => v)) { if (solved(P, s)) sols.push(Int8Array.from(s, v => v === 1 ? 1 : 0)); return; }
    let pick = -1;
    for (let c = 0; c < P.N && pick < 0; c++) { const [L, U] = degOf(P, s, c); if (L === 1 && U) for (let d = 0; d < 4; d++) { const e = P.ce[c * 4 + d]; if (e >= 0 && !s[e]) { pick = e; break; } } }
    if (pick < 0) for (const c of P.pearls) { const [L, U] = degOf(P, s, c); if (L < 2 && U) { for (let d = 0; d < 4; d++) { const e = P.ce[c * 4 + d]; if (e >= 0 && !s[e]) { pick = e; break; } } if (pick >= 0) break; } }
    if (pick < 0) {
      // every piece is closed or there is none: the lines so far may be the loop (all the rest ×)
      const t = Int8Array.from(s); for (let e = 0; e < P.E; e++) if (!t[e]) t[e] = 2;
      if (solved(P, t)) sols.push(Int8Array.from(t, v => v === 1 ? 1 : 0));
      if (sols.length >= limit || lineCount({ m: s }) > 0) return;
      for (let e = 0; e < P.E; e++) if (!s[e]) { pick = e; break; }
      if (pick < 0) return;
    }
    for (const v of [1, 2]) { const t = Int8Array.from(s); t[pick] = v; rec(t); if (sols.length >= limit || out) return; }
  };
  rec(from ? Int8Array.from(from) : initS(P));
  return { n: sols.length, sols, out, nodes };
}
function solve(P) { const L = solveLogic(P); if (L.ok) return Int8Array.from(L.s, v => v === 1 ? 1 : 0); const r = countSolutions(P, 1); return r.n ? r.sols[0] : null; }

// ------------------------------------------------------------------ the hint: a wrong mark, or the next step a person can read
function hint(P, st, sol) {
  sol = sol || P.sol || (P.sol = solve(P));
  if (!sol) return null;
  for (let e = 0; e < P.E; e++) { if (st.m[e] === 1 && !sol[e]) return { kind: 'wrong', i: e }; if (st.m[e] === 2 && sol[e]) return { kind: 'wrong', i: e }; }
  const s = initS(P); for (let e = 0; e < P.E; e++) if (st.m[e]) s[e] = st.m[e];
  const shown = e => st.m[e] !== 0 || P.block[e];
  // a × of the easy kind is quiet: a line first (a × only when nothing else is near)
  let quiet = null;
  for (let guard = 0; guard < 800; guard++) {
    const log = []; basic(P, s, log);
    for (const c of log) if (!shown(c.e)) { if (c.v === 1 || c.why === 'white' || c.why === 'black' || c.why === 'gray') return step(P, c); if (!quiet) quiet = c; }
    if (s.every(v => v)) break;
    const l2 = [];
    if (passLoop(P, s, l2) || passLook(P, s, l2) || passTrial(P, s, l2)) { const c = l2.find(c => !shown(c.e)); if (c) return step(P, c); continue; }
    break;
  }
  if (quiet) return step(P, quiet);
  for (let e = 0; e < P.E; e++) if (sol[e] && st.m[e] !== 1) return { kind: 'step', i: e, v: 1, t: 0, why: '', cells: [] };
  return { kind: 'done' };
}
function step(P, c) {
  const cells = [];
  if (c.c != null && c.c >= 0) cells.push(c.c);
  if (c.by != null && !cells.includes(c.by)) cells.push(c.by);
  if (c.piece) c.piece.forEach(x => { if (!cells.includes(x)) cells.push(x); });
  return { kind: 'step', i: c.e, v: c.v, t: c.t, why: c.why || '', pk: c.by != null ? P.pearl[c.by] : 0, cells, depth: c.depth || 0 };
}

// ------------------------------------------------------------------ how hard, how good
/* D (difficulty, ~0–12): the work of the solve. q (quality, 0–100): a puzzle worth playing — no flood of free lines at the start, a
   steady chain of steps, the level's techniques used, white and black pearls both doing work, the pearls spread over the tray,
   a few steps at the puzzle's own top level. */
const TW = [0, 1, 1.9, 3.4, 6];
function metrics(P, L) {
  L = L || solveLogic(P);
  const R = L.rounds;
  let work = 0; for (const r of R) work += TW[r.t] * (1 + Math.log2(1 + r.n) * .15) + (r.t === 4 ? Math.min(3, (r.depth || 1) * .08) : 0);
  const trials = R.filter(r => r.t === 4).length, looks = R.filter(r => r.t === 3).length;
  const D = Math.min(20, work / Math.max(5, P.cells * .1) * 1.4 + (P.n - 6) * .25 + trials * .1);
  const first = R.length ? R[0].n / Math.max(1, P.free) : 1;
  const opening = Math.max(0, Math.min(1, 1.35 - first * 1.6));
  const techs = new Set(R.map(r => r.t)).size, tech = Math.min(1, techs / Math.min(4, Math.max(2, L.maxT)));
  const big = R.filter(r => r.t === 1 && r.n > P.n * 2.2).length, chain = Math.max(0, Math.min(1, R.length / (P.n * .8)) - big * .08);
  let w = 0, b = 0; for (const c of P.pearls) { if (P.pearl[c] === 1) w++; else if (P.pearl[c] === 2) b++; else { w += .5; b += .5; } }
  const mix = P.pearls.length ? Math.min(1, Math.min(w, b) / P.pearls.length * 3.2) : 0;
  const h = P.n / 2, q4 = [0, 0, 0, 0]; let mid = 0;
  for (const c of P.pearls) { const x = c % P.n, y = (c / P.n) | 0; q4[(x < h ? 0 : 1) + (y < h ? 0 : 2)]++; if (x > 0 && y > 0 && x < P.n - 1 && y < P.n - 1) mid++; }
  const spread = Math.min(1, Math.min(...q4) / Math.max(1, P.pearls.length / 7)) * .7 + Math.min(1, mid / Math.max(1, P.pearls.length * .5)) * .3;
  const deep = R.filter(r => r.t >= Math.max(2, L.maxT)).length;
  const q = 100 * (.2 * opening + .2 * chain + .16 * tech + .14 * mix + .16 * spread + .14 * Math.min(1, deep / Math.max(1.5, P.n / 3)));
  return { D: +D.toFixed(2), q: Math.round(q), rounds: R.length, looks, trials, maxT: L.maxT, pearls: P.pearls.length, first: +first.toFixed(2) };
}

// ------------------------------------------------------------------ the generator
/* 1 a random loop: a hole-free region of the (n-1)×(n-1) squares between the cell centres, no two squares touching only at a
     corner — its outline is the loop (ぜんぶめぐる: a loop through every cell, from a tree of 2×2 blocks, shuffled by 2×2 flips)
   2 every pearl the loop allows (a turn with straight arms: black; a straight with a turn beside it: white)
   3 take pearls away (in a random order) while a person can still solve it with the levels asked for; 灰色: a pearl that can not go
     may turn gray instead
   4 keep it if it needs the level's top technique and is good enough (q) */
function oneCycle(G, L) {
  let start = -1, tot = 0; for (let e = 0; e < G.E; e++) if (L[e]) { tot++; if (start < 0) start = G.ends[e * 2]; }
  if (start < 0) return false;
  for (let c = 0; c < G.N; c++) { let k = 0; for (let d = 0; d < 4; d++) { const e = G.ce[c * 4 + d]; if (e >= 0 && L[e]) k++; } if (k !== 0 && k !== 2) return false; }
  let c = start, prev = -1, steps = 0;
  do { let nx = -1; for (let d = 0; d < 4; d++) { const e = G.ce[c * 4 + d]; if (e >= 0 && L[e] && e !== prev) { nx = e; break; } } if (nx < 0) return false; prev = nx; c = G.ends[nx * 2] === c ? G.ends[nx * 2 + 1] : G.ends[nx * 2]; steps++; } while (c !== start && steps <= tot);
  return steps === tot;
}
function fullLoop(R, n) {
  // a tree on the (n/2)×(n/2) blocks; the ring of each block, joined along the tree
  const m = n / 2, G = geom(n), L = new Int8Array(G.E), inT = new Uint8Array(m * m), edges = [];
  const eAc = (x, y) => y * (n - 1) + x, eDn = (x, y) => G.nH + y * n + x;
  for (let by = 0; by < m; by++) for (let bx = 0; bx < m; bx++) { const x = bx * 2, y = by * 2; L[eAc(x, y)] = 1; L[eAc(x, y + 1)] = 1; L[eDn(x, y)] = 1; L[eDn(x + 1, y)] = 1; }
  const front = [R.int(m * m)]; inT[front[0]] = 1;
  while (front.length) {
    const i = R.int(front.length), b = front[i], bx = b % m, by = (b / m) | 0, opts = [];
    if (bx > 0 && !inT[b - 1]) opts.push(b - 1); if (bx < m - 1 && !inT[b + 1]) opts.push(b + 1); if (by > 0 && !inT[b - m]) opts.push(b - m); if (by < m - 1 && !inT[b + m]) opts.push(b + m);
    if (!opts.length) { front.splice(i, 1); continue; }
    const o = R.pick(opts); inT[o] = 1; front.push(o); edges.push([b, o]);
  }
  for (const [a, b] of edges) {
    const lo = Math.min(a, b), hi = Math.max(a, b), ax = (lo % m) * 2, ay = ((lo / m) | 0) * 2;
    if (hi - lo === 1) { L[eDn(ax + 1, ay)] = 0; L[eDn(ax + 2, ay)] = 0; L[eAc(ax + 1, ay)] = 1; L[eAc(ax + 1, ay + 1)] = 1; }
    else { L[eAc(ax, ay + 1)] = 0; L[eAc(ax, ay + 2)] = 0; L[eDn(ax, ay + 1)] = 1; L[eDn(ax + 1, ay + 1)] = 1; }
  }
  // 2×2 flips: two parallel edges of a square ↔ the other two, kept when the loop stays in one piece
  for (let k = 0; k < n * n * 6; k++) {
    const x = R.int(n - 1), y = R.int(n - 1), t = eAc(x, y), b = eAc(x, y + 1), l = eDn(x, y), r = eDn(x + 1, y);
    let a1, a2, b1, b2;
    if (L[t] && L[b] && !L[l] && !L[r]) { a1 = t; a2 = b; b1 = l; b2 = r; } else if (L[l] && L[r] && !L[t] && !L[b]) { a1 = l; a2 = r; b1 = t; b2 = b; } else continue;
    L[a1] = 0; L[a2] = 0; L[b1] = 1; L[b2] = 1;
    if (!oneCycle(G, L)) { L[a1] = 1; L[a2] = 1; L[b1] = 0; L[b2] = 0; }
  }
  return L;
}
// the pearls a loop allows at each cell: 1 white, 2 black, 0 none
function pearlsFor(G, L) {
  const out = new Int8Array(G.N);
  const dirs = c => { const o = []; if (c < 0) return o; for (let d = 0; d < 4; d++) { const e = G.ce[c * 4 + d]; if (e >= 0 && L[e]) o.push(d); } return o; };
  const str = c => { const ds = dirs(c); return ds.length === 2 && (ds[0] + 2) % 4 === ds[1]; };
  for (let c = 0; c < G.N; c++) {
    const ds = dirs(c); if (ds.length !== 2) continue;
    if ((ds[0] + 2) % 4 === ds[1]) { if (!str(G.step(c, ds[0])) || !str(G.step(c, ds[1]))) out[c] = 1; }
    else if (ds.every(d => str(G.step(c, d)))) out[c] = 2;
  }
  return out;
}
// change a loop by small steps toward a share of the cells: unbump (three sides of a unit square → the fourth: two cells leave)
// or bump (one side → the other three, round two empty cells)
function reshape(R, n, L, target, tries) {
  const G = geom(n), eAc = (x, y) => y * (n - 1) + x, eDn = (x, y) => G.nH + y * n + x;
  const onOf = () => { const o = new Uint8Array(G.N); for (let e = 0; e < G.E; e++) if (L[e]) { o[G.ends[e * 2]] = 1; o[G.ends[e * 2 + 1]] = 1; } return o; };
  let O = onOf(), cov = O.reduce((a, b) => a + b, 0);
  for (let k = 0; k < tries && Math.abs(cov - target) >= 2; k++) {
    const x = R.int(n - 1), y = R.int(n - 1), sides = [eAc(x, y), eDn(x + 1, y), eAc(x, y + 1), eDn(x, y)];
    const cnt = (L[sides[0]] ? 1 : 0) + (L[sides[1]] ? 1 : 0) + (L[sides[2]] ? 1 : 0) + (L[sides[3]] ? 1 : 0);
    const t = Int8Array.from(L);
    if (cov > target && cnt === 3) { const miss = sides.findIndex(e => !L[e]); for (let j = 1; j < 4; j++) t[sides[(miss + j) % 4]] = 0; t[sides[miss]] = 1; }
    else if (cov < target && cnt === 1) { const has = sides.findIndex(e => L[e]), opp = sides[(has + 2) % 4]; if (O[G.ends[opp * 2]] || O[G.ends[opp * 2 + 1]]) continue; t[sides[has]] = 0; for (let j = 1; j < 4; j++) t[sides[(has + j) % 4]] = 1; }
    else continue;
    if (oneCycle(G, t)) { L.set(t); O = onOf(); cov = O.reduce((a, b) => a + b, 0); }
  }
  return L;
}
// a first loop: a loop through every cell of an even square (placed anywhere on an odd tray), reshaped toward the cover asked for
function baseLoop(R, n, cover, all) {
  const G = geom(n), m = n % 2 ? n - 1 : n, Gm = geom(m), Lm = fullLoop(R, m), L = new Int8Array(G.E), ox = R.int(n - m + 1), oy = R.int(n - m + 1);
  for (let e = 0; e < Gm.E; e++) if (Lm[e]) { const a = Gm.ends[e * 2], b = Gm.ends[e * 2 + 1], ax = a % m + ox, ay = ((a / m) | 0) + oy, bx = b % m + ox, by = ((b / m) | 0) + oy;
    L[ay === by ? ay * (n - 1) + Math.min(ax, bx) : G.nH + Math.min(ay, by) * n + ax] = 1; }
  return all ? L : reshape(R, n, L, Math.round(cover * n * n), n * n * 60);
}
function build(R, cfg) {
  const n = cfg.n, G = geom(n), N = G.N, all = !!cfg.all;
  if (all && n % 2) return null;
  const L0 = baseLoop(R, n, cfg.cover || (.68 + R() * .24), all);
  if (!oneCycle(G, L0)) return null;
  const on = new Uint8Array(N); for (let e = 0; e < G.E; e++) if (L0[e]) { on[G.ends[e * 2]] = 1; on[G.ends[e * 2 + 1]] = 1; }
  // holes: cells off the loop, in little clusters (with ぜんぶめぐる: none)
  const p = new Array(N).fill('.');
  if (cfg.holes && !all) {
    const off = []; for (let c = 0; c < N; c++) if (!on[c]) off.push(c);
    R.shuffle(off); let k = 0;
    for (const c of off) { if (k >= cfg.holes) break; if (p[c] === 'x') continue; p[c] = 'x'; k++;
      for (let d = 0; d < 4 && k < cfg.holes; d++) { const o = G.step(c, d); if (o >= 0 && !on[o] && p[o] !== 'x' && R() < .55) { p[o] = 'x'; k++; } } }
    if (k < Math.min(3, cfg.holes)) return null;
  }
  const J = { n, p: '' }; if (all) J.all = 1;
  // every pearl the loop allows; while a second loop fits them, add that loop's pearls too (until one loop is left)
  const add = Lx => { let k = 0; const can = pearlsFor(G, Lx); for (let c = 0; c < N; c++) if (can[c] && p[c] === '.') { p[c] = can[c] === 1 ? 'w' : 'b'; k++; } return k; };
  add(L0);
  let uniq = false;
  for (let it = 0; it < 40 && !uniq; it++) {
    J.p = p.join(''); const P = parse(J), pre = solveLogic(P, { maxT: 2 });
    if (pre.ok) { uniq = true; break; }
    const r = countSolutions(P, 2, 20000, pre.s);
    if (r.out || !r.n) return null;
    if (r.n === 1) { uniq = true; break; }
    R.shuffle(r.sols); let k = 0; for (const x of r.sols) { k += add(x); if (k) break; }
    if (!k) return null;
  }
  if (!uniq) return null;
  // take pearls away while a person can still solve it with the levels asked for (灰色: one that can not go may turn gray)
  const opt = { maxT: cfg.maxT || 4, inner: cfg.inner };
  const ok = () => { J.p = p.join(''); return solveLogic(parse(J), opt).ok; };
  if (!ok()) return null;
  const cand = []; for (let c = 0; c < N; c++) if (p[c] === 'w' || p[c] === 'b') cand.push(c);
  R.shuffle(cand);
  // black pearls are the puzzle's spice: try the white ones first, so more of the black stay (a little shuffle between)
  const rk = new Map(cand.map(c => [c, (p[c] === 'b' ? .9 : 0) + R()])); cand.sort((a, b) => rk.get(a) - rk.get(b));
  const minP = cfg.minP || 0; let cnt = cand.length, gcnt = 0;
  for (const c of cand) {
    if (cnt <= minP) break;
    const keep = p[c];
    p[c] = '.'; if (ok()) { cnt--; continue; }
    if (cfg.gray && gcnt < (cfg.grayMax || .4) * cnt) { p[c] = 'g'; if (ok()) { gcnt++; continue; } }
    p[c] = keep;
  }
  J.p = p.join('');
  if (cfg.gray) { let g = 0; for (const ch of J.p) if (ch === 'g') g++; if (g < cfg.gray) return null; }
  return J;
}
function generate(seed, cfg, tries) {
  const R = rng(seed); tries = tries || 60;
  for (let t = 0; t < tries; t++) {
    const J = build(R, cfg); if (!J) continue;
    const P = parse(J), L = solveLogic(P, { maxT: cfg.maxT || 4, inner: cfg.inner });
    if (!L.ok) continue;
    if (cfg.needT && L.maxT < cfg.needT) continue;
    if (cfg.maxDepth && L.rounds.some(r => r.t === 4 && r.depth > cfg.maxDepth)) continue;
    if (cfg.trials != null && cfg.trials > 0 && L.rounds.filter(r => r.t === 4).length > cfg.trials) continue;
    const M = metrics(P, L);
    if (cfg.minTr && M.trials < cfg.minTr) continue;
    if (cfg.D && (M.D < cfg.D[0] || M.D > cfg.D[1])) continue;
    if (cfg.minQ && M.q < cfg.minQ) continue;
    J.d = M.D; J.q = M.q; J.kk = L.maxT; J.M = M;
    return J;
  }
  return null;
}

// ------------------------------------------------------------------ daily (a pool in daily.json; this builds one on the device when that can not be read)
const GEN_V = 1;
const DAILY = {
  e: { n: 6, maxT: 2, needT: 1 },
  m: { n: 8, maxT: 3, needT: 2 },
  h: { n: 10, maxT: 4, needT: 3, trials: 4 },
};
const LET = ['', 'p', 'l', 'r', 't'];
function daily(date, tier) {
  for (let r = 0; r < 12; r++) {
    const seed = hash('pearl:' + GEN_V + ':' + date + ':' + tier + (r ? ':' + r : ''));
    const J = generate(seed, DAILY[tier], 20); if (J) { delete J.M; J.kk = LET[J.kk] || 'p'; return J; }
  }
  const J = generate(hash('pearl:' + GEN_V + ':' + date + ':' + tier + ':easy'), Object.assign({}, DAILY[tier], { needT: 0 }), 200);
  if (J) { delete J.M; J.kk = LET[J.kk] || 'p'; } return J;
}
// 変わり種の日 (shared/dailyvar.js): the rules of the ふつう / むずかしい days; the boards come from daily-var.json
const DVAR_PLAN = [{ from: '2026-12-13', m: ['hole', 'gray', 'all'], h: ['hole', 'gray', 'all', 'mix'] }];

const api = { DVAR_PLAN, rng, hash, geom, parse, pack, newState, clone, canSet, set, setMany, undo, lineCount, degOf, lineDirs, pieces, check, pearlOk, done,
  TNAME, LET, initS, broken, basic, passLoop, passLook, passTrial, solveLogic, countSolutions, solve, hint, metrics, reshape, baseLoop, fullLoop, oneCycle, pearlsFor, build, generate, daily, DAILY, GEN_V };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.PearlEngine = api;
})(typeof self !== 'undefined' ? self : this);
