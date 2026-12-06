// バランスの確認：かんたんなボットで N 回遊ぶ。node tools/sim.js [回数] [型 smart|rush|greedy]
require('../data.js'); require('../engine.js');
const E = globalThis.AbyssEngine, D = globalThis.AbyssData;
const N = +process.argv[2] || 2000, MODE = process.argv[3] || 'smart';
const key = E.key, DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// 目的地までの歩数（敵のマスは重い、記号のマスも通れる扱い）
function dist(S, tx, ty) {
  const d = {}, q = [[tx, ty, 0]]; d[key(tx, ty)] = 0;
  while (q.length) { q.sort((a, b) => a[2] - b[2]); const [x, y, c] = q.shift(); if (c > d[key(x, y)]) continue;
    for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy; if (!E.edgeOpen(S, x, y, nx, ny, true)) continue; const dr = S.doors.find(o => !o.open && o.lock); 
      const w = c + 1 + (E.foeAt(S, nx, ny) ? 6 : 0); const k = key(nx, ny); if (d[k] == null || d[k] > w) { d[k] = w; q.push([nx, ny, w]); } } }
  return d;
}
function find(S, t) { for (let y = 0; y < 12; y++) for (let x = 0; x < 10; x++) if (S.cells[y][x].t === t && !S.cells[y][x].used) return [x, y]; return null; }
function goal(S) {
  const boss = S.foes.find(f => f.id === S.boss && f.hp > 0), stairs = find(S, 'D'), keyc = find(S, 'k');
  const exit = boss ? [boss.x, boss.y] : stairs;
  const need = !S.key && S.doors.some(d => d.lock && !d.open) && keyc ? keyc : exit;
  const here = dist(S, S.x, S.y);
  const dEnd = here[key(need[0], need[1])] || 0;
  const hurry = MODE === 'rush' || (MODE === 'smart' && S.torch <= dEnd / 2.6 + 3) || (boss && S.torch < 6);
  if (!hurry) {
    let best = null;
    for (let y = 0; y < 12; y++) for (let x = 0; x < 10; x++) { const t = E.feature(S, x, y); if (!t || t === 'D' || t === 'M' && S.silver < 6) continue;
      if (t === '^' || ((t === 'B' || t === 'S') && S.hp < 5)) continue; if (t === 'F' && S.hp > S.hpMax - 3 && S.torch > 6) continue; if (t === 'M' && S._shop === S.floor) continue;
      const dd = here[key(x, y)]; if (dd == null) continue; const v = dd - ('cRGA'.includes(t) ? 3 : 0) - (t === 'k' ? 4 : 0); if (!best || v < best[2]) best = [x, y, v]; }
    if (MODE === 'greedy' || (best && best[2] < 9)) if (best) return best;
  }
  return need;
}
function turn(S) {
  const p = E.top(S);
  if (p) {
    if (p.type === 'gear') return E.choose(S, S.gear.length >= 4 ? -1 : 0);
    if (p.type === 'drop') return E.choose(S, p.opts.length - 1);
    if (p.type === 'moon') { const pr = ['tide', 'full', 'edge', 'path', 'echo', 'veil', 'rain', 'chart']; let b = 0; p.opts.forEach((o, i) => { if (pr.indexOf(o) < pr.indexOf(p.opts[b])) b = i; }); if (S.hp <= 5 && p.opts.includes('full')) b = p.opts.indexOf('full'); return E.choose(S, b); }
    if (p.type === 'bone') { const pr = ['bsilver', 'bquill', 'curse', 'strike']; return E.choose(S, pr.indexOf(p.opts[0]) <= pr.indexOf(p.opts[1]) ? 0 : 1); }
    if (p.type === 'camp') return E.choose(S, S.hp <= S.hpMax - 3 ? 0 : 1);
    if (p.type === 'shop') { S._shop = S.floor; const it = E.shopItems(S); const i = it.findIndex(o => !o.sold && o.price <= S.silver && (o.k !== 'gear' || S.gear.length < 4) && (o.k !== 'oil' || S.torch < 8)); return E.choose(S, i); }
    if (p.type === 'stairs') return E.choose(S, 0);
    if (p.type === 'boon') return E.choose(S, S.hp <= S.hpMax - 3 ? 0 : 1);
  }
  if (S.potions && S.hp <= S.hpMax - 5) return E.potion(S);
  const O = E.options(S), g = goal(S);
  // 隣に起きた敵がいれば戦う（弱っていたら離れる判断はしない単純なボット）
  const adj = Object.keys(O.foes).map(Number).filter(id => O.foes[id].die === -1);
  const gf = E.foeAt(S, g[0], g[1]);
  const dg = dist(S, g[0], g[1]);
  if (adj.length) { const blockers = adj.filter(id => { const f = S.foes.find(q => q.id === id); return f.awake || (gf && gf.id === id) || (dg[key(f.x, f.y)] || 99) < (dg[key(S.x, S.y)] || 99); }); if (blockers.length) return E.act(S, { die: -1, foe: blockers[0] }); }
  if (gf && O.foes[gf.id]) return E.act(S, { die: O.foes[gf.id].die, foe: gf.id });
  if (S.dice.every(d => d <= 2) && S.rerolls > 0 && (dg[key(S.x, S.y)] || 0) > 3) return E.reroll(S);
  const gk = key(g[0], g[1]);
  if (O.cells[gk]) return E.act(S, { die: O.cells[gk].die, x: g[0], y: g[1] });
  // 目的地にいちばん近づけるマスへ（同じなら小さい目、記号のマスは避ける）
  let best = null;
  for (const k in O.cells) { const [x, y] = k.split(',').map(Number); const t = E.feature(S, x, y); const pen = t === '^' || ((t === 'B' || t === 'S') && S.hp < 5) ? 15 : 0;
    const v = (dg[k] == null ? 99 : dg[k]) * 10 + S.dice[O.cells[k].die] + pen; if (!best || v < best[0]) best = [v, x, y, O.cells[k].die]; }
  // 進む先の敵が道をふさいでいる
  const fo = Object.keys(O.foes).map(Number).map(id => S.foes.find(q => q.id === id)).filter(f => (dg[key(f.x, f.y)] || 99) < (dg[key(S.x, S.y)] || 99)).sort((a, b) => dg[key(a.x, a.y)] - dg[key(b.x, b.y)])[0];
  if (fo && (!best || (dg[key(fo.x, fo.y)] || 99) * 10 <= best[0])) return E.act(S, { die: O.foes[fo.id].die, foe: fo.id });
  if (best && best[0] < (dg[key(S.x, S.y)] || 0) * 10 + 60) return E.act(S, { die: best[3], x: best[1], y: best[2] });
  if (fo) return E.act(S, { die: O.foes[fo.id].die, foe: fo.id });
  if (best) return E.act(S, { die: best[3], x: best[1], y: best[2] });
  return E.act(S, { die: -1, x: S.x, y: S.y });
}
module.exports = { turn, goal, E };
if (require.main === module) {
const st = { win: 0, f: [0, 0, 0, 0], turns: 0, cards: 0, score: 0, shade: 0, kills: 0, gear: 0, stuck: 0, tf: [0, 0, 0], nf: [0, 0, 0], dmg: {}, cause: {} };
for (let i = 0; i < N; i++) {
  const S = E.newRun(1000 + i * 7919); let guard = 0, f0 = 1, t0 = 1;
  while (!S.over && guard++ < 600) { const ev = turn(S); ev.forEach(e => { if (e.t === 'hurt' && e.n > 0) { st.dmg[e.src] = (st.dmg[e.src] || 0) + e.n; S._last = e.src; } }); if (ev.some(e => e.t === 'caught')) st.shade++; if (S.floor !== f0) { st.tf[f0 - 1] += S.turn - t0; st.nf[f0 - 1]++; f0 = S.floor; t0 = S.turn; } }
  if (!S.over) st.stuck++; if (S.over === 'dead') { const k = S.floor + ':' + S._last; st.cause[k] = (st.cause[k] || 0) + 1; }
  if (S.over === 'win') st.win++; st.f[S.floor]++; st.turns += S.turn; st.cards += S.cards; st.score += E.score(S).total; st.kills += S.kills; st.gear += S.gear.length;
}
console.log(MODE, 'N=' + N, 'win', (st.win / N * 100).toFixed(1) + '%', 'died on floor', st.f.slice(1).map((n, i) => i === 2 ? n - st.win : n).join('/'), 'turns', (st.turns / N).toFixed(1), 'turns/floor', st.tf.map((t, i) => (t / (st.nf[i] || 1)).toFixed(1)).join('/'),
  'cards', (st.cards / N).toFixed(1), 'kills', (st.kills / N).toFixed(1), 'gear', (st.gear / N).toFixed(1), 'score', (st.score / N).toFixed(0), 'shade/run', (st.shade / N).toFixed(2), 'stuck', st.stuck);
console.log(' dmg/run', Object.keys(st.dmg).map(k => k + ' ' + (st.dmg[k] / N).toFixed(1)).join(', '), '| death', Object.keys(st.cause).sort().map(k => k + ' ' + (st.cause[k] / N * 100).toFixed(0) + '%').join(', '));
}
