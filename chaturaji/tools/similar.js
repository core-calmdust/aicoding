/* チャトラジ — 問題の似かより: node chaturaji/tools/similar.js [--fix]
   2問の似かより = 盤の駒（マス×駒）の Jaccard 係数 ×0.6 ＋ 答えの形（動かす駒の種類・動きの向き・手数）の一致 ×0.25 ＋ 同じ目 ×0.15。
   パズル（テーマごと、並び順）とレッスン（レッスンごと）で、近く（3問以内）の最大値・平均を出す。--fix はパズルの順を
   難しさの段（10問ずつ）を崩さずに入れ替えて、近くの似かよりを下げる（puzzles.json を書き換える）。合格：近く3問以内の最大 0.7 未満（盤だけの一致は0.6 が上限なので、0.7 以上＝盤もかなり同じで答えの形と目まで同じ）。 */
const E = require('../engine.js'), fs = require('fs'), path = require('path');
const P = require('../puzzles.json'), D = require('../lessons.json');
function feat(p, sol) {
  const set = new Set(); p.b.forEach((v, i) => { if (v) set.add(i * 64 + v); });
  const m = sol && sol[0]; const tp = m ? E.typeOf(p.b[m.f]) : 0, dir = m ? Math.sign((m.t & 7) - (m.f & 7)) * 3 + Math.sign((m.t >> 3) - (m.f >> 3)) : 0;
  return { set, shape: tp + ':' + dir + ':' + (sol ? sol.length : 0), d: p.d.slice().sort().join() };
}
function sim(a, b) { let i = 0; for (const x of a.set) if (b.set.has(x)) i++; const j = i / (a.set.size + b.set.size - i || 1); return j * .6 + (a.shape === b.shape ? .25 : 0) + (a.d === b.d ? .15 : 0); }
function near(list, W = 3) { let mx = 0, sum = 0, n = 0; for (let i = 0; i < list.length; i++) for (let k = 1; k <= W && i + k < list.length; k++) { const s = sim(list[i], list[i + k]); mx = Math.max(mx, s); sum += s; n++; } return { mx, avg: n ? sum / n : 0 }; }
let bad = 0;
const fix = process.argv.includes('--fix');
for (const th of P.themes) {
  let F = th.list.map(p => ({ p, f: feat(p, p.s) }));
  if (fix) {   // within each stage of ten, order greedily: the next is the least like the last three
    const out = [];
    for (let s0 = 0; s0 < F.length; s0 += 10) { const pool = F.slice(s0, s0 + 10); while (pool.length) { const prev = out.slice(-3); let bi = 0, bv = 9; pool.forEach((x, i) => { const v = prev.length ? Math.max(...prev.map(y => sim(x.f, y.f))) : 0; if (v < bv) { bv = v; bi = i; } }); out.push(pool.splice(bi, 1)[0]); } }
    F = out; th.list = F.map(x => x.p);
  }
  const r = near(F.map(x => x.f)); console.log(`パズル ${th.id}: 近く3問の似かより 最大 ${r.mx.toFixed(2)}・平均 ${r.avg.toFixed(2)}`); if (r.mx >= .7) bad++;
}
for (const L of D.steps) {
  if (fix && L.problems.length > 2) {   // (the first problem stays: the intro talks about it) the rest: the least like the one before
    const rest = L.problems.slice(1), out = [L.problems[0]]; while (rest.length) { const last = feat(out[out.length - 1], [out[out.length - 1].best]); let bi = 0, bv = 9; rest.forEach((x, i) => { const v = sim(feat(x, [x.best]), last); if (v < bv) { bv = v; bi = i; } }); out.push(rest.splice(bi, 1)[0]); } L.problems = out; }
  const r = near(L.problems.map(p => feat(p, [p.best]))); console.log(`レッスン ${L.id}: 最大 ${r.mx.toFixed(2)}・平均 ${r.avg.toFixed(2)}`); if (r.mx >= .7) bad++; }
if (fix) { fs.writeFileSync(path.join(__dirname, '..', 'puzzles.json'), JSON.stringify(P)); fs.writeFileSync(path.join(__dirname, '..', 'lessons.json'), JSON.stringify(D)); }
console.log(bad ? `${bad}件が基準（0.7）以上` : 'すべて基準未満'); process.exit(bad ? 1 : 0);
