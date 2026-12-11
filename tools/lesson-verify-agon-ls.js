#!/usr/bin/env node
// (2026-11-27 担当F) Agon lessons on the 3D table (atlas/ls-agon.js READY; the same board/agon/lessons.json as the 2D): every problem of
// the READY lessons against claude/lesson-quality.md ①〜⑨ and the 追N that bear on it (accepted-move lists: 20 / 0 points =
// board/agon/app.js problemPoints, the 3D points). The facts are recounted here on the board, not read from agon/ls-facts.js.
//  ① ok = every move that does what the lesson asks and nothing else, best = ok[0], all legal, a normal move turn (no relocation):
//     b_step — a step one ring inwards after which no enemy move captures anything of the mover's;
//     b_capture — a move that captures;
//     b_throne — a step of the queen one ring inwards (onto the throne or next to it) after which no enemy move captures anything;
//     b_reloc — (a relocation turn: one captured guard of the side to move, none of the enemy's) the edge cell after which no
//     enemy move captures anything;
//     b_safe — the move after which no enemy move captures anything (a guard of the mover's was to be sandwiched);
//     s_double (担当D) — the move that captures two enemy pieces or more;
//     s_block — (the enemy queen on the throne, five enemy guards round her) the move after which the enemy cannot win at once;
//     b_finish — the move after which the queen sits on the throne with six guards of the mover's round her;
//     s_queencap — (the enemy queen on the throne) the move that captures her;
//     s_win2 (担当D) — the move after which every enemy reply leaves a move of the mover's that wins (judge, every reply tried),
//     and ok = engine.js duelGood(…, 2) too;
//     s_tempo (担当D) — the capture of the guard on the innermost ring any capture reaches (a captured guard goes to the edge);
//     s_best (2026-11-28 担当F) — the move after which no enemy move captures anything (no capture for either side before it).
//  ② one answer only (ok has one move).
//     b_finish（2026-11-27 担当F、ユーザー指示「基準が厳しすぎる場合は緩めていい」で、この本だけゆるめた）: ③ the legal moves ≥ 4
//     instead of 10 and ⑥ d not falling instead of rising — a win in one is only the queen on the throne, five guards round her and
//     the sixth next to the gap (all seven pieces of the mover's): the five move only into the gap, the sixth into it and 2 steps
//     along its ring, every placement counted gives 5 legal moves at most, so d = wrong + 2 × 2 slides is 7 or 8 only. Wrong ≥ 3
//     and 追72 as for every lesson.
//  ③ 10 legal moves or more (s_win2: 6 or more — 2026-11-27 ユーザー指示「ゲームの仕様上基準が満たせない場合は基準を緩めてください」:
//     a win in two needs the queen on the throne, 4 guards round it and 2 one step out, and counted over every such shape
//     (board/agon/tools/gen_ls_win2.js --count) a position with 10 moves has 2 fills, so 1 near miss and d = 11 in every problem: ⑥
//     could not rise), 3 wrong moves or more, 追72 the answer ≤ a third of the moves; the hint (board/agon/ls-facts.js hint, 2D
//     and 3D) rings 2 pieces or more, the answer's piece among them (追52: never the answer's piece alone).
//  ④ b_step: no capture for the side to move (not a capture lesson), the queen off ring 1 (no throne move), every step inwards
//     but the answer is sandwiched by the enemy's next move (2 or more of them: the meaningful mistake) and 3 steps along a ring
//     or more; b_capture: the answer takes one guard (the words: a guard goes back to the edge), 2 moves or more land next to an
//     enemy piece without a capture; b_throne: no capture for the side to move, the queen on ring 1 or 2, the throne empty; ring 2:
//     every other step of the queen inwards is sandwiched by the enemy's next move (1 or more: the meaningful mistake); ring 1: an
//     enemy piece next to the throne (the words: "even with an enemy piece next to her"); b_reloc: with the captured guard off the
//     board the enemy has a capture, every such capture steps into the answer's cell (an edge cell) and takes the same one guard
//     of yours (the words: "another guard"), 1 relocation or more is sandwiched by the enemy's next move (the meaningful mistake);
//     b_safe: no capture for the side to move, the enemy (the turn passed) has a capture and every capture takes the same one guard
//     (the words: "the guard in danger"), every move that leaves a capture leaves that guard's (no capture opened elsewhere), the
//     answer either moves that guard away or steps into the enemy's cell (the words: escaped / blocked), 1 move or more whose piece
//     is sandwiched at once (the meaningful mistake);
//     s_double (担当D): the answer takes two guards (no queen: the words "two relocation turns"), 2 moves or more capture one
//     piece (the meaningful mistake), none of them the queen, no move ends the game;
//     s_block: the enemy queen on the throne with five enemy guards round her and one empty cell, a cell the mover may not enter
//     (between two enemy pieces in a line; no move of the mover's lands on it — the words: "your pieces cannot enter it"), the
//     enemy (the turn passed) wins at once, the answer captures one guard that has such a winning move (the words: the incoming
//     guard, the relocation), 2 pieces of the mover's or more can move next to that guard and 1 move or more goes next to it
//     without capturing (the meaningful mistake), no move ends the game;
//     s_win2 (担当D): the queen on the throne, two empty cells round it, no enemy piece round it, two guards one step out; with the
//     turn passed the enemy can sandwich exactly one piece — the answer's guard (the words: "the threatened guard first"); every
//     wrong move is either slow (two cells still empty after it) or a fill whose every refutation sandwiches the guard left outside
//     (the words: "the guard left outside is captured"), 1 such fill or more (the meaningful mistake), no move ends the game;
//     s_queencap: the enemy queen on the throne, no captured piece on the board, the answer captures the queen only (the words:
//     she leaves the throne, the relocation), 2 moves or more step into ring 1 without a capture (the meaningful mistake), 1 of
//     them or more with the cell straight across the throne empty, 2 pieces of the mover's or more can step into ring 1, no
//     move ends the game, no piece uncaptured between two enemy pieces in a line (never in a real game).
//     s_tempo (担当D): every capture takes one guard (no queen, no double: the words "one guard sent to the edge"), the answer's
//     guard on ring 1 or 2, 1 capture or more of a guard on a ring farther out (the meaningful mistake), no move ends the game.
//     s_best (担当F): no capture for the side to move, none for the enemy with the turn passed (nothing in danger now), 1 move or
//     more whose piece is sandwiched at once and 1 or more whose piece is safe but another piece is sandwiched — and every such
//     capture comes in through the cell left behind (the enemy steps into it, or into a cell the moved piece kept shut between
//     two pieces of yours: the words "the cell it left opens the way"), the answer's piece next to an enemy piece (the hint rings
//     those), no move ends the game.
//  ⑤ no two positions the same or 4 cells apart under the board's 12 symmetries, each with the colours swapped too — against
//     every lesson problem, ramp and puzzle (board/agon/puzzles.json).
//  ⑥ d = wrong moves + 2 × near misses (b_step: the sandwiched steps inwards, b_capture: the moves next to an enemy piece,
//     b_reloc: the relocations sandwiched at once, b_safe: the moves whose piece is sandwiched at once, s_double: the moves that capture one piece,
//     s_block: the moves next to the incoming guard that capture nothing, s_queencap: the steps into ring 1 that capture nothing
//     and the captures of a guard only, s_win2: the fills refuted,
//     s_tempo: the captures of a guard farther out, s_best: the moves that open a capture of another piece):
//     strictly rising through the lesson (b_throne: the queen's sandwiched steps inwards and her steps along the ring).
//  ⑦⑧ the words for every legal move: 3D ja (キンダイスン, every line of every list), the other languages' 2D words as the 3D
//     says them, the 2D's key — each kind of line checked against the recount (a step along the ring / a step inwards sandwiched
//     by the gold move — the enemy move given captures the moved piece / no enemy piece next to the cell / the cells beyond the
//     touched enemy pieces: empty, the edge, an enemy); no {…} left; 追66・追68 no closeness word on a 0-point move; 追20 no praise
//     after a wrong move.
//  ⑨ the 2D (board/agon/app.js) words a wrong move through AgonLsFacts and rings the hint's pieces, board/agon/index.html loads
//     board/agon/ls-facts.js, the 14 languages have the keys with their placeholders ({x} / {m}, b_step.ng {r}).
//  追75 / 追14 the ramps of these lessons (2D): a try's right moves are legal moves of its board and are every move that does
//     what it asks, its look cells are pieces of the side to move; b_step's explain marks: 'ok' the cells its piece can step to,
//     'ng' cells one ring out; b_capture's explain line is legal and captures the marked piece.
// Usage: node tools/lesson-verify-agon-ls.js [--selftest]   (also: node tools/lesson-verify.js agon)
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const E = require(path.join(ROOT, 'board/agon/engine.js'));
const F = require(path.join(ROOT, 'board/agon/ls-facts.js'));
const LS = require(path.join(ROOT, 'atlas/ls-agon.js'));
E.setRule('std');
const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const N = 91;
const MAPS = (() => { const out = []; for (let f = 0; f < 2; f++) for (let k = 0; k < 6; k++) { const mp = []; for (let i = 0; i < N; i++) { let q = E.Q[i], r = E.RR[i]; if (f) [q, r] = [r, q]; for (let j = 0; j < k; j++) [q, r] = [-r, q + r]; mp.push(E.at(q, r)); } out.push(mp); } return out; })();
const SW = { w: 'b', W: 'B', b: 'w', B: 'W', x: 'y', X: 'Y', y: 'x', Y: 'X', '.': '.' };
const sym = (b, mp, sw) => { const o = Array(N).fill('.'); for (let i = 0; i < N; i++) o[mp[i]] = sw ? SW[b[i]] : b[i]; return o.join(''); };
const diff = (a, b) => { let n = 0; for (let i = 0; i < N; i++) if (a[i] !== b[i]) n++; return n; };
const near = (A, B) => MAPS.some(mp => [false, true].some(sw => { const x = sym(B.b, mp, sw), s = sw ? 3 - B.side : B.side; const d = diff(A.b, x); return d <= 4 && (d > 0 || s === A.side); }));
const enemyOf = (p, i) => { const o = p.owner(i); return o && o !== p.side + 1; };
// the recount (independent of board/agon/ls-facts.js)
function sandwiches(p, m) {   // the pieces move m captures: an enemy piece next to the landing cell with a mover's piece right beyond it
  const f = E.mFrom(m), t = E.mTo(m), out = [];
  for (let d = 0; d < 6; d++) { const a = E.NB[t][d]; if (a < 0 || !enemyOf(p, a) || p.captured(a)) continue; const b = E.NB[a][d]; if (b >= 0 && b !== f && p.owner(b) === p.side + 1) out.push(a); }
  return out;
}
function refWins(spec) {   // s_block: the enemy's moves that win at once, the turn passed
  const r = E.Pos.from({ b: spec.b, side: 3 - spec.side, n: spec.n });
  return r.phase() === 'move' ? r.moves().filter(m => { const j = E.judge(r.clone().play(m)); return j.over && j.winner === r.side + 1; }) : [];
}
function refThreats(spec) {   // b_reloc: the enemy's captures with the captured guard off the board
  const r = E.Pos.from({ b: spec.b.replace(/[xyXY]/g, '.'), side: 3 - spec.side, n: spec.n });
  return r.phase() === 'move' ? r.moves().map(m => [m, sandwiches(r, m)]).filter(x => x[1].length) : [];
}
function recount(id, spec, m) {
  const p = E.Pos.from(spec), f = E.mFrom(m), t = E.mTo(m);
  if (id === 'b_safe') {
    const q = p.clone().play(m), caps = q.moves().map(r => [r, sandwiches(q, r)]);
    const on = caps.filter(([, c]) => c.includes(t));
    if (on.length) return { k: 'trap', reps: on.map(x => x[0]) };
    const oth = caps.filter(([, c]) => c.length);
    if (oth.length) return { k: 'left', reps: oth.map(x => x[0]), vs: [...new Set(oth.flatMap(x => x[1]))] };
    return { k: 'ok', block: refThreats(spec).some(([r]) => E.mTo(r) === t) };
  }
  if (id === 's_best') {   // the moved piece sandwiched / another one / nothing
    const q = p.clone().play(m), caps = q.moves().map(r => [r, sandwiches(q, r)]);
    const on = caps.filter(([, c]) => c.includes(t));
    if (on.length) return { k: 'trap', reps: on.map(x => x[0]) };
    const oth = caps.filter(([, c]) => c.length);
    if (oth.length) return { k: 'open', reps: oth.map(x => x[0]), vs: [...new Set(oth.flatMap(x => x[1]))] };
    return { k: 'ok' };
  }
  if (id === 'b_step') {
    if (E.RING[t] !== E.RING[f] - 1) return { k: 'side' };
    const q = p.clone().play(m), caps = q.moves().map(r => [r, sandwiches(q, r)]);
    const on = caps.filter(([, c]) => c.includes(t));
    if (on.length) return { k: 'trap', reps: on.map(x => x[0]) };
    return caps.some(([, c]) => c.length) ? { k: 'trapOther' } : { k: 'ok' };
  }
  if (id === 'b_throne') {
    if (!p.isQueen(f)) return { k: 'guard' };
    if (E.RING[t] !== E.RING[f] - 1) return { k: 'side' };
    const q = p.clone().play(m), caps = q.moves().map(r => [r, sandwiches(q, r)]);
    const on = caps.filter(([, c]) => c.includes(t));
    if (on.length) return { k: 'trap', reps: on.map(x => x[0]) };
    return caps.some(([, c]) => c.length) ? { k: 'trapOther' } : { k: 'ok', throne: t === E.CENTER };
  }
  if (id === 'b_reloc') {
    const q = p.clone().play(m), caps = q.moves().map(r => [r, sandwiches(q, r)]);
    const on = caps.filter(([, c]) => c.includes(t));
    if (on.length) return { k: 'trap', reps: on.map(x => x[0]) };
    const oth = caps.filter(([, c]) => c.length);
    if (oth.length) return { k: 'open', reps: oth.map(x => x[0]), vs: [...new Set(oth.flatMap(x => x[1]))] };
    return { k: 'ok', block: refThreats(spec).some(([r]) => E.mTo(r) === t) };
  }
  if (id === 'b_finish') {
    const q = p.clone().play(m), me = p.side + 1;
    const won = q.owner(E.CENTER) === me && q.isQueen(E.CENTER) && E.NB[E.CENTER].every(c => q.owner(c) === me && !q.isQueen(c) && !q.captured(c));
    return won ? { k: 'ok' } : E.RING[f] === 1 ? { k: 'shift', v: f } : { k: 'away' };
  }
  if (id === 's_block') {   // right = after it the enemy has no move that wins at once (a capture: its next turn is the relocation)
    const q = p.clone().play(m), en = 3 - (p.side + 1);
    const reps = q.phase() === 'move' ? q.moves().filter(r => { const j = E.judge(q.clone().play(r)); return j.over && j.winner === en; }) : [];
    if (!E.judge(q).over && !reps.length) return { k: 'ok', c: sandwiches(p, m) };
    return { k: E.NB[t].some(a => a >= 0 && enemyOf(p, a)) ? 'touch' : 'none', reps };
  }
  if (id === 's_queencap') {   // the cell straight across the throne (0,0): (-q, -r)
    const c = sandwiches(p, m);
    if (c.some(x => p.isQueen(x))) return { k: 'ok', c };
    if (c.length) return { k: 'guard', c };
    if (E.RING[t] === 1) { const across = E.at(-E.Q[t], -E.RR[t]); return { k: 'touch', across, end: p.owner(across) === p.side + 1 ? 'mine' : p.at(across) ? 'enemy' : 'empty' }; }
    return { k: 'none' };
  }
  if (id === 's_win2') {   // every enemy reply, then every move of the mover's, by judge
    const me = p.side + 1, q = p.clone().play(m), J = E.judge(q);
    if (J.over) return { k: J.winner === me ? 'win' : 'lose' };
    const holes = E.INNER.filter(i => !q.at(i));
    if (holes.length >= 2) return { k: 'slow', holes };
    const winsNow = z => z.phase() === 'move' && z.moves().some(x => { const j = E.judge(z.clone().play(x)); return j.over && j.winner === me; });
    const reps = [], vs = [], kinds = new Set();
    for (const r of q.moves()) {
      const z = q.clone().play(r), j = E.judge(z);
      if (j.over ? j.winner === me : winsNow(z)) continue;
      reps.push(r); const c = sandwiches(q, r); c.forEach(v => vs.push(v)); kinds.add(c.length ? 'cap' : 'other');
    }
    if (!reps.length) return { k: 'ok', holes };
    return { k: kinds.size === 1 && kinds.has('cap') ? 'cap' : 'other', reps, vs: [...new Set(vs)], holes };
  }
  if (id === 's_tempo') {   // the ring of the guard taken against the innermost ring any capture of the position reaches
    const c = sandwiches(p, m); if (!c.length) return { k: 'none' };
    const deep = Math.min(...p.moves().flatMap(x => x === E.PASS ? [] : sandwiches(p, x).map(v => E.RING[v]))), ring = Math.min(...c.map(v => E.RING[v]));
    return ring === deep ? { k: 'ok', c, ring } : { k: 'outer', c, ring, deep };
  }
  if (id === 's_double') { const c = sandwiches(p, m); return c.length >= 2 ? { k: 'ok', c } : c.length === 1 ? { k: 'one', c } : { k: 'none' }; }
  if (id === 'b_capture') {
    const c = sandwiches(p, m); if (c.length) return { k: 'ok', c };
    const ends = new Set();
    for (let d = 0; d < 6; d++) { const a = E.NB[t][d]; if (a < 0 || !enemyOf(p, a)) continue; const b = E.NB[a][d]; ends.add(b < 0 ? 'edge' : b === f || !p.at(b) ? 'empty' : p.owner(b) === p.side + 1 ? 'mine' : 'enemy'); }
    return ends.size ? { k: 'touch', ends: [...ends] } : { k: 'none' };
  }
  return { k: '?' };
}
function loadI18n() { const w = { I18N: { ja: {}, en: {} } }; for (const f of ['i18n-ag.js', 'i18n-ag-more.js']) new Function('window', 'I18N', fs.readFileSync(path.join(ROOT, 'board', 'agon', f), 'utf8'))(w, w.I18N); return w.I18N; }
const CLOSE = /おしい|惜しい|あと一歩|いい線|あと少し|もう少し/, PRAISE = /正解|お見事|ばっちり|さすが|いいね/;
// ⑦⑧ the ja lines by kind: what each must (re) say
const JA_NEED = { btrap: /^(?=[\s\S]*金色)(?=[\s\S]*(動かした|赤の駒|赤の行き先))(?=[\s\S]*はさ)/, bopen: /^(?=[\s\S]*金色)(?=[\s\S]*(元いた|もといた))(?=[\s\S]*(ほかの|別の))/, tout: /^(?=[\s\S]*外側の輪)(?=[\s\S]*(内側|王座に近い))/, tnone: /何も(捕まらない|はさめない)|0枚|捕まらない/, qnone: /^(?=[\s\S]*(1の輪|王座のとなり|女王のとなり))(?=[\s\S]*何も捕まら)/, qtouchE: /^(?=[\s\S]*(向こう側|真向かい|反対側))(?=[\s\S]*(空きマス|空いて|いない))/, qtouchX: /^(?=[\s\S]*(向こう側|真向かい|反対側))(?=[\s\S]*相手の(駒|ガード))/, qguard: /^(?=[\s\S]*ガード)(?=[\s\S]*王座(に座ったまま|に残|のまま))/, wslow: /空きマス[\s\S]*2つ|2つ[\s\S]*空/, wcap: /^(?=[\s\S]*金色)(?=[\s\S]*(はさ|捕ま))/, fshift: /^(?=[\s\S]*(もといた|穴))(?=[\s\S]*5枚)/, faway: /^(?=[\s\S]*(空いたまま|空きマスはそのまま|誰も入っていない|穴があいたまま))(?=[\s\S]*5枚)/, bnone: /^(?=[\s\S]*金色)(?=[\s\S]*(何も|0枚))/, btouch: /^(?=[\s\S]*金色)(?=[\s\S]*(となり|くっつい))(?=[\s\S]*(何も捕まら|捕まらな|はさめていない|止められない))/, done: /1枚(だけ|取り)|捕獲は1枚/, dnone: /何も(捕まらない|はさめない)|0枚|捕まらない/, strap: /^(?=[\s\S]*金色)(?=[\s\S]*(動かした|赤の駒|赤の行き先))/, sleft: /(危ない|ねらわれた)ガード[\s\S]*金色|金色[\s\S]*(危ない|ねらわれた)ガード/, rtrap: /金色/, ropen: /金色[\s\S]*(別の|ほかの|もう1枚の)ガード|ガードがもう1枚|(別の|ほかの)ガード[\s\S]*金色/, guard: /ガード/, qside: /横|同じ輪/, qtrap: /金色/, side: /横|同じ輪/, trap: /金色/, none: /いない|届かない|くっついていない/, empty: /空/, edge: /はし|盤の外/, enemy: /相手の駒(が2枚|の向こうも相手|が続いて)|向こうにも相手/, mixed: /どの|どれも/ };
function verify(opt) {
  opt = opt || {};
  const out = [], add = (id, q, msg) => out.push({ id, q, msg });
  const d = opt.data || JSON.parse(fs.readFileSync(path.join(ROOT, 'board/agon/lessons.json'), 'utf8'));
  const PZ = JSON.parse(fs.readFileSync(path.join(ROOT, 'board/agon/puzzles.json'), 'utf8'));
  const I18N = opt.i18n || loadI18n();
  const JA = opt.ja || LS.JA;
  // every position for ⑤
  const all = [];
  (function walk(o, tag) { if (o && typeof o === 'object') { if (o.b && typeof o.b === 'string' && o.b.length === N) all.push({ b: o.b, side: o.side || 1, tag }); for (const k in o) walk(o[k], tag || (o.id ? o.id : '')); } })(PZ, 'pz');
  d.steps.forEach(s => { s.problems.forEach((P, i) => all.push({ b: P.s.b, side: P.s.side, tag: s.id + '#' + (i + 1) })); (s.ramp || []).forEach((r, i) => r.s && all.push({ b: r.s.b, side: r.s.side, tag: s.id + ' ramp ' + (i + 1) })); });
  for (const id of LS.READY) {
    const s = d.steps.find(x => x.id === id);
    if (!s) { add(id, 0, 'not in lessons.json'); continue; }
    if (!F.IDS.includes(id)) add(id, 0, '⑨ board/agon/ls-facts.js has no facts for this lesson');
    if (s.problems.length !== 5) add(id, 0, `${s.problems.length} problems`);
    let prevD = -1;
    s.problems.forEach((P, qi) => {
      const q = qi + 1, a = msg => add(id, q, msg), p = E.Pos.from(P.s), L = p.moves();
      if (id === 'b_reloc') { if (p.phase() !== 'guard' || p.pending(p.side + 1).length !== 1 || p.pending(2 - p.side).length) { a('① not a turn to relocate one guard'); return; } }
      else if (p.phase() !== 'move') { a('① not a normal move turn'); return; }
      if (E.judge(p).over) { a('① the game is over'); return; }
      const R = new Map(L.map(m => [m, recount(id, P.s, m)]));
      const goal = L.filter(m => R.get(m).k === 'ok');
      if (!P.ok.every(m => L.includes(m))) a('① an accepted move is not legal');
      if (P.best !== P.ok[0]) a('① best ≠ ok[0]');
      if (goal.length !== P.ok.length || !goal.every(m => P.ok.includes(m))) a(`① ok (${P.ok.map(m => E.name(p, m))}) ≠ the moves that do it (${goal.map(m => E.name(p, m))})`);
      if (P.ok.length !== 1) a(`② ${P.ok.length} accepted moves`);
      const wrong = L.length - goal.length;
      if (L.length < (id === 'b_finish' ? 4 : id === 's_win2' ? 6 : 10)) a(`③ ${L.length} legal moves`);
      if (wrong < 3) a(`③ ${wrong} wrong moves`);
      if (goal.length * 3 > L.length) a(`③追72 ${goal.length} of ${L.length} moves right`);
      const H = F.hint(E, id, P.s);
      if (H.length < 2) a(`③追52 the hint rings ${H.length} piece(s)`);
      if (!H.includes(E.mFrom(P.best))) a('⑧ the hint does not ring the answer\'s piece');
      let nearN = 0;
      if (id === 'b_step') {
        if (L.some(m => sandwiches(p, m).length)) a('④ the side to move can capture (not a step lesson)');
        if (E.RING[p.queen(p.side + 1)] <= 1) a('④ the queen is on ring 1 (a throne move)');
        const inw = L.filter(m => R.get(m).k !== 'side'), traps = inw.filter(m => R.get(m).k === 'trap');
        if (inw.some(m => R.get(m).k === 'trapOther')) a('④ a step inwards leaves another piece to be sandwiched');
        if (traps.length < 2) a(`④ ${traps.length} sandwiched steps inwards`);
        if (L.length - inw.length < 3) a(`④ ${L.length - inw.length} steps along a ring`);
        nearN = traps.length;
      } else if (id === 'b_throne') {
        const me = p.side + 1, qn = p.queen(me);
        if (L.some(m => sandwiches(p, m).length)) a('④ the side to move can capture (not a throne lesson)');
        if (qn < 0 || p.captured(qn) || E.RING[qn] > 2 || E.RING[qn] < 1) a('④ the queen is not on ring 1 or 2');
        if (p.at(E.CENTER)) a('④ the throne is not empty');
        const qm = L.filter(m => E.mFrom(m) === qn), inw = qm.filter(m => R.get(m).k !== 'side'), traps = inw.filter(m => R.get(m).k === 'trap');
        if (inw.some(m => R.get(m).k === 'trapOther')) a('④ a step inwards leaves another piece to be sandwiched');
        if (E.RING[qn] === 2) { if (!traps.length) a('④ no sandwiched step of the queen inwards'); if (inw.length - traps.length !== 1) a('④ a step of the queen inwards that is neither the answer nor sandwiched'); }
        if (E.RING[qn] === 1 && !E.NB[E.CENTER].some(c => p.owner(c) === 3 - me)) a('④ no enemy piece next to the throne');
        nearN = traps.length + qm.filter(m => R.get(m).k === 'side').length;
      } else if (id === 'b_reloc') {
        const T = refThreats(P.s), vs = new Set(T.flatMap(x => x[1])), cell = E.mTo(P.best);
        if (!T.length) a('④ the enemy has no capture to block');
        if (!T.every(([r]) => E.mTo(r) === cell)) a('④ an enemy capture steps into another cell than the answer\'s');
        if (E.RING[cell] !== 5) a('④ the answer is not an edge cell');
        if (vs.size !== 1 || [...vs].some(v => p.isQueen(v))) a('④ the enemy\'s capture does not take one guard');
        if (goal.length && !R.get(goal[0]).block) a('④ the answer does not block the enemy\'s capture');
        const traps = L.filter(m => R.get(m).k === 'trap');
        if (!traps.length) a('④ no relocation sandwiched at once');
        for (const m of L) if (R.get(m).k === 'open' && !R.get(m).vs.every(v => vs.has(v))) a('④ a relocation opens another capture');
        nearN = traps.length;
      } else if (id === 'b_safe') {
        const T = refThreats(P.s), vs = new Set(T.flatMap(x => x[1])), v = [...vs][0];
        if (L.some(m => sandwiches(p, m).length)) a('④ the side to move can capture (not a defence lesson)');
        if (!T.length) a('④ the enemy has no capture to defend against');
        if (vs.size !== 1 || p.isQueen(v)) a('④ the enemy\'s capture does not take one guard');
        for (const m of L) if (R.get(m).k === 'left' && !R.get(m).vs.every(x => x === v)) a(`④ ${E.name(p, m)} opens another capture`);
        if (goal.length && (E.mFrom(goal[0]) === v) === !!R.get(goal[0]).block) a('④ the answer neither only moves the guard in danger away nor only blocks');
        const traps = L.filter(m => R.get(m).k === 'trap');
        if (!traps.length) a('④ no move whose piece is sandwiched at once');
        if (goal.length && E.judge(p.clone().play(goal[0])).over) a('① the answer ends the game');
        nearN = traps.length;
      } else if (id === 's_double') {
        const c = goal.length ? sandwiches(p, goal[0]) : [];
        if (c.length !== 2 || c.some(v => p.isQueen(v))) a('④ the answer does not take two guards');
        const ones = L.filter(m => R.get(m).k === 'one');
        if (ones.length < 2) a(`④ ${ones.length} moves that capture one piece`);
        if (ones.some(m => p.isQueen(R.get(m).c[0]))) a('④ a one-piece capture takes the queen');
        if (L.some(m => E.judge(p.clone().play(m)).over)) a('④ a move ends the game');
        nearN = ones.length;
      } else if (id === 's_win2') {
        const me = p.side + 1, holes = E.INNER.filter(i => !p.at(i));
        if (!p.onThrone(me)) a('④ the queen is not on the throne');
        if (holes.length !== 2 || E.INNER.some(i => p.at(i) && p.owner(i) !== me)) a('④ not two empty cells round the throne with your guards on the others');
        const out2 = []; for (let i = 0; i < N; i++) if (p.owner(i) === me && !p.isQueen(i) && E.RING[i] !== 1) out2.push(i);
        if (out2.length !== 2 || out2.some(i => E.RING[i] !== 2)) a('④ the two guards outside are not one step out');
        const g = E.duelGood(P.s, [], 2); if (!g || g.length !== P.ok.length || !g.every(m => P.ok.includes(m))) a(`① duelGood(2) gives ${g ? g.map(m => E.name(p, m)) : 'null'}`);
        const ps = E.Pos.from({ b: P.s.b, side: 3 - P.s.side, n: P.s.n }), thr = new Set(ps.moves().flatMap(r => sandwiches(ps, r)));
        if (thr.size !== 1 || !goal.length || !thr.has(E.mFrom(goal[0]))) a('④ the enemy (the turn passed) does not threaten the answer\'s guard alone');
        if (L.some(m => ['win', 'lose', 'other'].includes(R.get(m).k))) a('④ a move ends the game or is stopped another way than a capture');
        const fills = L.filter(m => R.get(m).k === 'cap');
        if (!fills.length) a('④ no refuted fill');
        for (const m of fills) { const q2 = p.clone().play(m), rest = out2.filter(i => i !== E.mFrom(m)); if (R.get(m).vs.some(v => !rest.includes(v)) || rest.some(i => q2.owner(i) !== me)) a(`④ ${E.name(p, m)}: the piece captured is not the guard left outside`); }
        nearN = fills.length;
      } else if (id === 's_tempo') {
        const caps = L.filter(m => sandwiches(p, m).length);
        if (caps.some(m => sandwiches(p, m).length !== 1 || p.isQueen(sandwiches(p, m)[0]))) a('④ a capture takes the queen or two pieces');
        if (goal.length && E.RING[sandwiches(p, goal[0])[0]] > 2) a('④ the answer\'s guard is not on ring 1 or 2');
        const outs = L.filter(m => R.get(m).k === 'outer');
        if (!outs.length) a('④ no capture of a guard farther out');
        if (L.some(m => E.judge(p.clone().play(m)).over)) a('④ a move ends the game');
        nearN = outs.length;
      } else if (id === 's_best') {
        const me = p.side + 1, en = 3 - me, ps = E.Pos.from({ b: P.s.b, side: 3 - P.s.side, n: P.s.n });
        if (L.some(m => sandwiches(p, m).length)) a('④ the side to move can capture (not a no-opening lesson)');
        if (ps.phase() !== 'move' || ps.moves().some(r => sandwiches(ps, r).length)) a('④ the enemy (the turn passed) can already capture');
        const traps = L.filter(m => R.get(m).k === 'trap'), opens = L.filter(m => R.get(m).k === 'open');
        if (!traps.length) a('④ no move whose piece is sandwiched at once');
        if (!opens.length) a('④ no move that opens a capture of another piece');
        for (const m of opens) { const f0 = E.mFrom(m); for (const r of R.get(m).reps) { const t0 = E.mTo(r); if (!(t0 === f0 || p.trapped(t0, en))) a(`④ ${E.name(p, m)}: the enemy's capture does not come in through the cell left behind`); } }
        if (goal.length && !E.NB[E.mFrom(goal[0])].some(x => x >= 0 && p.owner(x) === en)) a('④ the answer\'s piece is not next to an enemy piece');
        if (L.some(m => E.judge(p.clone().play(m)).over)) a('④ a move ends the game');
        nearN = opens.length;
      } else if (id === 'b_finish') {
        const me = p.side + 1, ring = E.NB[E.CENTER], gaps = ring.filter(c => !p.at(c));
        if (!(p.owner(E.CENTER) === me && p.isQueen(E.CENTER))) a('④ the queen is not on the throne');
        if (gaps.length !== 1 || ring.filter(c => p.owner(c) === me && !p.isQueen(c) && !p.captured(c)).length !== 5) a('④ not five guards round the queen and one empty cell');
        if (L.some(m => sandwiches(p, m).length)) a('④ the side to move can capture (not a finishing lesson)');
        if (goal.length && E.RING[E.mFrom(goal[0])] !== 2) a('④ the answer does not come in from ring 2');
        const sh = L.filter(m => R.get(m).k === 'shift');
        if (sh.length !== 2) a(`④ ${sh.length} slides of a guard next to the throne into the gap`);
        if (!L.some(m => R.get(m).k === 'away')) a('④ no move of the sixth guard along its ring');
        nearN = sh.length;
      } else if (id === 's_block') {
        const me = p.side + 1, en = 3 - me, ring = E.NB[E.CENTER], gaps = ring.filter(c => !p.at(c)), W = refWins(P.s), inc = new Set(W.map(E.mFrom));
        if (!(p.owner(E.CENTER) === en && p.isQueen(E.CENTER))) a('④ the enemy queen is not on the throne');
        if (gaps.length !== 1 || ring.filter(c => p.owner(c) === en && !p.captured(c)).length !== 5) a('④ not five enemy guards round her and one empty cell');
        const h = gaps[0];
        if (h != null && ![0, 1, 2].some(dd => { const x = E.NB[h][dd], y = E.NB[h][dd + 3]; return x >= 0 && y >= 0 && p.owner(x) === en && p.owner(y) === en; })) a('④ the empty cell is not between two enemy pieces in a line');
        if (L.some(m => E.mTo(m) === h)) a('④ a move of the mover\'s enters the empty cell');
        if (!W.length) a('④ the enemy does not win at once');
        const c = goal.length ? sandwiches(p, goal[0]) : [];
        if (c.length !== 1 || p.isQueen(c[0]) || !inc.has(c[0])) a('④ the answer does not capture the incoming guard');
        const next = L.filter(m => E.NB[E.mTo(m)].some(x => inc.has(x)));
        if (new Set(next.map(E.mFrom)).size < 2) a('④ fewer than 2 pieces can move next to the incoming guard');
        const nearM = next.filter(m => R.get(m).k !== 'ok');
        if (!nearM.length) a('④ no move next to the incoming guard without a capture');
        if (L.some(m => E.judge(p.clone().play(m)).over)) a('④ a move ends the game');
        nearN = nearM.length;
      } else if (id === 's_queencap') {
        const me = p.side + 1, en = 3 - me;
        if (!(p.owner(E.CENTER) === en && p.isQueen(E.CENTER) && !p.captured(E.CENTER))) a('④ the enemy queen is not on the throne');
        for (let i = 0; i < N; i++) { if (p.captured(i)) a(`④ a captured piece on ${E.sqName(i)}`); else if (p.at(i) && i !== E.CENTER && p.trapped(i, p.owner(i))) a(`④ ${E.sqName(i)} sits uncaptured between two enemy pieces`); }
        const c = goal.length ? sandwiches(p, goal[0]) : [];
        if (c.length !== 1 || c[0] !== E.CENTER) a('④ the answer does not capture the queen only');
        const touch = L.filter(m => R.get(m).k === 'touch'), guard = L.filter(m => R.get(m).k === 'guard');
        if (touch.some(m => R.get(m).end === 'mine')) a('① a step into ring 1 with a piece of yours across (a capture missed by the recount)');
        if (touch.length < 2) a(`④ ${touch.length} steps into ring 1 without a capture`);
        if (!touch.some(m => R.get(m).end === 'empty')) a('④ no step into ring 1 with the cell across the throne empty');
        if (new Set(L.filter(m => E.RING[E.mTo(m)] === 1).map(E.mFrom)).size < 2) a('④ fewer than 2 pieces can step into ring 1');
        if (L.some(m => E.judge(p.clone().play(m)).over)) a('④ a move ends the game');
        nearN = touch.length + guard.length;
      } else if (id === 'b_capture') {
        const c = goal.length ? sandwiches(p, goal[0]) : [];
        if (c.length !== 1 || p.isQueen(c[0])) a('④ the answer does not take one guard');
        const touch = L.filter(m => R.get(m).k === 'touch');
        if (touch.length < 2) a(`④ ${touch.length} moves next to an enemy piece`);
        if (touch.some(m => R.get(m).ends.includes('mine'))) a('① a touch with a piece of yours beyond (a capture missed by the recount)');
        nearN = touch.length;
      }
      const dd = wrong + 2 * nearN;
      if (id === 'b_finish' ? dd < prevD : dd <= prevD) a(`⑥ d ${dd} not above the problem before's ${prevD}`);
      prevD = dd;
      // ⑤
      for (const o of all) if (o.tag !== id + '#' + q && near({ b: P.s.b, side: P.s.side }, o)) a(`⑤ the same as / 4 cells from ${o.tag}`);
      // ⑦⑧ the words for every legal move
      for (const m of L) {
        const r = R.get(m), fx = F.fact(E, id, P.s, m), right = r.k === 'ok', nm = E.name(p, m);
        if ((fx.k === 'ok') !== right) { a(`⑦ ls-facts calls ${nm} ${fx.k}, the board ${r.k}`); continue; }
        if (id === 'b_step' && !right && fx.k !== r.k) a(`⑦ ls-facts calls ${nm} ${fx.k}, the board ${r.k}`);
        if (id === 'b_throne' && !right && fx.k !== r.k) a(`⑦ ls-facts calls ${nm} ${fx.k}, the board ${r.k}`);
        if (id === 'b_throne' && right && fx.throne !== r.throne) a(`⑦ ${nm}: ls-facts and the board differ on the throne`);
        if ((id === 'b_step' || id === 'b_throne') && fx.k === 'trap' && !r.reps.includes(fx.rp)) a(`⑦ ${nm}: the gold move does not capture the moved piece`);
        if (id === 's_win2' && (fx.k !== r.k || (fx.k === 'cap' && (!r.reps.includes(fx.rp) || !r.vs.includes(fx.v))))) a(`⑦ ls-facts calls ${nm} ${fx.k}, the board ${r.k}`);
        if (id === 's_best' && (fx.k !== r.k || (fx.k !== 'ok' && !r.reps.includes(fx.rp)) || (fx.k === 'open' && (!r.vs.includes(fx.v) || fx.v === E.mTo(m))))) a(`⑦ ls-facts calls ${nm} ${fx.k}, the board ${r.k}`);
        if (id === 's_tempo' && (fx.k !== r.k || (fx.k !== 'none' && (fx.v !== r.c[0] || fx.ring !== r.ring)))) a(`⑦ ls-facts calls ${nm} ${fx.k}, the board ${r.k}`);
        if (id === 's_double' && (fx.k !== r.k || (fx.k === 'one' && fx.v !== r.c[0]) || (fx.k === 'ok' && fx.c !== r.c.length))) a(`⑦ ls-facts calls ${nm} ${fx.k}, the board ${r.k}`);
        if (id === 'b_capture' && !right && fx.k !== r.k) a(`⑦ ls-facts calls ${nm} ${fx.k}, the board ${r.k}`);
        if (id === 'b_finish' && (fx.k !== r.k || (fx.k === 'shift' && fx.v !== r.v))) a(`⑦ ls-facts calls ${nm} ${fx.k}, the board ${r.k}`);
        if (id === 's_block' && (fx.k !== r.k || (right && fx.v !== r.c[0]) || (!right && !r.reps.includes(fx.rp)))) a(`⑦ ls-facts calls ${nm} ${fx.k} (gold ${fx.rp}), the board ${r.k}`);
        if (id === 's_queencap' && (fx.k !== r.k || (fx.k === 'guard' && !r.c.includes(fx.v)) || (fx.k === 'touch' && (fx.across !== r.across || fx.end !== r.end)))) a(`⑦ ls-facts calls ${nm} ${fx.k}${fx.end ? '/' + fx.end : ''}, the board ${r.k}${r.end ? '/' + r.end : ''}`);
        if (id === 'b_safe' && !right && fx.k !== r.k) a(`⑦ ls-facts calls ${nm} ${fx.k}, the board ${r.k}`);
        if (id === 'b_safe' && right && !!fx.block !== !!r.block) a(`⑦ ${nm}: ls-facts and the board differ on the block`);
        if (id === 'b_safe' && fx.k === 'trap' && !r.reps.includes(fx.rp)) a(`⑦ ${nm}: the gold move does not capture the moved piece`);
        if (id === 'b_safe' && fx.k === 'left' && (!r.reps.includes(fx.rp) || !r.vs.includes(fx.v) || fx.v === E.mTo(m))) a(`⑦ ${nm}: the gold move does not capture the guard in danger`);
        if (id === 'b_reloc' && !right && fx.k !== r.k) a(`⑦ ls-facts calls ${nm} ${fx.k}, the board ${r.k}`);
        if (id === 'b_reloc' && fx.k === 'trap' && !r.reps.includes(fx.rp)) a(`⑦ ${nm}: the gold move does not capture the relocated guard`);
        if (id === 'b_reloc' && fx.k === 'open' && (!r.reps.includes(fx.rp) || !r.vs.includes(fx.v) || fx.v === E.mTo(m))) a(`⑦ ${nm}: the gold move does not capture another guard`);
        if (id === 'b_capture' && fx.k === 'touch' && (r.ends.length === 1 ? fx.end !== r.ends[0] : fx.end !== 'mixed')) a(`⑦ ${nm}: the cells beyond are ${r.ends}, the words ${fx.end}`);
        const kind = right ? null : id === 's_best' ? (r.k === 'open' ? 'bopen' : 'btrap') : id === 's_tempo' ? (r.k === 'outer' ? 'tout' : 'tnone') : id === 's_queencap' ? (r.k === 'guard' ? 'qguard' : r.k === 'touch' ? (r.end === 'enemy' ? 'qtouchX' : 'qtouchE') : 'qnone') : id === 's_win2' ? (r.k === 'slow' ? 'wslow' : 'wcap') : id === 'b_finish' ? (r.k === 'shift' ? 'fshift' : 'faway') : id === 's_block' ? (r.k === 'touch' ? 'btouch' : 'bnone') : id === 's_double' ? (r.k === 'one' ? 'done' : 'dnone') : id === 'b_safe' ? (r.k === 'trap' ? 'strap' : 'sleft') : id === 'b_reloc' ? (r.k === 'trap' ? 'rtrap' : 'ropen') : id === 'b_step' ? r.k : id === 'b_throne' ? { guard: 'guard', side: 'qside', trap: 'qtrap' }[r.k] : r.k === 'touch' ? (r.ends.length === 1 ? r.ends[0] : 'mixed') : 'none';
        // ja: every line of the list it picks
        for (let k = 0; k < 6; k++) {
          const h = LS.sayText(id, P, m, 'ja', k), tx = h.replace(/<[^>]+>/g, '');
          if (/\{\w+\}/.test(h)) a(`⑧ ja ${nm}: a placeholder left — ${tx}`);
          if (right) {
            if (!PRAISE.test(tx)) a(`⑧ ja ${nm}: no praise on the right move`);
            if (id === 'b_finish' && !(/勝ち/.test(tx) && /6/.test(tx))) a(`⑧ ja ${nm}: the words do not say six guards and the win — ${tx}`);
            if (id === 's_block' && !(/置き直し/.test(tx) && /(捕まえ|捕獲)/.test(tx))) a(`⑧ ja ${nm}: the words do not say the capture and the relocation — ${tx}`);
            if (id === 's_queencap' && !(/女王/.test(tx) && /(捕まえ|捕獲|捕まっ)/.test(tx) && /(置き直し|王座から追い出|王座が空|王座を出)/.test(tx))) a(`⑧ ja ${nm}: the words do not say the queen captured and leaving the throne — ${tx}`);
            if (id === 's_win2' && !/相手/.test(tx)) a(`⑧ ja ${nm}: the words do not say the enemy cannot stop it — ${tx}`);
            if (id === 's_best' && !/何も(はさめ|捕ま)/.test(tx)) a(`⑧ ja ${nm}: the words do not say nothing can be sandwiched — ${tx}`);
            if (id === 's_tempo' && !/内側|奥|王座に近い|王座のそば/.test(tx)) a(`⑧ ja ${nm}: the words do not say the guard was the innermost — ${tx}`);
            if (id === 's_double' && !/2枚/.test(tx)) a(`⑧ ja ${nm}: the words do not say two pieces — ${tx}`);
            if (id === 'b_safe' && (r.block ? !/ふさ|先回り/.test(tx) : !/逃|動かして守|動かせた/.test(tx))) a(`⑧ ja ${nm}: the words do not say how it was saved — ${tx}`);
            if (id === 'b_throne' && (r.throne ? !/王座に(座|一番乗り)|真ん中/.test(tx) || /あと1歩|となりの輪|となりへ|目の前|1の輪へ入/.test(tx) : !/あと1歩|となりの輪|となりへ|目の前|1の輪へ入/.test(tx) || /王座に座/.test(tx))) a(`⑧ ja ${nm}: the words do not say where the queen is — ${tx}`);
            continue;
          }
          if (CLOSE.test(tx)) a(`追66 ja ${nm}: a closeness word on a 0-point move — ${tx}`);
          if (PRAISE.test(tx.replace(/内側へ進んだのはいいね/, ''))) a(`追20 ja ${nm}: praise after a wrong move — ${tx}`);
          if (!JA_NEED[kind].test(tx)) a(`⑧ ja ${nm} (${kind}): the words do not say it — ${tx}`);
          if (!/緑/.test(tx)) a(`⑧ ja ${nm}: the green answer is not named`);
        }
        for (const l of LANGS) {
          if (l === 'ja') continue;
          const h = LS.sayText(id, P, m, l, 0);
          if (!h || /\{\w+\}/.test(h)) a(`⑨ ${l} ${nm}: missing words or a placeholder left`);
          if (!right && !/ls-spot ng/.test(h)) a(`⑨ ${l} ${nm}: your move is not marked`);
          if ((fx.k === 'trap' || fx.k === 'open' || fx.k === 'left' || (id === 's_block' && !right) || fx.k === 'cap') && !/ls-spot hl/.test(h)) a(`⑨ ${l} ${nm}: the enemy's move is not marked`);
        }
      }
      // the ja questions / hints of the lesson: no coordinates (the 3D board has none)
    });
    // ⑨ the 2D keys
    const need = id === 's_best' ? { why: ['{m}'], ng: ['{x}', '{m}', '{r}'], ngOpen: ['{x}', '{m}', '{r}'], goal: [], hint: [] } : id === 's_tempo' ? { why: ['{m}'], ng: ['{x}', '{m}'], ngOuter: ['{x}', '{m}'], goal: [], hint: [] } : id === 's_queencap' ? { why: ['{m}'], ng: ['{x}', '{m}'], ngTouch: ['{x}', '{m}'], ngGuard: ['{x}', '{m}'], goal: [], hint: [] } : id === 's_win2' ? { why: ['{m}'], ng: ['{x}', '{m}', '{r}'], ngSlow: ['{x}', '{m}'], goal: [], hint: [] } : id === 'b_finish' ? { why: ['{m}'], ng: ['{x}', '{m}'], ngAway: ['{x}', '{m}'], goal: [], hint: [] } : id === 's_block' ? { why: ['{m}'], ng: ['{x}', '{m}', '{r}'], ngTouch: ['{x}', '{m}', '{r}'], goal: [], hint: [] } : id === 's_double' ? { why: ['{m}'], ng: ['{x}', '{m}'], ngOne: ['{x}', '{m}'], goal: [], hint: [] } : id === 'b_safe' ? { why: ['{m}'], ng: ['{x}', '{m}', '{r}'], ngLeft: ['{x}', '{m}', '{r}'], goal: [], hint: [] } : id === 'b_reloc' ? { why: ['{m}'], ng: ['{x}', '{m}', '{r}'], ngOpen: ['{x}', '{m}', '{r}'], goal: [], hint: [] } : id === 'b_step' ? { why: ['{m}'], ng: ['{x}', '{m}', '{r}'], ngSide: ['{x}', '{m}'], goal: [], hint: [] } : id === 'b_throne' ? { why: ['{m}'], ng: ['{x}', '{m}', '{r}'], ngSide: ['{x}', '{m}'], ngGuard: ['{x}', '{m}'], goal: [], hint: [] } : { why: ['{m}'], ng: ['{x}', '{m}'], ngTouch: ['{x}', '{m}'], goal: [], hint: [] };
    for (const l of LANGS) for (const [k, ph] of Object.entries(need)) { const v = (I18N[l] || {})['ls.' + id + '.' + k]; if (!v) add(id, 0, `⑨ ${l} has no ls.${id}.${k}`); else for (const x of ph) if (!v.includes(x)) add(id, 0, `⑨ ${l} ls.${id}.${k} without ${x}`); }
    for (const k of ['intro', 'ask', 'askLast', 'hint', 'w']) if (!JA[k] || !JA[k][id]) add(id, 0, `⑧ no ja ${k}`);
    for (const k of ['intro', 'ask', 'askLast', 'hint']) for (const t of [].concat(JA[k][id] || [])) if (/[1-5]\.\d{1,2}|\bT\b/.test(t)) add(id, 0, `⑧ ja ${k}: a cell name on the 3D board — ${t}`);
    // 追75 / 追14 the ramps
    (s.ramp || []).forEach((it, ri) => {
      const a = msg => add(id, 'ramp ' + (ri + 1), msg), p = E.Pos.from(it.s), L = p.moves(), byName = n => L.find(m => E.name(p, m) === n);
      if (it.k === 'try') {
        const okM = (it.ok || []).map(byName);
        if (okM.some(m => m == null)) a('追75 a right move is not a move of its board');
        const want = id === 's_queencap' ? L.filter(m => sandwiches(p, m).includes(E.CENTER)) : id === 's_block' ? L.filter(m => recount('s_block', it.s, m).k === 'ok') : id === 'b_safe' ? L.filter(m => { const q = p.clone().play(m); return !q.moves().some(r => sandwiches(q, r).length); }) : id === 'b_step' ? L.filter(m => E.RING[E.mTo(m)] === E.RING[E.mFrom(m)] - 1) : id === 'b_throne' ? L.filter(m => E.mTo(m) === E.CENTER) : L.filter(m => sandwiches(p, m).length);
        if (want.length !== okM.length || !want.every(m => okM.includes(m))) a(`追14 the right moves ≠ every move that does it (${want.map(m => E.name(p, m))})`);
        const lookOk = id === 's_queencap' ? new Set([...want.map(E.mFrom), ...want.map(m => E.at(-E.Q[E.mTo(m)], -E.RR[E.mTo(m)]))]) : id === 's_block' ? new Set(refWins(it.s).map(E.mFrom)) : id === 'b_safe' ? new Set(refThreats(it.s).flatMap(x => x[1])) : id === 'b_throne' ? new Set([E.CENTER, p.queen(p.side + 1)]) : id === 'b_capture' ? new Set(want.flatMap(m => sandwiches(p, m))) : new Set(want.map(E.mFrom));   // (b_step: the pieces that can step in; b_capture: the pieces to take)
        for (const c of it.look || []) if (!lookOk.has(c - 1)) a(`追14 look ${c} is not ${id === 'b_capture' ? 'a piece to take' : id === 'b_safe' ? 'the piece in danger' : 'a piece that can step in'}`);
      } else {
        if (id === 's_queencap') {   // the explain: 'ng' the queen on the throne; its line captures her
          for (const [c, k] of it.marks || []) if (k !== 'ng' || c - 1 !== E.CENTER || !p.isQueen(E.CENTER) || p.owner(E.CENTER) === p.side + 1) a(`追14 explain mark ${E.sqName(c - 1)} ${k} is not the enemy queen on the throne (ng)`);
          const m = (it.seq || []).length ? L.find(x => E.name(p, x) === it.seq[0]) : null;
          if (m == null || !sandwiches(p, m).includes(E.CENTER)) a('追14 the explain\'s line does not capture the queen');
        } else if (id === 's_win2') {   // 'ok' the two empty cells round the throne, 'ng' the guard the enemy could sandwich (the turn passed)
          const holes = new Set(E.INNER.filter(i => !p.at(i))), ps = E.Pos.from({ b: it.s.b, side: 3 - it.s.side, n: it.s.n }), thr = new Set(ps.moves().flatMap(r => sandwiches(ps, r)));
          for (const [c, k] of it.marks || []) if (k === 'ok' ? !holes.has(c - 1) : k === 'ng' ? !thr.has(c - 1) : true) a(`追14 explain mark ${E.sqName(c - 1)} ${k} is neither an empty cell round the throne (ok) nor the guard in danger (ng)`);
          if ((it.marks || []).filter(x => x[1] === 'ok').length !== holes.size || !(it.marks || []).some(x => x[1] === 'ng')) a('追14 the explain does not mark both empty cells and the guard in danger');
          if (E.duelMin(it.s, [], 3) !== 2) a('追14 the explain is not a win in two');
        } else if (id === 'b_finish') {   // the explain plays its line to the win; its 'ok' mark is the cell the last guard steps into
          let q = p, last = null;
          for (const n of it.seq || []) { const m = q.moves().find(x => E.name(q, x) === n); if (m == null) { a(`追14 ${n} is not legal`); return; } last = m; q = q.clone().play(m); }
          const j = E.judge(q);
          if (!(j.over && j.winner === p.side + 1 && j.why === 'throne')) a('追14 the explain\'s line does not end in the win');
          for (const [c, k] of it.marks || []) if (k !== 'ok' || last == null || c - 1 !== E.mTo(last)) a(`追14 explain mark ${E.sqName(c - 1)} ${k} is not the cell the last guard steps into`);
        } else if (id === 's_block') {   // the explain: 'x' the empty cell next to the throne, 'ng' the incoming guard; its line captures that guard
          const inc = new Set(refWins(it.s).map(E.mFrom)), gaps = E.NB[E.CENTER].filter(c => !p.at(c));
          for (const [c, k] of it.marks || []) if (k === 'x' ? !gaps.includes(c - 1) : k === 'ng' ? !inc.has(c - 1) : true) a(`追14 explain mark ${E.sqName(c - 1)} ${k} is neither the empty cell (x) nor the incoming guard (ng)`);
          const m = (it.seq || []).length ? L.find(x => E.name(p, x) === it.seq[0]) : null;
          if (m == null || !sandwiches(p, m).some(c => inc.has(c))) a('追14 the explain\'s line does not capture the incoming guard');
        } else if (id === 'b_safe') {
          const T = refThreats(it.s), vs = new Set(T.flatMap(x => x[1])), cells = new Set(T.map(([r]) => E.mTo(r)));
          for (const [c, k] of it.marks || []) if (k === 'ng' ? !vs.has(c - 1) : k === 'dash' ? !cells.has(c - 1) : true) a(`追14 explain mark ${E.sqName(c - 1)} ${k} is neither the piece in danger (ng) nor the enemy's cell (dash)`);
          if (!(it.marks || []).some(x => x[1] === 'ng')) a('追14 the explain does not mark the piece in danger');
        } else if (id === 'b_reloc') {
          for (const [c, k] of it.marks || []) if (k !== 'ng' || !p.captured(c - 1) || p.owner(c - 1) !== p.side + 1) a(`追14 explain mark ${E.sqName(c - 1)} ${k} is not the captured piece to relocate`);
          if (p.phase() !== 'guard') a('追14 the explain is not a turn to relocate a guard');
        } else if (id === 'b_throne') {
          const qn = p.queen(p.side + 1);
          for (const [c, k] of it.marks || []) if (k !== 'ok' || !(c - 1 === E.CENTER || c - 1 === qn)) a(`追14 explain mark ${E.sqName(c - 1)} ${k} is neither the throne nor the queen`);
        } else if (id === 'b_step') {
          const pcs = []; for (let i = 0; i < N; i++) if (p.owner(i) === p.side + 1 && !p.isQueen(i) && (it.marks || []).some(([c]) => E.NB[i].includes(c - 1))) pcs.push(i);
          if (pcs.length !== 1) { a(`追14 the explain's marks are round ${pcs.length} pieces`); return; }
          const from = pcs[0], dest = new Set(L.filter(m => E.mFrom(m) === from).map(E.mTo));
          for (const [c, k] of it.marks || []) { const i = c - 1; if (k === 'ok' && !dest.has(i)) a(`追14 'ok' mark ${E.sqName(i)} is not a step of the piece`); else if (k === 'ng' && !(E.RING[i] === E.RING[from] + 1 && E.NB[from].includes(i))) a(`追14 'ng' mark ${E.sqName(i)} is not a cell one ring out`); else if (k !== 'ok' && k !== 'ng') a(`追14 mark class ${k} (the 2D draws only ok / ng)`); }
          if (dest.size !== (it.marks || []).filter(x => x[1] === 'ok').length) a('追14 not every step of the piece is marked');
        } else if (id === 'b_capture') {
          let q = p; const took = new Set();
          for (const n of it.seq || []) { const m = q.moves().find(x => E.name(q, x) === n); if (m == null) { a(`追14 ${n} is not legal`); return; } sandwiches(q, m).forEach(x => took.add(x)); q = q.clone().play(m); }
          for (const [c, k] of it.marks || []) if (k === 'ng' && !took.has(c - 1)) a(`追14 the red mark ${E.sqName(c - 1)} is not the piece taken`);
        }
      }
    });
  }
  // ⑨ the 2D wiring
  const app = fs.readFileSync(path.join(ROOT, 'board/agon/app.js'), 'utf8'), html = fs.readFileSync(path.join(ROOT, 'board/agon/index.html'), 'utf8');
  if (!/AgonLsFacts\.key\(/.test(app) || !/AgonLsFacts\.hint\(/.test(app)) add('2D', 0, '⑨ board/agon/app.js does not word / hint through AgonLsFacts');
  if (!/<script src="ls-facts\.js\?v=/.test(html)) add('2D', 0, '⑨ board/agon/index.html does not load ls-facts.js');
  if (/'ls\.' \+ s\.id \+ '\.ng', \{ m: mvIn\(pos0, best\)/.test(app)) add('2D', 0, '⑨ the 2D words a wrong move with the answer as {m} only');
  return { out };
}
function selftest() {
  const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'board/agon/lessons.json'), 'utf8'));
  const cases = [
    ['the answer changed', d => { const P = d.steps.find(s => s.id === 'b_step').problems[0]; const p = E.Pos.from(P.s); const m = p.moves().find(x => x !== P.best); P.ok = [m]; P.best = m; }],
    ['b_throne: a guard move as the answer', d => { const P = d.steps.find(s => s.id === 'b_throne').problems[2]; const p = E.Pos.from(P.s); const m = p.moves().find(x => !p.isQueen(E.mFrom(x))); P.ok = [m]; P.best = m; }],
    ['a wrong move accepted', d => { const P = d.steps.find(s => s.id === 'b_capture').problems[1]; const p = E.Pos.from(P.s); P.ok.push(p.moves().find(x => x !== P.best)); }],
    ['two problems swapped', d => { const s = d.steps.find(s => s.id === 'b_capture'); [s.problems[0], s.problems[4]] = [s.problems[4], s.problems[0]]; }],
    ['a mirrored copy', d => { const s = d.steps.find(s => s.id === 'b_step'); const P = JSON.parse(JSON.stringify(s.problems[1])); P.s.b = sym(P.s.b, MAPS[7], false); s.problems[2] = P; }],
    ['b_reloc: a sandwiched cell as the answer', d => { const P = d.steps.find(s => s.id === 'b_reloc').problems[1]; const m = E.Pos.from(P.s).moves().find(x => F.fact(E, 'b_reloc', P.s, x).k === 'trap'); P.ok = [m]; P.best = m; }],
    ['b_safe: a move that leaves the guard in danger as the answer', d => { const P = d.steps.find(s => s.id === 'b_safe').problems[3]; const m = E.Pos.from(P.s).moves().find(x => F.fact(E, 'b_safe', P.s, x).k === 'left'); P.ok = [m]; P.best = m; }],
    ['b_safe: the explain marks the wrong cell', d => { const r = d.steps.find(s => s.id === 'b_safe').ramp.find(x => x.k === 'explain'); r.marks[0][0] = 1; }],
    ['b_finish: a sliding guard as the answer', d => { const P = d.steps.find(s => s.id === 'b_finish').problems[2]; const m = E.Pos.from(P.s).moves().find(x => F.fact(E, 'b_finish', P.s, x).k === 'shift'); P.ok = [m]; P.best = m; }],
    ['b_finish: the explain marks another cell', d => { const r = d.steps.find(s => s.id === 'b_finish').ramp.find(x => x.k === 'explain'); r.marks[0][0] = 46; }],
    ['b_finish: d falls', d => { const s = d.steps.find(s => s.id === 'b_finish'); [s.problems[0], s.problems[4]] = [s.problems[4], s.problems[0]]; }],
    ['s_block: a move next to the incoming guard as the answer', d => { const P = d.steps.find(s => s.id === 's_block').problems[1]; const m = E.Pos.from(P.s).moves().find(x => F.fact(E, 's_block', P.s, x).k === 'touch'); P.ok = [m]; P.best = m; }],
    ['s_block: the explain marks the wrong cell', d => { const r = d.steps.find(s => s.id === 's_block').ramp.find(x => x.k === 'explain'); r.marks[1][0] = 1; }],
    ['s_double: a one-piece capture as the answer', d => { const P = d.steps.find(s => s.id === 's_double').problems[2]; const m = E.Pos.from(P.s).moves().find(x => F.fact(E, 's_double', P.s, x).k === 'one'); P.ok = [m]; P.best = m; }],
    ['s_queencap: a step into ring 1 without a capture as the answer', d => { const P = d.steps.find(s => s.id === 's_queencap').problems[3]; const m = E.Pos.from(P.s).moves().find(x => F.fact(E, 's_queencap', P.s, x).k === 'touch'); P.ok = [m]; P.best = m; }],
    ['s_queencap: a guard capture accepted too', d => { const P = d.steps.find(s => s.id === 's_queencap').problems[2]; P.ok.push(E.Pos.from(P.s).moves().find(x => F.fact(E, 's_queencap', P.s, x).k === 'guard')); }],
    ['s_queencap: the try looks at an empty cell', d => { const r = d.steps.find(s => s.id === 's_queencap').ramp.find(x => x.k === 'try'); r.look = [56]; }],
    ['s_win2: the refuted fill as the answer', d => { const P = d.steps.find(s => s.id === 's_win2').problems[1]; const m = E.Pos.from(P.s).moves().find(x => F.fact(E, 's_win2', P.s, x).k === 'cap'); P.ok = [m]; P.best = m; }],
    ['s_win2: the explain marks the wrong guard', d => { const r = d.steps.find(s => s.id === 's_win2').ramp.find(x => x.k === 'explain'); r.marks[2][0] = 46; }],
    ['s_tempo: a capture of a guard farther out as the answer', d => { const P = d.steps.find(s => s.id === 's_tempo').problems[3]; const m = E.Pos.from(P.s).moves().find(x => F.fact(E, 's_tempo', P.s, x).k === 'outer'); P.ok = [m]; P.best = m; }],
    ['s_best: a move that opens a capture as the answer', d => { const P = d.steps.find(s => s.id === 's_best').problems[2]; const m = E.Pos.from(P.s).moves().find(x => F.fact(E, 's_best', P.s, x).k === 'open'); P.ok = [m]; P.best = m; }],
    ['s_best: a sandwiched move accepted too', d => { const P = d.steps.find(s => s.id === 's_best').problems[0]; P.ok.push(E.Pos.from(P.s).moves().find(x => F.fact(E, 's_best', P.s, x).k === 'trap')); }],
    ['s_best: d falls', d => { const s = d.steps.find(s => s.id === 's_best'); [s.problems[1], s.problems[3]] = [s.problems[3], s.problems[1]]; }],
    ['a ramp move that is not legal', d => { const r = d.steps.find(s => s.id === 'b_capture').ramp.find(x => x.k === 'try'); r.ok[0] = '5.1-4.1x'; }],
  ];
  let bad = 0;
  for (const [name, f] of cases) { const d = JSON.parse(JSON.stringify(base)); f(d); const n = verify({ data: d }).out.length; console.log((n ? 'detected' : 'MISSED  ') + ' — ' + name + ` (${n})`); if (!n) bad++; }
  // the words
  { const JA = JSON.parse(JSON.stringify(LS.JA)); JA.n.trap[0] = '赤の手は惜しかった。緑の手なら安全。'; const n = verify({ ja: JA }).out.length; const o = LS.JA.n.trap.slice(); LS.JA.n.trap[0] = JA.n.trap[0]; const n2 = verify().out.length; LS.JA.n.trap.splice(0, 5, ...o); console.log((n2 ? 'detected' : 'MISSED  ') + ` — a ja line that does not say the gold move (${n2})`); if (!n2) bad++; }
  { const I = loadI18n(); delete I.fr['ls.b_step.ngSide']; const n = verify({ i18n: I }).out.length; console.log((n ? 'detected' : 'MISSED  ') + ` — a 2D key missing (${n})`); if (!n) bad++; }
  return bad;
}
if (require.main === module) {
  if (process.argv.includes('--selftest')) { process.exit(selftest() ? 1 : 0); }
  const r = verify();
  let probs = 0; for (const id of LS.READY) { const s = JSON.parse(fs.readFileSync(path.join(ROOT, 'board/agon/lessons.json'), 'utf8')).steps.find(x => x.id === id); probs += s ? s.problems.length : 0; }
  const badQ = new Set(r.out.filter(o => typeof o.q === 'number' && o.q > 0).map(o => o.id + '#' + o.q));
  for (const o of r.out) console.log(`${o.id} ${o.q}: ${o.msg}`);
  console.log(`agon lessons (3D READY ${LS.READY.join(' ')}): ${probs - badQ.size} of ${probs} problems pass` + (r.out.length ? `, ${r.out.length} issue(s)` : ''));
  process.exit(r.out.length ? 1 : 0);
}
module.exports = { verify, selftest };
