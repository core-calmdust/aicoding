/* さんすうクロス — generator test (2026-12-01)
   node tools/mathcross-gentest.js [count per difficulty, default 1000] [--brute]
   For each difficulty: generate puzzles on every shape of its pool (and random shapes), then measure
     · success: the generator met the difficulty's target (meta.ok)
     · uniqueness: the logical solver solves the givens alone (sound deductions ⇒ one answer); with --brute also a
       brute-force count of answers with every blank in 1..cap (must be exactly 1)
     · no guessing: the solver uses no trial — solved = solvable by reasoning
     · reasoning depth: the deepest step (equations in the smallest group that pins a cell) and how many steps needed ≥ 2
     · time per puzzle (ms)
   Exit code 1 when any puzzle has 0 or 2+ answers, or a difficulty misses its targets. */
const E = require('../mathcross/engine.js');
const N = +(process.argv[2] || 1000), BRUTE = process.argv.includes('--brute');
const POOL = require('../mathcross/pools.js');
let bad = 0;
const pct = (a, b) => (100 * a / b).toFixed(1) + '%';
const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
for (const diff of ['easy', 'normal', 'hard', 'order', 'expert']) {
  const D = E.DIFF[diff], shapes = POOL.SHAPES[diff];
  let ok = 0, uniq = 0, multi = 0, fail = 0, brute = 0;
  const ms = [], depth = {}, stuck = [], blanks = [], work = [];
  for (let i = 0; i < N; i++) {
    const shape = shapes[i % shapes.length];
    const P = E.generate({ diff, shape, seed: 'gt:' + diff + ':' + i });
    if (!P) { fail++; continue; }
    ms.push(P.meta.ms);
    if (P.meta.ok) ok++;
    // the givens alone, solved again from scratch by the logical solver
    const s = E.solve(E.model(P), P.ops, P.given, {});
    const same = s.solved && s.val.every((x, v) => x === P.ans[v]);
    if (same) uniq++; else { multi++; bad++; console.log('NOT UNIQUE / NOT SOLVED', diff, i, P.meta); }
    if (BRUTE && P.meta.blanks <= 14) { brute++; const c = E.countBrute(P, Math.round(D.max * 1.5)); if (c !== 1) { bad++; console.log('BRUTE', c, diff, i); } }
    depth[P.meta.depth] = (depth[P.meta.depth] || 0) + 1; stuck.push(P.meta.stuck); work.push(P.meta.work); blanks.push(P.meta.blanks / P.meta.nodes);
  }
  const n = N - fail;
  console.log(`\n[${diff}] ${N} puzzles  target met ${pct(ok, n)}  generation failed ${fail}`);
  console.log(`  unique (solved by reasoning alone): ${uniq}/${n}${BRUTE ? `  brute-force checked: ${brute}` : ''}`);
  console.log(`  deepest step (equations): ${Object.keys(depth).sort((a, b) => a - b).map(k => k + ':' + depth[k]).join('  ')}`);
  console.log(`  steps needing ≥2 equations: median ${q(stuck, .5)}  p90 ${q(stuck, .9)}   reasoning work (sum of depths): median ${q(work, .5)} p10 ${q(work, .1)} p90 ${q(work, .9)}   blank share: median ${q(blanks, .5).toFixed(2)}`);
  console.log(`  time ms: median ${q(ms, .5)}  p90 ${q(ms, .9)}  max ${Math.max(...ms)}`);
  if (ok / n < .9) { bad++; console.log('  !! target rate below 90%'); }
}
process.exit(bad ? 1 : 0);
