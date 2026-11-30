/* ドミノ — one online match between two people, as a state machine over the game record (domino/mpgame.js; window.DominoNet).
   The record (atlas/online3d.js, games/<gid>) holds only short tokens in moves; the long messages of the hidden deal
   (domino/mpdeal.js, mental poker) go to the slot xs/<gid>/<i> of the token i (written first, then the token). Nobody ever
   writes a tile before its owner plays it, so neither the database nor the other side (DevTools included) can see a hand.
   Seats: the record's b (= deal role A) and w (= B). Each side keeps the match in its own view: seat 0 = me.
   Tokens (';' after each), with the writer and the next writer (nt):
     A   b: deck1 (every tile under kA, shuffled)                                        → w
     B   w: deck2 (deck1 under kB, shuffled) + the peels of b's hand (positions 0..6)      → b
     C   b: the peels of w's hand (7..13)                                                → the leader
     P<id>.<k>.<pos>  the mover plays tile id on arm k (−1: the lead), from its deck position pos   → the other, or b when the hand ends
     D   the mover draws (the next boneyard position: 27, 26, …)                          → the other (to peel it)
     E   the other: the peel of that position, for the drawer's eyes only                → the drawer
     X   the mover passes                                                                → the other, or b when the hand ends
     K   b, then w: the hand's keys. With both, each side checks everything (mpdeal fastAudit: decks, peels, played tiles at
         their positions) and replays the hand with the true deal (every move legal: no draw while holding a fitting tile, no
         pass while able to draw). w's K also ends the match when it is over (status over, win). → b (the next hand: A)
   During a hand the other's hand and the boneyard are placeholders (tiles I do not hold, never shown face up); after the keys
   the true hand replaces the view. Anything wrong → { type: 'cheat' } (the adapter disputes the game; a rated game is void).
   create(o): o = { v ('d100' | 'b100' | 'f150'), me (0 = b, 1 = w), uids: [b, w], io, keys, rnd }
     io: { tokens() → string[], slot(i) → Promise<{ u, d } | null>, write(i, data | null, tok, nt (0 = b, 1 = w), end) → Promise<bool> }
     keys: { get(h) → { k, d } | null, set(h, { k, d }) } (this device only — a reload goes on with the same keys)
   → { M, G, phase, step() → Promise<event | null>, send(move) → Promise<bool>, myTurn(), waitingFor() } */
(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const D = root.DominoEngine || (isNode ? require('./engine.js') : null), MP = root.DominoMP || (isNode ? require('./mpdeal.js') : null);
  const NT = 28, HN = 7;
  const VARS = { d100: { rule: 'draw', target: 100 }, b100: { rule: 'block', target: 100 }, f150: { rule: 'fives', target: 150 } };
  const parseTok = s => {
    if (/^[ABCDEXK]$/.test(s)) return { c: s };
    const m = /^P(\d{1,2})\.(-1|[0-3])\.(\d{1,2})$/.exec(s); if (!m) return null;
    return { c: 'P', id: +m[1], k: +m[2], pos: +m[3] };
  };

  function create(o) {
    const V = VARS[o.v] || VARS.d100, me = o.me, io = o.io, R = D.RULES[V.rule];
    const L = s => (s === me ? 0 : 1), Rs = l => (l === 0 ? me : 1 - me);   // record seat → my view, and back
    const role = s => (s === 0 ? 'A' : 'B');
    let M = D.newMatch({ rule: V.rule, players: 2, target: V.target }), G = null;
    let pos = 0, phase = 'deal0', h = 0, H = null, autoAt = -1, done = false, cheat = null, leadL = L(0);
    const vals = []; for (let t = 0; t < NT; t++) vals.push(MP.tileVal(t).toString(16));
    const byVal = new Map(vals.map((v, t) => [v, t]));
    const hx = MP.hex, big = MP.big;
    const myKey = () => { let k = o.keys.get(h); if (!k) { const g = MP.keygen(o.rnd); k = { k: hx(g.k), d: hx(g.d) }; o.keys.set(h, k); } return k; };
    function newHandState() { H = { h, deck1: null, deck2: null, mine: new Map(), peels: [], plays: [], moves: [], keys: {}, draws: 0, drawer: -1, M0: D.cloneMatch(M), lead: leadL, truth: null }; }
    newHandState();
    // the writer each phase waits for (record seat) and whether it is automatic (no choice to make)
    function expect() {
      if (done) return null;
      if (phase === 'deal0' || phase === 'deal2' || phase === 'rev0') return { s: 0, auto: true };
      if (phase === 'deal1' || phase === 'rev1') return { s: 1, auto: true };
      if (phase === 'peel') return { s: 1 - Rs(H.drawer), auto: true };
      if (phase === 'play') return { s: Rs(G.turn), auto: false };
      return null;
    }
    const fail = why => { cheat = cheat || why; done = true; return { type: 'cheat', why }; };
    const readMine = (p, peeled) => { const m = MP.dec(big(peeled), big(myKey().d)).toString(16), t = byVal.get(m); if (t == null) throw new Error('bad card'); H.mine.set(p, t); return t; };
    const peelOf = p => hx(MP.dec(big(H.deck2[p]), big(myKey().d)));
    const posOf = t => { for (const [p, x] of H.mine) if (x === t) return p; return -1; };
    const isStr = a => Array.isArray(a) && a.every(x => typeof x === 'string' && /^[0-9a-f]{1,520}$/.test(x));

    // the view of a new hand: my tiles; the other's hand and the boneyard as placeholders (tiles I do not hold)
    function startView() {
      const mine = [...H.mine.values()], pool = []; for (let t = 0; t < NT; t++) if (!mine.includes(t)) pool.push(t);
      G = D.newHand(M, null, { hands: [mine, pool.slice(0, HN)], bone: pool.slice(HN), lead: H.lead });
    }
    function swap(A, i, B, j) { const x = A[i]; A[i] = B[j]; B[j] = x; }
    // the other plays t: it must be a tile I do not know of (not mine, not on the table); bring it into its placeholder hand
    function oppHas(t) {
      if (G.hands[1].includes(t)) return true;
      const i = G.bone.indexOf(t); if (i < 0) return false;
      swap(G.bone, i, G.hands[1], 0); return true;
    }
    // my draw: the peeled tile goes to the end of the boneyard (the engine draws the last one)
    function myDraw(t) {
      const n = G.bone.length - 1; let i = G.bone.indexOf(t);
      if (i >= 0) { swap(G.bone, i, G.bone, n); return true; }
      i = G.hands[1].indexOf(t); if (i < 0) return false;
      swap(G.hands[1], i, G.bone, n); return true;
    }
    const handOver = () => G.over || M.over;
    // after the keys: the audit and the hand replayed with the true deal; the match view takes the true hand
    function truth() {
      if (H.truth) return H.truth;
      const A = MP.fastAudit(NT, { deck1: H.deck1, deck2: H.deck2, peels: H.peels, plays: H.plays }, H.keys);
      if (!A.ok) return (H.truth = { ok: false, why: A.why });
      const P = A.plain, hb = P.slice(0, HN), hw = P.slice(HN, 2 * HN), bone = P.slice(2 * HN);
      const Mt = D.cloneMatch(H.M0), Gt = D.newHand(Mt, null, { hands: me === 0 ? [hb, hw] : [hw, hb], bone, lead: H.lead });
      for (const mv of H.moves) {
        if (Gt.over || Mt.over) return (H.truth = { ok: false, why: 'moves after the end' });
        if (Gt.turn !== mv.s) return (H.truth = { ok: false, why: 'turn' });
        const Lg = D.legal(Gt), okm = mv.t === 'play' ? Lg.some(x => x.t === 'play' && x.id === mv.id && x.k === mv.k) : Lg.some(x => x.t === mv.t);
        if (!okm) return (H.truth = { ok: false, why: 'illegal ' + mv.t + ' by ' + (mv.s === 0 ? 'me' : 'the other') });
        D.apply(Gt, mv.t === 'play' ? { t: 'play', id: mv.id, k: mv.k } : { t: mv.t });
        if (!Gt.over) D.settle(Mt);
      }
      if (!Gt.over && !Mt.over) return (H.truth = { ok: false, why: 'the hand did not end' });
      if (!Gt.settled) D.settle(Mt);
      return (H.truth = { ok: true, M: Mt, G: Gt });
    }
    const nextLead = () => (R.leadNext === 'winner' && M.lastWin >= 0 ? M.lastWin : (M.lead + 1) % 2);

    // one token of the record → an event (or null: nothing to show)
    async function take(i, tok) {
      const T = parseTok(tok), ex = expect(); if (!T || !ex) return fail('token');
      const by = ex.s;
      const needSlot = 'ABCEK'.includes(T.c);
      let d = null;
      if (needSlot) {
        const sl = await io.slot(i);
        if (!sl || sl.u !== o.uids[by] || typeof sl.d !== 'string') return fail('slot ' + i);
        try { d = JSON.parse(sl.d); } catch (e) { return fail('slot data'); }
      }
      try {
        if (phase === 'deal0') {
          if (T.c !== 'A' || !isStr(d.d1) || d.d1.length !== NT) return fail('deck1');
          H.deck1 = d.d1; phase = 'deal1'; return null;
        }
        if (phase === 'deal1') {
          if (T.c !== 'B' || !isStr(d.d2) || d.d2.length !== NT || !isStr(d.pa) || d.pa.length !== HN) return fail('deck2');
          H.deck2 = d.d2; const ps = [...Array(HN).keys()];
          H.peels.push({ by: 'B', pos: ps, vals: d.pa });
          if (me === 0) ps.forEach((p, j) => readMine(p, d.pa[j]));
          phase = 'deal2'; return null;
        }
        if (phase === 'deal2') {
          if (T.c !== 'C' || !isStr(d.pb) || d.pb.length !== HN) return fail('peels');
          const ps = [...Array(HN).keys()].map(x => x + HN);
          H.peels.push({ by: 'A', pos: ps, vals: d.pb });
          if (me === 1) ps.forEach((p, j) => readMine(p, d.pb[j]));
          if (H.mine.size !== HN) return fail('deal');
          startView(); phase = 'play'; return { type: 'hand' };
        }
        if (phase === 'play') {
          const s = G.turn;
          if (T.c === 'P') {
            if (s === 0) { if (H.mine.get(T.pos) !== T.id || !G.hands[0].includes(T.id)) return fail('my play'); }
            else if (!oppHas(T.id)) return fail('a tile that is not theirs');
            if (!D.playsFor(G, [T.id]).some(x => x.k === T.k) && !(G.root == null && T.k === -1)) return fail('a tile that does not fit');
            H.plays.push({ by: role(Rs(s)), t: T.id, pos: T.pos });
            const m = { t: 'play', id: T.id, k: T.k }; H.moves.push({ s, t: 'play', id: T.id, k: T.k });
            const r = D.apply(G, m); if (!G.over) D.settle(M);
            if (handOver()) phase = 'rev0';
            return { type: 'move', s, m, r };
          }
          if (T.c === 'D') {
            if (!R.draw || G.bone.length <= G.keep) return fail('a draw from an empty boneyard');
            H.drawer = s; phase = 'peel'; return { type: 'drawing', s };
          }
          if (T.c === 'X') {
            H.moves.push({ s, t: 'pass' });
            const r = D.apply(G, { t: 'pass' });
            if (handOver()) phase = 'rev0';
            return { type: 'move', s, m: { t: 'pass' }, r };
          }
          return fail('token in play');
        }
        if (phase === 'peel') {
          if (T.c !== 'E' || !isStr(d.p) || d.p.length !== 1) return fail('peel');
          const p = NT - 1 - H.draws, s = H.drawer;
          H.peels.push({ by: role(1 - Rs(s)), pos: [p], vals: d.p }); H.draws++;
          if (s === 0) { const t = readMine(p, d.p[0]); if (!myDraw(t)) return fail('a drawn tile I know'); }
          H.moves.push({ s, t: 'draw' });
          const r = D.apply(G, { t: 'draw' }); phase = 'play'; H.drawer = -1;
          return { type: 'move', s, m: { t: 'draw' }, r };
        }
        if (phase === 'rev0' || phase === 'rev1') {
          if (T.c !== 'K' || typeof d.k !== 'string' || !/^[0-9a-f]{1,520}$/.test(d.k)) return fail('key');
          H.keys[role(by)] = { k: d.k };
          if (phase === 'rev0') { phase = 'rev1'; return null; }
          const tr = truth(); if (!tr.ok) return fail(tr.why);
          M = tr.M; G = tr.G;
          if (M.over) { phase = 'over'; done = true; return { type: 'truth', over: true }; }
          leadL = nextLead(); h++; newHandState(); phase = 'deal0';
          return { type: 'truth', over: false };
        }
      } catch (e) { return fail('bad data'); }
      return fail('phase');
    }

    // my automatic messages (the deal, the peels, the keys)
    async function auto() {
      const i = pos, k = myKey();
      if (phase === 'deal0') { const d1 = MP.shuffle(vals.map(v => hx(MP.enc(big(v), big(k.k)))), o.rnd); return io.write(i, { d1 }, 'A', 1); }
      if (phase === 'deal1') {
        const d2 = MP.shuffle(H.deck1.map(c => hx(MP.enc(big(c), big(k.k)))), o.rnd), dm = d2;
        const pa = [...Array(HN).keys()].map(p => hx(MP.dec(big(dm[p]), big(k.d))));
        return io.write(i, { d2, pa }, 'B', 0);
      }
      if (phase === 'deal2') { const pb = [...Array(HN).keys()].map(p => peelOf(p + HN)); return io.write(i, { pb }, 'C', Rs(H.lead)); }
      if (phase === 'peel') { const p = NT - 1 - H.draws; return io.write(i, { p: [peelOf(p)] }, 'E', Rs(H.drawer)); }
      if (phase === 'rev0') return io.write(i, { k: k.k }, 'K', 1);
      if (phase === 'rev1') {
        H.keys.B = { k: k.k };
        const tr = truth(); delete H.keys.B;
        if (!tr.ok) { cheat = tr.why; done = true; return false; }
        const end = tr.M.over ? { win: Rs(tr.M.winner) + 1, why: 'board' } : null;
        return io.write(i, { k: k.k }, 'K', 0, end);
      }
      return false;
    }

    const api = {
      get M() { return M; }, get G() { return G; }, get phase() { return phase; }, get hand() { return h; }, get cheat() { return cheat; }, get done() { return done; },
      v: o.v, rule: V.rule, target: V.target,
      myTurn: () => !done && phase === 'play' && pos === io.tokens().length && G && G.turn === 0,
      waitingFor() { const e = expect(); return e ? (e.s === me ? 0 : 1) : -1; },
      // the next thing to show; null = waiting (for the other, or for my own write to come back)
      async step() {
        if (cheat) return null;
        const tk = io.tokens();
        if (pos < tk.length) { const i = pos; const ev = await take(i, tk[i]); pos = i + 1; return ev || { type: 'none' }; }
        const ex = expect();
        if (ex && ex.s === me && ex.auto && autoAt !== pos) {
          autoAt = pos;
          let ok = false; try { ok = await auto(); } catch (e) { ok = false; }
          if (cheat) return { type: 'cheat', why: cheat };
          if (!ok) setTimeout(() => { if (autoAt === pos) autoAt = -1; }, 1500);   // (a refused write: tried again on the next change)
        }
        return null;
      },
      // my move in the play phase
      async send(m) {
        if (!api.myTurn()) return false;
        const i = pos;
        if (m.t === 'draw') return io.write(i, null, 'D', 1 - me);
        const M2 = D.cloneMatch(M);
        D.apply(M2.G, m.t === 'play' ? { t: 'play', id: m.id, k: m.k } : { t: 'pass' });
        if (!M2.G.over) D.settle(M2);
        const end = M2.G.over || M2.over;
        if (m.t === 'pass') return io.write(i, null, 'X', end ? 0 : 1 - me);
        const p = posOf(m.id); if (p < 0) return false;
        return io.write(i, null, 'P' + m.id + '.' + m.k + '.' + p, end ? 0 : 1 - me);
      },
      score: () => M.score.slice(),
      _auto: () => auto(),
    };
    return api;
  }
  const api = { create, VARS, parseTok };
  if (isNode) module.exports = api;
  root.DominoNet = api;
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
