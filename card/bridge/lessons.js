/* コントラクトブリッジ — the lesson course (bridge/lessons.js), guided by Jesterkit (ジョーカニャ).
   Four categories · 10 lessons, in the order a beginner needs them:
     基本  trick (tricks and following suit) · trump (trumps and ruffs) · dummy (declarer, dummy, the opening leader)
     ビッド hcp (counting points) · open (opening bids) · respond (responses) · contract (choosing the contract)
     プレイ finesse (the finesse) · trumps (drawing trumps / ruffing in dummy)
     守り  lead (the opening lead)
   Every lesson: Jesterkit's talk (the idea, with cards) → a worked example (the answer glows) → problems made fresh each time
   from real hands, scored: 5 problems, 4 right to pass (the easy basics: 3 of 3). Hints in 3 steps (the way to think → what
   to look at → the answer; the answer counts as a miss). Every answer is computed, never typed in:
     the trick winner / legal cards by the engine, bids by the bidding system (bidsys.js — the same one the computer and the
     help use), play problems by the double-dummy solver (the right card must be the only best one), leads by the lead rules.
   Checked by tools/verify-lessons.js. Progress: 'aicoding-bridge-lessons'. */
(function () {
'use strict';
const A = window.BrApp, BR = window.BR, BS = window.BS, AI = window.BAI, DDS = window.DDS, $ = s => document.querySelector(s);
const esc = s => A.esc(s), t = (k, v) => A.t(k, v);
const STORE = 'aicoding-bridge-lessons';
let PR = {}; try { PR = JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) {}
const saveP = () => { try { localStorage.setItem(STORE, JSON.stringify(PR)); } catch (e) {} };
const CATS = [
  { id: 'basic', items: ['trick', 'trump', 'dummy'] },
  { id: 'bid', items: ['hcp', 'open', 'respond', 'contract', 'rebid', 'two', 'nt', 'overcall', 'blackwood'] },
  { id: 'play', items: ['finesse', 'trumps'] },
  { id: 'def', items: ['lead'] },
];
const ALL = []; CATS.forEach(c => c.items.forEach(id => ALL.push({ id, cat: c.id })));
const EASY = new Set(['trick', 'trump', 'dummy']);
const NQ = id => EASY.has(id) ? 3 : 5, PASSN = id => EASY.has(id) ? 3 : 4;
const ICO = {
  basic: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="10" height="14" rx="2"/><rect x="10" y="3" width="10" height="14" rx="2" transform="rotate(12 15 10)"/></svg>',
  bid: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 4v16M15 4v16"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M12 3C9.3 7 4 10 4 14a4 4 0 0 0 6.7 3c-.3 1.6-1 2.7-2.2 3.6h7c-1.2-.9-1.9-2-2.2-3.6A4 4 0 0 0 20 14c0-4-5.3-7-8-11z"/></svg>',
  def: '<svg viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z"/></svg>',
};
const PIC = { trick: 'AD KD 5D', trump: 'AH KH 2S', dummy: 'KS QH JD', hcp: 'AS KH QD JC', open: 'AS KS QS JS', respond: 'KH QH 9H', contract: 'AH KH QH JH', finesse: 'AC QC KC', trumps: 'AS KS 2H', lead: 'KS QS JS', rebid: 'AS QS 8D', two: 'AC KD AH', nt: 'KS QH AD', overcall: 'KH QS JD', blackwood: 'AS AH AD' };
const C = BR.C, CS = BR.CS, SY = A.SY;
const AVA = '../../images/atlas/av/joker-0.webp', AVA2 = '../../images/atlas/av/joker-1.webp';
const progress = id => PR[id] || { best: 0, pass: false };
let cat = 'basic', cur = null;
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------------- problem generators: each returns { kind, ... , ans, why } ---------------- */
function deal() { const d = BR.shuffled(Math.random); return [0, 1, 2, 3].map(i => d.slice(i * 13, i * 13 + 13)); }
const GEN = {
  // the trick: tap the card that wins (no trumps), or a card you may play
  trick() {
    if (Math.random() < .5) {
      const d = BR.shuffled(Math.random), ls = R(0, 3), first = d.find(c => BR.suit(c) === ls);
      const rest = d.filter(c => c !== first).slice(0, 3); if (!rest.some(c => BR.suit(c) === ls)) rest[0] = d.find(c => BR.suit(c) === ls && c !== first && !rest.includes(c));
      const tr = [first].concat(rest), w = BR.winnerOf(tr.map((c, i) => ({ s: i, c })), -1);
      return { kind: 'win', trick: tr, trump: -1, ans: [tr[w]], why: t('lw.win', { c: BR.name(tr[w]), s: BR.SYM[ls] }) };
    }
    const d = BR.shuffled(Math.random), hand = d.slice(0, 7), led = d.slice(7).find(c => hand.some(h => BR.suit(h) === BR.suit(c)));
    const ls = BR.suit(led);
    return { kind: 'tap', trick: [led], hand, ans: hand.filter(c => BR.suit(c) === ls), why: t('lw.follow', { s: BR.SYM[ls] }) };
  },
  trump() {
    for (;;) {
      const d = BR.shuffled(Math.random), tr0 = R(0, 3), ls = (tr0 + R(1, 3)) % 4;
      const led = d.find(c => BR.suit(c) === ls), rest = d.filter(c => c !== led).slice(0, 3);
      const tr = [led].concat(rest);
      if (!tr.some(c => BR.suit(c) === tr0) || tr.filter(c => BR.suit(c) === ls).length < 2) continue;
      const w = BR.winnerOf(tr.map((c, i) => ({ s: i, c })), tr0);
      return { kind: 'win', trick: tr, trump: tr0, ans: [tr[w]], why: t('lw.trump', { c: BR.name(tr[w]), t: BR.SYM[tr0] }) };
    }
  },
  dummy() {
    const decl = R(0, 3), st = R(0, 4), lv = R(1, 6), q = Math.random() < .5 ? 'lead' : 'dummy';
    const ans = q === 'lead' ? BR.lho(decl) : BR.partner(decl);
    return { kind: 'seat', q, decl, ct: { level: lv, strain: st, dbl: 0, decl }, ans: [ans], why: t(q === 'lead' ? 'lw.lead' : 'lw.dummy', { d: A.SEATN(decl), a: A.SEATN(ans) }) };
  },
  hcp() {
    const h = deal()[0], v = BR.hcp(h);
    const opts = shuffle([v, v + 1, v - 1, v + (Math.random() < .5 ? 2 : -2)].filter((x, i, a) => x >= 0 && a.indexOf(x) === i)).slice(0, 4);
    if (!opts.includes(v)) opts[0] = v;
    return { kind: 'opt', hand: h, opts: opts.map(String), ans: [String(v)], why: t('lw.hcp', { n: v, d: hcpDetail(h) }) };
  },
  open() {
    // aim at a mix: a major, a minor, 1NT, pass, others
    const want = ['M', 'm', 'n', 'p', 'M', 'x'][R(0, 5)];
    for (let k = 0; k < 400; k++) {
      const hands = deal(), S = BR.newBoard(hands, 0, [false, false], 1);
      const r = BS.choose(S, 0, 20), c = r.c;
      const cls = c === BR.PASS ? 'p' : c === BR.bid(1, 4) ? 'n' : BR.isBid(c) && BR.level(c) === 1 && BR.strainOf(c) >= 2 ? 'M' : BR.isBid(c) && BR.level(c) === 1 ? 'm' : 'x';
      if (cls !== want && k < 380) continue;
      return { kind: 'bid', hand: hands[0], calls: [], dealer: 0, ans: [c], why: A.callTxt(c) + ' — ' + A.meaning(Object.assign({ k: r.k, v: r.v }, r.sh)) };
    }
  },
  respond() {
    const opens = ['1H', '1S', '1C', '1D', '1NT', '1S', '1H'];
    for (let k = 0; k < 600; k++) {
      const hands = deal(), o = BR.parseCall(opens[R(0, opens.length - 1)]);
      // partner (North) deals and opens, East passes
      const S = BR.newBoard(hands, 2, [false, false], 1);
      const ro = BS.choose(S, 2, 20); if (ro.c !== o) continue;
      BR.call(S, 2, o); BR.call(S, 3, BR.PASS);
      const r = BS.choose(S, 0, 20);
      if (r.c === BR.PASS && Math.random() < .6) continue;
      return { kind: 'bid', hand: hands[0], calls: S.calls.slice(), dealer: 2, ans: [r.c], why: A.callTxt(r.c) + ' — ' + A.meaning(Object.assign({ k: r.k, v: r.v }, r.sh)) };
    }
  },
  // the opener's second call: after 1 of a suit and partner's answer (opponents silent)
  rebid() {
    const want = ['raise', 'nt', 'suit', 'any'][R(0, 3)];
    for (let k = 0; k < 900; k++) {
      const hands = deal(), S = BR.newBoard(hands, 0, [false, false], 1);
      const o = BS.choose(S, 0, 20); if (!BR.isBid(o.c) || BR.level(o.c) !== 1 || BR.strainOf(o.c) === 4) continue;
      BR.call(S, 0, o.c); BR.call(S, 1, BR.PASS);
      const rr = BS.choose(S, 2, 20); if (!BR.isBid(rr.c)) continue;
      BR.call(S, 2, rr.c); BR.call(S, 3, BR.PASS);
      const r = BS.choose(S, 0, 20), st = BR.isBid(r.c) ? BR.strainOf(r.c) : -1;
      const cls = st === BR.strainOf(rr.c) ? 'raise' : st === 4 ? 'nt' : st >= 0 ? 'suit' : 'pass';
      if (want !== 'any' && cls !== want && k < 850) continue;
      return { kind: 'bid', hand: hands[0], calls: S.calls.slice(), dealer: 0, ans: [r.c], why: A.callTxt(r.c) + ' — ' + A.meaning(Object.assign({ k: r.k, v: r.v }, r.sh)) };
    }
  },
  // the strong 2♣ and the weak twos (and a hand that is just a one-bid, to compare)
  two() {
    const want = ['o2c', 'weak2', 'weak2', 'o2c', 'one'][R(0, 4)];
    for (let k = 0; k < 4000; k++) {
      let hands = deal();
      if (want === 'o2c') {   // stack the honours into South's hand
        const d = BR.shuffled(Math.random), hon = d.filter(c => BR.rank(c) >= 12).slice(0, R(8, 10)), rest = d.filter(c => !hon.includes(c));
        const h0 = hon.concat(rest.slice(0, 13 - hon.length)), others = rest.slice(13 - hon.length);
        hands = [h0, others.slice(0, 13), others.slice(13, 26), others.slice(26, 39)];
      }
      const S = BR.newBoard(hands, 0, [false, false], 1), r = BS.choose(S, 0, 20);
      const cls = r.k === 'o2c' ? 'o2c' : r.k === 'weak2' ? 'weak2' : /^o1/.test(r.k) ? 'one' : 'x';
      if (cls !== want && k < 3900) continue;
      return { kind: 'bid', hand: hands[0], calls: [], dealer: 0, ans: [r.c], why: A.callTxt(r.c) + ' — ' + A.meaning(Object.assign({ k: r.k, v: r.v }, r.sh)) };
    }
  },
  // partner opens 1NT: Stayman, Jacoby transfers, or the no-trump raises
  nt() {
    const want = ['stay', 'xfer', 'xfer', 'stay', 'nt'][R(0, 4)];
    for (let k = 0; k < 3000; k++) {
      const hands = deal(), S = BR.newBoard(hands, 2, [false, false], 1);
      if (BS.choose(S, 2, 20).c !== BR.bid(1, 4)) continue;
      BR.call(S, 2, BR.bid(1, 4)); BR.call(S, 3, BR.PASS);
      const r = BS.choose(S, 0, 20);
      const cls = r.k === 'stay' ? 'stay' : /^xfer/.test(r.k) ? 'xfer' : 'nt';
      if (cls !== want && k < 2900) continue;
      return { kind: 'bid', hand: hands[0], calls: S.calls.slice(), dealer: 2, ans: [r.c], why: A.callTxt(r.c) + ' — ' + A.meaning(Object.assign({ k: r.k, v: r.v }, r.sh)) };
    }
  },
  // East opens: overcall, take-out double, 1NT, or pass
  overcall() {
    const want = ['ovc', 'tox', 'ovc', 'tox', 'pass', 'ov1n'][R(0, 5)];
    for (let k = 0; k < 2000; k++) {
      const hands = deal(), S = BR.newBoard(hands, 3, [false, false], 1);
      const o = BS.choose(S, 3, 20); if (!BR.isBid(o.c) || BR.level(o.c) !== 1 || BR.strainOf(o.c) === 4) continue;
      BR.call(S, 3, o.c);
      const r = BS.choose(S, 0, 20);
      const cls = r.c === BR.PASS ? 'pass' : r.k === 'tox' ? 'tox' : r.k === 'ov1n' ? 'ov1n' : r.k === 'ovc' ? 'ovc' : 'x';
      if (cls !== want && k < 1950) continue;
      return { kind: 'bid', hand: hands[0], calls: S.calls.slice(), dealer: 3, ans: [r.c], why: A.callTxt(r.c) + ' — ' + A.meaning(Object.assign({ k: r.k, v: r.v }, r.sh)) };
    }
  },
  // answering Blackwood: partner (North) opened, you raised, partner asks 4NT — how many aces?
  blackwood() {
    const wantA = R(0, 3);   // how many aces South should hold (0–3), so the four answers come up evenly
    for (let k = 0; k < 3000; k++) {
      const hands = deal(), M = [2, 3][R(0, 1)];
      // move aces in or out of South's hand to reach wantA (swapped with a same-rank-free card of another hand)
      const isA = c => BR.rank(c) === 14;
      for (let g = 0; g < 8 && hands[0].filter(isA).length !== wantA; g++) {
        const have = hands[0].filter(isA).length, o = 1 + Math.floor(Math.random() * 3);
        if (have < wantA) { const a = hands[o].find(isA), x = hands[0].find(c => !isA(c)); if (a != null && x != null) { hands[o][hands[o].indexOf(a)] = x; hands[0][hands[0].indexOf(x)] = a; } }
        else { const a = hands[0].find(isA), x = hands[o].find(c => !isA(c)); if (a != null && x != null) { hands[0][hands[0].indexOf(a)] = x; hands[o][hands[o].indexOf(x)] = a; } }
      }
      const S = BR.newBoard(hands, 2, [false, false], 1);
      S.calls.push({ s: 2, c: BR.bid(1, M) }, { s: 3, c: BR.PASS }); S.turn = 0;
      const r1 = BS.choose(S, 0, 20); if (r1.k !== 'limit' && r1.k !== 'raise1' && r1.k !== 'jac2n') continue;
      BR.call(S, 0, r1.c); BR.call(S, 1, BR.PASS); BR.call(S, 2, BR.bid(4, 4)); BR.call(S, 3, BR.PASS);
      const r = BS.choose(S, 0, 20); if (r.k !== 'bwAns') continue;
      return { kind: 'bid', hand: hands[0], calls: S.calls.slice(), dealer: 2, ans: [r.c], why: A.callTxt(r.c) + ' — ' + A.meaning(Object.assign({ k: r.k, v: r.v }, r.sh)) };
    }
  },
  contract() {
    // our points and our best fit → the contract to play
    const pts = R(19, 35), fitS = Math.random() < .65 ? R(0, 3) : -1, fitN = fitS >= 0 ? R(8, 10) : 0;
    let ans;
    if (pts >= 33) ans = fitS >= 0 ? BR.bid(6, fitS) : BR.bid(6, 4);
    else if (pts >= 25) ans = fitS >= 2 ? BR.bid(4, fitS) : BR.bid(3, 4);
    else ans = fitS >= 0 ? BR.bid(2, fitS) : BR.bid(1, 4);
    const pool = new Set([ans]);
    const cand = [BR.bid(2, fitS >= 0 ? fitS : 3), BR.bid(3, 4), BR.bid(4, fitS >= 2 ? fitS : 3), BR.bid(6, fitS >= 0 ? fitS : 4), BR.bid(1, 4), BR.bid(5, fitS >= 0 && fitS < 2 ? fitS : 0)];
    for (const c of shuffle(cand)) { if (pool.size >= 4) break; pool.add(c); }
    return { kind: 'opt', info: { pts, fitS, fitN }, opts: shuffle([...pool]).map(c => A.callTxt(c)), ans: [A.callTxt(ans)], why: t(pts >= 33 ? 'lw.slam' : pts >= 25 ? (fitS >= 2 ? 'lw.gameM' : 'lw.gameN') : 'lw.part', { p: pts, s: fitS >= 0 ? BR.SYM[fitS] : '' }) };
  },
  finesse() { return ddProblem('finesse'); },
  trumps() { return ddProblem(Math.random() < .5 ? 'draw' : 'ruff'); },
  lead() {
    for (let k = 0; k < 300; k++) {
      const hands = deal(), S = BR.newBoard(hands, 3, [false, false], 1);
      while (S.phase === 'auction') BR.call(S, S.turn, BS.choose(S, S.turn, 20).c);
      if (!S.contract || S.contract.decl !== 3) continue;
      const h = hands[0], L = BR.lens(h), tr = S.contract.strain;
      const pd = S.calls.filter(x => x.s === 2 && BR.isBid(x.c) && BR.strainOf(x.c) < 4).map(x => BR.strainOf(x.c)).filter(s => L[s]);
      let why = null, ans = null;
      const c = AI.openingLead(S, 0), s = BR.suit(c);
      if (pd.length && s === pd[pd.length - 1]) { ans = s; why = 'pd'; }
      else if (tr === 4 && !pd.length) { const mx = Math.max(...L); if (L[s] === mx && L.filter(x => x === mx).length === 1 && mx >= 5) { ans = s; why = 'long'; } }
      else if (tr < 4 && !pd.length) { const r = h.filter(x => BR.suit(x) === s).map(BR.rank).sort((a, b) => b - a); if (r[0] >= 12 && r[1] === r[0] - 1 && r[2] === r[0] - 2) { ans = s; why = 'seq'; } }
      if (ans == null) continue;
      const opts = [3, 2, 1, 0].filter(x => L[x]);
      return { kind: 'suit', hand: h, calls: S.calls.slice(), dealer: 3, ct: S.contract, opts, ans: [ans], card: c, why: t('lw.lead.' + why, { s: BR.SYM[ans], c: BR.name(c) }) };
    }
  },
};
function hcpDetail(h) { const n = r => h.filter(c => BR.rank(c) === r).length; return ['A', 'K', 'Q', 'J'].map((x, i) => n(14 - i) ? `${x}×${n(14 - i)}` : '').filter(Boolean).join(' '); }
/* double-dummy play problems from templates; the right card must be the only best group (checked here, and by the verifier) */
function ddProblem(type) {
  for (let k = 0; k < 400; k++) {
    const P = type === 'finesse' ? tplFinesse() : tplTrump(type);
    if (!P) continue;
    const S = P.S, an = DDS.analyze(S.hands, S.contract.strain, S.turn, S.trick);
    const best = Math.max(...an.map(x => x.t)), good = an.filter(x => x.t === best).map(x => x.c), bad = an.filter(x => x.t < best);
    if (!bad.length || !good.every(c => P.ok(c))) continue;
    return { kind: 'play', S, seat: S.turn, ans: good, why: t('lw.' + type), type, need: best };
  }
}
function fillHands(used, counts, rng) {
  const pool = []; for (let c = 0; c < 52; c++) if (!used.has(c)) pool.push(c);
  shuffle(pool); const out = counts.map(() => []);
  counts.forEach((n, i) => { while (out[i].length < n) out[i].push(pool.pop()); });
  return out;
}
// N leads, S has A-Q in a suit, E has the K: lead low from North (step 1), or play the Q when East plays low (step 2)
function tplFinesse() {
  const s = R(0, 3), k = 4, nt = Math.random() < .6 ? 4 : (s + R(1, 3)) % 4;
  const A_ = BR.card(s, 14), Q_ = BR.card(s, 12), K_ = BR.card(s, 13);
  const smalls = shuffle([2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(r => BR.card(s, r)));
  const N = [smalls[0], smalls[1]], E = [K_, smalls[2]], W = [smalls[3]], Sx = [A_, Q_];
  const used = new Set([...N, ...E, ...W, ...Sx]);
  const others = [], pool = []; for (let c = 0; c < 52; c++) if (!used.has(c) && BR.suit(c) !== s) pool.push(c);
  shuffle(pool);
  const take = n => pool.splice(0, n);
  const hands = [Sx.concat(take(k - 2)), W.concat(take(k - 1)), N.concat(take(k - 2)), E.concat(take(k - 2))];
  const S = BR.newBoard(hands, 0, [false, false], 1);
  S.phase = 'play'; S.contract = { level: 1, strain: nt, dbl: 0, decl: 0 }; S.tn = 13 - k; S.turn = 2; S.leader = 2; S.calls = [];
  if (Math.random() < .5) return { S, ok: c => BR.suit(c) === s && c !== A_ && c !== Q_ && N.includes(c) };
  // step 2: North led a small card, East played low
  BR.play(S, 2, Math.min(...N)); BR.play(S, 3, smalls[2]);
  return { S, ok: c => c === Q_ };
}
// trump play: draw the last trumps, or ruff a loser in dummy
function tplTrump(type) {
  const tr = R(0, 3), k = 5;
  const hands = deal().map(h => h.slice(0, 0));
  const d = BR.shuffled(Math.random), trumps = d.filter(c => BR.suit(c) === tr), side = d.filter(c => BR.suit(c) !== tr);
  if (type === 'draw') {
    // S: 3 top trumps, E or W: 1–2 small trumps; the rest random side cards
    const top = trumps.sort((a, b) => b - a), S0 = top.slice(0, 2), N0 = [top[3]], opp = top.slice(4, 4 + R(1, 2));
    const who = Math.random() < .5 ? 1 : 3;
    const H = [[...S0], [], [...N0], []]; opp.forEach(c => H[who].push(c));
    const used = new Set([].concat(...H));
    const pool = side.filter(c => !used.has(c));
    for (let s = 0; s < 4; s++) while (H[s].length < k) H[s].push(pool.pop());
    const S = BR.newBoard(H, 0, [false, false], 1);
    S.phase = 'play'; S.contract = { level: 1, strain: tr, dbl: 0, decl: 0 }; S.tn = 13 - k; S.turn = 0; S.leader = 0; S.calls = [];
    return { S, ok: c => BR.suit(c) === tr };
  }
  // ruff: N short in a side suit with trumps, S has losers there
  const ss = (tr + R(1, 3)) % 4;
  const sideS = d.filter(c => BR.suit(c) === ss).sort((a, b) => a - b);
  const H = [[sideS[0], sideS[1]], [], [trumps[0], trumps[1]], []];
  const used = new Set([].concat(...H));
  const pool = d.filter(c => !used.has(c) && !(BR.suit(c) === ss && false));
  shuffle(pool);
  for (let s = 0; s < 4; s++) while (H[s].length < k) { const c = pool.pop(); if (s === 2 && BR.suit(c) === ss) { pool.unshift(c); continue; } H[s].push(c); }
  const S = BR.newBoard(H, 0, [false, false], 1);
  S.phase = 'play'; S.contract = { level: 1, strain: tr, dbl: 0, decl: 0 }; S.tn = 13 - k; S.turn = 0; S.leader = 0; S.calls = [];
  return { S, ok: c => BR.suit(c) === ss };
}

/* ---------------- the list ---------------- */
function picHtml(id) { return `<span class="mc-row">${CS(PIC[id]).map((c, i) => Cards.mini(c).replace('class="mc', `style="--i:${i}" class="mc`)).join('')}</span>`; }
function listHtml() {
  const c = CATS.find(x => x.id === cat), passed = id => progress(id).pass;
  const tabs = CATS.map(x => `<button type="button" class="lc-tab${x.id === cat ? ' sel' : ''}" data-cat="${x.id}"><span class="lc-ico">${ICO[x.id]}</span><b>${esc(t('lcat.' + x.id))}</b><small>${x.items.filter(passed).length}/${x.items.length}</small></button>`).join('');
  const done = c.items.filter(passed).length;
  const head = `<div class="lc-head"><span class="lc-ico lg">${ICO[c.id]}</span><div><b>${esc(t('lcat.' + c.id))}</b><p>${esc(t('lcatd.' + c.id))}</p></div><div class="lc-prog"><small>${esc(t('lsn.passed', { n: done, m: c.items.length }))}</small><span class="bar"><i style="width:${done / c.items.length * 100}%"></i></span></div></div>`;
  const cards = c.items.map(id => { const pr = progress(id), n = ALL.findIndex(x => x.id === id) + 1;
    return `<button type="button" class="lc-card${pr.pass ? ' pass' : ''}" data-l="${id}"><span class="lc-pic br-pic">${picHtml(id)}</span><span class="lc-txt"><span class="lc-top"><em>STEP ${n}</em><small class="${pr.pass ? 'ok' : ''}">${esc(pr.pass ? t('lsn.pass') : pr.best ? t('lsn.best', { n: pr.best }) : t('lsn.new'))}</small></span><b>${esc(t('ls.' + id + '.t'))}</b><span class="lc-d">${esc(t('ls.' + id + '.d'))}</span><span class="bar"><i style="width:${(pr.best || 0) / NQ(id) * 100}%"></i></span></span></button>`; }).join('');
  return `<div class="ls-intro"><img src="${AVA}" alt="" class="ls-ava"><p class="lc-lead">${esc(t('lsn.lead'))}</p></div><div class="lc-tabs br4">${tabs}</div>${head}<div class="lc-grid">${cards}</div>`;
}
function open(o) { cur = null; if (o && o.cat) cat = o.cat; renderShell(); A.openOv('#lessonOverlay'); }
function renderShell() {
  const M = $('#lessonModal');
  const tabs = `<div class="ng-tabs lt-top"><button type="button" data-top="rules">${esc(t('btn.rules'))}</button><button type="button" class="sel" data-top="lessons">${esc(t('btn.lesson'))}</button>${window.BrTut ? `<button type="button" class="lt-tut" data-tut="1">▶ ${esc(t('tu.tab'))}</button>` : ''}</div>`;
  const body = !cur ? `<div class="lc-body">${listHtml()}</div><div class="modal-actions"><button class="mbtn go" id="lcClose">${esc(t('close'))}</button></div>` : playHtml();
  M.innerHTML = tabs + body;
  M.querySelectorAll('[data-top]').forEach(b => b.onclick = () => { if (b.dataset.top === 'rules') window.BrRules && BrRules.open(); });
  const tb = M.querySelector('[data-tut]'); if (tb) tb.onclick = () => { A.closeOv('#lessonOverlay'); BrTut.start(); };
  if (!cur) {
    M.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { cat = b.dataset.cat; renderShell(); });
    M.querySelectorAll('[data-l]').forEach(b => b.onclick = () => start(b.dataset.l));
    $('#lcClose').onclick = () => A.closeOv('#lessonOverlay');
  } else wirePlay();
}

/* ---------------- a lesson: talk → example → problems ---------------- */
// cur = { id, phase: 'talk' | 'ex' | 'test' | 'end', k (talk line), q (problem), n (problem no.), right, hint, chosen, done }
const TALKS = { trick: 3, trump: 3, dummy: 3, hcp: 3, open: 4, respond: 4, contract: 3, finesse: 3, trumps: 3, lead: 3, rebid: 3, two: 3, nt: 3, overcall: 3, blackwood: 3 };
// the browser's back button inside a lesson goes back to the list (not out of the lessons)
addEventListener('popstate', () => { if (cur && document.querySelector('#lessonOverlay.show')) { cur = null; renderShell(); } });
function start(id) { try { if (!(history.state && history.state.brLesson)) history.pushState({ brLesson: 1 }, ''); } catch (e) {} cur = { id, phase: 'talk', k: 1, n: 0, right: 0, hint: 0, chosen: null, done: false, sel: null, bidLv: 0 }; renderShell(); }
// 似た問題が続かないように：直前2問と「答え」「筋（why の型）」が同じなら作り直す（最大12回）
const qSig = q => (q.kind || '') + '|' + String(q.ans) + '|' + (q.type || '') + '|' + String(q.why || '').replace(/[0-9♠♥♦♣AKQJT]/g, '').slice(0, 24);
function freshQ(id, recent) { let q = GEN[id](); for (let i = 0; i < 12 && recent.includes(qSig(q)); i++) q = GEN[id](); return q; }
function newQ() { cur.recent = (cur.recent || []).slice(-2); cur.q = freshQ(cur.id, cur.recent); cur.recent.push(qSig(cur.q)); cur.hint = 0; cur.chosen = null; cur.done = false; cur.sel = null; cur.bidLv = 0; cur.miss = false; }
function say() {
  const id = cur.id;
  if (cur.phase === 'talk') return t('ls.' + id + '.k' + cur.k);
  if (cur.phase === 'end') return t(cur.right >= PASSN(id) ? 'lsn.endOk' : 'lsn.endNg', { n: cur.right, m: NQ(id) });
  if (cur.done) return cur.right && cur.wasRight ? t('lsn.ok') + ' ' + cur.q.why : t('lsn.ng') + ' ' + cur.q.why;
  if (cur.hint === 1) return t('ls.' + id + '.h1');
  if (cur.hint === 2) return t('ls.' + id + '.h2');
  return t(cur.phase === 'ex' ? 'ls.' + id + '.ex' : 'ls.' + id + '.q');
}
function playHtml() {
  const id = cur.id, q = cur.q;
  const dots = cur.phase === 'test' || cur.phase === 'end' ? `<span class="lq-dots">${Array.from({ length: NQ(id) }, (_, i) => `<i class="${i < cur.n - (cur.done || cur.phase === 'end' ? 0 : 1) ? (cur.res && cur.res[i] ? 'ok' : 'ng') : i === cur.n - 1 ? 'cur' : ''}"></i>`).join('')}</span>` : `<span class="lq-dots">${esc(t(cur.phase === 'ex' ? 'lsn.example' : 'lsn.idea'))}</span>`;
  const mood = cur.done ? (cur.wasRight ? AVA : AVA2) : AVA;
  const bubble = `<div class="ls-talk"><img src="${mood}" alt="" class="ls-ava"><div class="ls-bub"><b>${esc(t('tu.name'))}</b><p>${say()}</p></div></div>`;
  let stage = '';
  if (cur.phase === 'talk') stage = talkStage(id);
  else if (cur.phase !== 'end' && q) stage = stageHtml(q);
  else if (cur.phase === 'end') stage = `<div class="ls-end ${cur.right >= PASSN(id) ? 'ok' : 'ng'}"><b>${cur.right} / ${NQ(id)}</b></div>`;
  const btns = [];
  if (cur.phase === 'talk') { if (cur.k > 1) btns.push(`<button class="mbtn" id="lsPrev">${esc(t('tu.back'))}</button>`); btns.push(`<button class="mbtn go" id="lsNext">${esc(t('tu.next'))}</button>`); }
  else if (cur.phase === 'end') { btns.push(`<button class="mbtn" id="lsRetry">${esc(t('lsn.retry'))}</button>`); btns.push(`<button class="mbtn go" id="lsBack">${esc(t('lsn.back'))}</button>`); }
  else {
    if (!cur.done && cur.phase === 'test') btns.push(`<button class="mbtn" id="lsHint">${esc(t(cur.hint >= 2 ? 'lsn.answer' : 'lsn.hint', { n: cur.hint + 1 }))}</button>`);
    if (cur.done) btns.push(`<button class="mbtn go" id="lsNext">${esc(t(cur.phase === 'ex' ? 'lsn.start' : cur.n >= NQ(id) ? 'lsn.result' : 'lsn.nextQ'))}</button>`);
  }
  return `<div class="lq"><div class="lq-head"><button type="button" class="sbtn" id="lsList">‹ ${esc(t('lsn.list'))}</button><b>${esc(t('ls.' + id + '.t'))}</b>${dots}<button type="button" class="sbtn lq-quit" id="lsQuit">${esc(t('lsn.quit'))}</button></div>` +
    `<div class="lq-main">${bubble}<div class="lq-stage">${stage}</div></div><div class="modal-actions half lq-btns">${btns.join('')}</div></div>`;
}
function talkStage(id) {
  const k = cur.k;
  const show = { trick: ['5D 9D KD 3D', 'AD KD 5D', '7H 3H 9H QS'], trump: ['AH KH 2S 4H', '2S', 'KS QS JS'], dummy: [], hcp: ['AS KH QD JC', 'AS AH AD AC KS KH KD KC QS QH QD QC JS JH JD JC'], open: ['AS QS 10S 7S 3S'], respond: ['KH QH 9H'], contract: [], finesse: ['AC QC', 'KC'], trumps: ['AS KS QS', '2H'], lead: ['KS QS JS 5S', '10H 9H 8H'] }[id] || [];
  const cs = show[k - 1] || show[0];
  if (id === 'dummy' || id === 'contract') return `<div class="ls-tbl">${seatMap(id === 'dummy' ? { decl: 2, ct: { level: 4, strain: 3, dbl: 0, decl: 2 } } : null)}</div>`;
  return cs ? `<div class="ls-cards">${CS(cs).map(c => Cards.html(c, { cls: 'lc' })).join('')}</div>` : '';
}
function seatMap(o) {
  const pos = [[50, 86], [12, 50], [50, 14], [88, 50]];
  return `<div class="ls-seats">${pos.map(([x, y], s) => `<button type="button" class="ls-seat${o && o.decl === s ? ' decl' : ''}${cur && cur.done && cur.q && cur.q.ans && cur.q.ans[0] === s ? ' right' : ''}" data-s="${s}" style="left:${x}%;top:${y}%"><b>${BR.SEATL[s]}</b><small>${esc(s === 0 ? t('you') : A.SEATN(s))}${o && o.decl === s ? ' · ' + esc(t('declS')) : ''}</small></button>`).join('')}${o && o.ct ? `<span class="ls-ct">${A.ctHtml(o.ct)}</span>` : ''}</div>`;
}
const glowC = c => cur.q && (cur.phase === 'ex' || cur.hint >= 3 || cur.done) && cur.q.ans.includes(c);
function cardsRow(cs, tap) { return `<div class="ls-cards${tap ? ' tap' : ''}" style="--n:${cs.length}">${cs.map(c => Cards.html(c, { cls: 'lc' + (glowC(c) ? ' glow' : '') + (cur.chosen === c ? (cur.wasRight ? ' right' : ' wrong') : '') })).join('')}</div>`; }
function stageHtml(q) {
  const ex = cur.phase === 'ex';
  if (q.kind === 'win') return `<div class="ls-trick">${q.trick.map((c, i) => `<span class="ls-tc">${Cards.html(c, { cls: 'lc' + (glowC(c) ? ' glow' : '') + (cur.chosen === c ? (cur.wasRight ? ' right' : ' wrong') : '') })}<em>${i === 0 ? esc(t('tu.pLead')) : ''}</em></span>`).join('')}</div><p class="ls-note">${esc(q.trump >= 0 ? t('r.ui.trump', { s: BR.SYM[q.trump] }) : t('r.ui.nt'))}</p>`;
  if (q.kind === 'tap') return `<div class="ls-trick">${q.trick.map(c => `<span class="ls-tc">${Cards.html(c, { cls: 'lc' })}<em>${esc(t('tu.pLed'))}</em></span>`).join('')}</div>${cardsRow(BR.sortDisp(q.hand), true)}`;
  if (q.kind === 'seat') return `<p class="ls-note">${esc(t('lq.contract', { c: A.ctTxt(q.ct), d: A.SEATN(q.decl) }))}</p><div class="ls-tbl">${seatMap({ decl: q.decl, ct: q.ct })}</div>`;
  if (q.kind === 'opt' || q.kind === 'suit') {
    const opts = q.kind === 'suit' ? q.opts.map(s => BR.SYM[s]) : q.opts;
    const vals = q.kind === 'suit' ? q.opts : q.opts;
    let top = '';
    if (q.hand) top += cardsRow(BR.sortDisp(q.hand), false);
    if (q.info) top += `<div class="ls-facts"><span>${esc(t('lq.pts'))}<b>${q.info.pts}</b></span><span>${esc(t('lq.fit'))}<b>${q.info.fitS >= 0 ? BR.SYM[q.info.fitS] + ' ' + q.info.fitN + t('lq.cards') : t('lq.nofit')}</b></span></div>`;
    if (q.calls) top += `<div class="ls-auc">${miniAuction(q.calls, q.dealer)}</div>`;
    return top + `<div class="ls-opts">${opts.map((o, i) => { const v = vals[i]; const st = (ex || cur.hint >= 3 || cur.done) && q.ans.includes(v) ? ' glow' : cur.chosen === v ? (cur.wasRight ? ' right' : ' wrong') : ''; return `<button type="button" class="ls-opt${st}" data-o="${i}">${q.kind === 'suit' ? SY(v) : esc(o)}</button>`; }).join('')}</div>`;
  }
  if (q.kind === 'bid') {
    const want = (ex || cur.hint >= 3 || cur.done) ? q.ans[0] : null;
    return cardsRow(BR.sortDisp(q.hand), false) + `<div class="ls-auc">${miniAuction(q.calls, q.dealer, true)}</div>` + lsBox(want);
  }
  if (q.kind === 'play') {
    const S = q.S, see = s => s === 0 || s === 2;
    const hand = (s, lab) => `<div class="ls-h s${s}"><small>${esc(lab)}</small>${see(s) ? `<div class="ls-cards${S.turn === s && !cur.done ? ' tap' : ''}">${BR.sortDisp(S.hands[s], S.contract.strain < 4 ? S.contract.strain : null).map(c => Cards.html(c, { cls: 'lc' + (glowC(c) ? ' glow' : '') + (cur.chosen === c ? (cur.wasRight ? ' right' : ' wrong') : '') + (S.turn === s && !BR.legal(S, s).includes(c) ? ' off' : '') })).join('')}</div>` : `<span class="ls-backs">${S.hands[s].map(() => '<i></i>').join('')}</span>`}</div>`;
    return `<p class="ls-note">${esc(t('lq.play', { tr: S.contract.strain === 4 ? t('nt') : BR.SYM[S.contract.strain], s: A.SEATN(S.turn) }))}</p><div class="ls-play">${hand(2, A.SEATN(2) + ' (' + t('dummyS') + ')')}${hand(1, A.SEATN(1))}${hand(3, A.SEATN(3))}<div class="ls-tr">${S.trick.map(x => `<span class="ls-tc">${Cards.html(x.c, { cls: 'lc' })}<em>${esc(A.SEATN(x.s))}</em></span>`).join('')}</div>${hand(0, t('you'))}</div>`;
  }
  return '';
}
function miniAuction(calls, dealer, ask) {
  const order = [1, 2, 3, 0], rows = []; let row = [];
  for (let i = 0; i < order.indexOf(dealer); i++) row.push('<td></td>');
  calls.forEach(x => { row.push(`<td>${A.callHtml(x.c)}</td>`); if (row.length === 4) { rows.push(row); row = []; } });
  if (ask) { row.push('<td class="cur">?</td>'); }
  if (row.length) { while (row.length < 4) row.push('<td></td>'); rows.push(row); }
  return `<table class="br-auc small"><thead><tr>${order.map(s => `<th>${esc(A.SEATN(s))}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.join('')}</tr>`).join('')}</tbody></table>`;
}
// the bidding box of the lessons (all calls; the wanted one glows in the example and after the 3rd hint)
// the calls that are legal after the auction of the question (X and XX are often not)
function legalOf(q) { try { const S = BR.newBoard([[], [], [], []], q.dealer, [false, false], 1); (q.calls || []).forEach(x => BR.call(S, S.turn, x.c)); return new Set(BR.legalCalls(S, S.turn)); } catch (e) { return null; } }
function lsBox(want) {
  const lv = cur.bidLv, sel = cur.sel, LG = cur.q ? legalOf(cur.q) : null, dis = c => LG && !LG.has(c) ? ' disabled' : '';
  const g = c => want === c ? ' glow' : sel === c ? ' sel' : '';
  return `<div class="bbox ls-bbox"><div class="bb-row lv">${[1, 2, 3, 4, 5, 6, 7].map(l => `<button type="button" class="bb-lv${lv === l ? ' sel' : ''}${want != null && BR.isBid(want) && BR.level(want) === l && lv !== l ? ' glow' : ''}" data-lv="${l}">${l}</button>`).join('')}</div>` +
    `<div class="bb-row ot"><button type="button" class="bb-o ps${g(BR.PASS)}" data-call="0">${esc(t('call.pass'))}</button><button type="button" class="bb-o x${g(BR.DBL)}" data-call="1"${dis(BR.DBL)}>X</button><button type="button" class="bb-o xx${g(BR.RDBL)}" data-call="2"${dis(BR.RDBL)}>XX</button></div>` +
    `<div class="bb-row st">${[0, 1, 2, 3, 4].map(s => { const c = lv ? BR.bid(lv, s) : -1; return `<button type="button" class="bb-st st${s}${c >= 0 ? g(c) : ''}" data-st="${s}"${lv ? '' : ' disabled'}>${s === 4 ? esc(t('nt')) : SY(s)}</button>`; }).join('')}</div>` +
    `<button type="button" class="abtn go bb-go" id="lsBid"${sel != null && !cur.done ? '' : ' disabled'}>${esc(sel != null ? t('btn.bidC', { c: A.callTxt(sel) }) : t('btn.bid'))}</button></div>`;
}
function wirePlay() {
  const M = $('#lessonModal');
  const q = cur.q;
  const nx = $('#lsNext'); if (nx) nx.onclick = next;
  const pv = $('#lsPrev'); if (pv) pv.onclick = () => { cur.k--; renderShell(); };
  const ql = $('#lsList'), qq = $('#lsQuit'); if (ql) ql.onclick = () => { cur = null; renderShell(); }; if (qq) qq.onclick = () => { cur = null; renderShell(); };
  const rt = $('#lsRetry'); if (rt) rt.onclick = () => start(cur.id);
  const bk = $('#lsBack'); if (bk) bk.onclick = () => { const id = cur.id; cur = null; renderShell(); const el = document.querySelector(`#lessonModal [data-l="${id}"]`); if (el) el.scrollIntoView({ block: 'center' }); };
  const hb = $('#lsHint'); if (hb) hb.onclick = () => { cur.hint++; if (cur.hint >= 3) { cur.miss = true; } A.sfx('sel'); renderShell(); };
  if (!q || cur.done || cur.phase === 'talk' || cur.phase === 'end') return;
  // answers
  M.querySelectorAll('.ls-trick .cd, .ls-cards.tap .cd').forEach(el => el.onclick = () => answer(+el.dataset.c));
  M.querySelectorAll('.ls-seat').forEach(el => el.onclick = () => answer(+el.dataset.s));
  M.querySelectorAll('.ls-opt').forEach(el => el.onclick = () => { const i = +el.dataset.o; answer(q.kind === 'suit' ? q.opts[i] : q.opts[i]); });
  M.querySelectorAll('.ls-bbox [data-lv]').forEach(b => b.onclick = () => { cur.bidLv = +b.dataset.lv; A.sfx('sel'); renderShell(); });
  M.querySelectorAll('.ls-bbox [data-st]').forEach(b => b.onclick = () => { cur.sel = BR.bid(cur.bidLv, +b.dataset.st); A.sfx('sel'); renderShell(); });
  M.querySelectorAll('.ls-bbox [data-call]').forEach(b => b.onclick = () => { cur.sel = +b.dataset.call; cur.bidLv = 0; A.sfx('sel'); renderShell(); });
  const lb = $('#lsBid'); if (lb) lb.onclick = () => { if (cur.sel != null) answer(cur.sel); };
}
function answer(v) {
  const q = cur.q;
  if (q.kind === 'tap' && !q.hand.includes(v)) return;
  if (q.kind === 'play' && (!q.S.hands[q.S.turn].includes(v) || !BR.legal(q.S, q.S.turn).includes(v))) { A.sfx('bad'); return; }
  const ok = q.ans.includes(v);
  if (cur.phase === 'ex' && !ok) { A.sfx('bad'); cur.chosen = v; cur.wasRight = false; renderShell(); return; }
  cur.chosen = v; cur.wasRight = ok; cur.done = true;
  if (cur.phase === 'test') { cur.res = cur.res || []; const right = ok && !cur.miss; cur.res[cur.n - 1] = right; if (right) cur.right++; cur.wasRight = right || ok; }
  A.sfx(ok ? 'ok' : 'bad');
  renderShell();
}
function next() {
  const id = cur.id;
  if (cur.phase === 'talk') { if (cur.k < TALKS[id]) { cur.k++; renderShell(); return; } cur.phase = 'ex'; newQ(); renderShell(); return; }
  if (cur.phase === 'ex') { cur.phase = 'test'; cur.n = 1; cur.right = 0; cur.res = []; newQ(); renderShell(); return; }
  if (cur.phase === 'test') {
    if (cur.n < NQ(id)) { cur.n++; newQ(); renderShell(); return; }
    cur.phase = 'end';
    const pr = progress(id); pr.best = Math.max(pr.best || 0, cur.right); if (cur.right >= PASSN(id)) pr.pass = true; PR[id] = pr; saveP();
    A.sfx(cur.right >= PASSN(id) ? 'win' : 'bad');
    renderShell(); return;
  }
}
document.addEventListener('keydown', e => {
  if (!cur || !document.querySelector('#lessonOverlay.show')) return;
  if ((e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') && $('#lsNext')) { e.preventDefault(); $('#lsNext').click(); }
  else if (e.key === 'ArrowLeft' && $('#lsPrev')) { e.preventDefault(); $('#lsPrev').click(); }
});
window.BrLessons = { open, GEN, freshQ, qSig, ALL, CATS, NQ, PASSN, relang() { if (document.querySelector('#lessonOverlay.show')) renderShell(); } };
})();
