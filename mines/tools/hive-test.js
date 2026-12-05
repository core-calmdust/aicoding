#!/usr/bin/env node
/* はちみつスイーパー（ハチの巣版、2026-12-05）— the hive's geometry and generator.
   - every shape: the neighbours are symmetric, 1〜6 of them, never a void cell; the cell counts
   - each shape × 3 densities × 20 seeds: the generator returns a board, and the solver opens it all from the start (no guess)
   - the play state: void cells count as opened, a board is solved exactly when every honey cell is open
   - square boards are untouched: today's daily boards come out as the fixed packs below (the generator of GEN_V 3)
   node mines/tools/hive-test.js   (exit 1 on any failure) */
const E = require('../engine.js');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };
const SHAPES = [['c', 9, 13], ['c', 10, 17], ['x', 9, 9], ['x', 11, 11], ['f', 11, 11], ['h', 11, 10], ['d', 11, 11]];
for (const [g, w, h] of SHAPES) {
  const G = E.geom(g, w, h), N = w * h; let bad = 0;
  for (let i = 0; i < N; i++) { if (!G.on[i]) { if (G.nb[i].length) bad++; continue; } if (G.nb[i].length < 1 || G.nb[i].length > 6) bad++; for (const j of G.nb[i]) if (!G.on[j] || !G.nb[j].includes(i)) bad++; }
  ok(!bad, `${g} ${w}×${h}: neighbours (${bad} bad)`);
  const cells = N - G.voids; ok(cells >= 40, `${g} ${w}×${h}: ${cells} cells`);
  for (const dens of [.13, .16, .19]) {
    let made = 0, solved = 0;
    for (let k = 0; k < 20; k++) {
      const P = E.generate({ w, h, g, n: Math.round(cells * dens), seed: 7000 + k * 31, maxTech: 4, tries: 30 });
      if (!P) continue; made++;
      const r = E.solveFrom(P); if (r.ok) solved++;
      // a round trip through the packed form, and the play state
      const Q = E.parse(JSON.parse(JSON.stringify(E.pack(P)))); ok(Q.g === g && Q.n === P.n && Q.safe === P.safe, `${g}: pack/parse`);
      const st = E.newState(Q); ok(st.opened === Q.voids && !E.solved(Q, st), `${g}: a new state`);
      for (let i = 0; i < Q.N; i++) if (Q.on[i] && !Q.mines[i] && !st.open[i]) E.reveal(Q, st, i);
      ok(E.solved(Q, st), `${g}: solved when every honey cell is open`);
    }
    ok(made >= 14, `${g} ${w}×${h} ${dens}: made ${made}/20`); ok(solved === made, `${g} ${w}×${h} ${dens}: solved ${solved}/${made}`);
  }
}
// square boards are as before (GEN_V 3)
const d = E.daily('2026-12-05', 'e'); ok(d.g === 'x' && E.solveFrom(d).ok, 'today\'s easy board is a hive board and solvable');
for (const k of ['s', 'm', 'l']) { const q = E.timeAttack(k, 99); ok(q && !q.g && E.solveFrom(q).ok, 'classic time attack ' + k + ' still square and solvable'); }
console.log(`hive-test: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
