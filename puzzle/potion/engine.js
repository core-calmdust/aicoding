/* PotionEngine — まぜまぜポーション (a pour-and-sort puzzle of coloured potions) for the 世界のボドゲ大百科. No DOM: page, worker and node.
   Glass bottles hold layers of potion. A pour moves the top layer of one bottle (all the touching layers of that colour that fit)
   into another bottle that is empty or whose top layer is the same colour. Every bottle ends empty or full of one colour
   (all the potion of that colour in it).
   Variant flags:
     lim   — 手数せいげん: at most lim pours (the shortest + a little room)
     cp    — いろいろなびん: bottles of different sizes ([cap, …]); each colour still has the same number of layers
     one   — ひとしずく: a pour moves a single layer
     tl    — タイムアタック: a time limit (s)
   Packed form (stages.json / daily): { c: layers a colour (and the size of a bottle), b: ['bottom→top letters a…n', … ('' empty)],
     cp?, one?, lim?, o: the fewest pours, tm?, tl?, d?, q?, kk?, kind? }
   Playing state: b[i] arrays of colour numbers (1…K, bottom first), hist [[from, to, n]]. The shortest solution comes from an A* search
   (the number of colour runs − colours never goes up by more than … it goes down by at most one a pour, so it never overestimates). */
(function (root) {
'use strict';
// ------------------------------------------------------------------ random (seeded, exact across engines)
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function hash(str) { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0; return h; }
const LETTERS = 'abcdefghijklmnop';

// ------------------------------------------------------------------ the puzzle
function parse(J) {
  const n = J.b.length, c = J.c || 4;
  const cap = J.cp ? J.cp.slice() : new Array(n).fill(c);
  const init = J.b.map(s => [...s].map(ch => LETTERS.indexOf(ch) + 1));
  let K = 0; init.forEach(a => a.forEach(v => { if (v > K) K = v; }));
  const P = { n, c, cap, init, K, N: n, one: J.one ? 1 : 0, lim: J.lim || 0, o: J.o || 0, tm: J.tm || 0, tl: J.tl || 0, d: J.d || 0, q: J.q || 0,
    kind: J.kind || '', J, uni: !J.cp };
  P.rules = { lim: !!P.lim, size: !!J.cp, one: !!P.one, time: !!P.tl };
  P.cells = n; P.E = n;
  return P;
}
function pack(P, b) { const J = { c: P.c, b: (b || P.init).map(a => a.map(v => LETTERS[v - 1]).join('')) }; if (!P.uni) J.cp = P.cap.slice(); if (P.one) J.one = 1; return J; }
function newState(P) { return { b: P.init.map(a => a.slice()), hist: [] }; }
function clone(st) { return { b: st.b.map(a => a.slice()), hist: st.hist.map(h => h.slice()) }; }
const top = a => a.length ? a[a.length - 1] : 0;
function runOf(a) { const t = top(a); let r = 0; for (let k = a.length - 1; k >= 0 && a[k] === t; k--) r++; return r; }
const pure = a => a.length > 0 && runOf(a) === a.length;
// how many layers a pour from i to j would move (0: it can not)
function amount(P, st, i, j) {
  if (i === j || i < 0 || j < 0 || i >= P.n || j >= P.n) return 0;
  const a = st.b[i], b = st.b[j]; if (!a.length) return 0;
  const t = top(a); if (b.length && top(b) !== t) return 0;
  const room = P.cap[j] - b.length; if (room <= 0) return 0;
  return Math.min(P.one ? 1 : runOf(a), room);
}
function pour(P, st, i, j) {
  const k = amount(P, st, i, j); if (!k) return 0;
  const a = st.b[i], b = st.b[j], t = top(a);
  for (let x = 0; x < k; x++) { a.pop(); b.push(t); }
  st.hist.push([i, j, k]); return k;
}
function undo(P, st) { const h = st.hist.pop(); if (!h) return null; const [i, j, k] = h; for (let x = 0; x < k; x++) st.b[i].push(st.b[j].pop()); return h; }
// a bottle is finished when it holds every layer of one colour and nothing else
const units = (P, v) => { let n = 0; for (const a of P.init) for (const x of a) if (x === v) n++; return n; };
function fullOf(P, a) { if (!pure(a)) return false; if (!P._u) { P._u = []; for (let v = 1; v <= P.K; v++) P._u[v] = units(P, v); } return a.length === P._u[a[0]]; }
function check(P, st) { const full = st.b.map(a => fullOf(P, a)); return { full, nFull: full.filter(Boolean).length }; }
function done(P, st) { for (const a of st.b) if (a.length && !fullOf(P, a)) return false; return true; }
function moves(P, st) { const o = []; for (let i = 0; i < P.n; i++) for (let j = 0; j < P.n; j++) { const k = amount(P, st, i, j); if (k) o.push([i, j, k]); } return o; }

// ------------------------------------------------------------------ the search (strings: one char a layer, '0'-based colours)
// s: array of strings (a bottle each, bottom first). key: the bottles sorted (with their sizes when they differ)
function toS(b) { return b.map(a => a.map(v => String.fromCharCode(96 + v)).join('')); }
function keyOf(P, s) { if (P.uni) return s.slice().sort().join('|'); const o = s.map((x, i) => P.cap[i] + x); o.sort(); return o.join('|'); }
function runsS(x) { let r = 0; for (let k = 0; k < x.length; k++) if (!k || x[k] !== x[k - 1]) r++; return r; }
function hOf(P, s) { let r = 0, seen = 0, kc = 0; for (const x of s) { r += runsS(x); for (let k = 0; k < x.length; k++) { const b = 1 << (x.charCodeAt(k) - 97); if (!(seen & b)) { seen |= b; kc++; } } } return r - kc; }
function usOf(P) { if (!P._us) { P._us = {}; for (let v = 1; v <= P.K; v++) P._us[String.fromCharCode(96 + v)] = units(P, v); } return P._us; }
function doneS(P, s) { const U = usOf(P); for (const x of s) { if (!x.length) continue; if (x.length !== U[x[0]]) return false; for (let k = 1; k < x.length; k++) if (x[k] !== x[0]) return false; } return true; }
// the pours worth trying from s (not: a bottle of one colour into an empty bottle the same size; two empty bottles but the first)
function movesS(P, s) {
  const o = [], n = s.length;
  for (let i = 0; i < n; i++) {
    const a = s[i]; if (!a.length) continue;
    const t = a[a.length - 1]; let run = 0; for (let k = a.length - 1; k >= 0 && a[k] === t; k--) run++;
    const pureA = run === a.length; let emptyTried = -1;
    for (let j = 0; j < n; j++) {
      if (j === i) continue; const b = s[j];
      if (b.length) { if (b[b.length - 1] !== t) continue; }
      else { if (pureA && P.cap[j] <= P.cap[i]) continue; if (emptyTried >= 0 && P.cap[emptyTried] === P.cap[j]) continue; emptyTried = j; }
      const room = P.cap[j] - b.length; if (room <= 0) continue;
      const k = Math.min(P.one ? 1 : run, room);
      // a pour onto the same colour that leaves the rest of the run behind and the target not full is never better than … keep it (sizes)
      o.push([i, j, k]);
    }
  }
  return o;
}
function apply(s, m) { const [i, j, k] = m, o = s.slice(); const t = o[i].slice(o[i].length - k); o[i] = o[i].slice(0, o[i].length - k); o[j] = o[j] + t; return o; }
// a binary heap on f (then deeper first)
function heap() { const a = []; return { a,
  push(x) { a.push(x); let i = a.length - 1; while (i) { const p = (i - 1) >> 1; if (less(a[p], a[i])) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } },
  pop() { const r = a[0], e = a.pop(); if (a.length) { a[0] = e; let i = 0; for (;;) { const l = i * 2 + 1, q = l + 1; let m = i; if (l < a.length && less(a[l], a[m])) m = l; if (q < a.length && less(a[q], a[m])) m = q; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return r; },
  get size() { return a.length; } }; }
function less(x, y) { return x.f < y.f || (x.f === y.f && x.g > y.g); }
// the shortest solution from s: { len, path: [[i, j, k], …], nodes } — or { len: -1 } (no solution) / { len: null } (over the budget)
function shortest(P, s, budget, w) {
  budget = budget || 400000; w = w || 1;
  const H = heap(), seen = new Map(), k0 = keyOf(P, s);
  const root = { s, g: 0, f: hOf(P, s) * w, par: null, m: null };
  H.push(root); seen.set(k0, 0); let nodes = 0;
  while (H.size) {
    const x = H.pop(); if (seen.get(keyOf(P, x.s)) < x.g) continue;
    if (doneS(P, x.s)) { const path = []; for (let y = x; y.par; y = y.par) path.push(y.m); path.reverse(); return { len: path.length, path, nodes }; }
    if (++nodes > budget) return { len: null, nodes };
    for (const m of movesS(P, x.s)) {
      const s2 = apply(x.s, m), k2 = keyOf(P, s2), g2 = x.g + 1, old = seen.get(k2);
      if (old != null && old <= g2) continue; seen.set(k2, g2);
      H.push({ s: s2, g: g2, f: g2 + hOf(P, s2) * w, par: x, m });
    }
  }
  return { len: -1, nodes };
}
// can s still be finished? (depth first, the most promising pours first; a shared memo of dead positions)
function solvable(P, s, budget, dead) {
  budget = budget || 60000; dead = dead || new Set(); let nodes = 0; const onPath = new Set();
  const go = x => {
    if (doneS(P, x)) return [];
    const k = keyOf(P, x); if (dead.has(k) || onPath.has(k)) return null;
    if (++nodes > budget) throw 0;
    onPath.add(k);
    const ms = movesS(P, x).map(m => { const s2 = apply(x, m); return { m, s2, h: hOf(P, s2) }; }).sort((a, b) => a.h - b.h);
    for (const c of ms) { const r = go(c.s2); if (r) { onPath.delete(k); r.unshift(c.m); return r; } }
    onPath.delete(k); dead.add(k); return null;
  };
  try { const r = go(s); return r ? { ok: true, path: r, nodes } : { ok: false, nodes }; } catch (e) { return { ok: null, nodes }; }
}
function solve(P, from) { const s = toS(from ? from.b : P.init); const r = shortest(P, s, 600000); if (r.len >= 0 && r.path) return r.path; const d = solvable(P, s, 200000); return d.ok ? d.path : null; }

// ------------------------------------------------------------------ hints
// { kind: 'pour', i, j, k, best: true|false } the next pour of a shortest (or at least a working) way on;
// { kind: 'stuck', back: n } the bottles can not be finished from here (undo n pours to get back on track); { kind: 'done' }
function hint(P, st) {
  if (done(P, st)) return { kind: 'done' };
  const s = toS(st.b);
  const r = shortest(P, s, 120000);
  if (r.len > 0) { const m = r.path[0]; return { kind: 'pour', i: m[0], j: m[1], k: m[2], best: true, left: r.len }; }
  const d = r.len === -1 ? { ok: false } : solvable(P, s, 80000);
  if (d.ok) { const m = d.path[0]; return { kind: 'pour', i: m[0], j: m[1], k: m[2], best: false }; }
  if (d.ok === false) {
    // how far back: undo until it can be finished again
    const c = clone(st); let back = 0; const dead = new Set();
    while (c.hist.length) { undo(P, c); back++; const e = solvable(P, toS(c.b), 40000, dead); if (e.ok !== false) break; }
    return { kind: 'stuck', back };
  }
  return { kind: 'none' };
}

// ------------------------------------------------------------------ measures (offline: generation, quality)
// a hasty player: finishes a bottle when it can, puts like on like, an empty bottle only when nothing else goes; no going back
function greedy(P, s0, cap) {
  let s = s0.slice(); const seen = new Set([keyOf(P, s)]); let n = 0; cap = cap || 400;
  while (!doneS(P, s) && n < cap) {
    const ms = movesS(P, s); if (!ms.length) return { ok: false, n };
    let best = null, bv = -1e9;
    for (const m of ms) {
      const s2 = apply(s, m), k2 = keyOf(P, s2); if (seen.has(k2)) continue;
      const a = s[m[0]], b = s[m[1]];
      let v = 0; if (!b.length) v -= 6; else v += 4;
      if (m[2] === runsTop(a)) v += 2; if (s2[m[0]].length === 0) v += 3;
      v -= hOf(P, s2) * 1.5; v += (m[0] * 7 + m[1] * 3) % 5 * .01;
      if (v > bv) { bv = v; best = { s2, k2 }; }
    }
    if (!best) return { ok: false, n };
    s = best.s2; seen.add(best.k2); n++;
  }
  return { ok: doneS(P, s), n };
}
function runsTop(a) { const t = a[a.length - 1]; let r = 0; for (let k = a.length - 1; k >= 0 && a[k] === t; k--) r++; return r; }
/* metrics(P, path): along a shortest path, at every position: how many pours are there, how many of them can no longer be finished
   (traps), how many pours go into an empty bottle (parking), how many leave part of a run behind; and how a hasty player does.
   D (difficulty, ~0–10) and q (how good a puzzle it is, 0–100: real choices, traps along the way, parking, a gap to the hasty player). */
function metrics(P, path) {
  const s0 = toS(P.init); if (!path) { const r = shortest(P, s0, 1500000); if (!(r.len > 0)) return null; path = r.path; }
  let s = s0, traps = 0, choices = 0, trapAt = 0, park = 0, split = 0, onlyOne = 0; const dead = new Set();
  for (let t = 0; t < path.length; t++) {
    const ms = movesS(P, s); let bad = 0;
    for (const m of ms) { const s2 = apply(s, m); const r = solvable(P, s2, 6000, dead); if (r.ok === false) bad++; }
    if (bad) { traps += bad; trapAt++; }
    if (ms.length - bad > 1) choices++; else onlyOne++;
    const m = path[t]; if (!s[m[1]].length) park++; if (m[2] < runsTop(s[m[0]])) split++;
    s = apply(s, m);
  }
  const gr = greedy(P, s0), L = path.length;
  const gap = gr.ok ? Math.max(0, gr.n - L) : 12;
  const cols = P.K, mixd = P.init.filter(a => new Set(a).size >= 3).length / Math.max(1, cols);
  const D = Math.min(10, .6 * (L * .12 + trapAt * .35 + Math.min(8, traps) * .1 + park * .25 + (gr.ok ? Math.min(3, gap * .3) : 3) + cols * .15));
  let q = 46 + Math.min(16, trapAt * 3) + Math.min(10, park * 2.5) + Math.min(10, gap * 1.4) + Math.min(10, mixd * 12) + Math.min(8, choices / Math.max(1, L) * 10) - Math.max(0, onlyOne / Math.max(1, L) - .5) * 30 + Math.min(4, split * 2);
  if (L < cols + 2) q -= 10;
  q = Math.max(0, Math.min(100, Math.round(q)));
  // the techniques it calls for: 1 まとめる (the hasty way works, and works best) · 2 あきびん (a bottle has to wait in an empty one)
  // · 3 ならべかえ (the hasty way is longer: the order matters) · 4 さきよみ (pours along the way that can never be finished)
  const kk = trapAt >= 2 ? 4 : !gr.ok || gap >= 2 ? 3 : park >= 2 ? 2 : 1;
  return { L, traps, trapAt, choices, park, split, greedy: gr.ok ? gr.n : -1, gap, D: +D.toFixed(2), q, kk };
}

// ------------------------------------------------------------------ generation
// cfg: { K colours, c layers, e empty bottles, cp?: sizes (then the bottles are filled at random up to their sizes), one?, minL?, maxL?,
//        needK?: the least technique, maxK?, budget? }
function deal(R, cfg) {
  const K = cfg.K, c = cfg.c || 4, pool = []; for (let v = 1; v <= K; v++) for (let x = 0; x < c; x++) pool.push(v);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  let b;
  if (cfg.cp) {
    // いろいろなびん: every bottle full but the last one (empty); the rest of the spare room is taken off the tops at random
    const cp = cfg.cp, n = cp.length, f = cp.slice(); let spare = cp.reduce((a, x) => a + x, 0) - pool.length;
    if (spare >= f[n - 1]) { spare -= f[n - 1]; f[n - 1] = 0; }
    for (let g = 0; spare > 0 && g < 999; g++) { const i = Math.floor(R() * (n - 1)); if (f[i] > 1) { f[i]--; spare--; } }
    b = cp.map(() => []); let p = 0; for (let i = 0; i < n; i++) for (let x = 0; x < f[i]; x++) b[i].push(pool[p++]);
  } else {
    b = []; for (let i = 0; i < K; i++) b.push(pool.slice(i * c, i * c + c));
    for (let e = 0; e < (cfg.e == null ? 2 : cfg.e); e++) b.push([]);
  }
  return b;
}
function generate(seed, cfg, tries) {
  const R = rng(seed); tries = tries || 30;
  for (let t = 0; t < tries; t++) {
    if (cfg.cpGen) cfg = Object.assign({}, cfg, { cp: cfg.cpGen(R) });
    const b = deal(R, cfg);
    // no bottle already finished, no bottle of one colour only, at most two layers of one colour on top of each other at the start
    if (b.some(a => a.length && new Set(a).size === 1)) continue;
    if (b.some(a => { let r = 1; for (let k = 1; k < a.length; k++) { r = a[k] === a[k - 1] ? r + 1 : 1; if (r > Math.max(2, (cfg.c || 4) - 2)) return true; } return false; })) continue;
    const J = { c: cfg.c || 4, b: b.map(a => a.map(v => LETTERS[v - 1]).join('')) }; if (cfg.cp) J.cp = cfg.cp.slice(); if (cfg.one) J.one = 1;
    const P = parse(J), r = shortest(P, toS(P.init), cfg.budget || 400000);
    if (!(r.len > 0)) continue;
    if (cfg.minL && r.len < cfg.minL) continue; if (cfg.maxL && r.len > cfg.maxL) continue;
    const M = metrics(P, r.path); if (!M) continue;
    if (cfg.needK && M.kk < cfg.needK) continue; if (cfg.maxK && M.kk > cfg.maxK) continue;
    J.o = r.len; J.d = M.D; J.q = M.q; J.kk = M.kk; J.M = M;
    return J;
  }
  return null;
}

// ------------------------------------------------------------------ daily (a pool in daily.json; this builds one on the device when that can not be read)
const GEN_V = 1;
const DAILY = { e: { K: 5, c: 4, e: 2 }, m: { K: 8, c: 4, e: 2 }, h: { K: 11, c: 4, e: 2, budget: 250000 } };
const LET = ['', 'm', 'e', 'r', 't'];
function daily(date, tier) {
  for (let r = 0; r < 12; r++) {
    const J = generate(hash('potion:' + GEN_V + ':' + date + ':' + tier + (r ? ':' + r : '')), DAILY[tier], 6);
    if (J) { delete J.M; J.kk = LET[J.kk] || 'm'; return J; }
  }
  return null;
}
// 変わり種の日 (shared/dailyvar.js): the rules of the ふつう / むずかしい days; the boards come from daily-var.json
const DVAR_PLAN = [{ from: '2026-12-20', m: ['lim', 'size', 'one'], h: ['lim', 'size', 'one', 'mix'] }];

const api = { DVAR_PLAN, LETTERS, rng, hash, parse, pack, newState, clone, amount, pour, undo, check, done, moves, top, runOf, pure, fullOf,
  toS, keyOf, hOf, doneS, movesS, apply, shortest, solvable, solve, hint, greedy, metrics, deal, generate, daily, DAILY, LET, GEN_V };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.PotionEngine = api;
})(typeof self !== 'undefined' ? self : this);
