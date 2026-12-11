/* 花札の追加ルール — 八八（はちはち）・花合わせ・おいちょかぶ (hanafuda/engine-v.js)
   Pure logic (no DOM): used by the page (app-v.js), the AI worker (worker-v.js) and the node tests (tools/test-variants.js).
   Needs engine.js (HF: CARDS, month, rng, shuffle). Rule sources and the choices made: claude/hanafuda-spec.md「追加ルール」.
   Seats: 0 = you. Matching games (八八・花合わせ) have 3 seats, turn order oya → oya+1 → oya+2.
   おいちょかぶ has 4 seats (one 親 = dealer, three 子).
   Money-free: every payment is in game points (八八: 文, 12文 = 1貫; 花合わせ・おいちょかぶ: 点). */
(function (root) {
  'use strict';
  const HF = root.HF || (typeof require !== 'undefined' ? require('./engine.js') : null);
  const CARDS = HF.CARDS, month = HF.month;
  const PTS = { hikari: 20, tane: 10, tan: 5, kasu: 1 };
  const cardPts = id => PTS[CARDS[id].type];
  const sumPts = ids => { let n = 0; for (const c of ids) n += PTS[CARDS[c].type]; return n; };

  // ---------- options ----------
  const DEF = {
    hachi: { months: 12, field: 'std', carry: true, teyaku: true, teySum: false, sage: true, sagePen: 'nintendo', toku: true },
    hana: { months: 12, field: 'off', ameshima: 'yaku', fuke: false, kasuHand: false },
    oicho: { rounds: 12, tie: 'draw', special: true, shippin: 'any', maxBet: 5 },
  };
  const opts = (g, o) => Object.assign({}, DEF[g], o || {});

  // ---------- card sets ----------
  const LIGHTS = [0, 8, 28, 40, 44];
  const AKA = [1, 5, 9], AO = [21, 33, 37], KUSA = [13, 17, 25];
  const TANS9 = [1, 5, 9, 13, 17, 21, 25, 33, 37];     // the nine ribbons without the willow ribbon
  const SUGA = [0, 4, 8], MKB = [0, 44, 28], ISC = [24, 36, 20], AME = [40, 41, 42, 43];
  const OBA = [0, 8, 28], ZEPPA = [40, 44];             // 大場 (pine, cherry, pampas brights) / 絶場 (willow, paulownia brights)

  // field multiplier at the deal. carry: {mult} the minimum carried from the last month.
  // hachi: 大場 x2, 絶場 x4 (Nintendo「八八」); hana (option): 大場 x2, 絶場 x3 (Nintendo「花合わせ」)
  function fieldKind(field, game, o, carry) {
    if (game === 'hana' && o.field !== 'on') return { mult: 1, kind: 'ko', next: 1 };
    if (game === 'hachi' && o.field === 'off') return { mult: 1, kind: 'ko', next: 1 };
    const big = game === 'hana' ? 3 : 4;
    const nO = field.filter(c => OBA.includes(c)).length, nZ = field.filter(c => ZEPPA.includes(c)).length;
    let mult = nZ ? big : nO ? 2 : 1;
    // the next month: two or more of a kind → the same field again; both kinds → 大場 next (Nintendo「八八」)
    let next = 1;
    if (o.carry !== false && game === 'hachi') { if (nZ >= 2) next = big; else if (nZ && nO) next = 2; else if (nO >= 2) next = 2; }
    // a field carried from last month: it applies when higher; when this month's own field is higher it waits for the next month
    if (carry && carry > mult) mult = carry;
    else if (carry && carry < mult && o.carry !== false) next = Math.max(next, carry);
    return { mult, kind: mult >= big ? 'zeppa' : mult === 2 ? 'oba' : 'ko', next };
  }

  // ======================================================================
  // 八八: 手役 (teyaku) on the 7-card hand. Returns {list:[{id,kan}], kan, three:[months that are a 三本-type]}
  // Sources: Board Game Arena「Hachi-hachi」help, 高橋氏「八八の遊び方」(asahi-net). Willow cards count as kasu here.
  function teyaku(hand) {
    const list = [];
    // chaff type
    let li = 0, ta = 0, tn = 0, ka = 0;
    for (const c of hand) {
      const t = month(c) === 10 ? 'kasu' : CARDS[c].type;
      if (t === 'hikari') li++; else if (t === 'tane') ta++; else if (t === 'tan') tn++; else ka++;
    }
    if (ka === 7) list.push({ id: 'karasu', kan: 4, nuke: true });
    else if (li === 1 && ka === 6) list.push({ id: 'pikaichi', kan: 4 });
    else if (ta === 1 && ka === 6) list.push({ id: 'toichi', kan: 3, nuke: true });
    else if (tn === 1 && ka === 6) list.push({ id: 'tanichi', kan: 3, nuke: true });
    else if (!li && !ta && tn >= 2) list.push({ id: 'aka', kan: 2, nuke: true });
    // month distribution
    const cnt = new Array(12).fill(0);
    for (const c of hand) cnt[month(c)]++;
    const weak = m => m === 3 || m === 4 || m === 6 || (m === 11 && hand.filter(c => month(c) === 11 && CARDS[c].type === 'kasu').length === 3);
    const ms = [...Array(12).keys()].filter(m => cnt[m]).sort((a, b) => cnt[b] - cnt[a]);
    const pat = ms.map(m => cnt[m]).join('');
    const threes = ms.filter(m => cnt[m] === 3);
    let suit = null;
    if (pat === '43') suit = { id: 'shiso', kan: 20 };
    else if (pat === '421') suit = { id: 'ichinishi', kan: 8 };
    else if (pat === '322') suit = { id: 'haneken', kan: 7 };
    else if (pat === '4111') suit = { id: 'teshi', kan: 6 };
    else if (pat === '331') { const w = threes.filter(weak).length; suit = w === 2 ? { id: 'nitatesan', kan: 8 } : w === 1 ? { id: 'santatesan', kan: 7 } : { id: 'nisanbon', kan: 6 }; }
    else if (pat === '2221') suit = { id: 'kuttsuki', kan: 4 };
    else if (pat === '31111' || pat === '3211') suit = weak(threes[0]) ? { id: 'tatesanbon', kan: 3 } : { id: 'sanbon', kan: 2 };
    if (suit) { if (/sanbon|tatesan|shiso/.test(suit.id)) suit.three = pat === '43' ? ms.filter(m => cnt[m] === 3) : threes; list.push(suit); }
    let kan = 0; for (const y of list) kan += y.kan;
    return { list, kan };
  }

  // 八八: 出来役 on the captured cards. Returns [{id,kan}]
  function dekiyaku(caps) {
    const has = new Uint8Array(48); for (const c of caps) has[c] = 1;
    const L = [];
    const nl = LIGHTS.filter(c => has[c]).length;
    if (nl === 5) L.push({ id: 'goko', kan: 12 });
    else if (nl === 4 && !has[40]) L.push({ id: 'shiko', kan: 10 });
    if (AKA.every(c => has[c])) L.push({ id: 'akatan', kan: 7 });
    if (AO.every(c => has[c])) L.push({ id: 'aotan', kan: 7 });
    if (TANS9.filter(c => has[c]).length >= 7) L.push({ id: 'nanatan', kan: 10 });
    return L;
  }
  const kanOf = L => L.reduce((a, y) => a + y.kan, 0);

  // ======================================================================
  // 花合わせ: 役 on the captured cards (points). Sources: Wikipedia「花合わせ」, Nintendo「花合わせ」.
  // 五光 excludes 四光, 七短 excludes 六短; the rest add up.
  function hanaYaku(caps, o) {
    const has = new Uint8Array(48); for (const c of caps) has[c] = 1;
    const L = [];
    const nl = LIGHTS.filter(c => has[c]).length;
    if (nl === 5) L.push({ id: 'goko', pts: 200 });
    else if (nl === 4 && !has[40]) L.push({ id: 'shiko', pts: 60 });
    if (AKA.every(c => has[c])) L.push({ id: 'akatan', pts: 40 });
    if (AO.every(c => has[c])) L.push({ id: 'aotan', pts: 40 });
    const nt = TANS9.filter(c => has[c]).length;
    if (nt >= 7) L.push({ id: 'nanatan', pts: 40 }); else if (nt === 6) L.push({ id: 'rokutan', pts: 30 });
    if (SUGA.every(c => has[c])) L.push({ id: 'sugawara', pts: 30 });
    if (MKB.every(c => has[c])) L.push({ id: 'matsukiri', pts: 20 });
    if (ISC.every(c => has[c])) L.push({ id: 'inoshikacho', pts: 20 });
    if (has[8] && has[32]) L.push({ id: 'hanami', pts: 20 });
    if (has[28] && has[32]) L.push({ id: 'tsukimi', pts: 20 });
    if (KUSA.every(c => has[c])) L.push({ id: 'kusa', pts: 20 });
    if (AME.every(c => has[c]) && (!o || o.ameshima !== 'nagashi')) L.push({ id: 'ameshima', pts: 20 });
    return L;
  }
  // 花合わせの手役 (option): 七カス 30 / 六カス 20 from each other player
  function hanaHand(hand) {
    const k = hand.filter(c => CARDS[c].type === 'kasu').length;
    return k === 7 ? { id: 'nanakasu', pts: 30 } : k === 6 ? { id: 'rokukasu', pts: 20 } : null;
  }

  // ======================================================================
  // matching games (3 seats)
  // phase: 'play' | 'pickPlay' | 'draw' | 'pickDraw' | 'sage' (八八: stop or continue after a 出来役) | 'over'
  function deal(game, seed, oya, o, carry) {
    o = opts(game, o);
    const r = HF.rng(seed);
    for (let guard = 0; guard < 200; guard++) {
      const deck = HF.shuffle([...Array(48).keys()], r);
      const hands = [[], [], []], field = [];
      // 4 to each, 3 to the field, 3 to each, 3 to the field (Nintendo)
      for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) hands[(oya + i) % 3].push(deck.pop());
      for (let k = 0; k < 3; k++) field.push(deck.pop());
      for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) hands[(oya + i) % 3].push(deck.pop());
      for (let k = 0; k < 3; k++) field.push(deck.pop());
      return start(game, { hands, field, deck, oya }, o, carry);
    }
    throw new Error('deal');
  }
  function fieldBad(field) { const fc = new Array(12).fill(0); for (const c of field) fc[month(c)]++; return fc.some(n => n === 4); }
  // a fixed layout (lessons, puzzles, tutorial): {hands:[[..],[..],[..]], field, draws:[first,...], oya}
  function layout(game, L, o, carry) {
    o = opts(game, o);
    const used = new Set([].concat(L.hands[0], L.hands[1], L.hands[2], L.field, L.draws || [], L.caps ? [].concat(...L.caps) : []));
    const rest = [...Array(48).keys()].filter(i => !used.has(i));
    const deck = L.fullDeck ? L.draws.slice().reverse() : rest.concat((L.draws || []).slice().reverse());
    const s = start(game, { hands: L.hands.map(h => h.slice()), field: L.field.slice(), deck, oya: L.oya || 0 }, o, carry, true);
    if (L.caps) s.caps = L.caps.map(c => c.slice());
    if (L.turn != null) s.turn = L.turn;
    return s;
  }
  function start(game, d, o, carry, fixed) {
    if (!fixed && fieldBad(d.field)) return deal(game, (d.deck[0] * 7919 + d.field[0] * 31 + 17) >>> 0, d.oya, o, carry);
    const fk = fieldKind(d.field, game, o, carry);
    const s = { g: game, o, oya: d.oya, turn: d.oya, deck: d.deck, hands: d.hands, field: d.field, caps: [[], [], []], phase: 'play',
      pending: null, log: [], result: null, turns: 0, mult: fk.mult, fkind: fk.kind, nextCarry: fk.next,
      tey: [null, null, null], deki: [[], [], []], sage: null, seen: [] };
    s.hands.forEach(h => h.sort((a, b) => a - b));
    if (game === 'hachi' && o.teyaku) {
      // overlapping hand yaku: the higher one only (Nintendo「八八」); option teySum: add them up (BGA)
      for (let p = 0; p < 3; p++) { const t = teyaku(s.hands[p]); if (!t.list.length) continue;
        if (!o.teySum && t.list.length > 1) { const hi = t.list.reduce((a, y) => y.kan > a.kan ? y : a); s.tey[p] = { list: [hi], kan: hi.kan }; } else s.tey[p] = t; }
      const ss = s.tey.findIndex(t => t && t.list.some(y => y.id === 'shiso'));
      if (ss >= 0) { s.phase = 'over'; s.result = settleHachi(s, 'shiso'); }
    }
    if (game === 'hana' && o.kasuHand) for (let p = 0; p < 3; p++) { const h = hanaHand(s.hands[p]); if (h) s.tey[p] = { list: [h], pts: h.pts }; }
    return s;
  }
  function clone(s) {
    return { g: s.g, o: s.o, oya: s.oya, turn: s.turn, deck: s.deck.slice(), hands: s.hands.map(h => h.slice()), field: s.field.slice(),
      caps: s.caps.map(h => h.slice()), phase: s.phase, pending: s.pending, log: s.log.slice(), result: s.result, turns: s.turns,
      mult: s.mult, fkind: s.fkind, nextCarry: s.nextCarry, tey: s.tey, deki: s.deki.map(d => d.slice()), sage: s.sage, seen: s.seen };
  }
  const matches = (field, c) => { const m = month(c); return field.filter(f => month(f) === m); };
  function actions(s) {
    switch (s.phase) {
      case 'play': return s.hands[s.turn].slice();
      case 'draw': return ['draw'];
      case 'pickPlay': case 'pickDraw': return matches(s.field, s.pending);
      case 'sage': return ['stop', 'sage'];
      default: return [];
    }
  }
  function take(s, p, c, f) {
    const m = month(c), same = s.field.filter(x => month(x) === m);
    const got = same.length === 3 ? same : [f];
    s.field = s.field.filter(x => got.indexOf(x) < 0);
    s.caps[p].push(c, ...got);
    return got;
  }
  function apply(s0, a) {
    const s = clone(s0), p = s.turn;
    if (s.phase === 'play') {
      const i = s.hands[p].indexOf(a); if (i < 0) throw new Error('not in hand ' + a);
      s.hands[p].splice(i, 1);
      const ms = matches(s.field, a);
      if (!ms.length) { s.field.push(a); s.log.push({ p, kind: 'play', card: a, got: [] }); s.seen = s.seen.concat([{ p, card: a }]); }
      else if (ms.length === 2) { s.phase = 'pickPlay'; s.pending = a; s.log.push({ p, kind: 'play', card: a, got: null }); return s; }
      else s.log.push({ p, kind: 'play', card: a, got: take(s, p, a, ms[0]) });
      s.phase = 'draw'; return s;
    }
    if (s.phase === 'draw') return drawCard(s);
    if (s.phase === 'pickPlay') { s.log[s.log.length - 1].got = take(s, p, s.pending, a); s.pending = null; s.phase = 'draw'; return s; }
    if (s.phase === 'pickDraw') { s.log[s.log.length - 1].got = take(s, p, s.pending, a); s.pending = null; return endTurn(s); }
    if (s.phase === 'sage') {
      if (a === 'stop') { s.phase = 'over'; s.result = settleHachi(s, 'deki', p); return s; }
      s.sage = { p, kan: kanOf(s.deki[p]) }; s.log.push({ p, kind: 'sage' });
      return next(s);
    }
    throw new Error('bad phase ' + s.phase);
  }
  function drawCard(s) {
    const p = s.turn, c = s.deck.pop();
    const ms = matches(s.field, c);
    if (!ms.length) { s.field.push(c); s.log.push({ p, kind: 'draw', card: c, got: [] }); }
    else if (ms.length === 2) { s.phase = 'pickDraw'; s.pending = c; s.log.push({ p, kind: 'draw', card: c, got: null }); return s; }
    else s.log.push({ p, kind: 'draw', card: c, got: take(s, p, c, ms[0]) });
    return endTurn(s);
  }
  const handsLeft = s => s.hands[0].length + s.hands[1].length + s.hands[2].length;
  function endTurn(s) {
    const p = s.turn; s.turns++;
    if (s.g === 'hachi') {
      const now = dekiyaku(s.caps[p]);
      const fresh = now.filter(y => !s.deki[p].some(z => z.id === y.id));
      if (fresh.length) {
        s.deki[p] = now;
        s.log.push({ p, kind: 'deki', ids: fresh.map(y => y.id) });
        if (s.sage && s.sage.p !== p) { s.phase = 'over'; s.result = settleHachi(s, 'beat', p); return s; }
        if (s.sage && s.sage.p === p) { s.phase = 'over'; s.result = settleHachi(s, 'deki', p); return s; }
        if (s.o.sage && handsLeft(s) > 0) { s.phase = 'sage'; return s; }
        s.phase = 'over'; s.result = settleHachi(s, 'deki', p); return s;
      }
    }
    return next(s);
  }
  function next(s) {
    s.phase = 'play'; s.turn = (s.turn + 1) % 3;
    if (handsLeft(s) === 0) { s.phase = 'over'; s.result = s.g === 'hachi' ? settleHachi(s, 'cards') : settleHana(s); }
    return s;
  }

  // card-point settlement (both games): d = points − 88. One player below 88 pays each of the others their surplus;
  // two below 88 each pay the one above their shortfall (Wikipedia「花合わせ」). When every card was taken this is just
  // d for everyone; cards left on the field make the one-sided side pay only what the others actually earned.
  function cardPay(pts, pay, mult) {
    const d = pts.map(x => x - 88), neg = [0, 1, 2].filter(i => d[i] < 0);
    if (neg.length === 1) {
      const n = neg[0];
      for (const q of [0, 1, 2]) if (q !== n && d[q] > 0) { pay[n] -= d[q] * mult; pay[q] += d[q] * mult; }
    } else if (neg.length === 2) {
      const w = [0, 1, 2].find(i => !neg.includes(i));
      for (const n of neg) { pay[n] += d[n] * mult; pay[w] -= d[n] * mult; }
    }
  }
  // 八八 settlement. how: 'cards' (hands done) | 'deki' (seat w stops) | 'beat' (w completes after another's 下げ) | 'shiso' (四三 at the deal)
  // Everything in 文 (1貫 = 12文) and multiplied by the field.
  function settleHachi(s, how, w) {
    const M = s.mult, pay = [0, 0, 0], lines = [];
    const take1 = (to, kan, id, from) => { const mon = Math.round(kan * 12 * M); for (const f of from) { pay[f] -= mon; pay[to] += mon; } lines.push({ p: to, id, kan, mon: mon * from.length }); };
    const others = p => [0, 1, 2].filter(i => i !== p);
    const pts = s.caps.map(sumPts);
    let winner = -1, toku = null;
    // 特殊役 at the end of the hands: 素十六・二八・総八 (refund the 手役)
    if (how === 'cards' && s.o.toku) {
      for (let p = 0; p < 3 && !toku; p++) {
        const k = s.caps[p].filter(c => month(c) === 10 || CARDS[c].type === 'kasu').length;
        if (k >= 16) toku = { p, id: 'sujiroku', kan: Math.min(20, 12 + 2 * (k - 16)) };
        else if (pts[p] >= 168) toku = { p, id: 'futahachi', kan: 10 + (pts[p] - 168) };
      }
      if (!toku && pts.every(x => x === 88)) toku = { p: s.oya, id: 'sohachi', kan: 10 };
    }
    // 手役
    if (!toku) for (let p = 0; p < 3; p++) {
      const t = s.tey[p]; if (!t) continue;
      for (const y of t.list) {
        let kan = y.kan;
        if (how === 'cards' && y.nuke && pts[p] >= 89) kan += 1;                                            // 抜け
        if (how === 'cards' && y.three && y.three.every(m => s.caps[p].filter(c => month(c) === m).length === 4)) kan += 1;   // 飛び込み
        take1(p, kan, y.id, others(p));
      }
    }
    if (how === 'shiso') { winner = s.tey.findIndex(t => t && t.list.some(y => y.id === 'shiso')); }
    else if (how === 'deki') { winner = w; for (const y of s.deki[w]) take1(w, y.kan, y.id, others(w)); }
    else if (how === 'beat') {   // the one who said 下げ pays the whole (for two players) alone; the third pays nothing
      winner = w; const sp = s.sage.p;
      for (const y of s.deki[w]) { const mon = Math.round(y.kan * 12 * M) * 2; pay[sp] -= mon; pay[w] += mon; lines.push({ p: w, id: y.id, kan: y.kan, mon, from: sp }); }
      // Nintendo「八八」: the one who went on also pays half of the yaku they kept to each of the other two
      if (s.o.sagePen !== 'bga') { const mon = Math.round(s.sage.kan / 2 * 12 * M); for (const q of others(sp)) { pay[sp] -= mon; pay[q] += mon; } lines.push({ p: sp, id: 'sagepen', kan: -s.sage.kan / 2, mon: -mon * 2 }); }
    } else if (toku) {
      winner = toku.p; take1(toku.p, toku.kan, toku.id, others(toku.p));
    } else {
      if (s.sage) take1(s.sage.p, s.sage.kan / 2, 'sagehalf', others(s.sage.p));   // 下げたまま誰も上がらない → 半分
      cardPay(pts, pay, M);
      const ord = [0, 1, 2].map(i => (s.oya + i) % 3);
      winner = ord.reduce((b, p) => pts[p] > pts[b] ? p : b, ord[0]);
    }
    return { how, winner, pay, lines, pts, mult: M, toku };
  }
  // 花合わせ settlement: own = (points − 88) + 2 × own 役 − others' 役 (each other pays one's 役), times the field
  function settleHana(s) {
    const M = s.mult, pay = [0, 0, 0], lines = [];
    const pts = s.caps.map(sumPts);
    const hands = s.tey;
    for (let p = 0; p < 3; p++) if (hands[p]) for (const y of hands[p].list) { const v = y.pts * M; for (const f of [0, 1, 2]) if (f !== p) { pay[f] -= v; pay[p] += v; } lines.push({ p, id: y.id, pts: y.pts, val: v * 2 }); }
    const fuke = s.o.fuke && pts.some(x => x <= 20);
    const nagashi = s.o.ameshima === 'nagashi' && s.caps.some(c => AME.every(x => c.includes(x)));
    const yk = s.caps.map(c => hanaYaku(c, s.o));
    if (!fuke) {
      if (!nagashi) for (let p = 0; p < 3; p++) for (const y of yk[p]) { const v = y.pts * M; for (const f of [0, 1, 2]) if (f !== p) { pay[f] -= v; pay[p] += v; } lines.push({ p, id: y.id, pts: y.pts, val: v * 2 }); }
      cardPay(pts, pay, M);
    }
    const ord = [0, 1, 2].map(i => (s.oya + i) % 3);
    const winner = ord.reduce((b, p) => pay[p] > pay[b] ? p : b, ord[0]);
    return { how: fuke ? 'fuke' : 'cards', winner, pay, lines, pts, mult: M, yaku: nagashi ? [[], [], []] : yk, nagashi };
  }

  // the oya draw (3 or 4 seats): each draws a card; the earliest month is oya (then the higher kind).
  // おいちょかぶ: the value nearest to 9 is the first 親 (40-card pack).
  function oyaDraw(seed, n, oicho) {
    const r = HF.rng(seed);
    for (;;) {
      const d = HF.shuffle([...Array(oicho ? 40 : 48).keys()], r).slice(0, n);
      const key = c => oicho ? -val([c]) : month(c) * 10 - HF.cardRank(c);
      const ks = d.map(key), best = Math.min(...ks);
      if (ks.filter(k => k === best).length === 1) return { cards: d, oya: ks.indexOf(best) };
    }
  }
  function nextOya(s) { return s.result && s.result.winner >= 0 ? s.result.winner : s.oya; }

  // ======================================================================
  // おいちょかぶ (40 cards: months 1-10 = numbers 1-10, 10 counts 0). Sources: Wikipedia「おいちょかぶ」.
  // seats 0..3; the 親 deals four 場札 (piles 0..3 = 片・二番・三番・引き), keeps a face-down 台札.
  // phase: 'bet' (the 子 in turn after the 親 pick a free pile and a bet) → 'draw' (each bet pile in order: draw or stand)
  //        → 'dealer' (the 親 draws or stands) → 'over'
  const val = cards => cards.reduce((a, c) => a + (month(c) + 1), 0) % 10;
  const num = c => month(c) + 1;
  function special(cards, dealer, o) {
    if (!o.special) return null;
    if (cards.length === 3 && num(cards[0]) === num(cards[1]) && num(cards[1]) === num(cards[2])) return 'arashi';
    if (cards.length === 2) {
      const a = num(cards[0]), b = num(cards[1]);
      if (dealer && ((a === 9 && b === 1) || (a === 1 && b === 9))) return 'kuppin';
      if (!dealer && ((a === 4 && b === 1) || (o.shippin !== 'order' && a === 1 && b === 4))) return 'shippin';
    }
    return null;
  }
  function oRound(seed, dealer, o) {
    o = opts('oicho', o);
    const r = HF.rng(seed);
    const deck = HF.shuffle([...Array(40).keys()], r);
    const piles = [0, 1, 2, 3].map(() => ({ cards: [deck.pop()], by: -1, bet: 0, done: false }));
    const dcards = [deck.pop()];
    const s = { g: 'oicho', o, dealer, deck, piles, dcards, phase: 'bet', turn: (dealer + 1) % 4, cur: -1, log: [], result: null };
    return s;
  }
  function oClone(s) {
    return { g: s.g, o: s.o, dealer: s.dealer, deck: s.deck.slice(), piles: s.piles.map(p => ({ cards: p.cards.slice(), by: p.by, bet: p.bet, done: p.done })),
      dcards: s.dcards.slice(), phase: s.phase, turn: s.turn, cur: s.cur, log: s.log.slice(), result: s.result };
  }
  // may this hand (2 cards) still draw? → 'must' | 'may' | 'no'
  function drawRule(cards, dealer, o) {
    if (cards.length >= 3) return 'no';
    if (special(cards, dealer, o) === 'kuppin') return 'no';
    const v = val(cards);
    if (num(cards[0]) === 9 && num(cards[1]) === 9) return 'may';   // 9・9: may draw for a 嵐
    return v <= 3 ? 'must' : v >= 7 ? 'no' : 'may';
  }
  function oActions(s) {
    if (s.phase === 'bet') {
      const free = s.piles.map((p, i) => p.by < 0 ? i : -1).filter(i => i >= 0), A = [];
      for (const i of free) for (let b = 1; b <= s.o.maxBet; b++) A.push({ pile: i, bet: b });
      return A;
    }
    if (s.phase === 'draw' || s.phase === 'dealer') return ['draw', 'stand'];
    return [];
  }
  // who decides now (seat), or -1 when the step is automatic
  function oWho(s) { return s.phase === 'bet' ? s.turn : s.phase === 'draw' ? s.piles[s.cur].by : s.phase === 'dealer' ? s.dealer : -1; }
  function oApply(s0, a) {
    const s = oClone(s0);
    if (s.phase === 'bet') {
      const p = s.piles[a.pile]; if (p.by >= 0) throw new Error('taken');
      p.by = s.turn; p.bet = Math.max(1, Math.min(s.o.maxBet, a.bet | 0));
      s.log.push({ kind: 'bet', p: s.turn, pile: a.pile, bet: p.bet });
      s.turn = (s.turn + 1) % 4; if (s.turn === s.dealer) s.turn = (s.turn + 1) % 4;
      if (s.piles.filter(x => x.by >= 0).length === 3) {
        // 打ち札: one more card to every pile (the empty pile too, face up), then the 親's second card
        s.piles.forEach(x => x.cards.push(s.deck.pop()));
        s.dcards.push(s.deck.pop());
        s.phase = 'draw'; s.cur = -1; return oAdvance(s);
      }
      return s;
    }
    if (s.phase === 'draw') {
      const p = s.piles[s.cur];
      if (a === 'draw') { p.cards.push(s.deck.pop()); s.log.push({ kind: 'draw', p: p.by, pile: s.cur }); } else s.log.push({ kind: 'stand', p: p.by, pile: s.cur });
      p.done = true; return oAdvance(s);
    }
    if (s.phase === 'dealer') {
      if (a === 'draw') { s.dcards.push(s.deck.pop()); s.log.push({ kind: 'draw', p: s.dealer, pile: -1 }); } else s.log.push({ kind: 'stand', p: s.dealer, pile: -1 });
      return oSettle(s);
    }
    throw new Error('bad phase ' + s.phase);
  }
  // go to the next decision; forced draws / stands happen here
  function oAdvance(s) {
    if (s.phase === 'draw') {
      for (;;) {
        s.cur++;
        if (s.cur >= 4) break;
        const p = s.piles[s.cur];
        if (p.by < 0) { p.done = true; continue; }   // 空き家: stays with two cards
        const rule = drawRule(p.cards, false, s.o);
        if (rule === 'must') { p.cards.push(s.deck.pop()); p.done = true; s.log.push({ kind: 'draw', p: p.by, pile: s.cur, forced: 1 }); continue; }
        if (rule === 'no') { p.done = true; s.log.push({ kind: 'stand', p: p.by, pile: s.cur, forced: 1 }); continue; }
        return s;   // a choice
      }
      s.phase = 'dealer'; s.cur = -1;
    }
    if (s.phase === 'dealer') {
      const rule = drawRule(s.dcards, true, s.o);
      if (rule === 'must') { s.dcards.push(s.deck.pop()); s.log.push({ kind: 'draw', p: s.dealer, pile: -1, forced: 1 }); return oSettle(s); }
      if (rule === 'no') { s.log.push({ kind: 'stand', p: s.dealer, pile: -1, forced: 1 }); return oSettle(s); }
    }
    return s;
  }
  // one pile against the 親: +k = the 子 wins k × bet, −k = the 親 wins, 0 = 引き分け
  function oCompare(pc, dc, o) {
    const cs = special(pc, false, o), ds = special(dc, true, o);
    const cv = val(pc), dv = val(dc);
    if (cs === 'arashi' && ds === 'arashi') return cv > dv ? 3 : cv < dv ? -3 : (o.tie === 'dealer' ? -3 : 0);
    if (cs === 'arashi') return 3;
    if (ds === 'arashi') return -3;
    if (ds === 'kuppin') return -1;
    if (cs === 'shippin') return 1;
    return cv > dv ? 1 : cv < dv ? -1 : (o.tie === 'dealer' ? -1 : 0);
  }
  function oSettle(s) {
    s.phase = 'over';
    const pay = [0, 0, 0, 0], rows = [];
    s.piles.forEach((p, i) => {
      if (p.by < 0) return;
      const k = oCompare(p.cards, s.dcards, s.o), amt = k * p.bet;
      pay[p.by] += amt; pay[s.dealer] -= amt;
      rows.push({ pile: i, p: p.by, k, amt, v: val(p.cards), sp: special(p.cards, false, s.o) });
    });
    s.result = { pay, rows, dv: val(s.dcards), dsp: special(s.dcards, true, s.o) };
    return s;
  }
  // cards a seat can see (for the AI and the screen): the pile cards are open except the bettor's 2nd card (only the bettor
  // sees it) and the 親's 台札 (only the 親 sees it) until the 親 turns it at 'dealer'.
  function oHidden(s, seat) {
    const h = [];
    s.piles.forEach(p => { if (p.cards.length >= 2 && p.by >= 0 && p.by !== seat && s.phase !== 'over') h.push(p.cards[1]); });
    if (s.phase !== 'dealer' && s.phase !== 'over' && seat !== s.dealer) h.push(s.dcards[0]);
    if (s.dcards.length >= 2 && s.phase === 'draw' && seat !== s.dealer) h.push(s.dcards[1]);
    return h;
  }

  const API = {
    PTS, cardPts, sumPts, DEF, opts, LIGHTS, AKA, AO, KUSA, TANS9, SUGA, MKB, ISC, AME, OBA, ZEPPA,
    fieldKind, teyaku, dekiyaku, kanOf, hanaYaku, hanaHand,
    deal, layout, actions, apply, clone, matches, oyaDraw, nextOya, handsLeft, settleHachi, settleHana, cardPay,
    oicho: { round: oRound, actions: oActions, apply: oApply, who: oWho, val, num, special, drawRule, compare: oCompare, hidden: oHidden, clone: oClone },
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.HFV = API;
})(typeof self !== 'undefined' ? self : this);
