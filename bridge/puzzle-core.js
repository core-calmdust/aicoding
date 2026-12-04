/* コントラクトブリッジ — the double-dummy puzzles' rules (bridge/puzzle-core.js). No DOM: the page (puzzles.js), the generator and the
   checker (tools/gen-puzzles.js, tools/verify-puzzles.js) share it.
   A puzzle: an ending with k cards in every hand, all four hands face up, a trump (or NT), who is on lead, and a target —
   "North–South take n of the k tricks". You play both North and South; East–West defend (or declare) perfectly.
   The target is always the double-dummy maximum, so it can be reached against any defence; the computer side picks, among its
   best cards, the one that leaves you the fewest good continuations (the "longest resistance" of PZBook v2). */
(function (root) {
'use strict';
const BR = root.BR || require('./engine.js'), DDS = root.DDS || require('./dds.js');
const { suit, rank } = BR;
// the state of a puzzle on the table (a board in the play phase)
function stateOf(P) {
  const hands = P.h.map(BR.parseHand);
  const S = BR.newBoard(hands, 0, [false, false], 1);
  const decl = P.decl != null ? P.decl : (P.lead + 3) & 3;
  S.phase = 'play'; S.contract = { level: 1, strain: P.tr, dbl: 0, decl, bid: BR.bid(1, P.tr) };
  S.turn = P.lead; S.leader = P.lead; S.tn = 13 - hands[0].length;
  S.calls = [];
  return S;
}
// tricks North–South can still take with best play from here (the trick in progress counted)
function nsMax(S) { const v = DDS.solve(S.hands, S.contract.strain, S.turn, S.trick); return (S.turn & 1) === 0 ? v : (S.hands[S.turn].length + (S.trick.length ? 1 : 0)) - v; }
// the cards of the player to move that keep North–South's best result (for N–S: ≥ need; for E–W: hold N–S to the minimum)
function bestCards(S) {
  const an = DDS.analyze(S.hands, S.contract.strain, S.turn, S.trick);
  const best = Math.max(...an.map(x => x.t));
  return { all: an, best: an.filter(x => x.t === best).map(x => x.c), val: best };
}
// the defence's card: among the best ones, the one after which North–South have the fewest good cards next
function defend(S) {
  const b = bestCards(S);
  if (b.best.length === 1) return b.best[0];
  let pick = b.best[0], fewest = 99;
  for (const c of b.best.slice().sort((a, b2) => rank(a) - rank(b2))) {
    const T = BR.clone(S); BR.play(T, T.turn, c);
    if (T.phase !== 'play') return c;
    // the next N–S decision
    let guard = 0;
    while (T.phase === 'play' && (T.turn & 1) === 1 && guard++ < 3) { const bb = bestCards(T); BR.play(T, T.turn, bb.best[0]); }
    if (T.phase !== 'play') continue;
    const n = new Set(bestCards(T).best.map(x => suit(x) * 100 + 0)).size + bestCards(T).best.length / 100;
    if (n < fewest) { fewest = n; pick = c; }
  }
  return pick;
}
const PC = { stateOf, nsMax, bestCards, defend };
if (typeof module !== 'undefined' && module.exports) module.exports = PC; else root.PC = PC;
})(typeof self !== 'undefined' ? self : this);
