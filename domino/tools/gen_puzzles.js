/* 詰めドミノ — make the puzzles: node domino/tools/gen_puzzles.js [perTheme=50] → domino/puzzles-data.js
   Positions come from AI games (Lv.9 both sides), all hands open, nobody draws. Every puzzle is checked by the exact solver
   (domino/solver.js): the goal can be reached within the par against every defence, at least 3 different moves are possible at
   the start and at most half of them reach the goal, and a simple greedy player (the heaviest tile) does not find it by luck.
   Themes:
     out    出し切れ (Block, 2 players): play out all your tiles — no pass allowed (par = your tiles)
     win    止めて勝て (Block, 2 players): win the hand — go out or block it with fewer pips (par = the solver's count)
     score  最大得点 (All Fives, 2 players, the boneyard empty): score at least X in your next 2–3 turns
     pair   ペアで上がれ (Partners, 4 players): your side goes out first (par = your side's turns)
   The order inside a theme: easy → hard (fewer tiles, fewer traps first). */
const fs = require('fs'), path = require('path');
const E = require('../engine.js'), AI = require('../ai.js'), S = require('../solver.js');
const PER = +process.argv[2] || 50;
const R = E.rng(20261130);
function snapshot(G0, G, seq) { return { h0: G0.hands.map(h => h.slice()), bone0: G0.bone.slice(), lead: G0.turn, forced: G0.forced, seq: seq.slice() }; }
function replay(P) {
  const M = E.newMatch({ rule: P.r, players: P.n }); M.hand = P.first ? 0 : 1;
  const G = E.newHand(M, R, { hands: P.h0, bone: P.bone0, lead: P.lead, forced: P.forced });
  for (const [s, id, k] of P.seq) { G.turn = s; E.apply(G, id === 'p' ? { t: 'pass' } : id === 'd' ? { t: 'draw' } : { t: 'play', id, k }); }
  if (P.noBone) G.bone = [];
  return G;
}
const greedy = G => { const L = E.legal(G).filter(m => m.t === 'play'); let b = L[0]; for (const m of L) if (E.pipsOf(m.id) > E.pipsOf(b.id)) b = m; return b; };
function candidates(theme, want) {
  const out = [], seen = new Set();
  const conf = { out: { r: 'block', n: 2 }, win: { r: 'block', n: 2 }, score: { r: 'fives', n: 2 }, pair: { r: 'partner', n: 4 } }[theme];
  let tries = 0;
  while (out.length < want * 4 && tries++ < 40000) {
    const M = E.newMatch({ rule: conf.r, players: conf.n }); M.hand = 1;
    const G0 = E.newHand(M, R), G = E.clone(G0); G.hands = G.hands.map(h => h.slice()); const seq = [];
    const stopAt = theme === 'pair' ? 2 + Math.floor(R() * 3) : 2 + Math.floor(R() * 4);   // my tiles when we stop
    let ok = false;
    for (let g = 0; g < 80 && !G.over; g++) {
      if (G.turn === 0 && G.hands[0].length <= stopAt && G.root) { ok = true; break; }
      const L = E.legal(G); let m = L[0];
      if (L.length > 1) m = AI.choose(G, 9, R);
      if (theme === 'score' && m.t === 'draw') { ok = false; break; }   // (the fives puzzles: positions reached without drawing)
      seq.push([G.turn, m.t === 'pass' ? 'p' : m.t === 'draw' ? 'd' : m.id, m.k == null ? -1 : m.k]); E.apply(G, m);
    }
    if (!ok || G.over) continue;
    const P = Object.assign({ r: conf.r, n: conf.n, noBone: theme === 'score' }, snapshot(G0, G, seq));
    const Gp = replay(P);
    if (Gp.turn !== 0) continue;
    const L = S.moves(Gp).filter(m => m.t === 'play'); if (L.length < 3) continue;
    const mine = Gp.hands[0].length, opp = theme === 'pair' ? Math.max(Gp.hands[1].length, Gp.hands[3].length) : Gp.hands[1].length;
    if (opp < 2) continue;
    let goal, rk;
    if (theme === 'out') { goal = { type: 'out', par: mine }; }
    else if (theme === 'pair') { goal = { type: 'out', par: Math.ceil(mine) + 1 }; }
    else if (theme === 'win') { const need = S.need(Gp, 'win', 0, new Map(), 12); if (!isFinite(need) || need < 2) continue; goal = { type: 'win', par: need }; }
    else { const par = 2 + (R() < .4 ? 1 : 0); const best = S.pts(Gp, 0, new Map(), par); if (best < 10) continue; goal = { type: 'score', par, x: best }; }
    rk = S.rank(Gp, goal, 0);
    const good = theme === 'score' ? rk.filter(x => x.v >= goal.x) : rk.filter(x => x.ok);
    if (!good.length || good.length * 2 > rk.length) continue;
    // a greedy player (the heaviest tile) should not stumble on it
    const gm = greedy(Gp); if (good.some(x => x.m.id === gm.id && x.m.k === gm.k)) continue;
    const sig = S.key(Gp); if (seen.has(sig)) continue; seen.add(sig);
    // difficulty: the tiles in play, the losing share, the par
    const diff = mine * 1.2 + (rk.length - good.length) * .8 + goal.par * .6 + (theme === 'pair' ? 1 : 0) + (rk.length - good.length) / rk.length * 2;
    out.push(Object.assign(P, { theme, goal, ans: good.map(x => [x.m.id, x.m.k]), nMoves: rk.length, diff: +diff.toFixed(2) }));
  }
  return out;
}
const all = [];
for (const th of ['out', 'win', 'score', 'pair']) {
  const t0 = Date.now(), C = candidates(th, PER);
  C.sort((a, b) => a.diff - b.diff);
  // spread over the difficulty: take evenly across the sorted list
  const pick = []; for (let i = 0; i < Math.min(PER, C.length); i++) pick.push(C[Math.floor(i * C.length / Math.min(PER, C.length))]);
  pick.forEach((p, i) => { p.id = th + '-' + (i + 1); delete p.diff; all.push(p); });
  console.log(th, C.length, 'candidates →', pick.length, `(${((Date.now() - t0) / 1000).toFixed(0)}s)`);
}
const out = '/* 詰めドミノ — generated by domino/tools/gen_puzzles.js (do not edit by hand) */\nwindow.DOMINO_PZ = ' + JSON.stringify(all) + ';\n';
fs.writeFileSync(path.join(__dirname, '..', 'puzzles-data.js'), out.replace('window.DOMINO_PZ', '(typeof window !== "undefined" ? window : globalThis).DOMINO_PZ'));
console.log('wrote', all.length, 'puzzles', (out.length / 1024).toFixed(0) + 'KB');
