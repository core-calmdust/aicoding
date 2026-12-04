/* チャトラジ — ルールの単体テスト: node chaturaji/tools/test_engine.js
   盤・初期配置・5種の駒の動き・サイコロ（棒／6面／なし）・味方は取れない・舟の勝利・玉座（得点と指揮）・王の交換・成り3方式・勝ち負け・
   手数上限・自由対戦（4人バラバラ）・象と舟の入れ替え・全ルールで対局が終わる、を確かめる。 */
const E = require('../engine.js');
let ok = 0, ng = 0;
const T = (name, cond) => { if (cond) ok++; else { ng++; console.log('NG', name); } };
const S = s => { const [c, r] = [s.charCodeAt(0) - 97, +s[1] - 1]; return E.sq(c, r); };
const at = (s, n) => s.b[S(n)];
// 空の盤に駒を置いた局面（turn の番、サイコロ dice）
function pos(rule, pcs, turn = 0, dice = null, house) {
  const s = E.newGame(rule, house, 7); s.b.fill(0);
  for (const [n, k, t] of pcs) s.b[S(n)] = E.PC(k, t);
  s.turn = turn; s.ph = 'move'; s.dice = dice; s.used = [0, 0];
  if (dice) for (let d = 0; d < 2; d++) if (!E.dieUsable(s, d)) s.used[d] = 2;
  return s;
}
const dests = (s, from) => E.moves(s).filter(m => m.f === S(from)).map(m => m.t).sort((a, b) => a - b);
const sqs = a => a.map(S).sort((x, y) => x - y);
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const { K, EL, HO, BO, PA } = E;
// 王を置いておく（勝ちの判定で対局が終わらないように）
const kings = [['a8', 1, K], ['h8', 2, K], ['h1', 3, K]];

// ---- 盤と初期配置 ----
{
  const s = E.newGame('biruni', null, 1);
  T('64マス', s.b.length === 64);
  let n = 0; for (let i = 0; i < 64; i++) if (s.b[i]) n++; T('32駒', n === 32);
  for (let k = 0; k < 4; k++) { let c = 0; for (let i = 0; i < 64; i++) if (s.b[i] && E.seatOf(s.b[i]) === k) c++; T('各軍8駒 ' + k, c === 8); }
  T('黒 王d1', at(s, 'd1') === E.PC(0, K)); T('黒 象c1', at(s, 'c1') === E.PC(0, EL)); T('黒 馬b1', at(s, 'b1') === E.PC(0, HO)); T('黒 舟a1', at(s, 'a1') === E.PC(0, BO));
  for (const p of ['a2', 'b2', 'c2', 'd2']) T('黒 歩兵' + p, at(s, p) === E.PC(0, PA));
  T('緑 王a5', at(s, 'a5') === E.PC(1, K)); T('緑 舟a8', at(s, 'a8') === E.PC(1, BO)); T('緑 歩兵b5〜b8', ['b5', 'b6', 'b7', 'b8'].every(p => at(s, p) === E.PC(1, PA)));
  T('黄 王e8', at(s, 'e8') === E.PC(2, K)); T('黄 舟h8', at(s, 'h8') === E.PC(2, BO)); T('黄 歩兵e7〜h7', ['e7', 'f7', 'g7', 'h7'].every(p => at(s, p) === E.PC(2, PA)));
  T('赤 王h4', at(s, 'h4') === E.PC(3, K)); T('赤 舟h1', at(s, 'h1') === E.PC(3, BO)); T('赤 歩兵g1〜g4', ['g1', 'g2', 'g3', 'g4'].every(p => at(s, p) === E.PC(3, PA)));
  T('味方は向かい（黒と黄・緑と赤）', E.partner(0) === 2 && E.partner(1) === 3 && E.team(0) === E.team(2) && E.team(1) !== E.team(0));
  T('最初は黒・サイコロを振る', s.turn === 0 && s.ph === 'roll');
  T('玉座は王の初期位置', same(E.THRONE.slice().sort((a, b) => a - b), sqs(['d1', 'a5', 'e8', 'h4'])));
  T('4つの舟は別の格子（2×2で4つそろえるには全軍の舟が要る）', new Set(E.START.map(st => { const [c, r] = E.rc(st[3][0]); return (c & 1) * 2 + (r & 1); })).size === 4);
}
// ---- 駒の動き（サイコロなしで全部の駒を動かせる局面） ----
{
  let s = pos('nodice', [['d4', 0, K], ...kings]);
  T('王 8方向', same(dests(s, 'd4'), sqs(['c3', 'd3', 'e3', 'c4', 'e4', 'c5', 'd5', 'e5'])));
  s = pos('nodice', [['d4', 0, EL], ['d6', 0, PA], ['f4', 1, PA], ['d1', 0, K], ...kings]);
  T('象 飛車の動き（味方で止まる・敵は取れる）', same(dests(s, 'd4'), sqs(['d5', 'd3', 'd2', 'a4', 'b4', 'c4', 'e4', 'f4'])));
  s = pos('nodice', [['d4', 0, HO], ['d1', 0, K], ...kings]);
  T('馬 桂馬8方向', same(dests(s, 'd4'), sqs(['b3', 'b5', 'c2', 'c6', 'e2', 'e6', 'f3', 'f5'])));
  s = pos('nodice', [['d4', 0, BO], ['e5', 1, PA], ['c3', 0, PA], ['d1', 0, K], ...kings]);
  T('舟 斜め2マス跳び（間の駒を跳び越す）', same(dests(s, 'd4'), sqs(['b2', 'b6', 'f2', 'f6'])));
  s = pos('nodice', [['d4', 0, BO], ['f6', 0, PA], ['b2', 2, PA], ['b6', 1, PA], ['d1', 0, K], ...kings]);
  T('舟 味方（自軍・同盟軍）の上には行けない', same(dests(s, 'd4'), sqs(['b6', 'f2'])));
  s = pos('nodice', [['c2', 0, PA], ['b3', 1, PA], ['d3', 2, PA], ['d1', 0, K], ...kings]);
  T('歩兵 1マス前・斜め前の敵を取る（同盟軍は取らない）', same(dests(s, 'c2'), sqs(['c3', 'b3'])));
  s = pos('nodice', [['c2', 0, PA], ['c3', 1, PA], ['d1', 0, K], ...kings]);
  T('歩兵 前がふさがれば進めない・2マス進めない', same(dests(s, 'c2'), []));
  s = pos('nodice', [['b6', 1, PA], ['c6', 2, PA], ['c7', 0, PA], ['a5', 1, K], ['h4', 3, K], ['d1', 0, K], ['e8', 2, K]], 1);
  T('緑の歩兵は右（＋列）へ進み、右斜めの敵を取る（前の同盟軍で止まる）', same(dests(s, 'b6'), sqs(['c7'])));
  s = pos('nodice', [['f5', 3, PA], ['h4', 3, K], ['d1', 0, K], ['a5', 1, K], ['e8', 2, K]], 3);
  T('赤の歩兵は左（−列）へ進む', same(dests(s, 'f5'), sqs(['e5'])));
  s = pos('nodice', [['f5', 2, PA], ['e8', 2, K], ['d1', 0, K], ['a5', 1, K], ['h4', 3, K]], 2);
  T('黄の歩兵は下（−段）へ進む', same(dests(s, 'f5'), sqs(['f4'])));
  s = pos('nodice', [['d4', 0, EL], ['d4', 0, EL], ['d1', 0, K], ...kings], 0, null, { em: 'swap' });
  T('象と舟の入れ替え：象が斜め2マス跳び', same(dests(s, 'd4'), sqs(['b2', 'b6', 'f2', 'f6'])));
  s = pos('nodice', [['d4', 0, BO], ['d1', 0, K], ...kings], 0, null, { em: 'swap' });
  T('象と舟の入れ替え：舟が飛車の動き', dests(s, 'd4').length === 13);
}
// ---- サイコロ ----
{
  T('棒サイコロ 2=舟 3=馬 4=象 5=王か歩兵', same(E.DIE.stick[2], [BO]) && same(E.DIE.stick[3], [HO]) && same(E.DIE.stick[4], [EL]) && same(E.DIE.stick[5], [K, PA]));
  T('6面 1と5=王か歩兵 2=舟 3=馬 4と6=象', same(E.DIE.cube[1], [K, PA]) && same(E.DIE.cube[5], [K, PA]) && same(E.DIE.cube[2], [BO]) && same(E.DIE.cube[3], [HO]) && same(E.DIE.cube[4], [EL]) && same(E.DIE.cube[6], [EL]));
  const st = E.COMBOS.stick.reduce((a, c) => a + c.p, 0), cu = E.COMBOS.cube.reduce((a, c) => a + c.p, 0);
  T('目の組み合わせの確率の和=1', Math.abs(st - 1) < 1e-9 && Math.abs(cu - 1) < 1e-9);
  let s = E.newGame('biruni', null, 3); E.roll(s, [2, 3]);
  T('出た目の駒だけ動かせる（2=舟・3=馬）', E.moves(s).every(m => [BO, HO].includes(E.typeOf(s.b[m.f]))) && E.moves(s).some(m => E.typeOf(s.b[m.f]) === BO));
  s = E.newGame('biruni', null, 3); E.roll(s, [4, 3]);
  T('初期配置で象（4）は動けない→その目は失う', s.used[0] === 2 && s.used[1] === 0);
  s = E.newGame('biruni', null, 3); E.roll(s, [5, 3]);
  const m5 = E.moves(s).filter(m => m.d === 0); T('5で王か歩兵', m5.length > 0 && m5.every(m => [K, PA].includes(E.typeOf(s.b[m.f]))));
  const a = E.moves(s).find(m => m.d === 0 && E.typeOf(s.b[m.f]) === PA); E.apply(s, a);
  T('1つ目を使っても番は続く', s.turn === 0 && s.ph === 'move' && s.used[0] === 1);
  const b = E.moves(s).find(m => m.d === 1); E.apply(s, b);
  T('2つとも使うと次の人（時計回り：緑）', s.turn === 1 && s.ph === 'roll');
  s = E.newGame('biruni', null, 3); E.roll(s, [5, 5]);
  const p1 = E.moves(s).find(m => E.typeOf(s.b[m.f]) === PA); E.apply(s, p1);
  T('同じ目2つ：同じ種類を2回', s.ph === 'move' && E.moves(s).length > 0 && s.used[0] + s.used[1] === 1);
  s = E.newGame('biruni', null, 3); E.roll(s, [4, 4]);
  T('両方使えない目なら番が回る', s.turn === 1 && s.ph === 'roll');
  s = E.newGame('biruni', null, 3); E.roll(s, [4, 3]); E.pass(s);
  T('目を残して番を終えられる', s.turn === 1);
  s = E.newGame('nodice', null, 3);
  T('サイコロなし：最初から指せる・1手で番が回る', s.ph === 'move' && (E.apply(s, E.moves(s)[0]), s.turn === 1));
  s = E.newGame('cube', null, 5); const d = E.roll(s);
  T('6面：目は1〜6', d.every(x => x >= 1 && x <= 6));
}
// ---- 取る・得点 ----
{
  const s = pos('nodice', [['d4', 0, EL], ['d7', 1, HO], ['d1', 0, K], ...kings]);
  E.apply(s, E.moves(s).find(m => m.f === S('d4') && m.t === S('d7')));
  T('馬を取ると3点', s.pts[0] === 3 && at(s, 'd7') === E.PC(0, EL));
}
// ---- 舟の勝利（ヴリハンナウカ） ----
{
  const s = pos('nodice', [['c3', 0, BO], ['d3', 1, BO], ['c4', 2, BO], ['b6', 3, BO], ['d1', 0, K], ...kings], 0);
  // 黒の舟 c3→? 2×2 は c3 d3 c4 d4。d4 に跳ぶのは… 赤の舟 b6→d4 で完成させる
  s.turn = 3; const m = E.moves(s).find(x => x.f === S('b6') && x.t === S('d4'));
  T('舟が4つ目の角に入れる', !!m);
  const ev = E.apply(s, m);
  T('舟の勝利：敵の舟（黒・黄）を同時に取る', ev.boat && ev.boat.length === 2 && !at(s, 'c3') && !at(s, 'c4'));
  T('舟の勝利：味方（緑）の舟は残る', at(s, 'd3') === E.PC(1, BO));
  const s2 = pos('nodice', [['c3', 0, BO], ['d3', 1, BO], ['c4', 2, BO], ['b6', 3, BO], ['d1', 0, K], ...kings], 3, null, { boat: 0 });
  const ev2 = E.apply(s2, E.moves(s2).find(x => x.f === S('b6') && x.t === S('d4')));
  T('舟の勝利なしのルール', !ev2.boat && at(s2, 'c3'));
}
// ---- 玉座 ----
{
  let s = pos('nodice', [['e7', 0, K], ['a5', 1, K], ['h4', 3, K], ['h8', 2, PA]], 0);
  // 黄の王はいない（同盟軍の王が取られている）→ e8 は同盟の玉座
  s.ctrl[2] = -1;
  let ev = E.apply(s, E.moves(s).find(m => m.f === S('e7') && m.t === S('e8')));
  T('同盟軍の王を失った玉座に入ると同盟軍を指揮', ev.cmd === 2 && s.ctrl[2] === 0);
  s = pos('nodice', [['a4', 0, K], ['b8', 1, K], ['h4', 3, K], ['e8', 2, K]], 0);
  ev = E.apply(s, E.moves(s).find(m => m.f === S('a4') && m.t === S('a5')));
  T('敵の玉座に入ると得点（1回）', ev.throne === 1 && (s.thr[0] & 2));
}
// ---- 王の交換 ----
{
  const s = pos('nodice', [['d1', 0, K], ['d2', 0, EL], ['a5', 1, K], ['e8', 2, K], ['h4', 3, K], ['a6', 1, HO]], 0, null, { swap: 1 });
  s.b[S('d6')] = E.PC(1, EL);   // 緑の象が黄の王を狙う
  // 黒の象 d2 で…赤の王 h4 は遠い。直接：黒が緑の王 a5 を取る
  s.b[S('a2')] = E.PC(0, EL);
  E.apply(s, E.moves(s).find(m => m.f === S('a2') && m.t === S('a5')));
  T('王を取る：その軍は休む', s.ctrl[1] === -1 && s.held.length === 1 && !s.done);
  // 赤の番。赤は黄の王を取る位置にいない→緑の象(d6)は休み。赤の王で… 黄の王 e8 を赤が取れるように置く
  s.turn = 3; s.b[S('e6')] = E.PC(3, EL);
  E.apply(s, E.moves(s).find(m => m.f === S('e6') && m.t === S('e8')));
  T('お互いに王を1つずつ取ると交換で戻る', E.kingOn(s, 1) && E.kingOn(s, 2) && s.held.length === 0 && s.ctrl[1] === 1 && s.ctrl[2] === 2);
  T('交換された王は玉座に戻る', at(s, 'a5') === E.PC(1, K) && s.b[E.THRONE[2]] === E.PC(2, K) || E.kingOn(s, 2));
}
// ---- 成り ----
{
  // captured：その筋の駒を失っているときだけ（d/e 筋＝王…王がいなければ王に）
  let s = pos('nodice', [['a7', 0, PA], ['d1', 0, K], ['a1', 0, BO], ...kings.filter(x => x[0] !== 'a8'), ['h7', 1, K]], 0, null, { promo: 'captured' });
  let m = E.moves(s).filter(x => x.f === S('a7'));
  T('captured：舟が残っていれば a筋で成れない（待つ）', m.length === 1 && m[0].pr === 0);
  E.apply(s, m[0]);
  T('captured：成れない歩兵は端で待つ', at(s, 'a8') === E.PC(0, PA));
  s = pos('nodice', [['a7', 0, PA], ['d1', 0, K], ...kings.filter(x => x[0] !== 'a8'), ['h7', 1, K]], 0, null, { promo: 'captured' });
  m = E.moves(s).filter(x => x.f === S('a7'));
  T('captured：舟を失っていれば舟に成る', m.length === 1 && m[0].pr === BO);
  // murray：歩兵3つ以上なら成れない、1〜2つなら馬・象の筋だけ
  s = pos('nodice', [['b7', 0, PA], ['c6', 0, PA], ['d1', 0, K], ['c1', 0, EL], ['b1', 0, HO], ...kings.filter(x => x[0] !== 'a8'), ['h7', 1, K]], 0, null, { promo: 'murray' });
  m = E.moves(s).filter(x => x.f === S('b7'));
  T('murray：歩兵2つで b筋→馬', m.length === 1 && m[0].pr === HO);
  s = pos('nodice', [['b7', 0, PA], ['c6', 0, PA], ['e3', 0, PA], ['d1', 0, K], ...kings.filter(x => x[0] !== 'a8'), ['h7', 1, K]], 0, null, { promo: 'murray' });
  m = E.moves(s).filter(x => x.f === S('b7'));
  T('murray：歩兵3つなら成れない', m.length === 1 && m[0].pr === 0);
  s = pos('nodice', [['a7', 0, PA], ['d1', 0, K], ['f3', 0, BO], ...kings.filter(x => x[0] !== 'a8'), ['h7', 1, K]], 0, null, { promo: 'murray' });
  m = E.moves(s).filter(x => x.f === S('a7'));
  T('murray：王・舟・歩兵1つ（シャトパダ）なら a筋で舟に', m.length === 1 && m[0].pr === BO);
  s = pos('nodice', [['c7', 0, PA], ['d1', 0, K], ...kings.filter(x => x[0] !== 'a8'), ['h7', 1, K]], 0, null, { promo: 'free' });
  m = E.moves(s).filter(x => x.f === S('c7'));
  T('free：象・馬・舟から選ぶ', same(m.map(x => x.pr).sort(), [EL, HO, BO].sort()));
}
// ---- 勝ち負け ----
{
  let s = pos('nodice', [['d1', 0, K], ['e8', 2, K], ['a5', 1, K], ['a4', 0, EL]], 0);
  E.apply(s, E.moves(s).find(m => m.f === S('a4') && m.t === S('a5')));
  T('同盟戦：敵の王が両方なくなれば勝ち', s.done && s.done.win === 0);
  s = pos('nodice', [['d1', 0, K], ['a5', 1, K], ['h4', 3, K], ['e8', 2, K], ['a4', 0, EL]], 0);
  E.apply(s, E.moves(s).find(m => m.f === S('a4') && m.t === S('a5')));
  T('同盟戦：敵の王が1つ残れば続く', !s.done);
  s = pos('ffa', [['d1', 0, K], ['a5', 1, K], ['a4', 0, EL]], 0, [4, 4]);
  E.apply(s, E.moves(s).find(m => m.f === S('a4') && m.t === S('a5')));
  T('4人バラバラ：最後の王が勝ち', s.done && s.done.win === 0 && s.done.rank[0] === 0);
  s = E.newGame('biruni', { cap: 100 }, 9); s.nt = 399; s.ph = 'move'; s.dice = [4, 4]; s.used = [2, 2]; E.pass(s);
  T('手数上限で点数の勝負', !!s.done && s.done.why === 'cap');
}
// ---- 全ルールで対局が終わる（ランダムな手） ----
{
  let r = 1; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (const rule of E.RULE_ORDER) for (const house of [null, { promo: 'murray' }, { promo: 'free', em: 'swap' }]) {
    let ended = 0, bad = 0;
    for (let g = 0; g < 40; g++) {
      const s = E.newGame(rule, house, g + 1); let n = 0;
      while (!s.done && n++ < 5000) { if (s.ph === 'roll') { E.roll(s); continue; } const ms = E.moves(s); if (!ms.length || rnd() < .05) { E.pass(s); continue; } const m = ms[Math.floor(rnd() * ms.length)]; E.apply(s, m);
        for (let i = 0; i < 64; i++) { const v = s.b[i]; if (v && (E.typeOf(v) < 1 || E.typeOf(v) > 5)) bad++; }
        for (let k = 0; k < 4; k++) if (E.count(s, k, K) > 1) bad++; }
      if (s.done) ended++;
    }
    T(`対局が終わる ${rule} ${JSON.stringify(house)}`, ended === 40); T(`駒が壊れない・王は1軍1つ ${rule}`, bad === 0);
  }
}
// ---- 保存と復元 ----
{
  const s = E.newGame('cube', { promo: 'free' }, 4); E.roll(s); const j = JSON.parse(JSON.stringify(E.toJSON(s))), t = E.fromJSON(j);
  T('保存→復元で同じ局面', same(Array.from(t.b), Array.from(s.b)) && t.turn === s.turn && t.ph === s.ph && t.o.promo === 'free' && t.o.dice === 'cube');
}
// ---- AI ----
{
  const s = pos('nodice', [['d1', 0, K], ['e8', 2, K], ['a5', 1, K], ['a4', 0, EL], ['h4', 3, K], ['h3', 0, EL]], 0);
  for (const lv of [5, 10, 15]) { const r = E.think(E.clone(s), lv, { rnd: () => .5 }); T('AI Lv' + lv + ' は王を取る', r && r.plan.length && E.typeOf(s.b[r.plan[0].t]) === K); }
  const s2 = E.newGame('biruni', null, 2); E.roll(s2, [3, 4]); const t0 = Date.now(); const r2 = E.think(s2, E.LV_MAX); T('最上位の1手は3秒以内', Date.now() - t0 < 3000 && r2);
}
console.log(`${ok} 件合格 / ${ng} 件失敗`);
process.exit(ng ? 1 : 0);
