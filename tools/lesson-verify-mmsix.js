'use strict';
// (2026-12-04 第3期 担当A4（手伝い：担当A2）) six men's morris lessons verified in 第3期 (SX_DONE): every check on the solved database
// (morris/six.mdb.gz, morris/perfect.js — exact, unlike the engine's depth 9 / 10 on the small board):
//   ① every accepted move has the best value (win: the fewest plies to the next capture / block, loss: the most; the site's
//      repetition rule is not involved: the game so far = the position) ② every other move is worse: a worse result, or the same
//      result 2 plies or more away ③ 3 legal moves or more and 3 (from → to) or more ④ the step's theme (sx_nofly: the side has 3 pieces
//      on the board and none in hand, the answer is a step that makes a mill; sx_win: the answer takes nothing and leaves the opponent no
//      move, and before it the opponent's pieces reach exactly one empty point — 2D ls.sx_win.hint「最後の空き点」, 3D hint「もう1つしかない」)
//   ⑤ 3 points or more differ from every other six board (lessons, diagrams, puzzles; the 16 symmetries, both colours) ⑥ the legal moves
//      do not go down ⑦⑧ the words: sx_nofly ls.sx_nofly.ng「ミルになりません」= no other move makes a mill, the 2D gold points
//      (threatPoints) and 3D「金の丸」exist; sx_win ls.sx_win.ng「まだ相手が動けます」= after every other move the opponent can move.
// node -e "console.log(require('./tools/lesson-verify-mmsix.js').verify())"
const fs = require('fs'), path = require('path'), zlib = require('zlib'), ROOT = path.join(__dirname, '..');
const SX_DONE = new Set(['sx_nofly', 'sx_win']);
let PF = null;
function db() { if (PF) return PF; PF = require(path.join(ROOT, 'morris/perfect.js')); PF.setDB(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'morris/six.mdb.gz')))); return PF; }
// the 16 symmetries of the six board (the square's 8 × outer ring ↔ inner ring)
function syms(G) {
  const at = {}; G.pts.forEach(([x, y], i) => (at[x + ',' + y] = i)); const T = [];
  for (let r = 0; r < 4; r++) for (const fl of [0, 1]) for (const sw of [0, 1]) T.push(G.pts.map(([x, y]) => {
    let u = x - 2, v = y - 2; if (fl) u = -u; for (let k = 0; k < r; k++) [u, v] = [-v, u];
    if (sw) { const ring = Math.max(Math.abs(u), Math.abs(v)); if (ring === 2) { u /= 2; v /= 2; } else if (ring === 1) { u *= 2; v *= 2; } }
    return at[(u + 2) + ',' + (v + 2)]; }));
  return T;
}
const better = (a, b) => a.r !== b.r ? a.r > b.r : a.r > 0 ? a.z < b.z : a.r < 0 ? a.z > b.z : false;
function verify(opt) {
  const E = require(path.join(ROOT, 'morris/engine.js')), P6 = db(), G = E.geom('six'), NO = E.NONE, SY = syms(G), out = [];
  const L = (opt && opt.six) || JSON.parse(fs.readFileSync(path.join(ROOT, 'morris/lessons-six.json'), 'utf8'));
  const Z = JSON.parse(fs.readFileSync(path.join(ROOT, 'morris/puzzles-six.json'), 'utf8'));
  const all = [];   // [label, board string]
  L.steps.forEach(st => { if (st.diagram) { const b = Array(16).fill(0); (st.diagram.p1 || []).forEach(n => (b[G.names.indexOf(n)] = 1)); (st.diagram.p2 || []).forEach(n => (b[G.names.indexOf(n)] = 2)); all.push([st.id + ' diagram', b.join('')]); }
    (st.problems || []).forEach((P, j) => all.push([st.id + ' q' + (j + 1), P.s.b])); (st.warmup || []).forEach((P, j) => P.s && all.push([st.id + ' warm' + (j + 1), P.s.b])); });
  (Z.themes || []).forEach(t => (t.puzzles || []).forEach((P, j) => all.push(['puzzle ' + t.id + ' ' + (j + 1), P.s.b])));
  const dist = (a, b) => { let m = 99; for (const T of SY) for (const sw of [0, 1]) { let d = 0; for (let i = 0; i < 16; i++) { let c = +a[i]; if (sw && c) c = 3 - c; if (+b[T[i]] !== c) d++; } m = Math.min(m, d); } return m; };
  L.steps.forEach(st => { if (!SX_DONE.has(st.id)) return; let prevN = 0;
    st.problems.forEach((P, j) => { const q = j + 1, w = 'six ' + st.id, add = msg => out.push({ step: w, q, msg }), pos = E.Pos.from(G, P.s), me = pos.side, o = 3 - me;
      const V = P6.moveVals(pos, [pos.h1]), ok = new Set(P.ok || [P.best]), best = V.reduce((a, e) => better(e, a) ? e : a);
      const lab = e => (e.r > 0 ? 'W' : e.r < 0 ? 'L' : 'D') + (e.r ? e.z : '');
      // ① ②
      for (const e of V) { const same = e.r === best.r && (e.r === 0 || Math.abs(e.z - best.z) < 2);
        if (ok.has(e.m) && !(e.r === best.r && e.z === best.z)) add(`① the answer ${e.m} is ${lab(e)}, the best ${lab(best)}`);
        if (!ok.has(e.m) && same) add(`② another move ${e.m} is ${lab(e)} as good as the answer ${lab(best)}`); }
      // ③ ⑥
      const ft = new Set(V.map(e => E.mFrom(e.m) + '-' + E.mTo(e.m)));
      if (V.length < 3 || ft.size < 3) add(`③ ${V.length} legal moves, ${ft.size} (from → to)`);
      if (V.length < prevN) add(`⑥ ${V.length} legal moves, fewer than the problem before (${prevN})`); prevN = V.length;
      // ④ ⑦ ⑧
      const mills = V.filter(e => E.mRm(e.m) !== NO).map(e => e.m);
      if (st.id === 'sx_nofly') { const n = pos.b.filter(x => x === me).length;
        if (n !== 3 || pos.hand[me]) add(`④ the side has ${n} pieces (${pos.hand[me]} in hand), not 3 on the board (ls.sx_nofly.goal「3枚の駒を動かして」)`);
        if (mills.some(m => !ok.has(m))) add('⑧ another move makes a mill (ls.sx_nofly.ng「ミルになりません」)');
        if (!mills.length) add('④ no move makes a mill (no gold point)'); }
      if (st.id === 'sx_win') { const reach = new Set(); for (let i = 0; i < 16; i++) if (pos.b[i] === o) G.adj[i].forEach(j2 => { if (!pos.b[j2]) reach.add(j2); });
        if (reach.size !== 1) add(`④⑧ the opponent's pieces reach ${reach.size} empty points (ls.sx_win.hint「最後の空き点」)`);
        for (const m of ok) { const a = pos.clone(); a.play(m); if (E.mRm(m) !== NO) add('④ the answer takes a piece (not a blockade)'); if (a.status() !== -1) add('④ the answer leaves the opponent a move'); }
        for (const e of V) if (!ok.has(e.m)) { const a = pos.clone(); a.play(e.m); if (a.status() !== 0) add(`⑧ after ${e.m} the opponent cannot move (ls.sx_win.ng「まだ相手が動けます」)`); } }
      // ⑤
      for (const [lb, b] of all) { if (lb === st.id + ' q' + q) continue; const d = dist(P.s.b, b); if (d < 3) add(`⑤ ${d} points from ${lb}`); }
    }); });
  return out;
}
module.exports = { verify, SX_DONE, syms };
if (require.main === module) { const r = verify(); r.forEach(f => console.log(f.step, 'q' + f.q, f.msg)); console.log(r.length ? r.length + ' failures' : 'OK'); }
