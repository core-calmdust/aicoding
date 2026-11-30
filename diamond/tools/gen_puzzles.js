// Puzzle generator: node diamond/tools/gen_puzzles.js [seed] → diamond/puzzles.json
// Themes (all: your pieces = seat 0, moving up to the top point; the grey marbles never move; par = the exact minimum,
// found by breadth-first search over every position of your pieces — engine.solveExact):
//   chain  ジャンプの連鎖: one move — hop one marble to the ★ hole (a chain of 2–6 hops among decoys)
//   reach  最短でゴールへ: one marble into the goal point in the fewest moves (2–5); the greedy line (always the move that
//          climbs most) needs more
//   all    N手で全部運ぶ: 2–3 marbles all into the goal point in N moves (3–8); greedy needs more
const E = require('../engine.js'), fs = require('fs');
let seed = +(process.argv[2] || 7); const rng = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const pick = a => a[Math.floor(rng() * a.length)];
const GOAL = E.CAMP10[3], R = E.ROWS[3];
const HEX = []; for (let i = 0; i < E.N; i++) if (E.PT[i] === -1) HEX.push(i);
function blank() { const s = E.newGame('std', 2); s.b.fill(0); s.o.cap = 0; return s; }
const enc = s => Array.from(s.b, v => v === 1 ? 'a' : v === 2 ? 'x' : '.').join('');
function greedy(s0, tgt, maxD) {   // always the move that climbs most (ties: first); count moves until done
  const s = E.clone(s0); const inT = new Set(tgt);
  for (let d = 1; d <= maxD; d++) { const ms = E.moves(s, 0); if (!ms.length) return 99; let best = null, bv = -1e9; for (const m of ms) { const v = R[m.f] - R[m.t]; if (v > bv) { bv = v; best = m; } } s.b[best.t] = s.b[best.f]; s.b[best.f] = 0; let ok = true; for (let i = 0; i < E.N; i++) if (s.b[i] === 1 && !inT.has(i)) ok = false; if (ok) return d; }
  return 99;
}
const out = { v: 1, themes: [] };
// ---- chain
function genChain(hops) {
  for (let tries = 0; tries < 4000; tries++) {
    const s = blank(); let c = pick(HEX.filter(i => R[i] >= 11)); const start = c; s.b[c] = 1; const path = [c]; let ok = true;
    for (let h = 0; h < hops; h++) {
      const dirs = [0, 1, 2, 3, 4, 5].filter(d => { const r = E.RAY[c][d]; return r.length >= 2 && !s.b[r[0]] && !s.b[r[1]] && R[r[1]] <= R[c] + (h % 2 ? 1 : 0) && !path.includes(r[1]); });
      if (!dirs.length) { ok = false; break; } const d = pick(dirs); const r = E.RAY[c][d]; s.b[r[0]] = 2; c = r[1]; path.push(c);
    }
    if (!ok || R[c] > 7) continue;
    for (let k = 0; k < 4 + hops; k++) { const i = pick(HEX); if (!s.b[i] && !path.includes(i)) s.b[i] = 2; }
    // the target must be reachable only by the full chain (1 move), and the piece's first hop must have alternatives
    const r = E.solveExact(s, 0, [c], 1); if (r.n !== 1 || r.line[0].path.length - 1 < hops) continue;
    const ms = E.moves(s, 0); if (ms.length < 4) continue;
    return { b: enc(s), t: [c], n: 1, h: r.line[0].path.length - 1 };
  }
}
// ---- reach / all
function genGoal(np, par) {
  for (let tries = 0; tries < 3000; tries++) {
    const s = blank(); const dens = .16 + rng() * .14;
    HEX.forEach(i => { if (rng() < dens) s.b[i] = 2; }); E.CAMP10[3].forEach(i => { if (rng() < .18) s.b[i] = 2; });
    const free = GOAL.filter(i => !s.b[i]); if (free.length < np) continue;
    const lo = HEX.filter(i => !s.b[i] && R[i] >= 7 + par && R[i] <= 9 + par * 1.6);
    if (lo.length < np) continue; for (let k = 0; k < np; k++) { let i; do i = pick(lo); while (s.b[i]); s.b[i] = 1; }
    const r = E.solveExact(s, 0, GOAL, par + 1, 300000); if (r.n !== par) continue;
    const g = greedy(s, GOAL, par + 6); if (g <= par) continue;
    return { b: enc(s), t: GOAL.slice(), n: par, g };
  }
}
function theme(id, list) { out.themes.push({ id, list }); console.error(id, list.length); }
const chain = []; for (const [h, k] of [[2, 10], [3, 14], [4, 14], [5, 12], [6, 10]]) for (let i = 0; i < k; i++) { const p = genChain(h); if (p) chain.push(p); }
theme('chain', chain);
const reach = []; for (const [p, k] of [[2, 14], [3, 18], [4, 14], [5, 10]]) for (let i = 0; i < k; i++) { const q = genGoal(1, p); if (q) reach.push(q); }
theme('reach', reach);
const all = []; for (const [np, p, k] of [[2, 3, 10], [2, 4, 12], [2, 5, 10], [3, 5, 10], [3, 6, 10], [3, 7, 8]]) for (let i = 0; i < k; i++) { const q = genGoal(np, p); if (q) all.push(q); }
theme('all', all);
fs.writeFileSync(__dirname + '/../puzzles.json', JSON.stringify(out));
