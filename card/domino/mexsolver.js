/* ドミノ — the メキシカン・トレイン puzzle solver (domino/mexsolver.js; window.MexSolver). Exact, for small open positions
   with an empty boneyard: can seat 0 go out within `par` of its own turns whatever the others do (and before any of them)?
   A turn ends when the play passes to the next player (a double and its cover are one turn).
   need(G, par) → bool · rank(G, par) → [{ m, ok }] seat 0's moves, the winning ones first · reply(G, par) → the defence */
(function (root) {
  'use strict';
  const X = root.MexTrain || (typeof require !== 'undefined' ? require('./mexican.js') : null);
  function key(G, par) {
    return G.hands.map(h => h.slice().sort((a, b) => a - b).join('.')).join('|') + '/' + G.trains.map(T => T.end + (T.mark ? 'm' : '') + T.tiles.length).join(',') + '/' + G.open + (G.again ? 'a' : '') + G.turn + '/' + par;
  }
  function child(G, m) { const W = X.clone(G); W.log = []; X.apply(W, m); return W; }
  function need(G, par, memo, budget) {
    memo = memo || new Map(); budget = budget || { n: 0 };
    if (G.over) return G.res.out === 0;
    if (par <= 0 && G.turn === 0) return false;
    if (++budget.n > 400000) return false;
    const k = key(G, par); if (memo.has(k)) return memo.get(k);
    const L = X.legal(G); let r;
    if (G.turn === 0) { r = false; for (const m of L) { const W = child(G, m); const left = W.over || W.turn !== 0 ? par - 1 : par; if (need(W, left, memo, budget)) { r = true; break; } } }
    else { r = true; for (const m of L) { const W = child(G, m); if (!need(W, par, memo, budget)) { r = false; break; } } }
    memo.set(k, r); return r;
  }
  function rank(G, par) {
    const memo = new Map();
    return X.legal(G).map(m => { const W = child(G, m); const left = W.over || W.turn !== 0 ? par - 1 : par; return { m, ok: need(W, left, memo) }; }).sort((a, b) => b.ok - a.ok);
  }
  // the defence: a move after which seat 0 can no longer make it, else the heaviest tile
  function reply(G, par) {
    const L = X.legal(G); if (L.length === 1) return L[0];
    const memo = new Map();
    for (const m of L) if (!need(child(G, m), par, memo)) return m;
    let b = L[0]; for (const m of L) if (m.t === 'play' && (b.t !== 'play' || X.pipsOf(m.id) > X.pipsOf(b.id))) b = m; return b;
  }
  // the least par that works (or Infinity)
  function minPar(G, max) { for (let p = 1; p <= max; p++) if (need(G, p)) return p; return Infinity; }
  const api = { need, rank, reply, minPar, key, child };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.MexSolver = api;
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
