// Lesson generator: node diamond/tools/gen_lessons.js [seed] → diamond/lessons.json (2026-11-30)
// The lessons go concept → procedure: the basics teach one rule each (a step, a hop, a chain of hops, entering the goal,
// finishing it), the strategy lessons one way of thinking each (the farthest move may be a back marble's, a step that
// builds a ladder for the next turn, the order that finishes fastest). Five problems per lesson, easier → harder.
// Every problem: your marbles 'a' (seat 0, moving up to the top point), grey 'x' that never move, s = 'b:t' (t = the goal
// holes, as the puzzles), ok = every right move 'f.t', best = the one shown, and the facts the words use (G rows climbed …).
// Checked again by tools/check_lessons.js.
const E = require('../engine.js'), fs = require('fs');
let seed = +(process.argv[2] || 11); const rng = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const pick = a => a[Math.floor(rng() * a.length)];
const GOAL = E.CAMP10[3], R = E.ROWS[3], inG = new Set(GOAL);
const HEX = []; for (let i = 0; i < E.N; i++) if (E.PT[i] === -1) HEX.push(i);
const ALL = []; for (let i = 0; i < E.N; i++) ALL.push(i);
const blank = () => { const s = E.newGame('std', 2); s.b.fill(0); s.o.cap = 0; s.turn = 0; return s; };
const enc = s => Array.from(s.b, v => v === 1 ? 'a' : v === 2 ? 'x' : '.').join('');
const key = m => m.f + '.' + m.t, g = m => R[m.f] - R[m.t], hops = m => m.j ? m.path.length - 1 : 0;
const mine = s => ALL.filter(i => s.b[i] === 1);
const mv = s => E.moves(s, 0);
function nextBest(s, m) { const c = E.clone(s); c.b[m.t] = c.b[m.f]; c.b[m.f] = 0; c.turn = 0; c.done = null; let b = -99; for (const x of mv(c)) b = Math.max(b, g(x)); return b; }
const uniq = a => [...new Set(a)];
function problem(s, ok, best, extra) { return Object.assign({ s: enc(s) + ':' + GOAL.join(','), ok: uniq(ok.map(key)), best: key(best) }, extra); }

// ---- b_step: no hops anywhere; some marbles are blocked in front; ok = the steps that climb a row
function genStep(np, nx) {
  for (let t = 0; t < 60000; t++) {
    const s = blank(); const mid = HEX.filter(i => R[i] >= 6 && R[i] <= 12);
    for (let k = 0; k < np; k++) { const i = pick(mid); s.b[i] = 1; }
    for (let k = 0; k < nx; k++) { const i = pick(mid); if (!s.b[i]) s.b[i] = 2; }
    const ms = mv(s); if (ms.some(m => m.j)) continue;
    const ok = ms.filter(m => g(m) > 0); if (!ok.length || ok.length > ms.length / 2) continue;
    const blocked = mine(s).filter(f => !ms.some(m => m.f === f && g(m) > 0)).length; if (blocked < 1) continue;
    return problem(s, ok, ok[0], { n: ok.length });
  }
}
// ---- b_hop: one hop climbs two rows; no chains; ok = the moves that climb most
function genHop(np, nx) {
  for (let t = 0; t < 8000; t++) {
    const s = blank(); const mid = HEX.filter(i => R[i] >= 6 && R[i] <= 12);
    for (let k = 0; k < np; k++) { const i = pick(mid); s.b[i] = 1; }
    for (let k = 0; k < nx; k++) { const i = pick(mid); if (!s.b[i]) s.b[i] = 2; }
    const ms = mv(s); if (ms.some(m => hops(m) > 1)) continue;
    const G = Math.max(...ms.map(g)); if (G !== 2) continue;
    const ok = ms.filter(m => g(m) === G); if (ok.length > 2 || !ok.every(m => m.j)) continue;
    if (ms.filter(m => g(m) === 1).length < 2) continue;
    return problem(s, ok, ok[0], { G, h: 1 });
  }
}
// ---- b_chain: the farthest move is a chain of hops (h ≥ minH); stopping halfway climbs less
function genChain(minH, np) {
  for (let t = 0; t < 20000; t++) {
    const s = blank(); let c = pick(HEX.filter(i => R[i] >= 11 && R[i] <= 13)); s.b[c] = 1; const path = [c]; let ok = true;
    for (let h = 0; h < minH; h++) {
      const ds = [0, 1, 2, 3, 4, 5].filter(d => { const r = E.RAY[c][d]; return r.length >= 2 && !s.b[r[0]] && !s.b[r[1]] && R[r[1]] < R[c] && !path.includes(r[1]); });
      if (!ds.length) { ok = false; break; } const r = E.RAY[c][pick(ds)]; s.b[r[0]] = rng() < .5 ? 2 : 1; c = r[1]; path.push(c);
    }
    if (!ok) continue;
    for (let k = 0; k < np; k++) { const i = pick(HEX); if (!s.b[i] && !path.includes(i)) s.b[i] = rng() < .5 ? 1 : 2; }
    const ms = mv(s), G = Math.max(...ms.map(g)), okm = ms.filter(m => g(m) === G);
    if (okm.length > 2 || !okm.every(m => hops(m) >= minH)) continue;
    if (!ms.some(m => m.j && g(m) > 0 && g(m) < G)) continue;
    return problem(s, okm, okm[0], { G, h: hops(okm[0]) });
  }
}
// ---- b_enter / b_finish: the goal with `inside` of yours; ok = the moves that bring one more in (finish: the last one)
function genEnter(inside, out, finish) {
  for (let t = 0; t < 20000; t++) {
    const s = blank(); const gs = GOAL.slice().sort((a, b) => R[a] - R[b]);
    // the goal filled from the tip, a few holes left near its mouth
    const filled = gs.slice(0, inside); filled.forEach(i => s.b[i] = 1);
    const near = HEX.filter(i => R[i] >= 4 && R[i] <= 7);
    for (let k = 0; k < out; k++) { const i = pick(near); if (!s.b[i]) s.b[i] = 1; }
    for (let k = 0; k < 3 + out; k++) { const i = pick(near); if (!s.b[i]) s.b[i] = 2; }
    if (mine(s).length !== inside + out && !finish) continue;
    if (finish && mine(s).filter(i => !inG.has(i)).length !== 1) continue;
    const ms = mv(s), okm = ms.filter(m => !inG.has(m.f) && inG.has(m.t));
    if (!okm.length || okm.length > 3) continue;
    // a forward move that stays outside climbs as much or more (enter is not just "climb most")
    if (!finish && !ms.some(m => !inG.has(m.t) && g(m) >= Math.max(...okm.map(g)))) continue;
    if (finish && !ms.some(m => !inG.has(m.t) && g(m) > 0)) continue;
    const a = mine(s).filter(i => inG.has(i)).length + 1;
    return problem(s, okm, okm.slice().sort((x, y) => hops(y) - hops(x))[0], { a, h: hops(okm[0]) });
  }
}
// ---- s_far: self-play positions; the farthest move is a back marble's, a front marble can also hop (less)
const POS = [];
function selfPlay(games) {
  for (let k = 0; k < games; k++) {
    let s = E.newGame('std', 2);
    for (let i = 0; i < 2; i++) { const ms = E.moves(s); E.apply(s, pick(ms)); }
    while (!s.done && s.ply < 70) { const r = E.think(s, 7, { rng }); if (!r) break; E.apply(s, r.m); if (s.turn === 0 && s.ply >= 10) POS.push(E.clone(s)); }
  }
}
function genFar(minG) {
  for (let t = 0; t < POS.length * 2; t++) {
    const q = pick(POS), s = blank(); for (let i = 0; i < E.N; i++) s.b[i] = q.b[i] ? (E.seatOf(q.b[i]) === 0 ? 1 : 2) : 0;
    const my = mine(s); if (my.some(i => inG.has(i))) continue;
    const ms = mv(s), G = Math.max(...ms.map(g)); if (G < minG || G > minG + 1) continue;
    const okm = ms.filter(m => g(m) === G); if (okm.length > 2) continue;
    const rs = my.map(i => R[i]).sort((a, b) => a - b), med = rs[rs.length >> 1];
    if (!okm.every(m => R[m.f] >= med + 2)) continue;   // a back marble
    const front = ms.filter(m => m.j && g(m) >= 2 && R[m.f] < med); if (!front.length) continue;
    return problem(s, okm, okm[0], { G, h: hops(okm[0]), gf: Math.max(...front.map(g)) });
  }
}
// ---- s_ladder: no move climbs two rows; ok = the steps after which your next move climbs most (the greys stand still)
function genLadder(np, nx, minN) {
  for (let t = 0; t < 30000; t++) {
    const s = blank(); const mid = HEX.filter(i => R[i] >= 6 && R[i] <= 13);
    for (let k = 0; k < np; k++) { const i = pick(mid); s.b[i] = 1; }
    for (let k = 0; k < nx; k++) { const i = pick(mid); if (!s.b[i]) s.b[i] = 2; }
    const ms = mv(s); if (Math.max(...ms.map(g)) > 1) continue;
    const nb = ms.map(m => [m, nextBest(s, m)]), N = Math.max(...nb.map(x => x[1])); if (N < minN) continue;
    const okm = nb.filter(x => x[1] === N).map(x => x[0]); if (okm.length > 2) continue;
    const plain = ms.filter(m => g(m) === 1 && !okm.includes(m)); if (!plain.length) continue;   // a step that only climbs is wrong
    return problem(s, okm, okm[0], { N, nx: Math.max(...plain.map(m => nextBest(s, m))) });
  }
}
// ---- s_deep: 2–3 marbles, all into the goal in the fewest moves; the move that climbs most first is slower
function genDeep(np, par) {
  for (let t = 0; t < 6000; t++) {
    const s = blank(); const dens = .16 + rng() * .14;
    HEX.forEach(i => { if (rng() < dens) s.b[i] = 2; });
    const lo = HEX.filter(i => !s.b[i] && R[i] >= 5 + par && R[i] <= 8 + par * 1.4); if (lo.length < np) continue;
    for (let k = 0; k < np; k++) { let i; do i = pick(lo); while (s.b[i]); s.b[i] = 1; }
    const r = E.solveExact(s, 0, GOAL, par + 1, 80000); if (r.n !== par) continue;
    const ms = mv(s), dn = [], after = m => { const c = E.clone(s); c.b[m.t] = c.b[m.f]; c.b[m.f] = 0; const q = E.solveExact(c, 0, GOAL, par + 1, 80000); return q.n < 0 ? 99 : q.n + 1; };
    const G = Math.max(...ms.map(g)), gm = ms.filter(m => g(m) === G);
    const gd = gm.map(m => [key(m), after(m)]); if (gd.some(x => x[1] === par)) continue;   // the move that climbs most is slower (checked first: cheap rejects)
    for (const m of ms) { const k = key(m), x = gd.find(y => y[0] === k); dn.push(x || [k, after(m)]); }
    const okk = dn.filter(x => x[1] === par).map(x => x[0]); if (!okk.length || okk.length > 3) continue;
    const best = ms.find(m => key(m) === okk[0]);
    return { s: enc(s) + ':' + GOAL.join(','), ok: okk, best: key(best), N: par, dn: dn.filter(x => x[1] < 99) };
  }
}
const L = [];
const T0 = Date.now(); function lesson(id, course, list) { list = list.filter(Boolean); L.push({ id, course, problems: list }); console.error(id, list.length, ((Date.now() - T0) / 1000).toFixed(0) + 's'); fs.writeFileSync(__dirname + '/../lessons.json', JSON.stringify({ v: 1, steps: L })); }
{ const a = []; for (const [p, x] of [[3, 3], [3, 4], [4, 4], [4, 5], [5, 5], [3, 5], [4, 6], [5, 6], [5, 7]]) { if (a.length >= 5) break; const q = genStep(p, x); if (q) a.push(q); } lesson('b_step', 'basic', a); }
lesson('b_hop', 'basic', [genHop(2, 3), genHop(3, 4), genHop(3, 5), genHop(4, 6), genHop(5, 7)]);
lesson('b_chain', 'basic', [genChain(2, 4), genChain(2, 6), genChain(3, 6), genChain(3, 8), genChain(4, 8)]);
lesson('b_enter', 'basic', [genEnter(5, 2), genEnter(6, 2), genEnter(6, 3), genEnter(7, 2), genEnter(7, 3)]);
lesson('b_finish', 'basic', [genEnter(9, 1, 1), genEnter(9, 1, 1), genEnter(9, 1, 1), genEnter(9, 1, 1), genEnter(9, 1, 1)]);
selfPlay(16);
lesson('s_far', 'strategy', [genFar(3), genFar(4), genFar(5), genFar(6), genFar(7)]);
lesson('s_ladder', 'strategy', [genLadder(3, 5, 3), genLadder(3, 6, 4), genLadder(4, 6, 4), genLadder(4, 8, 5), genLadder(5, 8, 6)]);
// s_deep from the puzzles' 'all' positions (their par is the exact minimum and the greedy line is slower), mirrored left ↔ right so
// they are new boards: kept when 1–3 first moves reach the minimum and the move that climbs most is not one of them
const MIR = E.CELLS.map(c => E.CELLS.findIndex(d => Math.abs(d.sx + c.sx) < 1e-6 && Math.abs(d.sy - c.sy) < 1e-6));
const PZA = require('../puzzles.json').themes.find(t => t.id === 'all').list;
function deepFrom(want, used) {
  const cand = PZA.filter(q => !used.has(q)).sort((a, b) => Math.abs(a.n - want.n) - Math.abs(b.n - want.n) || Math.abs(a.b.split('a').length - 1 - want.np) - Math.abs(b.b.split('a').length - 1 - want.np));
  for (const q of cand) {
    used.add(q);
    const s = blank(); for (let i = 0; i < E.N; i++) { const c = q.b[i]; s.b[MIR[i]] = c === 'a' ? 1 : c === 'x' ? 2 : 0; }
    const par = q.n, ms = mv(s), after = m => { const c = E.clone(s); c.b[m.t] = c.b[m.f]; c.b[m.f] = 0; const r = E.solveExact(c, 0, GOAL, par + 2, 300000); return r.n < 0 ? 99 : r.n + 1; };
    const dn = ms.map(m => [key(m), after(m)]), okk = dn.filter(x => x[1] === par).map(x => x[0]); if (!okk.length || okk.length > 3) continue;
    const G = Math.max(...ms.map(g)); if (ms.filter(m => g(m) === G).every(m => okk.includes(key(m)))) continue;
    return { s: enc(s) + ':' + GOAL.join(','), ok: okk, best: okk[0], N: par, dn: dn.filter(x => x[1] < 99) };
  }
}
const usedP = new Set();
lesson('s_deep', 'strategy', [{ n: 3, np: 2 }, { n: 4, np: 2 }, { n: 4, np: 2 }, { n: 5, np: 2 }, { n: 5, np: 3 }].map(w => deepFrom(w, usedP)));
fs.writeFileSync(__dirname + '/../lessons.json', JSON.stringify({ v: 1, steps: L }));
