/* コントラクトブリッジ — the bidding system (bridge/bidsys.js). No DOM.
   "Standard American" style, the system most clubs and lessons in Japan start from (5-card majors, a 15–17 1NT, a strong
   artificial 2♣, weak twos in ♦ ♥ ♠, Stayman, Jacoby transfers, Jacoby 2NT, limit raises, negative doubles, takeout doubles,
   Blackwood). One table of rules drives both sides of every call:
     choose(S, seat)  → the call the system makes with this hand (the computer players, the "recommended bid" help, the lessons)
     explain(S, i)    → what the i-th call of the auction shows (HCP, suit lengths, balanced, forcing, convention) — the
                        meaning panel, the bid help, and the inferences the card-play AI uses to deal the hidden hands.
   Every rule: { c: call, t: test(hand features) → bool, sh: what it shows { h: [lo, hi], mn: [♣♦♥♠ min], mx: [max], bal, f (1 forcing,
   2 game forcing), cv (convention key) }, k: meaning key (text: i18n 'bm.<k>') }. The first rule whose test passes is chosen,
   and the meaning of a call is the first rule with that call (so what is chosen and what is explained never disagree).
   Auctions the table does not cover fall to a natural "captain" rule: our fit and our combined points from partner's shown
   range decide partscore / game / slam, and the side competes by the law of total tricks. */
(function (root) {
'use strict';
const BR = root.BR || (typeof require !== 'undefined' ? require('./engine.js') : null);
const { bid, isBid, level, strainOf, side, partner, PASS, DBL, RDBL, suit, rank } = BR;
const MAJ = s => s === 2 || s === 3, MIN = s => s === 0 || s === 1;

/* ---------- hand features ---------- */
function feat(h) {
  const L = [0, 0, 0, 0], hs = [0, 0, 0, 0], top = [0, 0, 0, 0];
  for (const c of h) { const s = suit(c), r = rank(c); L[s]++; if (r >= 11) hs[s] += r - 10; if (r >= 12) top[s]++; }
  const hcp = hs[0] + hs[1] + hs[2] + hs[3];
  const so = L.slice().sort((a, b) => a - b).join('');
  const bal = so === '3334' || so === '2344' || so === '2335';
  const semi = bal || so === '2245' || so === '2236';
  const lp = L.reduce((a, n) => a + Math.max(0, n - 4), 0);   // length points
  const sp = L.reduce((a, n) => a + (n === 0 ? 3 : n === 1 ? 2 : n === 2 ? 1 : 0), 0);   // shortness (as dummy)
  const longest = [3, 2, 1, 0].reduce((b, s) => L[s] > L[b] ? s : b, 3);
  const aces = h.filter(c => rank(c) === 14).length, kings = h.filter(c => rank(c) === 13).length;
  // a stopper: A, Kx, Qxx, Jxxx
  const stop = [0, 1, 2, 3].map(s => { const r = h.filter(c => suit(c) === s).map(rank); return r.includes(14) || (r.includes(13) && L[s] >= 2) || (r.includes(12) && L[s] >= 3) || (r.includes(11) && L[s] >= 4); });
  // a good suit for a weak two / overcall: two of the top three or three of the top five honours
  const good = [0, 1, 2, 3].map(s => { const r = h.filter(c => suit(c) === s).map(rank); const t3 = r.filter(x => x >= 12).length, t5 = r.filter(x => x >= 10).length; return t3 >= 2 || t5 >= 3; });
  // rule of 20 (open light), losing tricks (for raises)
  const r20 = hcp + L.slice().sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0) >= 20;
  return { hcp, L, hs, top, bal, semi, lp, sp, tp: hcp + lp, dp: hcp + sp, longest, aces, kings, stop, good, r20 };
}

/* ---------- the auction from one seat's point of view ---------- */
function ctxOf(calls, seat) {
  const me = seat, pd = partner(seat);
  const bids = calls.filter(x => isBid(x.c));
  const open = bids[0] || null;
  const ours = calls.filter(x => side(x.s) === side(me)), theirs = calls.filter(x => side(x.s) !== side(me));
  const lb = BR.lastBidInfo(calls);
  const myCalls = calls.filter(x => x.s === me).map(x => x.c), pdCalls = calls.filter(x => x.s === pd).map(x => x.c);
  const myBids = myCalls.filter(isBid), pdBids = pdCalls.filter(isBid);
  const oppBids = theirs.filter(x => isBid(x.c)).map(x => x.c);
  const rho = calls.length ? calls[calls.length - 1] : null;
  const oi = open ? calls.indexOf(open) : -1;
  const myAfter = oi < 0 ? [] : calls.slice(oi + 1).filter(x => x.s === me).map(x => x.c), pdAfter = oi < 0 ? [] : calls.slice(oi + 1).filter(x => x.s === pd).map(x => x.c);
  return { calls, me, pd, open, myAfter, pdAfter, opener: open ? open.s : -1, ours, theirs, lb, myCalls, pdCalls, myBids, pdBids, oppBids, rho,
    weOpened: open && side(open.s) === side(me), oppsBid: oppBids.length > 0, n: calls.length };
}

/* ---------- rule helpers ---------- */
const H = (lo, hi) => [lo, hi == null ? 37 : hi];
function sh(o) { return Object.assign({ h: [0, 37], mn: [0, 0, 0, 0], mx: [13, 13, 13, 13] }, o); }
const mn = (s, n, base) => { const a = (base || [0, 0, 0, 0]).slice(); a[s] = n; return a; };
const mx = (s, n, base) => { const a = (base || [13, 13, 13, 13]).slice(); a[s] = n; return a; };
// 条件が分布点（dp：サポートポイント、tp：長さの点）を使う規則は、見せる HCP の下限を分布点の分だけ下げる（説明と推論が実際の手と食い違わないように）
// （h は推論用の幅、hd は画面に出す本来の幅：分布点を数える規則では、推論の下限だけ下げ、表示はもとの点数のまま）
const R = (c, t, show, k, v) => { const o = sh(show || {}); if (/\.(dp|tp)\b/.test(String(t)) && o.h[0] > 0) { o.hd = o.h.slice(); o.h = [Math.max(0, o.h[0] - 4), o.h[1]]; } return { c, t, sh: o, k, v: v || {} }; };
const P = (k, show) => R(PASS, () => true, show || {}, k || 'pass');

/* ---------- openings ---------- */
function openings(pos) {
  const L = [];
  // 1st / 2nd seat need 12 (or 11 with the rule of 20), 3rd seat may open a little lighter, 4th seat: rule of 15
  const can = f => pos === 3 ? f.hcp >= 12 && f.hcp + f.L[3] >= 15 : pos === 2 ? f.hcp >= 11 || (f.hcp >= 10 && f.r20) : f.hcp >= 12 || (f.hcp >= 10 && f.r20);   // the Rule of 20
  L.push(R(bid(2, 0), f => f.hcp >= 22, { h: H(22), f: 2, cv: '2c' }, 'o2c'));
  L.push(R(bid(2, 4), f => f.bal && f.hcp >= 20 && f.hcp <= 21, { h: H(20, 21), bal: 1 }, 'o2n'));
  L.push(R(bid(1, 4), f => f.bal && f.hcp >= 15 && f.hcp <= 17, { h: H(15, 17), bal: 1 }, 'o1n'));
  // 1♠ / 1♥: 5+ cards (5–5: the higher, 6–5: the longer)
  L.push(R(bid(1, 3), f => can(f) && f.hcp <= 21 && f.L[3] >= 5 && f.L[3] >= f.L[2], { h: H(10, 21), mn: mn(3, 5) }, 'o1M', { s: 3 }));
  L.push(R(bid(1, 2), f => can(f) && f.hcp <= 21 && f.L[2] >= 5, { h: H(10, 21), mn: mn(2, 5) }, 'o1M', { s: 2 }));
  // the minors: the longer; 4–4 → 1♦, 3–3 → 1♣
  L.push(R(bid(1, 1), f => can(f) && f.hcp <= 21 && f.L[1] >= 3 && (f.L[1] > f.L[0] || (f.L[1] === 4 && f.L[0] === 4)), { h: H(10, 21), mn: mn(1, 3), mx: [13, 13, 4, 4] }, 'o1m', { s: 1 }));
  L.push(R(bid(1, 0), f => can(f) && f.hcp <= 21, { h: H(10, 21), mn: mn(0, 2), mx: [13, 13, 4, 4] }, 'o1m', { s: 0 }));
  // weak twos and preempts (not in 4th seat)
  if (pos < 3) {
    for (const s of [3, 2, 1]) L.push(R(bid(2, s), f => f.L[s] === 6 && f.hcp >= 5 && f.hcp <= 10 && f.good[s] && !(MAJ(s) ? f.L[5 - s] >= 4 : (f.L[2] >= 4 || f.L[3] >= 4)), { h: H(5, 10), mn: mn(s, 6), mx: mx(s, 6) }, 'weak2', { s }));
    for (const s of [3, 2]) L.push(R(bid(4, s), f => f.L[s] >= 8 && f.hcp >= 5 && f.hcp <= 10, { h: H(5, 10), mn: mn(s, 8) }, 'pre4', { s }));
    for (const s of [3, 2, 1, 0]) L.push(R(bid(3, s), f => f.L[s] >= 7 && f.hcp >= 5 && f.hcp <= 10, { h: H(5, 10), mn: mn(s, 7) }, 'pre3', { s }));
  }
  L.push(P('opass', { h: H(0, pos === 2 ? 10 : 11) }));
  return L;
}

/* ---------- responses to partner's opening (RHO passed) ---------- */
function respond(o, ctx) {
  const L = [], ol = level(o), os = strainOf(o);
  if (o === bid(1, 4)) {   // 1NT: Stayman, transfers
    L.push(R(bid(2, 1), f => f.L[2] >= 5 && f.L[2] >= f.L[3], { mn: mn(2, 5), cv: 'xfer', f: 1 }, 'xferH'));
    L.push(R(bid(2, 2), f => f.L[3] >= 5, { mn: mn(3, 5), cv: 'xfer', f: 1 }, 'xferS'));
    L.push(R(bid(2, 0), f => f.hcp >= 8 && (f.L[2] === 4 || f.L[3] === 4) && f.L.slice().sort().join('') !== '3334', { h: H(8), cv: 'stay', f: 1 }, 'stay'));
    L.push(R(bid(6, 4), f => f.hcp >= 18 && f.hcp <= 19, { h: H(18, 19), bal: 1 }, 'r6n'));
    L.push(R(bid(4, 4), f => f.hcp >= 16 && f.hcp <= 17, { h: H(16, 17), bal: 1, cv: 'quant' }, 'r4nq'));
    L.push(R(bid(3, 4), f => f.hcp >= 10 && f.hcp <= 15, { h: H(10, 15) }, 'r3n'));
    L.push(R(bid(2, 4), f => f.hcp >= 8 && f.hcp <= 9, { h: H(8, 9) }, 'r2n'));
    L.push(P('rpass', { h: H(0, 7) }));
    return L;
  }
  if (o === bid(2, 0)) {   // 2♣: 2♦ waiting, positive with a good 5-card suit and 8+
    for (const s of [3, 2]) L.push(R(bid(2, s), f => f.hcp >= 8 && f.L[s] >= 5 && f.good[s], { h: H(8), mn: mn(s, 5), f: 2 }, 'pos2c', { s }));
    L.push(R(bid(2, 1), () => true, { cv: 'wait', f: 1 }, 'wait'));
    return L;
  }
  if (o === bid(2, 4)) {   // 2NT 20–21
    L.push(R(bid(3, 0), f => f.hcp >= 4 && (f.L[2] === 4 || f.L[3] === 4), { h: H(4), cv: 'stay', f: 1 }, 'stay'));
    L.push(R(bid(3, 1), f => f.L[2] >= 5 && f.hcp >= 4, { mn: mn(2, 5), cv: 'xfer', f: 1 }, 'xferH'));
    L.push(R(bid(3, 2), f => f.L[3] >= 5 && f.hcp >= 4, { mn: mn(3, 5), cv: 'xfer', f: 1 }, 'xferS'));
    L.push(R(bid(3, 4), f => f.hcp >= 4 && f.hcp <= 10, { h: H(4, 10) }, 'r3n'));
    L.push(R(bid(4, 4), f => f.hcp >= 11 && f.hcp <= 12, { h: H(11, 12), cv: 'quant' }, 'r4nq'));
    L.push(R(bid(6, 4), f => f.hcp >= 13, { h: H(13) }, 'r6n'));
    L.push(P('rpass', { h: H(0, 3) }));
    return L;
  }
  if (ol === 2 && os < 4) {   // weak two
    L.push(R(bid(4, os), f => MAJ(os) && f.L[os] >= 3 && f.hcp >= 15, { h: H(15), mn: mn(os, 3) }, 'raiseG', { s: os }));
    L.push(R(bid(3, 4), f => f.hcp >= 16 && f.bal, { h: H(16), bal: 1 }, 'r3n'));
    L.push(R(bid(3, os), f => f.L[os] >= 3 && f.hcp <= 14, { mn: mn(os, 3) }, 'raiseP', { s: os }));
    L.push(P('rpass'));
    return L;
  }
  if (ol >= 3) {   // preempt
    if (os < 4 && ol === 3) {
      if (MAJ(os)) L.push(R(bid(4, os), f => f.L[os] >= 2 && f.hcp >= 14, { h: H(14), mn: mn(os, 2) }, 'raiseG', { s: os }));
      L.push(R(bid(3, 4), f => f.hcp >= 15 && f.stop.filter(Boolean).length >= 3, { h: H(15) }, 'r3n'));
      L.push(R(bid(4, os), f => f.L[os] >= 3 && f.hcp <= 13, { mn: mn(os, 3) }, 'raiseP', { s: os }));
    }
    L.push(P('rpass'));
    return L;
  }
  // 1 of a suit
  const s0 = os;
  if (MAJ(s0)) {
    const M = s0, other = 5 - M;
    L.push(R(bid(2, 4), f => f.L[M] >= 4 && f.dp >= 13, { h: H(13), mn: mn(M, 4), f: 2, cv: 'jac' }, 'jac2n', { s: M }));
    L.push(R(bid(4, M), f => f.L[M] >= 5 && f.hcp <= 9 && f.sp >= 2, { h: H(0, 9), mn: mn(M, 5) }, 'raise4w', { s: M }));
    L.push(R(bid(3, M), f => f.L[M] >= 4 && f.dp >= 10 && f.dp <= 12, { h: H(10, 12), mn: mn(M, 4) }, 'limit', { s: M }));
    L.push(R(bid(2, M), f => f.L[M] >= 3 && f.dp >= 6 && f.dp <= 10, { h: H(6, 10), mn: mn(M, 3) }, 'raise1', { s: M }));
    if (M === 2) L.push(R(bid(1, 3), f => f.L[3] >= 4 && f.hcp >= 6, { h: H(6), mn: mn(3, 4), f: 1 }, 'new1', { s: 3 }));
    // two over one (10+)
    for (const s of [1, 0, 2].filter(x => x < M)) L.push(R(bid(2, s), f => f.hcp >= 10 && f.L[s] >= (s === 2 ? 5 : 4) && f.L[s] >= Math.max(...[0, 1, 2].filter(x => x < M).map(x => f.L[x])) && !(f.L[M] >= 3 && f.hcp <= 12 && false), { h: H(10), mn: mn(s, s === 2 ? 5 : 4), f: 1 }, 'new2', { s }));
    L.push(R(bid(3, M), f => f.L[M] === 3 && f.dp >= 11 && f.dp <= 12, { h: H(11, 12), mn: mn(M, 3) }, 'limit', { s: M }));
    L.push(R(bid(1, 4), f => f.hcp >= 6 && f.hcp <= 10, { h: H(6, 10), mx: mx(M, 3) }, 'r1n'));
    // 11+ with no suit to show and no 4-card fit: a new minor on three cards (forcing), the longer one
    for (const s of [0, 1]) L.push(R(bid(2, s), f => f.hcp >= 10 && f.L[s] >= 3 && f.L[s] >= f.L[1 - s], { h: H(10), mn: mn(s, 3), f: 1 }, 'new2', { s }));
    for (const s of [0, 1]) L.push(R(bid(2, s), f => f.hcp >= 10 && f.L[s] >= 3, { h: H(10), mn: mn(s, 3), f: 1 }, 'new2', { s }));
    L.push(R(bid(1, 4), f => f.hcp >= 6, { h: H(6, 12) }, 'r1n'));
    L.push(P('rpass', { h: H(0, 5) }));
    return L;
  }
  // 1♣ / 1♦: majors first (up the line with 4-4), then raises, NT
  const m = s0;
  L.push(R(bid(1, 1), f => m === 0 && f.hcp >= 6 && f.L[1] >= 4 && f.L[1] > Math.max(f.L[2], f.L[3]) && f.L[1] >= 5 , { h: H(6), mn: mn(1, 4), f: 1 }, 'new1', { s: 1 }));
  L.push(R(bid(1, 2), f => f.hcp >= 6 && f.L[2] >= 4 && f.L[2] >= f.L[3] && !(f.L[3] >= 5 && f.L[3] > f.L[2]), { h: H(6), mn: mn(2, 4), f: 1 }, 'new1', { s: 2 }));
  L.push(R(bid(1, 3), f => f.hcp >= 6 && f.L[3] >= 4, { h: H(6), mn: mn(3, 4), f: 1 }, 'new1', { s: 3 }));
  if (m === 0) L.push(R(bid(1, 1), f => f.hcp >= 6 && f.L[1] >= 4, { h: H(6), mn: mn(1, 4), f: 1, mx: [13, 13, 3, 3] }, 'new1', { s: 1 }));
  if (m === 1) L.push(R(bid(2, 0), f => f.hcp >= 10 && f.L[0] >= 4, { h: H(10), mn: mn(0, 4), mx: [13, 13, 3, 3], f: 1 }, 'new2', { s: 0 }));
  L.push(R(bid(3, 4), f => f.bal && f.hcp >= 16 && f.hcp <= 17, { h: H(16, 17), bal: 1, mx: [13, 13, 3, 3] }, 'r3nm'));
  L.push(R(bid(2, 4), f => f.bal && f.hcp >= 13 && f.hcp <= 15, { h: H(13, 15), bal: 1, mx: [13, 13, 3, 3], f: 2 }, 'r2nm'));
  L.push(R(bid(3, m), f => f.L[m] >= (m ? 4 : 5) && f.hcp >= 10 && f.hcp <= 12, { h: H(10, 12), mn: mn(m, m ? 4 : 5), mx: [13, 13, 3, 3] }, 'limit', { s: m }));
  L.push(R(bid(2, m), f => f.L[m] >= (m ? 4 : 5) && f.hcp >= 6 && f.hcp <= 10, { h: H(6, 10), mn: mn(m, m ? 4 : 5), mx: [13, 13, 3, 3] }, 'raise1', { s: m }));
  L.push(R(bid(1, 4), f => f.hcp >= 6 && f.hcp <= 10, { h: H(6, 10), mx: [13, 13, 3, 3] }, 'r1n'));
  // the rest (11+ with no 4-card major and no fit): the other minor, then no-trump by strength
  if (m === 1) L.push(R(bid(2, 0), f => f.hcp >= 10 && f.L[0] >= 3, { h: H(10), mn: mn(0, 3), f: 1 }, 'new2', { s: 0 }));
  if (m === 0) L.push(R(bid(1, 1), f => f.hcp >= 6 && f.L[1] >= 3, { h: H(6), mn: mn(1, 3), f: 1 }, 'new1', { s: 1 }));
  L.push(R(bid(3, 4), f => f.hcp >= 16, { h: H(16) }, 'r3nm'));
  L.push(R(bid(2, 4), f => f.hcp >= 11, { h: H(11, 15), f: 2 }, 'r2nm'));
  L.push(R(bid(1, 4), f => f.hcp >= 6, { h: H(6, 12) }, 'r1n'));
  L.push(P('rpass', { h: H(0, 5) }));
  return L;
}

/* ---------- opener's rebid (opponents silent) ---------- */
function rebid(o, r, ctx) {
  const L = [], os = strainOf(o), rl = level(r), rs = strainOf(r);
  // after 1NT: Stayman / transfers
  if (o === bid(1, 4) || o === bid(2, 4)) {
    const lv = level(o);
    if (r === bid(lv + 1, 0)) {   // Stayman
      L.push(R(bid(lv + 1, 2), f => f.L[2] >= 4, { mn: mn(2, 4) }, 'stayH'));
      L.push(R(bid(lv + 1, 3), f => f.L[3] >= 4, { mn: mn(3, 4), mx: mx(2, 3) }, 'stayS'));
      L.push(R(bid(lv + 1, 1), () => true, { mx: [13, 13, 3, 3], cv: 'stayNo' }, 'stayNo'));
      return L;
    }
    if (r === bid(lv + 1, 1) || r === bid(lv + 1, 2)) {   // transfer: complete it
      const M = r === bid(lv + 1, 1) ? 2 : 3;
      L.push(R(bid(lv + 1, M), () => true, { mn: mn(M, 2) }, 'xferDone', { s: M }));
      return L;
    }
    if (r === bid(lv + 1, 4) || r === bid(2, 4)) { L.push(R(bid(3, 4), f => f.hcp >= (lv === 1 ? 16 : 20), { h: H(16) }, 'acc3n')); L.push(P('decline')); return L; }
    if (r === bid(4, 4)) { L.push(R(bid(6, 4), f => f.hcp >= (lv === 1 ? 16 : 21), { h: H(16) }, 'acc6n')); L.push(P('decline')); return L; }
    L.push(P('pass'));
    return L;
  }
  if (o === bid(2, 0)) {   // 2♣ – 2♦: 2NT 22–24 or a natural suit
    if (r === bid(2, 1)) {
      L.push(R(bid(2, 4), f => f.bal && f.hcp <= 24, { h: H(22, 24), bal: 1 }, 'c2n'));
      L.push(R(bid(3, 4), f => f.bal, { h: H(25), bal: 1 }, 'c3n'));
      for (const s of [3, 2]) L.push(R(bid(2, s), f => f.L[s] >= 5 && f.L[s] >= Math.max(f.L[0], f.L[1]), { mn: mn(s, 5), f: 2 }, 'nat5', { s }));
      for (const s of [0, 1]) L.push(R(bid(3, s), f => f.L[s] >= 5, { mn: mn(s, 5), f: 2 }, 'nat5', { s }));
      // no five-card suit and not balanced (4-4-4-1, 4-4-5-0 …): the cheapest four-card suit, else 2NT
      for (const s of [2, 3]) L.push(R(bid(2, s), f => f.L[s] >= 4, { mn: mn(s, 4), f: 2 }, 'natGen', { s }));
      for (const s of [0, 1]) L.push(R(bid(3, s), f => f.L[s] >= 4, { mn: mn(s, 4), f: 2 }, 'natGen', { s }));
      L.push(R(bid(2, 4), () => true, { h: H(22) }, 'c2n'));
    } else if (isBid(r)) {   // a positive response (game forcing): support, a five-card suit of my own, else no-trump
      const ps = strainOf(r);
      if (ps < 4) {
        L.push(R(bid(MAJ(ps) && rl === 2 ? 3 : rl + 1, ps), f => f.L[ps] >= 3, { mn: mn(ps, 3), f: 2 }, 'support', { s: ps }));
      }
      for (const s of [3, 2, 1, 0]) { const b = bid(level(r) + (s > ps ? 0 : 1), s); if (s !== ps && b > r && level(b) <= 3) L.push(R(b, f => f.L[s] >= 5, { mn: mn(s, 5), f: 2 }, 'nat5', { s })); }
      if (r < bid(2, 4)) L.push(R(bid(2, 4), f => f.bal || f.semi, { h: H(22), bal: 1 }, 'c2n'));
      L.push(R(bid(3, 4), () => true, { h: H(22) }, 'c3n'));
    }
    return L;
  }
  // after Jacoby 2NT
  if (r === bid(2, 4) && MAJ(os) && level(o) === 1) {
    L.push(R(bid(3, os), f => f.hcp >= 15, { h: H(15) }, 'jacStrong', { s: os }));
    L.push(R(bid(4, os), () => true, { h: H(10, 14) }, 'jacMin', { s: os }));
    return L;
  }
  if (level(o) !== 1 || os === 4) return null;
  // raises of opener's suit
  if (rs === os && rl === 2) {   // single raise: game try / game
    L.push(R(bid(4, os), f => MAJ(os) && f.tp >= 18, { h: H(18) }, 'raiseG', { s: os }));
    L.push(R(bid(3, os), f => f.tp >= 16, { h: H(15) }, 'gtry', { s: os }));
    L.push(R(bid(3, 4), f => !MAJ(os) && f.hcp >= 18 && f.bal, { h: H(18) }, 'r3n'));
    L.push(P('min', { h: H(11, 15) }));
    return L;
  }
  if (rs === os && rl === 3) {   // limit raise
    L.push(R(bid(4, os), f => MAJ(os) && f.tp >= 14, { h: H(14) }, 'acceptG', { s: os }));
    L.push(R(bid(3, 4), f => !MAJ(os) && f.hcp >= 14, { h: H(14) }, 'r3n'));
    L.push(P('min', { h: H(11, 13) }));
    return L;
  }
  if (rs === os && rl === 4) { L.push(P('pass')); return L; }
  if (r === bid(1, 4)) {   // 1x – 1NT
    L.push(R(bid(3, 4), f => f.hcp >= 18 && f.semi, { h: H(18, 19) }, 'r3n'));
    L.push(R(bid(2, 4), f => f.hcp >= 18 && f.hcp <= 19 && f.bal, { h: H(18, 19), bal: 1 }, 'inv2n'));
    L.push(R(bid(3, os), f => f.L[os] >= 6 && f.tp >= 16, { h: H(16), mn: mn(os, 6) }, 'jumpRe', { s: os }));
    for (const s of [3, 2, 1, 0]) if (s !== os) L.push(R(bid(s > os ? 2 : 2, s), f => f.L[s] >= 4 && f.hcp >= (s > os ? 17 : 11) && f.L[os] >= f.L[s] && !(s > os && level(bid(2, s)) === 2 && f.hcp < 17), { mn: mn(s, 4), h: H(s > os ? 17 : 11) }, s > os ? 'reverse' : 'new2o', { s }));
    L.push(R(bid(2, os), f => f.L[os] >= 6, { mn: mn(os, 6), h: H(10, 15) }, 'rebid6', { s: os }));
    L.push(P('min', { h: H(11, 14), bal: 1 }));
    return L;
  }
  if (rl === 1 && rs < 4) {   // a new suit at the one level (forcing)
    const ns = rs;
    L.push(R(bid(4, ns), f => MAJ(ns) && f.L[ns] >= 4 && f.dp >= 19, { h: H(19), mn: mn(ns, 4) }, 'raise4o', { s: ns }));
    L.push(R(bid(3, ns), f => f.L[ns] >= 4 && f.dp >= 16 && f.dp <= 18, { h: H(16, 18), mn: mn(ns, 4) }, 'jumpRaise', { s: ns }));
    L.push(R(bid(2, ns), f => f.L[ns] >= 4 && f.dp <= 15, { h: H(11, 15), mn: mn(ns, 4) }, 'raise1o', { s: ns }));
    // a new suit at the one level
    for (const s of [2, 3]) if (s > ns && s !== os) L.push(R(bid(1, s), f => f.L[s] >= 4 && f.hcp <= 18 && !f.bal, { mn: mn(s, 4) }, 'new1o', { s }));
    L.push(R(bid(1, 4), f => f.bal && f.hcp <= 14, { h: H(10, 14), bal: 1 }, 'r1no'));
    L.push(R(bid(2, 4), f => f.bal && f.hcp >= 18 && f.hcp <= 19, { h: H(18, 19), bal: 1 }, 'r2no'));
    for (const s of [2, 3]) if (s > ns && s !== os) L.push(R(bid(1, s), f => f.L[s] >= 4 && f.hcp <= 18, { mn: mn(s, 4) }, 'new1o', { s }));
    L.push(R(bid(3, os), f => f.L[os] >= 6 && f.tp >= 16, { h: H(16), mn: mn(os, 6) }, 'jumpRe', { s: os }));
    for (const s of [0, 1, 2, 3]) if (s !== os && s !== ns && s < os) L.push(R(bid(2, s), f => f.L[s] >= 4, { mn: mn(s, 4) }, 'new2o', { s }));
    for (const s of [1, 2, 3]) if (s !== os && s !== ns && s > os) L.push(R(bid(2, s), f => f.L[s] >= 4 && f.hcp >= 17, { mn: mn(s, 4), h: H(17), f: 1 }, 'reverse', { s }));
    L.push(R(bid(2, os), f => f.L[os] >= 6, { mn: mn(os, 6), h: H(10, 15) }, 'rebid6', { s: os }));
    L.push(R(bid(1, 4), () => true, { h: H(10, 17) }, 'r1no'));
    L.push(R(bid(2, os), () => true, { mn: mn(os, 5) }, 'rebid6', { s: os }));
    return L;
  }
  if (rl === 2 && rs < 4 && rs !== os) {   // two over one: forcing
    const ns = rs;
    L.push(R(bid(2, os), f => f.L[os] >= 6, { mn: mn(os, 6) }, 'rebid6', { s: os }));
    if (MAJ(ns)) L.push(R(bid(3, ns), f => f.L[ns] >= 3, { mn: mn(ns, 3) }, 'support', { s: ns }));
    for (const s of [3, 2]) if (s !== os && s !== ns && bid(2, s) > r) L.push(R(bid(2, s), f => f.L[s] >= 4, { mn: mn(s, 4) }, 'new2o', { s }));
    L.push(R(bid(3, 4), f => f.bal && f.hcp >= 15, { h: H(15), bal: 1 }, 'r3n'));
    L.push(R(bid(2, 4), f => f.bal || f.semi, { h: H(10, 17) }, 'r2no'));
    if (MIN(ns)) L.push(R(bid(3, ns), f => f.L[ns] >= 4, { mn: mn(ns, 4) }, 'support', { s: ns }));
    L.push(R(bid(2, os), f => f.L[os] >= 5, { mn: mn(os, 5) }, 'rebid6', { s: os }));
    L.push(R(bid(2, 4), () => true, { h: H(10, 17) }, 'r2no'));
    return L;
  }
  if (r === bid(2, 4) && MIN(os)) { L.push(R(bid(3, 4), f => f.hcp <= 17, {}, 'r3n')); L.push(R(bid(3, 4), () => true, {}, 'r3n')); return L; }
  if (r === bid(3, 4)) { L.push(P('pass')); return L; }
  return null;
}

/* ---------- responder's second call after a 1NT / 2NT start (Stayman, transfers) ---------- */
function afterNT(ctx, f) {
  const c = ctx.calls.filter(x => side(x.s) === side(ctx.me)).map(x => x.c).filter(isBid);
  const o = c[0], r = c[1], re = c[2], lv = level(o);
  if (c.length !== 3 || ctx.myAfter.filter(isBid).length !== 1) return null;
  if (f.hcp >= (lv === 1 ? 16 : 12)) return null;   // slam interest: the captain (Blackwood) takes over
  const L = [];
  if (r === bid(lv + 1, 0)) {   // after Stayman
    const fitS = re === bid(lv + 1, 3) ? 3 : re === bid(lv + 1, 2) ? 2 : -1;
    const game = lv === 1 ? 10 : 4, inv = lv === 1 ? 8 : 99;
    if (fitS >= 0 && f.L[fitS] >= 4) {
      L.push(R(bid(4, fitS), g => g.hcp >= game, { h: H(game), mn: mn(fitS, 4) }, 'raiseG', { s: fitS }));
      L.push(R(bid(3, fitS), g => g.hcp >= inv && g.hcp < game, { h: H(inv, game - 1), mn: mn(fitS, 4) }, 'inv3', { s: fitS }));
    }
    if (lv === 1 && re === bid(2, 2) && f.L[3] >= 4) L.push(R(bid(2, 3), g => g.hcp >= 8 && g.hcp <= 9, { h: H(8, 9), mn: mn(3, 4) }, 'inv2s'));
    L.push(R(bid(3, 4), g => g.hcp >= game, { h: H(game) }, 'r3n'));
    L.push(R(bid(2, 4), g => lv === 1 && g.hcp >= 8, { h: H(8, 9) }, 'r2n'));
    L.push(P('pass'));
    return L;
  }
  if (r === bid(lv + 1, 1) || r === bid(lv + 1, 2)) {   // after a transfer
    const M = r === bid(lv + 1, 1) ? 2 : 3, game = lv === 1 ? 10 : 4, inv = lv === 1 ? 8 : 99;
    L.push(R(bid(4, M), g => g.L[M] >= 6 && g.hcp >= game, { h: H(game), mn: mn(M, 6) }, 'raiseG', { s: M }));
    L.push(R(bid(3, 4), g => g.L[M] === 5 && g.hcp >= game, { h: H(game), mn: mn(M, 5) }, 'choice', { s: M }));
    L.push(R(bid(3, M), g => lv === 1 && g.L[M] >= 6 && g.hcp >= inv, { h: H(8, 9), mn: mn(M, 6) }, 'inv3', { s: M }));
    L.push(R(bid(2, 4), g => lv === 1 && g.L[M] === 5 && g.hcp >= inv, { h: H(8, 9), mn: mn(M, 5) }, 'r2n'));
    L.push(P('signoff', { h: H(0, 7), mn: mn(M, 5) }));
    return L;
  }
  return null;
}

/* ---------- competition: overcalls, takeout doubles, 1NT overcall ---------- */
function overcalls(ctx) {
  const L = [], ob = ctx.lb.bid, os = strainOf(ob), ol = level(ob);
  if (ol >= 3) {   // over a preempt
    L.push(R(bid(3, 4), f => f.hcp >= 16 && f.stop[os] && f.semi, { h: H(16), bal: 1 }, 'ov3n'));
    L.push(R(DBL, f => f.hcp >= 14 && f.L[os] <= 2 && [0, 1, 2, 3].every(s => s === os || f.L[s] >= 3), { h: H(14), mx: mx(os, 2), cv: 'tox' }, 'tox'));
    for (const s of [3, 2, 1, 0]) if (s !== os) { const lv = bid(ol, s) > ob ? ol : ol + 1; if (lv <= 4) L.push(R(bid(lv, s), f => f.L[s] >= 6 && f.hcp >= 13 && f.good[s], { h: H(13), mn: mn(s, 6) }, 'ovc', { s })); }
    L.push(P('pass'));
    return L;
  }
  if (os === 4) {   // over 1NT: natural, penalty double
    L.push(R(DBL, f => f.hcp >= 15, { h: H(15), cv: 'pen' }, 'penNT'));
    for (const s of [3, 2, 1, 0]) L.push(R(bid(2, s), f => f.L[s] >= 6 && f.hcp >= 8 && f.good[s], { h: H(8, 14), mn: mn(s, 6) }, 'ovc', { s }));
    L.push(P('pass'));
    return L;
  }
  // 1NT overcall 15–18 with a stopper
  if (ol === 1) L.push(R(bid(1, 4), f => f.bal && f.hcp >= 15 && f.hcp <= 18 && f.stop[os], { h: H(15, 18), bal: 1 }, 'ov1n'));
  // strong double: 17+ any shape
  const toxOk = f => (f.hcp >= 12 && f.L[os] <= 2 && [0, 1, 2, 3].every(s => s === os || f.L[s] >= 3)) || (f.hcp >= 12 && f.L[os] <= 1 && [0, 1, 2, 3].filter(s => s !== os).every(s => f.L[s] >= 3));
  // overcalls: 5+ cards, 8–16 at the one level, 10–16 at two
  for (const s of [3, 2, 1, 0]) {
    if (s === os) continue;
    const lv = bid(ol, s) > ob ? ol : ol + 1;
    if (lv > 2) continue;
    if (lv === 1) L.push(R(bid(1, s), f => f.L[s] >= 5 && f.hcp >= 8 && f.hcp <= 16 && (f.good[s] || f.hcp >= 11) && f.L[s] >= Math.max(...[0, 1, 2, 3].filter(x => x !== os && x !== s && bid(ol, x) > ob).map(x => f.L[x]), 0), { h: H(8, 16), mn: mn(s, 5) }, 'ovc', { s }));
    else {
      L.push(R(bid(lv + 1, s), f => f.L[s] >= 6 && f.hcp >= 5 && f.hcp <= 10 && f.good[s] && lv + 1 <= 3, { h: H(5, 10), mn: mn(s, 6) }, 'wjo', { s }));
      L.push(R(bid(lv, s), f => f.L[s] >= 5 && f.hcp >= 10 && f.hcp <= 16 && (f.good[s] || f.L[s] >= 6), { h: H(10, 16), mn: mn(s, 5) }, 'ovc', { s }));
    }
    if (lv === 1) L.push(R(bid(2, s), f => f.L[s] >= 6 && f.hcp >= 5 && f.hcp <= 10 && f.good[s], { h: H(5, 10), mn: mn(s, 6) }, 'wjo', { s }));
  }
  L.push(R(DBL, f => toxOk(f) || f.hcp >= 17, { h: H(12), mx: mx(os, 4), cv: 'tox' }, 'tox'));
  L.push(P('pass', { h: H(0, 16) }));
  return L;
}
// partner overcalled or doubled (the advancer)
function advance(ctx, f) {
  const L = [], pc = ctx.pdCalls[ctx.pdCalls.length - 1], ob = ctx.oppBids[ctx.oppBids.length - 1], os = strainOf(ob), lb = ctx.lb.bid;
  if (pc === DBL && ctx.pdCalls.length === 1) {   // takeout double: bid the best unbid suit (majors first)
    const cand = [3, 2, 1, 0].filter(s => s !== os);
    const best = cand.reduce((b, s) => (f.L[s] + (MAJ(s) ? .5 : 0)) > (f.L[b] + (MAJ(b) ? .5 : 0)) ? s : b, cand[0]);
    const cheap = s => bid(lb >= 0 && bid(level(lb), s) > lb ? level(lb) : level(lb) + 1, s);
    if (ctx.rho && isBid(ctx.rho.c) && f.hcp <= 5) { L.push(P('pass')); return L; }
    L.push(R(bid(3, 4), g => g.hcp >= 13 && g.stop[os] && g.bal, { h: H(13), bal: 1 }, 'r3n'));
    if (MAJ(best)) L.push(R(bid(4, best), g => g.hcp >= 12 && g.L[best] >= 4, { h: H(12), mn: mn(best, 4) }, 'advG', { s: best }));
    L.push(R(bid(level(cheap(best)) + 1, best), g => g.hcp >= 9 && g.hcp <= 11 && level(cheap(best)) + 1 <= 3, { h: H(9, 11), mn: mn(best, 3) }, 'advJ', { s: best }));
    L.push(R(bid(1, 4), g => level(lb) === 1 && g.hcp >= 6 && g.hcp <= 10 && g.stop[os] && g.L[best] <= 4, { h: H(6, 10) }, 'adv1n'));
    L.push(R(cheap(best), () => true, { h: H(0, 15), mn: mn(best, 3) }, 'advC', { s: best }));
    return L;
  }
  if (isBid(pc) && ctx.pdBids.length === 1 && !ctx.weOpened) {   // partner overcalled
    const ps = strainOf(pc);
    if (ps < 4) {
      L.push(R(bid(4, ps), g => MAJ(ps) && g.L[ps] >= 3 && g.dp >= 13 && bid(4, ps) > lb, { h: H(13), mn: mn(ps, 3) }, 'raiseG', { s: ps }));
      L.push(R(bid(level(pc) + 1, ps), g => g.L[ps] >= 3 && g.dp >= 7 && g.dp <= 12 && bid(level(pc) + 1, ps) > lb, { h: H(7, 12), mn: mn(ps, 3) }, 'raise1', { s: ps }));
    }
    L.push(R(bid(3, 4), g => g.hcp >= 14 && g.stop[os] && bid(3, 4) > lb, { h: H(14) }, 'r3n'));
    L.push(R(bid(1, 4), g => g.hcp >= 8 && g.hcp <= 11 && g.stop[os] && bid(1, 4) > lb, { h: H(8, 11) }, 'adv1n'));
    for (const s of [3, 2, 1, 0]) if (s !== os && s !== ps) { const lv = bid(level(lb), s) > lb ? level(lb) : level(lb) + 1; if (lv <= 2) L.push(R(bid(lv, s), g => g.L[s] >= 5 && g.hcp >= 9 && g.good[s], { h: H(9), mn: mn(s, 5) }, 'nat5', { s })); }
    L.push(P('pass'));
    return L;
  }
  return null;
}
// we opened, RHO overcalled (or doubled): responder
function respondOver(o, ctx, f) {
  const L = [], rc = ctx.rho.c, lb = ctx.lb.bid, os = strainOf(o);
  if (rc === DBL) {   // opener's suit doubled: redouble with 10+, raises as usual (a little weaker)
    if (level(o) >= 2 && os < 4 && o !== bid(2, 0)) {   // a doubled preempt / weak two / 2♣ etc.: no redouble — raise with a fit (game with 15+), else pass
      if (level(o) <= 3 && MAJ(os)) L.push(R(bid(4, os), g => g.L[os] >= 2 && g.hcp >= 14, { h: H(14), mn: mn(os, 2) }, 'raiseG', { s: os }));
      L.push(R(bid(level(o) + 1, os), g => g.L[os] >= 3 && g.hcp <= 13 && level(o) + 1 <= 4, { mn: mn(os, 3) }, 'raiseP', { s: os }));
      L.push(P('pass'));
      return L;
    }
    L.push(R(RDBL, g => g.hcp >= 10 && level(o) === 1, { h: H(10), cv: 'rdbl' }, 'rdbl'));
    if (os < 4) { L.push(R(bid(level(o) + 1, os), g => g.L[os] >= (MAJ(os) ? 3 : 5) && g.dp >= 5 && g.dp <= 9, { h: H(5, 9), mn: mn(os, MAJ(os) ? 3 : 5) }, 'raise1', { s: os })); }
    for (const s of [3, 2]) if (s !== os && bid(1, s) > o) L.push(R(bid(1, s), g => g.L[s] >= 4 && g.hcp >= 6, { h: H(6, 9), mn: mn(s, 4) }, 'new1', { s }));
    L.push(P('pass'));
    return L;
  }
  const xs = strainOf(rc);   // their suit
  if (os < 4 && level(o) === 1) {
    if (MAJ(os)) {
      L.push(R(bid(4, os), g => g.L[os] >= 4 && g.dp >= 13 && bid(4, os) > lb, { h: H(13), mn: mn(os, 4) }, 'raiseG', { s: os }));
      if (xs < 4) L.push(R(bid(level(rc) + 1, xs), g => g.L[os] >= 3 && g.dp >= 10 && g.dp <= 12 && bid(level(rc) + 1, xs) > lb, { h: H(10, 12), mn: mn(os, 3), cv: 'cue', f: 1 }, 'cueRaise', { s: os }));
      L.push(R(bid(2, os), g => g.L[os] >= 3 && g.dp >= 6 && g.dp <= 9 && bid(2, os) > lb, { h: H(6, 9), mn: mn(os, 3) }, 'raise1', { s: os }));
    }
    // negative double: 6+ with the unbid major(s)
    if (xs < 4 && level(rc) <= 2) {
      const unb = [2, 3].filter(s => s !== os && s !== xs);
      if (unb.length) L.push(R(DBL, g => g.hcp >= 6 && unb.every(s => g.L[s] >= 4) && !(MAJ(os) && g.L[os] >= 3), { h: H(6), mn: unb.reduce((a, s) => mn(s, 4, a), [0, 0, 0, 0]), cv: 'neg' }, 'negx'));
    }
    if (xs < 4) L.push(R(bid(3, 4), g => g.hcp >= 13 && g.stop[xs] && g.semi, { h: H(13), bal: 1 }, 'r3n'));
    if (xs < 4) L.push(R(bid(level(rc) === 1 ? 1 : 2, 4), g => g.hcp >= (level(rc) === 1 ? 8 : 11) && g.hcp <= 12 && g.stop[xs] && bid(level(rc) === 1 ? 1 : 2, 4) > lb, { h: H(8, 12) }, 'rNTs'));
    for (const s of [3, 2, 1, 0]) if (s !== os && s !== xs) { const lv = bid(level(lb), s) > lb ? level(lb) : level(lb) + 1; if (lv <= 2) L.push(R(bid(lv, s), g => g.L[s] >= 5 && g.hcp >= (lv === 1 ? 6 : 10), { h: H(lv === 1 ? 6 : 10), mn: mn(s, 5), f: 1 }, lv === 1 ? 'new1' : 'new2', { s })); }
    if (MIN(os)) L.push(R(bid(level(lb) === 1 || bid(2, os) > lb ? 2 : 3, os), g => g.L[os] >= 5 && g.hcp >= 6 && g.hcp <= 10, { h: H(6, 10), mn: mn(os, 5) }, 'raise1', { s: os }));
    L.push(R(DBL, g => xs < 4 && g.hcp >= 10 && g.L[xs] >= 4 && g.stop[xs], { h: H(10), mn: mn(xs < 4 ? xs : 0, 4), cv: 'pen' }, 'penx'));
  }
  L.push(P('pass'));
  return L;
}

/* ---------- slam: Blackwood ---------- */
function blackwood(ctx, f) {
  const c = ctx.calls, last = c[c.length - 1], prev = c[c.length - 2];
  // answering partner's 4NT (not after a NT bid: that is quantitative)
  const pd4 = c.length >= 2 && c[c.length - 2].s === ctx.pd && c[c.length - 2].c === bid(4, 4) && last.c === PASS;
  if (pd4) {
    const prevOurs = ctx.calls.filter(x => side(x.s) === side(ctx.me) && isBid(x.c));
    const quant = prevOurs.length >= 2 && strainOf(prevOurs[prevOurs.length - 2].c) === 4;
    if (!quant) {
      const a = f.aces, ans = a === 0 || a === 4 ? 0 : a;
      return [R(bid(5, ans), () => true, { cv: 'bwAns' }, 'bwAns', { n: a === 0 || a === 4 ? '0/4' : String(a) })];
    }
  }
  // after our 4NT and partner's answer: the slam or 5 of the suit
  const my4 = ctx.myCalls.includes(bid(4, 4)) && ctx.pdCalls.length && level(ctx.pdCalls[ctx.pdCalls.length - 1]) === 5 && isBid(ctx.pdCalls[ctx.pdCalls.length - 1]) && last.c === PASS;
  if (my4 && ctx.myCalls[ctx.myCalls.length - 1] === bid(4, 4)) {
    const ans = strainOf(ctx.pdCalls[ctx.pdCalls.length - 1]);
    let pa = ans === 0 ? (f.aces >= 1 ? 0 : 4) : ans;
    const tot = f.aces + pa, tr = ctx.trump;
    const st = tr == null ? 4 : tr;
    const L = [];
    if (tot === 4 && ctx.combined >= 36) L.push(R(bid(7, st), () => true, {}, 'grand'));
    if (tot >= 3) L.push(R(bid(6, st), () => bid(6, st) > ctx.lb.bid, {}, 'slam'));
    const lv5 = bid(5, st) > ctx.lb.bid ? bid(5, st) : bid(6, st);
    L.push(R(level(lv5) === 5 ? lv5 : PASS, () => true, {}, 'bwStop'));
    return L;
  }
  return null;
}

/* ---------- inferences: what every seat has shown so far ---------- */
function blank() { return { h: [0, 37], mn: [0, 0, 0, 0], mx: [13, 13, 13, 13], bal: 0, f: 0 }; }
function merge(A, B) {
  A.h = [Math.max(A.h[0], B.h[0]), Math.min(A.h[1], B.h[1])];
  if (A.h[0] > A.h[1]) A.h = [B.h[0], B.h[1]];
  for (let s = 0; s < 4; s++) { A.mn[s] = Math.max(A.mn[s], B.mn[s]); A.mx[s] = Math.min(A.mx[s], B.mx[s]); if (A.mn[s] > A.mx[s]) A.mx[s] = A.mn[s]; }
  if (B.bal) A.bal = 1;
  return A;
}
// the rule list for the seat to call (after `calls`); `f` (features) only for the few lists that depend on the hand
function rulesFor(calls, seat, f) {
  const ctx = ctxOf(calls, seat);
  ctx.inf = inferAll(calls);
  const pdInf = ctx.inf[ctx.pd];
  ctx.combined = (f ? f.hcp : 0) + pdInf.h[0] + 2;
  ctx.trump = fitStrain(f, pdInf, ctx);
  let L = null;
  const bw = f ? blackwood(ctx, f) : null;
  if (bw) return { L: bw, ctx };
  if (!ctx.open) L = openings(calls.length);
  else if (ctx.weOpened) {
    const ourBids = ctx.ours.filter(x => isBid(x.c)).map(x => x.c);
    const oppQuiet = !ctx.oppsBid && !ctx.theirs.some(x => x.c === DBL);
    if (ctx.opener === ctx.pd && ctx.myAfter.length === 0) {
      L = (oppQuiet || (ctx.rho && ctx.rho.c === PASS && ctx.theirs.every(x => x.c === PASS))) ? respond(ctx.open.c, ctx) : respondOver(ctx.open.c, ctx, f || feat([]));
    } else if (ctx.opener === ctx.me && ctx.myAfter.length === 0 && ctx.pdAfter.length === 1 && oppQuiet && isBid(ctx.pdAfter[0])) {
      L = rebid(ctx.open.c, ctx.pdAfter[0], ctx);
    } else if (ctx.opener === ctx.pd && ctx.myAfter.length === 1 && oppQuiet && f) L = afterNT(ctx, f);
  } else if (f) {
    // the opponents opened
    const weQuiet = ctx.ours.every(x => x.c === PASS);
    if (weQuiet && ctx.myCalls.length === 0 && ctx.rho && isBid(ctx.rho.c) && side(ctx.rho.s) !== side(ctx.me) && level(ctx.lb.bid) <= 3) L = overcalls(ctx);
    else if (weQuiet && ctx.myCalls.length <= 1 && ctx.oppBids.length && ctx.calls.slice(-2).every(x => x.c === PASS) && level(ctx.lb.bid) <= 2) L = balance(ctx);
    else if (!weQuiet && ctx.myCalls.filter(x => x !== PASS).length === 0) L = advance(ctx, f);
  }
  if (!L) L = captain(ctx, f);
  return { L, ctx };
}
// pass-out seat: balancing a little lighter
function balance(ctx) {
  const L = [], ob = ctx.lb.bid, os = strainOf(ob), ol = level(ob);
  if (os < 4) {
    L.push(R(DBL, f => f.hcp >= 9 && f.L[os] <= 2 && [0, 1, 2, 3].every(s => s === os || f.L[s] >= 3), { h: H(9), mx: mx(os, 2), cv: 'tox' }, 'balx'));
    for (const s of [3, 2, 1, 0]) if (s !== os) { const lv = bid(ol, s) > ob ? ol : ol + 1; if (lv <= 2) L.push(R(bid(lv, s), f => f.L[s] >= 5 && f.hcp >= 7, { h: H(7), mn: mn(s, 5) }, 'balc', { s })); }
  }
  L.push(P('pass'));
  return L;
}
// the best trump suit for our side as far as we can tell (null = no fit → NT)
function fitStrain(f, pdInf, ctx) {
  if (!f) return null;
  let best = null, bl = 0;
  for (const s of [3, 2, 1, 0]) { const n = f.L[s] + pdInf.mn[s]; const sc = n + (MAJ(s) ? .5 : 0); if (n >= 8 && sc > bl) { best = s; bl = sc; } }
  return best;
}
/* the natural "captain" rule for everything else: place the contract from our combined strength, or compete */
function captain(ctx, f) {
  const L = [];
  if (!f) { L.push(P('pass')); return L; }
  const inf = ctx.inf, pd = inf[ctx.pd], lb = ctx.lb;
  const pdLast = ctx.pdCalls.length ? ctx.pdCalls[ctx.pdCalls.length - 1] : null;
  const forcing = pdLast != null && isBid(pdLast) && lastShow(ctx.calls, ctx.pd).f && side(lb.by) === side(ctx.me) && lb.by === ctx.pd;
  const lo = pd.h[0], hi = Math.min(pd.h[1], 37), mid = Math.min(hi, lo + (hi >= 37 ? 4 : Math.max(0, Math.round((hi - lo) / 3))));
  const fitS = fitStrain(f, pd, ctx);
  const tot = f.hcp + mid + (fitS != null ? Math.min(f.sp, 3) : 0);
  const ourBid = side(lb.by) === side(ctx.me);
  // the contract we want: strain and level
  let st, want;
  if (fitS != null) st = fitS;
  else if (f.semi || pd.bal || [0, 1, 2, 3].every(s => f.stop[s] || pd.mn[s] >= 4 || ctx.oppBids.every(b => strainOf(b) !== s))) st = 4;
  else { st = f.longest; if (f.L[st] < 6) st = 4; }
  if (tot >= 37) want = 7; else if (tot >= 33) want = 6; else if (tot >= 25 || (st === 4 && tot >= 25)) want = st === 4 ? 3 : MAJ(st) ? 4 : (tot >= 28 ? 5 : 3); else if (tot >= 22) want = st === 4 ? 2 : 3; else want = st === 4 ? 1 : 2;
  if (want === 3 && st < 4 && MIN(st) && tot < 28) st = 4;   // 3NT before 5 of a minor
  const target = bid(Math.min(7, want), st);
  // slam: ask for aces first (with a suit fit)
  if (want >= 6 && fitS != null && !ctx.myCalls.includes(bid(4, 4)) && bid(4, 4) > lb.bid && f.aces + 0 >= 1) L.push(R(bid(4, 4), () => true, { cv: 'bw', f: 1 }, 'bw'));
  if (want >= 6 && fitS == null && bid(6, 4) > lb.bid) L.push(R(bid(6, 4), () => true, { h: H(Math.max(0, 33 - mid)) }, 'slam'));
  // the opponents bid last: compete by the law of total tricks, or double for penalty
  if (!ourBid && lb.bid >= 0) {
    const theirS = strainOf(lb.bid), tl = level(lb.bid);
    const ourDef = f.hcp + mid, trumpLen = theirS < 4 ? f.L[theirS] : 0;
    if (ctx.lb.dbl === 0 && theirS === 4 && tl <= 2 && f.hcp >= 16) L.push(R(DBL, () => true, { h: H(16), cv: 'pen' }, 'penx'));
    if (ctx.lb.dbl === 0 && ((ourDef >= 23 && tl >= 2 && (theirS === 4 ? f.hcp >= 8 : trumpLen >= 3 || f.hs[theirS] >= 3)) || (ourDef >= 20 && tl >= 4 && trumpLen >= 3 && f.hs[theirS] >= 3)) && !(fitS != null && tot >= 25 && bid(MAJ(fitS) ? 4 : 5, fitS) > lb.bid))
      L.push(R(DBL, () => true, { cv: 'pen' }, 'penx'));
    if (fitS != null) {
      const fitN = f.L[fitS] + pd.mn[fitS], law = Math.max(2, fitN - 6);
      const lv = Math.max(level(bid(1, fitS) > lb.bid ? bid(1, fitS) : bid(level(lb.bid) + (bid(level(lb.bid), fitS) > lb.bid ? 0 : 1), fitS)), 1);
      const go = Math.max(want, law);
      if (lv <= go && bid(lv, fitS) > lb.bid && bid(lv, fitS) <= bid(Math.max(want, law), fitS)) L.push(R(want >= level(target) && tot >= 25 && lv < want ? target : bid(lv, fitS), () => true, { mn: mn(fitS, Math.max(0, 8 - pd.mn[fitS])) }, 'compete', { s: fitS }));
    } else if (f.L[f.longest] >= 6 && f.hcp >= 8) {
      const s = f.longest, lv = bid(level(lb.bid), s) > lb.bid ? level(lb.bid) : level(lb.bid) + 1;
      if (lv <= 3) L.push(R(bid(lv, s), () => true, { mn: mn(s, 6) }, 'nat6', { s }));
    }
    L.push(P('pass'));
    return L;
  }
  // our auction: bid the target if it is higher than the current bid
  if (target > lb.bid) {
    // not yet at our strain: on the way, a new suit we have not shown first (only when forcing / searching)
    L.push(R(target, () => true, natShow(target, f), want >= 6 ? 'slam' : (want >= 3 && (st === 4 || want >= 4 || (MIN(st) && want === 5))) ? 'game' : 'part', { s: st }));
  } else if (forcing) {
    // forced to bid: the cheapest natural call
    const cand = [];
    for (let c = lb.bid + 1; c <= 37 && cand.length < 6; c++) { const s = strainOf(c); if (s === 4 ? f.semi : f.L[s] >= (fitS === s ? 3 : 5)) cand.push(c); }
    const c = cand.length ? cand[0] : (bid(level(lb.bid) + (strainOf(lb.bid) === 4 ? 1 : 0), 4) > lb.bid ? bid(level(lb.bid) + (strainOf(lb.bid) === 4 ? 1 : 0), 4) : lb.bid + 1);
    if (c <= 37) L.push(R(c, () => true, natShow(c, f), 'forced'));
  }
  L.push(P('pass'));
  return L;
}
function natShow(c, f) { const s = strainOf(c); return s === 4 ? {} : { mn: mn(s, Math.min(f ? f.L[s] : 3, 4)) }; }
// what a seat's last call showed (for "is it forcing")
function lastShow(calls, seat) {
  for (let i = calls.length - 1; i >= 0; i--) if (calls[i].s === seat) return explain(calls, i);
  return sh({});
}
// the meaning of calls[i]: the first rule (of the list for that position) with that call
const XCACHE = new Map();
function explain(calls, i) { return explainNoInf(calls, i); }
// a neutral hand for reading the hand-dependent lists (no aces counted, balanced 4-3-3-3 with 12 HCP)
const NEUTRAL = feat([]);
NEUTRAL.hcp = 12; NEUTRAL.L = [3, 3, 3, 4]; NEUTRAL.bal = true; NEUTRAL.semi = true; NEUTRAL.stop = [true, true, true, true]; NEUTRAL.good = [true, true, true, true]; NEUTRAL.hs = [3, 3, 3, 3];
// what every seat has shown: { h, mn, mx, bal } per seat
function inferAll(calls) {
  const out = [blank(), blank(), blank(), blank()];
  for (let i = 0; i < calls.length; i++) {
    const x = calls[i];
    // the meaning of each call, without recursion into inferAll (rulesFor needs inferences only for the captain)
    const m = explainNoInf(calls, i);
    merge(out[x.s], m);
  }
  return out;
}
function explainNoInf(calls, i) {
  const pre = calls.slice(0, i), c = calls[i].c, seat = calls[i].s;
  const key = pre.map(x => x.c).join(',') + '|' + c;
  if (XCACHE.has(key)) return XCACHE.get(key);
  const ctx = ctxOf(pre, seat);
  let L = null;
  if (!ctx.open) L = openings(pre.length);
  else if (ctx.weOpened) {
    const oppQuiet = !ctx.oppsBid && !ctx.theirs.some(x => x.c === DBL);
    if (ctx.opener === ctx.pd && ctx.myAfter.length === 0) L = oppQuiet ? respond(ctx.open.c, ctx) : respondOver(ctx.open.c, ctx, NEUTRAL);
    else if (ctx.opener === ctx.me && ctx.myAfter.length === 0 && ctx.pdAfter.length === 1 && oppQuiet && isBid(ctx.pdAfter[0])) L = rebid(ctx.open.c, ctx.pdAfter[0], ctx);
    else if (ctx.opener === ctx.pd && ctx.myAfter.length === 1 && oppQuiet) L = afterNT(ctx, NEUTRAL);
  } else {
    const weQuiet = ctx.ours.every(x => x.c === PASS);
    if (weQuiet && ctx.myCalls.length === 0 && ctx.rho && isBid(ctx.rho.c) && side(ctx.rho.s) !== side(seat) && level(ctx.lb.bid) <= 3) L = overcalls(ctx);
    else if (weQuiet && ctx.myCalls.length <= 1 && ctx.oppBids.length && pre.slice(-2).every(x => x.c === PASS) && level(ctx.lb.bid) <= 2) L = balance(ctx);
    else if (!weQuiet && ctx.myCalls.filter(x => x !== PASS).length === 0) L = advance(ctx, NEUTRAL);
  }
  let r = L ? L.find(x => x.c === c) : null;
  if (!r) {
    if (c === PASS) r = P('pass'); else if (c === DBL) r = R(DBL, () => true, { cv: 'pen' }, 'dblGen'); else if (c === RDBL) r = R(RDBL, () => true, {}, 'rdbl');
    else if (c === bid(4, 4) && pre.some(x => side(x.s) === side(seat) && isBid(x.c) && strainOf(x.c) < 4)) r = R(c, () => true, { cv: 'bw', f: 1 }, 'bw');
    else if (level(c) === 5 && pre.length >= 2 && pre[pre.length - 2].c === bid(4, 4) && pre[pre.length - 2].s === partner(seat)) r = R(c, () => true, { cv: 'bwAns' }, 'bwAns', { n: ['0/4', '1', '2', '3', '?'][strainOf(c)] });
    else { const s = strainOf(c); r = R(c, () => true, s === 4 ? {} : { mn: mn(s, 4) }, 'natGen', { s }); }
  }
  const out = Object.assign({ k: r.k, v: r.v, c }, r.sh);
  XCACHE.set(key, out);
  return out;
}

/* ---------- choose ---------- */
// lv: the strength of the player (1..20); low levels sometimes skip conventions or misjudge the points
function choose(S, seat, lv, rng) {
  rng = rng || Math.random;
  const h = S.hands[seat], f = feat(h);
  if (lv != null && lv < 8) {
    // a weaker player counts his points a little loosely
    const noise = (8 - lv) * .35; f.hcp = Math.max(0, Math.round(f.hcp + (rng() * 2 - 1) * noise)); f.dp = f.hcp + f.sp; f.tp = f.hcp + f.lp;
  }
  const { L } = rulesFor(S.calls, seat, f);
  const legal = new Set(BR.legalCalls(S, seat));
  for (const r of L) if (legal.has(r.c) && r.t(f)) return { c: r.c, k: r.k, v: r.v, sh: r.sh };
  return { c: PASS, k: 'pass', v: {}, sh: sh({}) };
}

const BS = { feat, choose, explain, explainNoInf, inferAll, rulesFor, ctxOf, NEUTRAL };
if (typeof module !== 'undefined' && module.exports) module.exports = BS; else root.BS = BS;
})(typeof self !== 'undefined' ? self : this);
