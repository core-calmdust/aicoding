/* ドミノ — the メキシカン・トレイン AI (domino/mexai.js; window.MexAI). Uses domino/mexican.js.
   Ideas: (1) the plan — the longest chain from your own train's end that your hand can build; those tiles are kept for your
   own train, the others are spent on the Mexican train and on marked trains. (2) Doubles only when you can cover them.
   (3) Reading: a pass or a draw shows the numbers that player could not play (their open trains' ends), so a marked train's
   end is a number its owner lacks; the hidden hands are dealt to fit that (determinized Monte Carlo at the top levels).
   Levels 1–20 (LEVELS): 1–3 nearly random · 4–7 the plan and doubles, with noise · 8–11 + reading (block the next players'
   numbers on the shared trains) · 12–20 Monte Carlo over hands that fit what was seen, played out with a quick policy.
   API: choose(G, level, rnd, opt) · rank(G, o) → [{ m, v, n }] · plan(G, s) · beliefs(G, me) · sample(G, me, rnd) · LEVELS */
(function (root) {
  'use strict';
  const X = root.MexTrain || (typeof require !== 'undefined' ? require('./mexican.js') : null);
  const { TILES, pipsOf, isDbl, has, other, tmask } = X;
  const popc = x => { let c = 0; while (x) { x &= x - 1; c++; } return c; };

  /* ---------- the plan: the longest chain on your own train ---------- */
  function plan(G, s, hand, cap) {
    const H = hand || G.hands[s], start = G.trains[s].end, CAP = cap || 6000;
    let best = [], bestP = -1, nodes = 0; const used = new Set(), path = [];
    (function dfs(v) {
      if (++nodes > CAP) return;
      const p = path.reduce((a, id) => a + pipsOf(id), 0);
      if (path.length > best.length || (path.length === best.length && p > bestP)) { best = path.slice(); bestP = p; }
      for (const id of H) if (!used.has(id) && has(id, v)) { used.add(id); path.push(id); dfs(other(id, v)); path.pop(); used.delete(id); }
    })(start);
    return best;
  }

  /* ---------- what a seat knows ---------- */
  function beliefs(G, me) {
    const ep = []; const played = new Array(G.n).fill(0), drawn = new Array(G.n).fill(0);
    G.log.forEach(x => { if (x.t === 'play') played[x.s]++; if (x.t === 'draw') drawn[x.s]++; });
    for (let s = 0; s < G.n; s++) ep.push([{ c: G.hands[s].length + played[s] - drawn[s], f: 0 }]);
    for (const x of G.log) {
      if (x.s === me) continue;
      const P = ep[x.s];
      if (x.t === 'draw') { for (const g of P) g.f |= x.e; P.push({ c: 1, f: 0 }); }
      else if (x.t === 'pass') { for (const g of P) g.f |= x.e; }
      else if (x.t === 'play') {
        const m = tmask(x.id), C = P.filter(g => g.c > 0 && !(g.f & m));
        if (C.length === 1) C[0].c--;
        else if (C.length > 1) { const g = C[0]; g.f = C.reduce((q, y) => q & y.f, 0x1fff); g.c = C.reduce((q, y) => q + y.c, 0) - 1; for (const y of C.slice(1)) P.splice(P.indexOf(y), 1); }
        else { const D = P.filter(g => g.c > 0); if (D.length) D[D.length - 1].c--; }
      }
    }
    return ep;
  }
  // the numbers each seat is known to lack (all its tiles): a mask per seat
  const voidsOf = ep => ep.map(P => P.reduce((q, g) => g.c > 0 ? q & g.f : q, 0x1fff) & (P.some(g => g.c > 0) ? 0x1fff : 0));
  function unseen(G, me) { const seen = X.playedSet(G); G.hands[me].forEach(id => seen.add(id)); const out = []; for (let id = 0; id < TILES.length; id++) if (!seen.has(id)) out.push(id); return out; }
  function sample(G, me, rnd, noinf) {
    rnd = rnd || Math.random;
    const ep = beliefs(G, me), pool = unseen(G, me), slots = [];
    for (let s = 0; s < G.n; s++) if (s !== me) ep[s].forEach(g => { for (let i = 0; i < g.c; i++) slots.push({ s, f: noinf ? 0 : g.f }); });
    for (let t = 0; t < 16; t++) {
      const P = X.shuffle(pool.slice(), rnd), used = new Uint8Array(TILES.length), pick = Array(slots.length).fill(-1); let ok = true;
      const order = slots.map((x, i) => [i, popc(x.f) + rnd() * .5]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
      for (const i of order) {
        let got = -1; for (const id of P) if (!used[id] && !(tmask(id) & slots[i].f)) { got = id; break; }
        if (got < 0) { if (t < 15) { ok = false; break; } for (const id of P) if (!used[id]) { got = id; break; } }
        used[got] = 1; pick[i] = got;
      }
      if (!ok) continue;
      const W = X.clone(G); W.hands = G.hands.map((h, s) => s === me ? h.slice() : []);
      slots.forEach((x, i) => W.hands[x.s].push(pick[i]));
      W.bone = P.filter(id => !used[id]).slice(0, G.bone.length);
      return W;
    }
    return X.clone(G);
  }

  /* ---------- the heuristic ---------- */
  const W0 = { p: 1, d: 2.2, nd: 3, pl: 2.6, br: 2.2, own: .9, mk: 1.2, mex: .4, blk: 1.4, nxt: .7 };
  function heur(G, m, W, know, pl) {
    if (m.t !== 'play') return -9;
    W = W || W0;
    const s = G.turn, H = G.hands[s], id = m.id, P = pl || plan(G, s);
    let v = W.p * pipsOf(id) / 12;
    const rest = H.filter(x => x !== id), inPlan = P.indexOf(id);
    if (isDbl(id)) {   // a double: only if I can cover it (a tile with that number other than the double)
      const n = TILES[id][0], cover = rest.some(x => has(x, n));
      v += cover ? W.d : -W.nd;
    }
    if (m.k === s) { v += W.own; if (G.trains[s].mark) v += W.mk; if (inPlan === 0) v += W.pl; else if (inPlan > 0) v -= W.br * .5; }
    else { if (inPlan >= 0) v -= W.br; else v += .3; if (m.k === G.n) v += W.mex; }
    // reading: the end I leave on a shared train — good if the next players are known to lack it
    if (know && m.k !== s) {
      const e = other(id, G.trains[m.k].end); let k = 0;
      for (let j = 1; j < G.n; j++) { const q = (s + j) % G.n; if (know.voids[q] & (1 << e)) k += j === 1 ? 1 : .5; }
      v += W.blk * k;
    }
    // what I leave myself: tiles that still fit somewhere after this play
    const ends = []; for (const k of X.trainsFor(G, s)) ends.push(k === m.k ? other(id, G.trains[k].end) : G.trains[k].end);
    let fit = 0; for (const x of rest) if (ends.some(e => has(x, e))) fit++;
    v += W.nxt * Math.min(3, fit) / 3;
    return v;
  }
  const LEVELS = [null,
    { low: .7 }, { rnd: 1 }, { rnd: .5, W: Object.assign({}, W0, { pl: 0, br: 0, d: 0, nd: 0 }) },
    { temp: .9 }, { temp: .6 }, { temp: .4 }, { temp: .25 },
    { temp: .15, inf: true }, { temp: .09, inf: true }, { temp: .04, inf: true }, { temp: 0, inf: true },
    { mc: 4 }, { mc: 6 }, { mc: 9 }, { mc: 13 }, { mc: 18 }, { mc: 26 }, { mc: 36 }, { mc: 50 }, { mc: 70 }];
  const MAXLV = 20;
  function knowOf(G, s) { return { voids: voidsOf(beliefs(G, s)) }; }
  function pickHeur(G, L, rnd, know) {
    const P = X.legal(G); if (P.length === 1 || P[0].t !== 'play') return P[0];
    if (L.low && rnd() < L.low) { let b = P[0]; for (const m of P) if (pipsOf(m.id) < pipsOf(b.id)) b = m; return b; }
    if ((L.rnd && rnd() < L.rnd) || L.low) return P[Math.floor(rnd() * P.length)];
    const pl = plan(G, G.turn), vals = P.map(m => heur(G, m, L.W || W0, L.inf || L.mc ? know : null, pl));
    if (L.temp) { const mx = Math.max(...vals), ex = vals.map(x => Math.exp((x - mx) / Math.max(.05, L.temp * 2.2))), sum = ex.reduce((a, b) => a + b, 0); let r = rnd() * sum; for (let i = 0; i < P.length; i++) { r -= ex[i]; if (r <= 0) return P[i]; } return P[P.length - 1]; }
    let b = 0; for (let i = 1; i < P.length; i++) if (vals[i] > vals[b] + 1e-9 || (Math.abs(vals[i] - vals[b]) < 1e-9 && rnd() < .5)) b = i;
    return P[b];
  }
  // the quick policy for the playouts: cover first, a coverable double, own train when it is the plan's next tile, heavy tiles
  function quick(G, rnd) {
    const P = X.legal(G); if (P.length === 1 || P[0].t !== 'play') return P[0];
    const s = G.turn, pl = plan(G, s, null, 160); let best = P[0], bv = -1e9;
    for (const m of P) { const v = heur(G, m, W0, null, pl) + rnd() * .25; if (v > bv) { bv = v; best = m; } }
    return best;
  }
  function rollout(W, rnd) { let g = 0; while (!W.over && g++ < 2000) X.apply(W, quick(W, rnd)); return W; }
  function value(W, s) { if (!W.over) return 0; const p = W.res.pips; let o = 0; for (let i = 0; i < p.length; i++) if (i !== s) o += p[i]; return o / (p.length - 1) - p[s]; }
  function mcRank(G, n, rnd, budget, noinf) {
    const s = G.turn, P = X.legal(G), acc = P.map(() => ({ v: 0, n: 0, last: 0 })), t0 = Date.now(), lim = budget || 700;
    for (let k = 0; k < n; k++) {
      const S = sample(G, s, rnd, noinf); let cut = false;
      for (let i = 0; i < P.length; i++) {
        if (k >= 1 && Date.now() - t0 > lim) { cut = true; break; }
        const W = X.clone(S); X.apply(W, P[i]); rollout(W, rnd);
        const v = value(W, s); acc[i].v += v; acc[i].last = v; acc[i].n++;
      }
      if (cut) { for (let i = 0; i < P.length; i++) if (acc[i].n > k) { acc[i].v -= acc[i].last; acc[i].n--; } break; }
      if (k >= 1 && Date.now() - t0 > lim) break;
    }
    return P.map((m, i) => ({ m, v: acc[i].n ? acc[i].v / acc[i].n : 0, n: acc[i].n }));
  }
  const PRIOR = 6;
  function mcPick(G, L, rnd, budget) {
    const R = mcRank(G, L.mc, rnd, budget, L.noinf), know = L.noinf ? null : knowOf(G, G.turn), pl = plan(G, G.turn);
    const h = R.map(r => heur(G, r.m, W0, know, pl)), mu = h.reduce((a, b) => a + b, 0) / h.length, sd = Math.sqrt(h.reduce((a, b) => a + (b - mu) * (b - mu), 0) / h.length) || 1;
    let b = 0, bv = -1e9; R.forEach((r, i) => { const v = r.v + PRIOR / Math.sqrt(Math.max(1, r.n)) * (h[i] - mu) / sd; if (v > bv + 1e-9) { bv = v; b = i; } });
    return R[b].m;
  }
  function choose(G, level, rnd, opt) {
    rnd = rnd || Math.random; level = Math.max(1, Math.min(MAXLV, level | 0 || 1));
    const P = X.legal(G); if (P.length <= 1 || P[0].t !== 'play') return P[0];
    const L = LEVELS[level];
    if (L.mc) return mcPick(G, L, rnd, opt && opt.budget);
    return pickHeur(G, L, rnd, L.inf ? knowOf(G, G.turn) : null);
  }
  function chooseSpec(G, L, rnd) { const P = X.legal(G); if (P.length <= 1 || P[0].t !== 'play') return P[0]; return L.mc ? mcPick(G, L, rnd) : pickHeur(G, L, rnd, L.inf ? knowOf(G, G.turn) : null); }
  function rank(G, o) { o = o || {}; return mcRank(G, o.n || 40, o.rnd || Math.random, o.budget || 900).sort((a, b) => b.v - a.v); }
  // (the worker path is shared with domino/ai.js: DominoAI.chooseAsync / rankAsync take { mex: true } positions)
  const api = { plan, beliefs, voidsOf, unseen, sample, heur, LEVELS, MAXLV, choose, chooseSpec, rank, mcRank, rollout, value, knowOf, W0, quick };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.MexAI = api;
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
