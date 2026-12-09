/* NeonMirrorEngine — プリズマティカ (a laser-probe deduction puzzle, the mirror kind of ヴォイドスコープ) for the 世界のボドゲ大百科.
   No DOM: page, worker and node.
   A W×H grid hides a few pieces. A laser enters from an emitter on the rim and runs straight, cell by cell, through each cell's centre:
     • a mirror (／ or ＼, two-sided) turns it 90°;
     • a coloured mirror turns it the same way and dyes it its colour (the light leaves in the colour of the last coloured mirror);
     • a block swallows it;
     • a half mirror (／ or ＼) splits it: one beam goes on, one turns as a mirror would;
     • a one-way mirror (／ or ＼, 2026-12-09) is silvered on one face only: light that meets that face turns as at a mirror, light
       from the back goes straight through. So a laser fired back need not retrace its way; and since two ways can now run into one, a
       laser could circle for ever: no box has one that does, and the search never counts a placement where one would;
     • off the grid it comes out at the emitter there (the one it came from, too, when it is turned straight back).
   The player fires lasers, reads where (and in what colour) they come out, then places the pieces: kind, place and direction.
   Ports: 0..W-1 top (left→right), W..W+H-1 right (top→bottom), then bottom (right→left), then left (bottom→top) = clockwise.
   A piece is a code: low 3 bits the type (1 ／, 2 ＼, 3 block, 4 half ／, 5 half ＼, 6 one-way ／, 7 one-way ＼), the rest the colour
   (0 white, 1 pink, 2 cyan, 3 yellow; mirrors only) — for a one-way mirror the face instead: 0 the upper one (／ top-left, ＼ top-right),
   1 the lower one (／ bottom-right, ＼ bottom-left). Packed form: { w, h, a: [[cell, code] …] (cell = y*w+x), d?, par?, t? }. Integer arithmetic only on the
   seeded random. */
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

// ------------------------------------------------------------------ pieces
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];          // dirs: 0 up, 1 right, 2 down, 3 left
const SL = [1, 0, 3, 2], BS = [3, 2, 1, 0];             // ／ turns up↔right, down↔left; ＼ turns up↔left, down↔right
const T_SL = 1, T_BS = 2, T_BLOCK = 3, T_HSL = 4, T_HBS = 5, T_OSL = 6, T_OBS = 7;
// a one-way mirror turns the light that meets its silvered face: the beams heading into that face. ／ upper face (top-left): heading
// right or down; lower (bottom-right): up or left. ＼ upper face (top-right): heading left or down; lower (bottom-left): up or right.
const OW_HIT = [[[0, 1, 1, 0], [1, 0, 0, 1]], [[0, 0, 1, 1], [1, 1, 0, 0]]];   // [／ ＼][face][dir]
const owHits = (v, d) => OW_HIT[(v & 7) - T_OSL][(v >> 3) & 1][d] === 1;
const XMARK = 99;                                        // the player's "nothing here" mark (never a piece)
const typeOf = v => v & 7, colOf = v => ((v & 7) >= T_OSL ? 0 : v >> 3);
// the kinds a box may hide (the inventory): white mirror, the three coloured mirrors, block, half mirror, one-way mirror
const KINDS = ['m', 'p', 'c', 'y', 'b', 's', 'o'];
// (a one-way mirror's four: ／ upper face, ＼ upper, ／ lower, ＼ lower — a quarter turn each)
const KIND_CODES = { m: [1, 2], p: [9, 10], c: [17, 18], y: [25, 26], b: [3], s: [4, 5], o: [6, 7, 14, 15] };
const kindOf = v => { const t = v & 7, c = v >> 3; return t === 1 || t === 2 ? (c ? 'pcy'[c - 1] : 'm') : t === 3 ? 'b' : t === 4 || t === 5 ? 's' : t === 6 || t === 7 ? 'o' : ''; };
const turnOf = (t, d) => (t === T_SL || t === T_HSL || t === T_OSL) ? SL[d] : BS[d];
// the next code of the same kind (／ → ＼ → none; a one-way mirror through its four turns), for a tap that turns a piece
const flipOf = v => { const t = v & 7; if (t >= T_OSL) { const c = KIND_CODES.o, i = c.indexOf(v); return i >= 0 && i < 3 ? c[i + 1] : 0; } return t === 1 || t === 4 ? v + 1 : 0; };

// ------------------------------------------------------------------ geometry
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
  const W = J.w, H = J.h, g = G(W, H), at = new Uint8Array(W * H), inv = {};
  const A = (J.a || []).map(x => [x[0], x[1]]).sort((a, b) => a[0] - b[0]);
  A.forEach(([c, v]) => { at[c] = v; const k = kindOf(v); inv[k] = (inv[k] || 0) + 1; });
  const kit = KINDS.filter(k => inv[k]);
  const colour = kit.some(k => 'pcy'.includes(k)), split = !!inv.s, oneway = !!inv.o;
  // rev: a laser's way reversed is a laser's way (no half mirror, no one-way mirror) and its exit says nothing new (no colour):
  // firing at an exit is firing the same laser back
  return { W, H, g, NP: g.NP, n: A.length, A, at, inv, kit, colour, split, oneway, rev: !colour && !split && !oneway, d: J.d || 0, par: J.par || 0, t: J.t || '', J };
}
function pack(P) { const J = { w: P.W, h: P.H, a: P.A.map(x => x.slice()) }; ['d', 'par'].forEach(k => { if (P[k]) J[k] = P[k]; }); if (P.t) J.t = P.t; return J; }
// the inventory in a fixed order: [[kind, count] …]
const invList = P => KINDS.filter(k => P.inv[k]).map(k => [k, P.inv[k]]);

// ------------------------------------------------------------------ the laser
// cell(x, y): a code (0 empty) or -1 unknown. Returns { outs: [[port, colour] …] (sorted, unique), lost (a beam swallowed or
// circling), bends, splits, dyes, need (the first unknown cell met, or -1), edges (wantPath: [x0, y0, x1, y1, colour, t] in cell
// units, the emitter just outside the grid) }.
function trace(g, cell, p, wantPath) {
  const W = g.W, H = g.H, P0 = g.port[p], seen = new Set(), outs = new Map(), edges = wantPath ? [] : null;
  let lost = false, loop = false, bends = 0, splits = 0, dyes = 0, need = -1, blocks = 0, hx = 0, hy = 0, hd = 0, hc = 0, fc = 0, thru = 0, ow = 0;
  const q = [[P0.x, P0.y, P0.d, 0, 0]];
  for (let qi = 0; qi < q.length; qi++) {
    let [x, y, d, c, t] = q[qi];
    for (let guard = 0; guard < 8 * (W + 2) * (H + 2); guard++) {
      const nx = x + DX[d], ny = y + DY[d];
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) {
        const o = g.portAt(nx, ny); if (edges) edges.push([x, y, nx, ny, c, t]);
        const key = o * 4 + c; outs.set(key, [o, c]); break;
      }
      const v = cell(nx, ny);
      if (v < 0) { if (need < 0) { need = ny * W + nx; hx = x; hy = y; hd = d; hc = c; } break; }
      if (edges) edges.push([x, y, nx, ny, c, t]);
      t++; x = nx; y = ny;
      const ty = v & 7;
      if (ty === T_BLOCK) { lost = true; blocks++; break; }
      if (ty === T_SL || ty === T_BS) { d = turnOf(ty, d); bends++; const cc = v >> 3; if (cc && cc !== c) dyes++; if (cc) { c = cc; if (!fc) fc = cc; } }
      else if (ty >= T_OSL) { if (owHits(v, d)) { d = turnOf(ty, d); bends++; ow++; } else thru++; }
      else if (ty === T_HSL || ty === T_HBS) { const d2 = turnOf(ty, d); const k2 = ((y * W + x) * 4 + d2) * 4 + c; if (!seen.has(k2)) { seen.add(k2); q.push([x, y, d2, c, t]); splits++; } }
      const k = ((y * W + x) * 4 + d) * 4 + c; if (seen.has(k)) { lost = true; if (!splits) loop = true; break; } seen.add(k);
    }
  }
  return { outs: [...outs.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]), lost, loop, bends, splits, dyes, blocks, need, hx, hy, hd, hc, fc, thru, ow, edges };
}
// the answer for port p given the pieces of P (or a code array)
function fire(P, p, at, wantPath) { const W = P.W, A = at || P.at; return trace(P.g, (x, y) => A[y * W + x], p, wantPath); }
function allRays(P, at) { const out = []; for (let p = 0; p < P.NP; p++) out.push(fire(P, p, at)); return out; }
// one outcome as a short code: '' swallowed, else the exits 'port' or 'port:colour', comma-joined
const code = r => r.outs.map(o => o[1] ? o[0] + ':' + o[1] : '' + o[0]).join(',');
const outKeys = r => r.outs.map(o => o[0] * 4 + o[1]);

// ------------------------------------------------------------------ the search: every placement that matches what was seen
// obs: [[port, keys (port*4+colour, sorted), wild, back]] — wild: the colours are not known (a laser fired back along a known way;
// back: the colour that way came out in — the first coloured mirror met from this side must be of it, none when 0; -1 not known).
// inv: { kind: count }. Calls visit(at) for each full placement (cells no laser ever reads may hold the pieces left: those are
// expanded too, unless opts.count, where they are counted). Returns { count (capped at opts.limit), nodes, cut }.
// the fewest turns that take a beam at (x, y) heading d out through the emitter E: 0 straight on, 1 one corner ahead, else 2 (same
// axis) or 3 (across, the corner behind) — each turn swaps the axis
function minTurns(x, y, d, E) {
  const dOut = (E.d + 2) & 3, ex = E.x, ey = E.y;
  if (d === dOut) return (d & 1 ? ey === y && (ex - x) * DX[d] > 0 : ex === x && (ey - y) * DY[d] > 0) ? 0 : 2;
  if (d === E.d) return 2;
  const cx = d & 1 ? ex : x, cy = d & 1 ? y : ey;
  return DX[d] * (cx - x) + DY[d] * (cy - y) > 0 ? 1 : 3;
}
const ORIENT = { m: 2, p: 2, c: 2, y: 2, b: 1, s: 2, o: 4 };
function falling(n, k) { let r = 1; for (let i = 0; i < k; i++) r *= (n - i); return r; }
let PICK = 'most', NOPRUNE = false;
function search(W, H, inv, obs, opts) {
  opts = opts || {};
  const g = G(W, H), N = W * H, st = new Int16Array(N).fill(-1);
  const limit = opts.limit || Infinity, visit = opts.visit, R = opts.rand || null, maxNodes = opts.maxNodes || Infinity;
  const kinds = KINDS.filter(k => inv[k] > 0), rem = kinds.map(k => inv[k]);
  let left = rem.reduce((a, b) => a + b, 0), unknown = N;
  const cell = (x, y) => st[y * W + x];
  // pieces placed so far: turning ones (mirrors, half mirrors), blocks, mirrors of each colour — and the ones still to place
  const split = !!inv.s; let pTurn = 0, pBlock = 0; const pCol = [0, 0, 0, 0];
  const remOf = k => { const j = kinds.indexOf(k); return j < 0 ? 0 : rem[j]; };
  const turners = () => pTurn + remOf('m') + remOf('p') + remOf('c') + remOf('y') + remOf('s') + remOf('o');
  const tally = (v, s2) => { if (!v) return; const t = v & 7; if (t === T_BLOCK) pBlock += s2; else { pTurn += s2; const c = colOf(v); if (c) pCol[c] += s2; } };
  const noLoop = !!inv.o;
  const K = obs.length, settled = new Uint8Array(K), slack = new Int16Array(K);
  const want = obs.map(o => o[1]), wild = obs.map(o => !!o[2]), wantP = obs.map(o => o[1].map(k => k >> 2));
  // a ray against what was seen: -1 right, -2 wrong, or the cell it waits for
  const check = i => {
    const r = trace(g, cell, obs[i][0], false), ks = r.outs.map(o => o[0] * 4 + o[1]);
    if (noLoop && r.loop) return -2;
    if (wild[i]) { for (const k of ks) if (!wantP[i].includes(k >> 2)) return -2;
      // fired the other way, the laser came out in the colour of the last coloured mirror on its way = the first one met from here
      const X = obs[i][3] == null ? -1 : obs[i][3]; if (X >= 0 && r.fc && r.fc !== X) return -2; if (X > 0 && r.need < 0 && !r.fc) return -2; }
    else for (const k of ks) if (!want[i].includes(k)) return -2;
    if (r.need >= 0) {
      if (NOPRUNE) return r.need;
      // a laser with one exit to reach (no half mirror): the turns it still needs against the turning pieces there are, and its colour
      if (!split && want[i].length === 1) {
        const E = g.port[want[i][0] >> 2], ce = want[i][0] & 3;
        let lb = minTurns(r.hx, r.hy, r.hd, E);
        if (!wild[i] && ce !== r.hc) { if (!ce) return -2; if (!(pCol[ce] + remOf('pcy'[ce - 1]))) return -2; if (!lb) lb = 2; }
        const tn = turners(); if (lb > tn) return -2; slack[i] = tn - lb;
      } else slack[i] = 99;
      if (!split && !want[i].length && !(pBlock + remOf('b'))) return -2;
      return r.need;
    }
    if (ks.length !== want[i].length) return -2;
    return -1;
  };
  let found = 0, nodes = 0;
  const free = () => { const f = []; for (let i = 0; i < N; i++) if (st[i] < 0) f.push(i); return f; };
  function finish() {
    if (opts.count && !visit) { // the pieces left go anywhere among the free cells
      let ways = falling(unknown, left); rem.forEach((r, j) => { for (let i = 2; i <= r; i++) ways /= i; ways *= Math.pow(ORIENT[kinds[j]], r); });
      found = Math.min(limit, found + Math.round(ways)); return;
    }
    const f = free(); if (R) R.shuffle(f);
    const place = (s) => {
      if (found >= limit) return;
      if (left === 0) { found++; if (visit) { const at = new Uint8Array(N); for (let i = 0; i < N; i++) at[i] = st[i] > 0 ? st[i] : 0; visit(at); } return; }
      // the next piece (kinds in order) goes to a free cell after the last one of its kind
      const j = rem.findIndex(r => r > 0), codes = KIND_CODES[kinds[j]];
      for (let i = s; i < f.length; i++) { if (st[f[i]] >= 0) continue;
        for (const v of codes) { st[f[i]] = v; rem[j]--; left--; place(rem[j] > 0 ? i + 1 : 0); rem[j]++; left++; st[f[i]] = -1; if (found >= limit) return; } }
    };
    place(0);
  }
  function rec() {
    if (found >= limit || ++nodes > maxNodes) return;
    if (left > unknown) return;
    const done = [];
    const need = new Map(); let any = false, best = -1, bs = 1e9, first = -1;
    for (let i = 0; i < K; i++) {
      if (settled[i]) continue;
      const c = check(i);
      if (c === -2) { done.forEach(j => { settled[j] = 0; }); return; }
      if (c === -1) { settled[i] = 1; done.push(i); continue; }
      need.set(c, (need.get(c) || 0) + 1); any = true; if (first < 0) first = c;
      if (slack[i] < bs) { bs = slack[i]; best = c; }
    }
    if (!any) { finish(); done.forEach(j => { settled[j] = 0; }); return; }
    if (PICK === 'first') best = first;
    else if (PICK === 'most') { let bn = -1; need.forEach((n, c) => { if (n > bn) { bn = n; best = c; } }); }
    else if (PICK === 'tm') { let bn = -1; need.forEach((n, c) => { if (n > bn) { bn = n; best = c; } }); if (bs < 1) { /* keep tight */ } }
    const vals = [0]; kinds.forEach((k, j) => { if (rem[j] > 0) KIND_CODES[k].forEach(v => vals.push(v)); });
    if (R) R.shuffle(vals);
    for (const v of vals) {
      if (v === 0 && left > unknown - 1) continue;
      const j = v ? kinds.indexOf(kindOf(v)) : -1;
      st[best] = v; unknown--; if (j >= 0) { rem[j]--; left--; } tally(v, 1);
      rec();
      st[best] = -1; unknown++; if (j >= 0) { rem[j]++; left++; } tally(v, -1);
      if (found >= limit || nodes > maxNodes) break;
    }
    done.forEach(j => { settled[j] = 0; });
  }
  rec();
  return { count: found, nodes, cut: nodes > maxNodes };
}
// how many placements match (stop at limit)
function count(P, obs, limit) { return search(P.W, P.H, P.inv, obs, { limit: limit || 2, count: true }).count; }
// every laser's outcome as observations
const obsAll = (P, at) => allRays(P, at).map((r, p) => [p, outKeys(r), false]);
// a placement the full probe pins down?
function unique(P, maxNodes) { const r = search(P.W, P.H, P.inv, obsAll(P), { limit: 2, count: true, maxNodes: maxNodes || 3e6 }); return !r.cut && r.count === 1; }
// one laser seen: its observation, and the way back when that is the same laser (no half mirror): the exit fired back comes out at
// the entry (in the colour of the first coloured mirror on the way — not known, so "wild")
function addObs(obs, P, p, r) {
  const ks = outKeys(r);
  if (!obs.some(o => o[0] === p && !o[2])) { for (let i = obs.length - 1; i >= 0; i--) if (obs[i][0] === p) obs.splice(i, 1); obs.push([p, ks, false]); }
  if (!P.split && !P.oneway && r.outs.length === 1 && !r.lost) { const q = r.outs[0][0]; if (q !== p && !obs.some(o => o[0] === q)) obs.push(P.colour ? [q, [p * 4], true, r.outs[0][1]] : [q, [p * 4], false]); }
  return obs;
}

// ------------------------------------------------------------------ what the observations already prove
// For each cell: the code it surely holds (0 surely empty), or -1 open. Exact when the matching placements are ≤ cap; null when more.
function known(P, obs, cap, maxNodes) {
  const N = P.W * P.H, first = new Int16Array(N).fill(-2); let m = 0;
  const res = search(P.W, P.H, P.inv, obs, { limit: (cap || 4000) + 1, maxNodes, visit: at => { m++; for (let i = 0; i < N; i++) { if (first[i] === -2) first[i] = at[i]; else if (first[i] !== at[i]) first[i] = -1; } } });
  if (res.count > (cap || 4000) || res.cut || !m) return null;
  return { cells: first, m };
}

// the hint: what the lasers so far already prove. shots [{p, outs, lost}] · marks: the player's codes per cell (XMARK ×).
// A mark that cannot be right, else a piece that must be there, else (rays leave too much open) the emitter the CPU fires next.
function hint(P, shots, marks, seed) {
  const obs = []; shots.forEach(x => addObs(obs, P, x.p, x));
  const K = known(P, obs, 2500, 900000); let h = null;
  if (K) {
    for (let c = 0; c < K.cells.length && !h; c++) { const v = marks[c], k = K.cells[c]; if (k < 0 || !v) continue;
      if (v === XMARK ? k > 0 : v !== k) h = { kind: 'cell', c, why: 'g.hintWrong' }; }
    if (!h) for (let c = 0; c < K.cells.length && !h; c++) { const k = K.cells[c]; if (k > 0 && marks[c] !== k) h = { kind: 'cell', c, v: k, why: K.m === 1 ? 'g.hintOne' : 'g.hintPiece' }; }
  }
  if (!h) { const R0 = rng(shots.length * 7 + 3 + (seed || 0)), list = sample(P, obs, 260, R0); if (list.length > 1) { const b = bestPort(P, obs, list); if (b.port >= 0) h = { kind: 'port', p: b.port, why: 'g.hintPort' }; } }
  if (!h && K && K.m === 1) h = { kind: 'ok', why: 'g.hintOk' };
  return h;
}

// ------------------------------------------------------------------ the prober (CPU / par / hints)
function sample(P, obs, cap, R) {
  const list = [];
  let r = search(P.W, P.H, P.inv, obs, { limit: cap, rand: R, visit: at => list.push(at), maxNodes: 400000 });
  if (!list.length && r.cut) search(P.W, P.H, P.inv, obs, { limit: cap, rand: R, visit: at => list.push(at) });
  return list;
}
// the emitters worth firing: not fired yet, and (when the way back is the same laser) not an exit already seen
function fresh(P, obs) {
  const used = new Set(obs.filter(o => !o[2] || !P.colour).map(o => o[0]));
  const out = []; for (let p = 0; p < P.NP; p++) if (!used.has(p)) out.push(p); return out;
}
function bestPort(P, obs, list, opts) {
  opts = opts || {};
  let best = -1, bs = -1; const L = list.length;
  for (const p of fresh(P, obs)) {
    const hist = new Map();
    for (const at of list) { const c = code(fire(P, p, at)); hist.set(c, (hist.get(c) || 0) + 1); }
    let h = 0; hist.forEach(v => { const q = v / L; h -= q * Math.log2(q); });
    const s = h + (opts.R ? opts.R() * 1e-6 : 0);
    if (s > bs) { bs = s; best = p; }
  }
  return { port: best, gain: bs };
}
// play the whole box: fire the best laser until one placement is left. Returns the number of lasers and the order.
function autoplay(P, opts) {
  opts = opts || {};
  const R = rng(opts.seed || 1), cap = opts.cap || 500, obs = [], shots = [];
  for (let t = 0; t < P.NP; t++) {
    const list = sample(P, obs, cap, R);
    if (list.length <= 1) { const c = count(P, obs, 2); if (c <= 1) break; }
    if (!list.length) break;
    const b = bestPort(P, obs, list, { R });
    if (b.port < 0) break;
    const r = fire(P, b.port); addObs(obs, P, b.port, r); shots.push(b.port);
  }
  return { shots: shots.length, order: shots, solved: count(P, obs, 2) === 1 };
}

// ------------------------------------------------------------------ generator
// A random placement of the inventory the full probe pins down. inv: { kind: count }. opts.need: a test on the box (tags).
function gen(W, H, inv, seed, opts) {
  opts = opts || {};
  const R = rng(seed), N = W * H, list = []; KINDS.forEach(k => { for (let i = 0; i < (inv[k] || 0); i++) list.push(k); });
  for (let tries = 0; tries < (opts.tries || 3000); tries++) {
    const cells = R.shuffle([...Array(N).keys()]).slice(0, list.length);
    const a = list.map((k, i) => [cells[i], R.pick(KIND_CODES[k])]);
    // a block on the very rim is often only a dead emitter: at most one, and never two side by side
    if (a.some(([c, v], i) => a.some(([e, w], j) => j !== i && (v & 7) === T_BLOCK && (w & 7) === T_BLOCK && Math.abs(c % W - e % W) + Math.abs(((c / W) | 0) - ((e / W) | 0)) === 1))) continue;
    const P = parse({ w: W, h: H, a });
    if (P.oneway && allRays(P).some(r => r.loop)) continue;
    if (opts.need && !opts.need(P)) continue;
    if (!unique(P, opts.maxNodes)) continue;
    return P;
  }
  return null;
}
// par: the CPU's laser count (the median of `runs` runs with different random samples)
function measure(P, runs) {
  const r = []; for (let i = 0; i < (runs || 3); i++) r.push(autoplay(P, { seed: 7 + i * 131 }).shots);
  r.sort((a, b) => a - b); return { par: r[r.length >> 1], runs: r };
}

// ------------------------------------------------------------------ what a box shows (over every laser): the stage's techniques
// b a laser turned · d a laser turned twice or more · h a laser swallowed whole · s a laser split (two exits or more) · r a laser
// back at its own emitter · c a laser out in colour · e a laser dyed twice (its colour changed on the way) · o a laser turned by a
// one-way mirror · t a laser through one's back · w a laser whose way back is not its way (fired at its exit, it comes out elsewhere)
// · l a laser circling (never in a box)
function tags(P) {
  const rays = allRays(P); let b = 0, d = 0, h = 0, s = 0, r = 0, c = 0, e = 0, o = 0, t = 0, w = 0, l = 0;
  rays.forEach((x, p) => { if (x.bends) b = 1; if (x.bends >= 2) d = 1; if (!x.outs.length) h = 1; if (x.outs.length >= 2) s = 1; if (x.outs.some(o => o[0] === p)) r = 1; if (x.outs.some(o => o[1])) c = 1; if (x.dyes >= 2) e = 1;
    if (x.ow) o = 1; if (x.thru) t = 1; if (x.loop) l = 1;
    if (x.outs.length === 1 && !x.lost) { const q = x.outs[0][0], y = rays[q]; if (!(y.outs.length === 1 && y.outs[0][0] === p)) w = 1; } });
  return (b ? 'b' : '') + (d ? 'd' : '') + (h ? 'h' : '') + (s ? 's' : '') + (r ? 'r' : '') + (c ? 'c' : '') + (e ? 'e' : '') + (o ? 'o' : '') + (t ? 't' : '') + (w ? 'w' : '') + (l ? 'l' : '');
}
// ★ from the lasers used (a wrong answer adds PEN): ★★★ within par + a fifth (at least +1), ★★ within that + two fifths (at least +2)
const PEN = 5;
function goals(par) { const s3 = par + Math.max(1, Math.round(par * 0.2)); return { s3, s2: s3 + Math.max(2, Math.round(par * 0.4)) }; }
function stars(shots, par) { if (!par) return 3; const g = goals(par); return shots <= g.s3 ? 3 : shots <= g.s2 ? 2 : 1; }

// ------------------------------------------------------------------ the daily box
const GEN_V = 1;
const DAILY = { e: { w: 6, h: 6, inv: { m: 3 } }, m: { w: 6, h: 6, inv: { m: 3, b: 1 } }, h: { w: 6, h: 6, inv: { m: 3, b: 1, s: 1 }, min: 10 } };   // むずかしい: only the boards that take 10 shots or more (the same pieces alone come out as hard as ふつう)
const DAY0 = Date.UTC(2026, 11, 1);
function dailyTable() { if (typeof window !== 'undefined' && window.NeonMirrorDaily) return window.NeonMirrorDaily; try { return require('./daily.js'); } catch (e) { return null; } }
function dayIndex(date) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date); return m ? Math.round((Date.UTC(+m[1], m[2] - 1, +m[3]) - DAY0) / 864e5) : -1; }
function dailyGen(date, tier, skip) {
  const T = DAILY[tier] || DAILY.m;
  for (let k = 0; k < 120; k++) {
    const P = gen(T.w, T.h, T.inv, hash('nm:' + GEN_V + ':' + date + ':' + tier + (k ? ':' + k : '')));
    if (!P || (skip && skip.has(P.A.join()))) continue;
    if (T.min && measure(P, 1).par < T.min - 1) continue;   // a quick look first: one run of the prober
    P.par = measure(P, 3).par; if (!T.min || P.par >= T.min) return pack(P);
  }
  return null;
}
// a row of daily.js: "cell.code,cell.code…:par"
function daily(date, tier) {
  const D = dailyTable(), T = DAILY[tier] || DAILY.m, i = dayIndex(date), row = D && D[tier] && i >= 0 ? D[tier][i] : null;
  if (row) { const [a, par] = row.split(':'); return { w: T.w, h: T.h, a: a.split(',').map(s => s.split('.').map(Number)), par: +par }; }
  return dailyGen(date, tier);
}

// ------------------------------------------------------------------ checking an answer
// marks: a code per cell (0 nothing, XMARK "nothing here", else a piece). Right when every piece is on its cell with its kind and
// direction and nothing else is placed. Returns { ok, wrong: [cells placed wrong], missed: [cells left without their piece] }
function check(P, marks) {
  const wrong = [], missed = [];
  for (let c = 0; c < P.W * P.H; c++) {
    const m = marks[c] === XMARK ? 0 : marks[c] | 0, v = P.at[c];
    if (m && m !== v) wrong.push(c); else if (!m && v) missed.push(c);
  }
  return { ok: !wrong.length && !missed.length, wrong, missed };
}

const API = { hint, setPick: k => { PICK = k; }, setNoPrune: v => { NOPRUNE = !!v; }, tags, PEN, goals, stars, rng, hash, geom: G, parse, pack, invList, trace, fire, allRays, code, outKeys, search, count, unique, known, sample, fresh, bestPort, autoplay, addObs, obsAll, gen, measure, daily, dailyGen, dayIndex, check, GEN_V, DAILY, DX, DY, KINDS, KIND_CODES, kindOf, typeOf, colOf, flipOf, XMARK, T_SL, T_BS, T_BLOCK, T_HSL, T_HBS, T_OSL, T_OBS, owHits };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
else root.NeonMirrorEngine = API;
})(typeof self !== 'undefined' ? self : this);
