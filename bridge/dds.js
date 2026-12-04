/* コントラクトブリッジ — the double-dummy solver (bridge/dds.js). No DOM.
   With all four hands known, how many tricks can each side take with best play from both sides?
   Used by the strong computer players (sampling the hidden hands, ai.js), the coach, the puzzles (every puzzle's answer is
   checked by this solver, tools/gen-puzzles.js) and the lessons.
   Method: alpha-beta search on "can this side take at least t tricks" (null window), with
     - equivalent cards played once (cards with no outstanding card between them, the cards on the table included),
     - a transposition table at the start of every trick keyed by the relative ranks (who holds the 1st, 2nd … highest
       card left in each suit) — so positions that differ only in the ranks already played are the same entry,
     - sure-trick cut-offs (the side on lead cashing its top cards) and move ordering (win cheaply, else play low).
   Hands: arrays of card ids (engine.js). trump: 0..3 a suit, 4 (or -1) no trump. */
(function (root) {
'use strict';
const suit = c => (c / 13) | 0, bitOf = c => 1 << (c % 13);
const POP = new Uint8Array(8192); for (let i = 1; i < 8192; i++) POP[i] = POP[i >> 1] + (i & 1);
const HI = new Int8Array(8192); HI[0] = -1; for (let i = 1; i < 8192; i++) HI[i] = 31 - Math.clz32(i);
// bits strictly between bit a and bit b (a > b)
const between = (a, b) => ((1 << a) - 1) & ~((1 << (b + 1)) - 1);

function Solver(hands, trump) {
  this.H = new Int32Array(16);
  for (let s = 0; s < 4; s++) for (const c of hands[s]) this.H[s * 4 + suit(c)] |= bitOf(c);
  this.trump = trump >= 0 && trump < 4 ? trump : -1;
  this.TT = [new Map(), new Map()];   // per side counted
  this.nodes = 0; this.limit = Infinity; this.bestS = -1; this.bestR = 0; this.killS = new Int8Array(60).fill(-1); this.killR = new Int8Array(60);
  this.tSeat = new Int8Array(4); this.tSuit = new Int8Array(4); this.tBit = new Int32Array(4);
  this.save = []; this.wrs = []; this.codes = []; this.lens = [];
  for (let d = 0; d < 62; d++) { this.save.push(new Int32Array(12)); this.wrs.push(new Int32Array(4)); this.codes.push(new Float64Array(4)); this.lens.push(new Int8Array(4)); }
  this.qwr = new Int32Array(4); this.qa = new Int8Array(4); this.qb = new Int8Array(4);
  this.mv = []; for (let d = 0; d < 60; d++) this.mv.push({ s: new Int8Array(13), b: new Int32Array(13), sc: new Float32Array(13), n: 0 });
}
const P = Solver.prototype;
P.count = function (seat) { const H = this.H, o = seat * 4; return POP[H[o]] + POP[H[o + 1]] + POP[H[o + 2]] + POP[H[o + 3]]; };
// the owners of the cards left in suit s, from the top, as a base-4 number with a leading 1 (and how many cards)
P.code = function (s) {
  const H = this.H, h1 = H[4 + s], h2 = H[8 + s], h3 = H[12 + s];
  let all = H[s] | h1 | h2 | h3, v = 1;
  while (all) { const m = 1 << HI[all]; v = v * 4 + ((h1 & m) ? 1 : (h2 & m) ? 2 : (h3 & m) ? 3 : 0); all ^= m; }
  return v;
};
// tricks the side of `ld` can take at once by cashing top cards (a safe lower bound):
//   A: ld cashes its own top cards in every suit;  B: ld crosses to partner's top card in a suit and partner cashes his.
// In a trump contract where the opponents still hold trumps, a side suit counts only as far as both opponents follow.
// The top cards it relies on are added to the winning ranks (this.qwr).
P.run = function (seat, s, all) { const mine = this.H[seat * 4 + s]; let run = 0; while (all) { const m = 1 << HI[all]; if (!(mine & m)) break; run++; all ^= m; } return run; };
P.topBits = function (s, k) { const H = this.H; let all = H[s] | H[4 + s] | H[8 + s] | H[12 + s], out = 0; while (all && k-- > 0) { const m = 1 << HI[all]; out |= m; all ^= m; } return out; };
P.quick = function (ld) {
  const H = this.H, tr = this.trump, o1 = (ld + 1) & 3, o2 = (ld + 3) & 3, pd = (ld + 2) & 3, W = this.qwr;
  const oppTr = tr >= 0 ? (H[o1 * 4 + tr] | H[o2 * 4 + tr]) : 0;
  let qa = 0, qb = 0, entry = -1, entryRun = 0;
  const ra = this.qa, rb = this.qb;
  for (let s = 0; s < 4; s++) {
    ra[s] = 0; rb[s] = 0;
    const all = H[s] | H[4 + s] | H[8 + s] | H[12 + s]; if (!all) continue;
    const cap = oppTr && s !== tr ? Math.min(POP[H[o1 * 4 + s]], POP[H[o2 * 4 + s]]) : 13;
    if (H[ld * 4 + s]) { ra[s] = Math.min(this.run(ld, s, all), cap); qa += ra[s]; }
    if (H[pd * 4 + s]) {
      const r = Math.min(this.run(pd, s, all), cap);
      rb[s] = r; qb += r;
      if (r && H[ld * 4 + s] && r > entryRun) { entry = s; entryRun = r; }
    }
  }
  const useB = entry >= 0 && qb > qa, R = useB ? rb : ra;
  for (let s = 0; s < 4; s++) W[s] = R[s] ? this.topBits(s, R[s]) : 0;
  if (useB) W[entry] |= this.topBits(entry, 13) & 0;   // (the low card used to cross matters only by count)
  return useB ? qb : qa;
};
// the moves of `seat` at position `pos` of the trick: one card per group of equivalent cards, ordered
P.gen = function (seat, pos, d) {
  const H = this.H, M = this.mv[d], tr = this.trump; M.n = 0;
  const ls = pos ? this.tSuit[0] : -1;
  const follow = pos && H[seat * 4 + ls] !== 0;
  // the card winning the trick so far
  let wS = -1, wB = 0, wSeat = -1;
  for (let i = 0; i < pos; i++) { const s = this.tSuit[i], b = this.tBit[i]; if (wS < 0 || (s === wS && b > wB) || (s === tr && wS !== tr)) { wS = s; wB = b; wSeat = this.tSeat[i]; } }
  const pWin = pos && ((wSeat ^ seat) & 1) === 0;   // partner winning
  for (let s = 0; s < 4; s++) {
    if (follow && s !== ls) continue;
    const m = H[seat * 4 + s]; if (!m) continue;
    let others = (H[s] | H[4 + s] | H[8 + s] | H[12 + s]) & ~m;
    for (let i = 0; i < pos; i++) if (this.tSuit[i] === s) others |= this.tBit[i];
    let x = m, prev = -1;
    const len = POP[m];
    while (x) {
      const b = HI[x]; x ^= 1 << b;
      if (prev >= 0 && !(others & between(prev, b))) { prev = b; M.b[M.n - 1] = 1 << b; continue; }   // same group: keep the lowest
      prev = b;
      // score for ordering
      let sc = 0;
      const top = !(others & ~((1 << (b + 1)) - 1));   // no outstanding higher card
      if (!pos) {
        const pd = H[((seat + 2) & 3) * 4 + s], pTop = pd && !((others & ~pd) & ~((1 << HI[pd]) - 1));   // partner holds the top card
        sc = top ? 50 + b : pTop ? 45 - b : 10 - b + (len >= 4 ? 4 : 0);
        if (tr >= 0 && s === tr) sc += top ? 5 : -15;
      } else {
        const beats = s === wS ? (1 << b) > wB : (s === tr && wS !== tr);
        if (pWin) sc = beats ? -20 - b : 30 - b;
        else if (beats) sc = 40 - b + (pos === 3 ? 20 : 0) - (s === tr && ls !== tr ? 6 : 0);
        else sc = 20 - b - (s === tr ? 30 : 0) + (follow ? 0 : len);
      }
      M.s[M.n] = s; M.b[M.n] = 1 << b; M.sc[M.n] = sc; M.n++;
    }
  }
  // insertion sort by score, high first
  for (let i = 1; i < M.n; i++) { const s = M.s[i], b = M.b[i], sc = M.sc[i]; let j = i - 1; while (j >= 0 && M.sc[j] < sc) { M.s[j + 1] = M.s[j]; M.b[j + 1] = M.b[j]; M.sc[j + 1] = M.sc[j]; j--; } M.s[j + 1] = s; M.b[j + 1] = b; M.sc[j + 1] = sc; }
  return M;
};
// can `side` take at least `target` more tricks (counting from the position: pos cards on the table, leader on lead of this trick)?
// Partition search: every call leaves in this.wrs[d] the "winning ranks" (per suit, the cards whose ranks decided the result);
// a trick-start result is stored for every position with the same suit lengths in every hand and the same owners of the cards
// down to the lowest winning rank of each suit (TT: lengths key → entries { k[4], p[4] (owner prefixes), lo, hi, best move }).
P.lenKey = function (leader) { const H = this.H; let a = leader * 14 + POP[H[0]] + POP[H[1]] + POP[H[2]] + POP[H[3]]; for (let i = 0; i < 16; i++) if ((i & 3) !== 3) a = a * 14 + POP[H[i]]; return a; };   // leader, cards per hand, and 12 suit lengths (the 4th suit of each hand follows) — below 2^53
P.probe = function (bucket, codes, lens, target) {
  // the first entry that matches and decides; else the best move of a matching entry
  let hint = null;
  for (let i = bucket.length - 1; i >= 0; i--) {
    const e = bucket[i];
    let ok = true;
    for (let s = 0; s < 4 && ok; s++) { const k = e.k[s]; if (k && Math.floor(codes[s] / POW4[lens[s] - k]) !== e.p[s]) ok = false; }
    if (!ok) continue;
    if (e.lo >= target || e.hi < target) return e;
    if (!hint && e.bs >= 0) hint = e;
  }
  return hint;
};
P.ab = function (pos, leader, target, side, d) {
  this.nodes++;
  if (this.nodes > this.limit) throw ABORT;
  const H = this.H, WR = this.wrs[d];
  WR[0] = WR[1] = WR[2] = WR[3] = 0;
  let bucket = null, codes = null, lens = null, hint = null;
  if (pos === 0) {
    if (target <= 0) return true;
    const r = this.count(leader);
    if (target > r) return false;
    if (r > 1) {
      codes = this.codes[d]; lens = this.lens[d];
      for (let s = 0; s < 4; s++) { codes[s] = this.code(s); lens[s] = POP[H[s] | H[4 + s] | H[8 + s] | H[12 + s]]; }
      const TT = this.TT[side], lk = this.lenKey(leader);
      bucket = TT.get(lk); if (!bucket) { if (TT.size > 1500000) TT.clear(); bucket = []; TT.set(lk, bucket); }
      const e = this.probe(bucket, codes, lens, target);
      if (e) {
        if (e.lo >= target || e.hi < target) { for (let s = 0; s < 4; s++) WR[s] = e.k[s] ? this.topBits(s, e.k[s]) : 0; return e.lo >= target; }
        hint = e;
      }
      const q = this.quick(leader);
      if ((leader & 1) === side) { if (q >= target) { for (let s = 0; s < 4; s++) WR[s] = this.qwr[s]; this.put(bucket, codes, lens, WR, q, r, -1, 0); return true; } }
      else if (r - q < target) { for (let s = 0; s < 4; s++) WR[s] = this.qwr[s]; this.put(bucket, codes, lens, WR, 0, r - q, -1, 0); return false; }
    } else {
      // the last trick: play it out
      let wS = -1, wB = 0, wSeat = -1;
      for (let j = 0; j < 4; j++) { const s = (leader + j) & 3, o = s * 4; let su = 0; while (!H[o + su]) su++; const b = H[o + su];
        if (wS < 0 || (su === wS && b > wB) || (su === this.trump && wS !== this.trump)) { wS = su; wB = b; wSeat = s; } }
      WR[wS] = wB;
      return ((wSeat & 1) === side ? 1 : 0) >= target;
    }
  }
  const seat = (leader + pos) & 3, M = this.gen(seat, pos, d), mine = (seat & 1) === side;
  if (hint) this.front(M, hint.bs, hint.br);
  const CW = this.wrs[d + 1];
  let res = !mine, cut = -1;
  for (let i = 0; i < M.n; i++) {
    const s = M.s[i], b = M.b[i];
    H[seat * 4 + s] ^= b; this.tSeat[pos] = seat; this.tSuit[pos] = s; this.tBit[pos] = b;
    let v;
    if (pos < 3) v = this.ab(pos + 1, leader, target, side, d + 1);
    else {
      let w = 0;
      for (let j = 1; j < 4; j++) { const sj = this.tSuit[j], sw = this.tSuit[w]; if ((sj === sw && this.tBit[j] > this.tBit[w]) || (sj === this.trump && sw !== this.trump)) w = j; }
      const ws = this.tSeat[w], got = (ws & 1) === side ? 1 : 0, wsu = this.tSuit[w], wb = this.tBit[w];
      const sv = this.save[d]; for (let j = 0; j < 4; j++) { sv[j] = this.tSeat[j]; sv[4 + j] = this.tSuit[j]; sv[8 + j] = this.tBit[j]; }
      v = this.ab(0, ws, target - got, side, d + 1);
      for (let j = 0; j < 4; j++) { this.tSeat[j] = sv[j]; this.tSuit[j] = sv[4 + j]; this.tBit[j] = sv[8 + j]; }
      CW[wsu] |= wb;   // the card that won this trick
    }
    H[seat * 4 + s] ^= b;
    if (v === mine) { res = mine; cut = i; for (let k = 0; k < 4; k++) WR[k] = CW[k]; break; }
    for (let k = 0; k < 4; k++) WR[k] |= CW[k];
  }
  if (pos === 0) {
    const r = this.count(leader);
    let bs = -1, br = 0;
    if (cut >= 0) { bs = M.s[cut]; br = this.relOf(bs, M.b[cut]); }
    if (res) this.put(bucket, codes, lens, WR, target, r, bs, br); else this.put(bucket, codes, lens, WR, 0, target - 1, bs, br);
  }
  return res;
};
// store a bound for the positions that match this one down to the winning ranks
P.put = function (bucket, codes, lens, WR, lo, hi, bs, br) {
  const H = this.H, k = [0, 0, 0, 0], p = [0, 0, 0, 0];
  for (let s = 0; s < 4; s++) {
    if (!WR[s]) continue;
    const all = H[s] | H[4 + s] | H[8 + s] | H[12 + s], low = WR[s] & -WR[s];
    k[s] = POP[all & ~(low - 1)];          // the cards from the top down to the lowest winning rank
    p[s] = Math.floor(codes[s] / POW4[lens[s] - k[s]]);
  }
  for (let i = bucket.length - 1; i >= 0; i--) {
    const e = bucket[i];
    if (e.k[0] === k[0] && e.k[1] === k[1] && e.k[2] === k[2] && e.k[3] === k[3] && e.p[0] === p[0] && e.p[1] === p[1] && e.p[2] === p[2] && e.p[3] === p[3]) {
      if (lo > e.lo) e.lo = lo; if (hi < e.hi) e.hi = hi; if (bs >= 0) { e.bs = bs; e.br = br; } return;
    }
  }
  if (bucket.length >= 64) bucket.shift();
  bucket.push({ k, p, lo, hi, bs, br });
};
const POW4 = []; for (let i = 0, v = 1; i <= 14; i++, v *= 4) POW4.push(v);
P.store = function () {};
// relative rank of a card in its suit (0 = the highest card left, the cards in the hands and on the table)
P.relOf = function (s, b) { const H = this.H; let all = H[s] | H[4 + s] | H[8 + s] | H[12 + s] | b; return POP[all & ~((b << 1) - 1)]; };
// move the move (suit s, relative rank rel) to the front of the list
P.front = function (M, s, rel) {
  const H = this.H, all = H[s] | H[4 + s] | H[8 + s] | H[12 + s];
  for (let i = 0; i < M.n; i++) {
    if (M.s[i] !== s) continue;
    const r = POP[(all | M.b[i]) & ~((M.b[i] << 1) - 1)];
    if (r === rel) {
      if (i) { const b = M.b[i], sc = M.sc[i]; for (let j = i; j > 0; j--) { M.s[j] = M.s[j - 1]; M.b[j] = M.b[j - 1]; M.sc[j] = M.sc[j - 1]; } M.s[0] = s; M.b[0] = b; M.sc[0] = sc; }
      return;
    }
  }
};
const ABORT = { abort: 1 };
// most tricks `side` can take from the position (trick: cards already on the table [{s, c}], leader = trick[0].s or the seat on lead)
P.value = function (pos, leader, side, guess) {
  const left = this.count(pos ? (leader + pos) & 3 : leader) + (pos ? 1 : 0);
  let lo = 0, hi = left;
  if (guess != null) {   // a good guess: step from it (MTD style), then bisect what is left
    let t = Math.max(1, Math.min(left, guess));
    if (this.ab(pos, leader, t, side, 0)) { lo = t; if (t < hi && !this.ab(pos, leader, t + 1, side, 0)) return t; if (t < hi) lo = t + 1; }
    else { hi = t - 1; if (hi <= 0) return 0; if (this.ab(pos, leader, hi, side, 0)) return hi; hi = hi - 1; }
  }
  while (lo < hi) {
    const t = (lo + hi + 1) >> 1;
    if (this.ab(pos, leader, t, side, 0)) lo = t; else hi = t - 1;
  }
  return lo;
};
// set up the table cards of a trick in progress (removes nothing: the cards on the table are not in the hands)
P.setTrick = function (trick) { trick.forEach((x, i) => { this.tSeat[i] = x.s; this.tSuit[i] = suit(x.c); this.tBit[i] = bitOf(x.c); }); };

/* ---------- the public helpers ---------- */
// tricks the side of the player to move can take from now on (the trick in progress counted)
function solve(hands, trump, turn, trick, opt) {
  trick = trick || [];
  const S = new Solver(hands, trump); if (opt && opt.limit) S.limit = opt.limit;
  S.setTrick(trick);
  const pos = trick.length, leader = pos ? trick[0].s : turn;
  return S.value(pos, leader, turn & 1);
}
// every legal card of the player to move, with the tricks his side takes from now on after playing it (best play after)
// → [{ c, t }] (cards of one equivalence group get the same value). opt.limit: node budget (throws ABORT past it).
function analyze(hands, trump, turn, trick, opt) {
  trick = trick || []; opt = opt || {};
  const S = opt.solver || new Solver(hands, trump); if (opt.limit) { S.limit = S.nodes + opt.limit; }
  S.setTrick(trick);
  const pos = trick.length, leader = pos ? trick[0].s : turn, side = turn & 1, H = S.H;
  // the legal cards and their groups
  const M = S.gen(turn, pos, 59), groups = [];
  for (let i = 0; i < M.n; i++) groups.push({ s: M.s[i], b: M.b[i] });
  const hand = hands[turn], out = [];
  let guess = null;
  for (const g of groups) {
    H[turn * 4 + g.s] ^= g.b; S.tSeat[pos] = turn; S.tSuit[pos] = g.s; S.tBit[pos] = g.b;
    let v;
    if (pos < 3) {
      // the rest of the trick, then on: the opponents of `turn` move next, value for `side`
      v = S.value(pos + 1, leader, side, guess) ;
    } else {
      let w = 0;
      for (let j = 1; j < 4; j++) { const sj = S.tSuit[j], sw = S.tSuit[w]; if ((sj === sw && S.tBit[j] > S.tBit[w]) || (sj === S.trump && sw !== S.trump)) w = j; }
      const ws = S.tSeat[w], got = (ws & 1) === side ? 1 : 0;
      v = got + (S.count(ws) ? S.value(0, ws, side, guess == null ? null : guess - got) : 0);
      S.setTrick(trick);
    }
    H[turn * 4 + g.s] ^= g.b;
    guess = v;
    // every card of this group
    let others = (H[g.s] | H[4 + g.s] | H[8 + g.s] | H[12 + g.s]) & ~H[turn * 4 + g.s];
    for (const x of trick) if (suit(x.c) === g.s) others |= bitOf(x.c);
    const lowBit = HI[g.b];
    for (const c of hand) {
      if (suit(c) !== g.s) continue;
      const b = c % 13;
      if (b === lowBit || (b > lowBit && !(others & between(b, lowBit)))) out.push({ c, t: v });
    }
  }
  out.nodes = S.nodes;
  return out;
}
// after each of `cards` (all legal for `turn`), can `side` take at least `target` tricks from now on (the trick in progress counted)?
// → array of true / false, or null where the node budget (opt.limit per card) ran out
function testMoves(hands, trump, turn, trick, cards, side, target, opt) {
  opt = opt || {}; trick = trick || [];
  const S = opt.solver || new Solver(hands, trump);
  const pos = trick.length, leader = pos ? trick[0].s : turn, H = S.H, out = [];
  for (const c of cards) {
    S.setTrick(trick);
    const s = suit(c), b = bitOf(c);
    H[turn * 4 + s] ^= b; S.tSeat[pos] = turn; S.tSuit[pos] = s; S.tBit[pos] = b;
    let v = null;
    S.limit = opt.limit ? S.nodes + opt.limit : Infinity;
    try {
      if (pos < 3) v = S.ab(pos + 1, leader, target, side, 0);
      else {
        let w = 0;
        for (let j = 1; j < 4; j++) { const sj = S.tSuit[j], sw = S.tSuit[w]; if ((sj === sw && S.tBit[j] > S.tBit[w]) || (sj === S.trump && sw !== S.trump)) w = j; }
        const ws = S.tSeat[w], got = (ws & 1) === side ? 1 : 0;
        v = target - got <= 0 ? true : S.count(ws) ? S.ab(0, ws, target - got, side, 0) : false;
      }
    } catch (e) { if (e !== ABORT) throw e; v = null; }
    H[turn * 4 + s] ^= b;
    out.push(v);
  }
  S.limit = Infinity;
  out.solver = S;
  return out;
}
// value S.value at a node budget; returns null if over budget
function trySolve(fn) { try { return fn(); } catch (e) { if (e === ABORT) return null; throw e; } }
// the par-like number: tricks North–South (side 0) take with each strain, each declarer (a small "double-dummy table")
function table(hands) {
  const out = [];
  for (let tr = 0; tr < 5; tr++) { const row = []; for (let decl = 0; decl < 4; decl++) { const ld = (decl + 1) & 3; const S = new Solver(hands, tr); row.push(13 - S.value(0, ld, ld & 1)); } out.push(row); }
  return out;   // out[strain][declarer] = tricks for declarer
}
const DDS = { Solver, solve, analyze, testMoves, table, trySolve, ABORT };
if (typeof module !== 'undefined' && module.exports) module.exports = DDS; else root.DDS = DDS;
})(typeof self !== 'undefined' ? self : this);
