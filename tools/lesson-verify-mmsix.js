'use strict';
// (2026-12-04 第3期 担当A4（手伝い：担当A2）) six men's morris lessons verified in 第3期 (SX_DONE): every check on the solved database
// (board/morris/six.mdb.gz, board/morris/perfect.js — exact, unlike the engine's depth 9 / 10 on the small board):
//   ① every accepted move has the best value (win: the fewest plies to the next capture / block, loss: the most; the site's
//      repetition rule is not involved: the game so far = the position) ② every other move is worse: a worse result, or the same
//      result 2 plies or more away ③ 3 legal moves or more and 3 (from → to) or more ④ the step's theme (sx_nofly: the side has 3 pieces
//      on the board and none in hand, the answer is a step that makes a mill; sx_win: the answer takes nothing and leaves the opponent no
//      move, and before it the opponent's pieces reach exactly one empty point — 2D ls.sx_win.hint「最後の空き点」, 3D hint「もう1つしかない」)
//   ⑤ 3 points or more differ from every other six board (lessons, diagrams, puzzles; the 16 symmetries, both colours) ⑥ the legal moves
//      do not go down ⑦⑧ the words: sx_nofly ls.sx_nofly.ng「ミルになりません」= no other move makes a mill, the 2D gold points
//      (threatPoints) and 3D「金の丸」exist; sx_win ls.sx_win.ng「まだ相手が動けます」= after every other move the opponent can move.
//   (2026-12-04 21:40 担当A4（手伝い：担当A2）) defend（ただ一つの受け）: ④ you have no reachable mill point and the opponent 1+ (the 2D silver
//      rings = threatPoints(pos, op), hint「銀の丸は、相手が次にミルを作れる点」), the answer makes no mill and leaves the opponent none (3D
//      「取られない、閉じこめられない受け」), every other move is a database loss (2D ls.defend.why「ほかの手では大きく損」) ⑧ P.sc = the exact
//      plies to the end (2D「N手で負け」, the draw 0) ⑦ モリフク's words for every wrong move: a claim that the opponent's mill point stays is
//      true, a claim that it makes no mill is true. (The six board has almost no moving-phase position whose one holding move fills the
//      opponent's mill point — 0 in about 3.6 × 10⁷ random boards — so the problems may be in the placing phase.)
// node -e "console.log(require('./tools/lesson-verify-mmsix.js').verify())"
const fs = require('fs'), path = require('path'), zlib = require('zlib'), ROOT = path.join(__dirname, '..');
//   (2026-12-04 22:00 担当A3（手伝い：担当A2）) remove（どの駒を取るか）: ② strict — no other move wins at all (a slower win is a win; the
//      step is about which piece to take, so every other removal is a draw or a loss) ④ the answer closes a mill, its (from → to) has 3
//      removals or more, the opponent has a line of 2 and an empty point after the step and the answer takes a piece of it
//      (ls.remove.intro 1「ミルを作りかけている駒」, why「相手の脅威を消し」) ⑧ P.sc = the exact plies to the end (3D mrLsJa reads it)
//      ⑦ モリフク's words for every wrong move: a claim that the opponent's mill point stays is true, a claim that it makes no mill is true.
//   (2026-12-04 22:40 担当A3（手伝い：担当A2）) mobility（動ける形を残す）: ② strict — every other move has a worse result (win > draw >
//      loss), not only a slower one ④ the side places its last piece (the moving phase comes next, 2D intro「置くフェーズの最後の数手」), no
//      move makes a mill, the opponent has no reachable mill point before or after the answer (not a block problem), and the answer alone
//      gives the largest (your steps to empty neighbours − the opponent's) after it, yours 2 or more (hint「自分と相手の駒はそれぞれいくつ
//      動けそう？」, why「動ける形を保てます」) ⑧ P.sc = the exact plies to the end (2D values, 3D mrLsJa) ⑦ モリフク's words for every wrong
//      move: the numbers of steps it names are the board's, a claim that the opponent's mill point stays is true.
//   (2026-12-04 22:00 担当A4（手伝い：担当A2）) block（ミルを防ぐ）: ④ you have no reachable mill point (ls.block.intro「自分がミルを作れないときは」)
//      and the opponent 1+ (the 2D silver rings, hint「銀色の点線」), the answer goes to one of them (why「ミルを作れる点をふさぎます」),
//      makes no mill and leaves the opponent none ⑧ P.sc = the exact plies to the end ⑦ モリフク's words for every wrong move (as defend,
//      and a claim of「勝ちきれる／勝ちまで読める」needs the answer to win, a claim of「負け」needs that move to lose).
const SX_DONE = new Set(['sx_nofly', 'sx_win', 'defend', 'remove', 'block', 'mobility']);
let PF = null;
function db() { if (PF) return PF; PF = require(path.join(ROOT, 'board/morris/perfect.js')); PF.setDB(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'board/morris/six.mdb.gz')))); return PF; }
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
const thrPts = (G, pos, p) => { const r = new Set(), b = pos.b; G.mills.forEach(m => { const own = m.filter(i => b[i] === p).length, e = m.filter(i => !b[i]);
  if (own === 2 && e.length === 1 && (pos.hand[p] > 0 || G.adj[e[0]].some(q => b[q] === p && !m.includes(q)))) r.add(e[0]); }); return r; };   // (= board/morris/index.html threatPoints, no flying in six)
// the exact plies to the end after m (winner shortest, loser longest; = tools/lesson-verify.js morrisSix)
function dtm(E, PF, G, spec, m) {
  const memo = new Map(), Wn = (p, d) => { if (d < 1) return false; const k = p.h1 + ':' + d + 'w'; if (memo.has(k)) return memo.get(k); let ok = false;
      for (const e of PF.moveVals(p, [], p.moves())) { if (e.r <= 0) continue; p.play(e.m); const r = p.status() === -1 || Ls(p, d - 1); p.undo(e.m); if (r) { ok = true; break; } } memo.set(k, ok); return ok; },
    Ls = (p, d) => { if (p.status() === -1) return true; if (d < 1) return false; const k = p.h1 + ':' + d + 'l'; if (memo.has(k)) return memo.get(k); let ok = true;
      for (const x of p.moves()) { p.play(x); const r = p.status() !== -1 && Wn(p, d - 1); p.undo(x); if (!r) { ok = false; break; } } memo.set(k, ok); return ok; };
  const pos = E.Pos.from(G, spec), v = PF.moveVals(pos, [pos.h1], [m])[0]; pos.play(m); if (pos.status() === -1) return E.WIN - 1; if (!v.r) return 0;
  for (let d = 0; d <= 31; d++) if (v.r > 0 ? Ls(pos, d) : Wn(pos, d)) return v.r > 0 ? E.WIN - 1 - d : -(E.WIN - 1 - d); return null;
}
function verify(opt) {
  const E = require(path.join(ROOT, 'board/morris/engine.js')), P6 = db(), G = E.geom('six'), NO = E.NONE, SY = syms(G), out = [];
  const L = (opt && opt.six) || JSON.parse(fs.readFileSync(path.join(ROOT, 'board/morris/lessons-six.json'), 'utf8'));
  const Z = JSON.parse(fs.readFileSync(path.join(ROOT, 'board/morris/puzzles-six.json'), 'utf8')), W = require('./lesson-verify-mmbasic.js').words3d();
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
      if (st.id === 'defend') { const my = thrPts(G, pos, me), op = thrPts(G, pos, o), c = pos.clone(); c.play(P.best);
        if (pos.cnt[me] + pos.hand[me] < 4 || pos.cnt[o] + pos.hand[o] < 4) add('④ fewer than 4 pieces a side');
        if (my.size || !op.size) add(`④ reachable mill points: yours ${my.size} (want 0), the opponent's ${op.size} (want 1+: the 2D silver rings)`);
        if (E.mRm(P.best) !== NO || thrPts(G, c, o).size) add(`④ the answer: a mill ${E.mRm(P.best) !== NO}, the opponent's mill points after ${thrPts(G, c, o).size} (want 0)`);
        V.forEach(e => { if (!ok.has(e.m) && e.r >= 0) add(`④⑧ ${pos.name(e.m)} is not a loss (2D ls.defend.why「ほかの手では大きく損」)`); });
        const S = new Map(P.sc || []); V.forEach(e => { const d = dtm(E, P6, G, P.s, e.m); if (S.get(e.m) !== d) add(`⑧ P.sc ${pos.name(e.m)} = ${S.get(e.m)}, the exact plies to the end give ${d}`); });
        const Wd = W.mrLsJa(E, Object.assign({ v: 'six' }, st), P, j, k => k === 'ok' ? '緑の手' : '赤の手', 0);
        V.forEach(e => { if (ok.has(e.m)) return; const t = Wd.ng(e.m), c2 = pos.clone(); c2.play(e.m);
          if (/空いたまま|ミルの点に入れる|2つ並びがそのまま|ミルを作られる点が|2つ並びを放って|ねらいが残|2つ並びが残|ミルの点はまだ生き|作りかけのミルをそのまま|2つ並びが消えない|ミルの点が残/.test(t) && !thrPts(G, c2, o).size) add(`⑦ ${pos.name(e.m)}: the words say the opponent's mill point stays, the board has none: ${t}`);
          if (/(?<!戻っても)ミルにならない|そろわない|そろわず/.test(t) && E.mRm(e.m) !== NO) add(`⑦ ${pos.name(e.m)} makes a mill, but the words say it does not: ${t}`); }); }
      if (st.id === 'block') { const my = thrPts(G, pos, me), op = thrPts(G, pos, o), c = pos.clone(); c.play(P.best);
        if (my.size || !op.size) add(`④ reachable mill points: yours ${my.size} (want 0), the opponent's ${op.size} (want 1+: the 2D silver rings)`);
        if (!op.has(E.mTo(P.best))) add('④ the answer does not fill the opponent\'s mill point (ls.block.why「ふさぎます」)');
        if (E.mRm(P.best) !== NO || thrPts(G, c, o).size) add(`④ the answer: a mill ${E.mRm(P.best) !== NO}, the opponent's mill points after ${thrPts(G, c, o).size} (want 0)`);
        const S = new Map(P.sc || []); V.forEach(e => { const d = dtm(E, P6, G, P.s, e.m); if (S.get(e.m) !== d) add(`⑧ P.sc ${pos.name(e.m)} = ${S.get(e.m)}, the exact plies to the end give ${d}`); });
        const Wd = W.mrLsJa(E, Object.assign({ v: 'six' }, st), P, j, k => k === 'ok' ? '緑の手' : '赤の手', 0);
        V.forEach(e => { if (ok.has(e.m)) return; const t = Wd.ng(e.m), c2 = pos.clone(); c2.play(e.m);
          if (/空いたまま|ミルの点に入れる|2つ並びがそのまま|ミルを作られる点が|2つ並びを放って|ねらいが残|2つ並びが残|ミルの点はまだ生き|作りかけのミルをそのまま|2つ並びが消えない|ミルの点が残/.test(t) && !thrPts(G, c2, o).size) add(`⑦ ${pos.name(e.m)}: the words say the opponent's mill point stays, the board has none: ${t}`);
          if (/(?<!戻っても)ミルにならない|そろわない|そろわず/.test(t) && E.mRm(e.m) !== NO) add(`⑦ ${pos.name(e.m)} makes a mill, but the words say it does not: ${t}`);
          if (/勝ちきれる|勝ちまで読め|勝ちの道/.test(t) && best.r <= 0) add(`⑦ ${pos.name(e.m)}: the words say the answer wins, the database ${lab(best)}: ${t}`);
          if (/負け|相手の勝ち/.test(t) && e.r >= 0) add(`⑦ ${pos.name(e.m)}: the words say it loses, the database ${lab(e)}: ${t}`); }); }
      if (st.id === 'remove') { const A = P.best, rm = E.mRm(A);
        V.forEach(e => { if (e.m !== A && e.r > 0) add(`② another move ${pos.name(e.m)} wins too (${lab(e)})`); });
        if (rm === NO) add('④ the answer makes no mill'); else {
          const nRm = V.filter(e => E.mFrom(e.m) === E.mFrom(A) && E.mTo(e.m) === E.mTo(A)).length; if (nRm < 3) add(`④ only ${nRm} removals`);
          const bb = Array.from(pos.b); bb[E.mFrom(A)] = 0; bb[E.mTo(A)] = me;
          const th = l => l.filter(i => bb[i] === o).length === 2 && l.filter(i => !bb[i]).length === 1;
          if (!G.mills.some(l => l.includes(rm) && th(l))) add('④ the answer does not take a piece of an opponent line of 2 (ls.remove.why「相手の脅威を消し」)'); }
        const S = new Map(P.sc || []); V.forEach(e => { const d = dtm(E, P6, G, P.s, e.m); if (S.get(e.m) !== d) add(`⑧ P.sc ${pos.name(e.m)} = ${S.get(e.m)}, the exact plies to the end give ${d}`); });
        const Wd = W.mrLsJa(E, Object.assign({ v: 'six' }, st), P, j, k => k === 'ok' ? '緑の手' : '赤の手', 0);
        V.forEach(e => { if (e.m === A) return; const t = Wd.ng(e.m), c2 = pos.clone(); c2.play(e.m);
          if (/空いたまま|ミルの点に入れる|2つ並びがそのまま|ミルを作られる点が|2つ並びを放って|ねらいが残|2つ並びが残|ミルの点はまだ生き|作りかけのミルをそのまま|2つ並びが消えない|ミルの点が残/.test(t) && !thrPts(G, c2, o).size) add(`⑦ ${pos.name(e.m)}: the words say the opponent's mill point stays, the board has none: ${t}`);
          if (/(?<!戻っても)ミルにならない|そろわない|そろわず/.test(t) && E.mRm(e.m) !== NO) add(`⑦ ${pos.name(e.m)} makes a mill, but the words say it does not: ${t}`); }); }
      if (st.id === 'mobility') { const mob = (q, p) => { let n = 0; for (let i = 0; i < 16; i++) if (q.b[i] === p) n += G.adj[i].filter(k => !q.b[k]).length; return n; };
        const A = P.best, ba = V.find(e => e.m === A);
        V.forEach(e => { if (e.m !== A && ba && e.r >= ba.r) add(`② another move ${pos.name(e.m)} has the same result (${lab(e)})`); });
        if (pos.hand[me] !== 1 || pos.hand[o] !== 0) add(`④ hands ${pos.hand[1]}/${pos.hand[2]}: not the side's last placement`);
        if (mills.length) add('④ a move makes a mill (not a mobility problem)');
        if (thrPts(G, pos, o).size) add('④ the opponent has a reachable mill point (a block problem)');
        const sc = m => { const c = pos.clone(); c.play(m); return { d: mob(c, me) - mob(c, o), my: mob(c, me), th: thrPts(G, c, o).size }; }, a = sc(A);
        if (a.my < 2 || a.th) add(`④ after the answer: your steps ${a.my} (want 2+), the opponent's mill points ${a.th} (want 0)`);
        V.forEach(e => { if (e.m !== A && sc(e.m).d >= a.d) add(`④ ${pos.name(e.m)} leaves (yours − theirs) ${sc(e.m).d}, the answer ${a.d}`); });
        const S = new Map(P.sc || []); V.forEach(e => { const d = dtm(E, P6, G, P.s, e.m); if (S.get(e.m) !== d) add(`⑧ P.sc ${pos.name(e.m)} = ${S.get(e.m)}, the exact plies to the end give ${d}`); });
        const Wd = W.mrLsJa(E, Object.assign({ v: 'six' }, st), P, j, k => k === 'ok' ? '緑の手' : '赤の手', 0);
        V.forEach(e => { if (e.m === A) return; const t = Wd.ng(e.m), c2 = pos.clone(); c2.play(e.m);
          const nm = t.match(/きみの(?:駒が|駒の|逃げ道が)[^0-9]*?(\d+)本/), no = t.match(/相手の駒の動ける道が(\d+)本|相手はまだ(\d+)本の道|道が(\d+)本あるんだ|相手に(\d+)本の|相手の駒が(\d+)本の道/);
          if (nm && +nm[1] !== mob(c2, me)) add(`⑦ ${pos.name(e.m)}: the words say your steps ${nm[1]}, the board ${mob(c2, me)}: ${t}`);
          if (no) { const k = +no.slice(1).find(x => x); if (k !== mob(c2, o)) add(`⑦ ${pos.name(e.m)}: the words say the opponent's steps ${k}, the board ${mob(c2, o)}: ${t}`); }
          if (/空いたまま|ミルの点に入れる|2つ並びがそのまま|ミルを作られる点が|2つ並びを放って|ねらいが残|2つ並びが残|ミルの点はまだ生き|作りかけのミルをそのまま|2つ並びが消えない|ミルの点が残/.test(t) && !thrPts(G, c2, o).size) add(`⑦ ${pos.name(e.m)}: the words say the opponent's mill point stays, the board has none: ${t}`); }); }
      // ⑤
      for (const [lb, b] of all) { if (lb === st.id + ' q' + q) continue; const d = dist(P.s.b, b); if (d < 3) add(`⑤ ${d} points from ${lb}`); }
    }); });
  return out;
}
module.exports = { verify, SX_DONE, syms, dtm };
if (require.main === module) { const r = verify(); r.forEach(f => console.log(f.step, 'q' + f.q, f.msg)); console.log(r.length ? r.length + ' failures' : 'OK'); }
