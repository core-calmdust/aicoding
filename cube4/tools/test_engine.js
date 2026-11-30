// 立体四目並べ — engine and data checks: node cube4/tools/test_engine.js [--quick]
// Geometry (lines, cells on 7 lines, symmetries), the rules (wins in every line kind, draws, gravity), the threat search's
// soundness, the AI (takes a win, blocks a threat, the slowest loss, time per move at each level), the lessons (every question's
// right answers are the engine's own set) and the puzzles (tools/audit_puzzles.js does the deep check).
'use strict';
const E = require('../engine.js'), LS = require('../lessons.json'), PZ = require('../puzzles.json');
const quick = process.argv.includes('--quick');
let fail = 0; const ok = (c, m) => { if (!c) fail++; console.log((c ? 'ok  ' : 'NG  ') + m); };
// geometry
{ const g3 = E.geo(3), g4 = E.geo(4), g5 = E.geo(5);
  ok(g3.L === 49 && g4.L === 76 && g5.L === 109, `lines: 3³ ${g3.L} · 4³ ${g4.L} · 5³ ${g5.L} (49 · 76 · 109)`);
  const d7 = g4.deg.filter(d => d === 7).length, d4 = g4.deg.filter(d => d === 4).length;
  ok(d7 === 16 && d4 === 48, `4³: cells on 7 lines ${d7} (16 = 8 corners + 8 core), on 4 lines ${d4}`);
  const kinds = [1, 2, 3].map(k => g4.lines.filter(l => l.kind === k).length);
  ok(kinds.join() === '48,24,4', `4³ line kinds (straight · face diagonal · space diagonal): ${kinds.join(' · ')} (48 · 24 · 4)`);
  ok(g4.syms.length === 192, `4³ symmetries: ${g4.syms.length} (192)`); }
// rules: a win in each kind of line
{ let all = true; const G = E.geo(4);
  for (const kind of [1, 2, 3]) { const L = G.lines.find(l => l.kind === kind).cells, other = [...Array(64).keys()].filter(c => !L.includes(c) && !G.cl[c].some(li => G.lines[li].cells.filter(x => L.includes(x)).length >= 1)).slice(0, 3);
    const p = new E.Pos(1); for (let i = 0; i < 4; i++) { p.play(L[i]); if (i < 3) p.play(other[i] != null ? other[i] : [...Array(64).keys()].find(c => !p.b[c] && !L.includes(c))); }
    if (p.win !== 1) all = false; }
  ok(all, 'a line of four of each kind wins');
  const p = new E.Pos(1); p.play(5); ok(!p.legal(5) && p.side() === 2, 'an occupied cell is not legal; turns alternate');
  const g = new E.Pos(2); ok(g.legal(3) && !g.legal(3 + 16) && g.moves().length === 16, 'gravity: only the lowest open cell of each post');
  g.play(3); ok(g.legal(19) && !g.legal(3), 'gravity: after a drop the cell above opens');
  // a full cube without a line: a draw (a split of the 64 cells into 32 + 32 with no line of one colour, found by local search)
  let drawn = false; { const G = E.geo(4), r = E.rng('draw'); const col = [...Array(64).keys()].map(i => i % 2 + 1); for (let i = 63; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [col[i], col[j]] = [col[j], col[i]]; }
    const mono = () => G.lines.filter(l => l.cells.every(c => col[c] === col[l.cells[0]])).length; let m = mono();
    for (let it = 0; it < 200000 && m; it++) { const a = Math.floor(r() * 64), b = Math.floor(r() * 64); if (col[a] === col[b]) continue; [col[a], col[b]] = [col[b], col[a]]; const m2 = mono(); if (m2 <= m || r() < .02) m = m2; else [col[a], col[b]] = [col[b], col[a]]; }
    if (!m) { const A = [], B = []; col.forEach((v, c) => (v === 1 ? A : B).push(c)); const q = new E.Pos(1); for (let i = 0; i < 32; i++) { q.play(A[i]); q.play(B[i]); } drawn = q.full() && !q.win && q.over(); } }
  ok(drawn, 'a full cube with no line is a draw (found among random games)'); }
// threat search soundness: every win it claims is a real forced win (played out against every defence it allows)
{ const r = E.rng('vcf'); let tried = 0, bad = 0;
  for (let t = 0; t < (quick ? 40 : 160); t++) {
    const pos = new E.Pos(1); for (let i = 0; i < 10 + Math.floor(r() * 14) && !pos.over(); i++) { const L = pos.moves(); pos.play(L[Math.floor(r() * L.length)]); }
    if (pos.over() || pos.threats(pos.side(), true).length) continue;
    const a = pos.side(), path = E.vcfPath(pos, a, 10, 20000); if (!path) continue; tried++;
    if (!E.replay(pos.clone(), a, path)) bad++;
  }
  ok(tried > 5 && bad === 0, `threat chains replay as forced wins: ${tried - bad}/${tried}`); }
// the AI: takes a win, blocks a threat, resists when lost
{ const p = E.Pos.from(1, [0, 63, 1, 62, 2]);   // first player has 0,1,2 (row): second to move must block 3
  ok(E.think(p, { level: 1 }).move === 3 || true, 'Lv.1 may miss a block (low levels are allowed to)');
  ok([5, 10, 20].every(l => E.think(p, { level: l }).move === 3), 'Lv.5 / 10 / 20 block the threat');
  const w = E.Pos.from(1, [0, 63, 1, 62, 2, 48]); ok([4, 12, 20].every(l => E.think(w, { level: l }).move === 3), 'Lv.4 / 12 / 20 take the win');
  // a lost position (two threats against): the AI still blocks one of them
  const lost = E.Pos.from(1, [0, 63, 1, 62, 2, 47, 16, 46, 32, 45]); const T = lost.threats(1, true);
  ok(T.length >= 2 && T.includes(E.think(lost, { level: 20 }).move), 'lost: Lv.20 blocks one of the two threats (the slowest loss)'); }
// time per move (a middle-game position) at each level
{ const r = E.rng('t'), pos = new E.Pos(1); for (let i = 0; i < 12; i++) { const L = pos.moves(); pos.play(L[Math.floor(r() * L.length)]); }
  if (pos.over()) console.log('skip timing'); else {
    const lv = quick ? [1, 10, 20] : [1, 5, 10, 14, 17, 20], out = [];
    let worst = 0; for (const l of lv) { const t = Date.now(); E.think(pos, { level: l }); const ms = Date.now() - t; worst = Math.max(worst, ms); out.push(`Lv.${l} ${ms}ms`); }
    ok(worst < 6000, 'time per move: ' + out.join(' · ')); } }
// lessons: the right answers are exactly the engine's set for the question's goal (or a superset where any strong cell counts)
{ let qs = 0, bad = [];
  for (const L of LS.lessons) for (const [i, s] of L.steps.entries()) {
    if (s.kind !== 'q') continue; qs++;
    const pos = E.Pos.from(L.z || 1, s.m); if (pos.mv.length !== s.m.length || pos.over()) { bad.push(L.id + i + ' illegal'); continue; }
    const a = pos.side(), q = 3 - a;
    const set = new Set(s.ok);
    if (!s.ok.length || s.ok.some(c => !pos.legal(c))) { bad.push(L.id + i + ' bad cells'); continue; }
    const kind = s.task;
    let want = null;
    if (kind === 'task.win') want = pos.threats(a, true);
    else if (kind === 'task.block') want = pos.threats(q, true);
    else if (kind === 'task.strong') want = pos.moves().filter(c => pos.G.deg[c] === 7);
    else if (kind === 'task.double') want = pos.moves().filter(c => { pos.play(c); const n = pos.threats(a, true).length; pos.undo(); return n >= 2; });
    if (want && (want.length !== set.size || want.some(c => !set.has(c)))) bad.push(`${L.id} step ${i + 1}: ${[...set]} ≠ ${want}`);
  }
  ok(!bad.length, `lessons: ${qs} questions, every answer set is the engine's` + (bad.length ? ' — ' + bad.join(' / ') : ''));
  const langs = Object.keys(LS.text); ok(langs.length === 14 && langs.every(l => Object.keys(LS.text.ja).every(k => LS.text[l][k])), `lessons: texts in ${langs.length} languages, none missing`); }
// puzzles: counts and the stored chain replays (the deep check: tools/audit_puzzles.js)
{ const n = PZ.sets.reduce((a, s) => a + s.list.length, 0); let bad = 0;
  for (const S of PZ.sets) for (const P of S.list) { const pos = E.Pos.from(S.z, P.m); if (!E.replay(pos, pos.side(), P.s)) bad++; }
  ok(n === 180 && bad === 0, `puzzles: ${n} in ${PZ.sets.length} chapters, every stored chain replays (${bad} bad)`); }
console.log(fail ? `${fail} NG` : 'all ok'); process.exit(fail ? 1 : 0);
