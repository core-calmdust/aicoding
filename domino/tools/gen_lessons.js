/* ドミノ — make the lessons' problems: node domino/tools/gen_lessons.js → domino/lessons-data.js
   Eight lessons, each a warm-up (an easy position, not scored) and 5 scored problems. Every problem is an open position
   (all hands shown, nobody draws) solved exactly (domino/solver.js rankDiff: the hand's final score difference with both
   sides at their best). The answer is the one best move; the second best is at least MARGIN points worse; at least 3 moves
   are possible; the answer shows the lesson's point (see THEMES). Sorted easy → hard (fewer tiles / fewer choices first). */
const fs = require('fs'), path = require('path');
const E = require('../engine.js'), AI = require('../ai.js'), S = require('../solver.js');
const R = E.rng(1130);
const MARGIN = 2;
function replay(P) {
  const M = E.newMatch({ rule: P.r, players: P.n }); M.hand = 1;
  const G = E.newHand(M, R, { hands: P.h0, bone: P.bone0, lead: P.lead, forced: P.forced });
  for (const [s, id, k] of P.seq) { G.turn = s; E.apply(G, id === 'p' ? { t: 'pass' } : { t: 'play', id, k }); }
  if (P.noBone) G.bone = [];
  return G;
}
const playsOf = G => E.legal(G).filter(m => m.t === 'play');
const heaviest = G => { const L = playsOf(G); return Math.max(...L.map(m => E.pipsOf(m.id))); };
const nextPasses = (G, m) => { const W = S.child(G, m); if (W.over) return false; return E.legal(W)[0].t === 'pass'; };
const myNextStuck = (G, m) => { const W = S.child(G, m); if (W.over) return false; for (let g = 0; g < W.n && !W.over && W.turn !== 0; g++) { const L = E.legal(W); E.apply(W, L.length > 1 ? AI.choose(W, 11, R) : L[0]); } return !W.over && W.turn === 0 && E.legal(W)[0].t === 'pass'; };
// the lessons: rule, players, how many of my tiles, and what the answer must show
const THEMES = [
  { id: 'match', r: 'block', n: 2, mine: [3, 6], test: (G, rk) => playsOf(G).length === 1 && G.hands[0].length >= 4, uniq: false },
  { id: 'heavy', r: 'block', n: 2, mine: [3, 5], test: (G, rk) => { const b = rk[0].m; return !E.isDbl(b.id) && E.pipsOf(b.id) === heaviest(G) && playsOf(G).filter(m => E.pipsOf(m.id) === heaviest(G)).length === 1; } },
  { id: 'double', r: 'block', n: 2, mine: [3, 5], test: (G, rk) => E.isDbl(rk[0].m.id) && E.pipsOf(rk[0].m.id) < heaviest(G) + 6 && playsOf(G).some(m => !E.isDbl(m.id) && E.pipsOf(m.id) >= E.pipsOf(rk[0].m.id)) },
  { id: 'keep', r: 'block', n: 2, mine: [3, 5], test: (G, rk) => { const b = rk[0].m, h = heaviest(G); if (E.pipsOf(b.id) >= h || E.isDbl(b.id)) return false; const hm = playsOf(G).find(m => E.pipsOf(m.id) === h); return hm && myNextStuck(G, hm) && !myNextStuck(G, b); } },
  { id: 'block', r: 'block', n: 2, mine: [3, 5], test: (G, rk) => nextPasses(G, rk[0].m) && playsOf(G).filter(m => nextPasses(G, m)).length === 1 },
  { id: 'fives', r: 'fives', n: 2, mine: [3, 5], noBone: true, test: (G, rk) => { const now = m => S.child(G, m).pts[0] - G.pts[0]; const b = now(rk[0].m); return b >= 5 && playsOf(G).every(m => (m.id === rk[0].m.id && m.k === rk[0].m.k) || now(m) < b); } },
  { id: 'fivesdef', r: 'fives', n: 2, mine: [3, 5], noBone: true, test: (G, rk) => { const now = m => S.child(G, m).pts[0] - G.pts[0]; const L = playsOf(G), mx = Math.max(...L.map(now)); const greedy = L.filter(m => now(m) === mx); return mx > 0 && !greedy.some(m => m.id === rk[0].m.id && m.k === rk[0].m.k) && rk.find(x => greedy.some(g => g.id === x.m.id && g.k === x.m.k)).v <= rk[0].v - 5; } },
  { id: 'pair', r: 'partner', n: 4, mine: [2, 4], test: (G, rk) => { const L = playsOf(G); const h = heaviest(G); return !(E.pipsOf(rk[0].m.id) === h && L.filter(m => E.pipsOf(m.id) === h).length === 1); } },
];
const out = [];
for (const th of THEMES) {
  const C = [], seen = new Set(); let tries = 0;
  while (C.length < 40 && tries++ < 60000) {
    const M = E.newMatch({ rule: th.r, players: th.n }); M.hand = 1; const G0 = E.newHand(M, R), G = E.clone(G0); G.hands = G.hands.map(h => h.slice());
    const seq = [], stop = th.mine[0] + Math.floor(R() * (th.mine[1] - th.mine[0] + 1)); let ok = false;
    for (let g = 0; g < 80 && !G.over; g++) {
      if (G.turn === 0 && G.root && G.hands[0].length <= stop) { ok = true; break; }
      const L = E.legal(G); if (L[0].t === 'draw') { ok = false; break; }
      const m = L.length > 1 ? AI.choose(G, 9, R) : L[0]; seq.push([G.turn, m.t === 'pass' ? 'p' : m.id, m.k == null ? -1 : m.k]); E.apply(G, m);
    }
    if (!ok) continue;
    const P = { r: th.r, n: th.n, h0: G0.hands, bone0: G0.bone, lead: G0.turn, forced: G0.forced, seq, noBone: !!th.noBone };
    const Gp = replay(P); if (Gp.turn !== 0) continue;
    const L = playsOf(Gp); if (th.id !== 'match' && L.length < 3) continue;
    const opp = Gp.hands.filter((h, s) => Gp.teams[s] !== 0).reduce((a, h) => Math.min(a, h.length), 99); if (opp < 2) continue;
    const rk = S.rankDiff(Gp, 0).filter(x => x.m.t === 'play');
    if (th.uniq !== false && (rk.length < 2 || rk[0].v - rk[1].v < MARGIN)) continue;
    if (!th.test(Gp, rk)) continue;
    const sig = S.key(Gp); if (seen.has(sig)) continue; seen.add(sig);
    const best = th.id === 'match' ? L : [rk[0].m];
    C.push(Object.assign(P, { ans: best.map(m => [m.id, m.k]), vals: rk.map(x => [x.m.id, x.m.k, x.v]), nMoves: L.length, nTiles: Gp.hands[0].length, diff: L.length * 1.5 + Gp.hands[0].length + (rk.length > 1 ? 4 / Math.max(1, rk[0].v - rk[1].v) : 0) }));
  }
  C.sort((a, b) => a.diff - b.diff);
  if (C.length < 6) { console.log('!! not enough for', th.id, C.length); continue; }
  // the warm-up: the easiest; the 5 problems spread over the rest (easy → hard)
  const warm = C[0], rest = C.slice(1), probs = []; for (let i = 0; i < 5; i++) probs.push(rest[Math.min(rest.length - 1, Math.floor(i * rest.length / 5 + rest.length / 10))]);
  [warm, ...probs].forEach(p => { delete p.diff; });
  out.push({ id: th.id, r: th.r, n: th.n, warm, probs });
  console.log(th.id, C.length, 'candidates');
}
const js = '/* ドミノのレッスン問題 — generated by domino/tools/gen_lessons.js (do not edit by hand) */\n(typeof window !== "undefined" ? window : globalThis).DOMINO_LS = ' + JSON.stringify(out) + ';\n';
fs.writeFileSync(path.join(__dirname, '..', 'lessons-data.js'), js);
console.log('wrote', out.length, 'lessons', (js.length / 1024).toFixed(0) + 'KB');
