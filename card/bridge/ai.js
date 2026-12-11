/* コントラクトブリッジ — the computer players' card play and the coach's numbers (bridge/ai.js). No DOM.
   Levels 1..20:
     1–7   the rules of thumb a good club player uses (opening leads, second hand low, third hand high, cover an honour,
           draw trumps, ruff in dummy, take finesses), with more slips at the lower levels;
     8–20  double-dummy sampling: deal the hidden hands many times so that they agree with everything known (the bidding:
           points and suit lengths each call showed, the cards played, who showed out of a suit), solve each deal exactly
           (dds.js), and play the card that makes (or beats) the contract in the most deals — then the most tricks.
           More deals and an earlier start at the higher levels; Lv.18–20 use it from the opening lead.
   The same sampling is the coach: for your turn it gives, card by card, how often it makes / beats the contract. */
(function (root) {
'use strict';
const BR = root.BR || require('./engine.js'), DDS = root.DDS || require('./dds.js'), BS = root.BS || require('./bidsys.js');
const { suit, rank, side, partner, lho, rho } = BR;

/* ---------- what a seat can see ---------- */
// the declarer sees dummy and plays it; dummy never decides. viewer = the seat whose knowledge is used.
function viewerOf(S, seat) { return S.contract && seat === BR.dummyOf(S) ? S.contract.decl : seat; }
// suits each seat has shown out of (failed to follow)
function voidsOf(S) {
  const V = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
  const all = S.tricks.map(t => t.cards).concat(S.trick.length ? [S.trick] : []);
  for (const tr of all) { const ls = suit(tr[0].c); for (const x of tr) if (suit(x.c) !== ls) V[x.s][ls] = 1; }
  return V;
}
const playedBy = (S, s) => S.log.filter(x => x.s === s).map(x => x.c);
function known(S, viewer) {
  const K = [null, null, null, null];
  K[viewer] = S.hands[viewer].slice();
  if (S.phase === 'play' && BR.dummyShown(S)) { const d = BR.dummyOf(S); K[d] = S.hands[d].slice(); }
  return K;
}

/* ---------- dealing the hidden hands ---------- */
// one deal of the unseen cards to the unseen seats that fits the voids and (as far as possible) what the bidding showed.
// strict 0..3: how much of the bidding constraints to keep (3 all, 0 only the voids)
function sampleWorld(S, viewer, rng, inf, strict) {
  const K = known(S, viewer), V = voidsOf(S);
  const seen = new Set(); K.forEach(h => h && h.forEach(c => seen.add(c))); S.log.forEach(x => seen.add(x.c));
  const pool = []; for (let c = 0; c < 52; c++) if (!seen.has(c)) pool.push(c);
  const open = [0, 1, 2, 3].filter(s => !K[s]);
  const need = open.map(s => S.hands[s].length);
  for (let tries = 0; tries < 200; tries++) {
    // shuffle, then deal suit-constrained: the cards of a suit go only to seats not void in it
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
    const out = open.map(() => []), left = need.slice();
    // most constrained cards first: suits with fewer possible seats
    const order = pool.slice().sort((a, b) => open.filter(s => !V[s][suit(a)]).length - open.filter(s => !V[s][suit(b)]).length);
    let ok = true;
    for (const c of order) {
      const cand = []; for (let k = 0; k < open.length; k++) if (left[k] > 0 && !V[open[k]][suit(c)]) cand.push(k);
      if (!cand.length) { ok = false; break; }
      // weight by room left
      let tot = 0; for (const k of cand) tot += left[k];
      let r = rng() * tot, k = cand[0]; for (const x of cand) { r -= left[x]; if (r <= 0) { k = x; break; } }
      out[k].push(c); left[k]--;
    }
    if (!ok) continue;
    const hands = K.map(h => h ? h.slice() : null);
    open.forEach((s, k) => { hands[s] = out[k]; });
    if (inf && strict > 0 && !fitsBidding(S, hands, inf, strict)) continue;
    return hands;
  }
  return null;
}
// the original 13 cards of a seat in a world: what it holds now + what it played
function fitsBidding(S, hands, inf, strict) {
  const slackH = strict >= 3 ? 0 : strict === 2 ? 2 : 4, slackL = strict >= 3 ? 0 : 1;
  for (let s = 0; s < 4; s++) {
    const I = inf[s]; if (!I) continue;
    const orig = hands[s].concat(playedBy(S, s));
    if (orig.length !== 13) continue;
    const h = BR.hcp(orig), L = BR.lens(orig);
    if (h < I.h[0] - slackH || h > I.h[1] + slackH) return false;
    for (let k = 0; k < 4; k++) if (L[k] < I.mn[k] - slackL || L[k] > I.mx[k] + slackL) return false;
  }
  return true;
}
// worlds: n deals, relaxing the bidding constraints when they are hard to meet
function worlds(S, viewer, n, rng, inf) {
  const out = [];
  let strict = inf ? 3 : 0, fails = 0;
  while (out.length < n && strict >= 0) {
    const w = sampleWorld(S, viewer, rng, inf, strict);
    if (w) { out.push(w); fails = 0; } else if (++fails >= 2) { strict--; fails = 0; }
  }
  return out;
}
// what each seat showed in the bidding — the viewer's own hand is known anyway
function bidInf(S) { try { return BS.inferAll(S.calls); } catch (e) { return null; } }

/* ---------- rules of thumb ---------- */
const lowest = cs => cs.reduce((a, c) => rank(c) < rank(a) ? c : a, cs[0]);
const highest = cs => cs.reduce((a, c) => rank(c) > rank(a) ? c : a, cs[0]);
const ofSuit = (h, s) => h.filter(c => suit(c) === s);
// is card c the highest card left in its suit (the viewer's knowledge: played cards gone)
function isTop(S, c) { const s = suit(c), gone = new Set(S.log.map(x => x.c)); for (let r = rank(c) + 1; r <= 14; r++) { const x = BR.card(s, r); if (!gone.has(x) && !S.hands.some((h, i) => false)) { if (!gone.has(x)) return false; } } return true; }
function topLeft(S, s, mine) { const gone = new Set(S.log.map(x => x.c).concat(S.trick.map(x => x.c))); for (let r = 14; r >= 2; r--) { const x = BR.card(s, r); if (!gone.has(x)) return x; } return -1; }
// the current winner of the trick in progress
function trickWinner(S) { if (!S.trick.length) return null; const w = BR.winnerOf(S.trick, BR.trumpOf(S)); return S.trick.find(x => x.s === w); }
function beats(c, w, ls, tr) { if (suit(c) === suit(w)) return rank(c) > rank(w); return suit(c) === tr; }
// the opening lead (no cards seen but your own)
function openingLead(S, seat) {
  const h = S.hands[seat], ct = S.contract, tr = ct.strain < 4 ? ct.strain : -1, L = BR.lens(h), pd = partner(seat);
  const inf = bidInf(S);
  // partner's suit (a suit partner bid)
  const pdSuits = S.calls.filter(x => x.s === pd && BR.isBid(x.c) && BR.strainOf(x.c) < 4).map(x => BR.strainOf(x.c));
  const theirSuits = S.calls.filter(x => side(x.s) !== side(seat) && BR.isBid(x.c) && BR.strainOf(x.c) < 4).map(x => BR.strainOf(x.c));
  const seqTop = s => { const r = ofSuit(h, s).map(rank).sort((a, b) => b - a); for (let i = 0; i + 1 < r.length; i++) if (r[i] >= 11 && r[i + 1] === r[i] - 1 && (i + 2 >= r.length || r[i + 2] === r[i] - 2 || r[i] >= 13)) return BR.card(s, r[i]); return -1; };
  const fourth = s => { const cs = ofSuit(h, s).sort((a, b) => b - a); return cs.length >= 4 ? cs[3] : cs[cs.length - 1]; };
  const pick = s => { const cs = ofSuit(h, s); if (!cs.length) return -1; const sq = seqTop(s); if (sq >= 0) return sq; if (cs.length === 2) return highest(cs); if (pdSuits.includes(s) && cs.length === 3 && cs.some(c => rank(c) >= 11)) return lowest(cs); if (pdSuits.includes(s)) return cs.length <= 3 ? highest(cs) : fourth(s); return tr >= 0 && cs.some(c => rank(c) === 14) ? BR.card(s, 14) : fourth(s); };
  if (pdSuits.length) { const s = pdSuits[pdSuits.length - 1]; if (L[s]) return pick(s); }
  if (tr < 0) {
    // vs NT: the longest suit not bid by them, top of a sequence or 4th best
    const cand = [0, 1, 2, 3].filter(s => L[s] && !theirSuits.includes(s)).sort((a, b) => L[b] - L[a] || BR.hcp(ofSuit(h, b)) - BR.hcp(ofSuit(h, a)));
    return pick(cand.length ? cand[0] : [0, 1, 2, 3].find(s => L[s]));
  }
  // vs a suit: a sequence, a singleton (with trumps to ruff), a safe passive lead; not away from an ace
  for (const s of [3, 2, 1, 0]) if (s !== tr && seqTop(s) >= 0) return seqTop(s);
  const single = [0, 1, 2, 3].find(s => s !== tr && L[s] === 1 && L[tr] >= 1 && L[tr] <= 3 && !ofSuit(h, s).some(c => rank(c) >= 13));
  if (single != null) return ofSuit(h, single)[0];
  const safe = [0, 1, 2, 3].filter(s => s !== tr && L[s] >= 2 && !ofSuit(h, s).some(c => rank(c) === 14 || rank(c) === 13) && !theirSuits.includes(s)).sort((a, b) => L[b] - L[a]);
  if (safe.length) { const cs = ofSuit(h, safe[0]).sort((a, b) => b - a); return cs.length >= 3 && rank(cs[0]) < 11 ? cs[0] : cs.length === 2 ? cs[0] : cs[cs.length - 1]; }
  if (L[tr] >= 2 && L[tr] <= 3 && !ofSuit(h, tr).some(c => rank(c) >= 12)) return lowest(ofSuit(h, tr));
  const any = [0, 1, 2, 3].filter(s => L[s]).sort((a, b) => L[b] - L[a])[0];
  return pick(any);
}
// the heuristic card for `seat` (dummy's cards decided by the declarer)
function heur(S, seat) {
  const Lg = BR.legal(S, seat), ct = S.contract, tr = BR.trumpOf(S), viewer = viewerOf(S, seat);
  if (Lg.length === 1) return Lg[0];
  if (!S.log.length) return openingLead(S, seat);
  const decl = ct.decl, dummy = partner(decl), isDecl = seat === decl || seat === dummy;
  const pdSeat = partner(seat);
  if (!S.trick.length) {
    // leading
    const h = S.hands[seat];
    if (isDecl) {
      const other = S.hands[seat === decl ? dummy : decl];
      // draw trumps while the opponents may have some and we hold the top trump
      if (tr >= 0) {
        const V = voidsOf(S), oppTr = 13 - S.log.filter(x => suit(x.c) === tr).length - ofSuit(h, tr).length - ofSuit(other, tr).length;
        const top = topLeft(S, tr);
        if (oppTr > 0 && !(V[lho(decl)][tr] && V[rho(decl)][tr]) && (h.includes(top) || (other.includes(top) && ofSuit(h, tr).length))) return h.includes(top) ? top : lowest(ofSuit(h, tr));
      }
      // cash a sure winner
      for (const s of [3, 2, 1, 0]) { if (s === tr) continue; const cs = ofSuit(h, s); if (!cs.length) continue; const t = topLeft(S, s); if (cs.includes(t)) return t; }
      // lead toward a tenace / the partner's winners
      for (const s of [3, 2, 1, 0]) { const t = topLeft(S, s); if (other.includes(t) && ofSuit(h, s).length) return lowest(ofSuit(h, s)); }
      const longest = [0, 1, 2, 3].filter(s => ofSuit(h, s).length).sort((a, b) => ofSuit(h, b).length - ofSuit(h, a).length)[0];
      return lowest(ofSuit(h, longest));
    }
    // defender leading: partner's suit, then a top winner, then low from length
    const pdLed = S.tricks.filter(t => t.lead === pdSeat).map(t => suit(t.cards[0].c));
    for (const s of pdLed.reverse()) { const cs = ofSuit(h, s); if (cs.length) { const t = topLeft(S, s); return cs.includes(t) ? t : lowest(cs); } }
    for (const s of [3, 2, 1, 0]) { const cs = ofSuit(h, s); if (!cs.length) continue; const t = topLeft(S, s); if (cs.includes(t) && s !== tr) return t; }
    const cand = [0, 1, 2, 3].filter(s => ofSuit(h, s).length && s !== tr).sort((a, b) => ofSuit(h, b).length - ofSuit(h, a).length);
    return lowest(ofSuit(h, cand.length ? cand[0] : [0, 1, 2, 3].find(s => ofSuit(h, s).length)));
  }
  const ls = suit(S.trick[0].c), w = trickWinner(S), pos = S.trick.length, pdWin = side(w.s) === side(seat);
  const follow = Lg.filter(c => suit(c) === ls);
  if (follow.length) {
    const winners = follow.filter(c => beats(c, w.c, ls, tr)).sort((a, b) => rank(a) - rank(b));
    if (pos === 3) return pdWin || !winners.length ? lowest(follow) : winners[0];
    if (pos === 1) {
      // second hand low — cover an honour with an honour
      if (rank(w.c) >= 11 && winners.length && !pdWin) { const cover = winners.find(c => rank(c) >= 12); if (cover != null) return cover; }
      if (winners.length && isTopKnown(S, winners[winners.length - 1]) && (S.tn >= 9)) return winners[0];
      return lowest(follow);
    }
    // third hand: high (the cheapest card that does the job), unless partner's card already wins for sure
    if (pdWin && isTopKnown(S, w.c)) return lowest(follow);
    if (winners.length) { const sure = winners.find(c => isTopKnown(S, c)); return sure != null ? sure : winners[winners.length - 1]; }
    return lowest(follow);
  }
  // can't follow: ruff if the opponents are winning, else discard
  const trumps = tr >= 0 ? Lg.filter(c => suit(c) === tr) : [];
  if (!pdWin && trumps.length) { const r = trumps.filter(c => beats(c, w.c, ls, tr)).sort((a, b) => rank(a) - rank(b)); if (r.length) return r[0]; }
  // discard: the lowest card of the weakest (and not the trump) suit
  const h = S.hands[seat], cand = [0, 1, 2, 3].filter(s => s !== tr && ofSuit(Lg, s).length);
  const weak = cand.sort((a, b) => BR.hcp(ofSuit(h, a)) - BR.hcp(ofSuit(h, b)) || ofSuit(h, b).length - ofSuit(h, a).length);
  return lowest(ofSuit(Lg, weak.length ? weak[0] : suit(Lg[0])));
}
function isTopKnown(S, c) { const s = suit(c), gone = new Set(S.log.map(x => x.c)); for (let r = rank(c) + 1; r <= 14; r++) if (!gone.has(BR.card(s, r))) return false; return true; }

/* ---------- double-dummy sampling ---------- */
// group the legal cards that are equivalent from the viewer's point of view (no unseen card between them)
function groups(S, seat, viewer, Lg) {
  const seenOther = new Set(S.log.map(x => x.c));
  const K = known(S, viewer);
  const mine = new Set(S.hands[seat]);
  const sorted = Lg.slice().sort((a, b) => b - a), G = [];
  for (const c of sorted) {
    const g = G.length ? G[G.length - 1] : null;
    if (g && suit(g[0]) === suit(c)) {
      // any card between c and the last of the group that is neither played nor ours?
      let gap = false; for (let x = c + 1; x < g[g.length - 1]; x++) if (!seenOther.has(x) && !mine.has(x)) { gap = true; break; }
      if (!gap) { g.push(c); continue; }
    }
    G.push([c]);
  }
  return G;
}
// the score of every legal card over sampled worlds. objective: make (declarer) / beat (defenders) the contract, then tricks.
// → [{ c, make, more, n }] (make = deals where it makes/beats, more = deals with one more trick), sorted best first
function evalCards(S, seat, o) {
  o = o || {};
  const rng = o.rng || Math.random, viewer = viewerOf(S, seat), Lg = BR.legal(S, seat);
  const G = groups(S, seat, viewer, Lg), reps = G.map(g => g[g.length - 1]);
  const ct = S.contract, dside = side(ct.decl), me = side(seat);
  const need = ct.level + 6;
  const doneMe = S.won[me];
  // tricks my side needs from now: declarer → need − won; defenders → 14 − need − won
  const target = me === dside ? need - doneMe : 14 - need - doneMe;
  const W = worlds(S, viewer, o.n || 20, rng, o.noInf ? null : bidInf(S));
  const res = reps.map(c => ({ c, make: 0, more: 0, n: 0 }));
  const t0 = Date.now(), tl = o.ms || 1e9;
  for (const hands of W) {
    if (Date.now() - t0 > tl) break;
    const a = DDS.testMoves(hands, ct.strain, seat, S.trick, reps, me, target, { limit: o.limit || 4e5 });
    if (a.some(v => v === null)) continue;
    let b = null;
    if (o.more !== false) { b = DDS.testMoves(hands, ct.strain, seat, S.trick, reps, me, target + 1, { limit: o.limit || 4e5, solver: a.solver }); if (b.some(v => v === null)) b = null; }
    a.forEach((v, i) => { res[i].n++; if (v) res[i].make++; if (b && b[i]) res[i].more++; });
  }
  // expand to every legal card
  const out = [];
  G.forEach((g, i) => g.forEach(c => out.push(Object.assign({}, res[i], { c, grp: i }))));
  out.worlds = res[0] ? res[0].n : 0;
  return out;
}
// overtricks count a little (duplicate-style scoring), making the contract counts most
const scoreOf = x => x.n ? (x.make + .25 * x.more) / x.n : 0;
// the levels
const LEVELS = [null,
  { slip: .42 }, { slip: .32 }, { slip: .24 }, { slip: .16 }, { slip: .1 }, { slip: .05 }, { slip: 0 },
  { dd: 6, from: 6 }, { dd: 8, from: 6 }, { dd: 10, from: 7 }, { dd: 12, from: 7 }, { dd: 14, from: 8 },
  { dd: 16, from: 8 }, { dd: 18, from: 9 }, { dd: 20, from: 9 }, { dd: 22, from: 10 }, { dd: 24, from: 10 },
  { dd: 28, from: 11, ms: 1800 }, { dd: 32, from: 11, ms: 2200 }, { dd: 40, from: 12, ms: 2600 }];
function decide(S, seat, lv, rng) {
  rng = rng || Math.random;
  const L = LEVELS[Math.max(1, Math.min(20, lv || 10))], Lg = BR.legal(S, seat);
  if (Lg.length === 1) return Lg[0];
  if (L.slip && rng() < L.slip) return Lg[Math.floor(rng() * Lg.length)];
  const h = heur(S, seat);
  if (!L.dd) return h;
  const left = S.hands[seat].length;
  if (left > L.from) return h;
  // opening lead without a sampling level that starts at 13: rules of thumb
  const r = evalCards(S, seat, { n: L.dd, rng, ms: L.ms || 1500, limit: left >= 11 ? 1.2e5 : 3e5, more: left <= 9 });
  if (r.worlds < 3) return h;
  const best = Math.max(...r.map(scoreOf));
  const top = r.filter(x => scoreOf(x) >= best - 1e-9);
  if (top.some(x => x.c === h)) return h;   // the natural card when it is as good
  // among equals: the lowest card of the first group
  return top.reduce((a, x) => rank(x.c) < rank(a.c) ? x : a, top[0]).c;
}
// a quick card for scripted / fast play-outs (the tutorial, the duplicate "other table" at low cost)
const fast = (S, seat) => heur(S, seat);

const BAI = { LEVELS, viewerOf, voidsOf, known, sampleWorld, worlds, bidInf, heur, openingLead, evalCards, scoreOf, decide, fast, groups, isTopKnown };
if (typeof module !== 'undefined' && module.exports) module.exports = BAI; else root.BAI = BAI;
})(typeof self !== 'undefined' ? self : this);
