/* はちみつスイーパー 変わり種 — the boards of the variant sets (mines/variants.json). The rules are the ones that passed
   tools/var-eval.js (score ≥ 70: far 遠見の花 · line 光の道; prank いたずら数字 passed too but was taken out 2026-12-08: a number that may be one off can't be read in a straight line), each with its best setting there.
   A set is 30 boards in three sizes (10 each, small → large). Each size: a pool five times as big (claude/puzzle-fun-score.md: 3× or more);
   the first size takes boards spread from the gentlest to the middle of its pool (all use the rule three times or more: they teach it), the others the boards with the
   most "I see!" moments (the rule and two clues or more), and each size is ordered easy → hard. Every board is solved by
   variant.js's solver from its start, without a guess. node mines/tools/gen-variants.js */
'use strict';
const path = require('path'), fs = require('fs');
const E = require('../engine.js'), V = require('../variant.js');
const SETS = [
  { k: 'far', o: { rate: .22 }, dens: 1 },
  { k: 'line', o: { rate: .28 }, dens: 1.25 },
  // second round (2026-12-08): ring ドーナツ 85 · axis てんびん 80 · star ほしの目 79 (wall 66 · pot 60 · fan 56 · rows 44 did not pass)
  { k: 'ring', o: { rate: .22 }, dens: 1 },
  { k: 'axis', o: { rate: .28 }, dens: 1.25 },
  // third round (2026-12-08, ユーザーが選んだ案): つながり／ばらばら — a number still counts its six cells; a mark adds how its bees sit.
  // The marks are put where they are the key (variant.js o.place), plus a few more; denser boards for the later sizes.
  // (star ほし 79 was taken out: a number that counts 26 cells on average is too much to trace)
  { k: 'shape', o: { rate: .25, place: 1 }, dens: [1.5, 1.75, 2], minSp: 2 },
];
const SIZES = [{ w: 8, h: 11, n: 13 }, { w: 9, h: 13, n: 20 }, { w: 10, h: 15, n: 28 }];
const PER = 10, POOL = 5;
const out = { v: 1, sets: [] };
for (const S of SETS) {
  const list = [];
  SIZES.forEach((Z, zi) => {
    const pool = [];
    for (let k = 0; pool.length < PER * POOL && k < PER * POOL * 6; k++) {
      const P = V.generate(Object.assign({ v: S.k, g: 'c', seed: E.hash('mines-var:1:' + S.k + ':' + zi + ':' + k), tries: 8, maxTech: 4, keys: !!S.o.place }, Z, S.o, { n: Math.round(Z.n * (Array.isArray(S.dens) ? S.dens[zi] : S.dens)) }));
      if (!P) continue;
      const r = P.r, aha = r.steps.filter(s => (s.sp && s.tech >= 2) || s.key).length,   // (shape marks: the moments the mark is the key)
        hard = r.steps.filter(s => s.tech >= 2).length;
      if (r.sp < (S.minSp || 3)) continue;
      pool.push({ P, r, aha, D: E.metrics(P, r).D, fun: aha * 3 + r.sp / Math.max(1, r.steps.length) * 10 + hard });
    }
    // the first size: boards spread evenly from the gentlest to the middle of the pool (a ramp into the rule, not ten of the easiest)
    const pick = (zi === 0 ? (A => Array.from({ length: PER }, (_, q) => A[Math.round(q * (A.length * .6 - 1) / (PER - 1))]))(pool.sort((a, b) => a.D - b.D)) : pool.sort((a, b) => b.fun - a.fun).slice(0, PER)).sort((a, b) => a.D - b.D);
    if (pick.length < PER) throw new Error('not enough boards ' + S.k + ' ' + zi + ': ' + pick.length);
    pick.forEach(x => { const P = x.P; P.d = x.D; P.tm = Math.round(E.parTime(P, x.r) / 100); P.id = 'v:' + S.k + ':' + (list.length + 1); const J = V.pack(P); delete J.c; J.c = x.r.clicks; list.push(J); });
    console.log(S.k, Z.w + 'x' + Z.h, 'pool', pool.length, 'D', pick.map(x => x.D).join(' '), 'aha', pick.map(x => x.aha).join(' '));
  });
  // every board again from its packed form: solvable without a guess, the same rule steps
  list.forEach(J => { const P = V.parse(J), r = V.solveFrom(P); if (!r.ok) throw new Error('unsolvable ' + J.id); });
  out.sets.push({ k: S.k, s: list });
}
fs.writeFileSync(path.join(__dirname, '..', 'variants.json'), JSON.stringify(out) + '\n');
console.log('variants.json', out.sets.map(S => S.k + ' ' + S.s.length).join(', '), fs.statSync(path.join(__dirname, '..', 'variants.json')).size, 'bytes');
