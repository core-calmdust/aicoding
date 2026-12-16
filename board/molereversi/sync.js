/* =====================================================================
   MoleSync — the online play of モグラたたきリバーシ (2026-12-16 ユーザー「Aの形を取れるのであればぜひ実装してほしい」). No DOM.
   Both players run the same game: the same seed (from the game's id), the same clock (the database's server time from the
   game's start), a fixed step of 1/60 s. Only the whacks go over the wire — each a frame number and a square, 6 characters
   (atlas/online3d.js keeps them in the record's hb / hw, one string per colour, append-only). A whack takes effect DELAY frames
   after the click (the hammer is in the air meanwhile), so the other side's whack has normally arrived before its frame comes;
   one that comes late rolls the game back to a snapshot before its frame and plays forward again (snapshots every 30 frames).
   In a frame, the whacks of that frame are applied in a fixed order (black first on even frames, white first on odd ones), then
   the clock steps. The engine's step / hit use + − × ÷ and Math.floor / min / max only: the same numbers on every browser.
   Spec: claude/molereversi-spec.md「オンライン」.
   ===================================================================== */
(function (root) {
  'use strict';
  const FPS = 60, DT = 1 / FPS, TOK = 6, DELAY = 8;   // (8 frames ≈ 133 ms: the hammer lands about then)
  const enc = (f, sq) => f.toString(36).padStart(4, '0') + sq.toString(36).padStart(2, '0');
  // a colour's string → [{ f, sq }] (frames never go back); null when it is not well formed
  function dec(s) {
    if (s == null || s === '') return [];
    if (typeof s !== 'string' || s.length % TOK || !/^[0-9a-z]+$/.test(s)) return null;
    const out = []; let pf = 0;
    for (let i = 0; i < s.length; i += TOK) {
      const f = parseInt(s.slice(i, i + 4), 36), sq = parseInt(s.slice(i + 4, i + 6), 36);
      if (!(f >= pf) || !(sq >= 0 && sq < 64)) return null;
      out.push({ f, sq }); pf = f;
    }
    return out;
  }
  // E = MoleEngine, G0 = the game at frame 0
  function create(E, G0, o) {
    o = o || {};
    return { E, G: E.clone(G0), F: 0, tk: [null, [], []], ix: [0, 0, 0], snaps: [{ F: 0, G: E.clone(G0) }], every: o.every || 30, keep: o.keep || 1200, endF: -1, rolled: 0 };
  }
  // back to the last snapshot at or before frame f (the whacks from there on are applied again)
  function rollback(S, f) {
    let i = S.snaps.length - 1; while (i > 0 && S.snaps[i].F > f) i--;
    const sn = S.snaps[i]; S.snaps.length = i + 1;
    S.G = S.E.clone(sn.G); S.F = sn.F; S.rolled++;
    for (const c of [1, 2]) { const t = S.tk[c]; let k = 0; while (k < t.length && t[k].f < S.F) k++; S.ix[c] = k; }
    if (S.endF > S.F) S.endF = -1;
  }
  // colour c's whacks as the record has them now (the whole list). Returns { bad } when it does not follow on from the list
  // known so far, else { added, late } (late: whacks for frames already played — the game was rolled back for them)
  function setTokens(S, c, list) {
    const cur = S.tk[c];
    if (!list || list.length < cur.length) return { bad: true };
    for (let i = 0; i < cur.length; i++) if (cur[i].f !== list[i].f || cur[i].sq !== list[i].sq) return { bad: true };
    const added = list.slice(cur.length), late = added.filter(t => t.f < S.F);
    for (const t of added) cur.push(t);
    if (late.length) rollback(S, late[0].f);
    return { added, late };
  }
  // my own whack at frame f (never before my last one); returns the frame it got
  function push(S, c, f, sq) {
    const cur = S.tk[c]; if (cur.length && f < cur[cur.length - 1].f) f = cur[cur.length - 1].f;
    cur.push({ f, sq }); if (f < S.F) rollback(S, f);
    return f;
  }
  // play on up to frame target. cb('hit', c, sq, result) for each whack, cb('step', events) for each step with events
  function stepTo(S, target, cb) {
    const E = S.E;
    while (S.F < target) {
      if (S.F % S.every === 0 && S.snaps[S.snaps.length - 1].F < S.F) { S.snaps.push({ F: S.F, G: E.clone(S.G) }); if (S.snaps.length > S.keep) S.snaps.splice(1, 1); }
      const G = S.G, ord = S.F & 1 ? [2, 1] : [1, 2];
      for (const c of ord) { const t = S.tk[c]; while (S.ix[c] < t.length && t[S.ix[c]].f === S.F) { const sq = t[S.ix[c]++].sq, r = E.hit(G, c, sq); if (cb) cb('hit', c, sq, r); } }
      const ev = E.step(G, DT); if (cb && ev.length) cb('step', ev);
      S.F++;
      if (G.over && S.endF < 0) S.endF = S.F;
    }
  }
  const API = { FPS, DT, DELAY, TOK, enc, dec, create, setTokens, push, stepTo, rollback };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.MoleSync = API;
})(typeof window !== 'undefined' ? window : globalThis);
