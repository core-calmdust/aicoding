/* =====================================================================
   Diamond game / Chinese checkers / Sternhalma engine.
   Works as a plain <script> (window.DiamondEngine), as a Node module and inside a Worker (diamond/worker.js).

   BOARD: the 121-hole six-pointed star on a triangular lattice. Cube coordinates (x, y, z), x+y+z = 0; the star is
     {x,y,z ≤ 4} ∪ {x,y,z ≥ −4}: the 61-hole hexagon plus six 10-hole points. Cell index 0..120, sorted top → bottom,
     left → right on screen (screen X = x + z/2, screen Y = z·√3/2: point 0 is the bottom point, then clockwise
     on screen: 1 lower left, 2 upper left, 3 top, 4 upper right, 5 lower right). The point opposite k is k+3.
     A "camp" is a point (10 holes); a "big camp" (15 holes) is the point plus the 5-hole hexagon row beside it.
   SEATS: 2 players → points 0·3, 3 → 0·2·4 (each races to the empty opposite point), 4 → 0·1·3·4, 6 → all.
     Seat s starts on point P[s] and goes to the opposite point. Turns go round the table (clockwise on screen).
   MOVES: one piece per turn — a step to a neighbouring empty hole, or a hop over one neighbouring piece (any colour)
     to the empty hole straight beyond it, hops chained as long as the player likes (stopping anywhere). No captures.
     A move is { f, t, path: [f, …, t], j: 0 step | 1 hop(s), sw: 1 swap }. A hop chain never lands twice on one hole
     (so it cannot run back along its own route — the Japanese rule).
   RULES (RULES[key]): std 国際ルール（10個）· p15 二人・15個 · jp 日本のダイヤモンドゲーム（15個＝王駒1＋子駒14）·
     super スーパージャンプ。Options in state.o:
       pc 10|15 pieces · king (jp: the apex piece is the king: it may hop a whole straight line of pieces at once and
       nobody may hop a king; a king never hops the other side's king) · sj super jump (hop a piece any distance away
       when it sits exactly in the middle, with only empty holes between) · spoil 'fill' (a camp filled with pieces
       counts as done when at least one of them is yours — the rule of the research literature, against a piece
       parked in your goal) | 'swap' (you may swap places with an opponent piece standing in your goal, from a hole
       next to it) | 'none' (only your own pieces count) · lock (a piece that reached the goal may only move inside
       it) · nostop (no entering another player's point — the tip triangles of the other colours; ja.wikipedia: 相手の陣地には入れない) · cap (the move
       limit per player; at the limit the player with the least distance left wins).
   AI (think): 2 players — iterative-deepening negamax αβ with a transposition table (Zobrist), history ordering and a
     race solver (exact minimum moves, IDA*) once the armies have passed each other; 3–6 players — Best-Reply Search
     (Schadd & Winands 2011: in Chinese checkers BRS beat max-n and paranoid). Levels 1..LV_MAX (LEVELS table).
   ===================================================================== */
(function (root) {
  'use strict';
  /* ---------- geometry ---------- */
  const CELLS = [];   // { x, y, z, sx, sy, pt: −1 hexagon | 0..5 point, row }
  for (let z = -8; z <= 8; z++) for (let x = -8; x <= 8; x++) {
    const y = -x - z;
    const inA = x <= 4 && y <= 4 && z <= 4, inB = x >= -4 && y >= -4 && z >= -4;
    if (inA || inB) CELLS.push({ x, y, z, sx: x + z / 2, sy: z * Math.sqrt(3) / 2 });
  }
  CELLS.sort((a, b) => a.sy - b.sy || a.sx - b.sx);
  const N = CELLS.length;   // 121
  const IDX = new Map(); CELLS.forEach((c, i) => IDX.set(c.x + ',' + c.z, i));
  const at = (x, z) => { const i = IDX.get(x + ',' + z); return i === undefined ? -1 : i; };
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];   // (dx, dz)
  const NB = new Int16Array(N * 6).fill(-1);
  for (let i = 0; i < N; i++) for (let d = 0; d < 6; d++) NB[i * 6 + d] = at(CELLS[i].x + DIRS[d][0], CELLS[i].z + DIRS[d][1]);
  // ray[i][d] = cells along direction d from i (excluding i)
  const RAY = []; for (let i = 0; i < N; i++) { const r = []; for (let d = 0; d < 6; d++) { const a = []; let c = NB[i * 6 + d]; while (c >= 0) { a.push(c); c = NB[c * 6 + d]; } r.push(a); } RAY.push(r); }
  // points: which coordinate leaves the hexagon
  const rawPt = c => c.x > 4 ? 'x+' : c.x < -4 ? 'x-' : c.y > 4 ? 'y+' : c.y < -4 ? 'y-' : c.z > 4 ? 'z+' : c.z < -4 ? 'z-' : null;
  const keys = ['x+', 'x-', 'y+', 'y-', 'z+', 'z-'], cen = {};
  keys.forEach(k => { const cs = CELLS.filter(c => rawPt(c) === k); cen[k] = [cs.reduce((a, c) => a + c.sx, 0) / cs.length, cs.reduce((a, c) => a + c.sy, 0) / cs.length]; });
  // order: bottom first, then clockwise on screen (y down): bottom → lower left → upper left → top → upper right → lower right
  const ang = k => { const [x, y] = cen[k]; let a = Math.atan2(-x, y); if (a < 0) a += Math.PI * 2; return a; };   // 0 at bottom, growing toward the left
  const PKEY = keys.slice().sort((a, b) => ang(a) - ang(b));
  const PT = new Int8Array(N).fill(-1); CELLS.forEach((c, i) => { const k = rawPt(c); if (k) PT[i] = PKEY.indexOf(k); c.pt = PT[i]; });
  // axis & sign of each point: the coordinate that is > 4 or < −4
  const PAX = PKEY.map(k => ({ ax: k[0], s: k[1] === '+' ? 1 : -1 }));
  const coord = (i, ax) => CELLS[i][ax];
  // the big camp (15) of point k: the point plus the hexagon row next to it (coordinate = ±4)
  const CAMP10 = [], CAMP15 = [];
  for (let k = 0; k < 6; k++) { const { ax, s } = PAX[k]; CAMP10.push([]); CAMP15.push([]); for (let i = 0; i < N; i++) { const v = coord(i, ax) * s; if (v > 4) CAMP10[k].push(i); if (v >= 4 && (PT[i] === k || PT[i] === -1)) CAMP15[k].push(i); } }
  // apex of each point (the tip hole) and the depth of a hole inside point k: 0 at the tip
  const APEX = PAX.map(({ ax, s }) => { let best = -1, bv = -99; for (let i = 0; i < N; i++) { const v = coord(i, ax) * s; if (v > bv) { bv = v; best = i; } } return best; });
  // rows to go: for a piece heading to point g, rowTo(g, i) = 8 − coordinate·s (0 at the tip, 4 on the base row of the
  // point, 8 at the far side … 16 at the opposite tip). lateral: how far outside the corridor of the point's two other sides
  const ROWS = [], LAT = [];
  for (let g = 0; g < 6; g++) {
    const { ax, s } = PAX[g], other = ['x', 'y', 'z'].filter(a => a !== ax);
    const r = new Int8Array(N), l = new Int8Array(N);
    for (let i = 0; i < N; i++) { r[i] = 8 - coord(i, ax) * s; let e = 0; other.forEach(a => { const v = -s * coord(i, a); if (v > 4) e += v - 4; }); l[i] = e; }
    ROWS.push(r); LAT.push(l);
  }
  const SEATS = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 6: [0, 1, 2, 3, 4, 5] };
  const opp = k => (k + 3) % 6;

  /* ---------- rules ---------- */
  const RULES = {
    std: { id: 'std', players: [2, 3, 4, 6], o: { pc: 10, king: 0, sj: 0, spoil: 'fill', lock: 0, nostop: 0 } },
    p15: { id: 'p15', players: [2], o: { pc: 15, king: 0, sj: 0, spoil: 'fill', lock: 0, nostop: 0 } },
    jp: { id: 'jp', players: [3, 2], o: { pc: 15, king: 1, sj: 0, spoil: 'fill', lock: 0, nostop: 1 } },
    super: { id: 'super', players: [2, 3, 4, 6], o: { pc: 10, king: 0, sj: 1, spoil: 'fill', lock: 0, nostop: 0 } },
  };
  const RULE_ORDER = ['std', 'jp', 'p15', 'super'];
  const HOUSE = { spoil: ['fill', 'swap', 'none'], lock: [0, 1], nostop: [0, 1], cap: [0, 100, 150, 200] };
  const DEF_CAP = 150;   // moves per player; at the cap the race is judged by distance left
  function opts(rule, house) {
    const R = RULES[rule] || RULES.std, o = Object.assign({}, R.o, { cap: DEF_CAP });
    if (house) for (const k in HOUSE) if (house[k] !== undefined && HOUSE[k].indexOf(house[k]) >= 0) o[k] = house[k];
    return o;
  }
  const campOf = (o, k) => o.pc === 15 ? CAMP15[k] : CAMP10[k];
  // the starting layout of point k: 10 → the point; 15 → the big camp (king on the apex)
  function setupCells(o, k) { return campOf(o, k).slice().sort((a, b) => ROWS[opp(k)][b] - ROWS[opp(k)][a]); }

  /* ---------- state ---------- */
  // b: Int8Array(N), 0 empty, seat+1 for a piece, +16 for a king. turn: seat to move. ply: moves made.
  function newGame(rule = 'std', players = 2, house = null) {
    const R = RULES[rule] || RULES.std; if (R.players.indexOf(players) < 0) players = R.players[0];
    const o = opts(R.id, house), pts = SEATS[players].slice(), b = new Int8Array(N);
    pts.forEach((k, s) => { setupCells(o, k).forEach(i => b[i] = s + 1); if (o.king) b[APEX[k]] = s + 1 + 16; });
    return mk({ rule: R.id, n: players, o, pts, b, turn: 0, ply: 0, mv: new Int16Array(players) });
  }
  function mk(s) {
    s.goal = s.pts.map(opp); s.done = s.done || null;
    s.gset = s.goal.map(g => { const m = new Uint8Array(N); campOf(s.o, g).forEach(i => m[i] = 1); return m; });
    s.hset = s.pts.map(k => { const m = new Uint8Array(N); campOf(s.o, k).forEach(i => m[i] = 1); return m; });
    // nostop: holes a seat may not end on (another player's point, not its own home or goal)
    s.ban = s.pts.map((k, si) => { const m = new Uint8Array(N); if (s.o.nostop) for (let i = 0; i < N; i++) { const p = PT[i]; if (p >= 0 && p !== k && p !== s.goal[si]) m[i] = 1; } return m; });
    return s;
  }
  function clone(s) { return mk({ rule: s.rule, n: s.n, o: Object.assign({}, s.o), pts: s.pts.slice(), b: new Int8Array(s.b), turn: s.turn, ply: s.ply, mv: new Int16Array(s.mv), done: s.done ? Object.assign({}, s.done) : null }); }
  function toJSON(s) { return { rule: s.rule, n: s.n, o: s.o, pts: s.pts, b: Array.from(s.b), turn: s.turn, ply: s.ply, mv: Array.from(s.mv), done: s.done }; }
  function fromJSON(j) { return mk({ rule: j.rule, n: j.n, o: Object.assign(opts(j.rule), j.o || {}), pts: j.pts.slice(), b: Int8Array.from(j.b), turn: j.turn | 0, ply: j.ply | 0, mv: Int16Array.from(j.mv || new Array(j.n).fill(0)), done: j.done || null }); }
  const seatOf = v => v ? (v & 15) - 1 : -1;
  const isKing = v => (v & 16) !== 0;

  /* ---------- moves ---------- */
  // hops from cell i for a piece of seat `me` (king: k). visited: Uint8Array marks. Returns landing cells via cb(to, from).
  function hopTargets(s, i, king, cb) {
    const b = s.b, o = s.o;
    for (let d = 0; d < 6; d++) {
      const ray = RAY[i][d];
      if (king && o.king) {   // the king: a straight line of 1+ pieces, none of them the other side's king, then an empty hole
        let k = 0; while (k < ray.length && b[ray[k]]) { const v = b[ray[k]]; if (isKing(v)) { k = -1; break; } k++; }
        if (k > 0 && k < ray.length) cb(ray[k]);
        continue;
      }
      if (o.sj) {   // super jump: e empty holes, a piece, e empty holes, land
        let e = 0; while (e < ray.length && !b[ray[e]]) e++;
        if (e >= ray.length) continue; const p = ray[e];
        if (o.king && isKing(b[p])) continue;
        const land = 2 * e + 1; if (land >= ray.length) continue;
        let ok = !b[ray[land]]; for (let q = e + 1; ok && q < land; q++) if (b[ray[q]]) ok = false;
        if (ok) cb(ray[land]);
        continue;
      }
      if (ray.length < 2) continue;
      const p = ray[0]; if (!b[p] || b[ray[1]]) continue;
      if (o.king && isKing(b[p])) continue;   // nobody hops a king
      cb(ray[1]);
    }
  }
  // all legal moves of the seat to move (or `who`). Each destination once (the shortest hop chain).
  function moves(s, who) {
    const me = who === undefined ? s.turn : who, b = s.b, out = [], ban = s.ban[me], gs = s.gset[me], lock = s.o.lock;
    if (s.done) return out;
    for (let f = 0; f < N; f++) {
      const v = b[f]; if (!v || seatOf(v) !== me) continue;
      const king = isKing(v), inG = lock && gs[f];
      const okEnd = t => !ban[t] && !(inG && !gs[t]);
      // steps
      for (let d = 0; d < 6; d++) { const t = NB[f * 6 + d]; if (t >= 0 && !b[t] && okEnd(t)) out.push({ f, t, path: [f, t], j: 0 }); }
      // hop chains (BFS → shortest path to each landing)
      b[f] = 0;
      const prev = new Map(); prev.set(f, -1); const q = [f];
      for (let h = 0; h < q.length; h++) { const c = q[h]; hopTargets(s, c, king, t => { if (!prev.has(t) && !ban[t]) { prev.set(t, c); q.push(t); } }); }
      b[f] = v;
      for (let h = 1; h < q.length; h++) { const t = q[h]; if (!okEnd(t)) continue; const path = []; let c = t; while (c !== -1) { path.push(c); c = prev.get(c); } path.reverse(); out.push({ f, t, path, j: 1 }); }
      // swap (anti-spoiling 'swap'): with an opponent piece in my goal, from a neighbouring hole
      if (s.o.spoil === 'swap') for (let d = 0; d < 6; d++) { const t = NB[f * 6 + d]; if (t >= 0 && b[t] && seatOf(b[t]) !== me && gs[t] && !s.gset[seatOf(b[t])][t] && !(inG && !gs[t])) out.push({ f, t, path: [f, t], j: 0, sw: 1 }); }
    }
    return out;
  }
  function apply(s, m) {   // in place; returns an undo record
    const b = s.b, v = b[m.f], u = { m, v, w: b[m.t], turn: s.turn, done: s.done };
    if (m.sw) { b[m.f] = b[m.t]; b[m.t] = v; } else { b[m.f] = 0; b[m.t] = v; }
    s.mv[s.turn]++; s.ply++;
    s.done = judge(s);
    s.turn = (s.turn + 1) % s.n;
    return u;
  }
  function undo(s, u) { const b = s.b, m = u.m; if (m.sw) { b[m.f] = u.v; b[m.t] = u.w; } else { b[m.t] = 0; b[m.f] = u.v; } s.turn = u.turn; s.mv[s.turn]--; s.ply--; s.done = u.done; }
  function play(s, m) { const c = clone(s); apply(c, m); return c; }

  /* ---------- end of game ---------- */
  function finished(s, si) {   // seat si's goal counts as done
    const g = campOf(s.o, s.goal[si]), b = s.b; let own = 0;
    for (const i of g) { const v = b[i]; if (!v) return false; if (seatOf(v) === si) own++; else if (s.o.spoil === 'none') return false; }
    if (own === 0) return false;
    if (s.o.spoil !== 'none') {   // pieces of other seats count only while they are still on their own home holes (a parked piece)
      for (const i of g) { const v = b[i]; const o = seatOf(v); if (o !== si && !s.hset[o][i]) return false; }
    }
    return true;
  }
  function judge(s) {
    const me = s.turn;
    if (finished(s, me)) return { win: me, why: 'goal' };
    if (s.o.cap && s.mv[s.n - 1] >= s.o.cap && me === s.n - 1) {   // everybody made `cap` moves → least distance left
      const c = s.pts.map((_, si) => left(s, si)); let best = Math.min(...c); const w = c.map((v, i) => v === best ? i : -1).filter(i => i >= 0);
      return w.length === 1 ? { win: w[0], why: 'cap' } : { win: -1, draw: 1, why: 'cap' };
    }
    return null;
  }
  // distance left of seat si: rows still to go (0 when the goal is filled from the tip)
  function left(s, si) {
    const R = ROWS[s.goal[si]], L = LAT[s.goal[si]], b = s.b; let sum = 0, cnt = 0; const rs = [];
    for (let i = 0; i < N; i++) { const v = b[i]; if (v && seatOf(v) === si) { rs.push(R[i] + L[i]); cnt++; } }
    rs.sort((a, b) => a - b); const ideal = idealRows(s.o.pc);
    for (let k = 0; k < rs.length; k++) sum += Math.max(0, rs[k] - ideal[k]);
    return sum;
  }
  const IDEAL = {}; function idealRows(pc) { if (IDEAL[pc]) return IDEAL[pc]; const a = []; for (let r = 0; a.length < pc; r++) for (let k = 0; k <= r && a.length < pc; k++) a.push(r); return IDEAL[pc] = a; }
  function ranking(s) {   // seats in finishing order: the winner, then by distance left
    const w = s.done && s.done.win >= 0 ? s.done.win : -1;
    return s.pts.map((_, si) => si).sort((a, b) => (a === w ? -1 : b === w ? 1 : left(s, a) - left(s, b)));
  }

  /* ---------- evaluation ---------- */
  // cost of seat si (lower is better), in centi-rows
  function cost(s, si) {
    const g = s.goal[si], R = ROWS[g], L = LAT[g], b = s.b, gs = s.gset[si];
    let sum = 0, mx = 0, n = 0, inGoal = 0, holes = 0;
    for (let i = 0; i < N; i++) { const v = b[i]; if (!v || seatOf(v) !== si) continue; const r = R[i]; sum += r * 100 + L[i] * 140; if (r > mx) mx = r; n++; if (gs[i]) inGoal++; }
    // stragglers: a piece far behind the pack costs extra; holes left at the tip of the goal cost extra late
    const avg = sum / Math.max(1, n) / 100; if (mx > avg + 3) sum += (mx - avg - 3) * 60;
    if (inGoal >= n - 3) { const ga = APEX[g]; if (!b[ga] || seatOf(b[ga]) !== si) sum += 40; }
    return sum;
  }
  const WIN = 1e6;
  function evalFor(s, me) {
    if (s.done) return s.done.win === me ? WIN - s.ply : s.done.draw ? 0 : -WIN + s.ply;
    const c = s.pts.map((_, si) => cost(s, si)), mine = c[me]; let oth = Infinity; for (let si = 0; si < s.n; si++) if (si !== me && c[si] < oth) oth = c[si];
    return oth - mine;
  }

  /* ---------- Zobrist ---------- */
  let seed = 0x9e3779b9; const rnd32 = () => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; return seed >>>= 0; };
  const ZA = new Uint32Array(N * 40), ZB = new Uint32Array(N * 40), ZT = new Uint32Array(8); for (let i = 0; i < ZA.length; i++) { ZA[i] = rnd32(); ZB[i] = rnd32(); } for (let i = 0; i < 8; i++) ZT[i] = rnd32();
  function hash(s) { let a = ZT[s.turn], h = 0; for (let i = 0; i < N; i++) { const v = s.b[i]; if (v) { a ^= ZA[i * 40 + v]; h ^= ZB[i * 40 + v]; } } return [a >>> 0, h >>> 0]; }

  /* ---------- move ordering helpers ---------- */
  function gain(s, m, si) { const R = ROWS[s.goal[si]], L = LAT[s.goal[si]]; return (R[m.f] - R[m.t]) * 100 + (L[m.f] - L[m.t]) * 140; }

  /* ---------- race solver (exact minimum moves for one seat, other pieces fixed) ---------- */
  // used once the armies no longer touch (2 players) and for the puzzles. Returns the minimum number of moves for seat si
  // to finish, or -1 if not found within the budget. IDA*: h = pieces still outside the goal (each needs a move).
  function outside(s, si) { const gs = s.gset[si]; let n = 0; for (let i = 0; i < N; i++) { const v = s.b[i]; if (v && seatOf(v) === si && !gs[i]) n++; } return n; }
  function goalFilled(s, si, target) {
    if (target) { for (const i of target) { const v = s.b[i]; if (!v || seatOf(v) !== si) return false; } return true; }
    return finished(s, si);
  }
  function solveRace(s0, si, opt = {}) {
    const s = clone(s0); s.done = null; s.turn = si; const maxD = opt.max || 14, budget = opt.budget || 400000, target = opt.target || null;
    const tgtSet = target ? (() => { const m = new Uint8Array(N); target.forEach(i => m[i] = 1); return m; })() : s.gset[si];
    const hOf = () => { let n = 0; for (let i = 0; i < N; i++) { const v = s.b[i]; if (v && seatOf(v) === si && !tgtSet[i]) n++; } if (target) { let e = 0; for (const i of target) if (!s.b[i] || seatOf(s.b[i]) !== si) e++; return Math.max(n, e ? 1 : 0, Math.min(e, n)); } return n; };
    let nodes = 0, pathOut = null; const seen = new Map();
    const done = () => goalFilled(s, si, target);
    const mvList = () => { const ms = moves(s, si); const R = ROWS[s.goal[si]]; ms.sort((a, b) => (R[a.f] - R[a.t]) - (R[b.f] - R[b.t]) > 0 ? -1 : 1); return ms; };
    function dfs(g, bound, path) {
      if (done()) { pathOut = path.slice(); return true; }
      const h = hOf(); if (g + h > bound) return false;
      if (++nodes > budget) return null;
      const k = hash(s)[0] ^ hash(s)[1] * 3; const pv = seen.get(k); if (pv !== undefined && pv <= g) return false; seen.set(k, g);
      const ms = mvList();
      for (const m of ms) {
        if (g + 1 + 0 > bound) break;
        const b = s.b, v = b[m.f], w = b[m.t]; if (m.sw) { b[m.f] = w; b[m.t] = v; } else { b[m.f] = 0; b[m.t] = v; }
        path.push(m); const r = dfs(g + 1, bound, path); path.pop();
        if (m.sw) { b[m.f] = v; b[m.t] = w; } else { b[m.t] = 0; b[m.f] = v; }
        if (r === true) return true; if (r === null) return null;
      }
      return false;
    }
    for (let bound = hOf(); bound <= maxD; bound++) {
      seen.clear(); const r = dfs(0, bound, []);
      if (r === true) return { n: pathOut.length, line: pathOut, nodes };
      if (r === null) return { n: -1, nodes };
    }
    return { n: -1, nodes };
  }
  // separated: (2 players) no piece of either side can ever interact again — every piece of A is past every piece of B
  function separated(s) {
    if (s.n !== 2) return false; const R0 = ROWS[s.goal[0]];
    let far0 = -1, near1 = 99; for (let i = 0; i < N; i++) { const v = s.b[i]; if (!v) continue; const r = R0[i]; if (seatOf(v) === 0) far0 = Math.max(far0, r); else near1 = Math.min(near1, r); }
    return far0 + 2 < near1;
  }


  /* ---------- exact puzzle solver (breadth-first over the positions of one seat's pieces; the other pieces stay put) ---------- */
  // target: array of holes; done when every piece of the seat stands on one of them (null → its goal counts as done). Returns { n, line } (n −1: none ≤ maxD).
  function solveExact(s0, si, target, maxD = 8, cap = 600000) {
    const s = clone(s0); s.done = null; const tg = target && target.length ? target : null;
    const own = () => { const a = []; for (let i = 0; i < N; i++) if (s.b[i] && seatOf(s.b[i]) === si) a.push(i); return a; };
    const inT = new Uint8Array(N); if (tg) tg.forEach(i => inT[i] = 1);
    const ok = () => { if (!tg) return finished(s, si); for (let i = 0; i < N; i++) if (s.b[i] && seatOf(s.b[i]) === si && !inT[i]) return false; return true; };
    if (ok()) return { n: 0, line: [] };
    const start = own(), vals = start.map(i => s.b[i]); const base = new Int8Array(s.b); start.forEach(i => base[i] = 0);
    const key = a => a.slice().sort((x, y) => x - y).join(',');
    const seen = new Map(); seen.set(key(start), null); let frontier = [start], nodes = 0;
    const setPos = a => { s.b.set(base); a.forEach((i, k) => s.b[i] = vals[k]); };
    for (let d = 1; d <= maxD; d++) {
      const nx = [];
      for (const a of frontier) {
        setPos(a); const ms = moves(s, si);
        for (const m of ms) {
          const k = a.indexOf(m.f); const b2 = a.slice(); b2[k] = m.t; const kk = key(b2);
          if (seen.has(kk)) continue; seen.set(kk, { p: key(a), m, a: b2, pa: a }); if (++nodes > cap) return { n: -1, nodes };
          setPos(b2); if (ok()) { const line = []; let c = kk; while (seen.get(c)) { const e = seen.get(c); line.push(e.m); c = e.p; } line.reverse(); return { n: d, line, nodes }; }
          setPos(a); nx.push(b2);
        }
      }
      frontier = nx; if (!frontier.length) break;
    }
    return { n: -1, nodes };
  }

  /* ---------- search ---------- */
  const LV_MAX = 20;
  // level → { k: 'rand'|'greedy'|'search', ms: think time, d: max depth, noise: centi-rows of random noise, rnd: share of random moves }
  const LEVELS = [null,
    { k: 'greedy', rnd: .55, noise: 260 }, { k: 'greedy', rnd: .35, noise: 200 }, { k: 'greedy', rnd: .22, noise: 160 }, { k: 'greedy', rnd: .12, noise: 120 },
    { k: 'greedy', rnd: .06, noise: 80 }, { k: 'search', d: 2, ms: 60, noise: 70 }, { k: 'search', d: 2, ms: 80, noise: 45 }, { k: 'search', d: 3, ms: 120, noise: 35 },
    { k: 'search', d: 3, ms: 160, noise: 22 }, { k: 'search', d: 4, ms: 220, noise: 20 }, { k: 'search', d: 4, ms: 300, noise: 14 }, { k: 'search', d: 4, ms: 380, noise: 9 },
    { k: 'search', d: 4, ms: 480, noise: 4 }, { k: 'search', d: 5, ms: 600, noise: 2 }, { k: 'search', d: 5, ms: 700, noise: 0, race: 1 }, { k: 'search', d: 6, ms: 900, noise: 0, race: 1 },
    { k: 'search', d: 6, ms: 1100, noise: 0, race: 1 }, { k: 'search', d: 7, ms: 1500, noise: 0, race: 1 }, { k: 'search', d: 7, ms: 2200, noise: 0, race: 1 }, { k: 'search', d: 8, ms: 3200, noise: 0, race: 1 }];
  try { if (typeof process !== 'undefined' && process.env && process.env.DM_LV) { const o = JSON.parse(process.env.DM_LV); for (const k in o) LEVELS[k] = Object.assign({}, LEVELS[k], o[k]); } } catch (e) {}   // (tools: try other level settings)
  let RNG = Math.random; function setRng(f) { RNG = f || Math.random; }
  // candidate filter for search: all moves at the root, at inner nodes drop the worst backward moves when there are many
  function ordered(s, me, ttm) {
    const ms = moves(s, me);
    for (const m of ms) { m._o = gain(s, m, me) + (m.j ? 30 : 0); if (ttm && m.f === ttm.f && m.t === ttm.t) m._o += 1e7; }
    ms.sort((a, b) => b._o - a._o); return ms;
  }
  function think(s0, level = 10, opt = {}) {
    const L = LEVELS[Math.max(1, Math.min(LV_MAX, level | 0))], s = clone(s0), me = s.turn;
    const all = moves(s, me); if (!all.length) return null;
    if (all.length === 1) return { m: all[0], v: 0, d: 0 };
    const rng = opt.rng || RNG;
    if (L.k === 'greedy') {
      if (rng() < L.rnd) { const fw = all.filter(m => gain(s, m, me) >= 0); const pool = fw.length ? fw : all; return { m: pool[Math.floor(rng() * pool.length)], v: 0, d: 0 }; }
      let best = null, bv = -Infinity; for (const m of all) { const u = apply(s, m); const v = evalFor(s, me) + (rng() - .5) * 2 * L.noise; undo(s, u); if (v > bv) { bv = v; best = m; } } return { m: best, v: bv, d: 1 };
    }
    // race solver at the top levels: when the armies have passed each other, play the exact shortest finish
    if (L.race && s.n === 2 && separated(s)) {
      const r = solveRace(s, me, { max: 30, budget: 250000 });
      if (r.n > 0) return { m: r.line[0], v: 0, d: r.n, race: r.n };
    }
    const deadline = Date.now() + (opt.ms || L.ms), maxD = opt.d || L.d;
    const fast = s.n === 2 && !s.o.king && !s.o.sj && s.o.spoil !== 'swap' && !s.o.lock && !s.o.nostop && !(typeof process !== 'undefined' && process.env && process.env.DM_SLOW);
    const res = s.n === 2 ? (fast ? searchFast(s, me, maxD, deadline, L.noise, rng) : searchAB(s, me, maxD, deadline, L.noise, rng)) : searchBRS(s, me, maxD, deadline, L.noise, rng);
    return res;
  }
  // the side to move at a leaf will take its best move next: count most of it (a one-ply quiescence for a race — the
  // horizon otherwise hides a long hop that is ready to go). QK 0 switches it off (DM_Q env in Node).
  let QK = .7; try { if (typeof process !== 'undefined' && process.env && process.env.DM_Q) QK = +process.env.DM_Q; } catch (e) {}
  function bestGain(s, who) { const ms = moves(s, who); let b = 0; for (const m of ms) { const g = gain(s, m, who); if (g > b) b = g; } return b; }
  function searchAB(s, me, maxD, deadline, noise, rng) {
    const TT = new Map(); let nodes = 0, stop = false; const hist = new Int32Array(N * N);
    function neg(d, a, b, who, ply) {
      if ((++nodes & 1023) === 0 && Date.now() > deadline) stop = true;
      if (stop) return 0;
      if (s.done) return evalFor(s, who);
      if (d === 0) return evalFor(s, who) + (QK ? QK * bestGain(s, who) : 0);
      const [k1, k2] = hash(s), key = k1 * 4096 + (k2 & 4095), e = TT.get(key);
      let ttm = null; if (e && e.k2 === k2) { if (e.d >= d) { if (e.f === 0) return e.v; if (e.f === 1 && e.v >= b) return e.v; if (e.f === 2 && e.v <= a) return e.v; } ttm = e.m; }
      const ms = ordered(s, who, ttm); for (const m of ms) m._o += hist[m.f * N + m.t]; ms.sort((x, y) => y._o - x._o);
      const lim = d >= 3 ? Math.min(ms.length, 28) : ms.length;   // deep nodes: the 28 most promising moves (progress first)
      let best = -Infinity, bm = null; const a0 = a; const nx = (who + 1) % s.n;
      for (let i = 0; i < lim; i++) {
        const m = ms[i], u = apply(s, m); const v = -neg(d - 1, -b, -a, nx, ply + 1); undo(s, u);
        if (stop) return 0;
        if (v > best) { best = v; bm = m; } if (v > a) a = v; if (a >= b) { hist[m.f * N + m.t] += d * d; break; }
      }
      TT.set(key, { k2, d, v: best, f: best <= a0 ? 2 : best >= b ? 1 : 0, m: bm });
      return best;
    }
    let best = null, bestV = 0, done = 0; const root = ordered(s, me, null);
    for (let d = 1; d <= maxD; d++) {
      let a = -Infinity, bm = null, bv = -Infinity; const scored = [];
      if (best) { const i = root.findIndex(m => m.f === best.f && m.t === best.t); if (i > 0) root.unshift(root.splice(i, 1)[0]); }
      for (const m of root) {
        // (the window keeps every move within 2×noise of the best exact, so the noise picks among true values)
        const u = apply(s, m); const v0 = -neg(d - 1, -Infinity, -(a - 2 * noise), (me + 1) % s.n, 1); undo(s, u);
        if (stop) break; const v = noise ? v0 + (rng() - .5) * 2 * noise : v0;
        scored.push([m, v]); if (v > bv) { bv = v; bm = m; } if (v0 > a) a = v0;
      }
      if (stop && !bm) break;
      if (bm) { best = bm; bestV = bv; done = d; }
      if (stop || Date.now() > deadline || Math.abs(bv) > WIN / 2) break;
    }
    return { m: best || root[0], v: bestV, d: done, nodes };
  }

  /* ---------- the fast 2-player search (2026-11-30): standard hops only (no king / super jump / swap / lock / nostop) ----------
     Moves are ints (f | t << 7 | hop << 14), the board keeps a piece list per seat and an incremental Zobrist key, the
     transposition table is typed arrays, late moves are reduced. About 10× the nodes of searchAB, so the top levels read deeper. */
  const TTN = 1 << 20, TTM = TTN - 1, TK = new Uint32Array(TTN), TV = new Int32Array(TTN), TD = new Int8Array(TTN), TF = new Int8Array(TTN), TMV = new Int32Array(TTN);
  const SEEN = new Uint32Array(N), QB = new Int16Array(N); let STAMP = 1;
  const MVB = []; for (let i = 0; i < 64; i++) MVB.push(new Int32Array(1024));
  const SCB = []; for (let i = 0; i < 64; i++) SCB.push(new Int32Array(1024));
  function searchFast(s0, me, maxD, deadline, noise, rng) {
    const b = new Int8Array(s0.b), n = 2, gl = s0.goal, O = s0.o;
    const pl = [[], []], at = new Int8Array(N).fill(-1);
    for (let i = 0; i < N; i++) if (b[i]) { const si = seatOf(b[i]); at[i] = pl[si].length; pl[si].push(i); }
    const P = pl.map(a => Int16Array.from(a)), R = [ROWS[gl[0]], ROWS[gl[1]]], LT = [LAT[gl[0]], LAT[gl[1]]], GS = [s0.gset[0], s0.gset[1]], AP = [APEX[gl[0]], APEX[gl[1]]];
    const camp = [campOf(O, gl[0]), campOf(O, gl[1])], home = [s0.hset[0], s0.hset[1]];
    let h1 = 0, h2 = 0; for (let i = 0; i < N; i++) if (b[i]) { h1 ^= ZA[i * 40 + b[i]]; h2 ^= ZB[i * 40 + b[i]]; }
    const hist = new Int32Array(N * 128); let nodes = 0, stop = false;
    function gen(si, out) {   // → count
      let k = 0; const ps = P[si];
      for (let a = 0; a < ps.length; a++) {
        const f = ps[a];
        for (let d = 0; d < 6; d++) { const t = NB[f * 6 + d]; if (t >= 0 && !b[t]) out[k++] = f | t << 7; }
        const v = b[f]; b[f] = 0; STAMP++; SEEN[f] = STAMP; QB[0] = f; let qn = 1;
        for (let h = 0; h < qn; h++) { const c = QB[h]; for (let d = 0; d < 6; d++) { const m = NB[c * 6 + d]; if (m < 0 || !b[m]) continue; const t = NB[m * 6 + d]; if (t < 0 || b[t] || SEEN[t] === STAMP) continue; SEEN[t] = STAMP; QB[qn++] = t; out[k++] = f | t << 7 | 1 << 14; } }
        b[f] = v;
      }
      return k;
    }
    function mk(si, f, t) { const v = b[f]; b[f] = 0; b[t] = v; const k = at[f]; P[si][k] = t; at[t] = k; at[f] = -1; h1 ^= ZA[f * 40 + v] ^ ZA[t * 40 + v]; h2 ^= ZB[f * 40 + v] ^ ZB[t * 40 + v]; }
    function cst(si) {
      const r = R[si], l = LT[si], g = GS[si], ps = P[si]; let sum = 0, mx = 0, inG = 0;
      for (let a = 0; a < ps.length; a++) { const c = ps[a], q = r[c]; sum += q * 100 + l[c] * 140; if (q > mx) mx = q; if (g[c]) inG++; }
      const avg = sum / ps.length / 100; if (mx > avg + 3) sum += (mx - avg - 3) * 60;
      if (inG >= ps.length - 3) { const ga = AP[si]; if (!b[ga] || seatOf(b[ga]) !== si) sum += 40; }
      return sum;
    }
    function fin(si) {   // the goal holes filled (fill rule: others only on their own home), one of them ours
      const g = camp[si]; let own = 0;
      for (let a = 0; a < g.length; a++) { const v = b[g[a]]; if (!v) return false; const o = seatOf(v); if (o === si) own++; else if (O.spoil === 'none' || !home[o][g[a]]) return false; }
      return own > 0;
    }
    function bestGain(si, buf) { const k = gen(si, buf), r = R[si], l = LT[si]; let g = 0; for (let i = 0; i < k; i++) { const m = buf[i], f = m & 127, t = m >> 7 & 127, v = (r[f] - r[t]) * 100 + (l[f] - l[t]) * 140; if (v > g) g = v; } return g; }
    function neg(d, a, bt, who, ply) {
      if ((++nodes & 2047) === 0 && Date.now() > deadline) stop = true;
      if (stop) return 0;
      const op = 1 - who;
      if (fin(op)) return -(WIN - ply);   // the one who just moved finished
      if (d <= 0) return cst(op) - cst(who) + (QK ? QK * bestGain(who, MVB[ply]) : 0);
      const ix = (h1 ^ (who ? 0x9e3779b9 : 0)) & TTM, key = h2 ^ (who ? 0x85ebca6b : 0);
      let ttm = 0; if (TK[ix] === key) { if (TD[ix] >= d) { const v = TV[ix], f = TF[ix]; if (f === 0 || (f === 1 && v >= bt) || (f === 2 && v <= a)) return v; } ttm = TMV[ix]; }
      const mv = MVB[ply], sc = SCB[ply], k = gen(who, mv), r = R[who], l = LT[who];
      for (let i = 0; i < k; i++) { const m = mv[i], f = m & 127, t = m >> 7 & 127; sc[i] = m === ttm ? 1e9 : (r[f] - r[t]) * 100 + (l[f] - l[t]) * 140 + (m >> 14 ? 30 : 0) + hist[f * 128 + t]; }
      let best = -Infinity, bm = 0; const a0 = a, lim = d >= 3 ? Math.min(k, 40) : k;
      for (let i = 0; i < lim; i++) {
        let bi = i; for (let j = i + 1; j < k; j++) if (sc[j] > sc[bi]) bi = j;
        if (bi !== i) { const tm = mv[i]; mv[i] = mv[bi]; mv[bi] = tm; const ts = sc[i]; sc[i] = sc[bi]; sc[bi] = ts; }
        const m = mv[i], f = m & 127, t = m >> 7 & 127; mk(who, f, t);
        let v;
        if (i >= 6 && d >= 3 && sc[i] <= 100) { v = -neg(d - 2, -a - 1, -a, op, ply + 1); if (v > a && !stop) v = -neg(d - 1, -bt, -a, op, ply + 1); }   // late, slow moves: a reduced look first
        else v = -neg(d - 1, -bt, -a, op, ply + 1);
        mk(who, t, f);
        if (stop) return 0;
        if (v > best) { best = v; bm = m; } if (v > a) a = v; if (a >= bt) { hist[f * 128 + t] += d * d; break; }
      }
      if (best === -Infinity) best = cst(op) - cst(who);
      TK[ix] = key; TV[ix] = best; TD[ix] = d; TF[ix] = best <= a0 ? 2 : best >= bt ? 1 : 0; TMV[ix] = bm;
      return best;
    }
    // the root: the full move objects (paths for the animation)
    const s = clone(s0), root = moves(s, me).map(m => ({ m, c: m.f | m.t << 7 | (m.j ? 1 << 14 : 0), g: gain(s, m, me) })).sort((x, y) => y.g - x.g);
    let best = root[0].m, bestV = 0, done = 0;
    for (let d = 1; d <= maxD; d++) {
      let a = -Infinity, bm = null, bv = -Infinity;
      for (const o of root) {
        const f = o.m.f, t = o.m.t; mk(me, f, t);
        const v0 = fin(me) ? WIN : -neg(d - 1, -Infinity, -(a - 2 * noise), 1 - me, 1);
        mk(me, t, f); if (stop) break;
        const v = noise ? v0 + (rng() - .5) * 2 * noise : v0; o.v = v0;
        if (v > bv) { bv = v; bm = o.m; } if (v0 > a) a = v0;
      }
      if (stop && !bm) break;
      if (bm && (!stop || d > 1)) { best = bm; bestV = bv; done = d; }
      root.sort((x, y) => (y.m === bm) - (x.m === bm) || (y.v || -1e9) - (x.v || -1e9));
      if (stop || Date.now() > deadline || Math.abs(bv) > WIN / 2) break;
    }
    return { m: best, v: bestV, d: done, nodes };
  }
  // Best-Reply Search: MAX = me; a MIN layer = the single best reply among all opponents' moves (others pass)
  function searchBRS(s, me, maxD, deadline, noise, rng) {
    let nodes = 0, stop = false; const K = 7;
    function oppMoves() {   // each opponent's K best-progress moves
      const out = []; for (let o = 0; o < s.n; o++) { if (o === me) continue; const ms = moves(s, o); for (const m of ms) m._o = gain(s, m, o); ms.sort((a, b) => b._o - a._o); for (let i = 0; i < Math.min(K, ms.length); i++) { ms[i]._w = o; out.push(ms[i]); } } return out;
    }
    function rec(d, a, b, max) {
      if ((++nodes & 511) === 0 && Date.now() > deadline) stop = true;
      if (stop) return 0;
      if (s.done || d === 0) return evalFor(s, me);
      if (max) {
        const ms = ordered(s, me, null), lim = Math.min(ms.length, d >= 2 ? 18 : ms.length); let best = -Infinity;
        for (let i = 0; i < lim; i++) { const m = ms[i]; const t0 = s.turn; s.turn = me; const u = apply(s, m); const v = rec(d - 1, a, b, false); undo(s, u); s.turn = t0; if (stop) return 0; if (v > best) best = v; if (v > a) a = v; if (a >= b) break; }
        return best;
      }
      const ms = oppMoves(); let best = Infinity;
      for (const m of ms) { const t0 = s.turn; s.turn = m._w; const u = apply(s, m); const v = rec(d - 1, a, b, true); undo(s, u); s.turn = t0; if (stop) return 0; if (v < best) best = v; if (v < b) b = v; if (a >= b) break; }
      return best === Infinity ? evalFor(s, me) : best;
    }
    const root = ordered(s, me, null); let best = root[0], bestV = 0, done = 0;
    for (let d = 1; d <= maxD; d += 2) {   // full rounds: my move + the best reply
      let bm = null, bv = -Infinity, a = -Infinity;
      for (const m of root) { const t0 = s.turn; const u = apply(s, m); const v0 = rec(d - 1, a - 2 * noise, Infinity, false); undo(s, u); s.turn = t0; if (stop) break; const v = noise ? v0 + (rng() - .5) * 2 * noise : v0; if (v > bv) { bv = v; bm = m; } if (v0 > a) a = v0; }
      if (stop && !bm) break; if (bm) { best = bm; bestV = bv; done = d; const i = root.indexOf(bm); if (i > 0) root.unshift(root.splice(i, 1)[0]); }
      if (stop || Date.now() > deadline) break;
    }
    return { m: best, v: bestV, d: done, nodes };
  }
  // win estimate for seat si (0..1) from the distance race: logistic on the cost lead, per move left
  function winProb(s, si) {
    if (s.done) return s.done.win === si ? 1 : s.done.draw ? .5 : 0;
    const c = s.pts.map((_, k) => cost(s, k)); const mine = c[si]; let p = 1, tot = 0; const e = c.map(v => Math.exp(-(v - mine) / 260));
    for (const v of e) tot += v; return 1 / tot;
  }
  // rank all moves for the coach / hints: [{ m, v }] best first (search at a fixed short time)
  function rank(s0, ms = 300) {
    const s = clone(s0), me = s.turn, all = moves(s, me), out = [];
    const per = Math.max(15, ms / Math.max(1, Math.min(all.length, 12)));
    const pre = all.map(m => { const u = apply(s, m); const v = evalFor(s, me); undo(s, u); return { m, v }; }).sort((a, b) => b.v - a.v);
    for (let i = 0; i < pre.length; i++) {
      if (i < 12) { const c = play(s, pre[i].m); const r = c.done ? { v: evalFor(c, me) } : (c.n === 2 ? (() => { const t = searchAB(c, c.turn, 3, Date.now() + per, 0, Math.random); return { v: -t.v }; })() : { v: pre[i].v }); out.push({ m: pre[i].m, v: r.v }); }
      else out.push(pre[i]);
    }
    return out.sort((a, b) => b.v - a.v);
  }
  const moveKey = m => m.f + '-' + m.t;

  const API = {
    N, CELLS, NB, RAY, PT, APEX, CAMP10, CAMP15, ROWS, LAT, SEATS, RULES, RULE_ORDER, HOUSE, DEF_CAP, LV_MAX, LEVELS,
    opp, opts, newGame, clone, toJSON, fromJSON, moves, apply, undo, play, judge, finished, left, ranking, cost, evalFor, winProb,
    think, rank, solveRace, solveExact, separated, outside, hash, gain, seatOf, isKing, campOf, setRng, moveKey,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.DiamondEngine = API;
})(typeof self !== 'undefined' ? self : this);
