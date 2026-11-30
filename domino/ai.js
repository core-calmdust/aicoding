/* ドミノ — computer players (domino/ai.js). No DOM; require()-able from Node (tools) and usable in a worker.
   What a player can know: its own hand, the layout, how many tiles each player and the boneyard hold, and the log of
   plays / draws / passes. From the log: a player who passed or drew had no tile matching the open ends at that moment
   (inference). Tiles they draw later are new and not under that rule, so each player's hidden tiles are kept as groups
   ("epochs") of tiles that came in at the same time, each with the numbers it cannot hold (beliefs()).
   The levels (LEVELS):
     Lv.1–3   nearly random (Lv.3: just sheds the heaviest tile)
     Lv.4–8   the heuristic (heavy tiles and doubles first, keep many numbers, hold the ends you are strong in), with less noise
     Lv.9–12  + inference: block the numbers an opponent is known to lack, help the partner; fives: the points now and what
              the next player could score back
     Lv.13–20 determinized Monte Carlo (PIMC): sample hidden hands that fit everything seen, play each candidate out to the
              end of the hand with the heuristic for every player, pick the best average. More samples higher up.
   API: DominoAI.choose(G, level, rnd) → move (one of E.legal(G)) · rank(G, opts) → [{ m, v, n }] the candidates' values for
        the player to move (coach / hint) · beliefs(G, seat) · sample(G, seat, rnd) → a full G with the hidden tiles dealt
        · heur(G, m, W) · LEVELS */
(function (root) {
  'use strict';
  const E = root.DominoEngine || (typeof require !== 'undefined' ? require('./engine.js') : null);
  const { TILES, pipsOf, isDbl, has, other } = E;
  const popc = x => { let c = 0; while (x) { x &= x - 1; c++; } return c; };

  /* ---------- what a seat knows ---------- */
  // epochs per other seat: [{ c: tiles still held from this group, f: mask of numbers none of them can be }]
  function beliefs(G, me) {
    const R = E.RULES[G.rule], ep = [];
    const dealt = G.hands.map((h, s) => h.length + G.log.filter(x => x.s === s && x.t === 'play').length - G.log.filter(x => x.s === s && x.t === 'draw').length);
    for (let s = 0; s < G.n; s++) ep.push([{ c: dealt[s], f: 0 }]);
    for (const x of G.log) {
      if (x.s === me) continue;
      const P = ep[x.s];
      if (x.t === 'pass' || x.t === 'draw') { if (!x.free) for (const g of P) g.f |= x.e; if (x.t === 'draw') P.push({ c: 1, f: 0 }); }
      else if (x.t === 'play') {
        // the tile came from one of the groups that may hold it: if more than one could, merge them (the rule left is what
        // they all share), so the beliefs never rule out a real tile
        const m = E.tmask(x.id), C = P.filter(g => g.c > 0 && !(g.f & m));
        if (C.length === 1) C[0].c--;
        else if (C.length > 1) { const g = C[0]; g.f = C.reduce((q, y) => q & y.f, 0x7f); g.c = C.reduce((q, y) => q + y.c, 0) - 1; for (const y of C.slice(1)) P.splice(P.indexOf(y), 1); }
        else { const D = P.filter(g => g.c > 0); if (D.length) D[D.length - 1].c--; }
      }
    }
    ep.forEach(P => { for (let i = P.length - 1; i >= 0; i--) if (P[i].c <= 0) P.splice(i, 1); });
    void R;
    return ep;
  }
  // a seat's numbers it surely lacks (every hidden tile of it is under that mask): the AND of its groups' masks
  function voidsOf(ep) { return ep.map(P => P.length ? P.reduce((m, g) => m & g.f, 0x7f) : 0x7f); }
  // the tiles a seat cannot see: not in its hand, not on the table
  function unseen(G, me) {
    const seen = E.playedSet(G); G.hands[me].forEach(id => seen.add(id));
    const out = []; for (let id = 0; id < TILES.length; id++) if (!seen.has(id)) out.push(id); return out;
  }

  /* deal the unseen tiles into the other hands (each group only gets tiles it may hold) and the boneyard */
  function sample(G, me, rnd, tries, noinf) {
    rnd = rnd || Math.random;
    const ep = beliefs(G, me), pool = unseen(G, me);
    const slots = [];   // { s, f }
    for (let s = 0; s < G.n; s++) if (s !== me) ep[s].forEach(g => { for (let i = 0; i < g.c; i++) slots.push({ s, f: noinf ? 0 : g.f }); });   // (noinf: the tools' comparison without the inference)
    const boneN = G.bone.length;
    for (let t = 0; t < (tries || 24); t++) {
      const P = E.shuffle(pool.slice(), rnd), used = new Uint8Array(TILES.length);
      // the most constrained slots first
      const order = slots.map((x, i) => [i, popc(x.f) + rnd() * .5]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
      const pick = Array(slots.length).fill(-1); let ok = true;
      for (const i of order) {
        const f = slots[i].f; let got = -1;
        for (const id of P) if (!used[id] && !(E.tmask(id) & f)) { got = id; break; }
        if (got < 0) { if (t < (tries || 24) - 1) { ok = false; break; } for (const id of P) if (!used[id]) { got = id; break; } }   // (the last try: no rule)
        used[got] = 1; pick[i] = got;
      }
      if (!ok) continue;
      const W = E.clone(G);
      W.hands = G.hands.map((h, s) => s === me ? h.slice() : []);
      slots.forEach((x, i) => W.hands[x.s].push(pick[i]));
      W.bone = P.filter(id => !used[id]); if (W.bone.length !== boneN) W.bone = W.bone.slice(0, boneN);
      return W;
    }
    return E.clone(G);
  }

  /* ---------- the heuristic ----------
     W: weights { p: shed pips, d: doubles, k: keep playable, v: variety, c: hold the ends, b: block known voids, f: fives now,
     r: fives the next player could score, pa: help the partner }, know: { voids: [mask per seat] } (optional) */
  const W0 = { p: 1, d: 3, k: 1.2, v: .8, c: 1.4, b: 5, f: 1.6, r: .9, pa: 3 };
  function afterEnds(G, m) {   // the open end values (and doubles) after playing m, without touching G
    const E0 = E.ends(G);
    if (m.k < 0) { const [a, b] = TILES[m.id], d = a === b, R = E.RULES[G.rule]; return d ? [{ v: a, dbl: true }, { v: a, dbl: true, root2: true }] : [{ v: a, dbl: false }, { v: b, dbl: false }]; }
    const out = []; let placedDouble = false;
    for (const e of E0) {
      if (e.k === m.k) { const x = other(m.id, e.v), d = isDbl(m.id); out.push({ v: x, dbl: d }); placedDouble = d; }
      else out.push({ v: e.v, dbl: e.dbl, empty: e.empty, root: e.root });
    }
    void placedDouble;
    return out;
  }
  // the fives count after m (simulated on a clone: exact, spinner rules included)
  function countAfter(G, m) { const W = E.clone(G); W.hands = W.hands.slice(); W.hands[W.turn] = W.hands[W.turn].slice(); try { E.apply(W, m); } catch (e) { return 0; } return E.count(W); }
  function heur(G, m, W, know) {
    if (m.t !== 'play') return -3;   // (a free draw: only when every play is worse — the Monte Carlo levels weigh it for real)
    W = W || W0;
    const s = G.turn, R = E.RULES[G.rule], H = G.hands[s], id = m.id, rest = H.filter(x => x !== id);
    let v = W.p * pipsOf(id) / 6 + (isDbl(id) ? W.d * (1 + TILES[id][0] / 12) : 0);
    const ne = afterEnds(G, m), nm = ne.reduce((q, e) => q | (1 << e.v), 0);
    // keep: how many of my tiles can still go on; variety: how many numbers I hold
    let k = 0, held = 0; for (const t of rest) { if (E.tmask(t) & nm) k++; held |= E.tmask(t); }
    v += W.k * Math.min(k, 4) / 2 + W.v * popc(held) / 7;
    // hold the ends: numbers I am strong in at the ends (many of my tiles carry them)
    for (const e of ne) { if (e.empty) continue; let c = 0; for (const t of rest) if (has(t, e.v)) c++; v += W.c * Math.min(c, 3) / 3 / ne.length; }
    if (know && know.voids) {
      const nx = (s + 1) % G.n, T = G.teams;
      const opp = q => T[q] !== T[s];
      // the next player cannot follow any end → a likely pass
      const vn = know.voids[nx];
      if (opp(nx) && (nm & ~vn) === 0) v += W.b;
      else if (opp(nx)) v += W.b * .3 * popc(nm & vn) / Math.max(1, popc(nm));
      // partnerships (4 players, partners opposite): the partner should be able to follow
      if (G.n === 4 && T[0] === T[2]) { const vp = know.voids[(s + 2) % 4]; if ((nm & ~vp) === 0) v -= W.pa * .6; else if ((nm & ~vn) === 0) v += W.pa * .3; }
    }
    if (R.fives) {
      const c = countAfter(G, m); if (c > 0 && c % 5 === 0) v += W.f * c / 5;
      // what the next player could score back: the best fives among the tiles I cannot see
      if (W.r) {
        const W2 = E.clone(G); W2.hands = W2.hands.slice(); W2.hands[s] = W2.hands[s].slice(); E.apply(W2, m);
        if (!W2.over) { let best = 0; const pool = know && know.pool ? know.pool : null; const cand = pool || []; for (const t of cand) { for (const e of E.ends(W2)) if (has(t, e.v)) { const W3 = E.clone(W2); W3.hands = W3.hands.slice(); W3.hands[W3.turn] = [t]; try { E.apply(W3, { t: 'play', id: t, k: e.k }); } catch (x) { continue; } const c3 = E.count(W3); if (c3 % 5 === 0 && c3 > best) best = c3; } } v -= W.r * best / 5 * .5; }
      }
    }
    return v;
  }

  /* ---------- the levels ---------- */
  const LEVELS = [null,
    { low: .7 }, { rnd: 1 }, { rnd: .5, W: { p: 1, d: 0, k: 0, v: 0, c: 0, b: 0, f: .5, r: 0, pa: 0 } }, 
    { temp: .9 }, { temp: .6 }, { temp: .4 }, { temp: .25 },
    { temp: .15, inf: true }, { temp: .09, inf: true }, { temp: .04, inf: true }, { temp: 0, inf: true },
    { mc: 4 }, { mc: 6 }, { mc: 10 }, { mc: 16 }, { mc: 24 }, { mc: 36 }, { mc: 54 }, { mc: 80 }, { mc: 120 }];
  const MAXLV = 20;

  function knowOf(G, s) {
    const ep = beliefs(G, s); const pool = unseen(G, s);
    return { voids: voidsOf(ep), pool, ep };
  }
  function pickHeur(G, L, rnd, know) {
    const P = E.legal(G); if (P.length === 1 || P[0].t !== 'play') return P[0];
    if (L.low && rnd() < L.low) { let b = P[0]; for (const m of P) if (m.t === 'play') if (pipsOf(m.id) < pipsOf(b.id) || (pipsOf(m.id) === pipsOf(b.id) && rnd() < .5)) b = m; return b; }   // (Lv.1: a beginner keeps the heavy tiles)
    if ((L.rnd && rnd() < L.rnd) || L.low) return P[Math.floor(rnd() * P.length)];
    const W = L.W || W0;
    const vals = P.map(m => heur(G, m, W, L.inf || L.mc ? know : null));
    if (L.temp) { const mx = Math.max(...vals), ex = vals.map(x => Math.exp((x - mx) / Math.max(.05, L.temp * 2.2))), sum = ex.reduce((a, b) => a + b, 0); let r = rnd() * sum; for (let i = 0; i < P.length; i++) { r -= ex[i]; if (r <= 0) return P[i]; } return P[P.length - 1]; }
    let b = 0; for (let i = 1; i < P.length; i++) if (vals[i] > vals[b] + 1e-9 || (Math.abs(vals[i] - vals[b]) < 1e-9 && rnd() < .5)) b = i;
    return P[b];
  }
  // the value of a finished hand (or one still going: its points so far) for team T
  function value(G, T) {
    const p = G.pts, me = p[T]; let oth = 0, n = 0; for (let i = 0; i < p.length; i++) if (i !== T) { oth += p[i]; n++; }
    return me - (n ? oth / n : 0) * (p.length > 2 ? 1 : 1);
  }
  // the rollout policy: the heuristic for every player, knowing the sampled hands (each sees the others' real lacks)
  const RW = { p: 1, d: 3, k: 1.2, v: .8, c: 1.4, b: 5, f: 1.6, r: 0, pa: 3 };
  function rollout(W, rnd) {
    let guard = 0;
    while (!W.over && guard++ < 400) {
      const P = E.legal(W); let m = P[0];
      if (P.length > 1) {
        const voids = W.hands.map(h => { let q = 0; for (const t of h) q |= E.tmask(t); return 0x7f & ~q; });
        let bv = -1e9; for (const x of P) { const v = heur(W, x, RW, { voids }) + rnd() * .35; if (v > bv) { bv = v; m = x; } }
      }
      E.apply(W, m);
    }
    return W;
  }
  function mcRank(G, n, rnd, budget, noinf) {
    const s = G.turn, T = G.teams[s], P = E.legal(G);
    const acc = P.map(() => ({ v: 0, n: 0 }));
    const t0 = Date.now(), lim = budget || 900;
    for (let k = 0; k < n; k++) {
      const S = sample(G, s, rnd, 0, noinf);
      let cut = false;
      for (let i = 0; i < P.length; i++) {
        if (k >= 1 && Date.now() - t0 > lim) { cut = true; break; }   // (a partial sample would favour the first moves: drop it)
        const W = E.clone(S); W.hands = W.hands.map(h => h.slice());
        E.apply(W, P[i]); rollout(W, rnd);
        const v = value(W, T); acc[i].v += v; acc[i].last = v; acc[i].n++;
      }
      if (cut) { for (let i = 0; i < P.length; i++) if (acc[i].n > k) { acc[i].v -= acc[i].last; acc[i].n--; } break; }
      if (k >= 1 && Date.now() - t0 > lim) break;   // (at least 2 samples; the budget caps a slow phone)
    }
    return P.map((m, i) => ({ m, v: acc[i].n ? acc[i].v / acc[i].n : 0, n: acc[i].n }));
  }
  function choose(G, level, rnd, opt) {
    rnd = rnd || Math.random; level = Math.max(1, Math.min(MAXLV, level | 0 || 1));
    const P = E.legal(G); if (P.length <= 1 || P[0].t !== 'play') return P[0];
    const L = LEVELS[level];
    if (L.mc) return mcPick(G, L, rnd, opt && opt.budget);
    const know = L.inf ? knowOf(G, G.turn) : null;
    return pickHeur(G, L, rnd, know);
  }
  // Monte Carlo with the heuristic (with inference) as a prior: with few samples the averages are noisy, so the heuristic's
  // opinion (as a z-score) is added with a weight that fades as 1/√samples — a small sample can no longer play worse than
  // the plain heuristic below it
  function mcPick(G, L, rnd, budget) {
    const R = mcRank(G, L.mc, rnd, budget, L.noinf), know = L.noinf ? null : knowOf(G, G.turn);
    const h = R.map(r => heur(G, r.m, W0, know)), mu = h.reduce((a, b) => a + b, 0) / h.length;
    const sd = Math.sqrt(h.reduce((a, b) => a + (b - mu) * (b - mu), 0) / h.length) || 1;
    let b = 0, bv = -1e9;
    R.forEach((r, i) => { const v = r.v + PRIOR / Math.sqrt(Math.max(1, r.n)) * (h[i] - mu) / sd; if (v > bv + 1e-9) { bv = v; b = i; } });
    return R[b].m;
  }
  const PRIOR = 9;
  // a level given as its settings (the tools)
  function chooseSpec(G, L, rnd) { const P = E.legal(G); if (P.length <= 1 || P[0].t !== 'play') return P[0]; if (L.mc) return mcPick(G, L, rnd); return pickHeur(G, L, rnd, L.inf ? knowOf(G, G.turn) : null); }
  // the candidates for the player to move, best first: { m, v (points this hand, average), n }
  function rank(G, o) { o = o || {}; const R = mcRank(G, o.n || 60, o.rnd || Math.random, o.budget || 1200); return R.sort((a, b) => b.v - a.v); }

  /* off the main thread (2026-11-30): the Monte Carlo levels and the coach run in a Web Worker (domino/ai-worker.js), so a slow
     phone never freezes the table while the AI reads; without workers (or if one fails) the same work runs after a short timeout.
     chooseAsync(G, level, opt) → Promise<move of E.legal(G)> · rankAsync(G, o) → Promise<[{ m, v, n }]> */
  const SRC = (typeof document !== 'undefined' && document.currentScript && document.currentScript.src) || '';
  let wk = null, wbad = false, wid = 0; const wq = new Map();
  function worker() {
    if (wk || wbad || typeof Worker === 'undefined' || !SRC) return wk;
    try { wk = new Worker(new URL('ai-worker.js?v=2', SRC)); wk.onmessage = e => { const r = wq.get(e.data.id); if (r) { wq.delete(e.data.id); r(e.data); } };
      wk.onerror = () => { wbad = true; try { wk.terminate(); } catch (e) {} wk = null; const L = [...wq.values()]; wq.clear(); L.forEach(r => r(null)); }; } catch (e) { wbad = true; wk = null; }
    return wk;
  }
  const same = (a, b) => a.t === b.t && (a.t !== 'play' || (a.id === b.id && a.k === b.k));
  const MXT = () => root.MexTrain, MXA = () => root.MexAI;   // (メキシカン・トレイン positions carry mex: true)
  const legalOf = G => G.mex ? MXT().legal(G) : E.legal(G);
  const back = (G, m) => legalOf(G).find(x => same(x, m)) || legalOf(G)[0];
  function run(op, G, args, local) {
    const w = (op === 'rank' || ((G.mex && MXA() ? MXA().LEVELS : LEVELS)[args[0]] || {}).mc) ? worker() : null;   // (the light levels answer at once on the page)
    if (!w) return new Promise(res => setTimeout(() => res(local()), 0));
    return new Promise(res => { const id = ++wid; let done = false;
      const fin = d => { if (done) return; done = true; clearTimeout(to); res(d && !d.err ? d.r : local()); };
      const to = setTimeout(() => { wq.delete(id); fin(null); }, 6000);
      wq.set(id, fin); try { w.postMessage({ id, op, G: JSON.parse(JSON.stringify(G)), args }); } catch (e) { wq.delete(id); fin(null); } });
  }
  function chooseAsync(G, level, opt) { return run('choose', G, [level, opt || {}], () => (G.mex ? MXA().choose : choose)(G, level, Math.random, opt)).then(m => back(G, m)); }
  function rankAsync(G, o) { const oo = Object.assign({}, o, { rnd: undefined }); return run('rank', G, [oo], () => (G.mex ? MXA().rank : rank)(G, o)).then(R => R.map(r => ({ m: back(G, r.m), v: r.v, n: r.n }))); }

  const api = { chooseAsync, rankAsync, chooseSpec, beliefs, voidsOf, unseen, sample, heur, afterEnds, countAfter, LEVELS, MAXLV, choose, rank, mcRank, rollout, value, knowOf, W0 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.DominoAI = api;
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
