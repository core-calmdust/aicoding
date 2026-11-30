/* メキシカン・トレイン — rules tests and the long random run: node domino/tools/mtest.js [rounds=3000] */
const X = require('../mexican.js');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };
const T = X.tid;
ok(X.TILES.length === 91, 'M1 91 tiles (double twelve)');
ok(X.DEAL[2] === 15 && X.DEAL[4] === 15 && X.DEAL[5] === 12 && X.DEAL[6] === 12 && X.DEAL[7] === 10 && X.DEAL[8] === 10, 'M1 deal 15/12/10');
{ const M = X.newMatch({ players: 4 }); ok(M.rounds.length === 13 && M.rounds[0] === 12 && M.rounds[12] === 0, 'M1 13 rounds 12 → 0');
  const G = X.newHand(M, X.rng(1)); ok(G.hands.every(h => h.length === 15) && G.bone.length === 90 - 60, 'M1 deal 4 × 15, engine out');
  ok(!G.hands.flat().includes(T(12, 12)) && !G.bone.includes(T(12, 12)), 'M1 the engine is not dealt'); }
// a fixed position: engine 12; me (0) [12|3], [3|3], [3|5], [7|8]; P1 [12|9], [1|2]; bone [4|4]
function fixed(h, bone, n) { const M = X.newMatch({ players: n || 2 }); return X.newHand(M, null, { hands: h.map(x => x.map(([a, b]) => T(a, b))), bone: (bone || []).map(([a, b]) => T(a, b)), first: 0 }); }
{ const G = fixed([[[12, 3], [3, 3], [3, 5], [7, 8]], [[12, 9], [1, 2]]], [[4, 4]]);
  const L = X.legal(G); ok(L.length === 2 && L.every(m => m.id === T(12, 3)) && L.map(m => m.k).sort().join() === '0,2', 'M2 own train or the Mexican train');
  X.apply(G, { t: 'play', id: T(12, 3), k: 0 }); ok(G.turn === 1 && G.trains[0].end === 3, 'M2 one tile a turn');
  const L1 = X.legal(G); ok(L1.length === 2 && !L1.some(m => m.k === 0), 'M2 a train without a marker is closed to others');
  X.apply(G, { t: 'play', id: T(12, 9), k: 2 }); ok(G.trains[2].end === 9 && G.trains[2].mark, 'M3 the Mexican train started, open to all');
  X.apply(G, { t: 'play', id: T(3, 3), k: 0 }); ok(G.turn === 0 && G.open === 0 && G.again, 'M4 a double: the same player plays again');
  const L2 = X.legal(G); ok(L2.length === 1 && L2[0].id === T(3, 5) && L2[0].k === 0, 'M4 the next tile must cover the double');
  X.apply(G, { t: 'play', id: T(3, 5), k: 0 }); ok(G.open === -1 && G.turn === 1, 'M4 covered');
  ok(X.legal(G)[0].t === 'draw', 'M5 nothing fits: draw'); X.apply(G, { t: 'draw' });
  ok(X.legal(G)[0].t === 'pass', 'M5 the drawn tile does not fit: pass'); X.apply(G, { t: 'pass' }); ok(G.trains[1].mark && G.turn === 0, 'M5 the marker goes out');
  const L3 = X.legal(G); ok(L3.some(m => m.k === 1) === false, 'M5 (the marked train ends in 12: [7|8] does not fit)'); }
{ // the duty passes on: I play a double I cannot cover; the next player must cover it first
  const G = fixed([[[12, 4], [4, 4], [0, 1]], [[4, 6], [12, 7], [2, 2]]], []);
  X.apply(G, { t: 'play', id: T(12, 4), k: 0 }); X.apply(G, { t: 'play', id: T(12, 7), k: 1 });
  X.apply(G, { t: 'play', id: T(4, 4), k: 0 }); ok(G.open === 0 && X.legal(G)[0].t === 'pass', 'M6 cannot cover (boneyard empty): pass');
  X.apply(G, { t: 'pass' }); ok(G.trains[0].mark, 'M6 my marker goes out');
  const L = X.legal(G); ok(L.length === 1 && L[0].id === T(4, 6) && L[0].k === 0, 'M6 the next player must cover the double first'); }
{ // playing on your own train takes your marker off; going out with a double ends the round; scoring
  const G = fixed([[[12, 1], [1, 1]], [[5, 6], [0, 0]]], []);
  X.apply(G, { t: 'play', id: T(12, 1), k: 0 }); X.apply(G, { t: 'pass' }); X.apply(G, { t: 'play', id: T(1, 1), k: 0 });
  ok(G.over && G.res.out === 0 && G.res.pips[1] === 11 && G.res.pips[0] === 0, 'M7 out with a double ends the round; pips (0-0 counts 0)'); }
{ const G = fixed([[[12, 1], [9, 9]], [[12, 2], [8, 8]]], []);
  X.apply(G, { t: 'play', id: T(12, 1), k: 0 }); ok(!G.trains[0].mark, 'M8 own train has no marker');
  X.apply(G, { t: 'play', id: T(12, 2), k: 1 }); X.apply(G, { t: 'pass' }); ok(G.trains[0].mark, 'M8 marker after a pass');
  X.apply(G, { t: 'pass' }); ok(G.over && G.res.blocked, 'M8 everyone passes with an empty boneyard: blocked'); }
{ const M = X.newMatch({ players: 3, length: 'short' }); ok(M.rounds.length === 4, 'M9 shorter sessions');
  for (let r = 0; r < 4; r++) { const G = X.newHand(M, X.rng(r + 9)); while (!G.over) { const L = X.legal(G); X.apply(G, L[0]); } X.settle(M); }
  ok(M.over && M.hist.length === 4 && M.score.every(x => x >= 0), 'M9 the session ends; the lowest total wins (' + M.score + ' → ' + M.winner + ')');
  ok(M.winner < 0 || M.score.every(x => x >= M.score[M.winner]), 'M9 winner has the lowest total'); }
// the long random run: every number of players; tiles kept, no stuck round, legal moves only
{ const R = X.rng(2026), RN = +process.argv[2] || 3000; let stuck = 0, bad = 0, ill = 0; const t0 = Date.now();
  for (let k = 0; k < RN; k++) { const M = X.newMatch({ players: 2 + (k % 7) }); M.ri = (k % 13) - 1; const G = X.newHand(M, R); let g = 0;
    while (!G.over && g++ < 3000) { const L = X.legal(G), m = L[Math.floor(R() * L.length)]; X.apply(G, m);
      if (G.open >= 0 && !X.isDbl(G.trains[G.open].tiles[G.trains[G.open].tiles.length - 1].id)) ill++; }
    if (!G.over) stuck++;
    const tot = G.hands.flat().length + G.bone.length + G.trains.reduce((a, T) => a + T.tiles.length, 0) + 1; if (tot !== 91) bad++;
    const seen = new Set([...G.hands.flat(), ...G.bone, G.engId]); G.trains.forEach(T => T.tiles.forEach(t => seen.add(t.id))); if (seen.size !== 91) bad++; }
  ok(stuck === 0, 'M10 no round stuck (' + stuck + ')'); ok(bad === 0, 'M10 91 tiles kept (' + bad + ')'); ok(ill === 0, 'M10 an open double is always a double (' + ill + ')');
  console.log(`  ${RN} random rounds in ${((Date.now() - t0) / 1000).toFixed(1)}s`); }
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
