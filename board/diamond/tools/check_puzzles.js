// Verify every puzzle and store its solution line: node diamond/tools/check_puzzles.js [--write]
//   · par n = the exact minimum (breadth-first over the positions of your marbles; grey marbles never move)
//   · reach / all: the greedy line (always the move that climbs most) does not make it within the par
//   · chain: the ★ hole is reached only by a chain of 2+ hops
//   · with --write: each puzzle gets s = "f.t f.t …" (one shortest line — the answer the portal replays)
const E = require('../engine.js'), fs = require('fs'), F = __dirname + '/../puzzles.json';
const D = JSON.parse(fs.readFileSync(F, 'utf8')), R = E.ROWS[3];
const st = P => { const s = E.newGame('std', 2); s.b.fill(0); s.o.cap = 0; for (let i = 0; i < E.N; i++) s.b[i] = P.b[i] === 'a' ? 1 : P.b[i] === 'x' ? 2 : 0; return s; };
function greedy(s0, tgt, maxD) { const s = E.clone(s0), T = new Set(tgt); for (let d = 1; d <= maxD; d++) { const ms = E.moves(s, 0); let b = null, bv = -1e9; for (const m of ms) { const v = R[m.f] - R[m.t]; if (v > bv) { bv = v; b = m; } } if (!b) return 99; s.b[b.t] = s.b[b.f]; s.b[b.f] = 0; let ok = true; for (let i = 0; i < E.N; i++) if (s.b[i] === 1 && !T.has(i)) ok = false; if (ok) return d; } return 99; }
let bad = 0, n = 0; const by = {};
for (const T of D.themes) { by[T.id] = 0; for (const P of T.list) {
  n++; by[T.id]++; const s = st(P), r = E.solveExact(s, 0, P.t, P.n + 1, 2000000);
  if (r.n !== P.n) { bad++; console.log('par', T.id, P.n, '≠', r.n); continue; }
  if (T.id !== 'chain' && greedy(s, P.t, P.n + 6) <= P.n) { bad++; console.log('greedy solves', T.id); }
  if (T.id === 'chain' && !(r.line[0].j && r.line[0].path.length >= 3)) { bad++; console.log('chain too short'); }
  P.s = r.line.map(m => m.f + '.' + m.t).join(' ');
} }
console.log(JSON.stringify({ puzzles: n, by, bad }));
if (process.argv.includes('--write') && !bad) fs.writeFileSync(F, JSON.stringify(D));
process.exit(bad ? 1 : 0);
