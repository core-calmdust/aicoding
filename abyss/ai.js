/* Paper Abyss — ボット（シミュレーション・テスト・画面のヒントで使う）
   smart：寄り道しつつ松明が減ったら階段へ。speed：階段へ最短。 */
(function (G) {
'use strict';
const E = G.ScrawlEngine, D = G.ScrawlData;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function field(S, tx, ty) {
  const dist = {}; const q = [[tx, ty]]; dist[E.key(tx, ty)] = 0;
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy, k = E.key(nx, ny);
      if (k in dist || !E.edgeOpen(S, x, y, nx, ny)) continue;
      if (S.cells[ny][nx].t === '?') continue;
      dist[k] = dist[E.key(x, y)] + 1; q.push([nx, ny]);
    }
  }
  return dist;
}
function goals(S, style) {
  const out = []; const sec = (x, y) => S.secs[E.secOf(x, y)].open;
  for (let y = 0; y < E.H; y++) for (let x = 0; x < E.W; x++) {
    const c = S.cells[y][x]; if (c.used) continue;
    if (c.t === 'D' && (sec(x, y) || true)) out.push([x, y, 'D']);
    if (!sec(x, y)) continue;
    if (c.t === 'k') out.push([x, y, 'k']);
    if (style === 'speed') continue;
    if ('pc$o'.includes(c.t)) out.push([x, y, c.t]);
    if (c.t === 'h' && S.hp < S.hpMax - 1) out.push([x, y, 'h']);
    if (c.t === 'M' && S.silver >= 12) out.push([x, y, 'M']);
    if (c.t === 'F' && S.food > 0 && S.hp < S.hpMax - 6) out.push([x, y, 'F']);
  }
  const bs = S.boss && S.foes.find(f => f.id === S.boss && f.hp > 0); if (bs && sec(bs.x, bs.y)) out.push([bs.x, bs.y, 'D']);
  // 閉じた区画の入り口（扉の向こう）
  S.doors.forEach(d => { if (!d.open) return; const a = [d.x, d.y], b = d.d === 'V' ? [d.x + 1, d.y] : [d.x, d.y + 1]; [a, b].forEach(p => { if (!S.secs[E.secOf(p[0], p[1])].open) out.push([p[0], p[1], 'U']); }); });
  return out;
}
function chooseGoal(S, style) {
  const me = field(S, S.x, S.y); const gs = goals(S, style).filter(g => me[E.key(g[0], g[1])] != null);
  const toStairs = gs.find(g => g[2] === 'D');
  const low = S.hp <= S.hpMax * .45, isBoss = S.floor >= 3;
  if (toStairs && style !== 'speed' && style !== 'greedy' && low && !isBoss) return toStairs;
  if (toStairs && isBoss && S.hp < S.hpMax * .6 && style !== 'speed') { const heal = gs.filter(g => 'hFp'.includes(g[2])).sort((p, q) => me[E.key(p[0], p[1])] - me[E.key(q[0], q[1])])[0]; if (heal) return heal; }
  if (toStairs && (style === 'speed' || style !== 'greedy' && S.torch <= (isBoss ? Math.ceil(me[E.key(toStairs[0], toStairs[1])] / 3) + 12 : Math.max(3, Math.ceil(me[E.key(toStairs[0], toStairs[1])] / 3) + 2)))) return toStairs;
  let best = null, bd = 1e9;
  gs.forEach(g => { if (g[2] === 'D') return; const d = me[E.key(g[0], g[1])] + (g[2] === 'U' ? 1 : 0); if (d < bd) { bd = d; best = g; } });
  if (best) return best;
  if (toStairs) return toStairs;
  // 鍵の扉が閉じていて鍵も見えない：閉じた区画のどこか
  return null;
}
function pending(S, style) {
  const p = S.pending; if (!p) return null;
  if (p.type === 'miracle') return { a: 'miracle', op: S.torch < 6 ? 'torch' : S.hp < S.hpMax - 3 ? 'hp' : 'weapon' };
  if (p.type === 'chest') return { a: 'chest', op: p.rolls.length < (style === 'speed' ? 1 : 2) ? 'roll' : 'take' };
  if (p.type === 'shop') { const it = (style === 'speed' ? ['torch', 'tonic'] : ['whet', 'plate', 'heart', 'torch', 'tonic', 'jerky']).find(id => { const s = D.SHOP.find(x => x.id === id); return !p.bought[id] && S.silver >= E.shopPrice(S, s) && (id !== 'torch' || S.torch < 8) && (id !== 'tonic' || S.hp < S.hpMax - 5) && (id !== 'jerky' || S.food < 2); }); if (it) return { a: 'shop', op: 'buy', id: it }; if (S.potions.length && !p.sold) { p.sold = 1; return { a: 'shop', op: 'sell', i: 0 }; } return { a: 'shop', op: 'close' }; }
  if (p.type === 'camp') return { a: 'camp', op: S.hp < S.hpMax - 3 ? 'rest' : 'skip' };
  if (p.type === 'stairs') return { a: 'stairs', op: 'down' };
  if (p.type === 'remains') return { a: 'remains', op: p.rolled ? 'close' : 'roll' };
}
// 1手：ダイスを1個（か2個）選んで行動。なければ null（ターン終了）
function step(S, style) {
  style = style || 'smart';
  const pa = pending(S, style); if (pa) return pa;
  if (S.over) return null;
  const free = S.dice.map((d, i) => d.used ? -1 : i).filter(i => i >= 0); if (!free.length) return null;
  // 弱った体：未鑑定の薬を飲んでみる
  if (S.hp <= 6 && S.potions.length) return { a: 'drink', i: 0 };
  const foes = E.adjFoes(S);
  if (foes.length) {
    for (let a = 0; a < free.length; a++) for (let b = a + 1; b < free.length; b++) { const o = E.options(S, [free[a], free[b]]); if (o.sweep && foes.length >= 2) return { a: 'sweep', dice: [free[a], free[b]] }; }
    const f = foes.slice().sort((a, b) => a.hp - b.hp)[0]; const g = D.FOES[f.kind].guard;
    // 主の前で体力が少ないときは、最後のダイスを守りに回す（インクは鎧を通る）
    if (style === 'smart' && foes.some(x => x.kind === 'scribe') && free.length === 1 && S.hp <= +(G.process && process.env.BG || 10)) {
      const i = free[0], o = E.options(S, [i]); if (o.sentinel) return { a: 'sentinel', dice: [i] }; if (o.sym === 'shield') return { a: 'sym', dice: [i] }; return { a: 'guard', dice: [i] }; }
    const by = free.map(i => [i, S.dice[i].v]).sort((a, b) => b[1] - a[1]);
    for (const [i, v] of by) { const o = E.options(S, [i]); if (o.bash) return { a: 'bash', dice: [i], tid: f.id }; }
    for (const [i, v] of by) { if (v >= g) return { a: 'fight', dice: [i], tid: f.id }; }
    for (const [i, v] of by) { const o = E.options(S, [i]); if (o.sym === 'sword') return { a: 'sym', dice: [i], tid: f.id }; }
    for (const [i, v] of by) { const o = E.options(S, [i]); if (o.sentinel) return { a: 'sentinel', dice: [i] }; }
    for (const [i, v] of by) { const o = E.options(S, [i]); if (o.sym === 'shield') return { a: 'sym', dice: [i] }; }
    return { a: 'guard', dice: [by[0][0]] };
  }
  // 呼応できる紋章は使う
  for (const i of free) { const o = E.options(S, [i]); if (o.sym && o.sym !== 'moon' && E.echoCells(S, o.sym).length) return { a: 'sym', dice: [i] }; }
  for (const i of free) { const o = E.options(S, [i]); if (o.sym === 'moon' && E.echoCells(S, 'moon').length) return { a: 'sym', dice: [i] }; }
  if (E.adjScratch(S).length) { const i = free.filter(i => S.dice[i].v >= 4).sort((a, b) => S.dice[a].v - S.dice[b].v)[0]; if (i != null) return { a: 'search', dice: [i] }; }
  if (E.adjLocked(S)) { const i = free.find(i => E.options(S, [i]).breach); if (i != null) return { a: 'breach', dice: [i] }; }
  const goal = S.used.move ? null : chooseGoal(S, style);
  if (goal) {
    const fd = field(S, goal[0], goal[1]);
    let best = null, bd = fd[E.key(S.x, S.y)] == null ? 1e9 : fd[E.key(S.x, S.y)], bi = -1;
    const order = free.slice().sort((a, b) => S.dice[b].v - S.dice[a].v);
    for (const i of order) {
      const R = E.reach(S, S.dice[i].v);
      for (const k in R) { const d = fd[k]; if (d != null && d < bd) { bd = d; best = k; bi = i; } }
      if (best) break;
    }
    if (best) { // 必要な分だけの目を使う
      const need = E.reach(S, 6)[best] ? E.reach(S, 6)[best].c : S.dice[bi].v;
      const fit = free.filter(i => S.dice[i].v >= need).sort((a, b) => S.dice[a].v - S.dice[b].v)[0];
      const use = fit != null && E.reach(S, S.dice[fit].v)[best] ? fit : bi;
      const [x, y] = best.split(',').map(Number); return { a: 'move', dice: [use], x, y };
    }
  }
  // 松明を守る
  for (const i of free) { const o = E.options(S, [i]); if (o.sym === 'torch' && !S.torchSaved) return { a: 'sym', dice: [i] }; }
  return null;
}
function playTurn(S, style, hook) {
  const evs = E.roll(S); if (hook) hook('roll', evs);
  for (let n = 0; n < 40; n++) { const a = step(S, style); if (!a) break; const ev = E.act(S, a); if (hook) hook(a, ev); if (!ev.length && !S.pending) break; if (S.over) return; }
  while (S.pending && !S.over) { const a = pending(S, style); const ev = E.act(S, a); if (hook) hook(a, ev); }
  if (!S.over) { const ev = E.endTurn(S); if (hook) hook('end', ev); }
}
function playRun(seed, diff, style, max) { const S = E.newRun(seed, diff); for (let t = 0; t < (max || 80) && !S.over; t++) playTurn(S, style); return S; }
G.ScrawlAI = { step, playTurn, playRun, pending, chooseGoal };
})(typeof window !== 'undefined' ? window : globalThis);
