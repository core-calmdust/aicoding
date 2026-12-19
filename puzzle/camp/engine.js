/* CampEngine — もりのキャンプ場 (a tent-pitching logic puzzle, known abroad as "Tents") for the 世界のボドゲ大百科. No DOM: page, worker and node.
   An n × n meadow has trees. Pitch one tent beside every tree (up, down, left or right of it): tents and trees pair off one to one.
   Tents never touch each other, not even at a corner. The numbers by the rows and columns say how many tents each line takes.
   Variant flags:
     hidden counts — a row / column count shown as '.' (unknown): that line takes any number
     fire  — たき火 (campfires): a fire cell takes no tent, and its number is the tents in the 8 cells around it
     sign  — 道しるべ (signposts): a sign cell takes no tent, and at least one tent lies the way it points (to the edge)
     dg    — ななめOK: tents may touch at a corner (never side by side)
   Packed form (stages.json / daily): { n, b: 'n*n chars', rc: 'row counts', cc: 'column counts', dg?, tm?, tl?, d?, q?, kk?, kind? }
     b: '.' meadow, 'T' tree, '0'–'8' campfire, '>' 'v' '<' '^' signpost (right, down, left, up)
     rc / cc: one base-36 digit per line, '.' = not shown
   Everything the generator decides is integer arithmetic on a seeded random — the daily puzzle is built on each device. */
(function (root) {
'use strict';
// ------------------------------------------------------------------ random (seeded, exact across engines)
function rng(seed) {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = n => Math.floor(f() * n);
  f.pick = a => a[Math.floor(f() * a.length)];
  f.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  return f;
}
function hash(str) { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0; return h; }
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1], ARR = '>v<^';

// ------------------------------------------------------------------ puzzle in / out
function parse(J) {
  const n = J.n, N = n * n, dg = J.dg ? 1 : 0, b = J.b;
  const tree = new Uint8Array(N), block = new Uint8Array(N), fire = new Int8Array(N).fill(-1), arr = new Int8Array(N).fill(-1);
  for (let i = 0; i < N; i++) { const ch = b[i];
    if (ch === 'T') { tree[i] = 1; block[i] = 1; }
    else if (ch >= '0' && ch <= '8') { fire[i] = +ch; block[i] = 1; }
    else { const d = ARR.indexOf(ch); if (d >= 0) { arr[i] = d; block[i] = 1; } } }
  const cnt = s => Array.from({ length: n }, (_, k) => s && s[k] && s[k] !== '.' ? parseInt(s[k], 36) : -1);
  const rc = cnt(J.rc), cc = cnt(J.cc);
  const nb = [], ring = [], orth = [], far = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const x = i % n, y = (i / n) | 0, a = [], r = [], o = [];
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { if (!u && !v) continue; const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= n || Y >= n) continue;
      r.push(Y * n + X); if (!dg || !u || !v) a.push(Y * n + X); if (!u || !v) o.push(Y * n + X); }
    nb.push(a); ring.push(r); orth.push(o);
  }
  let T = 0; for (let i = 0; i < N; i++) if (tree[i]) T++;
  for (let i = 0; i < N; i++) far[i] = !block[i] && !orth[i].some(j => tree[j]) ? 1 : 0;
  // units: rows and columns (exactly their count; need -1 = not shown), trees (a tent beside it: at least one), campfires (exactly v),
  // signposts (at least one), and, when a count is hidden, the whole meadow (as many tents as trees)
  const units = [];
  for (let y = 0; y < n; y++) { const c = []; for (let x = 0; x < n; x++) c.push(y * n + x); units.push({ kind: 'row', id: y, cells: c, need: rc[y], ex: 1 }); }
  for (let x = 0; x < n; x++) { const c = []; for (let y = 0; y < n; y++) c.push(y * n + x); units.push({ kind: 'col', id: x, cells: c, need: cc[x], ex: 1 }); }
  for (let i = 0; i < N; i++) if (tree[i]) units.push({ kind: 'tree', id: i, cells: orth[i].filter(j => !block[j]), need: 1, ex: 0 });
  for (let i = 0; i < N; i++) if (fire[i] >= 0) units.push({ kind: 'num', id: i, cells: ring[i].filter(j => !block[j]), need: fire[i], ex: 1 });
  for (let i = 0; i < N; i++) if (arr[i] >= 0) { const c = []; let x = i % n + DX[arr[i]], y = ((i / n) | 0) + DY[arr[i]]; while (x >= 0 && y >= 0 && x < n && y < n) { if (!block[y * n + x]) c.push(y * n + x); x += DX[arr[i]]; y += DY[arr[i]]; } units.push({ kind: 'arr', id: i, cells: c, need: 1, ex: 0 }); }
  const hide = rc.some(v => v < 0) || cc.some(v => v < 0);
  if (hide) { const c = []; for (let i = 0; i < N; i++) if (!block[i]) c.push(i); units.push({ kind: 'all', id: 0, cells: c, need: T, ex: 1 }); }
  const uOf = Array.from({ length: N }, () => []);
  units.forEach((u, k) => { if (u.need >= 0) u.cells.forEach(i => uOf[i].push(k)); });
  const P = { n, N, dg, tree, block, fire, arr, rc, cc, nb, ring, orth, far, units, uOf, T, tm: J.tm || 0, d: J.d || 0, q: J.q || 0, tl: J.tl || 0, kind: J.kind || '', J };
  P.rules = { hide, fire: fire.some(v => v >= 0), sign: arr.some(v => v >= 0), diag: !!dg };
  P.stars = T;
  return P;
}
function pack(P) {
  let b = ''; for (let i = 0; i < P.N; i++) b += P.tree[i] ? 'T' : P.fire[i] >= 0 ? String(P.fire[i]) : P.arr[i] >= 0 ? ARR[P.arr[i]] : '.';
  const J = { n: P.n, b, rc: P.rc.map(v => v < 0 ? '.' : v.toString(36)).join(''), cc: P.cc.map(v => v < 0 ? '.' : v.toString(36)).join('') };
  if (P.dg) J.dg = 1; return J;
}

// ------------------------------------------------------------------ playing state: 0 blank, 1 × (grass), 2 tent
function newState(P) { return { m: new Int8Array(P.N), hist: [] }; }
function clone(st) { return { m: Int8Array.from(st.m), hist: st.hist.slice() }; }
function canSet(P, st, i, v) { return i >= 0 && i < P.N && !P.block[i] && v >= 0 && v <= 2; }
function set(P, st, i, v) { if (!canSet(P, st, i, v) || st.m[i] === v) return false; st.hist.push([[i, st.m[i]]]); st.m[i] = v; return true; }
function setMany(P, st, list) {
  const g = []; for (const [i, v] of list) { if (!canSet(P, st, i, v) || st.m[i] === v) continue; g.push([i, st.m[i]]); st.m[i] = v; }
  if (g.length) st.hist.push(g); return g.length;
}
// a tap: blank → × → tent → blank (or blank → tent → × → blank with the setting 'tent first')
const nextMark = (P, st, i, starFirst) => starFirst ? [2, 0, 1][st.m[i]] : [1, 2, 0][st.m[i]];
function undo(P, st) { const g = st.hist.pop(); if (!g) return null; for (let k = g.length - 1; k >= 0; k--) st.m[g[k][0]] = g[k][1]; return g; }
function starCount(st) { let c = 0; for (let i = 0; i < st.m.length; i++) if (st.m[i] === 2) c++; return c; }

// ------------------------------------------------------------------ pairing trees and tents (bipartite matching, Kuhn)
// the most trees that can each take a different cell of 'ok' (cells beside them)
function matchSize(P, ok, list) {
  const mate = new Int16Array(P.N).fill(-1), seen = new Int32Array(P.N); let stamp = 0, got = 0;
  const tryT = t => { for (const c of P.orth[t]) { if (!ok[c] || seen[c] === stamp) continue; seen[c] = stamp; if (mate[c] < 0 || tryT(mate[c])) { mate[c] = t; return true; } } return false; };
  for (const t of list) { stamp++; if (tryT(t)) got++; }
  return got;
}
// the most tents that can each take a different tree beside them
function matchTents(P, tents) {
  const mate = new Int16Array(P.N).fill(-1), seen = new Int32Array(P.N); let stamp = 0, got = 0;
  const tryC = c => { for (const t of P.orth[c]) { if (!P.tree[t] || seen[t] === stamp) continue; seen[t] = stamp; if (mate[t] < 0 || tryC(mate[t])) { mate[t] = c; return true; } } return false; };
  for (const c of tents) { stamp++; if (tryC(c)) got++; }
  return got;
}
const treeList = P => P._tl || (P._tl = Array.from({ length: P.N }, (_, i) => i).filter(i => P.tree[i]));
// (s: 0 open, 1 no tent, 2 tent) every tent can keep a tree of its own, and every tree can still get a tent of its own; by the
// Mendelsohn–Dulmage theorem the two together mean one pairing covers both
function pairable(P, s) {
  const tents = [], ok = new Uint8Array(P.N); for (let i = 0; i < P.N; i++) { if (s[i] === 2) { tents.push(i); ok[i] = 1; } else if (s[i] === 0 && !P.block[i]) ok[i] = 1; }
  if (tents.length > P.T) return false;
  if (matchTents(P, tents) < tents.length) return false;
  return matchSize(P, ok, treeList(P)) === P.T;
}

// what the board shows: bad[i] = 1 a tent that breaks a rule (touches a tent, has no tree beside it, too many in a line);
// full[k]: 0 open, 1 done, 2 too many, 3 can't be reached (rows and columns colour their numbers by it)
function check(P, st) {
  const bad = new Uint8Array(P.N), full = new Int8Array(P.units.length), m = st.m;
  for (let i = 0; i < P.N; i++) if (m[i] === 2) { for (const j of P.nb[i]) if (m[j] === 2) { bad[i] = 1; bad[j] = 1; } if (!P.orth[i].some(j => P.tree[j])) bad[i] = 1; }
  P.units.forEach((u, k) => {
    if (u.need < 0) { full[k] = 0; return; }
    let s = 0, open = 0; for (const i of u.cells) { if (m[i] === 2) s++; else if (m[i] === 0 && !P.block[i]) open++; }
    full[k] = s > u.need && u.ex ? 2 : (s === u.need || (!u.ex && s >= u.need)) ? 1 : (s + open < u.need ? 3 : 0);
    if (full[k] === 2 && (u.kind === 'row' || u.kind === 'col')) for (const i of u.cells) if (m[i] === 2) bad[i] = 1;
  });
  return { bad, full };
}
function done(P, st) {
  const m = st.m, tents = [];
  for (let i = 0; i < P.N; i++) if (m[i] === 2) { if (P.block[i]) return false; for (const j of P.nb[i]) if (m[j] === 2) return false; tents.push(i); }
  if (tents.length !== P.T) return false;
  for (const u of P.units) { if (u.need < 0) continue; let s = 0; for (const i of u.cells) if (m[i] === 2) s++; if (u.ex ? s !== u.need : s < u.need) return false; }
  return matchTents(P, tents) === P.T;
}
// the cells ruled out at a glance — beside a tent, in a line that has its tents, or away from every tree — marked lightly with
// the setting 'auto ×'
function autoX(P, st) {
  const o = new Uint8Array(P.N), m = st.m;
  for (let i = 0; i < P.N; i++) { if (m[i] === 2) for (const j of P.nb[i]) o[j] = 1; if (P.far[i]) o[i] = 1; }
  P.units.forEach(u => { if (!u.ex || u.need < 0 || u.kind === 'num' || u.kind === 'all') return; let s = 0; for (const i of u.cells) if (m[i] === 2) s++; if (s >= u.need) for (const i of u.cells) if (m[i] !== 2) o[i] = 1; });
  for (let i = 0; i < P.N; i++) if (m[i] === 2 || P.block[i]) o[i] = 0;
  return o;
}

// ------------------------------------------------------------------ the logic solver (a person's steps, in levels)
/* Cell values in the solver: 0 open, 1 no tent, 2 tent. Cells away from every tree start as 'no tent' (a person sees them at once).
     1 fill   — beside a tent: no tent; a line with its tents: the rest is grass; a line (or a tree) with just enough room: all tents
     2 line   — a line's open stretches hold at most ⌈length/2⌉ tents each; when that is just the count, odd stretches are fixed, and
                each pair of an even stretch holds one tent — the cells beside both of the pair are grass
     3 touch  — a tent here (and the grass round it) would leave some line, tree or fire without room: no tent here
     4 pair   — the trees and tents must pair off: a tent here would leave a tent without a tree or a tree without a tent (no tent),
                grass here would leave a tree without a tent (a tent)
     5 trial  — suppose a tent (or grass), follow the steps, meet a contradiction: the other one */
const TNAME = ['', 'fill', 'line', 'touch', 'pair', 'trial'];
function initS(P) { const s = new Int8Array(P.N); for (let i = 0; i < P.N; i++) if (P.block[i] || P.far[i]) s[i] = 1; return s; }
function uCount(P, s, u) { let st = 0, op = 0; for (const i of u.cells) { if (s[i] === 2) st++; else if (s[i] === 0) op++; } return [st, op]; }
// the open stretches of a row / column (runs of open cells, as cell lists)
function stretches(P, s, u) { const out = []; let cur = null; for (const i of u.cells) { if (s[i] === 0) { if (!cur) out.push(cur = []); cur.push(i); } else cur = null; } return out; }
// can 'need' more tents go into these open cells of the unit (none touching each other)?
function roomFor(P, u, cells, need) {
  if (need <= 0) return true; if (cells.length < need) return false; if (need === 1) return true;
  if (u.kind === 'row' || u.kind === 'col') { const set = new Set(cells); let cap = 0, run = 0; for (const i of u.cells) { if (set.has(i)) run++; else { cap += (run + 1) >> 1; run = 0; } } cap += (run + 1) >> 1; return cap >= need; }
  if (u.kind === 'all') return true;
  const pick = []; for (const c of cells) if (!pick.some(p => P.nb[p].includes(c))) pick.push(c);
  return pick.length >= need;
}
function broken(P, s) {
  for (let i = 0; i < P.N; i++) if (s[i] === 2) { if (P.block[i]) return true; for (const j of P.nb[i]) if (s[j] === 2) return true; }
  for (const u of P.units) {
    if (u.need < 0) continue;
    const [st] = uCount(P, s, u);
    if (u.ex && st > u.need) return true;
    if (st < u.need) { const open = u.cells.filter(i => s[i] === 0); if (!roomFor(P, u, open, u.need - st)) return true; }
  }
  return !pairable(P, s);
}
// level 1, to the end: steps [{i, v, t: 1, u, why}] (why: 'nb' beside a tent, 'full', 'room')
function fill(P, s, out) {
  let ch = true, guard = 0;
  while (ch && guard++ < 400) {
    ch = false;
    for (let i = 0; i < P.N; i++) if (s[i] === 2) for (const j of P.nb[i]) if (s[j] === 0) { s[j] = 1; out.push({ i: j, v: 1, t: 1, u: -1, by: i, why: 'nb' }); ch = true; }
    for (let k = 0; k < P.units.length; k++) {
      const u = P.units[k]; if (u.need < 0) continue; const [st, op] = uCount(P, s, u); if (!op) continue;
      if (u.ex && st >= u.need) { for (const i of u.cells) if (s[i] === 0) { s[i] = 1; out.push({ i, v: 1, t: 1, u: k, why: 'full' }); } ch = true; continue; }
      if (st < u.need && st + op === u.need) { for (const i of u.cells) if (s[i] === 0) { s[i] = 2; out.push({ i, v: 2, t: 1, u: k, why: 'room' }); } ch = true; break; }
    }
  }
}
// level 3: one cell at a time — a tent at c (and the grass round it) leaves some unit without room
function passTouch(P, s, out) {
  let got = false;
  const need = P.units.map(u => { if (u.need < 0) return -99; const [st] = uCount(P, s, u); return u.need - st; });
  for (let c = 0; c < P.N; c++) {
    if (s[c]) continue;
    const gone = new Set(P.nb[c]); gone.add(c);
    const ks = new Set(); for (const j of gone) for (const k of P.uOf[j]) ks.add(k);
    for (const k of ks) {
      const u = P.units[k], inU = P.uOf[c].includes(k);
      if (need[k] === -99) continue;
      const nd = need[k] - (inU ? 1 : 0);
      if (u.ex && nd < 0) { s[c] = 1; out.push({ i: c, v: 1, t: 3, u: k }); got = true; break; }
      if (nd <= 0) continue;
      const open = []; for (const i of u.cells) if (s[i] === 0 && !gone.has(i)) open.push(i);
      if (!roomFor(P, u, open, nd)) { s[c] = 1; out.push({ i: c, v: 1, t: 3, u: k }); got = true; break; }
    }
  }
  return got;
}
// level 2: a line's stretches at full capacity
function passLine(P, s, out) {
  const n = P.n;
  for (let k = 0; k < 2 * n; k++) {
    const u = P.units[k]; if (u.need < 0) continue;
    const [st, op] = uCount(P, s, u); if (!op) continue;
    const r = u.need - st; if (r <= 0) continue;
    const S = stretches(P, s, u); let cap = 0; S.forEach(a => { cap += (a.length + 1) >> 1; });
    if (cap !== r) continue;
    const hits = [];
    for (const a of S) {
      if (a.length % 2) { a.forEach((i, j) => { if (s[i] === 0) hits.push([i, j % 2 ? 1 : 2]); }); }
      else if (!P.dg) for (let j = 0; j < a.length; j += 2) { const p = a[j], q = a[j + 1];
        for (const c of P.nb[p]) if (s[c] === 0 && c !== q && P.nb[q].includes(c) && !u.cells.includes(c) && !hits.some(h => h[0] === c)) hits.push([c, 1]); }
    }
    if (!hits.length) continue;
    hits.forEach(([i, v]) => { s[i] = v; out.push({ i, v, t: 2, u: k, why: 'cap' }); });
    return true;
  }
  return false;
}
// level 4: the pairing of trees and tents
function passPair(P, s, out) {
  for (let c = 0; c < P.N; c++) {
    if (s[c]) continue;
    const t = Int8Array.from(s); t[c] = 2; for (const j of P.nb[c]) if (t[j] === 0) t[j] = 1;
    if (!pairable(P, t)) { s[c] = 1; out.push({ i: c, v: 1, t: 4, u: -1, why: 'pair' }); return true; }
    const f = Int8Array.from(s); f[c] = 1;
    if (!pairable(P, f)) { s[c] = 2; const tr = P.orth[c].filter(j => P.tree[j]); out.push({ i: c, v: 2, t: 4, u: P.units.findIndex(u => u.kind === 'tree' && tr.includes(u.id)), why: 'need' }); return true; }
  }
  return false;
}
// levels 1–4 until stuck (or broken); used by the trial level
function easy(P, s, maxT, out) {
  for (let g = 0; g < 600; g++) {
    fill(P, s, out); if (broken(P, s)) return false;
    if (maxT >= 2 && passLine(P, s, out)) continue;
    if (maxT >= 3 && passTouch(P, s, out)) continue;
    if (maxT >= 4 && passPair(P, s, out)) continue;
    break;
  }
  return !broken(P, s);
}
// level 5: suppose (a tent, then grass), follow levels 1–4; a contradiction decides the cell
function passTrial(P, s, out, inner) {
  inner = inner || 4;
  const tight = new Float32Array(P.N);
  P.units.forEach(u => { if (u.need < 0) return; const [st, op] = uCount(P, s, u); if (!op || st >= u.need) return; const w = (u.need - st) / op; for (const i of u.cells) if (s[i] === 0) tight[i] = Math.max(tight[i], w); });
  const order = []; for (let c = 0; c < P.N; c++) if (!s[c]) order.push(c);
  order.sort((a, b) => tight[b] - tight[a] || a - b);
  for (const c of order) {
    for (const v of [2, 1]) {
      const t = Int8Array.from(s); t[c] = v; const log = [];
      if (!easy(P, t, inner, log)) { s[c] = 3 - v; out.push({ i: c, v: 3 - v, t: 5, u: -1, depth: log.length + 1, guess: v }); return true; }
    }
  }
  return false;
}
function solveLogic(P, opt) {
  opt = opt || {}; const maxT = opt.maxT || 5;
  const s = opt.from ? Int8Array.from(opt.from) : initS(P), steps = [], rounds = [];
  let top = 0;
  for (let guard = 0; guard < 2000; guard++) {
    const before = steps.length;
    fill(P, s, steps);
    if (steps.length > before) { rounds.push({ t: 1, n: steps.length - before, tents: steps.slice(before).filter(c => c.v === 2).length }); top = Math.max(top, 1); }
    if (broken(P, s)) return { ok: false, steps, rounds, maxT: top, s, broken: true };
    if (s.every(v => v)) break;
    let t = 0; const b2 = steps.length;
    if (maxT >= 2 && passLine(P, s, steps)) t = 2;
    else if (maxT >= 3 && passTouch(P, s, steps)) t = 3;
    else if (maxT >= 4 && passPair(P, s, steps)) t = 4;
    else if (maxT >= 5 && passTrial(P, s, steps)) t = 5;
    if (!t) break;
    const r = { t, n: steps.length - b2 }; if (t === 5) r.depth = steps[steps.length - 1].depth; rounds.push(r); top = Math.max(top, t);
  }
  const ok = s.every(v => v) && !broken(P, s);
  return { ok, steps, rounds, maxT: top, s };
}

// ------------------------------------------------------------------ the counting solver (row by row, bit masks)
/* a row's tents: its count (any number when hidden), none side by side, only on cells beside a tree. A row under the row above
   must not touch it (8 around; with ななめOK only straight below). Columns never take more than their count and keep room for it;
   a tree whose last neighbouring row has passed must have a tent beside it; fires are checked as soon as their cells are known,
   signs and the pairing at the end. */
function prep(P) {
  if (P._prep) return P._prep;
  const n = P.n, pat = [], cand = new Int32Array(n);
  for (let y = 0; y < n; y++) {
    let allow = 0; for (let x = 0; x < n; x++) { const i = y * n + x; if (!P.block[i] && !P.far[i]) allow |= 1 << x; }
    cand[y] = allow; const a = [], want = P.rc[y];
    const rec = (x, m, c) => { if (want >= 0 && c === want) { a.push(m); return; } if (want < 0) a.push(m); for (let u = x; u < n; u++) if (allow >> u & 1) rec(u + 2, m | 1 << u, c + 1); };
    rec(0, 0, 0); pat.push(a);
  }
  // the most tents a column can still take from row y down, and all the rows from y down (open stretches of candidate cells)
  const capCol = Array.from({ length: n }, () => new Int8Array(n + 1));
  for (let x = 0; x < n; x++) for (let y = n - 1; y >= 0; y--) { let run = 0, cap = 0; for (let yy = y; yy < n; yy++) { if (cand[yy] >> x & 1) run++; else { cap += (run + 1) >> 1; run = 0; } } cap += (run + 1) >> 1; capCol[x][y] = cap; }
  const rowCap = new Int16Array(n + 1);
  for (let y = n - 1; y >= 0; y--) { let run = 0, cap = 0; for (let x = 0; x < n; x++) { if (cand[y] >> x & 1) run++; else { cap += (run + 1) >> 1; run = 0; } } cap += (run + 1) >> 1; rowCap[y] = rowCap[y + 1] + (P.rc[y] >= 0 ? P.rc[y] : cap); }
  return (P._prep = { pat, capCol, rowCap });
}
function countSolutions(P, limit, budget) {
  limit = limit || 2; budget = budget || 2e6;
  const n = P.n, { pat, capCol, rowCap } = prep(P);
  const col = new Int8Array(n), rows = new Int32Array(n), sols = [];
  const fires = [], arrs = [], treesIn = Array.from({ length: n }, () => []);
  for (let i = 0; i < P.N; i++) { if (P.fire[i] >= 0) fires.push(i); if (P.arr[i] >= 0) arrs.push(i); if (P.tree[i]) treesIn[(i / n) | 0].push(i % n); }
  const has = (x, y) => x >= 0 && y >= 0 && x < n && y < n && (rows[y] >> x & 1);
  const fireAt = (i, y) => { const cx = i % n, cy = (i / n) | 0; let c = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if ((u || v) && cy + v <= y && has(cx + u, cy + v)) c++; return c; };
  const treeOk = y => { for (const x of treesIn[y]) if (!has(x, y - 1) && !has(x, y + 1) && !has(x - 1, y) && !has(x + 1, y)) return false; return true; };
  let nodes = 0, tot = 0;
  const rec = y => {
    if (sols.length >= limit || nodes > budget) return;
    if (y === n) {
      if (tot !== P.T) return;
      for (let x = 0; x < n; x++) if (P.cc[x] >= 0 && col[x] !== P.cc[x]) return;
      if (!treeOk(n - 1)) return;
      for (const i of arrs) { const d = P.arr[i]; let x = i % n + DX[d], yy = ((i / n) | 0) + DY[d], ok = false; while (x >= 0 && yy >= 0 && x < n && yy < n) { if (rows[yy] >> x & 1) { ok = true; break; } x += DX[d]; yy += DY[d]; } if (!ok) return; }
      const tents = []; for (let yy = 0; yy < n; yy++) for (let x = 0; x < n; x++) if (rows[yy] >> x & 1) tents.push(yy * n + x);
      if (matchTents(P, tents) !== P.T) return;
      sols.push(Array.from(rows)); return;
    }
    const above = y ? rows[y - 1] : 0, near = P.dg ? above : (above | above << 1 | above >> 1);
    for (const m of pat[y]) {
      nodes++;
      if (m & near) continue;
      let c = 0, ok = true;
      for (let x = 0; x < n; x++) if (m >> x & 1) { c++; if (P.cc[x] >= 0 && col[x] >= P.cc[x]) { ok = false; break; } }
      if (!ok || tot + c > P.T || tot + c + rowCap[y + 1] < P.T) continue;
      for (let x = 0; x < n; x++) if (m >> x & 1) col[x]++;
      for (let x = 0; x < n && ok; x++) if (P.cc[x] >= 0 && col[x] + capCol[x][y + 1] < P.cc[x]) ok = false;
      rows[y] = m; tot += c;
      if (ok && y >= 1 && !treeOk(y - 1)) ok = false;
      if (ok) for (const i of fires) { const cy = (i / n) | 0; if (cy > y + 1 || cy < y - 1) continue; const f = fireAt(i, y); if (f > P.fire[i] || (y >= cy + 1 || y === n - 1) && f !== P.fire[i]) { ok = false; break; } }
      if (ok) rec(y + 1);
      rows[y] = 0; tot -= c;
      for (let x = 0; x < n; x++) if (m >> x & 1) col[x]--;
      if (sols.length >= limit || nodes > budget) return;
    }
  };
  rec(0);
  return { n: sols.length, sols: sols.map(r => toCells(P, r)), aborted: nodes > budget };
}
function toCells(P, rows) { const a = new Int8Array(P.N); for (let y = 0; y < P.n; y++) for (let x = 0; x < P.n; x++) if (rows[y] >> x & 1) a[y * P.n + x] = 1; return a; }
function solve(P) { const r = countSolutions(P, 1); return r.n ? r.sols[0] : null; }
// one pairing of tents and trees (tent cell → its tree, -1 elsewhere), for the board's picture of the pairs
function pairs(P, tentsMask) {
  const mate = new Int16Array(P.N).fill(-1), seen = new Int32Array(P.N); let stamp = 0;
  const tryC = c => { for (const t of P.orth[c]) { if (!P.tree[t] || seen[t] === stamp) continue; seen[t] = stamp; if (mate[t] < 0 || tryC(mate[t])) { mate[t] = c; return true; } } return false; };
  for (let i = 0; i < P.N; i++) if (tentsMask[i]) { stamp++; tryC(i); }
  const out = new Int16Array(P.N).fill(-1); for (let t = 0; t < P.N; t++) if (mate[t] >= 0) out[mate[t]] = t;
  return out;
}

// ------------------------------------------------------------------ the hint: a wrong mark, or the next step a person can read
function hint(P, st, sol) {
  sol = sol || P.sol || (P.sol = solve(P));
  if (!sol) return null;
  for (let i = 0; i < P.N; i++) { if (st.m[i] === 2 && !sol[i]) return { kind: 'wrong', i }; if (st.m[i] === 1 && sol[i]) return { kind: 'wrong', i }; }
  const s = initS(P); for (let i = 0; i < P.N; i++) if (st.m[i]) s[i] = st.m[i];
  const shown = i => st.m[i] !== 0;
  let quiet = null;
  for (let guard = 0; guard < 400; guard++) {
    const log = []; fill(P, s, log);
    for (const c of log) if (!shown(c.i)) { if (c.why === 'room') return step(P, c); if (!quiet) quiet = c; }
    if (s.every(v => v)) break;
    const l2 = [];
    if (passLine(P, s, l2) || passTouch(P, s, l2) || passPair(P, s, l2) || passTrial(P, s, l2)) { const c = l2.find(c => !shown(c.i)); if (c) return step(P, c); continue; }
    break;
  }
  if (quiet) return step(P, quiet);
  for (let i = 0; i < P.N; i++) if (sol[i] && st.m[i] !== 2) return { kind: 'step', i, v: 2, t: 0, cells: [] };
  return { kind: 'done' };
}
function step(P, c) {
  const cells = [];
  if (c.u >= 0) { const u = P.units[c.u]; u.cells.forEach(i => cells.push(i)); if (u.kind === 'tree' || u.kind === 'num' || u.kind === 'arr') cells.push(u.id); }
  if (c.by != null) cells.push(c.by);
  if (c.why === 'pair' || c.why === 'need') P.orth[c.i].forEach(j => { if (P.tree[j] && !cells.includes(j)) cells.push(j); });
  const uk = c.u >= 0 ? P.units[c.u].kind : '';
  return { kind: 'step', i: c.i, v: c.v, t: c.t, why: c.why || '', uk, cells, lines: [], set: [], depth: c.depth || 0 };
}

// ------------------------------------------------------------------ how hard, how good
/* D (difficulty, ~0–12): the work of the solve — the levels of its rounds, trial depths, the size. q (quality, 0–100): a puzzle worth
   playing — few free tents at the start, a steady chain, the level's techniques used, trees spread over the meadow (not in one
   corner), lines of many counts. */
const TW = [0, 1, 1.6, 2.6, 3.8, 6.5];
function metrics(P, L) {
  L = L || solveLogic(P);
  const R = L.rounds, n = P.n;
  let work = 0; for (const r of R) work += TW[r.t] * (1 + Math.log2(1 + r.n) * .2) + (r.t === 5 ? Math.min(3, (r.depth || 1) * .12) : 0);
  const hard = R.filter(r => r.t >= 3).length, trials = R.filter(r => r.t === 5).length;
  const D = Math.min(15, work / Math.max(6, P.N * .12) * 1.5 + (n - 5) * .22 + trials * .1);
  const free0 = R.length && R[0].t === 1 ? (R[0].tents || 0) : 0;
  const opening = Math.max(0, 1 - free0 / Math.max(2, P.T * .55));
  const techs = new Set(R.map(r => r.t)).size, tech = Math.min(1, techs / Math.min(5, Math.max(2, L.maxT)));
  const big = R.filter(r => r.t === 1 && r.n > n * 1.6).length, chain = Math.max(0, Math.min(1, R.length / (n * 1.1)) - big * .1);
  const q4 = [0, 0, 0, 0]; for (let i = 0; i < P.N; i++) if (P.tree[i]) q4[((i % n) * 2 >= n ? 1 : 0) + (((i / n) | 0) * 2 >= n ? 2 : 0)]++;
  const spread = Math.min(1, Math.min(...q4) / Math.max(1, P.T * .14));
  const cs = P.rc.concat(P.cc).filter(v => v >= 0), kinds = new Set(cs).size, zeros = cs.filter(v => v === 0).length;
  const lines = cs.length ? Math.min(1, (kinds - 1) / 2.5) * Math.max(0, 1 - zeros / Math.max(2, cs.length * .25)) : .6;
  const deep = R.filter(r => r.t >= Math.max(2, L.maxT - 1)).length;
  const q = 100 * (.22 * opening + .2 * chain + .16 * tech + .14 * spread + .14 * lines + .14 * Math.min(1, deep / 3));
  return { D: +D.toFixed(2), q: Math.round(q), rounds: R.length, hard, trials, maxT: L.maxT, parts: { opening, chain, tech, spread, lines, deep } };
}

// ------------------------------------------------------------------ the generator
/* 1 tents scattered at random, none touching, each with a tree planted beside it (one tree a tent)
   2 the counts of the rows and columns from the answer
   3 while a second answer exists: break it — plant a new tree on one of its extra tents (with a tent of its own beside it), move a
     tree to another side of its tent, or, in the variants, light a campfire / put up a signpost that the second answer breaks
   4 the hidden counts variant: hide counts one by one while the answer stays the only one
   5 keep it if a person can solve it with the levels asked for (and needs the top one) */
function build(R, cfg) {
  const n = cfg.n, N = n * n, dg = cfg.dg ? 1 : 0;
  const b = new Array(N).fill('.'), sol = new Uint8Array(N);
  const Pn = parse({ n, b: b.join(''), rc: '', cc: '', dg });
  const free = i => b[i] === '.' && !sol[i];
  const clear = i => !Pn.nb[i].some(j => sol[j]);
  const plant = c => { const opts = R.shuffle(Pn.orth[c].filter(free)); if (!opts.length) return false; sol[c] = 1; b[opts[0]] = 'T'; return true; };
  const want = Math.max(2, Math.round(N * (cfg.dens || (.17 + R() * .05))));
  let got = 0;
  for (const c of R.shuffle(Array.from({ length: N }, (_, i) => i))) { if (got >= want) break; if (free(c) && clear(c) && plant(c)) got++; }
  const used = new Uint8Array(N);
  const J = { n, b: '', rc: '', cc: '' }; if (dg) J.dg = 1;
  const write = () => { J.b = b.join(''); let rc = '', cc = ''; for (let y = 0; y < n; y++) { let c = 0; for (let x = 0; x < n; x++) c += sol[y * n + x]; rc += c.toString(36); } for (let x = 0; x < n; x++) { let c = 0; for (let y = 0; y < n; y++) c += sol[y * n + x]; cc += c.toString(36); } J.rc = rc; J.cc = cc; };
  const ringCount = (i, a) => { let c = 0; for (const j of Pn.ring[i]) if (a[j]) c++; return c; };
  const lineHas = (i, d, a) => { let x = i % n + DX[d], y = ((i / n) | 0) + DY[d]; while (x >= 0 && y >= 0 && x < n && y < n) { if (a[y * n + x]) return true; x += DX[d]; y += DY[d]; } return false; };
  const empties = () => { const a = []; for (let i = 0; i < N; i++) if (free(i) && !used[i]) a.push(i); return a; };
  const marks = () => b.filter(ch => ch !== '.' && ch !== 'T').length;
  if (cfg.v === 'fire') for (let k = 0, f = R.shuffle(empties()); k < (cfg.fire0 || 1) && k < f.length; k++) { b[f[k]] = String(ringCount(f[k], sol)); used[f[k]] = 1; }
  if (cfg.v === 'sign') { const f = R.shuffle(empties()); for (let k = 0, t = 0; k < (cfg.sign0 || 1) && t < f.length; t++) { const i = f[t], ds = R.shuffle([0, 1, 2, 3]).filter(d => lineHas(i, d, sol)); if (ds.length) { b[i] = ARR[ds[0]]; used[i] = 1; k++; } } }
  const maxTrees = Math.round(N * (cfg.maxDens || .27));
  for (let it = 0; it < (cfg.iters || 60); it++) {
    write();
    const P = parse(J), c = countSolutions(P, 2, cfg.budget || 400000);
    if (c.aborted || !c.n) return null;
    if (c.n === 1) {
      if (cfg.hide) {   // hide counts while the answer stays the only one
        const order = R.shuffle(Array.from({ length: 2 * n }, (_, k) => k)); let hid = 0;
        for (const k of order) { if (hid >= cfg.hide) break; const rc = J.rc.split(''), cc = J.cc.split('');
          if (k < n) rc[k] = '.'; else cc[k - n] = '.';
          const J2 = Object.assign({}, J, { rc: rc.join(''), cc: cc.join('') }), c2 = countSolutions(parse(J2), 2, cfg.budget || 400000);
          if (c2.n === 1 && !c2.aborted) { J.rc = J2.rc; J.cc = J2.cc; hid++; } }
        if (hid < (cfg.hideMin || 1)) return null;
      }
      return J;
    }
    const s2 = c.sols[0].every((v, i) => v === sol[i]) ? c.sols[1] : c.sols[0];
    const extra = []; for (let i = 0; i < N; i++) if (s2[i] && !sol[i]) extra.push(i);
    R.shuffle(extra);
    let fixed = false;
    const useMark = (cfg.v === 'fire' || cfg.v === 'sign') && marks() < (cfg.marks || 0) && R() < (cfg.markP != null ? cfg.markP : .7);
    if (useMark && cfg.v === 'fire') { const cand = R.shuffle(empties()).filter(i => ringCount(i, sol) !== ringCount(i, s2)); if (cand.length) { b[cand[0]] = String(ringCount(cand[0], sol)); used[cand[0]] = 1; fixed = true; } }
    if (useMark && cfg.v === 'sign') { for (const i of R.shuffle(empties())) { const ds = R.shuffle([0, 1, 2, 3]).filter(d => lineHas(i, d, sol) && !lineHas(i, d, s2)); if (ds.length) { b[i] = ARR[ds[0]]; used[i] = 1; fixed = true; break; } } }
    // move a tree: a tree beside an extra tent steps to another free side of its own tent (away from the extra tent)
    if (!fixed && R() < (cfg.moveP != null ? cfg.moveP : .5)) {
      const pr = pairs(P, sol);
      for (const e of extra) { for (const t of R.shuffle(Pn.orth[e].slice())) { if (b[t] !== 'T') continue; let tent = -1; for (let i = 0; i < N; i++) if (pr[i] === t) tent = i; if (tent < 0) continue;
          const to = R.shuffle(Pn.orth[tent].filter(f => free(f) && !used[f] && !Pn.orth[f].includes(e))); if (!to.length) continue; b[t] = '.'; b[to[0]] = 'T'; fixed = true; break; }
        if (fixed) break; }
    }
    // or a tree planted on an extra tent of the second answer, with a tent of its own beside it
    if (!fixed && b.filter(ch => ch === 'T').length < maxTrees) for (const e of extra) {
      if (!free(e) || used[e]) continue;
      const f = R.shuffle(Pn.orth[e].filter(f => free(f) && !used[f] && clear(f)))[0];
      if (f == null) continue;
      b[e] = 'T'; sol[f] = 1; fixed = true; break;
    }
    if (!fixed) return null;
  }
  return null;
}
function generate(seed, cfg, tries) {
  const R = rng(seed); tries = tries || 200;
  for (let t = 0; t < tries; t++) {
    const J = build(R, cfg); if (!J) continue;
    const P = parse(J);
    if (cfg.v === 'fire' && !P.rules.fire) continue;
    if (cfg.v === 'sign' && !P.rules.sign) continue;
    if (cfg.minT0 && P.T < cfg.minT0) continue;
    const L = solveLogic(P, { maxT: cfg.maxT || 5 });
    if (!L.ok) continue;
    if (cfg.needT && L.maxT < cfg.needT) continue;
    if (cfg.maxDepth && L.rounds.some(r => r.t === 5 && r.depth > cfg.maxDepth)) continue;
    if (cfg.minHard && L.rounds.filter(r => r.t >= 3).length < cfg.minHard) continue;
    if (cfg.trials != null && L.rounds.filter(r => r.t === 5).length > cfg.trials && cfg.trials > 0) continue;
    const M = metrics(P, L);
    if (cfg.D && (M.D < cfg.D[0] || M.D > cfg.D[1])) continue;
    if (cfg.minQ && M.q < cfg.minQ) continue;
    J.d = M.D; J.q = M.q; J.kk = L.maxT;
    J.M = M;
    return J;
  }
  return null;
}

// ------------------------------------------------------------------ daily (built on the device: same seed → same puzzle)
const GEN_V = 1;
const DAILY = {
  e: { n: 6, maxT: 2, needT: 2, iters: 60 },
  m: { n: 8, maxT: 4, needT: 3, iters: 60 },
  h: { n: 10, maxT: 5, needT: 4, maxDepth: 30, iters: 80 },
};
function daily(date, tier) {
  for (let r = 0; r < 12; r++) {
    const seed = hash('camp:' + GEN_V + ':' + date + ':' + tier + (r ? ':' + r : ''));
    const J = generate(seed, DAILY[tier], 40); if (J) { delete J.M; J.kk = 'fnlct'[J.kk - 1] || 'f'; return J; }
  }
  const J = generate(hash('camp:' + GEN_V + ':' + date + ':' + tier + ':easy'), Object.assign({}, DAILY[tier], { needT: 0 }), 400);
  if (J) { delete J.M; J.kk = 'fnlct'[J.kk - 1] || 'f'; } return J;
}
// 変わり種の日 (shared/dailyvar.js): the rules of the ふつう / むずかしい days; the boards come from daily-var.json
const DVAR_PLAN = [{ from: '2026-12-20', m: ['hide', 'fire', 'diag'], h: ['hide', 'fire', 'diag', 'sign'] }];

const api = { DVAR_PLAN, rng, hash, parse, pack, newState, clone, canSet, set, setMany, nextMark, undo, starCount, check, done, autoX, pairable, pairs,
  TNAME, initS, broken, fill, passTouch, passLine, passPair, passTrial, solveLogic, countSolutions, solve, hint, metrics, build, generate, daily, DAILY, GEN_V, ARR };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.CampEngine = api;
})(typeof self !== 'undefined' ? self : this);
