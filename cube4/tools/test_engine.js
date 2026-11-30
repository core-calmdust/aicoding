// 立体四目並べ — engine and data checks: node cube4/tools/test_engine.js [--quick]
// Geometry (76 lines by kind, the cells on 7 lines, the 8 symmetries of the base), the rules (gravity: only the lowest free spot of
// each post; wins in every kind of line; a full board is a draw), the threat search's soundness (every chain it finds replays as a
// forced win), the AI (takes a win, blocks a threat, never drops right under the other's threat at the upper levels, time per move),
// the lessons (every question's right answers are the engine's own set), the rules course's pages and the puzzles
// (tools/audit_puzzles.js does the deep check).
'use strict';
const E = require('../engine.js'), LS = require('../lessons.json'), PZ = require('../puzzles.json');
const quick = process.argv.includes('--quick');
let fail = 0; const ok = (c, m) => { if (!c) fail++; console.log((c ? 'ok  ' : 'NG  ') + m); };
const G = E.geo();
// geometry
{ ok(G.L === 76, `lines: ${G.L} (76)`);
  const k = [1, 2, 3, 4, 5].map(x => G.lines.filter(l => l.kind === x).length);
  ok(k.join() === '32,16,8,16,4', `line kinds (level rows · posts · level diagonals · slants across levels · long diagonals): ${k.join(' · ')} (32 · 16 · 8 · 16 · 4)`);
  const d7 = G.deg.filter(d => d === 7).length; ok(d7 === 16, `cells on 7 lines: ${d7} (16 = 8 corners + 8 core)`);
  ok(G.syms.length === 8, `symmetries of the base: ${G.syms.length} (8)`); }
// rules
{ const p = new E.Pos(); ok(p.moves().length === 16 && p.moves().every(c => c < 16), 'gravity: at the start only the 16 bottom spots');
  p.play(5); ok(!p.legal(5) && p.legal(21) && !p.legal(37) && p.side() === 2, 'after a drop the spot above opens; turns alternate');
  const q = new E.Pos(); for (const c of [3, 0, 19, 1, 35, 2]) q.play(c); ok(q.drop(3) === 51 && q.threats(1, true).includes(51), 'a post of three: the top spot is a threat');
  q.play(51); ok(q.win === 1, 'four up a post wins');
  // each kind wins: the first player drops the line's cells when it can, the other plays elsewhere (searched)
  let all = true;
  for (const kind of [1, 2, 3, 4, 5]) {
    const L = G.lines.find(l => l.kind === kind).cells; let won = false; const r = E.rng('k' + kind);
    for (let t = 0; t < 3000 && !won; t++) { const pos = new E.Pos();
      while (!pos.over()) { const ms = pos.moves(); let m; if (pos.side() === 1) { m = ms.find(c => L.includes(c)); if (m == null) m = ms[Math.floor(r() * ms.length)]; } else { const safe = ms.filter(c => !L.includes(c)); m = safe.length ? safe[Math.floor(r() * safe.length)] : ms[0]; } pos.play(m); }
      if (pos.win === 1 && L.every(c => pos.b[c] === 1)) won = true; }
    if (!won) all = false;
  }
  ok(all, 'a line of four of each kind wins');
  let drawn = false; { const r = E.rng('draw'); for (let t = 0; t < 30000 && !drawn; t++) { const pos = new E.Pos(); while (!pos.over()) { const m = pos.moves(); const safe = m.filter(c => { pos.play(c); const w = pos.win; pos.undo(); return !w; }); const L = safe.length ? safe : m; pos.play(L[Math.floor(r() * L.length)]); } if (pos.full() && !pos.win) drawn = true; } }
  ok(drawn, 'a full board with no line is a draw'); }
// threat search soundness: every chain replays, and played out (the defender blocking, or winning first if it can) it wins
{ const r = E.rng('vcf'); let tried = 0, bad = 0;
  for (let t = 0; t < (quick ? 150 : 600); t++) {
    const pos = new E.Pos(); for (let i = 0; i < 10 + Math.floor(r() * 16) && !pos.over(); i++) { const L = pos.moves(); pos.play(L[Math.floor(r() * L.length)]); }
    if (pos.over() || pos.threats(pos.side(), true).length || pos.threats(3 - pos.side(), true).length) continue;
    const a = pos.side(), path = E.vcfPath(pos, a, 8, 20000); if (!path) continue; tried++;
    let b = !E.replay(pos.clone(), a, path);
    const q = pos.clone(); let k = 0;
    while (!q.over() && !b && k < 30) {
      if (q.side() === a) { const W = q.threats(a, true); const m = W.length ? W[0] : path[k]; if (!(m >= 0) || !q.legal(m)) { b = true; break; } q.play(m); k += 2; }
      else { if (q.threats(q.side(), true).length) { b = true; break; } const T = q.threats(a, true); q.play(T.length ? T[0] : q.moves()[0]); }
    }
    if (b || q.win !== a) bad++;
  }
  ok(tried > 10 && bad === 0, `threat chains replay as forced wins: ${tried - bad}/${tried}`); }
// the AI
{ const p = E.Pos.from(1, [0, 4, 1, 5, 2]);   // the first player has 0,1,2 (a row of level 1): the second must block 3
  ok([5, 10, 20].every(l => E.think(p, { level: l }).move === 3), 'Lv.5 / 10 / 20 block the threat');
  const w = E.Pos.from(1, [0, 4, 1, 5, 2, 8]); ok([4, 12, 20].every(l => E.think(w, { level: l }).move === 3), 'Lv.4 / 12 / 20 take the win');
  const u = E.Pos.from(1, [9, 5, 8, 25, 1, 21, 41, 17]);   // (the rules course's page: the second player's threat at 29 — 13 is poison)
  ok([7, 12, 20].every(l => { for (let i = 0; i < 3; i++) if (E.think(u, { level: l }).move === 13) return false; return true; }), 'Lv.7 / 12 / 20 never drop right under the other\'s threat'); }
// time per move
{ const r = E.rng('t'), pos = new E.Pos(); for (let i = 0; i < 12; i++) { const L = pos.moves(); pos.play(L[Math.floor(r() * L.length)]); }
  if (pos.over()) console.log('skip timing'); else {
    const lv = quick ? [1, 10, 20] : [1, 5, 10, 14, 17, 20], out = []; let worst = 0;
    for (const l of lv) { const t = Date.now(); E.think(pos, { level: l }); const ms = Date.now() - t; worst = Math.max(worst, ms); out.push(`Lv.${l} ${ms}ms`); }
    ok(worst < 6000, 'time per move: ' + out.join(' · ')); } }
// lessons: the right answers are exactly the engine's set
{ let qs = 0; const bad = [];
  const stackWin = (pos, a) => { const T = pos.threats(a, true), all = pos.threats(a, false); return T.some(t => t < 48 && all.includes(t + 16)); };
  for (const L of LS.lessons) for (const [i, s] of L.steps.entries()) {
    if (s.kind !== 'q') continue; qs++;
    const pos = E.Pos.from(1, s.m); if (pos.mv.length !== s.m.length || pos.over()) { bad.push(L.id + i + ' illegal'); continue; }
    const a = pos.side(), q = 3 - a, set = new Set(s.ok);
    if (!s.ok.length || s.ok.some(c => !pos.legal(c))) { bad.push(L.id + i + ' bad cells'); continue; }
    const after = f => pos.moves().filter(c => { pos.play(c); const v = f(); pos.undo(); return v; });
    let want = null;
    if (s.task === 'task.win') want = pos.threats(a, true);
    else if (s.task === 'task.block') want = pos.threats(q, true);
    else if (s.task === 'task.safe') want = after(() => !pos.threats(q, true).length);
    else if (s.task === 'task.double') want = after(() => !pos.threats(q, true).length && pos.threats(a, true).length >= 2);
    else if (s.task === 'task.stack') want = after(() => !pos.threats(q, true).length && pos.threats(a, true).length < 2 && stackWin(pos, a));
    else if (s.task === 'task.defend') want = after(() => !pos.threats(q, true).length && !E.vcf(pos, q, 4, 20000));
    if (want && (want.length !== set.size || want.some(c => !set.has(c)))) bad.push(`${L.id} step ${i + 1}: ${[...set]} ≠ ${want}`);
  }
  ok(!bad.length, `lessons: ${LS.lessons.length} lessons, ${qs} questions, every answer set is the engine's` + (bad.length ? ' — ' + bad.join(' / ') : ''));
  const langs = Object.keys(LS.text); ok(langs.length === 14 && langs.every(l => Object.keys(LS.text.ja).every(k => LS.text[l][k])), `lessons: texts in ${langs.length} languages, none missing`); }
// the rules course: each page's position is legal and its answers are right
{ global.window = {}; require('../../atlas/rules/cube4.js'); const R = window.AtlasRules.cube4; const badR = [];
  R.STEPS.forEach((st, i) => { const pos = E.Pos.from(1, st.m); if (pos.mv.length !== st.m.length) badR.push(i + ' illegal');
    if (st.act === 'win' && (pos.threats(1, true).join() !== st.ok.join() || pos.threats(2, false).length)) badR.push(i + ' win');
    if (st.act === 'block' && pos.threats(2, true).join() !== st.ok.join()) badR.push(i + ' block');
    if (st.act === 'safe') { const s = pos.moves().filter(c => { pos.play(c); const v = !pos.threats(2, true).length; pos.undo(); return v; }); if (s.join() !== st.ok.join()) badR.push(i + ' safe'); } });
  const L14 = Object.keys(R.TXT); ok(!badR.length && L14.length === 14 && L14.every(l => R.TXT[l].s.length === R.STEPS.length), `rules course: ${R.STEPS.length} pages, ${L14.length} languages` + (badR.length ? ' — ' + badR.join(', ') : '')); }
// puzzles
{ const n = PZ.sets.reduce((a, s) => a + s.list.length, 0); let bad = 0;
  for (const S of PZ.sets) for (const P of S.list) { const pos = E.Pos.from(1, P.m); if (!E.replay(pos, pos.side(), P.s)) bad++; }
  ok(n === 180 && bad === 0, `puzzles: ${n} in ${PZ.sets.length} chapters, every stored chain replays (${bad} bad)`); }
console.log(fail ? `${fail} NG` : 'all ok'); process.exit(fail ? 1 : 0);
