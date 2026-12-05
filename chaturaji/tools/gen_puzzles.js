/* チャトラジ — the puzzles (chaturaji/puzzles.json): node chaturaji/tools/gen_puzzles.js [seed]
   Positions come from self-play (Lv.5–9, the partnership game with stick dice) at the moment an army has thrown; the board is
   turned so that the army to move is red (seat 3, the near side). The throw is fixed; the goal is reached within this turn's
   one or two moves. Every plan of the turn is enumerated (E.plans), so each puzzle is checked exhaustively:
     king  — take an enemy king. Kept when 1–12% of the plans do it; the harder half needs both dice (no single move does).
     max   — take the most points the turn allows (n = that maximum, ≥ 3). Kept when ≤ 10% of the plans reach it and the
             greedy plan (the biggest capture first, then the biggest after it) falls short — or, in the first stage, when it
             needs two captures.
     boat  — close a 2×2 square of four boats (Vrihannauka). Built positions: three boats already in a square, your boat one or
             two jumps away, sometimes your own piece standing on the fourth corner (move it away first).
     safe  — your king is attacked; end the turn with no enemy piece attacking it (and the king still on the board). Kept when
             ≤ 35% of the plans manage it and simply stepping the king to a random free square fails more often than not.
   Difficulty within a theme: two-move solutions and fewer solutions come later (stages of ten, 入門 → 名人). */
const E = require('../engine.js');
const fs = require('fs'), path = require('path');
let seed = +(process.argv[2] || 7);
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const WANT = { king: 40, max: 40, boat: 40, safe: 40 };
// turn the whole position by d quarter turns (army k → k + d)
function turnPos(s, d) {
  d = ((d % 4) + 4) % 4; if (!d) return norm(E.clone(s));
  const c = E.clone(s); c.b = new Int8Array(64);
  for (let i = 0; i < 64; i++) { const v = s.b[i]; if (!v) continue; let [x, y] = [i & 7, i >> 3]; for (let n = 0; n < d; n++) [x, y] = [y, 7 - x]; c.b[y * 8 + x] = E.PC((E.seatOf(v) + d) & 3, E.typeOf(v)); }
  const rot = a => [0, 1, 2, 3].map(k => a[(k - d + 4) & 3]);
  c.turn = (s.turn + d) & 3; c.last = null;
  return norm(c);
}
const capsOf = st => st.pts[3];
// the puzzle state exactly as the 2D and 3D pages build it from the saved board (pzStateOf): armies without a king sit out
// (taken once), no thrones, no held kings, no points
function norm(c) { c.ctrl = [0, 1, 2, 3].map(k => E.kingOn(c, k) ? k : -1); c.kc = c.ctrl.map(x => x < 0 ? 1 : 0); c.pts = [0, 0, 0, 0]; c.thr = [0, 0, 0, 0]; c.held = []; return c; }
function planFacts(s, p) {
  const st = p.s, me = 3, kings = [0, 1, 2].filter(k => E.kingOn(s, k) && !E.kingOn(st, k) && !E.friend(s, k, me));
  const pts = st.pts[me] - s.pts[me];
  let boat = false; { const c = E.clone(s); for (const m of p.ms) { const mm = E.moves(c).find(x => x.f === m.f && x.t === m.t && x.pr === m.pr); if (!mm) break; const ev = E.apply(c, mm); if (ev.boat) boat = true; } }
  const k = E.kingSq(st, me); let safe = k >= 0;
  if (safe) for (let i = 0; i < 64; i++) { const v = st.b[i]; if (!v || E.friend(st, E.seatOf(v), me) || st.ctrl[E.seatOf(v)] < 0) continue; if (E.attacks(st, i, []).includes(k)) { safe = false; break; } }
  return { king: kings.length > 0, pts, boat, safe };
}
function spec(s, g, n, sol, count, total) {
  return { b: Array.from(s.b), d: s.dice.slice(), me: 3, g, n, s: sol.map(m => ({ f: m.f, t: m.t, pr: m.pr | 0 })), k: count, of: total };
}
function judgeAll(s) {
  // all plans of the turn, each played to the end of the turn (a plan that leaves a die unused stops there: the turn is passed)
  const ps = E.plans(s, 4000).map(p => { if (!p.s.done && p.s.turn === s.turn && p.s.ph === 'move') { const c = E.clone(p.s); E.pass(c); p.s = c; } return p; });
  return ps.map(p => ({ p, f: planFacts(s, p) }));
}
const out = { king: [], max: [], boat: [], safe: [] }, seen = new Set();
const keyOf = s => Array.from(s.b).join(',') + '|' + s.dice.join(',');
// greedy: the biggest capture first, then the biggest after it
function greedyPts(s) { let c = E.clone(s), pts = 0; for (let n = 0; n < 2; n++) { if (c.turn !== 3 || c.ph !== 'move') break; const ms = E.moves(c); if (!ms.length) break; let best = null, bv = -1; for (const m of ms) { const v = c.b[m.t] ? E.VAL[E.typeOf(c.b[m.t])] : 0; if (v > bv) { bv = v; best = m; } } const before = c.pts[3]; E.apply(c, best); pts += c.pts[3] - before; } return pts; }
// (2026-12-05 ユーザー：王のパズルの目に変化を) the king block alone, also used on the same position with the other throws
const kingPool = {};
function kingTry(s, all, N, k) {
  if (out.king.length >= WANT.king * 8) return false;
  const dk = s.dice.slice().sort().join(); if ((kingPool[dk] || 0) >= 14) return false;   // at most 14 candidates per throw
  const ok = all.filter(x => x.f.king);
  const caps = new Set(E.moves(s).filter(m => s.b[m.t]).map(m => m.f + '.' + m.t)).size;
  if (!ok.length || ok.length / N > .12 || caps < 2) return false;
  const two = ok.every(x => x.p.ms.length === 2);
  // two moves needed (the harder kind) — or, on a throw that is not a double, one capture hidden among at least three (few plans do it):
  // doubles give most of the two-move kind, so without this the theme was nearly all 3-3 / 4-4 / 5-5
  if (!two && (s.dice[0] === s.dice[1] || caps < 3 || ok.length / N > .08)) return false;
  const sol = ok.sort((a, b) => a.p.ms.length - b.p.ms.length)[0];
  kingPool[dk] = (kingPool[dk] || 0) + 1; out.king.push({ one: !two, P: spec(s, 'king', 0, sol.p.ms, ok.length, N), lvl: (two ? 2 : 0) + (ok.length / N < .04 ? 1 : 0) }); seen.add(k); return true;
}
function tryTake(s, onlyKing) {
  if (s.done || s.ph !== 'move' || s.turn !== 3 || s.ctrl[3] !== 3 || !E.kingOn(s, 3)) return;
  const k = keyOf(s); if (seen.has(k)) return;
  const all = judgeAll(s), N = all.length; if (N < 6) return;
  // king
  if (kingTry(s, all, N, k)) return;
  if (onlyKing) return;
  if (false) { const ok = all.filter(x => x.f.king); if (ok.length && ok.length / N <= .12 && ok.every(x => x.p.ms.length === 2) && new Set(E.moves(s).filter(m => s.b[m.t]).map(m => m.f + '.' + m.t)).size >= 2) { const one = false; /* (2026-12-04 review: no 'take the king that stands there' in one move; at least two captures to choose from) */ const sol = ok.sort((a, b) => a.p.ms.length - b.p.ms.length)[0]; out.king.push({ P: spec(s, 'king', 0, sol.p.ms, ok.length, N), lvl: (one ? 0 : 2) + (ok.length / N < .04 ? 1 : 0) }); seen.add(k); return; } }
  // max
  if (out.max.length < WANT.max * 2) { const best = Math.max(...all.map(x => x.f.pts)); if (best >= 3) { const ok = all.filter(x => x.f.pts === best); const g = greedyPts(s); if (ok.length / N <= .1 && (g < best || ok.every(x => x.p.ms.length === 2) && rnd() < .25)) { const sol = ok.sort((a, b) => a.p.ms.length - b.p.ms.length)[0]; out.max.push({ P: spec(s, 'max', best, sol.p.ms, ok.length, N), lvl: (g < best ? 2 : 0) + (ok.length / N < .03 ? 1 : 0) }); seen.add(k); return; } } }
  // safe: only when the king is attacked now
  if (out.safe.length < WANT.safe * 2) {
    const kq = E.kingSq(s, 3); let att = false; for (let i = 0; i < 64; i++) { const v = s.b[i]; if (!v || E.friend(s, E.seatOf(v), 3) || s.ctrl[E.seatOf(v)] < 0) continue; if (E.attacks(s, i, []).includes(kq)) { att = true; break; } }
    if (att) { const ok = all.filter(x => x.f.safe); const kingSteps = all.filter(x => x.p.ms.length === 1 && x.p.ms[0].f === kq); const ksOk = kingSteps.filter(x => x.f.safe).length;
      if (ok.length && ok.length / N <= .35 && (!kingSteps.length || ksOk / kingSteps.length < .5)) { const sol = ok.sort((a, b) => a.p.ms.length - b.p.ms.length)[0]; out.safe.push({ P: spec(s, 'safe', 0, sol.p.ms, ok.length, N), lvl: (ok.every(x => x.p.ms.length === 2) ? 2 : 0) + (ok.length / N < .1 ? 1 : 0) }); seen.add(k); return; } }
  }
}
// self-play positions
let games = 0;
while ((out.king.length < WANT.king * 8 || out.max.length < WANT.max * 2 || out.safe.length < WANT.safe * 2) && games < 1000) {
  games++;
  const s = E.newGame('biruni', null, Math.floor(rnd() * 1e9) + 1); const lv = 5 + Math.floor(rnd() * 5); let n = 0;
  while (!s.done && n++ < 600) {
    if (s.ph === 'roll') {
      const s0 = E.clone(s); E.roll(s); if (s.ph === 'move' && !s.done && rnd() < .5) {
        tryTake(turnPos(s, 3 - s.turn));
        // the same position with the throws the dice did not give (king puzzles only): a spread of throws, not mostly doubles
        if (out.king.length < WANT.king * 8 && rnd() < .5) for (const { d } of E.COMBOS.stick) { if (d[0] === s.dice[0] && d[1] === s.dice[1]) continue; const c = E.clone(s0); E.roll(c, d.slice()); if (c.ph === 'move' && !c.done && c.turn === s.turn) tryTake(turnPos(c, 3 - c.turn), true); }
      }
      continue;
    }
    const k = s.turn, r = E.think(s, lv, { rnd }); if (!r || !r.plan.length) { E.pass(s); continue; }
    for (const m of r.plan) { const mm = E.moves(s).find(x => x.f === m.f && x.t === m.t && x.pr === m.pr); if (!mm || s.turn !== k) break; E.apply(s, mm); if (s.done || s.turn !== k || s.ph !== 'move') break; }
    if (!s.done && s.turn === k && s.ph === 'move') E.pass(s);
  }
  if (games % 50 === 0) process.stderr.write(`games ${games}: king ${out.king.length} ${JSON.stringify(kingPool)} max ${out.max.length} safe ${out.safe.length}\n`);
}
// boat puzzles: built positions
function boatPuzzle() {
  for (let tries = 0; tries < 500; tries++) {
    const s = E.newGame('biruni', null, 1); s.b.fill(0); s.ctrl = [0, 1, 2, 3]; s.turn = 3; s.ph = 'roll'; s.dice = null;
    // the square: corners (c0, r0) … with c0, r0 even — then each corner belongs to one lattice (one army's boat)
    const c0 = 2 * Math.floor(rnd() * 3.5), r0 = 2 * Math.floor(rnd() * 3.5); if (c0 > 6 || r0 > 6) continue;
    const corners = [[c0, r0], [c0 + 1, r0], [c0, r0 + 1], [c0 + 1, r0 + 1]];
    // the lattice of each army's boat: seat 0 (even, even) · 1 (even, odd) · 2 (odd, odd) · 3 (odd, even)
    const latt = ([c, r]) => (c & 1) === 0 ? ((r & 1) === 0 ? 0 : 1) : ((r & 1) === 1 ? 2 : 3);
    const mine = corners.find(q => latt(q) === 3); let ok = true;
    corners.forEach(q => { if (q !== mine) s.b[E.sq(q[0], q[1])] = E.PC(latt(q), E.BO); });
    // your boat 1 or 2 jumps away
    // (2026-12-04 review: forty of one shape, mostly 2-2) four shapes: one jump · two jumps (2-2) · your piece on the corner first ·
    // an enemy piece on the corner, taken by the boat as it closes the square
    const ty = rnd(), two = ty < .2, capt = !two && ty < .45; let at = mine;
    const jumps = two ? 2 : 1; const path = [];
    for (let j = 0; j < jumps; j++) { const opts = [[2, 2], [2, -2], [-2, 2], [-2, -2]].map(([dc, dr]) => [at[0] + dc, at[1] + dr]).filter(([c, r]) => c >= 0 && c < 8 && r >= 0 && r < 8 && !s.b[E.sq(c, r)] && !corners.some(q => q[0] === c && q[1] === r) && !path.some(q => q[0] === c && q[1] === r)); if (!opts.length) { ok = false; break; } at = opts[Math.floor(rnd() * opts.length)]; path.push(at); }
    if (!ok) continue;
    s.b[E.sq(at[0], at[1])] = E.PC(3, E.BO);
    // a blocker of yours on the fourth corner (one jump only): move it with the other die first
    const block = !two && !capt && rnd() < .55;
    if (block) s.b[E.sq(mine[0], mine[1])] = E.PC(3, rnd() < .5 ? E.HO : E.PA);
    if (capt) s.b[E.sq(mine[0], mine[1])] = E.PC(rnd() < .5 ? 0 : 2, [E.EL, E.HO, E.PA][Math.floor(rnd() * 3)]);
    // kings and a few others, on free squares
    const free = () => { for (let n = 0; n < 200; n++) { const i = Math.floor(rnd() * 64); if (!s.b[i] && !corners.some(q => E.sq(q[0], q[1]) === i)) return i; } return -1; };
    for (let k = 0; k < 4; k++) { const i = free(); if (i < 0) { ok = false; break; } s.b[i] = E.PC(k, E.K); }
    for (let n = 0; n < 5 + Math.floor(rnd() * 5); n++) { const i = free(); if (i < 0) break; const k = Math.floor(rnd() * 4), tp = [E.EL, E.HO, E.PA, E.PA][Math.floor(rnd() * 4)]; s.b[i] = E.PC(k, tp); }
    if (!ok) continue;
    // pawns must not stand on their own far edge (they would want to promote)
    for (let i = 0; i < 64; i++) { const v = s.b[i]; if (v && E.typeOf(v) === E.PA && E.edgeOf(E.seatOf(v), i) >= 0) s.b[i] = 0; }
    const blockType = block ? E.typeOf(s.b[E.sq(mine[0], mine[1])]) : 0;
    const d = two ? [2, 2] : block ? [2, blockType === E.HO ? 3 : 5].sort(() => rnd() - .5) : [2, [3, 4, 5][Math.floor(rnd() * 3)]].sort(() => rnd() - .5);
    E.roll(s, d); if (s.ph !== 'move' || s.turn !== 3) continue;
    const k = keyOf(s); if (seen.has(k)) continue;
    const all = judgeAll(s), N = all.length, okp = all.filter(x => x.f.boat); if (!okp.length || okp.length / N > .25) continue;
    const sol = okp.sort((a, b) => a.p.ms.length - b.p.ms.length)[0]; seen.add(k);
    return { P: spec(s, 'boat', 0, sol.p.ms, okp.length, N), lvl: (two ? 2 : block ? 3 : capt ? 1 : 0) + (okp.length / N < .05 ? 1 : 0) };
  }
  return null;
}
while (out.boat.length < WANT.boat * 2) { const b = boatPuzzle(); if (!b) break; out.boat.push(b); }
// pick per theme: a spread of levels, easier first
const themes = [];
for (const [id, grp] of [['king', 'attack'], ['max', 'attack'], ['boat', 'attack'], ['safe', 'defend']]) {
  // (2026-12-04 ユーザー「似たような問題が続く」) drop near-copies first: positions from the same game a turn apart
  const ov = (a, b) => { let s = 0, u = 0; for (let q = 0; q < 64; q++) if (a[q] || b[q]) { u++; if (a[q] === b[q]) s++; } return s / (u || 1); };
  const uniq = []; for (const x of out[id].sort((a, b) => a.lvl - b.lvl || b.P.k / b.P.of - a.P.k / a.P.of)) if (!uniq.some(y => ov(x.P.b, y.P.b) > .55)) uniq.push(x);
  // (2026-12-04 re-review: 27 of the 40 king puzzles had 5-5) at most a quarter of a theme on one throw, the rest by order
  const cnt = {}, cap = id === 'king' ? Math.ceil(WANT[id] / 8) : Math.ceil(WANT[id] / 4)   /* (2026-12-05 ユーザー：王のパズルの目に変化を) king: at most 5 per throw */, capped = [], rest = [];
  let ones = 0;   // king: the one-capture kind at most 12 of 40
  for (const x of uniq) { const k = x.P.d.slice().sort().join(); if ((cnt[k] || 0) < cap && !(x.one && ones >= 12)) { cnt[k] = (cnt[k] || 0) + 1; if (x.one) ones++; capped.push(x); } else rest.push(x); }
  const L = capped.length >= WANT[id] ? capped : capped.concat(rest.sort((a, b) => (a.one ? 1 : 0) - (b.one ? 1 : 0)).slice(0, WANT[id] - capped.length)).sort((a, b) => a.lvl - b.lvl);
  const want = WANT[id], pick = [];
  if (L.length <= want) pick.push(...L); else for (let i = 0; i < want; i++) pick.push(L[Math.round(i * (L.length - 1) / (want - 1))]);
  themes.push({ id, grp, list: pick.map(x => x.P) });
}
fs.writeFileSync(path.join(__dirname, '..', 'puzzles.json'), JSON.stringify({ v: 1, themes }));
console.log(themes.map(T => T.id + ' ' + T.list.length).join(' · '), '· games', games, '— then: node chaturaji/tools/similar.js --fix');
