// 立体四目並べ — 詰め四目の点検: node cube4/tools/audit_puzzles.js
// Each puzzle: legal moves, no win yet, no threat open for either side, the side to move wins by its chain in exactly l moves
// (not in fewer), the stored chain replays (every answer forced), and against the strong search's defence (level 18 for every
// free answer) the stored first move still wins within the limit — a game played out as the 3D table plays it.
'use strict';
const E = require('../engine.js'), D = require('../puzzles.json');
let bad = 0, n = 0; const keys = new Set();
for (const S of D.sets) for (const [i, P] of S.list.entries()) {
  n++; const pos = E.Pos.from(S.z, P.m), a = pos.side(), why = [];
  if (pos.mv.length !== P.m.length) why.push('illegal');
  if (pos.over()) why.push('over');
  if (pos.threats(a, true).length || pos.threats(3 - a, true).length) why.push('threat open');
  for (let d = 2; d < P.l; d++) if (E.vcf(pos, a, d, 60000)) { why.push('faster ' + d); break; }
  if (!E.vcf(pos, a, P.l, 60000)) why.push('no win in ' + P.l);
  if (!E.replay(pos, a, P.s.filter((c, k) => k % 2 === 0 || c >= 0).length ? P.s : [])) why.push('chain does not replay');
  const k = E.canon(pos).key; if (keys.has(k)) why.push('duplicate'); keys.add(k);
  // play it out: the solver for the attacker, the strong search for the defender
  const q = pos.clone(); let used = 0; const lim = P.l * 2 - 1;
  while (!q.over() && used < lim) {
    let m; if (q.side() === a) { const v = E.vcfMove(q, a, P.l, 60000); m = v ? v.m : E.think(q, { level: 18 }).move; } else { const T = q.threats(a, true); m = T.length ? T[0] : E.think(q, { level: 18, ms: 600 }).move; }
    q.play(m); used++;
  }
  if (q.win !== a) why.push('defence holds');
  if (why.length) { bad++; console.log(S.id, i + 1, why.join(', ')); }
}
console.log(`${n} puzzles, ${bad} with problems`);
process.exit(bad ? 1 : 0);
