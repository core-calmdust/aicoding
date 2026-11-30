/* ドミノ — rules engine (domino/engine.js). No DOM; also require()-able from Node (tools, workers).
   A double-six set (28 tiles). Four ways to play (RULES):
     draw    ドロー        — draw from the boneyard when you cannot play, until you can (the last 2 tiles stay; pagat "Draw Dominoes")
     block   ブロック      — no drawing: pass when you cannot play (pagat "Block Dominoes")
     fives   オールファイブ — score whenever the open ends add up to a multiple of 5; the first double is a spinner (4 ways)
                            (pagat "All Fives", Wikipedia "Muggins"); 4 players play in partnerships
     partner ペア戦         — 4 players, partners opposite, all 28 tiles dealt, the [6|6] leads the first hand, counter-clockwise
                            (pagat "Partnership Dominoes", the Latin-American game)
   Tiles: id 0..27, TILES[id] = [a, b] with a <= b.
   The layout: a root tile and up to 4 arms. An arm is a list of placed tiles going away from the root (or the spinner):
     { id, o: the pips facing the root (matched), x: the pips facing out (the arm's end), d: double }.
   Ends (ends(G)): the places a tile may go — { k: arm, v: the pips to match, dbl: its end tile is a double (counts 2v in fives),
     empty: a spinner's side arm with no tile yet (does not count) }.
   Hand state G: { rule, R (rule settings), n, teams, hands: [[id]], bone: [id], root, arms: [[...]], spin, turn, passes,
     pts: [points this hand per team, fives only], log: [{ s, t: 'play'|'draw'|'pass', id, k, e: ends values mask }], over, res }
   Match M: { rule, n, target, score: [per team], hand: hand number, lead (the next leader), G (the hand being played), over, winner } */
(function (root) {
  'use strict';
  const N = 6;
  const TILES = []; for (let a = 0; a <= N; a++) for (let b = a; b <= N; b++) TILES.push([a, b]);
  const ID = {}; TILES.forEach(([a, b], i) => { ID[a + ',' + b] = i; ID[b + ',' + a] = i; });
  const tid = (a, b) => ID[a + ',' + b];
  const pipsOf = id => TILES[id][0] + TILES[id][1];
  const isDbl = id => TILES[id][0] === TILES[id][1];
  const has = (id, v) => TILES[id][0] === v || TILES[id][1] === v;
  const other = (id, v) => TILES[id][0] === v ? TILES[id][1] : TILES[id][0];
  const sumPips = ids => ids.reduce((s, id) => s + pipsOf(id), 0);
  const tmask = id => (1 << TILES[id][0]) | (1 << TILES[id][1]);

  /* rule settings: deal by players, target by players, draw (keep = tiles left in the boneyard), spinner, fives scoring,
     partnership by players, how the hand is won and scored, who leads */
  const RULES = {
    draw: { deal: { 2: 7, 3: 7, 4: 6 }, draw: true, keep: 2, spinner: false, fives: false, teams4: false, target: { 2: 100, 3: 61, 4: 61 }, minusOwn: true, lead0: 'lot', leadNext: 'rotate', players: [2, 3, 4] },
    block: { deal: { 2: 7, 3: 5, 4: 5 }, draw: false, keep: 0, spinner: false, fives: false, teams4: false, target: { 2: 100, 3: 61, 4: 61 }, minusOwn: true, lead0: 'lot', leadNext: 'rotate', players: [2, 3, 4] },
    fives: { deal: { 2: 7, 3: 5, 4: 5 }, draw: true, keep: 0, spinner: true, fives: true, teams4: true, target: { 2: 250, 3: 200, 4: 250 }, minusOwn: false, lead0: 'lot', leadNext: 'winner', players: [2, 3, 4] },
    partner: { deal: { 4: 7 }, draw: false, keep: 0, spinner: false, fives: false, teams4: true, target: { 4: 100 }, minusOwn: false, lead0: 'six', leadNext: 'rotate', players: [4] },
  };
  const RULE_IDS = ['draw', 'block', 'fives', 'partner'];
  // the shorter matches offered in the settings (the defaults above are the sources' targets)
  const TARGETS = { draw: [100, 61, 50], block: [100, 61, 50], fives: [250, 200, 150, 100], partner: [100, 200, 50] };

  /* random numbers: a small seeded generator (tools, puzzles) or Math.random */
  function rng(seed) { let s = (seed >>> 0) || 0x9e3779b9; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function shuffle(a, rnd) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  const teamsOf = (rule, n) => RULES[rule].teams4 && n === 4 ? [0, 1, 0, 1] : Array.from({ length: n }, (_, i) => i);
  const nTeams = (rule, n) => RULES[rule].teams4 && n === 4 ? 2 : n;

  /* ---------- the match ---------- */
  function newMatch(o) {
    o = o || {};
    const rule = RULES[o.rule] ? o.rule : 'block', R = RULES[rule];
    const n = R.players.includes(+o.players) ? +o.players : R.players[0];
    const target = +o.target > 0 ? +o.target : R.target[n];
    const M = { rule, n, target, free: !!(o.free && rule === 'draw'), teams: teamsOf(rule, n), score: Array(nTeams(rule, n)).fill(0), hand: 0, lead: -1, lastWin: -1, G: null, over: false, winner: -1, hist: [] };
    return M;
  }
  // deal the next hand. rnd: random; fix: { hands, bone, lead } a fixed deal (lessons, tutorial)
  function newHand(M, rnd, fix) {
    rnd = rnd || Math.random;
    const R = RULES[M.rule], n = M.n;
    let hands, bone;
    if (fix && fix.hands) { hands = fix.hands.map(h => h.slice()); bone = (fix.bone || []).slice(); }
    else {
      const all = shuffle(TILES.map((_, i) => i), rnd), k = R.deal[n];
      hands = []; for (let s = 0; s < n; s++) hands.push(all.slice(s * k, s * k + k));
      bone = all.slice(n * k);
    }
    const G = { rule: M.rule, n, teams: M.teams.slice(), hands, bone, root: null, arms: [[], [], [], []], spin: null, turn: 0, passes: 0, pts: Array(M.score.length).fill(0),
      log: [], over: false, res: null, forced: -1, first: true, handNo: M.hand + 1, lead: 0, keep: R.keep, free: !!M.free };
    // the leader
    let lead = fix && fix.lead != null ? fix.lead : -1, forced = -1;
    if (lead < 0) {
      const first = M.hand === 0, how = first ? R.lead0 : R.leadNext;
      if (how === 'six') { lead = hands.findIndex(h => h.includes(tid(6, 6))); forced = tid(6, 6); }
      else if (how === 'double') { const b = bestOpening(hands); lead = b.s; forced = b.id; }
      else if (how === 'winner' && M.lastWin >= 0) lead = M.lastWin;
      else if (how === 'rotate' && M.lead >= 0) lead = (M.lead + 1) % n;
      else lead = Math.floor(rnd() * n);
      if (lead < 0) { const b = bestOpening(hands); lead = b.s; forced = b.id; }
    } else if (fix.forced != null) forced = fix.forced;
    G.turn = lead; G.lead = lead; G.forced = forced;
    M.lead = lead; M.G = G; M.hand++;
    return G;
  }
  // the highest double held (or, with no double out, the heaviest tile) and who holds it
  function bestOpening(hands) {
    let best = null;
    hands.forEach((h, s) => h.forEach(id => { const d = isDbl(id), k = (d ? 100 : 0) + pipsOf(id) * 2 + (d ? 0 : Math.max(...TILES[id]) / 10); if (!best || k > best.k) best = { s, id, k }; }));
    return best || { s: 0, id: -1 };
  }

  /* ---------- the layout ---------- */
  // the open ends. Arms 0 and 1 run from the root; with a spinner, arms 2 and 3 run from the spinner's sides once both of its
  // ends in line are covered
  function ends(G) {
    if (!G.root) return [];
    const out = [], r = G.root, sp = G.spin;
    for (let k = 0; k < 2; k++) {
      const A = G.arms[k];
      if (A.length) { const t = A[A.length - 1]; out.push({ k, v: t.x, dbl: t.d, empty: false }); }
      else out.push({ k, v: k === 0 ? r.a : r.b, dbl: r.d, empty: false, root: true });
    }
    if (sp && spinOpen(G)) for (let k = 2; k < 4; k++) {
      const A = G.arms[k];
      if (A.length) { const t = A[A.length - 1]; out.push({ k, v: t.x, dbl: t.d, empty: false }); }
      else out.push({ k, v: sp.v, dbl: false, empty: true });
    }
    return out;
  }
  // the spinner's side arms are open once both of its ends in line have a tile: the root spinner → arms 0 and 1 both started;
  // a spinner in arm k at index i → arm k goes on past it
  function spinOpen(G) { const sp = G.spin; if (!sp) return false; return sp.k < 0 ? G.arms[0].length > 0 && G.arms[1].length > 0 : G.arms[sp.k].length > sp.i + 1; }
  const endsMask = G => ends(G).reduce((m, e) => m | (1 << e.v), 0);
  // the count of the open ends (All Fives): a double at an end counts both halves; a root double alone counts once (2v)
  function count(G) {
    if (!G.root) return 0;
    const E = ends(G);
    if (G.root.d && !G.arms[0].length && !G.arms[1].length) return 2 * G.root.a + E.filter(e => e.k >= 2 && !e.empty).reduce((s, e) => s + (e.dbl ? 2 * e.v : e.v), 0);
    return E.reduce((s, e) => s + (e.empty ? 0 : e.dbl ? 2 * e.v : e.v), 0);
  }

  /* ---------- moves ----------
     { t: 'play', id, k } (k = the arm; -1 for the opening tile) · { t: 'draw' } · { t: 'pass' } */
  function playsFor(G, hand) {
    const out = [];
    if (!G.root) { (G.forced >= 0 && G.first ? hand.filter(id => id === G.forced) : hand).forEach(id => out.push({ t: 'play', id, k: -1 })); return out; }
    const E = ends(G), seen = new Set();
    for (const id of hand) for (const e of E) if (has(id, e.v)) {
      // the same tile on two ends that look the same (a root double's two sides, the spinner's empty side arms) — one move
      const sig = id + ':' + e.v + ':' + (e.dbl ? 1 : 0) + ':' + (e.empty ? 1 : 0) + ':' + (e.root ? 1 : 0) + ':' + (e.k >= 2 ? 2 : e.k);
      const sym = id + ':' + e.v + ':' + (e.dbl ? 1 : 0) + ':' + (e.empty ? 1 : 0) + ':' + (e.root ? 1 : 0) + ':' + (e.k >= 2 ? 's' : 'l');
      if (e.root && G.root.d && seen.has(sym)) continue;
      if (e.empty && seen.has(sym)) continue;
      seen.add(sym); seen.add(sig);
      out.push({ t: 'play', id, k: e.k });
    }
    return out;
  }
  function legal(G) {
    if (G.over) return [];
    const P = playsFor(G, G.hands[G.turn]);
    const R = RULES[G.rule];
    // the free-draw option (pagat's Draw Dominoes, 2026-11-30): a player may draw even holding a tile that fits — never on the
    // opening lead, and the last two tiles of the boneyard still stay
    if (P.length) return G.free && R.draw && !G.first && G.root != null && G.bone.length > G.keep ? P.concat([{ t: 'draw' }]) : P;
    if (R.draw && G.bone.length > G.keep) return [{ t: 'draw' }];
    return [{ t: 'pass' }];
  }
  const canPlay = (G, s) => playsFor(G, G.hands[s]).length > 0;

  /* apply a move. Returns { scored: points (fives), ended: bool, drew: id } */
  function apply(G, m) {
    const s = G.turn, R = RULES[G.rule], H = G.hands[s], info = { s, scored: 0, ended: false };
    const em = endsMask(G);
    if (m.t === 'draw') {
      const could = G.free && playsFor(G, H).length > 0;   // (a free draw says nothing about the numbers the player lacks)
      const id = G.bone.pop(); H.push(id); info.drew = id;
      G.log.push(could ? { s, t: 'draw', e: em, free: true } : { s, t: 'draw', e: em });
      return info;   // the same player goes on (draws again or plays)
    }
    if (m.t === 'pass') {
      G.log.push({ s, t: 'pass', e: em }); G.passes++;
      if (G.passes >= G.n) { endHand(G, -1); info.ended = true; return info; }
      G.turn = (s + 1) % G.n; return info;
    }
    // play
    const i = H.indexOf(m.id); if (i < 0) throw new Error('tile not in hand ' + m.id);
    const [a, b] = TILES[m.id], d = a === b;
    if (!G.root) {
      G.root = { id: m.id, a, b, d };
      if (R.spinner && d) G.spin = { k: -1, i: -1, v: a, id: m.id };
    } else {
      const e = ends(G).find(x => x.k === m.k);
      if (!e || !has(m.id, e.v)) throw new Error('illegal play ' + m.id + ' on ' + m.k);
      const A = G.arms[m.k];
      A.push({ id: m.id, o: e.v, x: other(m.id, e.v), d });
      if (R.spinner && d && !G.spin) G.spin = { k: m.k, i: A.length - 1, v: a, id: m.id };
    }
    H.splice(i, 1); G.passes = 0; G.first = false;
    G.log.push({ s, t: 'play', id: m.id, k: m.k, e: em });
    if (R.fives) { const c = count(G); if (c > 0 && c % 5 === 0) { G.pts[G.teams[s]] += c; info.scored = c; } }
    if (!H.length) { endHand(G, s); info.ended = true; return info; }
    G.turn = (s + 1) % G.n;
    return info;
  }

  const round5 = x => Math.round(x / 5) * 5;   // (27 → 25, 28 → 30; x.5 never happens: integers)
  // the end of the hand: who won it and the points. out = the player who went out, or -1 (blocked)
  function endHand(G, out) {
    const R = RULES[G.rule], T = G.teams, nt = G.pts.length, tp = Array(nt).fill(0);
    G.hands.forEach((h, s) => { tp[T[s]] += sumPips(h); });
    let win = -1, pts = 0, split = null;
    if (out >= 0) win = T[out];
    else {   // blocked: the side with the fewest pips; a tie for the fewest scores nothing (fives, 3 players: the two split)
      const lo = Math.min(...tp), w = tp.map((x, i) => x === lo ? i : -1).filter(i => i >= 0);
      if (w.length === 1) win = w[0];
      else if (R.fives && nt === 3 && w.length === 2) split = w;
    }
    if (win >= 0) {
      const others = tp.reduce((s, x, i) => i === win ? s : s + x, 0);
      pts = R.fives ? round5(others) : R.minusOwn ? Math.max(0, others - tp[win]) : others;
      G.pts[win] += pts;
    } else if (split) { const loser = [0, 1, 2].find(i => !split.includes(i)); const half = round5(tp[loser] / 2); split.forEach(i => { G.pts[i] += half; }); pts = half; }
    G.over = true; G.res = { out, win, pts, split, teamPips: tp, blocked: out < 0, handPts: G.pts.slice() };
    return G.res;
  }

  /* the match after each move: add the hand's points (fives: the moment the target is reached the match is over) */
  function settle(M) {
    const G = M.G; if (!G) return null;
    const tot = M.score.map((x, i) => x + G.pts[i]);
    const reach = tot.map((x, i) => x >= M.target ? i : -1).filter(i => i >= 0);
    if (RULES[M.rule].fives && reach.length && !G.over) {   // reached during the hand: the match ends at once
      M.score = tot; M.over = true; M.winner = reach.sort((a, b) => tot[b] - tot[a])[0]; G.over = true; G.settled = true; G.res = G.res || { out: -1, win: M.winner, pts: 0, early: true, teamPips: [], handPts: G.pts.slice() }; G.res.early = true;
      M.hist.push({ hand: G.handNo, pts: G.pts.slice(), win: G.res.win, out: G.res.out, blocked: false, early: true }); return M;
    }
    if (!G.over || G.settled) return G.settled ? M : null;
    G.settled = true; M.score = tot; M.hist.push({ hand: G.handNo, pts: G.pts.slice(), win: G.res.win, out: G.res.out, blocked: G.res.blocked });
    if (G.res.win >= 0) M.lastWin = G.res.out >= 0 ? G.res.out : M.teams.indexOf(G.res.win) >= 0 ? lowSeat(G, G.res.win) : -1;
    else M.lastWin = -1;
    if (reach.length) { M.over = true; M.winner = reach.sort((a, b) => tot[b] - tot[a])[0]; }
    return M;
  }
  const lowSeat = (G, team) => { let b = -1, bp = 1e9; G.hands.forEach((h, s) => { if (G.teams[s] === team) { const p = sumPips(h); if (p < bp) { bp = p; b = s; } } }); return b; };

  function clone(G) {
    return { rule: G.rule, n: G.n, teams: G.teams, hands: G.hands.map(h => h.slice()), bone: G.bone.slice(), root: G.root, arms: G.arms.map(a => a.slice()), spin: G.spin, turn: G.turn, passes: G.passes,
      pts: G.pts.slice(), log: G.log.slice(), over: G.over, res: G.res, settled: G.settled, forced: G.forced, first: G.first, handNo: G.handNo, lead: G.lead, keep: G.keep, free: G.free };
  }
  function cloneMatch(M) { const o = Object.assign({}, M); o.score = M.score.slice(); o.teams = M.teams.slice(); o.hist = M.hist.slice(); o.G = M.G ? clone(M.G) : null; return o; }
  // every tile placed, in the order played (for drawing the layout): { id, k (-1 root), i (index in the arm), o, x, d }
  function placed(G) {
    const out = []; if (!G.root) return out;
    out.push({ id: G.root.id, k: -1, i: -1, o: G.root.a, x: G.root.b, d: G.root.d });
    G.arms.forEach((A, k) => A.forEach((t, i) => out.push({ id: t.id, k, i, o: t.o, x: t.x, d: t.d })));
    return out;
  }
  const playedSet = G => { const s = new Set(); placed(G).forEach(p => s.add(p.id)); return s; };

  const api = { N, TILES, tid, pipsOf, isDbl, has, other, sumPips, tmask, RULES, RULE_IDS, TARGETS, rng, shuffle, teamsOf, nTeams,
    newMatch, newHand, bestOpening, ends, endsMask, spinOpen, count, playsFor, legal, canPlay, apply, endHand, settle, clone, cloneMatch, placed, playedSet, round5 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.DominoEngine = api;
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
