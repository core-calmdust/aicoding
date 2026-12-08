/* 消えた所蔵品 — the computer detectives (vanished/ai.js). Our own design.
   Each computer detective keeps its own notebook (VN.Know) from what it can see:
     · its hand; the cards shown to it; who could not show (passes); "p showed one of these three" (a clause)
   and reasons with it (propagation; the strong ones also probe every unknown cell both ways).
   Questions ask about the cards whose holder is still unknown (fewest possible holders first, the least asked first);
   a solved kind is asked with a blank (a card of your own). The strong ones accuse a little before they are sure when the
   sampled consistent deals agree on one answer often enough (measured: tools/duel.js). The weak ones ask at random among
   the cards that may still be in the case file, forget some of what they see and do not read the others' questions.
   (A question chosen by sampled mutual information was also tried: measured weaker than these rules, dropped.)
   Levels 1–20 (params below) turn these on step by step; the steps are measured with tools/arena.js. */
(function (root) {
'use strict';
const VN = root.VN;
const { NC, OF, ADJ, DIST, roomCard, cardRoom, kindOf } = VN;

/* ---------------- level parameters ----------------
   see      chance of noting the card shown to you
   pOwn     chance of noting who could not show, in your own questions
   pAll     … in the others' questions             pCl     chance of noting "p showed one of these three" (others' questions)
   sizes    count the hand sizes                    deep    probe every unknown cell both ways
   ask      'rand' (any card that may be in the case file) | 'heur' (the unknown cards, fewest possible holders first)
   fresh    prefer the cards you have asked about least
   walk     'rand' | 'best' (where to walk)          show    'rand' | 'smart' (which card to show: one the asker has seen)
   eps      chance of a careless question / walk      gamble  accuse before being sure when the best guess reaches this share
   ns       sampled deals for the gamble              (tools/arena.js measures the steps; claude/vanished-spec.md) */
const LV = [null,
  //  see  pOwn pAll pCl sizes deep ask     fresh walk    show     eps   gamble
  [.5, 0, 0, 0, 0, 0, 'rand', 0, 'rand', 'rand', .6, 0],      // 1
  [.6, .25, 0, 0, 0, 0, 'rand', 0, 'rand', 'rand', .55, 0],   // 2
  [.7, .5, 0, 0, 0, 0, 'rand', 0, 'rand', 'rand', .5, 0],     // 3
  [.8, .7, 0, 0, 0, 0, 'rand', 0, 'rand', 'rand', .45, 0],    // 4
  [.9, .85, 0, 0, 0, 0, 'heur', 0, 'rand', 'rand', .45, 0],   // 5
  [1, 1, 0, 0, 0, 0, 'heur', 0, 'rand', 'rand', .4, 0],       // 6
  [1, 1, .3, 0, 0, 0, 'heur', 0, 'best', 'rand', .35, 0],     // 7
  [1, 1, .6, 0, 0, 0, 'heur', 0, 'best', 'rand', .3, 0],      // 8
  [1, 1, 1, 0, 1, 0, 'heur', 0, 'best', 'rand', .25, 0],      // 9
  [1, 1, 1, .4, 1, 0, 'heur', 0, 'best', 'rand', .2, 0],      // 10
  [1, 1, 1, .8, 1, 0, 'heur', 0, 'best', 'smart', .15, 0],    // 11
  [1, 1, 1, 1, 1, 1, 'heur', 0, 'best', 'smart', .12, 0],     // 12
  [1, 1, 1, 1, 1, 1, 'heur', 1, 'best', 'smart', .1, 0],      // 13
  [1, 1, 1, 1, 1, 1, 'heur', 1, 'best', 'smart', .07, 0],     // 14
  [1, 1, 1, 1, 1, 1, 'heur', 1, 'best', 'smart', .05, .85],   // 15
  [1, 1, 1, 1, 1, 1, 'heur', 1, 'best', 'smart', .04, .75],   // 16
  [1, 1, 1, 1, 1, 1, 'heur', 1, 'best', 'smart', .03, .65],   // 17
  [1, 1, 1, 1, 1, 1, 'heur', 1, 'best', 'smart', .02, .55],   // 18
  [1, 1, 1, 1, 1, 1, 'heur', 1, 'best', 'smart', .01, .47],   // 19
  [1, 1, 1, 1, 1, 1, 'heur', 1, 'best', 'smart', 0, .4],      // 20
];
function params(L) {
  L = Math.max(1, Math.min(20, L | 0));
  const v = LV[L], P = { L, see: v[0], pOwn: v[1], pAll: v[2], pCl: v[3], sizes: v[4], deep: v[5], ask: v[6], fresh: v[7], walk: v[8], show: v[9], eps: v[10], gamble: v[11], ns: v[11] ? 64 : 0 };
  const ov = (typeof globalThis !== 'undefined' && globalThis.VN_PARAM_OV) || null;
  return Object.assign(P, ov && ov[L] || {});
}

/* ---------------- one computer detective ---------------- */
function Agent(G, me, level, R) {
  this.me = me; this.P = params(level); this.R = R || Math.random; this.n = G.n;
  this.hand = G.hands[me].slice(); this.sizes = G.sizes.slice();
  this.K = VN.knowStart(G, me); if (!this.P.sizes) this.K.noSizes = true;
  this.shownTo = Array.from({ length: G.n }, () => new Set());   // the cards I have shown to each player
  this.seen = 0;                                                  // how many events of G.log I have read
  this.samples = null; this.asked = new Int16Array(NC);
}
// read the new events of the game
Agent.prototype.sync = function (G) {
  for (; this.seen < G.log.length; this.seen++) this.observe(G.log[this.seen]);
};
Agent.prototype.observe = function (ev) {
  const P = this.P, me = this.me, K = this.K;
  if (ev.t === 'suggest') {
    const R = this.R;
    if (ev.p === me) {
      ev.trio.forEach(c => { this.asked[c]++; });
      if (ev.by >= 0 && R() < P.see) K.has(ev.by, ev.shown);
      if (R() < P.pOwn) for (const q of ev.passed) for (const c of ev.trio) K.hasNot(q, c);
    } else {
      if (R() < P.pAll) for (const q of ev.passed) if (q !== me) for (const c of ev.trio) K.hasNot(q, c);
      if (ev.by >= 0 && ev.by !== me && R() < P.pCl) K.oneOf(ev.by, ev.trio);
      if (ev.by === me) this.shownTo[ev.p].add(ev.shown);
    }
  } else if (ev.t === 'accuse' && !ev.ok && P.pCl >= 1) K.wrong.push(ev.trio.slice());
  this.samples = null;
  this.think();
};
Agent.prototype.think = function () {
  if (!this.K.solve(!!this.P.deep)) this.repair();
};
// (a forgetful notebook can contradict itself — start over from the hand and what was certain)
Agent.prototype.repair = function () {
  const K = new VN.Know(this.n, this.sizes); for (let c = 0; c < NC; c++) { if (this.hand.includes(c)) K.has(this.me, c); else K.hasNot(this.me, c); }
  K.noSizes = !this.P.sizes; K.prop(); this.K = K; };

/* the cards of each kind that may still be in the case file */
Agent.prototype.cands = function () { return OF.map(l => l.filter(c => this.K.get(c, this.n) !== -1)); };
Agent.prototype.envKnown = function () { return this.K.envKnown(); };
Agent.prototype.mine = function (c) { return this.K.get(c, this.me) === 1; };

/* ---------------- accusing ---------------- */
Agent.prototype.accusation = function (G) {
  const e = this.envKnown();
  if (e[0] >= 0 && e[1] >= 0 && e[2] >= 0) return e;
  if (this.P.gamble > 0) {
    const S = this.getSamples(G), cnt = new Map(); let best = null, bn = 0;
    for (const own of S) { const t = [], key = OF.map(l => { for (const c of l) if (own[c] === this.n) return c; return -1; }); const k = key.join(',');
      const v = (cnt.get(k) || 0) + 1; cnt.set(k, v); if (v > bn) { bn = v; best = key; } }
    // (the bar comes down as the game goes on: the others are closing in too)
    const bar = this.P.gamble - (this.P.gslope || 0) * Math.max(0, G.no - 2);
    if (S.length >= 8 && bn / S.length >= bar) return best;
  }
  return null;
};

/* ---------------- sampling ---------------- */
Agent.prototype.getSamples = function (G) {
  if (this.samples) return this.samples;
  const N = this.P.ns || 32, S = [];
  for (let i = 0; i < N; i++) { const s = this.K.sample(this.R, 3); if (s) S.push(s); }
  return (this.samples = S);
};
/* ---------------- questions ---------------- */
// a question in room r: [s, i]
Agent.prototype.question = function (G, r) {
  const P = this.P, R = this.R, C = this.cands();
  const pick = l => l[Math.floor(R() * l.length)];
  const rand = () => [pick(C[0].length ? C[0] : OF[0]), pick(C[1].length ? C[1] : OF[1])];
  if (P.ask === 'rand' || R() < P.eps) return rand();
  return this.heurQ(C, r);
};
// a sensible question without sampling: for each kind, a card nobody is known to hold (the one fewest players can hold);
// when the kind is solved — or to keep at most P.maxT unknown cards in the question (the room counts when it is unknown) —
// a blank: a card of your own (nobody else can show it), else the solved one, else a card whose holder is known
Agent.prototype.heurQ = function (C, r) {
  const R = this.R, K = this.K, me = this.me, n = this.n, P = this.P;
  const unknownOf = k => OF[k].filter(c => K.owner(c) < 0);
  const tgt = k => { const u = unknownOf(k); if (C[k].length <= 1 || !u.length) return -1;
    // fewest possible holders first; among those, the card I have asked about least (the same question twice in a row
    // often tells nothing new)
    let best = [], bn = 1e9; u.forEach(c => { let m = 0; for (let o = 0; o < n; o++) if (K.get(c, o) === 0) m++; m = m * 100 + (P.fresh ? Math.min(99, this.asked[c] || 0) : 0); if (m < bn) { bn = m; best = [c]; } else if (m === bn) best.push(c); });
    return best[Math.floor(R() * best.length)]; };
  const blank = k => { const own = OF[k].filter(c => K.get(c, me) === 1), sol = OF[k].filter(c => K.get(c, n) === 1), held = OF[k].filter(c => { const o = K.owner(c); return o >= 0 && o !== n; });
    const l = own.length ? own : sol.length ? sol : held.length ? held : OF[k]; return l[Math.floor(R() * l.length)]; };
  const t = [tgt(0), tgt(1)];
  const roomT = r != null && K.owner(roomCard(r)) < 0 && C[2].length > 1 ? 1 : 0;
  let room = roomT, nt = room + (t[0] >= 0) + (t[1] >= 0);
  const maxT = P.maxT || 3;
  if (nt > maxT) {   // drop targets: keep the kinds with the most candidates left
    const ks = [0, 1].filter(k => t[k] >= 0).sort((a, b) => C[a].length - C[b].length + (R() - .5) * .1);
    while (nt > maxT && ks.length) { t[ks.shift()] = -1; nt--; }
  }
  return [t[0] >= 0 ? t[0] : blank(0), t[1] >= 0 ? t[1] : blank(1)];
};
// the value of standing in room r for the next question
Agent.prototype.roomValue = function (G, r) {
  const K = this.K, c = roomCard(r), env = K.get(c, this.n);
  // unknown room cards are worth visiting; a room known to be in the case file (or my own) makes a clean question
  if (env === 0 && K.owner(c) < 0) return 2;
  if (env === 1 || K.get(c, this.me) === 1) return 1;
  return 0;
};
Agent.prototype.chooseMove = function (G) {
  const opts = VN.moves(G, this.me), R = this.R;
  if (this.P.walk === 'rand' || R() < this.P.eps) return opts[Math.floor(R() * opts.length)];
  let best = [], bv = -1e9;
  for (const r of opts) {
    let v = this.roomValue(G, r);
    // look one step further: a room next to useful rooms is better
    let far = 0; for (const q of ADJ[r]) far = Math.max(far, this.roomValue(G, q)); v += far * .1;
    if (v > bv + 1e-9) { bv = v; best = [r]; } else if (Math.abs(v - bv) <= 1e-9) best.push(r);
  }
  return best[Math.floor(R() * best.length)];
};
Agent.prototype.chooseSuggest = function (G) { return this.question(G, G.pos[this.me]); };
// which card to show to player p (cards: the ones of the question I hold)
Agent.prototype.chooseShow = function (cards, p) {
  const R = this.R;
  if (this.P.show === 'rand') return cards[Math.floor(R() * cards.length)];
  // a card p has already seen from me tells nothing new; then the one I have shown to most players
  const seen = cards.filter(c => this.shownTo[p].has(c)); if (seen.length) return seen[Math.floor(R() * seen.length)];
  let best = [], bn = -1;
  cards.forEach(c => { let m = 0; this.shownTo.forEach(s => { if (s.has(c)) m++; }); if (m > bn) { bn = m; best = [c]; } else if (m === bn) best.push(c); });
  return best[Math.floor(R() * best.length)];
};

/* ---------------- a whole turn (for the arena and the page) ----------------
   play(G, agents): the player at turn plays a full turn with its agent. Returns the events of the turn. */
function playTurn(G, agents) {
  const p = G.turn, A = agents[p], evs = [];
  const sync = () => agents.forEach(a => a && a.sync(G));
  sync();
  let acc = A.accusation(G);
  if (acc) { evs.push(VN.accuse(G, acc[0], acc[1], acc[2])); sync(); return evs; }
  VN.move(G, A.chooseMove(G));
  const [s, i] = A.chooseSuggest(G);
  evs.push(VN.suggest(G, s, i, (q, cards, asker) => agents[q] ? agents[q].chooseShow(cards, asker) : cards[0]));
  sync();
  acc = A.accusation(G);
  if (acc) { evs.push(VN.accuse(G, acc[0], acc[1], acc[2])); sync(); return evs; }
  VN.endTurn(G);
  return evs;
}

root.VNAI = { params, Agent, playTurn };
if (typeof module !== 'undefined' && module.exports) module.exports = root.VNAI;
})(typeof window !== 'undefined' ? window : globalThis);
