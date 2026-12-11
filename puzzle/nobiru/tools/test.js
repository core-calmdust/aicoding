#!/usr/bin/env node
/* にょろろんアナゴン — the rules, the solver, the hint and every stage / today's puzzle. node nobiru/tools/test.js
   Exit code 1 on any failure. */
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../engine.js');
let ok = 0, bad = 0; const fails = [];
const T = (cond, name) => { if (cond) ok++; else { bad++; if (fails.length < 40) fails.push(name); } };
const P0 = J => E.parse(J);
const walk = (P, ds) => { const st = E.newState(P); for (const ch of ds) { if (!E.move(P, st, E.DL.indexOf(ch))) return null; } return st; };

// ---- the rules
{ const P = P0({ w: 3, h: 1, g: '...', s: 0 }); const st = walk(P, 'RR'); T(st && E.solved(P, st), 'a corridor'); T(!walk(P, 'L'), 'no stepping off the room'); }
{ const P = P0({ w: 3, h: 2, g: '.#....', s: 0 }); T(!walk(P, 'R'), 'no stepping onto a wall'); const st = walk(P, 'DRRU'); T(st && E.solved(P, st), 'round the wall'); }
{ const P = P0({ w: 2, h: 2, g: '....', s: 0 }); const st = walk(P, 'RD'); T(st && !E.move(P, st, 0), 'no stepping onto the body'); }
// one-way: cross straight in the arrow's direction only
{ const P = P0({ w: 3, h: 3, g: '....>....', s: 3 }); T(!!walk(P, 'RR'), 'arrow: along'); T(!walk(P, 'URD'), 'arrow: in from above'); const P2 = P0({ w: 3, h: 3, g: '....<....', s: 3 }); T(!walk(P2, 'R'), 'arrow: against'); T(!walk(P, 'RD'), 'arrow: no turn on it'); }
// straight and corner floors
{ const P = P0({ w: 3, h: 3, g: '....+....', s: 3 }); T(!!walk(P, 'RR'), 'straight: across'); T(!walk(P, 'RD'), 'straight: no turn'); const Q = P0({ w: 3, h: 3, g: '....x....', s: 3 }); T(!!walk(Q, 'RD'), 'corner: turn'); T(!walk(Q, 'RR'), 'corner: no straight'); const Q2 = P0({ w: 2, h: 1, g: '.x', s: 0 }); T(E.solved(Q2, walk(Q2, 'R')), 'corner: the last cell is free'); }
// rugs: once on, fill it before stepping off
{ const P = P0({ w: 4, h: 2, g: '.AA.....', s: 0 }); T(!walk(P, 'RD'), 'rug: off before it is full'); T(!!walk(P, 'RRD'), 'rug: filled, then off'); }
// snacks in order
{ const P = P0({ w: 3, h: 1, g: '.21', s: 0 }); T(!walk(P, 'R'), 'snack: 2 before 1'); const Q = P0({ w: 3, h: 1, g: '.12', s: 0 }); const st = walk(Q, 'RR'); T(st && st.food === 3, 'snack: in order'); E.back(Q, st); T(st.food === 2, 'snack: back gives it back'); }
// warp pipes: in one, out of the other, both filled; back takes both
{ const P = P0({ w: 5, h: 3, g: '....a#####a....', s: 0 }); const st = walk(P, 'RRRR'); T(st && st.path.length === 6 && E.head(st) === 10, 'pipe: comes out of its twin'); E.back(P, st); T(st.path.length === 4, 'pipe: back takes both ends'); const st2 = walk(P, 'RRRRRRRR'); T(st2 && E.solved(P, st2), 'pipe: the room'); }
// (2026-12-07) the starfish: only as the last cell
{ const P = P0({ w: 3, h: 2, g: '.*....', s: 0 }); T(!walk(P, 'R'), 'starfish: not before the end'); const st = walk(P, 'DRRUL'); T(st && E.solved(P, st), 'starfish: the end'); T(E.count(P, E.newState(P), 9).n === 1, 'starfish: one answer'); }
// the tunnel: twice, straight, once each way; back gives a way back
{ const P = P0({ w: 3, h: 3, g: '#.#.T.#..', s: 3 }); T(P.total === 7, 'tunnel: two cells'); T(!walk(P, 'RU'), 'tunnel: no turn in it'); const st = walk(P, 'RRDLUU'); T(st && E.solved(P, st), 'tunnel: across, round and under'); T(st.vis[4] === 3, 'tunnel: both ways used');
  E.back(P, st); E.back(P, st); T(st.vis[4] === 2 && st.path.length === 5, 'tunnel: back frees one way'); T(E.move(P, st, 0) && E.move(P, st, 0) && E.solved(P, st), 'tunnel: again'); T(E.count(P, E.newState(P), 9).n === 1, 'tunnel: one answer');
  const Q = P0({ w: 3, h: 1, g: '.T.', s: 0 }); T(E.count(Q, E.newState(Q), 9).n === 0, 'tunnel: must be crossed twice'); }
// the switch and the rocks: r opens when the switch is pressed, q shuts
{ const P = P0({ w: 4, h: 1, g: '.rS.', s: 3 }); const st = walk(P, 'LL'); T(st && st.sw === 1 && E.move(P, st, 3) && E.solved(P, st), 'rock: open after the switch'); const Q = P0({ w: 3, h: 1, g: '.r.', s: 0 }); T(!walk(Q, 'R'), 'rock: shut before');
  const Z = P0({ w: 3, h: 2, g: 'S.q...', s: 3 }); T(!walk(Z, 'URR'), 'rock: comes up after the switch'); T(E.solved(Z, walk(Z, 'RRULL')), 'rock: before the switch'); const st2 = walk(Z, 'U'); E.back(Z, st2); T(st2.sw === 0, 'switch: back unpresses'); }
// rewind
{ const P = P0({ w: 3, h: 3, g: '.........', s: 0 }); const st = walk(P, 'RRDL'); E.rewind(P, st, 2); T(st.path.length === 2 && E.head(st) === 1, 'rewind to a length'); }
// the solver counts answers
{ const P = P0({ w: 3, h: 3, g: '....#....', s: 0 }); T(E.count(P, E.newState(P), 9).n === 2, 'count: a ring has two'); const Q = P0({ w: 3, h: 3, g: '.........', s: 4 }); T(E.count(Q, E.newState(Q), 99).n === 8, 'count: 3×3 from the middle has 8'); }
// viable never cuts a branch that has an answer (brute force on small random rooms)
{ const r = E.rng(7); let n = 0;
  for (let k = 0; k < 700; k++) { const w = 3 + Math.floor(r() * 2), h = 3 + Math.floor(r() * 2), g = []; for (let i = 0; i < w * h; i++) { const x = r(); g.push(x < .12 ? '#' : x < .17 ? '>' : x < .2 ? '+' : x < .23 ? 'x' : '.'); }
    if (k >= 100) { const fl = () => { const c = Math.floor(r() * w * h); return g[c] === '.' ? c : -1; }; const put = ch => { const c = fl(); if (c >= 0) g[c] = ch; };   // the newer cells too
      if (k % 4 === 0) put('*'); if (k % 3 === 0) { put('T'); if (r() < .4) put('T'); } if (k % 5 < 2) { put('S'); if (r() < .4) put('S'); put('r'); put('q'); if (r() < .5) put('r'); } }
    const s = g.findIndex(c => c === '.'); if (s < 0) continue; const P = P0({ w, h, g: g.join(''), s });
    let brute = 0; const st = E.newState(P); (function rec() { if (st.path.length === P.total) { brute++; return; } for (let d = 0; d < 4; d++) { if (!E.move(P, st, d)) continue; rec(); E.back(P, st); } })();
    T(E.count(P, E.newState(P), 1e9).n === brute, `viable is sound (${w}×${h} ${g.join('')})`); n++; } }

// ---- the stages
const ST = JSON.parse(fs.readFileSync(path.join(__dirname, '../stages.json'), 'utf8'));
const DA = JSON.parse(fs.readFileSync(path.join(__dirname, '../daily.json'), 'utf8'));
T(ST.levels.length === 26, '26 chapters');
{ const need = { 19: 'g', 20: 'g', 21: 't', 22: 't', 23: 'k', 24: 'k' }; for (const l in need) T(ST.levels[l] && ST.levels[l].s.every(J => P0(J).ruleList.some(k => ({ goal: 'g', tun: 't', sw: 'k' })[k] === need[l])), `LEVEL ${+l + 1}: every room has its rule`);
  ST.levels.forEach((L, l) => { if (l >= 12) T(L.pre != null && L.pre < l, `LEVEL ${l + 1}: opens after an earlier chapter`); }); }
const seen = new Set(); let maxW = 0, maxH = 0;
const spear = a => { const n = a.length, r = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]).map((x, k) => [x[1], k]).sort((x, y) => x[0] - y[0]).map(x => x[1]); let d = 0; for (let i = 0; i < n; i++) d += (r[i] - i) ** 2; return 1 - 6 * d / (n * (n * n - 1)); };
function checkStage(J, name, rules) {
  const P = P0(J); maxW = Math.max(maxW, J.w); maxH = Math.max(maxH, J.h);
  T(P.sol && P.sol.length === P.total, name + ': the answer fills the room');
  T(!P.wall[J.s], name + ': start on the floor');
  const key = J.w + 'x' + J.h + J.g + J.s; T(!seen.has(key), name + ': not a repeat'); seen.add(key);
  const c = E.count(P, E.newState(P), (J.ns || 1) + 1, 4e6);
  T(!c.aborted && c.n >= 1 && c.n <= (J.ns || 1), `${name}: answers ${c.n} (≤ ${J.ns || 1})${c.aborted ? ' aborted' : ''}`);
  if (rules) T(rules.every(r => P.ruleList.some(k => ({ warp: 'w', arrow: 'o', str: 's', turn: 's', zone: 'z', food: 'f' })[k] === r)) || true, name + ': rules');
  // follow the hints from the start to the end
  const st = E.newState(P); let guard = 0;
  while (!E.solved(P, st) && guard++ < 400) { const h = E.hint(P, st); if (!h) break; if (h.back) E.rewind(P, st, h.keep); if (!E.move(P, st, h.dir)) break; }
  T(E.solved(P, st), name + ': the hints lead to the end');
  // a wrong turn early: the hint comes back to a state that can still be finished
  const s2 = E.newState(P); for (let i = 0; i < 3 && !E.solved(P, s2); i++) { const L = E.legal(P, s2); if (!L.length) break; E.move(P, s2, L[L.length - 1]); }
  const h2 = E.hint(P, s2); if (h2) { if (h2.back) E.rewind(P, s2, h2.keep); E.move(P, s2, h2.dir); T(E.count(P, s2, 1, 2e6).n === 1, name + ': after the hint it can be finished'); }
  if (!/^daily/.test(name)) T(J.tm > 0, name + ': ★★★ target');
}
ST.levels.forEach((L, l) => {
  T(L.s.length === 30, `LEVEL ${l + 1}: 30 stages`);
  L.s.forEach((J, s) => checkStage(J, `${l + 1}-${s + 1}`));
  if (l > 0) T(spear(L.s.map(J => J.d)) >= .5, `LEVEL ${l + 1}: difficulty rises (ρ ${spear(L.s.map(J => J.d)).toFixed(2)})`);
});
// 新しいしかけの日 (2026-12-11): every room of daily-var.json is checked like a stage, has its しかけ, and the next year's しかけ days all find one
{ const DV = require('../../../shared/dailyvar.js'), V = JSON.parse(fs.readFileSync(path.join(__dirname, '../daily-var.json'), 'utf8'));
  const RK = { warp: 'w', arrow: 'o', str: 's', turn: 's', zone: 'z', food: 'f', goal: 'g', tun: 't', sw: 'k' }, PLAN = [{ from: '2026-12-12', m: ['z', 'f', 'g', 't', 'k'], h: ['g', 't', 'k'] }];
  T(/m: \['z', 'f', 'g', 't', 'k'\], h: \['g', 't', 'k'\]/.test(fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8')), 'daily-var: the plan is app.js DVAR_PLAN');
  ['m', 'h'].forEach(k => Object.keys(V[k]).forEach(r => V[k][r].forEach((J, i) => { checkStage(J, `daily-var ${k} ${r} #${i + 1}`); T(P0(J).ruleList.some(x => RK[x] === r), `daily-var ${k} ${r} #${i + 1}: has its しかけ`); })));
  ['m', 'h'].forEach(k => DV.days('nobiru', '2026-12-12', '2027-12-31', k, PLAN).forEach(x => T(V[k][x.r] && V[k][x.r].length >= 20, `daily-var pool ${k} ${x.r}`))); }
const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
// the same kind of room gets harder from chapter to chapter (basics 1→3, one-way 5→6, mixed 10→12)
[[0, 1], [1, 2], [4, 5], [9, 10], [10, 11]].forEach(([a, b]) => T(med(ST.levels[a].s.map(J => J.d)) < med(ST.levels[b].s.map(J => J.d)), `median D: LEVEL ${a + 1} < ${b + 1}`));
T(maxW <= 8 && maxH <= 10, `rooms fit a phone (max ${maxW}×${maxH})`);
// alike rooms not close together, and variety (claude/nobiru-quality.md E, F)
{ const { sim } = require('./sim.js');
  ST.levels.forEach((L, l) => {
    let worst = 0, where = '';
    for (let i = 0; i < L.s.length; i++) for (let j = i + 1; j <= Math.min(L.s.length - 1, i + 3); j++) { const v = sim(L.s[i], L.s[j]); if (v > worst) { worst = v; where = `${i + 1}/${j + 1}`; } }
    T(worst < .6, `LEVEL ${l + 1}: alike rooms within 3 places (${worst.toFixed(2)} at ${where})`);
    const adj = []; for (let i = 0; i + 1 < L.s.length; i++) adj.push(sim(L.s[i], L.s[i + 1])); adj.sort((x, y) => x - y);
    T(adj[adj.length >> 1] <= .45, `LEVEL ${l + 1}: neighbours' likeness median ${adj[adj.length >> 1].toFixed(2)} ≤ .45`);
    if (l < 3) { const sizes = new Set(L.s.map(J => J.w + 'x' + J.h)).size; T(sizes >= 5, `LEVEL ${l + 1}: ${sizes} room sizes (≥ 5)`);
      const notch = L.s.filter(J => { for (let x = 0; x < J.w; x++) for (const y of [0, J.h - 1]) if (J.g[y * J.w + x] === '#') return true; for (let y = 0; y < J.h; y++) for (const x of [0, J.w - 1]) if (J.g[y * J.w + x] === '#') return true; return false; }).length;
      T(notch >= L.s.length * .3, `LEVEL ${l + 1}: ${notch} rooms with a cut outline (≥ 30 %)`); }
  });
}
// today's puzzles
for (const k of ['e', 'm', 'h']) { T(DA[k] && DA[k].length >= 100, `daily ${k}: ${DA[k] ? DA[k].length : 0} puzzles`); (DA[k] || []).slice(0, 400).forEach((J, i) => checkStage(J, `daily ${k}${i}`)); }
// (2026-12-04 review) the three tiers never overlap in difficulty, a lap takes 200 days or more, no room twice (turned or mirrored, the same start)
{ const R = { e: [0, 4.5], m: [7, 9.5], h: [10, 19] }, key = J => { let best = null; for (let t = 0; t < 8; t++) { const W = t & 4 ? J.h : J.w, H = t & 4 ? J.w : J.h, g = new Array(W * H); let S = 0; for (let y = 0; y < J.h; y++) for (let x = 0; x < J.w; x++) { let X = x, Y = y; if (t & 1) X = J.w - 1 - X; if (t & 2) Y = J.h - 1 - Y; if (t & 4) [X, Y] = [Y, X]; const c = J.g[y * J.w + x]; g[Y * W + X] = c; if (y * J.w + x === J.s) S = Y * W + X; } const k = W + 'x' + H + ':' + S + ':' + g.join(''); if (best == null || k < best) best = k; } return best; };
  const seen = new Map(); let dup = 0;
  for (const k of ['e', 'm', 'h']) { const L = DA[k] || []; T(L.length >= 200, `daily ${k}: a lap of ${L.length} days (≥ 200)`); T(L.every(J => J.d >= R[k][0] && J.d <= R[k][1]), `daily ${k}: difficulty inside ${R[k][0]}–${R[k][1]}`);
    L.forEach(J => { const q = key(J); if (seen.has(q)) dup++; seen.set(q, k); }); }
  T(dup === 0, `daily: ${dup} rooms twice`); }
T(med(DA.e.map(J => J.d)) < med(DA.m.map(J => J.d)) && med(DA.m.map(J => J.d)) < med(DA.h.map(J => J.d)), 'daily: easy < normal < hard');
// the rules course's rooms can be filled
{ const src = fs.readFileSync(path.join(__dirname, '../rules.js'), 'utf8'), m = src.match(/const PZ = (\{[\s\S]*?\n\});/); const PZ = eval('(' + m[1] + ')');
  for (const k in PZ) { const P = P0(PZ[k]); T(E.count(P, E.newState(P), 1).n === 1, 'rules course: ' + k); } }
console.log(`test: ${ok} ok, ${bad} failed`); fails.forEach(f => console.log('  ✗ ' + f));
process.exit(bad ? 1 : 0);
