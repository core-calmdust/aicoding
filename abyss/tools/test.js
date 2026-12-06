// 鉛筆迷宮 α1 — ルールの検査。node tools/test.js
require('../data.js'); require('../engine.js'); require('../ai.js');
const E = globalThis.ScrawlEngine, A = globalThis.ScrawlAI, D = globalThis.ScrawlData;
let fail = 0, pass = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('NG', m); } };
// 1. 区画：扉の位置が床、区画の中がつながっている
for (const kind in D.SECTORS) for (const s of D.SECTORS[kind]) {
  ok(s.rows.length === 6 && s.rows.every(r => r.length === 5), s.id + ' 大きさ');
  const bad = '?^W123456789MDcFLSBARGo';
  [[0, 2], [0, 3], [4, 2], [4, 3], [2, 0], [2, 5]].forEach(([c, r]) => ok(!bad.includes(s.rows[r][c]), `${s.id} 扉のマス(${c},${r})が「${s.rows[r][c]}」`));
}
// 2. 生成した地図：入口から鍵・階段まで行ける（削りマスと敵は通れない扱い、鍵の扉は鍵のあとで）
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function reachAll(S, withLocked) {
  const seen = {}; const q = [[S.x, S.y]]; seen[E.key(S.x, S.y)] = 1;
  while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy, k = E.key(nx, ny); if (seen[k]) continue; const dr = E.doorAt(S, x, y, nx, ny); if (!(dr ? (dr.open || withLocked) : E.edgeOpen(S, x, y, nx, ny))) continue; if (S.cells[ny][nx].t === '?') continue; seen[k] = 1; q.push([nx, ny]); } }
  return seen;
}
let mapsOk = 0;
for (let i = 0; i < 3000; i++) {
  const S = E.newRun(i * 2654435761 >>> 0, 'normal');
  const a = reachAll(S, false), b = reachAll(S, true);
  let keyAt, stairs; for (let y = 0; y < 12; y++) for (let x = 0; x < 10; x++) { if (S.cells[y][x].t === 'k') keyAt = E.key(x, y); if (S.cells[y][x].t === 'D') stairs = E.key(x, y); }
  const good = keyAt && a[keyAt] && stairs && b[stairs] && !a[stairs];
  if (good) mapsOk++; else if (mapsOk + 1 > i - 3) console.log('NG 地図', i, !!keyAt, keyAt && a[keyAt], stairs && b[stairs], stairs && a[stairs]);
}
ok(mapsOk === 3000, `地図 3000枚中 ${mapsOk} 枚が「鍵→鍵の扉→階段」の順で到達できる`);
// 3階：ボスの巣まで「鍵→鍵の扉」の順で行ける
let bossOk = 0;
for (let i = 0; i < 600; i++) { const S = E.newRun(i * 40503 + 7, 'normal'); for (let f = 0; f < 2; f++) { S.pending = { type: 'stairs' }; E.act(S, { a: 'stairs', op: 'down' }); }
  const b = S.foes.find(f => f.kind === 'scribe'); const a1 = reachAll(S, false), b1 = reachAll(S, true); let keyAt; for (let y = 0; y < 12; y++) for (let x = 0; x < 10; x++) if (S.cells[y][x].t === 'k') keyAt = E.key(x, y);
  const adj = [[1,0],[-1,0],[0,1],[0,-1]].some(([dx, dy]) => b1[E.key(b.x + dx, b.y + dy)]);
  if (S.floor === 3 && b && keyAt && a1[keyAt] && adj) bossOk++; }
ok(bossOk === 600, `3階の地図 600枚中 ${bossOk} 枚でボスの隣まで行ける`);
{ const S = E.newRun(9, 'normal'); S.pending = { type: 'stairs' }; S.hp = 10; S.torch = 2; E.act(S, { a: 'stairs', op: 'down' }); ok(S.floor === 2 && S.torch === 2 + Math.ceil(S.torchMax / 2) && S.hp === 10 + D.RULE.stairsHeal, '階段：次の階へ、松明は残り＋最大の半分、体力は戻らない（stairsHeal）');
  S.pending = { type: 'stairs' }; S.torch = 1; E.act(S, { a: 'stairs', op: 'down' }); ok(S.floor === 3 && S.torch === S.torchMax && S.torchMax === D.DIFF.normal.torch + D.RULE.bossTorch, '最後の階へは松明が満タンで、欄が bossTorch 増える'); }
{ const S = E.newRun(9, 'normal'); const t = S.torch; let opened = false; for (let i = 0; i < 40 && !opened; i++) { E.roll(S); const st = S.secs.map(s => s.open).join(); for (const d of [0, 1, 2, 3]) { if (S.dice[d].used) continue; const R = E.reach(S, S.dice[d].v); const k = Object.keys(R).find(k => { const [x, y] = k.split(',').map(Number); return !S.secs[E.secOf(x, y)].open; }); if (k) { const [x, y] = k.split(',').map(Number); const t0 = S.torch; E.act(S, { a: 'move', dice: [d], x, y }); opened = S.secs.map(s => s.open).join() !== st; if (opened) ok(S.torch === t0 - 1, '新しい区画を開くと松明 −1'); break; } } if (!opened) { const fr = S.dice.findIndex(d => !d.used); if (fr >= 0) { const R = E.reach(S, S.dice[fr].v); const ks = Object.keys(R); if (ks.length) { const [x, y] = ks[ks.length - 1].split(',').map(Number); E.act(S, { a: 'move', dice: [fr], x, y }); } } S.pending = null; E.endTurn(S); S.hp = S.hpMax; S.torch = t; } } ok(opened, '区画を開く移動ができた'); }
{ const S = E.newRun(9, 'normal'); S.torch = 0; S.x = 9; S.y = 0; S.foes = []; let ages = []; for (let i = 0; i < 3; i++) { E.endTurn(S); if (S.shadow) ages.push(S.shadow.age || 0); } ok(S.shadow && ages[ages.length - 1] >= 1, '影は追うほど速くなる（age が増える）');
  S.torch = 3; E.endTurn(S); ok(S.shadow.stop === 1, '松明が戻ると影は止まる'); S.torch = 0; const p0 = S.shadow.x + ',' + S.shadow.y; E.endTurn(S); ok(S.shadow.stop === 0, '松明がまた尽きると影は動き出す'); }
{ const S = E.newRun(9, 'normal'); const f = S.foes.find(f => true); ok(S.foes.every(f => f.lv === D.FOES[f.kind].lv), '敵の札の Lv は種類の Lv と同じ'); }
{ const S = E.newRun(9, 'normal'); E.act(S, { a: 'stairs', op: 'down' }); ok(S.floor === 1, '階段の確認なしでは下りない'); }
// 3. 同じシード・同じ操作で同じ結果
const r1 = A.playRun(42, 'normal', 'smart'), r2 = A.playRun(42, 'normal', 'smart');
ok(JSON.stringify(r1) === JSON.stringify(r2), '再現性');
// 4. 保存と復元（JSON を通しても続きが同じ）
{ const S = E.newRun(7, 'normal'); for (let t = 0; t < 5; t++) A.playTurn(S, 'smart'); const C = JSON.parse(JSON.stringify(S)); for (let t = 0; t < 6; t++) { A.playTurn(S, 'smart'); A.playTurn(C, 'smart'); } ok(JSON.stringify(S) === JSON.stringify(C), '保存と復元'); }
// 5. 個別のルール
{ const S = E.newRun(11, 'normal'); E.roll(S); S.dice = [{ v: 4, used: 0 }, { v: 4, used: 0 }, { v: 4, used: 0 }, { v: 2, used: 0 }];
  const t0 = S.torch; const o = E.options(S, [0]); ok(o.sym === 'torch', '4の目は松明の紋章'); E.act(S, { a: 'sym', dice: [0] }); E.endTurn(S); ok(S.torch === t0 || S.torch > t0, '松明の紋章でその手番は欄が減らない');
  E.roll(S); S.dice.forEach(d => d.used = 1); const t1 = S.torch; E.endTurn(S); ok(S.torch === Math.max(0, t1 - 1), '普通は1つ減る'); }
{ const S = E.newRun(12, 'normal'); S.torch = 0; S.pending = null; E.roll(S); S.pending = null; S.dice.forEach(d => d.used = 1); E.endTurn(S); ok(!!S.shadow, '松明が尽きると影が出る'); }
{ const S = E.newRun(13, 'normal'); E.roll(S); S.pending = null; S.dice = [{ v: 1, used: 0 }, { v: 1, used: 0 }, { v: 2, used: 0 }, { v: 3, used: 0 }]; ok(!E.options(S, [0]).sym, 'ドクロは紋章として使えない'); ok(E.options(S, [0]).move, '1は数字として進める'); }
{ const S = E.newRun(14, 'normal'); const f = { id: 99, kind: 'rat', lv: 1, x: S.x + 1, y: S.y, hp: 3, awake: 1, known: 1 }; if (E.edgeOpen(S, S.x, S.y, S.x + 1, S.y)) { S.foes.push(f); E.roll(S); S.pending = null; S.dice = [{ v: 6, used: 0 }, { v: 2, used: 0 }, { v: 2, used: 0 }, { v: 2, used: 0 }]; E.act(S, { a: 'fight', dice: [0], tid: 99 }); ok(f.hp <= 0, '6の目は会心（4傷）でネズミを倒す'); } else pass++; }
// 亡骸：前回の場所の近くに置かれ、調べると表のどれかが起きる
{ const S = E.newRun(21, 'normal', { x: 8, y: 2, route: [[0, 11], [1, 11]], cls: 'knight' }); let at = null; for (let y = 0; y < 12; y++) for (let x = 0; x < 10; x++) if (S.cells[y][x].t === 'o') at = [x, y];
  ok(!!at && S.ghost && S.ghost.route.length === 2, '亡骸が地図に置かれる');
  S.pending = { type: 'remains', x: at[0], y: at[1], rolled: 0 }; const ev = E.act(S, { a: 'remains', op: 'roll' }); ok(ev[0] && ev[0].t === 'remainsroll', '亡骸を調べると出目の表'); E.act(S, { a: 'remains', op: 'close' }); ok(!S.pending && S.cells[at[1]][at[0]].t === '.', '調べた亡骸は消える'); }
// 行商人：買値で薬の正体の見当がつく
{ const S = E.newRun(22, 'normal'); S.potions = ['red']; S.silver = 0; S.pending = { type: 'shop', bought: {} }; const ev = E.act(S, { a: 'shop', op: 'sell', i: 0 }); ok(ev[0].price === D.POTIONS[S.potMap.red].price && S.silver === ev[0].price && S.priceSeen.red === ev[0].price, '薬を売ると買値がメモに残る'); }
// 6. ボットが最後まで遊べる（落ちない・止まらない）
let fin = 0; for (let i = 0; i < 200; i++) { const S = A.playRun(5000 + i, 'normal', 'smart', 240); if (S.over) fin++; }
ok(fin >= 190, `ボット200回中 ${fin} 回が決着（勝ちか倒れ）`);
{ const S = E.newRun(9, 'normal'); S.pending = { type: 'miracle' }; const w0 = S.weapon; E.act(S, { a: 'miracle', op: 'weapon' }); ok(S.weapon === w0 && S.wf === 1, '奇跡の武器+1はその階だけ'); S.weapon = 20; ok(E.wpn(S) <= D.RULE.weaponCap, '武器の合計は上限まで'); }
{ const S = E.newRun(9, 'normal'); S.torch = 0; S.foes = []; S.x = 9; S.y = 0; const h = S.hp; E.endTurn(S); ok(S.hp === h - (D.DIFF.normal.dark1 != null ? D.DIFF.normal.dark1 : D.DIFF.normal.dark), '最後の階より上では暗闇で体力が減る（1階は dark1）'); }
{ const S = E.newRun(9, 'normal'); S.floor = 3; S.foes = [{ id: 77, kind: 'scribe', lv: 5, x: S.x + 1, y: S.y, hp: 50, awake: 1, known: 1 }]; S.boss = 77; S.armor = 9; S.cells[S.y][S.x + 1] = { t: '.' }; S.hw = S.hw.map(r => r.map(() => 0)); S.vw = S.vw.map(r => r.map(() => 0)); S.secs.forEach(q => q.open = 1); let z = 0, n = 0; for (let i = 0; i < 20; i++) { S.hp = 99; S.block = 0; const ev = E.endTurn(S); ev.filter(e => e.t === 'atk' && e.id === 77).forEach(e => { n++; if (!e.n) z++; }); } ok(n > 0 && z === 0, '書記のインクは鎧を通り、攻撃が0にならない'); }
{ const S = E.newRun(9, 'normal'); for (const k in D.SECTORS) D.SECTORS[k].forEach(() => {}); let bad = 0; for (let i = 0; i < 200; i++) { const T = E.newRun(1000 + i, 'normal'); if (T.foes.some(f => f.lv > 3 || f.kind === 'warden2')) bad++; } ok(bad === 0, '1階に Lv4（古き墓守）が出ない'); }
{ let bad = 0, n = 0; for (let i = 0; i < 120; i++) { const S = E.newRun(7700001 + i * 15485863, 'normal'); for (let t = 0; t < 300 && !S.over; t++) A.playTurn(S, 'smart'); if (!S.over) continue; n++; const P = E.scoreParts(S); if (S.score !== E.score(S) || P.total !== Math.round((P.base + P.sil + P.master) * P.mult)) bad++; } ok(n > 50 && bad === 0, `結果の点：内訳×倍率＝S.score（決着後の撃破も含む）${bad}/${n}`); }
{ let bad = 0; for (const diff of ['easy', 'normal', 'hard']) { const S = E.newRun(9, diff); S.floor = 3; S.foes = [{ id: 77, kind: 'scribe', lv: 5, x: S.x + 1, y: S.y, hp: 50, awake: 1, known: 1 }]; S.boss = 77; S.hw = S.hw.map(r => r.map(() => 0)); S.vw = S.vw.map(r => r.map(() => 0)); S.secs.forEach(q => q.open = 1); S.armor = 0; 
  for (let i = 0; i < 60; i++) { S.hp = 99; S.block = 0; S.torch = 9; const ev = E.endTurn(S); const tab = E.foeAtk(S, 'scribe'); ev.filter(e => e.t === 'atk' && e.id === 77).forEach(e => { if (e.n !== tab[(e.v - 1) >> 1].n) bad++; }); } } ok(bad === 0, 'カードの攻撃表（foeAtk）＝実際のボスの攻撃（3難易度）'); }
console.log(`test: ${pass} ok, ${fail} NG`); process.exit(fail ? 1 : 0);
