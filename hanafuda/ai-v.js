/* 花札の追加ルールのAI (hanafuda/ai-v.js) — 八八・花合わせ（Lv.1〜8）・おいちょかぶ（Lv.1〜3）
   Matching games: determinized Monte Carlo. The cards it cannot see (the others' hands and the pack) are dealt at random
   into many "possible worlds"; every candidate move is played out in each world to the end of the month with a quick greedy
   policy, and the move with the best average result (its own points for the month) is chosen. The level sets the number of
   worlds and how often it plays a careless move. It never looks at hidden cards.
   おいちょかぶ: draw / stand by the chance of beating the 親 (or, as 親, the bets on the table), counted over random
   completions of the cards it cannot see. */
(function (root) {
  'use strict';
  const HF = root.HF || (typeof require !== 'undefined' ? require('./engine.js') : null);
  const V = root.HFV || (typeof require !== 'undefined' ? require('./engine-v.js') : null);
  const month = HF.month, CARDS = HF.CARDS;

  // Lv.1〜8 (2026-12-04: was 1〜10; the top three steps could not be told apart — the levels now about double the worlds each step)
  const LV_M = [0, 0, 3, 6, 12, 20, 36, 64, 120];          // worlds per move (Lv.1 = the quick policy only)
  const LV_EPS = [0, .6, .3, .2, .13, .08, .05, .03, .01];   // careless moves
  const LV_O = [0, 0, 0, 240];                                      // おいちょかぶ (Lv.1〜3): completions per decision at Lv.3

  // sets that matter for the quick policy: [cards, weight]
  const SETS = {
    hachi: [[V.LIGHTS.filter(c => c !== 40), 14], [V.AKA, 12], [V.AO, 12], [V.TANS9, 5]],
    hana: [[V.LIGHTS, 10], [V.AKA, 9], [V.AO, 9], [V.TANS9, 4], [V.SUGA, 7], [V.MKB, 6], [V.ISC, 6], [[8, 32], 6], [[28, 32], 6], [V.KUSA, 6]],
  };
  // card → the sets it belongs to (for the quick policy)
  const SETOF = {};
  for (const g in SETS) { SETOF[g] = Array.from({ length: 48 }, () => []); for (const sw of SETS[g]) for (const c of sw[0]) SETOF[g][c].push(sw); }
  const HAS = new Uint8Array(48);
  // how good is it for p to take these cards (points + closeness to a set)
  function gainOf(s, p, got) {
    let v = 0; const caps = s.caps[p], so = SETOF[s.g];
    HAS.fill(0); for (const c of caps) HAS[c] = 1; for (const c of got) HAS[c] = 1;
    for (const c of got) {
      v += V.cardPts(c);
      for (const [set, w] of so[c]) { let have = 0; for (const x of set) have += HAS[x]; v += w * have / set.length; }
    }
    return v;
  }
  // quick policy for one step (used in playouts and by Lv.1)
  function quick(s, r, eps) {
    if (s.phase === 'sage') return 'stop';
    const p = s.turn;
    if (s.phase === 'play') {
      const A = s.hands[p];   // (no copy: read only here)
      if (A.length === 1) return A[0];
      if (r() < eps) return A[Math.floor(r() * A.length)];
      let best = A[0], bv = -1e9;
      for (const c of A) {
        const m = month(c); let n = 0, hi = -1, hv = -1; const same = [];
        for (const f of s.field) if (month(f) === m) { n++; same.push(f); const v = V.cardPts(f); if (v > hv) { hv = v; hi = f; } }
        let v;
        if (n) { const got = n === 3 ? same : [same.reduce((a, b) => V.cardPts(b) > V.cardPts(a) ? b : a)]; got.push(c); v = 30 + gainOf(s, p, got); }
        else v = -V.cardPts(c) - gainOf(s, p, [c]) * .5;   // throw away the cheapest card
        v += r() * 0.5;
        if (v > bv) { bv = v; best = c; }
      }
      return best;
    }
    const A = V.actions(s);
    if (A.length === 1) return A[0];
    if (r() < eps) return A[Math.floor(r() * A.length)];
    if (s.phase === 'pickPlay' || s.phase === 'pickDraw') { let b = A[0], bv = -1e9; for (const f of A) { const v = gainOf(s, p, [f]); if (v > bv) { bv = v; b = f; } } return b; }
    return A[0];
  }
  function unseen(s, me) {
    const known = new Set([...s.hands[me], ...s.field, ...s.caps[0], ...s.caps[1], ...s.caps[2]]);
    if (s.pending != null && (s.phase === 'pickPlay' || s.phase === 'pickDraw')) known.add(s.pending);
    return [...Array(48).keys()].filter(c => !known.has(c));
  }
  function world(s, me, r) {
    const w = V.clone(s), u = HF.shuffle(unseen(s, me), r);
    let k = 0;
    for (let p = 0; p < 3; p++) if (p !== me) { const n = s.hands[p].length; w.hands[p] = u.slice(k, k + n).sort((a, b) => a - b); k += n; }
    w.deck = u.slice(k);
    return w;
  }
  // the playout runs in place on its own copy (no copying or logging per step: about 4× faster than V.apply);
  // it makes the same choices as V.apply + quick with the same random numbers (tools/test-variants.js checks this)
  function takeIn(w, p, c, f) {
    const m = month(c), same = w.field.filter(x => month(x) === m), got = same.length === 3 ? same : [f];
    w.field = w.field.filter(x => got.indexOf(x) < 0); w.caps[p].push(c, ...got);
  }
  function placeIn(w, p, c, r) {
    const ms = V.matches(w.field, c);
    if (!ms.length) { w.field.push(c); return; }
    if (ms.length === 2) { w.phase = 'pickPlay'; w.pending = c; const f = quick(w, r, .08); w.pending = null; takeIn(w, p, c, f); return; }
    takeIn(w, p, c, ms[0]);
  }
  function playout(w, r) {
    for (let g = 0; g < 60 && w.phase !== 'over'; g++) {
      const p = w.turn;
      if (w.phase === 'sage') { w = V.apply(w, 'stop'); break; }
      if (w.phase !== 'play') { w = V.apply(w, w.phase === 'draw' ? 'draw' : quick(w, r, .08)); continue; }
      const c = quick(w, r, .08);
      w.hands[p].splice(w.hands[p].indexOf(c), 1);
      placeIn(w, p, c, r);
      placeIn(w, p, w.deck.pop(), r);
      w.phase = 'play';
      if (w.g === 'hachi') {
        const now = V.dekiyaku(w.caps[p]);
        if (now.length > w.deki[p].length || now.some(y => !w.deki[p].some(z => z.id === y.id))) {
          w.deki[p] = now;
          w.phase = 'over'; w.result = V.settleHachi(w, w.sage && w.sage.p !== p ? 'beat' : 'deki', p); break;
        }
      }
      w.turn = (p + 1) % 3;
      if (!w.hands[0].length && !w.hands[1].length && !w.hands[2].length) { w.phase = 'over'; w.result = w.g === 'hachi' ? V.settleHachi(w, 'cards') : V.settleHana(w); }
    }
    return w;
  }
  function playoutRef(w, r) {   // the plain version (for the test)
    let g = 0;
    while (w.phase !== 'over' && g++ < 200) w = V.apply(w, w.phase === 'draw' ? 'draw' : quick(w, r, .08));
    return w;
  }
  function choose(s, lv, seed) {
    lv = Math.max(1, Math.min(s.g === 'hachi' ? 6 : 8, lv | 0));   // 八八: Lv.1〜6 (Lv.8 against Lv.6 could not be told apart: +4.3±4.5 文 per month)
    const r = HF.rng(seed >>> 0), A = V.actions(s), me = s.turn;
    if (A.length === 1) return { action: A[0], scores: [] };
    if (lv === 1 || r() < LV_EPS[lv] * (s.phase === 'sage' ? .5 : 1)) return { action: quick(s, r, LV_EPS[lv]), scores: [] };
    const M = LV_M[lv], tot = A.map(() => 0);
    for (let i = 0; i < M; i++) {
      const w = world(s, me, r), seedW = (r() * 4294967296) >>> 0;
      A.forEach((a, j) => { const rr = HF.rng(seedW); const e = playout(V.apply(w, a), rr); tot[j] += e.result.pay[me]; });
    }
    let bj = 0; for (let j = 1; j < A.length; j++) if (tot[j] > tot[bj]) bj = j;
    return { action: A[bj], scores: A.map((a, j) => ({ a, v: tot[j] / M })) };
  }

  // ---------------- おいちょかぶ ----------------
  const O = V.oicho;
  function oUnseen(s, me) {
    const hid = new Set(O.hidden(s, me));
    const seen = new Set();
    s.piles.forEach(p => p.cards.forEach(c => { if (!hid.has(c)) seen.add(c); }));
    s.dcards.forEach(c => { if (!hid.has(c)) seen.add(c); });
    return [...Array(40).keys()].filter(c => !seen.has(c));
  }
  // the 親's simple habit, as the 子 imagine it: draws at 4 and 5, stands at 6
  function dealerFinish(dc, deck, o) {
    const rule = O.drawRule(dc, true, o);
    if (rule === 'must' || (rule === 'may' && O.val(dc) <= 5)) return dc.concat([deck.pop()]);
    return dc;
  }
  // a 子 at its pile: expected result of draw / stand (in bets)
  function childEV(s, me, pile, n, r) {
    const P = s.piles[pile], u = oUnseen(s, me), ev = { draw: 0, stand: 0 };
    const hidDealer = s.dcards.length;   // the 親's cards are all hidden from a 子 here
    for (let i = 0; i < n; i++) {
      const d = HF.shuffle(u.slice(), r);
      const dc = d.splice(0, hidDealer);
      const mine3 = d.pop();
      const deck = d;
      const fin = dealerFinish(dc, deck.slice(), s.o);
      ev.stand += O.compare(P.cards, fin, s.o);
      const fin2 = dealerFinish(dc, deck.slice(), s.o);
      ev.draw += O.compare(P.cards.concat([mine3]), fin2, s.o);
    }
    return { draw: ev.draw / n, stand: ev.stand / n };
  }
  // the 親: expected take of draw / stand over the bets on the table
  function dealerEV(s, n, r) {
    const me = s.dealer, u = oUnseen(s, me), ev = { draw: 0, stand: 0 };
    const hid = s.piles.filter(p => p.by >= 0 && p.cards.length >= 2).length;
    for (let i = 0; i < n; i++) {
      const d = HF.shuffle(u.slice(), r);
      const piles = s.piles.map(p => p.by < 0 ? null : (p.cards.length >= 2 ? [p.cards[0], d.pop(), ...p.cards.slice(2)] : p.cards));
      const extra = d.pop();
      let a = 0, b = 0;
      s.piles.forEach((p, k) => { if (!piles[k]) return; a -= O.compare(piles[k], s.dcards, s.o) * p.bet; b -= O.compare(piles[k], s.dcards.concat([extra]), s.o) * p.bet; });
      ev.stand += a; ev.draw += b;
    }
    void hid;
    return { draw: ev.draw / n, stand: ev.stand / n };
  }
  // Lv.1: any pile, any bet, stands on 4〜5 and draws on 6 (and on 9・9). Lv.2: rule of thumb (draws at 5 and below, bets 2〜3).
  // Lv.3: bets big only on a pile that can become シッピン (a first card 1 or 4: the only piles that win on average,
  // measured over 6,000 deals) and small elsewhere; draws or stands by the counted chances.
  function oChoose(s, lv, seed) {
    lv = Math.max(1, Math.min(3, lv | 0));
    const r = HF.rng(seed >>> 0), who = O.who(s), mx = s.o.maxBet;
    if (s.phase === 'bet') {
      const free = [...new Set(O.actions(s).map(a => a.pile))];
      let pile = free[Math.floor(r() * free.length)], bet;
      if (lv === 1) bet = 1 + Math.floor(r() * mx);
      else if (lv === 2) bet = Math.min(mx, 2 + Math.floor(r() * 2));
      else { const good = free.filter(i => [1, 4].includes(O.num(s.piles[i].cards[0]))); if (good.length) { pile = good[0]; bet = mx; } else bet = 1; }
      return { action: { pile, bet } };
    }
    const cards = s.phase === 'draw' ? s.piles[s.cur].cards : s.dcards;
    // Lv.1 plays by feel the wrong way round: stands on a low 4–5 and draws on 6, and spoils a Shippin half the time
    if (lv === 1) { const v = O.val(cards); return { action: O.special(cards, s.phase === 'dealer', s.o) ? (r() < .5 ? 'draw' : 'stand') : v >= 6 ? 'draw' : v === 9 ? 'stand' : 'stand' }; }
    if (lv === 2) return { action: O.special(cards, s.phase === 'dealer', s.o) ? 'stand' : O.val(cards) <= 5 ? 'draw' : 'stand' };
    const n = LV_O[lv];
    const ev = s.phase === 'draw' ? childEV(s, who, s.cur, n, r) : dealerEV(s, n, r);
    return { action: ev.draw > ev.stand ? 'draw' : 'stand', scores: ev };
  }

  const API = { choose, oChoose, quick, LV_M, playout, playoutRef };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.HFVAI = API;
})(typeof self !== 'undefined' ? self : this);
