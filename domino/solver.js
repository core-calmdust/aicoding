/* ドミノ — the exact solver for open hands (domino/solver.js): 詰めドミノ, lessons, the tests. No DOM; require()-able.
   All hands are known and nobody draws (the boneyard is empty or not used). Teams: my side = the team of seat `me`.
   Goals:
     out    my side plays its last tile (goes out) within `par` of my side's turns (passes count as turns)
     win    my side wins the hand (goes out, or the fewer pips when blocked) within the hand
     score  my side scores at least `x` points (All Fives) in its next `par` turns — the value is the points my side can make
   DominoSolver.value(G, goal) → for out / win: 1 (reached against every defence) or 0; for score: the most points
   DominoSolver.moves(G, goal) → [{ m, v }] for the player to move (my side: the best first; their side: their best replies)
   The other side defends: out / win — prevents it as long as possible (the longest resistance, then the fewest of my good
   replies); score — gives the fewest points. Partners on my side help. */
(function (root) {
  'use strict';
  const E = root.DominoEngine || (typeof require !== 'undefined' ? require('./engine.js') : null);
  function key(G) {
    const e = E.ends(G).map(x => x.v + (x.dbl ? 'd' : '') + (x.empty ? 'e' : '') + (x.root ? 'r' : '') + x.k).join(',');
    return G.hands.map(h => h.slice().sort((a, b) => a - b).join('.')).join('|') + '#' + e + '#' + G.turn + '#' + G.passes + '#' + (G.spin ? 1 : 0) + (E.spinOpen(G) ? 1 : 0) + '#' + (G.root ? G.root.id : -1);
  }
  const child = (G, m) => { const W = E.clone(G); W.log = []; W.hands = W.hands.map(h => h.slice()); E.apply(W, m); return W; };
  // the moves of a seat, symmetric duplicates removed (the same tile on two ends that lead to the same ends)
  function moves(G) {
    const L = E.legal(G); if (L.length <= 1) return L;
    const seen = new Set(), out = [];
    for (const m of L) { if (m.t !== 'play') { out.push(m); continue; } const W = child(G, m); const k = m.id + '@' + E.ends(W).map(x => x.v + (x.dbl ? 'd' : '') + (x.empty ? 'e' : '')).sort().join(','); if (seen.has(k)) continue; seen.add(k); out.push(m); }
    return out;
  }
  /* out / win: the number of my side's turns needed (Infinity: cannot be forced), minimax */
  function need(G, goal, me, memo, budget) {
    const T = G.teams[me];
    if (G.over) { const r = G.res; if (goal === 'out') return r.out >= 0 && G.teams[r.out] === T ? 0 : Infinity; return r.win === T ? 0 : Infinity; }
    if (budget <= 0) return Infinity;
    const k = key(G) + '/' + budget; if (memo.has(k)) return memo.get(k);
    const mine = G.teams[G.turn] === T, L = moves(G);
    let best = mine ? Infinity : -1;
    for (const m of L) {
      const W = child(G, m), v = need(W, goal, me, memo, budget - (mine ? 1 : 0)) + (mine ? 1 : 0);
      if (mine) { if (v < best) best = v; } else { if (v > best) best = v; if (best === Infinity) break; }
    }
    if (!mine && best < 0) best = Infinity;
    memo.set(k, best); return best;
  }
  /* score: the most points my side can make in its next `left` turns */
  function pts(G, me, memo, left) {
    const T = G.teams[me];
    if (G.over || left <= 0) return 0;
    const k = key(G) + '/' + left; if (memo.has(k)) return memo.get(k);
    const mine = G.teams[G.turn] === T, L = moves(G);
    let best = mine ? -1 : Infinity;
    for (const m of L) {
      const p0 = G.pts[T], W = child(G, m), got = W.pts[T] - p0, v = got + pts(W, me, memo, left - (mine ? 1 : 0));
      if (mine) { if (v > best) best = v; } else if (v < best) best = v;
    }
    if (best < 0 || best === Infinity) best = 0;
    memo.set(k, best); return best;
  }
  function value(G, goal, me) { me = me || 0; const memo = new Map(); if (goal.type === 'score') return pts(G, me, memo, goal.par); const n = need(G, goal.type, me, memo, goal.par); return n <= goal.par ? 1 : 0; }
  // every move of the player to move with its value (my side: does it still reach the goal within what is left; their side:
  // how long they hold it off / how few points they give)
  function rank(G, goal, me) {
    me = me || 0; const T = G.teams[me], mine = G.teams[G.turn] === T, memo = new Map(), out = [];
    for (const m of moves(G)) {
      const W = child(G, m);
      if (goal.type === 'score') { const got = W.pts[T] - G.pts[T]; out.push({ m, v: got + pts(W, me, memo, goal.par - (mine ? 1 : 0)) }); }
      else { const n = need(W, goal.type, me, memo, goal.par - (mine ? 1 : 0)) + (mine ? 1 : 0); out.push({ m, v: n, ok: n <= goal.par }); }
    }
    if (goal.type === 'score') out.sort((a, b) => mine ? b.v - a.v : a.v - b.v);
    else out.sort((a, b) => mine ? a.v - b.v : b.v - a.v);
    return out;
  }
  /* diff: the hand's final score difference for my side (my side's points − the others'), both sides playing their best —
     the lessons' answers (open hands, nobody draws) */
  function diff(G, me, memo) {
    const T = G.teams[me];
    const val = W => { let m = 0, o = 0; W.pts.forEach((x, i) => { if (i === T) m += x; else o += x; }); return m - o; };
    if (G.over) return val(G);
    const k = key(G) + '/d' + G.pts.join(','); if (memo.has(k)) return memo.get(k);
    const mine = G.teams[G.turn] === T; let best = mine ? -1e9 : 1e9;
    for (const m of moves(G)) { const v = diff(child(G, m), me, memo); if (mine ? v > best : v < best) best = v; }
    memo.set(k, best); return best;
  }
  function rankDiff(G, me) { me = me || 0; const memo = new Map(), mine = G.teams[G.turn] === G.teams[me]; return moves(G).map(m => ({ m, v: diff(child(G, m), me, memo) })).sort((a, b) => mine ? b.v - a.v : a.v - b.v); }
  const api = { key, moves, need, pts, value, rank, child, diff, rankDiff };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.DominoSolver = api;
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
