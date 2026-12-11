/* ドミノ — メキシカン・トレイン (Mexican Train) engine: rules, legal moves, play, scoring. No DOM; Node (require) and the
   browser (window.MexTrain). Rules after pagat.com "Mexican Train" (and Wikipedia), with the choices written in
   claude/domino-spec.md:
   · a double-twelve set (91 tiles, 0–12). 2–8 players. Deal: 2–4 players 15 each · 5–6 12 · 7–8 10; the rest is the boneyard.
   · 13 rounds, the engine (the double in the station) 12-12, 11-11 … 0-0. The engine is taken out before the deal (pagat's
     "placed face up before shuffling"); the first player rotates each round (the first round by lot).
   · each player has a train from the station; the Mexican train (one more, open to all) is started by anyone with a tile that
     matches the engine. One tile a turn from the start (pagat's variant "tiles played one at a time"); the first round of turns
     has no special rule.
   · a turn: play one tile on your own train, on a train with a marker, or on the Mexican train. Nothing fits: draw one; if it
     fits, play it; if not (or the boneyard is empty), pass and put your marker on your own train (open to everybody). Playing on
     your own train takes your marker off.
   · doubles: a double must be covered. After playing one, the same player plays again — and that next tile must go on the
     double (no other train until it is covered). If the player cannot (after drawing one), they pass and put their marker out;
     the duty goes on to the next player, who must cover it first (draw one, pass with a marker), and so on.
   · going out (no tiles left — also with a double) ends the round at once. A blocked round (everyone passes in a row with the
     boneyard empty) ends too. Everyone scores the pips left in their hand (0-0 counts 0); the lowest total after the rounds wins.
   Tile ids: 0..90, TILES[id] = [a, b] with a ≤ b (a 0..12, b a..12). Train k: 0..n-1 the players', n the Mexican train.
   Hand state G: { n, eng, hands, bone, trains: [{ tiles: [{ id, o, x }], end, mark, own }], turn, open: train | -1,
   again: bool (the player owes a tile after their double), drew: id | -1 (drawn this turn), passes, over, res, log } */
(function (root) {
  'use strict';
  const N = 13, TILES = [], TID = {};
  for (let a = 0; a < N; a++) for (let b = a; b < N; b++) { TID[a * 16 + b] = TILES.length; TILES.push([a, b]); }
  const tid = (a, b) => a <= b ? TID[a * 16 + b] : TID[b * 16 + a];
  const pipsOf = id => TILES[id][0] + TILES[id][1];
  const isDbl = id => TILES[id][0] === TILES[id][1];
  const has = (id, v) => TILES[id][0] === v || TILES[id][1] === v;
  const other = (id, v) => TILES[id][0] === v ? TILES[id][1] : TILES[id][0];
  const tmask = id => (1 << TILES[id][0]) | (1 << TILES[id][1]);
  const DEAL = { 2: 15, 3: 15, 4: 15, 5: 12, 6: 12, 7: 10, 8: 10 };
  const ROUNDS = { full: [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], half: [12, 10, 8, 6, 4, 2, 0], short: [12, 9, 6, 3] };

  function rng(seed) { let s = (seed >>> 0) || 0x9e3779b9; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function shuffle(a, rnd) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* a session: n players, the rounds (engines), the totals */
  function newMatch(o) {
    o = o || {};
    const n = Math.max(2, Math.min(8, +o.players || 4)), rounds = (ROUNDS[o.length] || ROUNDS.full).slice();
    return { mex: true, n, rounds, length: ROUNDS[o.length] ? o.length : 'full', ri: -1, score: Array(n).fill(0), first: -1, G: null, over: false, winner: -1, hist: [] };
  }
  // the next round. fix: { hands, bone, first } a fixed deal (lessons, puzzles, tests)
  function newHand(M, rnd, fix) {
    rnd = rnd || Math.random; M.ri++;
    const n = M.n, eng = M.rounds[M.ri], engId = tid(eng, eng);
    let hands, bone;
    if (fix && fix.hands) { hands = fix.hands.map(h => h.slice()); bone = (fix.bone || []).slice(); }
    else { const all = shuffle(TILES.map((_, i) => i).filter(i => i !== engId), rnd), d = DEAL[n]; hands = []; for (let s = 0; s < n; s++) hands.push(all.splice(0, d)); bone = all; }
    const first = fix && fix.first != null ? fix.first : M.first < 0 ? Math.floor(rnd() * n) : (M.first + 1) % n;
    M.first = first;
    const trains = []; for (let k = 0; k <= n; k++) trains.push({ tiles: [], end: eng, mark: k === n, own: k < n ? k : -1 });
    const G = { mex: true, n, eng, engId, hands, bone, trains, turn: first, open: -1, again: false, drew: -1, passes: 0, over: false, res: null, log: [], round: M.ri + 1, rounds: M.rounds.length, settled: false };
    M.G = G; return G;
  }
  // the trains a player may play on (ignoring a double to cover): own, marked, the Mexican train
  function trainsFor(G, s) { const out = []; for (let k = 0; k <= G.n; k++) { const T = G.trains[k]; if (k === s || k === G.n || T.mark) out.push(k); } return out; }
  // the numbers a player could play on now (a mask over 0..12): the open double's end, or the ends of the trains they may use
  function endsMask(G, s) { if (G.open >= 0) return 1 << G.trains[G.open].end; let m = 0; for (const k of trainsFor(G, s)) m |= 1 << G.trains[k].end; return m; }
  function playsFor(G, s, only) {
    const out = [], H = G.hands[s], ks = G.open >= 0 ? [G.open] : trainsFor(G, s);
    for (const id of (only != null ? [only] : H)) for (const k of ks) if (has(id, G.trains[k].end)) out.push({ t: 'play', id, k });
    return out;
  }
  function legal(G) {
    if (G.over) return [];
    const s = G.turn, P = playsFor(G, s, G.drew >= 0 ? G.drew : null);
    if (P.length) return P;
    if (G.drew < 0 && G.bone.length) return [{ t: 'draw' }];
    return [{ t: 'pass' }];
  }
  function next(G) { G.turn = (G.turn + 1) % G.n; G.drew = -1; G.again = false; }
  function apply(G, m) {
    const s = G.turn, H = G.hands[s], info = { s, ended: false };
    const em = endsMask(G, s);
    if (m.t === 'draw') { const id = G.bone.pop(); H.push(id); G.drew = id; info.drew = id; G.log.push({ s, t: 'draw', e: em, open: G.open }); return info; }
    if (m.t === 'pass') {
      G.log.push({ s, t: 'pass', e: em, open: G.open, mark: !G.trains[s].mark });
      G.trains[s].mark = true; G.passes++;
      next(G);
      if (G.passes >= G.n && !G.bone.length) end(G, -1), info.ended = true;
      return info;
    }
    const T = G.trains[m.k], i = H.indexOf(m.id); if (i < 0) throw new Error('not in hand');
    H.splice(i, 1);
    const o = T.end, x = other(m.id, o);
    T.tiles.push({ id: m.id, o, x }); T.end = x;
    if (m.k === s) T.mark = false;
    G.passes = 0;
    const was = G.open; if (G.open === m.k) G.open = -1;
    G.log.push({ s, t: 'play', id: m.id, k: m.k, e: em, open: was });
    if (!H.length) { end(G, s); info.ended = true; return info; }
    if (isDbl(m.id)) { G.open = m.k; G.again = true; G.drew = -1; info.again = true; return info; }   // (the same player covers it)
    next(G);
    return info;
  }
  function end(G, out) {
    G.over = true;
    const pips = G.hands.map(h => h.reduce((a, id) => a + pipsOf(id), 0));
    G.res = { out, blocked: out < 0, pips };
  }
  function settle(M) {
    const G = M.G; if (!G || !G.over || G.settled) return null;
    G.settled = true;
    G.res.pips.forEach((p, s) => { M.score[s] += p; });
    M.hist.push({ round: G.round, eng: G.eng, pips: G.res.pips.slice(), out: G.res.out });
    if (M.ri >= M.rounds.length - 1) { M.over = true; let w = 0; for (let s = 1; s < M.n; s++) if (M.score[s] < M.score[w]) w = s; M.winner = M.score.filter(x => x === M.score[w]).length > 1 ? -1 : w; }
    return G.res;
  }
  function clone(G) {
    return { mex: true, n: G.n, eng: G.eng, engId: G.engId, hands: G.hands.map(h => h.slice()), bone: G.bone.slice(), trains: G.trains.map(T => ({ tiles: T.tiles.slice(), end: T.end, mark: T.mark, own: T.own })),
      turn: G.turn, open: G.open, again: G.again, drew: G.drew, passes: G.passes, over: G.over, res: G.res, log: G.log.slice(), round: G.round, rounds: G.rounds, settled: G.settled };
  }
  function cloneMatch(M) { const o = Object.assign({}, M); o.score = M.score.slice(); o.rounds = M.rounds.slice(); o.hist = M.hist.slice(); o.G = M.G ? clone(M.G) : null; return o; }
  const playedSet = G => { const s = new Set([G.engId]); G.trains.forEach(T => T.tiles.forEach(t => s.add(t.id))); return s; };

  const api = { N, TILES, tid, pipsOf, isDbl, has, other, tmask, DEAL, ROUNDS, rng, shuffle, newMatch, newHand, trainsFor, endsMask, playsFor, legal, apply, settle, clone, cloneMatch, playedSet };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.MexTrain = api;
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
