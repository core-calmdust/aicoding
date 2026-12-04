/* コントラクトブリッジ — rules engine (bridge/engine.js). No DOM: used by the page, the worker, the AI (ai.js, dds.js),
   the bidding system (bidsys.js), the lessons, the puzzles and the tests (tools/test.js).
   Cards: ids 0..51 = suit * 13 + (rank - 2). Suits in bridge order 0 ♣, 1 ♦, 2 ♥, 3 ♠; ranks 2..14 (A = 14).
   Strains: 0 ♣ 1 ♦ 2 ♥ 3 ♠ 4 NT. Seats clockwise: 0 South (you), 1 West, 2 North (partner), 3 East. Play goes 0 → 1 → 2 → 3.
   Sides: 0 = North–South (seats 0, 2), 1 = East–West (seats 1, 3).
   Calls: 0 Pass, 1 Double (X), 2 Redouble (XX), bids 3 + (level − 1) * 5 + strain (1♣ = 3 … 7NT = 37).
   Laws: the Laws of Duplicate Bridge 2017 / the Laws of Rubber Bridge (auction, play, scoring); Chicago as on Wikipedia
   "Chicago (bridge card game)" — see claude/bridge-spec.md. */
(function (root) {
'use strict';
const SYM = ['♣', '♦', '♥', '♠', 'NT'], SUITL = ['C', 'D', 'H', 'S', 'N'];
const suit = c => (c / 13) | 0, rank = c => c % 13 + 2, card = (s, r) => s * 13 + r - 2;
const RKN = r => r === 14 ? 'A' : r === 13 ? 'K' : r === 12 ? 'Q' : r === 11 ? 'J' : r === 10 ? '10' : String(r);
const name = c => RKN(rank(c)) + SYM[suit(c)];
const side = s => s & 1, partner = s => (s + 2) & 3, lho = s => (s + 1) & 3, rho = s => (s + 3) & 3;
const PASS = 0, DBL = 1, RDBL = 2;
const bid = (level, strain) => 3 + (level - 1) * 5 + strain;
const isBid = c => c >= 3, level = c => ((c - 3) / 5 | 0) + 1, strainOf = c => (c - 3) % 5;
const callName = c => c === PASS ? 'Pass' : c === DBL ? 'X' : c === RDBL ? 'XX' : level(c) + SYM[strainOf(c)];
function parseCall(s) {
  s = String(s).trim().toUpperCase();
  if (s === 'P' || s === 'PASS') return PASS; if (s === 'X') return DBL; if (s === 'XX') return RDBL;
  const l = +s[0], t = s.slice(1).replace('NT', 'N');
  return bid(l, 'CDHSN'.indexOf(t[0]));
}
// "AKQ2.J54.T98.632" (♠.♥.♦.♣, the usual order of a hand diagram; T = 10) → card ids
function parseHand(str) {
  const out = [], parts = str.split('.');
  parts.forEach((p, i) => { const s = 3 - i; for (const ch of p.replace(/10/g, 'T')) { if (ch === '-' || ch === ' ') continue; const r = 'AKQJT98765432'.indexOf(ch.toUpperCase()); if (r < 0) throw new Error('bad card ' + ch); out.push(card(s, 14 - r)); } });
  return out;
}
const handStr = h => [3, 2, 1, 0].map(s => h.filter(c => suit(c) === s).sort((a, b) => b - a).map(c => { const r = rank(c); return r === 10 ? 'T' : RKN(r); }).join('') || '-').join('.');
// card names written like "QS 10H AC" (the lessons / puzzles)
const C = s => { const su = 'CDHS'.indexOf(s.slice(-1)), r = s.slice(0, -1); return card(su, r === 'A' ? 14 : r === 'K' ? 13 : r === 'Q' ? 12 : r === 'J' ? 11 : +r); };
const CS = s => s ? s.trim().split(/\s+/).map(C) : [];

/* ---------- hand evaluation ---------- */
const hcpOf = c => Math.max(0, rank(c) - 10);   // A 4, K 3, Q 2, J 1
const hcp = h => h.reduce((a, c) => a + hcpOf(c), 0);
const lens = h => { const L = [0, 0, 0, 0]; for (const c of h) L[suit(c)]++; return L; };
const suitCards = (h, s) => h.filter(c => suit(c) === s).sort((a, b) => b - a);
function balanced(h) { const L = lens(h).slice().sort((a, b) => a - b); return L[0] >= 2 && L[1] >= 3 || (L[0] === 2 && L[1] === 2 && L[2] === 4 && L[3] === 5 && false); }
// 4-3-3-3, 4-4-3-2, 5-3-3-2
function balancedStrict(h) { const L = lens(h).slice().sort((a, b) => a - b).join(''); return L === '3334' || L === '2344' || L === '2335'; }

/* ---------- random ---------- */
function rng32(seed) { let a = seed >>> 0 || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function shuffled(rng) { const d = []; for (let i = 0; i < 52; i++) d.push(i); for (let i = 51; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; }
const sortHand = h => h.slice().sort((a, b) => suit(b) - suit(a) || b - a);   // ♠ ♥ ♦ ♣, high to low
// display order alternates colours: ♠ ♥ ♣ ♦ (black red black red)
const DISP = [2, 3, 1, 0];   // suit → position (♣ 2, ♦ 3, ♥ 1, ♠ 0)
const sortDisp = (h, trump) => {
  let ord = DISP;
  if (trump != null && trump < 4) {   // trumps on the left, then alternate colours
    const red = s => s === 1 || s === 2, rest = [3, 2, 0, 1].filter(s => s !== trump), seq = [trump];
    while (rest.length) { const want = !red(seq[seq.length - 1]); const i = rest.findIndex(s => red(s) === want); seq.push(rest.splice(i >= 0 ? i : 0, 1)[0]); }
    ord = [0, 0, 0, 0]; seq.forEach((s, i) => { ord[s] = i; });
  }
  return h.slice().sort((a, b) => ord[suit(a)] - ord[suit(b)] || b - a);
};

/* ---------- vulnerability, dealer ---------- */
// the standard duplicate board cycle (16 boards): dealer N E S W …, vulnerability None NS EW Both, rotated
const DUP_VUL = ['-', 'NS', 'EW', 'B', 'NS', 'EW', 'B', '-', 'EW', 'B', '-', 'NS', 'B', '-', 'NS', 'EW'];
const NORTH = 2, EAST = 3, SOUTH = 0, WEST = 1, DEALER_ORDER = [NORTH, EAST, SOUTH, WEST];
const boardDealer = no => DEALER_ORDER[(no - 1) % 4];
const vulPair = v => [v === 'NS' || v === 'B', v === 'EW' || v === 'B'];
const boardVul = no => vulPair(DUP_VUL[(no - 1) % 16]);

/* ---------- a game (a rubber, a Chicago set or a duplicate match) ---------- */
const MODES = { rubber: 1, chicago: 1, dup: 1 };
function rules(o) {
  o = o || {};
  return { mode: MODES[o.mode] ? o.mode : 'rubber', boards: o.boards || 8, honors: o.honors == null ? 1 : o.honors };
}
function newGame(R) {
  R = rules(R);
  return { R, no: 0, hist: [], over: false,
    // rubber / chicago: below-the-line (towards game) and above, games won; duplicate: imps
    below: [0, 0], above: [0, 0], games: [0, 0], total: [0, 0], imps: [0, 0], rubbers: 0, set: 0 };
}
// vulnerability and dealer of the next deal of a game
function dealInfo(G, no) {
  const R = G.R;
  if (R.mode === 'dup') return { dealer: boardDealer(no), vul: boardVul(no) };
  if (R.mode === 'chicago') {
    const k = (no - 1) % 4, dealer = DEALER_ORDER[k], ds = side(dealer);
    const vul = k === 0 ? [false, false] : k === 3 ? [true, true] : [ds === 0, ds === 1];
    return { dealer, vul };
  }
  return { dealer: DEALER_ORDER[(no - 1) % 4], vul: [G.games[0] > 0, G.games[1] > 0] };
}
function deal(G, rng, hands) {
  G.no++;
  const info = dealInfo(G, G.no);
  if (!hands) { const d = shuffled(rng || Math.random); hands = [0, 1, 2, 3].map(i => d.slice(i * 13, i * 13 + 13)); }
  return newBoard(hands, info.dealer, info.vul, G.no);
}
function newBoard(hands, dealer, vul, no) {
  return { no: no || 1, dealer, vul: vul.slice(), dealt: hands.map(h => h.slice()), hands: hands.map(h => h.slice()), phase: 'auction', calls: [], turn: dealer,
    contract: null, trick: [], tricks: [], won: [0, 0], tn: 0, leader: -1, log: [], claim: null };
}
function clone(S) { return JSON.parse(JSON.stringify(S)); }

/* ---------- the auction ---------- */
function lastBidInfo(calls) {
  let b = -1, by = -1, dbl = 0;
  for (let i = calls.length - 1; i >= 0; i--) {
    const x = calls[i];
    if (isBid(x.c)) { b = x.c; by = x.s; break; }
    if (x.c === DBL && dbl === 0) dbl = 1; else if (x.c === RDBL) dbl = 2;
  }
  // the double state since the last bid
  dbl = 0;
  for (let i = calls.length - 1; i >= 0; i--) { const x = calls[i]; if (isBid(x.c)) break; if (x.c === RDBL) { dbl = 2; break; } if (x.c === DBL) { dbl = 1; break; } }
  return { bid: b, by, dbl };
}
function legalCalls(S, s) {
  if (S.phase !== 'auction') return [];
  s = s == null ? S.turn : s;
  const L = [PASS], { bid: b, by, dbl } = lastBidInfo(S.calls);
  if (b >= 0 && side(by) !== side(s) && dbl === 0) L.push(DBL);
  if (b >= 0 && side(by) === side(s) && dbl === 1) L.push(RDBL);
  for (let c = Math.max(3, b + 1); c <= 37; c++) L.push(c);
  return L;
}
function auctionOver(calls) {
  const n = calls.length;
  if (n >= 4 && calls.every(x => x.c === PASS)) return 'passout';
  if (n >= 4 && calls.slice(-3).every(x => x.c === PASS) && calls.some(x => isBid(x.c))) return 'contract';
  return null;
}
function contractOf(calls) {
  const { bid: b, by, dbl } = lastBidInfo(calls);
  if (b < 0) return null;
  const st = strainOf(b), sd = side(by);
  const decl = calls.find(x => isBid(x.c) && strainOf(x.c) === st && side(x.s) === sd).s;
  return { level: level(b), strain: st, dbl, decl, bid: b };
}
function call(S, s, c) {
  if (S.phase !== 'auction' || S.turn !== s) throw new Error('not your turn');
  if (!legalCalls(S, s).includes(c)) throw new Error('illegal call ' + callName(c));
  S.calls.push({ s, c });
  const end = auctionOver(S.calls);
  if (end === 'passout') { S.phase = 'end'; S.contract = null; S.turn = -1; return { end: 'passout' }; }
  if (end === 'contract') {
    S.contract = contractOf(S.calls);
    S.phase = 'play'; S.leader = lho(S.contract.decl); S.turn = S.leader; S.tn = 0;
    return { end: 'contract', contract: S.contract };
  }
  S.turn = lho(s);
  return {};
}

/* ---------- the play ---------- */
const trumpOf = S => S.contract ? (S.contract.strain < 4 ? S.contract.strain : -1) : -1;
const dummyOf = S => S.contract ? partner(S.contract.decl) : -1;
const dummyShown = S => S.phase !== 'auction' && S.log.length > 0;
function legal(S, s) {
  if (S.phase !== 'play') return [];
  s = s == null ? S.turn : s;
  if (S.turn !== s) return [];
  const h = S.hands[s];
  if (!S.trick.length) return h.slice();
  const ls = suit(S.trick[0].c), f = h.filter(c => suit(c) === ls);
  return f.length ? f : h.slice();
}
function winnerOf(trick, trump) {
  const ls = suit(trick[0].c); let w = trick[0];
  for (const x of trick) {
    const sx = suit(x.c), sw = suit(w.c);
    if (sx === sw) { if (x.c > w.c) w = x; }
    else if (sx === trump) w = x;
  }
  return w.s;
}
function play(S, s, c) {
  if (S.phase !== 'play' || S.turn !== s) throw new Error('not your turn');
  if (!legal(S, s).includes(c)) throw new Error('illegal play ' + name(c));
  S.hands[s].splice(S.hands[s].indexOf(c), 1);
  S.trick.push({ s, c }); S.log.push({ s, c });
  if (S.trick.length < 4) { S.turn = lho(s); return {}; }
  const w = winnerOf(S.trick, trumpOf(S));
  const tr = { lead: S.trick[0].s, cards: S.trick.slice(), win: w };
  S.tricks.push(tr); S.won[side(w)]++; S.trick = []; S.tn++;
  if (S.tn === 13) { S.phase = 'end'; S.turn = -1; return { trick: tr, end: true }; }
  S.turn = w; S.leader = w;
  return { trick: tr };
}
// declarer's tricks (made so far)
const declTricks = S => S.contract ? S.won[side(S.contract.decl)] : 0;
// end the play now with a claim: the declaring side takes `n` of the remaining tricks
function claim(S, n) {
  const left = 13 - S.tn, d = side(S.contract.decl);
  S.won[d] += n; S.won[1 - d] += left - n; S.claim = { n, at: S.tn }; S.tn = 13; S.phase = 'end'; S.turn = -1; S.trick = [];
}

/* ---------- scoring (Laws of Duplicate Bridge 2017, Law 77) ---------- */
const trickVal = st => st <= 1 ? 20 : 30;
// contract points (below the line) for `n` tricks bid
function contractPts(lv, st, dbl) { let p = st === 4 ? 40 + 30 * (lv - 1) : trickVal(st) * lv; return p * (dbl === 2 ? 4 : dbl === 1 ? 2 : 1); }
function undertricks(n, vul, dbl) {
  if (n <= 0) return 0;
  if (!dbl) return n * (vul ? 100 : 50);
  let p = 0;
  for (let i = 1; i <= n; i++) p += vul ? (i === 1 ? 200 : 300) : (i === 1 ? 100 : i <= 3 ? 200 : 300);
  return p * (dbl === 2 ? 2 : 1);
}
// the full parts of a result: { made, below, over, slam, insult, game, part, under, total (for the declaring side) }
function scoreParts(ct, tricks, vul) {
  const need = ct.level + 6, d = tricks - need, out = { need, tricks, made: d >= 0, below: 0, over: 0, slam: 0, insult: 0, game: 0, part: 0, under: 0 };
  if (d < 0) { out.under = undertricks(-d, vul, ct.dbl); out.total = -out.under; return out; }
  out.below = contractPts(ct.level, ct.strain, ct.dbl);
  out.over = ct.dbl ? d * (vul ? 200 : 100) * (ct.dbl === 2 ? 2 : 1) : d * trickVal(ct.strain === 4 ? 3 : ct.strain);
  if (ct.level === 6) out.slam = vul ? 750 : 500; else if (ct.level === 7) out.slam = vul ? 1500 : 1000;
  out.insult = ct.dbl === 2 ? 100 : ct.dbl === 1 ? 50 : 0;
  if (out.below >= 100) out.game = vul ? 500 : 300; else out.part = 50;
  out.total = out.below + out.over + out.slam + out.insult + out.game + out.part;
  return out;
}
// duplicate score for North–South of a played (or passed-out) board
function dupScoreNS(S) {
  if (!S.contract) return 0;
  const ct = S.contract, ds = side(ct.decl), r = scoreParts(ct, S.won[ds], S.vul[ds]);
  return ds === 0 ? r.total : -r.total;
}
const IMP_T = [20, 50, 90, 130, 170, 220, 270, 320, 370, 430, 500, 600, 750, 900, 1100, 1300, 1500, 1750, 2000, 2250, 2500, 3000, 3500, 4000];
function imps(diff) { const a = Math.abs(diff); let i = 0; while (i < IMP_T.length && a >= IMP_T[i]) i++; return diff < 0 ? -i : i; }
// honours held in one hand (rubber / Chicago): 4 of the 5 trump honours 100, all 5 150, NT: 4 aces 150
function honors(S) {
  if (!S.contract) return null;
  const tr = S.contract.strain;
  for (let s = 0; s < 4; s++) {
    const h = S.dealt[s];
    if (tr === 4) { if (h.filter(c => rank(c) === 14).length === 4) return { s, pts: 150 }; continue; }
    const n = h.filter(c => suit(c) === tr && rank(c) >= 10).length;
    if (n === 5) return { s, pts: 150 };
    if (n === 4) return { s, pts: 100 };
  }
  return null;
}
// apply a finished board to the game; returns a summary for the result box
function finishBoard(G, S, other) {
  const R = G.R, ct = S.contract;
  const rec = { no: S.no, dealer: S.dealer, vul: S.vul.slice(), contract: ct ? Object.assign({}, ct) : null, won: S.won.slice(), ns: 0, ew: 0 };
  if (R.mode === 'dup') {
    const ns = dupScoreNS(S); rec.ns = ns; rec.score = ns;
    if (other) { rec.other = other; const im = imps(ns - other.ns); rec.imp = im; if (im > 0) G.imps[0] += im; else G.imps[1] -= im; }
    G.total[0] += Math.max(0, ns); G.total[1] += Math.max(0, -ns);
    G.hist.push(rec);
    if (G.no >= R.boards) G.over = true;
    return rec;
  }
  // rubber and Chicago: above / below the line
  const add = [0, 0], below = [0, 0];
  if (ct) {
    const ds = side(ct.decl), vul = S.vul[ds], r = scoreParts(ct, S.won[ds], vul);
    rec.parts = r;
    if (r.made) { below[ds] = r.below; add[ds] += r.over + r.slam + r.insult; }
    else add[1 - ds] += r.under;
    if (R.honors) { const hn = honors(S); if (hn) { add[side(hn.s)] += hn.pts; rec.honors = hn; } }
  }
  for (const k of [0, 1]) { G.below[k] += below[k]; G.above[k] += add[k]; }
  let gameBy = -1;
  for (const k of [0, 1]) if (G.below[k] >= 100) gameBy = k;
  if (gameBy >= 0) {
    G.games[gameBy]++; rec.game = gameBy;
    if (R.mode === 'chicago') { G.above[gameBy] += S.vul[gameBy] ? 500 : 300; rec.gameBonus = S.vul[gameBy] ? 500 : 300; }
    G.done = (G.done || [0, 0]); G.done[0] += G.below[0]; G.done[1] += G.below[1];
    G.below = [0, 0];
  }
  if (R.mode === 'rubber') {
    if (G.games[0] === 2 || G.games[1] === 2) {
      const w = G.games[0] === 2 ? 0 : 1, bonus = G.games[1 - w] ? 500 : 700;
      G.above[w] += bonus; rec.rubber = { w, bonus }; G.over = true;
    }
  } else if (R.mode === 'chicago' && (S.no % 4 === 0)) {
    // the fourth deal: a part score made on it that does not complete a game earns 100
    if (ct && rec.parts && rec.parts.made && gameBy < 0 && below[side(ct.decl)] > 0) { G.above[side(ct.decl)] += 100; rec.part4 = side(ct.decl); }
    G.over = true;
  }
  for (const k of [0, 1]) G.total[k] = (G.done ? G.done[k] : 0) + G.below[k] + G.above[k];
  rec.ns = G.total[0]; rec.ew = G.total[1]; rec.add = add; rec.belowAdd = below;
  G.hist.push(rec);
  return rec;
}
// the score of a hand for display (from declarer's side, duplicate style)
function resultOf(S) {
  if (!S.contract) return { passout: true };
  const ct = S.contract, ds = side(ct.decl), r = scoreParts(ct, S.won[ds], S.vul[ds]);
  return Object.assign({ ds, diff: S.won[ds] - (ct.level + 6) }, r);
}
const contractName = ct => !ct ? 'Pass' : ct.level + SYM[ct.strain] + (ct.dbl === 2 ? 'XX' : ct.dbl ? 'X' : '');
const SEATL = ['S', 'W', 'N', 'E'];

const BR = { SYM, SUITL, SEATL, suit, rank, card, RKN, name, side, partner, lho, rho, PASS, DBL, RDBL, bid, isBid, level, strainOf, callName, parseCall, parseHand, handStr, C, CS,
  hcpOf, hcp, lens, suitCards, balanced: balancedStrict, rng32, shuffled, sortHand, sortDisp, DUP_VUL, boardDealer, boardVul, vulPair, NORTH, EAST, SOUTH, WEST, MODES, rules, newGame, dealInfo, deal, newBoard, clone,
  lastBidInfo, legalCalls, auctionOver, contractOf, call, trumpOf, dummyOf, dummyShown, legal, winnerOf, play, declTricks, claim,
  contractPts, undertricks, scoreParts, dupScoreNS, imps, IMP_T, honors, finishBoard, resultOf, contractName };
if (typeof module !== 'undefined' && module.exports) module.exports = BR; else root.BR = BR;
})(typeof self !== 'undefined' ? self : this);
