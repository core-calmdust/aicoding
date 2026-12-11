/* さんすうクロス — generator test (v3 2026-12-01, the strict uniqueness rule)
   node tools/mathcross-gentest.js [count per level, default 1000]
   For each level, puzzles are generated on every shape of its pool, then measured:
     · uniqueness (strict): answers are judged over every whole number 0 or more, with no upper limit and no help from the tiles.
         chain — every blank is the last unknown of some equation at some point of the chain (no unknown keeps a degree of freedom)
         brute — answers counted with every blank in 0..(4 × the level's largest number): plain enumeration in a fixed order for
                 puzzles with 9 blanks or fewer, forced cells first for the others. Must be exactly 1.
     · shape of the reasoning: rounds of the chain (waves), equations open at the start, kinds of steps (calcAdd calcMul backAdd
       backMul cross order), share of puzzles that need two or more kinds of inverse steps
     · target rate (meta.ok) and generation time
   Exit 1 if any puzzle is not unique or a level's target rate is below 95 %. */
const E = require('../puzzle/mathcross/engine.js'), POOL = require('../puzzle/mathcross/pools.js');
const N = +(process.argv[2] || 1000);
const pct = (a, b) => (100 * a / b).toFixed(1) + '%';
const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
let bad = 0;
for (const diff of (process.env.LEVELS || 'easy,normal,hard,order,expert').split(',')) {
  const shapes = POOL.SHAPES[diff], D = E.DIFF[diff];
  let ok = 0, free = 0, multi = 0, strictN = 0;
  const ms = [], waves = [], starts = [], vari = [], kinds = {}, blanks = [], width = [], pairs = []; let proofBad = 0;
  for (let i = 0; i < N; i++) {
    const P = E.generate({ diff, shape: shapes[i % shapes.length], seed: 'gt3:' + diff + ':' + i });
    ms.push(P.meta.ms); if (P.meta.ok) ok++;
    if (E.freeCells(P).length) { free++; bad++; console.log('FREE', diff, i); }
    const strict = P.meta.blanks <= 9; if (strict) strictN++;
    const c = E.countBrute(P, D.max * 4, strict, 5e6); if (c !== 1) { multi++; bad++; console.log('BRUTE', c, diff, i); }
    if (E.proveAll(P, D.max * 4)) { proofBad++; bad++; console.log('STEP', diff, i); }
    waves.push(P.meta.waves); starts.push(P.meta.starts); width.push(P.meta.width); pairs.push(P.meta.pairs || 0); vari.push(P.meta.variety); blanks.push(P.meta.blanks / P.meta.nodes);
    (P.meta.kinds || '').split(' ').filter(Boolean).forEach(k => kinds[k] = (kinds[k] || 0) + 1);
  }
  console.log(`\n[${diff}] ${N} puzzles  target met ${pct(ok, N)}`);
  console.log(`  strict uniqueness: free unknowns ${free}, chain steps not proved one-to-one ${proofBad}, more than one answer ${multi}  (fixed-order enumeration on ${strictN}, the rest forced-first; range 0..${D.max * 4})`);
  console.log(`  chain rounds: median ${q(waves, .5)} p10 ${q(waves, .1)} p90 ${q(waves, .9)}   open at start: median ${q(starts, .5)} p90 ${q(starts, .9)}   equations open per round: median ${q(width, .5).toFixed(2)}   blank share: median ${q(blanks, .5).toFixed(2)}`);
  console.log(`  kinds per puzzle (of 6): median ${q(vari, .5)} p10 ${q(vari, .1)}   puzzles using each: ${Object.keys(kinds).sort().map(k => k + ' ' + pct(kinds[k], N)).join(', ')}`);
  console.log(`  two-equation (pair) steps: at least one in ${pct(pairs.filter(x => x >= 1).length, N)}, median ${q(pairs, .5)}`);
  console.log(`  time ms: median ${q(ms, .5)}  p90 ${q(ms, .9)}  max ${Math.max(...ms)}`);
  if (ok / N < .95) { bad++; console.log('  !! target rate below 95%'); }
}
process.exit(bad ? 1 : 0);
