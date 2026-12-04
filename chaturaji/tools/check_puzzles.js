/* チャトラジ — パズルの全数検証: node chaturaji/tools/check_puzzles.js
   全問で、目の決まったその番の手の組（0〜2手、E.plans）を全部作り直して、
   ①保存した答えが目標（king 敵の王を取る／max n 点取る＝最大／boat 舟の勝利／safe 番の終わりに王が狙われていない）を満たす
   ②max の n がその局面の最大 ③答えの数 k・手の組の数 of が保存どおり ④端の歩兵は「成れないので待っている」ものだけ（ルールどおり）・王は1軍1つ
   ⑤「貪欲な手」（いちばん大きい駒を取る手を2回）で解けない問題の割合（テーマごと、30%以上を求める）を確かめる。 */
const E = require('../engine.js'), P = require('../puzzles.json');
let ng = 0, n = 0; const bad = m => { ng++; console.log('NG', m); };
// (the state as the pages' pzStateOf builds it)
function load(p) { const s = E.newGame('biruni', null, 1); s.b = Int8Array.from(p.b); s.turn = 3; s.ph = 'roll'; s.ctrl = [0, 1, 2, 3].map(k => E.kingOn(s, k) ? k : -1); s.kc = s.ctrl.map(c => c < 0 ? 1 : 0); E.roll(s, p.d); return s; }
function facts(s, p) {
  const st = p.s, me = 3, king = [0, 1, 2].some(k => !E.friend(s, k, me) && E.kingOn(s, k) && !E.kingOn(st, k)), pts = st.pts[me] - s.pts[me];
  let boat = false; { const c = E.clone(s); for (const m of p.ms) { const mm = E.moves(c).find(x => x.f === m.f && x.t === m.t && x.pr === m.pr); if (!mm) break; if (E.apply(c, mm).boat) boat = true; } }
  const k = E.kingSq(st, me); let safe = k >= 0;
  if (safe) for (let i = 0; i < 64; i++) { const v = st.b[i]; if (!v || E.friend(st, E.seatOf(v), me) || st.ctrl[E.seatOf(v)] < 0) continue; if (E.attacks(st, i, []).includes(k)) { safe = false; break; } }
  return { king, pts, boat, safe };
}
const goal = (g, f, nn) => g === 'king' ? f.king : g === 'max' ? f.pts >= nn : g === 'boat' ? f.boat : f.safe;
function greedy(s) { const c = E.clone(s), ms = []; for (let q = 0; q < 2; q++) { if (c.turn !== 3 || c.ph !== 'move') break; const mv = E.moves(c); if (!mv.length) break; let best = mv[0], bv = -1; for (const m of mv) { const v = c.b[m.t] ? E.VAL[E.typeOf(c.b[m.t])] : 0; if (v > bv) { bv = v; best = m; } } ms.push(best); E.apply(c, best); } if (c.turn === 3 && c.ph === 'move') E.pass(c); return { ms, s: c }; }
for (const th of P.themes) {
  let gfail = 0;
  for (const [i, p] of th.list.entries()) {
    n++; const s = load(p), id = th.id + '#' + (i + 1);
    if (s.ph !== 'move' || s.turn !== 3) { bad(id + ' 目が使えない'); continue; }
    for (let q = 0; q < 64; q++) { const v = s.b[q]; if (v && E.typeOf(v) === E.PA && E.edgeOf(E.seatOf(v), q) >= 0) { const pk = E.promoKinds(s, E.seatOf(v), q, q); if (pk && pk.length) bad(id + ' 成れるのに端で待つ歩兵'); } }
    for (let k = 0; k < 4; k++) if (E.count(s, k, E.K) > 1) bad(id + ' 王が2つ');
    const all = E.plans(s, 4000).map(pl => { if (!pl.s.done && pl.s.turn === s.turn && pl.s.ph === 'move') { const c = E.clone(pl.s); E.pass(c); pl.s = c; } return pl; }).map(pl => ({ pl, f: facts(s, pl) }));
    const mx = Math.max(...all.map(x => x.f.pts));
    if (th.id === 'max' && mx !== p.n) bad(id + ` 最大 ${mx} ≠ ${p.n}`);
    const ok = all.filter(x => goal(p.g, x.f, p.n));
    if (!ok.length) bad(id + ' 解がない');
    if (ok.length !== p.k || all.length !== p.of) bad(id + ` 解の数 ${ok.length}/${all.length} ≠ ${p.k}/${p.of}`);
    // the stored answer
    const c = E.clone(s); let good = true; for (const m of p.s) { const mm = E.moves(c).find(x => x.f === m.f && x.t === m.t && (x.pr | 0) === m.pr); if (!mm) { good = false; break; } E.apply(c, mm); }
    if (good && !c.done && c.turn === 3 && c.ph === 'move') E.pass(c);
    if (!good || !goal(p.g, facts(s, { ms: p.s, s: c }), p.n)) bad(id + ' 答えが目標を満たさない');
    const g = greedy(s); if (!goal(p.g, facts(s, g), p.n)) gfail++;
  }
  const r = gfail / th.list.length; console.log(`${th.id}: ${th.list.length}問、貪欲な手で解けない ${gfail}（${Math.round(r * 100)}%）`);
  if (r < .3) bad(th.id + ' 貪欲で解ける問題が7割を超える');
}
console.log(`${n}問、${ng ? ng + '件の問題' : 'すべて合格'}`); process.exit(ng ? 1 : 0);
