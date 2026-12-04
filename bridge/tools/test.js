// rules tests: node bridge/tools/test.js [games]   (claude/bridge-quality.md A1–A8)
const BR = require('../engine.js'), BS = require('../bidsys.js'), AI = require('../ai.js');
let ok = 0, bad = 0;
const eq = (name, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { bad++; console.log('FAIL', name, 'got', JSON.stringify(a), 'want', JSON.stringify(b)); } };
const P = BR.parseCall;
// A1 scoring (Laws of Duplicate Bridge 2017, Law 77)
const sc = (c, tricks, vul) => { const ct = { level: +c[0], strain: 'CDHSN'.indexOf(c[1]), dbl: c.endsWith('XX') ? 2 : c.endsWith('X') ? 1 : 0 }; return BR.scoreParts(ct, tricks, vul).total; };
eq('4S= nv', sc('4S', 10, false), 420); eq('4S= v', sc('4S', 10, true), 620); eq('3N= nv', sc('3N', 9, false), 400); eq('3N= v', sc('3N', 9, true), 600);
eq('1N+1', sc('1N', 8, false), 120); eq('2HX=', sc('2HX', 8, false), 470); eq('6S= nv', sc('6S', 12, false), 980); eq('6S= v', sc('6S', 12, true), 1430);
eq('7N= v', sc('7N', 13, true), 2220); eq('4H-1 nv', sc('4H', 9, false), -50); eq('4H-1 v', sc('4H', 9, true), -100);
eq('3NX-3 nv', sc('3NX', 6, false), -500); eq('3NX-3 v', sc('3NX', 6, true), -800); eq('4SX-4 nv', sc('4SX', 6, false), -800);
eq('1CXX=', sc('1CXX', 7, false), 230); eq('2CX+1', sc('2CX', 9, false), 280); eq('5D= nv', sc('5D', 11, false), 400); eq('2S+2', sc('2S', 10, false), 170);
eq('7SXX-1 v', sc('7SXX', 12, true), -400); eq('1NXX-2 nv', sc('1NXX', 5, false), -600);
// A2 IMPs
eq('imp 10', BR.imps(10), 0); eq('imp 20', BR.imps(20), 1); eq('imp 420', BR.imps(420), 9); eq('imp 430', BR.imps(430), 10); eq('imp -1000', BR.imps(-1000), -14); eq('imp 4000', BR.imps(4000), 24);
// A3 the auction: legal calls, end, declarer
{
  const S = BR.newBoard([[], [], [], []], 2, [false, false], 1);
  eq('first legal', BR.legalCalls(S, 2).slice(0, 3), [0, 3, 4]);
  BR.call(S, 2, P('1H')); eq('no XX yet', BR.legalCalls(S, 3).includes(2), false); eq('X ok', BR.legalCalls(S, 3).includes(1), true);
  BR.call(S, 3, P('X')); eq('XX ok', BR.legalCalls(S, 0).includes(2), true); eq('partner cannot X', BR.legalCalls(S, 0).includes(1), false);
  BR.call(S, 0, P('2H')); BR.call(S, 1, P('P')); BR.call(S, 2, P('4H')); BR.call(S, 3, P('P')); BR.call(S, 0, P('P'));
  eq('not over', S.phase, 'auction'); BR.call(S, 1, P('P'));
  eq('contract', [S.contract.level, S.contract.strain, S.contract.decl, S.contract.dbl], [4, 2, 2, 0]); eq('leader', S.turn, 3);
  let threw = false; try { const T = BR.newBoard([[], [], [], []], 0, [false, false], 1); BR.call(T, 0, P('2C')); BR.call(T, 1, P('1S')); } catch (e) { threw = true; } eq('lower bid refused', threw, true);
  const Q = BR.newBoard([[], [], [], []], 0, [false, false], 1); for (let i = 0; i < 4; i++) BR.call(Q, Q.turn, 0); eq('passout', Q.phase, 'end');
  const D = BR.newBoard([[], [], [], []], 0, [false, false], 1); ['1S', 'X', 'XX', 'P', 'P', 'P'].forEach(c => BR.call(D, D.turn, P(c))); eq('redoubled', D.contract.dbl, 2);
  const E = BR.newBoard([[], [], [], []], 0, [false, false], 1); ['1H', 'P', '1S', 'P', '2H', 'P', '4H', 'P', 'P', 'P'].forEach(c => BR.call(E, E.turn, P(c))); eq('declarer first to name', E.contract.decl, 0);
}
// A4 play: follow suit, winners, trumps
eq('win nt', BR.winnerOf([{ s: 0, c: BR.C('5C') }, { s: 1, c: BR.C('AD') }, { s: 2, c: BR.C('KC') }, { s: 3, c: BR.C('2C') }], -1), 2);
eq('win ruff', BR.winnerOf([{ s: 0, c: BR.C('AH') }, { s: 1, c: BR.C('2S') }, { s: 2, c: BR.C('KH') }, { s: 3, c: BR.C('3S') }], 3), 3);
// A5 vulnerability: duplicate board 1–16, Chicago
eq('board 1', [BR.boardDealer(1), BR.boardVul(1)], [2, [false, false]]); eq('board 2', [BR.boardDealer(2), BR.boardVul(2)], [3, [true, false]]);
eq('board 4', BR.boardVul(4), [true, true]); eq('board 7', BR.boardVul(7), [true, true]); eq('board 16', [BR.boardDealer(16), BR.boardVul(16)], [1, [false, true]]);
{ const G = BR.newGame({ mode: 'chicago' }); eq('chicago 1', BR.dealInfo(G, 1).vul, [false, false]); eq('chicago 2', BR.dealInfo(G, 2), { dealer: 3, vul: [false, true] }); eq('chicago 4', BR.dealInfo(G, 4).vul, [true, true]); }
// A6 rubber: two games, bonus 700 / 500, honours
{
  const G = BR.newGame({ mode: 'rubber' });
  const fake = (ct, won) => { const S = BR.newBoard([[], [], [], []].map((_, s) => BR.CS(['AS KS QS JS 10S 2H 3H 4H 5H 6H 7H 8H 9H', '2C 3C 4C 5C 6C 7C 8C 9C 10C JC QC KC AC', '2D 3D 4D 5D 6D 7D 8D 9D 10D JD QD KD AD', '2S 3S 4S 5S 6S 7S 8S 9S 10H JH QH KH AH'][s])), 0, [G.games[0] > 0, G.games[1] > 0], G.no + 1); G.no++; S.contract = ct; S.won = won; S.phase = 'end'; return BR.finishBoard(G, S); };
  const r1 = fake({ level: 4, strain: 3, dbl: 0, decl: 0 }, [10, 3]); eq('honours 150', r1.honors && r1.honors.pts, 150); eq('game 1', G.games, [1, 0]);
  fake({ level: 3, strain: 4, dbl: 0, decl: 0 }, [9, 4]); eq('rubber over', G.over, true); eq('rubber bonus', G.hist[1].rubber, { w: 0, bonus: 700 });
}
// A7 random games: the system's calls are always legal, the play always legal, 13 tricks, scores add up
const games = +process.argv[2] || 40, rng = BR.rng32(3);
let boards = 0;
for (let g = 0; g < games; g++) {
  const G = BR.newGame({ mode: ['rubber', 'chicago', 'dup'][g % 3], boards: 4 });
  let guard = 0;
  while (!G.over && guard++ < 30) {
    const S = BR.deal(G, rng); boards++;
    while (S.phase === 'auction') { const c = BS.choose(S, S.turn, 1 + (g % 20), rng).c; if (!BR.legalCalls(S, S.turn).includes(c)) { bad++; console.log('illegal call'); break; } BR.call(S, S.turn, c); }
    while (S.phase === 'play') { const c = AI.decide(S, S.turn, 1 + (g % 7), rng); if (!BR.legal(S, S.turn).includes(c)) { bad++; console.log('illegal card'); break; } BR.play(S, S.turn, c); }
    if (S.contract && S.won[0] + S.won[1] !== 13) { bad++; console.log('tricks'); }
    BR.finishBoard(G, S, G.R.mode === 'dup' ? { ns: 0 } : null);
  }
  if (!G.over) { bad++; console.log('game did not end', G.R.mode); }
}
console.log(`${ok} checks ok, ${bad} failed; ${games} games / ${boards} boards played out`);
process.exit(bad ? 1 : 0);
