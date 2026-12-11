/* にょろろんアナゴン — the rules, the solver, the hint and the measures (no DOM; the page and node share it).
   A stage is a room of square cells. The character starts on its cell (its tail stays there) and stretches one cell at a time
   up / right / down / left, never onto a wall or its own body. The stage is cleared when the body covers every floor cell.
   Cells (the string g, w × h, row by row):
     '.' floor · '#' wall (a block) · '^' '>' 'v' '<' one-way floor (cross it straight, in the arrow's direction)
     '+' straight floor (go straight across) · 'x' corner floor (turn on it) · 'a' 'b' 'c' warp pipes (two of each letter:
     stepping into one comes out of the other, both are filled) · 'A' 'B' 'C' 'D' rugs (once on a rug, fill the whole rug before
     stepping off) · '1' … '9' snacks (eat them in order: 1 first, then 2 …)
     (2026-12-07) '*' the starfish (the body must end on it: it can only be entered as the last cell) · 'T' a sand tunnel (crossed
     twice, once up-down and once left-right, straight through each time; it counts as two cells; the body cannot end in it) ·
     'S' a switch, 'r' a rock that is up until a switch is pressed, 'q' a rock that comes up when a switch is pressed (each switch
     pressed flips all of them: 'r' can be entered while an odd number of switches is pressed, 'q' while an even number)
   A rule on a floor cell applies while the body passes through it; the last cell of the body only has to be entered rightly.
   Stage format: { w, h, g, s (the start cell), sol? (the answer as letters U R D L, a warp step is just the step into the pipe) }. */
(function (root) {
'use strict';
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];   // 0 up, 1 right, 2 down, 3 left
const ARR = { '^': 0, '>': 1, v: 2, '<': 3 };
const DL = 'URDL';

function parse(J) {
  const w = J.w, h = J.h, n = w * h, g = J.g;
  const P = { w, h, n, g, start: J.s, wall: new Uint8Array(n), arr: new Int8Array(n).fill(-1), str: new Uint8Array(n), warp: new Int16Array(n).fill(-1),
    zone: new Int8Array(n).fill(-1), zsize: [], food: new Uint8Array(n), nfood: 0, total: 0, nb: [], rules: {}, J,
    goal: -1, tun: new Uint8Array(n), swc: new Uint8Array(n), gate: new Uint8Array(n), nsw: 0 };
  const wl = {};
  for (let i = 0; i < n; i++) {
    const ch = g[i];
    if (ch === '#') { P.wall[i] = 1; continue; }
    P.total++;
    if (ch in ARR) { P.arr[i] = ARR[ch]; P.rules.arrow = 1; }
    else if (ch === '+') { P.str[i] = 1; P.rules.str = 1; }
    else if (ch === 'x') { P.str[i] = 2; P.rules.turn = 1; }
    else if (ch >= 'a' && ch <= 'c') { (wl[ch] = wl[ch] || []).push(i); P.rules.warp = 1; }
    else if (ch >= 'A' && ch <= 'D') { const z = ch.charCodeAt(0) - 65; P.zone[i] = z; P.zsize[z] = (P.zsize[z] || 0) + 1; P.rules.zone = 1; }
    else if (ch >= '1' && ch <= '9') { P.food[i] = +ch; P.nfood = Math.max(P.nfood, +ch); P.rules.food = 1; }
    else if (ch === '*') { P.goal = i; P.rules.goal = 1; }
    else if (ch === 'T') { P.tun[i] = 1; P.total++; P.rules.tun = 1; }
    else if (ch === 'S') { P.swc[i] = 1; P.nsw++; P.rules.sw = 1; }
    else if (ch === 'r') { P.gate[i] = 1; P.rules.sw = 1; }
    else if (ch === 'q') { P.gate[i] = 2; P.rules.sw = 1; }
  }
  for (const k in wl) { const [a, b] = wl[k]; if (b != null) { P.warp[a] = b; P.warp[b] = a; } }
  for (let z = 0; z < P.zsize.length; z++) P.zsize[z] = P.zsize[z] || 0;
  // neighbours: nb[i*4+d] = the cell in direction d, or -1 (outside / wall)
  P.nb = new Int16Array(n * 4).fill(-1);
  for (let i = 0; i < n; i++) { const x = i % w, y = (i / w) | 0; for (let d = 0; d < 4; d++) { const X = x + DX[d], Y = y + DY[d]; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (!P.wall[j]) P.nb[i * 4 + d] = j; } }
  if (J.sol) P.sol = solCells(P, J.sol);
  P.ruleList = ['warp', 'arrow', 'str', 'turn', 'zone', 'food', 'goal', 'tun', 'sw'].filter(k => P.rules[k]);
  return P;
}
// the letters of an answer → the cells in order (a warp step adds the pipe and its other end)
function solCells(P, s) {
  const st = newState(P);
  for (const ch of s) { const d = DL.indexOf(ch); if (d < 0 || !move(P, st, d)) return null; }
  return st.path.slice();
}
function newState(P) {
  const st = { path: [P.start], vis: new Uint8Array(P.n), din: new Int8Array(P.n).fill(-1), zc: new Int16Array(Math.max(1, P.zsize.length)), food: 1, dirs: [], sw: 0 };
  st.vis[P.start] = 1; if (P.zone[P.start] >= 0) st.zc[P.zone[P.start]]++;
  return st;
}
const head = st => st.path[st.path.length - 1];
// can the head step in direction d? → the cell it steps into, or -1; why (for the page's message): wall / body / arrow / zone / food / rule
function step(P, st, d) {
  const h = head(st), c = P.nb[h * 4 + d];
  if (c < 0) return { to: -1, why: 'wall' };
  if (P.tun[c] ? (st.vis[c] & (1 << (d & 1))) : st.vis[c]) return { to: -1, why: 'body', c };
  // leaving the head's cell
  if (P.tun[h] && st.dirs.length && d !== st.dirs[st.dirs.length - 1]) return { to: -1, why: 'tun', c };
  if (P.arr[h] >= 0 && d !== P.arr[h]) return { to: -1, why: 'arrowOut', c };
  const di = st.din[h];
  if (P.str[h] === 1 && di >= 0 && d !== di) return { to: -1, why: 'str', c };
  if (P.str[h] === 2 && di >= 0 && ((d - di) & 1) === 0) return { to: -1, why: 'turn', c };
  const zh = P.zone[h];
  if (zh >= 0 && st.zc[zh] < P.zsize[zh] && P.zone[c] !== zh) return { to: -1, why: 'zone', c };
  // entering the cell
  if (P.arr[c] >= 0 && d !== P.arr[c]) return { to: -1, why: 'arrowIn', c };
  if (P.food[c] && P.food[c] !== st.food) return { to: -1, why: 'food', c };
  if (P.gate[c] && (P.gate[c] === 1) !== ((st.sw & 1) === 1)) return { to: -1, why: 'rock', c };
  if (c === P.goal && st.path.length + 1 < P.total) return { to: -1, why: 'goal', c };
  if (P.tun[c] && st.path.length + 1 >= P.total) return { to: -1, why: 'tun', c };
  return { to: c, why: '' };
}
function move(P, st, d) {
  const r = step(P, st, d); if (r.to < 0) return false;
  const c = r.to; st.path.push(c); if (P.tun[c]) st.vis[c] |= 1 << (d & 1); else st.vis[c] = 1; st.din[c] = d; st.dirs.push(d);
  if (P.swc[c]) st.sw++;
  if (P.zone[c] >= 0) st.zc[P.zone[c]]++;
  if (P.food[c]) st.food++;
  const w = P.warp[c];
  if (w >= 0) { st.path.push(w); st.vis[w] = 1; st.din[w] = d; st.dirs.push(-1); }
  return true;
}
// one step back (a warp's two ends go together); false at the start
function back(P, st) {
  if (st.path.length <= 1) return false;
  const pop = () => { const c = st.path.pop(), d = st.dirs.pop(); if (P.zone[c] >= 0) st.zc[P.zone[c]]--; if (P.food[c]) st.food--; if (P.swc[c]) st.sw--;
    if (P.tun[c] && d >= 0) { st.vis[c] &= ~(1 << (d & 1)); st.din[c] = -1; if (st.vis[c]) { const i = st.path.lastIndexOf(c); if (i > 0) st.din[c] = st.dirs[i - 1]; } }
    else { st.vis[c] = 0; st.din[c] = -1; }
    return d; };
  if (pop() === -1) pop();
  return true;
}
function rewind(P, st, len) { while (st.path.length > Math.max(1, len)) back(P, st); }
const solved = (P, st) => st.path.length === P.total;
function legal(P, st) { const o = []; for (let d = 0; d < 4; d++) { const r = step(P, st, d); if (r.to >= 0) o.push(d); } return o; }
function copy(st) { return { path: st.path.slice(), vis: st.vis.slice(), din: st.din.slice(), zc: st.zc.slice(), food: st.food, dirs: st.dirs.slice(), sw: st.sw }; }

/* ---------------------------------------------------------------- the solver
   Depth first. Before going deeper, two sound checks on what is left:
   1. every empty cell can still be reached from the head (steps and warps);
   2. a cell that can no longer be crossed (fewer than two usable sides — for one-way, straight and corner floors, not the right
      pair of sides) can only be the last cell: two such cells, or a cell that cannot even be entered, end the branch. */
const mark = new Int32Array(4096); let markId = 1; const queue = new Int16Array(4096);
function viable(P, st) {
  const n = P.n, left = P.total - st.path.length; if (left === 0) return true;
  const h = head(st), id = ++markId; if (markId > 2e9) { mark.fill(0); markId = 1; }
  // reachability
  let qh = 0, qt = 0, seen = 0;
  // (a tunnel is two cells to fill: it is empty while one of its ways is; what is left of it is counted)
  const wt = c => P.tun[c] ? (st.vis[c] === 0 ? 2 : 1) : 1;
  for (let d = 0; d < 4; d++) { const r = step(P, st, d); if (r.to < 0) continue; const c = r.to; if (mark[c] !== id) { mark[c] = id; queue[qt++] = c; seen += wt(c); } }
  if (!qt) return false;
  while (qh < qt) { const c = queue[qh++]; const w = P.warp[c]; if (w >= 0 && !st.vis[w] && mark[w] !== id) { mark[w] = id; queue[qt++] = w; seen++; }
    for (let d = 0; d < 4; d++) { const j = P.nb[c * 4 + d]; if (j >= 0 && (P.tun[j] ? st.vis[j] !== 3 : !st.vis[j]) && mark[j] !== id) { mark[j] = id; queue[qt++] = j; seen += wt(j); } } }
  if (seen < left) return false;
  // rocks: with no switch left to press, a cell that is shut now stays shut
  if (P.rules.sw && st.sw >= P.nsw) { const odd = st.sw & 1; for (let c = 0; c < n; c++) if (P.gate[c] && !st.vis[c] && (P.gate[c] === 1) !== (odd === 1)) return false; }
  // dead ends
  let ends = 0; const nh = mark; // reuse: cells the head can step into are marked id+? — compute directly
  for (let c = 0; c < n; c++) {
    if (P.wall[c] || st.vis[c] || P.warp[c] >= 0 || P.tun[c]) continue;
    let u = 0, mask = 0;
    for (let d = 0; d < 4; d++) {
      const j = P.nb[c * 4 + d]; if (j < 0) continue;
      let ok;
      if (j === h) { ok = step(P, st, (d + 2) & 3).to === c || (P.tun[h] === 1 && !(st.vis[h] & (1 << (d & 1)))); }
      else if (P.tun[j]) ok = !(st.vis[j] & (1 << (d & 1)));
      else if (st.vis[j]) ok = false;
      else { ok = true; if (P.arr[j] >= 0 && (P.arr[j] & 1) !== (d & 1)) ok = false; if (P.arr[c] >= 0 && (P.arr[c] & 1) !== (d & 1)) ok = false; }
      if (ok) { u++; mask |= 1 << d; }
    }
    if (!u) return false;
    let through;
    if (P.arr[c] >= 0) { const a = P.arr[c]; if (!(mask & (1 << ((a + 2) & 3)))) return false; through = !!(mask & (1 << a)); }
    else if (P.str[c] === 1) through = (mask & 5) === 5 || (mask & 10) === 10;
    else if (P.str[c] === 2) through = ((mask & 1) || (mask & 4)) && ((mask & 2) || (mask & 8)) ? true : false;
    else through = u >= 2;
    if (c === P.goal) through = false;   // the starfish is the end
    if (!through && ++ends > 1) return false;
  }
  return true;
}
// count answers (up to limit) from a state; budget = most nodes to look at. → { n, nodes, aborted, first, depth }
function count(P, st0, limit = 2, budget = 2e6, order) {
  const st = copy(st0); let n = 0, nodes = 0, aborted = false, first = null, depth = 0; const d0 = st.path.length;
  const ord = order || [0, 1, 2, 3];
  (function rec() {
    if (aborted || n >= limit) return;
    if (++nodes > budget) { aborted = true; return; }
    if (st.path.length - d0 > depth) depth = st.path.length - d0;
    if (st.path.length === P.total) { n++; if (!first) first = st.path.slice(); return; }
    if (!viable(P, st)) return;
    for (const d of ord) { if (!move(P, st, d)) continue; rec(); back(P, st); if (aborted || n >= limit) return; }
  })();
  return { n, nodes, aborted, first, depth };
}
function solve(P, budget) { const r = count(P, newState(P), 1, budget || 5e6); return r.first; }
// the answer as letters (for the stage files)
function letters(P, path) { let s = ''; for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i]; if (P.warp[a] === b && P.warp[b] === a && !isAdj(P, a, b)) continue; s += DL[dirOf(P, a, b)]; } return s; }
function isAdj(P, a, b) { for (let d = 0; d < 4; d++) if (P.nb[a * 4 + d] === b) return true; return false; }
function dirOf(P, a, b) { const ax = a % P.w, ay = (a / P.w) | 0, bx = b % P.w, by = (b / P.w) | 0; return by < ay ? 0 : bx > ax ? 1 : by > ay ? 2 : 3; }

/* ---------------------------------------------------------------- the hint
   With the answer: keep the part of the body that follows it; if the body went wrong, say how many cells to take back and where;
   then the next cell. → { back: cells to undo (0 if on the way), keep: body length to keep, next: the next cell, dir } */
function hint(P, st) {
  let sol = P.sol; if (!sol) { sol = solve(P); P.sol = sol; } if (!sol) return null;
  let k = 0; while (k < st.path.length && st.path[k] === sol[k]) k++;
  // off the stored answer but still on a way to finish (a room with a few answers): go on from here
  if (k < st.path.length) {
    const r = count(P, st, 1, 3e5);
    if (r.first) return { back: 0, keep: st.path.length, next: r.first[st.path.length], from: head(st), dir: dirOf(P, head(st), r.first[st.path.length]), alt: 1 };
    // the longest part of the body that can still be finished
    for (let len = st.path.length - 1; len > k; len--) { const s2 = copy(st); rewind(P, s2, len); if (s2.path.length !== len) continue; const r2 = count(P, s2, 1, 2e5); if (r2.first) return { back: st.path.length - len, keep: len, next: r2.first[len], from: s2.path[len - 1], dir: dirOf(P, s2.path[len - 1], r2.first[len]) }; }
  }
  if (k >= sol.length) return null;
  // a warp's far end is part of the step into it
  let keep = k; if (keep > 0 && P.warp[sol[keep - 1]] === sol[keep] && keep < st.path.length) keep--;
  const nx = sol[keep];
  return { back: st.path.length - keep, keep, next: nx, from: sol[keep - 1], dir: dirOf(P, sol[keep - 1], nx) };
}

/* ---------------------------------------------------------------- measures (tools and the stage files)
   Walk along the answer. At each step, every other legal step is a wrong turn: if the checks above already reject it, it is
   "seen at once"; otherwise the solver counts how many positions it takes to find that it fails (the reading it needs) and how
   deep it goes (a trap that looks fine for many cells). Decisions = steps with at least one wrong turn that is not seen at once. */
function analyze(P, budget = 4e5) {
  const sol = P.sol || solve(P); if (!sol) return null;
  const st = newState(P); let decisions = 0, wrong = 0, maxTrap = 0, obvious = 0, forced = 0, aborted = false, traps = 0, sumLog = 0, alts = 0;
  const steps = [];
  for (let i = 1; i < sol.length; i++) {
    if (P.warp[sol[i - 1]] === sol[i] && st.path.length > i) continue;
    const want = dirOf(P, head(st), sol[i]); let any = false;
    for (const d of legal(P, st)) {
      if (d === want) continue;
      move(P, st, d);
      if (!viable(P, st)) { obvious++; back(P, st); continue; }
      const r = count(P, st, 1, budget); back(P, st);
      if (r.aborted) aborted = true;
      if (r.n) { alts++; continue; }   // another answer (rooms with a few answers): not a wrong turn
      any = true; wrong += r.nodes; maxTrap = Math.max(maxTrap, r.depth + 1); sumLog += Math.log2(1 + r.nodes); if (r.depth + 1 >= 4) traps++;
    }
    if (any) decisions++; else forced++;
    steps.push(any ? 1 : 0);
    move(P, st, want);
  }
  // the turns of the answer (a long straight corridor is dull)
  let turns = 0; for (let i = 1; i < st.dirs.length; i++) if (st.dirs[i] >= 0 && st.dirs[i - 1] >= 0 && st.dirs[i] !== st.dirs[i - 1]) turns++;
  const cells = P.total;
  const D = Math.log2(1 + wrong) * 0.55 + sumLog * 0.12 + cells / 22 + P.ruleList.length * 0.35;
  return { cells, decisions, forced, obvious, wrong, maxTrap, traps, sumLog, turns, turnRate: turns / Math.max(1, cells - 2), D, aborted, alts };
}
// the fun score (0–100): reading that matters, traps that look fine for a while, a winding answer, a tidy room, the rules used
function funScore(P, A) {
  if (!A || A.multi) return 0;
  const band = (v, lo, hi, soft) => v >= lo && v <= hi ? 1 : v < lo ? Math.max(0, 1 - (lo - v) / soft) : Math.max(0, 1 - (v - hi) / soft);
  const cells = A.cells;
  const dec = band(A.decisions, Math.max(2, cells / 16), cells / 3, 6);
  const trap = band(A.maxTrap, 3, 28, 6);
  const read = band(Math.log2(1 + A.wrong), 3, 13, 4);
  const turn = band(A.turnRate, .42, .8, .3);
  // the room: walls in a few blocks (not salt-and-pepper)
  let lone = 0, walls = 0; for (let i = 0; i < P.n; i++) { if (!P.wall[i]) continue; walls++; let k = 0; const x = i % P.w, y = (i / P.w) | 0; for (let d = 0; d < 4; d++) { const X = x + DX[d], Y = y + DY[d]; if (X < 0 || Y < 0 || X >= P.w || Y >= P.h || P.wall[Y * P.w + X]) k++; } if (k === 0) lone++; }
  const room = 1 - Math.min(1, lone / Math.max(4, walls) * 1.5) * .6 - Math.max(0, walls / P.n - .3) * 1.5;
  const traps = Math.min(1, A.traps / 3);
  return Math.round(100 * (.2 * dec + .2 * trap + .16 * read + .16 * turn + .14 * Math.max(0, room) + .14 * traps));
}

/* ---------------------------------------------------------------- a quarter turn (phones held sideways show tall rooms lying down)
   The room turned clockwise: (x, y) → (h − 1 − y, x); arrows and the answer's letters turn with it. → { J, toOrig(c'), toRot(c) } */
function rotJ(J) {
  const w = J.w, h = J.h, W = h, g = new Array(w * h), turn = { '^': '>', '>': 'v', v: '<', '<': '^' };
  const toRot = c => { const x = c % w, y = (c / w) | 0; return x * W + (h - 1 - y); };
  const toOrig = c => { const x2 = c % W, y2 = (c / W) | 0; return (h - 1 - x2) * w + y2; };
  for (let c = 0; c < w * h; c++) { const ch = J.g[c]; g[toRot(c)] = turn[ch] || ch; }
  const R = Object.assign({}, J, { w: W, h: w, g: g.join(''), s: toRot(J.s) });
  if (J.sol) R.sol = [...J.sol].map(ch => DL[(DL.indexOf(ch) + 1) % 4]).join('');
  return { J: R, toOrig, toRot };
}

/* ---------------------------------------------------------------- a seeded random (tools, the daily choice) */
function rng(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

const API = { rotJ, DX, DY, DL, ARR, parse, newState, head, step, move, back, rewind, solved, legal, copy, viable, count, solve, letters, hint, analyze, funScore, dirOf, isAdj, rng, hashStr, solCells };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.NobiEngine = API;
})(typeof window !== 'undefined' ? window : globalThis);
