// ルールと地図の点検。node tools/test.js
require('../data.js'); require('../engine.js');
const E = globalThis.AbyssEngine, D = globalThis.AbyssData; let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('NG', m); } };
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function flood(S, key) { const seen = new Set([S.ent.join()]), q = [S.ent]; S.key = key; while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy; if (!E.edgeOpen(S, x, y, nx, ny)) continue; const k = nx + ',' + ny; if (!seen.has(k)) { seen.add(k); q.push([nx, ny]); } } } S.key = 0; return seen; }
// 1) 地図3000枚×3階：鍵なしで鍵に届く、鍵ありで全マスに届く、階段か主がいる、行商人がいる
for (let i = 0; i < 3000; i++) {
  const S = E.newRun(i * 2654435761 >>> 0);
  for (let fl = 1; fl <= 3; fl++) {
    if (fl > 1) { S.pend = [{ type: 'stairs' }]; E.choose(S, 0); E.choose(S, 0); }
    let kc = null, ex = null, m = 0; S.cells.forEach((r, y) => r.forEach((c, x) => { if (c.t === 'k') kc = [x, y]; if (c.t === 'D') ex = [x, y]; if (c.t === 'M') m++; }));
    const boss = S.foes.find(f => f.id === S.boss);
    const a = flood(S, 0), b = flood(S, 1);
    ok(kc && a.has(kc.join()), `seed ${i} floor ${fl}: 鍵に届かない`); ok(b.size === 120, `seed ${i} floor ${fl}: 届かないマス ${120 - b.size}`);
    ok(fl < 3 ? !!ex : !!boss, `seed ${i} floor ${fl}: 出口がない`); ok(m === 1, `seed ${i} floor ${fl}: 行商人 ${m}`); ok(S.floor === fl, 'floor');
  }
}
// 2) 再現性：同じ種は同じ結果
{ const a = E.newRun(99), b = E.newRun(99); ok(JSON.stringify(a) === JSON.stringify(b), '再現性'); const c = JSON.parse(JSON.stringify(a)); E.act(a, { die: -1, x: a.x, y: a.y }); E.act(c, { die: -1, x: c.x, y: c.y }); ok(JSON.stringify(a) === JSON.stringify(c), '保存→復元で同じ進行'); }
// 3) 紋章：合ったマスでだけ効く。松明は毎手番1つ
{ const S = E.newRun(5); S.dice = [1, 2, 3]; const t = S.torch, s = S.silver; E.act(S, { die: -1, x: S.x, y: S.y }); ok(S.silver === s && S.torch === t - 1, '何もないマスでは紋章は効かず、松明が1つ減る'); }
{ const S = E.newRun(5); S.cells[S.y][S.x - 1 >= 0 ? S.x - 1 : S.x + 1] = { t: '$' }; const tx = S.x - 1 >= 0 ? S.x - 1 : S.x + 1; S.vw[S.y][Math.min(tx, S.x)] = 0; S.dice = [1, 2, 2]; E.act(S, { die: 0, x: tx, y: S.y }); ok(S.silver === 3 + 4, '銀貨のマスで銀貨の紋章2個＝+4 (' + S.silver + ')'); }
{ const S = E.newRun(5); S.gear = ['lantern']; S.dice = [1, 3, 5]; const t = S.torch; E.act(S, { die: -1, x: S.x, y: S.y }); ok(S.torch === t, 'ランタン：松明の紋章で減らない'); }
// 4) 戦い：守り以上で1傷、剣は+1
{ const S = E.newRun(5); const f = { kind: 'warden', hp: 4, hpMax: 4, awake: true }; ok(E.hitsOf(S, f, [3, 4, 5]).total === 3, '傷の計算'); S.gear = ['blade', 'hammer']; ok(E.hitsOf(S, f, [3, 4, 6]).total === 4, '道具の傷'); }
// 5) ボットで500回：止まらない
{ const { turn } = require('./sim.js'); let stuck = 0; for (let i = 0; i < 500; i++) { const S = E.newRun(7 + i * 31); let g = 0; while (!S.over && g++ < 500) turn(S); if (!S.over) stuck++; } ok(stuck <= 3, 'ボットが止まる ' + stuck); }
console.log(bad ? 'NG ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
