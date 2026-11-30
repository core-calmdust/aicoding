// Rules unit tests: node diamond/tools/test_engine.js  (exit 1 on any failure)
const E = require('../engine.js');
let fail = 0, pass = 0;
const ok = (c, msg) => { if (c) pass++; else { fail++; console.log('FAIL', msg); } };
const at = (x, z) => E.CELLS.findIndex(c => c.x === x && c.z === z);
const blank = (rule = 'std', n = 2) => { const s = E.newGame(rule, n); s.b.fill(0); s.o.cap = 0; return s; };

// 1 geometry
ok(E.N === 121, '121 holes');
for (let k = 0; k < 6; k++) { ok(E.CAMP10[k].length === 10, 'point ' + k + ' has 10'); ok(E.CAMP15[k].length === 15, 'big camp ' + k + ' has 15'); }
ok(E.CELLS.filter(c => c.pt === -1).length === 61, 'hexagon 61');
ok(E.opp(0) === 3 && E.opp(4) === 1, 'opposite points');
// neighbours are symmetric, 6 at most
let sym = true; for (let i = 0; i < E.N; i++) for (let d = 0; d < 6; d++) { const j = E.NB[i * 6 + d]; if (j >= 0 && E.NB[j * 6 + (d ^ 1)] !== i) sym = false; } ok(sym, 'neighbour symmetry');
ok(E.NB.slice(at(0, 0) * 6, at(0, 0) * 6 + 6).every(v => v >= 0), 'centre has 6 neighbours');

// 2 setups (Wikipedia: 2 opposite; 3 every other point; 4 = 6 minus two opposite points; 6 all)
for (const [n, pts] of [[2, [0, 3]], [3, [0, 2, 4]], [4, [0, 1, 3, 4]], [6, [0, 1, 2, 3, 4, 5]]]) { const s = E.newGame('std', n); ok(JSON.stringify(s.pts) === JSON.stringify(pts), n + ' players seats'); ok(s.b.filter(v => v).length === 10 * n, n + ' players × 10'); }
{ const s = E.newGame('p15', 2); ok(s.b.filter(v => v).length === 30, '15 each'); }
{ const s = E.newGame('jp', 3); ok(s.b.filter(v => v).length === 45, 'jp 3×15'); ok(s.b.filter(v => v & 16).length === 3, 'one king each'); ok(s.pts.every((k, si) => E.isKing(s.b[E.APEX[k]])), 'king on the apex'); }
ok(E.newGame('std', 5).n === 2, 'five players impossible → default');

// 3 steps and hops
{ const s = blank(); const c = at(0, 0); s.b[c] = 1; const ms = E.moves(s); ok(ms.length === 6 && ms.every(m => !m.j), 'lone marble: 6 steps'); }
{ const s = blank(); s.b[at(0, 2)] = 1; s.b[at(0, 1)] = 2; const ms = E.moves(s).filter(m => m.f === at(0, 2)); ok(ms.some(m => m.j && m.t === at(0, 0)), 'hop over a neighbour (any colour)'); ok(!ms.some(m => m.t === at(0, -1)), 'no hop over a gap'); }
{ const s = blank(); s.b[at(0, 4)] = 1; [[0, 3], [0, 1], [0, -1], [0, -3]].forEach(([x, z]) => s.b[at(x, z)] = 2); const ms = E.moves(s).filter(m => m.f === at(0, 4));
  ok(ms.some(m => m.t === at(0, -4) && m.path.length === 5), 'chain of 4 hops'); ok(ms.some(m => m.t === at(0, 0)), 'may stop part-way'); ok(ms.every(m => new Set(m.path).size === m.path.length), 'no hole landed twice'); }
{ const s = blank(); s.b[at(0, 2)] = 1; s.b[at(0, 1)] = 2; s.b[at(0, 0)] = 2; ok(!E.moves(s).some(m => m.f === at(0, 2) && m.j), 'cannot hop two in a row (standard)'); }
// no step after a hop in one move: every hop move has j and all its segments are length 2
{ const s = E.newGame('std', 2); let okj = true; E.moves(s).forEach(m => { if (m.j) for (let k = 1; k < m.path.length; k++) { const a = E.CELLS[m.path[k - 1]], b = E.CELLS[m.path[k]]; if (Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z), Math.abs(a.y - b.y)) !== 2) okj = false; } }); ok(okj, 'hops are 2 apart (no step mixed in)'); }

// 4 winning and anti-blocking
{ const s = blank(); const G = E.CAMP10[3]; G.forEach(i => s.b[i] = 1); s.turn = 0; ok(E.finished(s, 0), 'full goal finishes'); }
{ const s = blank(); const G = E.CAMP10[3].slice(); const parked = G.shift(); s.b[parked] = 2; G.forEach(i => s.b[i] = 1); ok(E.finished(s, 0), "fill rule: an opponent marble parked at home counts"); s.o.spoil = 'none'; ok(!E.finished(s, 0), 'spoil none: must be all own'); }
{ const s = blank(); E.CAMP10[3].forEach(i => s.b[i] = 2); ok(!E.finished(s, 0), 'fill rule needs at least one own marble'); }
{ const s = blank(); s.o.spoil = 'swap'; const G = E.CAMP10[3]; const tip = E.APEX[3]; s.b[tip] = 2; const nb = E.NB.slice(tip * 6, tip * 6 + 6).find(j => j >= 0); s.b[nb] = 1; ok(E.moves(s).some(m => m.sw && m.f === nb && m.t === tip), 'swap with a parked marble'); }
{ const s = blank(); s.o.lock = 1; const g = E.CAMP10[3].find(i => E.ROWS[3][i] === 3); s.b[g] = 1; ok(E.moves(s).filter(m => m.f === g).every(m => E.CAMP10[3].includes(m.t)), 'lock: stays in the goal'); }
{ const s = E.newGame('std', 2); s.o.cap = 2; for (let k = 0; k < 4; k++) E.apply(s, E.moves(s)[0]); ok(s.done && s.done.why === 'cap', 'move cap ends the game'); }

// 5 Japanese king
{ const s = blank('jp', 2); s.b[at(-3, 3)] = 1 + 16; [[-2, 2], [-1, 1], [0, 0]].forEach(([x, z]) => s.b[at(x, z)] = 2); const ms = E.moves(s).filter(m => m.f === at(-3, 3)); ok(ms.some(m => m.t === at(1, -1)), 'king hops a whole line'); }
{ const s = blank('jp', 2); s.b[at(0, 2)] = 1; s.b[at(0, 1)] = 2 + 16; ok(!E.moves(s).some(m => m.f === at(0, 2) && m.j), 'nobody hops a king'); }
{ const s = blank('jp', 2); s.b[at(0, 2)] = 1 + 16; s.b[at(0, 1)] = 2; s.b[at(0, 0)] = 2 + 16; ok(!E.moves(s).some(m => m.f === at(0, 2) && m.t === at(0, -1)), 'a king never hops the other king'); }
{ const s = E.newGame('jp', 3); const ms = E.moves(s); ok(ms.every(m => !s.ban[0][m.t]), 'jp: no entering other points'); let through = true; ms.forEach(m => m.path.forEach(c => { if (s.ban[0][c]) through = false; })); ok(through, 'jp: not even passing through'); }

// 6 super jump
{ const s = blank('super', 2); s.b[at(0, 4)] = 1; s.b[at(0, 1)] = 2; const ms = E.moves(s).filter(m => m.f === at(0, 4)); ok(ms.some(m => m.t === at(0, -2) && m.j), 'super jump: symmetric far hop'); }
{ const s = blank('super', 2); s.b[at(0, 4)] = 1; s.b[at(0, 2)] = 2; s.b[at(0, 1)] = 2; ok(!E.moves(s).some(m => m.f === at(0, 4) && m.t === at(0, -2)), 'super jump: not over two'); }

// 7 AI basics: always a legal move, a full game terminates
for (const [r, n] of [['std', 2], ['std', 3], ['std', 6], ['jp', 3], ['p15', 2], ['super', 2]]) {
  const s = E.newGame(r, n); let k = 0; while (!s.done && k < 1500) { const t = E.think(s, 5); if (!t) { s.turn = (s.turn + 1) % s.n; k++; continue; } ok(E.moves(s).some(m => m.f === t.m.f && m.t === t.m.t), 'legal ai move ' + r + n); E.apply(s, t.m); k++; if (fail > 20) break; }
  ok(!!s.done, `${r} ${n}p game ends (${k} plies, ${s.done && s.done.why})`);
}
// 8 race solver: exact on a tiny race
{ const s = blank(); const G = E.CAMP10[3].slice().sort((a, b) => E.ROWS[3][a] - E.ROWS[3][b]); G.slice(0, 9).forEach(i => s.b[i] = 1); const h = G[9], out = E.RAY[h].map(r => r[0]).filter(c => c >= 0 && !G.includes(c))[0]; s.b[out] = 1; const r = E.solveRace(s, 0); ok(r.n === 1, 'race solver: 1 move to finish'); }
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
