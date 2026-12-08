/* BlackHoleEngine — ブラックホールさがし (a ray-probe deduction game of the black-box kind) for the 世界のボドゲ大百科.
   No DOM: page, worker and node.
   A W×H field hides n black holes. Light enters from a port on the rim and travels straight, cell by cell:
     • a black hole straight ahead swallows it (HIT);
     • a black hole diagonally ahead bends it 90° away; one on both front diagonals turns it back;
     • at the very rim, a black hole beside the first cell turns it straight back (REFLECT);
     • otherwise it leaves through another port (or the same one: also a reflection).
   The player fires rays and reads where they come out, then marks where the black holes are.
   Ports: 0..W-1 top (left→right), W..W+H-1 right (top→bottom), then bottom (right→left), then left (bottom→top) = clockwise.
   Packed form: { w, h, a: [cell …] (cell = y*w+x), d?, par?, k?, q? }. Integer arithmetic only on the seeded random. */
(function (root) {
'use strict';
// ------------------------------------------------------------------ random (seeded, exact across engines)
function rng(seed) {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = n => Math.floor(f() * n);
  f.pick = a => a[Math.floor(f() * a.length)];
  f.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  return f;
}
function hash(str) { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0; return h; }

// ------------------------------------------------------------------ geometry
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];          // dirs: 0 up, 1 right, 2 down, 3 left
function geom(W, H) {
  const NP = 2 * (W + H), port = [];
  for (let i = 0; i < NP; i++) {
    let x, y, d;
    if (i < W) { x = i; y = -1; d = 2; }
    else if (i < W + H) { x = W; y = i - W; d = 3; }
    else if (i < 2 * W + H) { x = W - 1 - (i - W - H); y = H; d = 0; }
    else { x = -1; y = H - 1 - (i - 2 * W - H); d = 1; }
    port.push({ x, y, d });
  }
  // a position just outside the field → its port
  const portAt = (x, y) => {
    if (y < 0 && x >= 0 && x < W) return x;
    if (x >= W && y >= 0 && y < H) return W + y;
    if (y >= H && x >= 0 && x < W) return W + H + (W - 1 - x);
    if (x < 0 && y >= 0 && y < H) return 2 * W + H + (H - 1 - y);
    return -1;
  };
  return { W, H, NP, port, portAt, side: i => i < W ? 0 : i < W + H ? 1 : i < 2 * W + H ? 2 : 3 };
}
const GEOMS = {};
const G = (W, H) => GEOMS[W + 'x' + H] || (GEOMS[W + 'x' + H] = geom(W, H));

// ------------------------------------------------------------------ puzzle in / out
function parse(J) {
  const W = J.w, H = J.h, g = G(W, H), at = new Uint8Array(W * H);
  const A = (J.a || []).slice().sort((a, b) => a - b); A.forEach(c => { at[c] = 1; });
  return { W, H, g, NP: g.NP, n: A.length, A, at, d: J.d || 0, par: J.par || 0, k: J.k || 0, q: J.q || 0, J };
}
function pack(P) { const J = { w: P.W, h: P.H, a: P.A.slice() }; ['d', 'par', 'k', 'q'].forEach(k => { if (P[k]) J[k] = P[k]; }); return J; }

// ------------------------------------------------------------------ the light
// cell(x, y): 1 hole, 0 empty, -1 unknown (only while searching). Off the field = 0.
// Returns { r: 'H' | 'R' | 'X', out: port | -1, path: [[x, y, dir] …], bends: n } or null when it touches an unknown cell.
function trace(g, cell, p, wantPath) {
  const W = g.W, H = g.H, P0 = g.port[p];
  let x = P0.x, y = P0.y, d = P0.d, first = true, bends = 0;
  const path = wantPath ? [[x, y, d]] : null;
  const at = (cx, cy) => (cx < 0 || cy < 0 || cx >= W || cy >= H) ? 0 : cell(cx, cy);
  for (let guard = 0; guard < 4 * W * H + 16; guard++) {
    const nx = x + DX[d], ny = y + DY[d];
    const f = at(nx, ny); if (f < 0) return null;
    if (f === 1) { if (path) path.push([nx, ny, d]); return { r: 'H', out: -1, path, bends }; }
    const l = (d + 3) & 3, rr = (d + 1) & 3;
    const fl = at(nx + DX[l], ny + DY[l]), fr = at(nx + DX[rr], ny + DY[rr]);
    if (fl < 0 || fr < 0) return null;
    if (fl === 1 || fr === 1) {
      if (first) return { r: 'R', out: p, path, bends: 0 };          // a hole beside the first cell: straight back
      d = (fl === 1 && fr === 1) ? (d + 2) & 3 : fl === 1 ? rr : l;   // turn away (both: back)
      bends++; if (path) path.push([x, y, d]);
      continue;
    }
    x = nx; y = ny; first = false; if (path) path.push([x, y, d]);
    if (x < 0 || y < 0 || x >= W || y >= H) { const o = g.portAt(x, y); return { r: o === p ? 'R' : 'X', out: o, path, bends }; }
  }
  return { r: 'R', out: p, path, bends };   // never reached (light cannot circle)
}
// the answer for port p given the holes of P (or a 0/1 array)
function fire(P, p, at, wantPath) { const W = P.W, A = at || P.at; return trace(P.g, (x, y) => A[y * W + x], p, wantPath); }
function allRays(P, at) { const out = []; for (let p = 0; p < P.NP; p++) out.push(fire(P, p, at)); return out; }
// one outcome as a short code: 'H', 'R', or the exit port number
const code = r => r.r === 'X' ? r.out : r.r;

// ------------------------------------------------------------------ the search: every placement that matches what was seen
// obs: [[port, code] …]. n holes. Calls visit(at) for each full placement (unknown cells left untouched by every ray may hold
// any remaining holes: those are expanded too, unless opts.count, where they are counted with a binomial).
// Returns the count (capped at opts.limit when given).
function binom(n, k) { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); }
function search(W, H, n, obs, opts) {
  opts = opts || {};
  // the field padded by one ring of empty cells (the rim): index (y+1)*PW + (x+1)
  const g = G(W, H), PW = W + 2, PH = H + 2, N = W * H, st = new Int8Array(PW * PH);
  const limit = opts.limit || Infinity, visit = opts.visit, R = opts.rand || null, fixed = opts.fixed || null, maxNodes = opts.maxNodes || Infinity;
  const D = [-PW, 1, PW, -1], idx = (x, y) => (y + 1) * PW + x + 1;
  const portOf = new Int16Array(PW * PH).fill(-1);
  for (let p = 0; p < g.NP; p++) { const q = g.port[p]; portOf[idx(q.x, q.y)] = p; }
  let holes = 0, unknown = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, v = fixed && fixed[i] >= 0 ? fixed[i] : -1; st[idx(x, y)] = v; if (v < 0) unknown++; else if (v === 1) holes++; }
  // each observed ray: where it has got to (it only ever moves on as cells become known)
  const K = obs.length, rp = new Int32Array(K), rd = new Int8Array(K), rf = new Uint8Array(K), rs = new Uint8Array(K), want = new Int32Array(K);
  for (let i = 0; i < K; i++) { const q = g.port[obs[i][0]]; rp[i] = idx(q.x, q.y); rd[i] = q.d; rf[i] = 1; }
  const exp = obs.map(o => o[1]), src = obs.map(o => o[0]);
  // move ray i on as far as the known cells allow: returns -1 settled and right, -2 wrong, or the unknown cell it needs
  const adv = i => {
    let p = rp[i], d = rd[i], f1 = rf[i];
    for (let guard = 0; guard < 8 * PW * PH; guard++) {
      const nx = p + D[d], f = st[nx];
      if (f < 0) { rp[i] = p; rd[i] = d; rf[i] = f1; return nx; }
      if (f === 1) { rs[i] = 1; return exp[i] === 'H' ? -1 : -2; }
      const a = nx + D[(d + 3) & 3], b = nx + D[(d + 1) & 3], fa = st[a], fb = st[b];
      if (fa < 0) { rp[i] = p; rd[i] = d; rf[i] = f1; return a; }
      if (fb < 0) { rp[i] = p; rd[i] = d; rf[i] = f1; return b; }
      if (fa === 1 || fb === 1) {
        if (f1) { rs[i] = 1; return exp[i] === 'R' ? -1 : -2; }
        d = (fa === 1 && fb === 1) ? (d + 2) & 3 : fa === 1 ? (d + 1) & 3 : (d + 3) & 3; continue;
      }
      p = nx; f1 = 0;
      const o = portOf[p];
      if (o >= 0) { rs[i] = 1; const c = o === src[i] ? 'R' : o; return exp[i] === c ? -1 : -2; }
    }
    return -2;
  };
  let found = 0, nodes = 0;
  function rec() {
    if (found >= limit || ++nodes > maxNodes) return;
    if (holes > n || holes + unknown < n) return;
    // save the rays, move them on
    const sp = rp.slice(), sd = rd.slice(), sf = rf.slice(), ss = rs.slice();
    const restore = () => { rp.set(sp); rd.set(sd); rf.set(sf); rs.set(ss); };
    let best = -1, any = false;
    for (let i = 0; i < K; i++) {
      if (rs[i]) continue;
      const c = adv(i);
      if (c === -2) { restore(); return; }
      if (c >= 0) { want[i] = c; any = true; }
    }
    if (!any) {
      const k = n - holes;
      if (opts.count && !visit) { found = Math.min(limit, found + binom(unknown, k)); restore(); return; }
      const free = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (st[idx(x, y)] < 0) free.push(idx(x, y));
      if (R) R.shuffle(free);
      const pick = (s, k2) => {
        if (found >= limit) return;
        if (k2 === 0) { found++; if (visit) { const at = new Uint8Array(N); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) at[y * W + x] = st[idx(x, y)] === 1 ? 1 : 0; visit(at); } return; }
        for (let i = s; i <= free.length - k2; i++) { st[free[i]] = 1; pick(i + 1, k2 - 1); st[free[i]] = -1; if (found >= limit) return; }
      };
      pick(0, k); restore(); return;
    }
    // the cell most rays are waiting for
    // which cell to decide next: the one wanted by the most tightly bound ray (a detour, then a reflection, then a hit; the latest
    // of them) — measured on 9×9 and 10×10 boxes, four times fewer nodes than following the cell most rays wait for
    { let pr = -1; for (let i = 0; i < K; i++) if (!rs[i]) { const q = exp[i] === 'H' ? 0 : exp[i] === 'R' ? 1 : 2; if (q >= pr) { pr = q; best = want[i]; } } }
    const order = R && R() < 0.5 ? [1, 0] : [0, 1];
    for (const v of order) {
      if (v === 1 && holes >= n) continue;
      st[best] = v; unknown--; if (v) holes++;
      rec();
      st[best] = -1; unknown++; if (v) holes--;
      if (found >= limit) break;
    }
    restore();
  }
  rec();
  return { count: found, nodes, cut: nodes > maxNodes };
}
// how many placements match (stop at limit)
function count(P, obs, limit) { return search(P.W, P.H, P.n, obs, { limit: limit || 2, count: true }).count; }
// every ray's outcome as observations
const obsAll = (P, at) => allRays(P, at).map((r, p) => [p, code(r)]);
// a placement the full probe pins down?
function unique(P) { return count(P, obsAll(P), 2) === 1; }

// ------------------------------------------------------------------ what the observations already prove
// For each cell: 1 surely a hole, 0 surely empty, -1 open. Exact when the matching placements are ≤ cap; null when there are more.
function known(P, obs, cap, maxNodes) {
  const N = P.W * P.H, hole = new Int32Array(N); let m = 0;
  const res = search(P.W, P.H, P.n, obs, { limit: (cap || 4000) + 1, maxNodes, visit: at => { m++; for (let i = 0; i < N; i++) hole[i] += at[i]; } });
  if (res.count > (cap || 4000) || res.cut) return null;
  const k = new Int8Array(N); for (let i = 0; i < N; i++) k[i] = hole[i] === m ? 1 : hole[i] === 0 ? 0 : -1;
  return { cells: k, m };
}

// ------------------------------------------------------------------ the prober (CPU / par / hints)
// Pick the port whose outcome splits the matching placements most evenly (max entropy). The placements come from a randomised
// search capped at `cap` (a fair sample while the set is large, the whole set once it is small).
function sample(P, obs, cap, R) {
  const list = [];
  let r = search(P.W, P.H, P.n, obs, { limit: cap, rand: R, visit: at => list.push(at), maxNodes: 400000 });
  if (!list.length && r.cut) search(P.W, P.H, P.n, obs, { limit: cap, rand: R, visit: at => list.push(at) });
  return list;
}
function bestPort(P, obs, list, opts) {
  opts = opts || {};
  const used = new Set(obs.map(o => o[0])), seenOut = new Set(); obs.forEach(o => { if (typeof o[1] === 'number') seenOut.add(o[1]); });
  let best = -1, bs = -1;
  const L = list.length;
  for (let p = 0; p < P.NP; p++) {
    if (used.has(p) || seenOut.has(p)) continue;   // a ray's exit is a ray already fired the other way
    const hist = new Map();
    for (const at of list) { const c = code(fire(P, p, at)); hist.set(c, (hist.get(c) || 0) + 1); }
    let h = 0; hist.forEach(v => { const q = v / L; h -= q * Math.log2(q); });
    // a detour costs two markers on the rim in the classic score; the player pays one shot here, so entropy alone
    const s = h + (opts.R ? opts.R() * 1e-6 : 0);
    if (s > bs) { bs = s; best = p; }
  }
  return { port: best, gain: bs };
}
// play the whole box: fire the best ray until one placement is left. Returns the number of rays and the order.
function autoplay(P, opts) {
  opts = opts || {};
  const R = rng(opts.seed || 1), cap = opts.cap || 600, obs = [], shots = [];
  for (let t = 0; t < P.NP; t++) {
    const list = sample(P, obs, cap, R);
    if (list.length <= 1) {
      const c = count(P, obs, 2);
      if (c <= 1) break;
    }
    if (!list.length) break;
    const b = bestPort(P, obs, list, { R });
    if (b.port < 0) break;
    const r = fire(P, b.port); obs.push([b.port, code(r)]); shots.push(b.port);
    if (r.r === 'X') obs.push([r.out, b.port]);   // light runs both ways: the exit port answers the entry port
  }
  return { shots: shots.length, order: shots, solved: count(P, obs, 2) === 1 };
}
// an observation pair is symmetric: firing at the exit returns to the entry
function addObs(obs, p, r) {
  obs.push([p, code(r)]);
  if (r.r === 'X' && !obs.some(o => o[0] === r.out)) obs.push([r.out, p]);
  return obs;
}

// ------------------------------------------------------------------ generator
// A random placement the full probe pins down; then measured: par = CPU rays (median of several runs).
function gen(W, H, n, seed, opts) {
  opts = opts || {};
  const R = rng(seed), N = W * H;
  for (let tries = 0; tries < 4000; tries++) {
    const cells = R.shuffle([...Array(N).keys()]).slice(0, n).sort((a, b) => a - b);
    if (opts.noAdj && cells.some(c => cells.some(e => e !== c && Math.abs((c % W) - (e % W)) <= 1 && Math.abs(((c / W) | 0) - ((e / W) | 0)) <= 1))) continue;
    if (opts.noEdge && cells.some(c => { const x = c % W, y = (c / W) | 0; return x === 0 || y === 0 || x === W - 1 || y === H - 1; })) continue;
    const P = parse({ w: W, h: H, a: cells });
    if (!unique(P)) continue;
    return P;
  }
  return null;
}
// par: the CPU's ray count (the median of `runs` runs with different random samples)
function measure(P, runs) {
  const r = []; for (let i = 0; i < (runs || 3); i++) r.push(autoplay(P, { seed: 7 + i * 131 }).shots);
  r.sort((a, b) => a - b); return { par: r[r.length >> 1], runs: r };
}

// ------------------------------------------------------------------ what a box shows (over every ray): the stage's techniques
// h a ray swallowed · b a ray bent on its way · r a ray turned straight back (at the rim, or a U-turn) · m a ray bent twice or more
// · k the count matters: some other number of black holes would explain every ray too
function tags(P) {
  const rays = allRays(P); let h = 0, b = 0, r = 0, m = 0;
  rays.forEach(x => { if (x.r === 'H') h = 1; if (x.r === 'R') r = 1; if (x.r === 'X' && x.bends) b = 1; if (x.bends >= 2) m = 1; if (x.r === 'R' && x.bends) m = 1; });
  const obs = rays.map((x, p) => [p, code(x)]);
  const k = (P.n > 1 && search(P.W, P.H, P.n - 1, obs, { limit: 1, count: true }).count > 0) || search(P.W, P.H, P.n + 1, obs, { limit: 1, count: true }).count > 0 ? 1 : 0;
  return (h ? 'h' : '') + (b ? 'b' : '') + (r ? 'r' : '') + (m ? 'm' : '') + (k ? 'k' : '');
}
// ★ from the rays used (a wrong answer adds PEN): ★★★ within par + a fifth (at least +1), ★★ within that + two fifths (at least +2)
const PEN = 5;
function goals(par) { const s3 = par + Math.max(1, Math.round(par * 0.2)); return { s3, s2: s3 + Math.max(2, Math.round(par * 0.4)) }; }
function stars(shots, par) { if (!par) return 3; const g = goals(par); return shots <= g.s3 ? 3 : shots <= g.s2 ? 2 : 1; }

// ------------------------------------------------------------------ the daily box
const GEN_V = 1;
const DAILY = { e: { w: 6, h: 6, n: 3 }, m: { w: 8, h: 8, n: 4 }, h: { w: 8, h: 8, n: 5 } };
// The days from 2026-12-01 come from daily.js (tools/gen-daily.js: the same generator, a box already given on an earlier day skipped,
// par measured once): no box comes twice, and a phone does not measure par. Past the table, the generator alone.
const DAY0 = Date.UTC(2026, 11, 1);
function dailyTable() { if (typeof window !== 'undefined' && window.BlackHoleDaily) return window.BlackHoleDaily; try { return require('./daily.js'); } catch (e) { return null; } }
function dayIndex(date) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date); return m ? Math.round((Date.UTC(+m[1], m[2] - 1, +m[3]) - DAY0) / 864e5) : -1; }
function dailyGen(date, tier, skip) {
  const T = DAILY[tier] || DAILY.m;
  for (let k = 0; k < 60; k++) {
    const P = gen(T.w, T.h, T.n, hash('bh:' + GEN_V + ':' + date + ':' + tier + (k ? ':' + k : '')));
    if (P && !(skip && skip.has(P.A.join()))) { P.par = measure(P, 3).par; return pack(P); }
  }
  return null;
}
function daily(date, tier) {
  const D = dailyTable(), T = DAILY[tier] || DAILY.m, i = dayIndex(date), row = D && D[tier] && i >= 0 ? D[tier][i] : null;
  if (row) { const [a, par] = row.split(':'); return { w: T.w, h: T.h, a: a.split(',').map(Number), par: +par }; }
  return dailyGen(date, tier);
}

// ------------------------------------------------------------------ checking an answer
// marks: array of cells. Returns { ok, right: [...], wrong: [...], missed: [...] }
function check(P, marks) {
  const m = new Set(marks), right = [], wrong = [], missed = [];
  m.forEach(c => (P.at[c] ? right : wrong).push(c));
  P.A.forEach(c => { if (!m.has(c)) missed.push(c); });
  return { ok: wrong.length === 0 && missed.length === 0, right, wrong, missed };
}

const API = { tags, PEN, goals, stars, rng, hash, geom: G, parse, pack, trace, fire, allRays, code, search, count, unique, known, sample, bestPort, autoplay, addObs, obsAll, gen, measure, daily, dailyGen, dayIndex, check, GEN_V, DAILY, DX, DY };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
else root.BlackHoleEngine = API;
})(typeof self !== 'undefined' ? self : this);
