/* GalleryEngine — ともしびギャラリー (a lamp-placement puzzle in a gallery at night) for the 世界のボドゲ大百科. No DOM: page, worker and node.
   An n × n gallery floor with walls (some carry a number plate). Put lamps on floor cells so that
     · every floor cell is lit (a lamp lights its own cell and every cell it sees along its row and column, up to a wall),
     · no lamp lights another lamp,
     · a numbered wall has exactly that many lamps on the cells beside it (up, down, left, right).
   Variant flags (their own rules, all read the same way):
     p  — 台座 (pedestals): a pedestal takes no lamp but must be lit; light passes over it
     /\ — かがみ (mirrors): a mirror takes no lamp and needs no light; light turns at it (a lamp sees round the corner)
     n8 — ぐるり (all around): a number counts the lamps on the 8 cells round the wall, corners too
   Packed form (stages.json / daily): { n, b: one char a cell — '.' floor, 'x' wall, '0'…'8' numbered wall, 'p' pedestal,
   'l' mirror '/', 'r' mirror '\' — n8?, tm?, d?, q?, kk?, tl? }. Everything the generator decides is integer arithmetic on a
   seeded random — the same seed builds the same gallery on every device. */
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
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
// a mirror turns a ray: '/' right → up, up → right, left → down, down → left; '\' right → down, down → right, left → up, up → left
const TURN = { 3: [3, 2, 1, 0], 4: [1, 0, 3, 2] };

// ------------------------------------------------------------------ puzzle in / out
/* type: 0 floor, 1 wall, 2 pedestal, 3 mirror '/', 4 mirror '\'. must: floor and pedestals (to be lit). cand: floor (a lamp may go).
   vis[i] (must cells): the must cells it sees (light both ways); seers[i]: the floor cells whose lamp lights i (i itself if floor);
   cv[c] (floor): the floor cells a lamp at c lights (no second lamp there); nb[w] (numbered wall): the floor cells it counts. */
function parse(J) {
  const n = J.n, N = n * n, b = J.b, n8 = J.n8 ? 1 : 0;
  const type = new Int8Array(N), clue = new Int8Array(N).fill(-1), block = new Uint8Array(N), must = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const ch = b[i];
    if (ch === '.') type[i] = 0; else if (ch === 'p') type[i] = 2; else if (ch === 'l') type[i] = 3; else if (ch === 'r') type[i] = 4;
    else { type[i] = 1; if (ch >= '0' && ch <= '8') clue[i] = +ch; }
    block[i] = type[i] ? 1 : 0; must[i] = type[i] === 0 || type[i] === 2 ? 1 : 0;
  }
  const vis = Array.from({ length: N }, () => []), seers = Array.from({ length: N }, () => []), cv = Array.from({ length: N }, () => []), rays = Array.from({ length: N }, () => []);
  let mir = 0, ped = 0; for (let i = 0; i < N; i++) { if (type[i] >= 3) mir++; if (type[i] === 2) ped++; }
  for (let i = 0; i < N; i++) {
    if (!must[i]) continue;
    const seen = new Set();
    for (let d0 = 0; d0 < 4; d0++) {
      let x = i % n, y = (i / n) | 0, d = d0, steps = 0; const path = [];
      for (;;) {
        x += DX[d]; y += DY[d]; if (x < 0 || y < 0 || x >= n || y >= n) break;
        const j = y * n + x, ty = type[j]; if (ty === 1) break;
        if (++steps > 4 * N) break;
        if (ty >= 3) { path.push(j); d = TURN[ty][d]; continue; }
        if (j === i) break;   // round a ring of mirrors back to itself
        path.push(j); if (!seen.has(j)) { seen.add(j); vis[i].push(j); }
      }
      rays[i].push(path);
    }
  }
  for (let i = 0; i < N; i++) if (must[i]) {
    if (type[i] === 0) seers[i].push(i);
    for (const j of vis[i]) if (type[j] === 0) seers[i].push(j);
    if (type[i] === 0) for (const j of vis[i]) if (type[j] === 0) cv[i].push(j);
  }
  const nb = Array.from({ length: N }, () => []), ring = Array.from({ length: N }, () => []);
  for (let i = 0; i < N; i++) {
    const x = i % n, y = (i / n) | 0;
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { if (!u && !v) continue; const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= n || Y >= n) continue;
      const j = Y * n + X; ring[i].push(j); if (type[j] === 0 && (n8 || !u || !v)) nb[i].push(j); }
  }
  // units: the numbered walls (exactly their number among the cells they count)
  const units = [];
  for (let i = 0; i < N; i++) if (clue[i] >= 0) units.push({ kind: 'num', id: i, cells: nb[i].slice(), need: clue[i], ex: 1 });
  const uOf = Array.from({ length: N }, () => []);
  units.forEach((u, k) => u.cells.forEach(i => uOf[i].push(k)));
  const P = { n, N, type, clue, block, must, vis, seers, cv, nb, ring, rays, units, uOf, n8, tm: J.tm || 0, d: J.d || 0, q: J.q || 0, tl: J.tl || 0, kind: J.kind || '', J, K: 1 };
  P.rules = { ped: ped > 0, mir: mir > 0, n8: !!n8, num: clue.some(v => v >= 0) };
  let fl = 0; for (let i = 0; i < N; i++) if (!type[i]) fl++;
  P.floor = fl; P.stars = Math.max(1, Math.round(fl / 5));   // (the lamps of the answer, set exactly once it is solved)
  return P;
}
function pack(P) {
  const ch = ['.', 'x', 'p', 'l', 'r'];
  const J = { n: P.n, b: Array.from(P.type, (t, i) => t === 1 && P.clue[i] >= 0 ? String(P.clue[i]) : ch[t]).join('') };
  if (P.n8) J.n8 = 1; return J;
}

// ------------------------------------------------------------------ playing state: 0 blank, 1 × (no lamp), 2 lamp
function newState(P) { return { m: new Int8Array(P.N), hist: [] }; }
function clone(st) { return { m: Int8Array.from(st.m), hist: st.hist.slice() }; }
function canSet(P, st, i, v) { return i >= 0 && i < P.N && !P.block[i] && v >= 0 && v <= 2; }
function set(P, st, i, v) { if (!canSet(P, st, i, v) || st.m[i] === v) return false; st.hist.push([[i, st.m[i]]]); st.m[i] = v; return true; }
function setMany(P, st, list) {
  const g = []; for (const [i, v] of list) { if (!canSet(P, st, i, v) || st.m[i] === v) continue; g.push([i, st.m[i]]); st.m[i] = v; }
  if (g.length) st.hist.push(g); return g.length;
}
// a tap: blank → lamp → × → blank (the setting 'lamp first', on by default; off: blank → × → lamp)
const nextMark = (P, st, i, lampFirst) => lampFirst ? [2, 0, 1][st.m[i]] : [1, 2, 0][st.m[i]];
function undo(P, st) { const g = st.hist.pop(); if (!g) return null; for (let k = g.length - 1; k >= 0; k--) st.m[g[k][0]] = g[k][1]; return g; }
function starCount(st) { let c = 0; for (let i = 0; i < st.m.length; i++) if (st.m[i] === 2) c++; return c; }
// how many lamps light each cell (a lamp lights its own cell)
function lit(P, m) {
  const L = new Uint8Array(P.N);
  for (let c = 0; c < P.N; c++) if (m[c] === 2 && !P.block[c]) { L[c]++; for (const j of P.vis[c]) L[j]++; }
  return L;
}
// what the board shows: bad[i] = 1 a lamp lit by another lamp; full[k] for the numbers (0 open, 1 done, 2 too many, 3 can't be reached); lit
function check(P, st) {
  const m = st.m, L = lit(P, m), bad = new Uint8Array(P.N), full = new Int8Array(P.units.length);
  for (let c = 0; c < P.N; c++) if (m[c] === 2 && !P.block[c]) for (const j of P.cv[c]) if (m[j] === 2) { bad[c] = 1; bad[j] = 1; }
  P.units.forEach((u, k) => {
    let s = 0, open = 0; for (const i of u.cells) { if (m[i] === 2) s++; else if (m[i] === 0 && !L[i]) open++; }
    full[k] = s > u.need ? 2 : s === u.need ? 1 : (s + open < u.need ? 3 : 0);
    if (full[k] === 2) bad[u.id] = 1;
  });
  return { bad, full, lit: L };
}
function done(P, st) {
  const m = st.m, L = lit(P, m);
  for (let i = 0; i < P.N; i++) { if (P.must[i] && !L[i]) return false; if (m[i] === 2 && (P.block[i] || L[i] > 1)) return false; }
  for (const u of P.units) { let s = 0; for (const i of u.cells) if (m[i] === 2) s++; if (s !== u.need) return false; }
  return true;
}
// the cells that cannot take a lamp from what is on the board: lit by a lamp, or beside a number that has its lamps
function autoX(P, st) {
  const o = new Uint8Array(P.N), m = st.m, L = lit(P, m);
  for (let i = 0; i < P.N; i++) if (L[i] && m[i] !== 2) o[i] = 1;
  for (const u of P.units) { let s = 0; for (const i of u.cells) if (m[i] === 2) s++; if (s >= u.need) for (const i of u.cells) if (m[i] !== 2) o[i] = 1; }
  for (let i = 0; i < P.N; i++) if (m[i] === 2 || P.block[i]) o[i] = 0;
  return o;
}

// ------------------------------------------------------------------ the logic solver (a person's steps, in levels)
/* Cell values in the solver: 0 open, 1 no lamp, 2 lamp (walls, pedestals and mirrors start as 1). The levels:
     1 fill   (うめる)   — a lamp's light: no lamp there; a number with its lamps: the rest no lamp; a number with just enough room: lamps
     2 only   (ひとつだけ) — a dark cell that only one cell can still light: a lamp there
     3 shade  (かげ)     — a lamp here would leave a dark cell with nothing to light it (or a number short): no lamp here
     4 count  (かずよみ)  — the ways a number's lamps can sit: a cell in every way is a lamp, one in none is not
     5 trial  (もしも)   — suppose, follow the steps, meet a contradiction: the other way it is */
const TNAME = ['', 'fill', 'only', 'shade', 'count', 'trial'];
function initS(P) { const s = new Int8Array(P.N); for (let i = 0; i < P.N; i++) if (P.block[i]) s[i] = 1; return s; }
const litS = (P, s, x) => { for (const j of P.seers[x]) if (s[j] === 2) return true; return false; };
const openSeers = (P, s, x) => { const a = []; for (const j of P.seers[x]) if (s[j] === 0) a.push(j); return a; };
function uCount(P, s, u) { let st = 0, op = 0; for (const i of u.cells) { if (s[i] === 2) st++; else if (s[i] === 0) op++; } return [st, op]; }
function broken(P, s) {
  for (let c = 0; c < P.N; c++) if (s[c] === 2) for (const j of P.cv[c]) if (s[j] === 2) return true;
  for (const u of P.units) { const [st, op] = uCount(P, s, u); if (st > u.need || st + op < u.need) return true; }
  for (let x = 0; x < P.N; x++) if (P.must[x] && !litS(P, s, x)) { let any = false; for (const j of P.seers[x]) if (s[j] === 0) { any = true; break; } if (!any) return true; }
  return false;
}
// level 1, to the end: steps [{i, v, t: 1, u, by, why}] (why: 'lit' in a lamp's light, 'full' a number has its lamps, 'room')
function fill(P, s, out) {
  let ch = true, guard = 0;
  while (ch && guard++ < 400) {
    ch = false;
    for (let c = 0; c < P.N; c++) if (s[c] === 2) for (const j of P.cv[c]) if (s[j] === 0) { s[j] = 1; out.push({ i: j, v: 1, t: 1, u: -1, by: c, why: 'lit' }); ch = true; }
    for (let k = 0; k < P.units.length; k++) {
      const u = P.units[k], [st, op] = uCount(P, s, u); if (!op) continue;
      if (st >= u.need) { for (const i of u.cells) if (s[i] === 0) { s[i] = 1; out.push({ i, v: 1, t: 1, u: k, why: 'full' }); } ch = true; continue; }
      if (st + op === u.need) { for (const i of u.cells) if (s[i] === 0) { s[i] = 2; out.push({ i, v: 2, t: 1, u: k, why: 'room' }); } ch = true; break; }
    }
  }
}
// level 2: a dark cell with one cell left that can light it
function passOnly(P, s, out) {
  let got = false;
  for (let x = 0; x < P.N; x++) {
    if (!P.must[x] || litS(P, s, x)) continue;
    const o = openSeers(P, s, x); if (o.length !== 1) continue;
    s[o[0]] = 2; out.push({ i: o[0], v: 2, t: 2, u: -1, by: x, why: 'only' }); got = true;
    for (const j of P.cv[o[0]]) if (s[j] === 0) s[j] = 1;   // (its light at once, so the next dark cell reads the board as it is)
  }
  return got;
}
// what a lamp at c would leave: a dark cell (not lit by c) whose every lighter is in c's light, or a number short of room
function shadeOf(P, s, c) {
  const off = new Set(P.cv[c]); off.add(c);
  const litC = new Set(P.vis[c]); litC.add(c);
  for (const j of P.cv[c]) for (const k of P.uOf[j]) {   // numbers losing room
    const u = P.units[k]; let st = 0, op = 0; for (const i of u.cells) { if (s[i] === 2 || i === c) st++; else if (s[i] === 0 && !off.has(i)) op++; }
    if (st < u.need && st + op < u.need) return { why: 'num', u: k };
  }
  for (const j of P.cv[c]) {   // dark cells that only cells in c's light could light
    for (const x of P.vis[j]) { if (litC.has(x) || !P.must[x] || litS(P, s, x)) continue;
      let ok = false; for (const q of P.seers[x]) if (s[q] === 0 && !off.has(q)) { ok = true; break; } if (!ok) return { why: 'dark', x }; }
  }
  return null;
}
function passShade(P, s, out) {
  let got = false;
  for (let c = 0; c < P.N; c++) {
    if (s[c] !== 0) continue;
    const r = shadeOf(P, s, c); if (!r) continue;
    s[c] = 1; out.push({ i: c, v: 1, t: 3, u: r.u != null ? r.u : -1, by: r.x != null ? r.x : null, why: r.why }); got = true;
  }
  return got;
}
// level 4: the ways the lamps of one number can sit (each checked against its light, the other numbers and the dark cells round it)
function waysOf(P, s, k) {
  const u = P.units[k]; let st = 0; const O = []; for (const i of u.cells) { if (s[i] === 2) st++; else if (s[i] === 0) O.push(i); }
  const r = u.need - st; if (r <= 0 || r >= O.length) return null;
  const ways = [];
  const pick = []; const rec = a => {
    if (pick.length === r) { if (okWay(P, s, O, pick)) ways.push(pick.slice()); return; }
    for (let x = a; x < O.length; x++) { if (pick.some(p => P.cv[p].includes(O[x]))) continue; pick.push(O[x]); rec(x + 1); pick.pop(); }
  };
  rec(0);
  return { O, ways };
}
function okWay(P, s, O, pick) {
  const t = Int8Array.from(s); for (const i of O) t[i] = 1; for (const i of pick) { t[i] = 2; }
  for (const i of pick) for (const j of P.cv[i]) { if (t[j] === 2) return false; if (t[j] === 0) t[j] = 1; }
  // the numbers and the dark cells this touches
  const ks = new Set(), xs = new Set();
  for (const i of O) { for (const k of P.uOf[i]) ks.add(k); for (const x of P.vis[i]) xs.add(x); xs.add(i); }
  for (const i of pick) for (const j of P.cv[i]) { for (const k of P.uOf[j]) ks.add(k); for (const x of P.vis[j]) xs.add(x); }
  for (const k of ks) { const [a, b] = uCount(P, t, P.units[k]); if (a > P.units[k].need || a + b < P.units[k].need) return false; }
  for (const x of xs) if (P.must[x] && !litS(P, t, x)) { let any = false; for (const q of P.seers[x]) if (t[q] === 0) { any = true; break; } if (!any) return false; }
  return true;
}
function passCount(P, s, out) {
  for (let k = 0; k < P.units.length; k++) {
    const W = waysOf(P, s, k); if (!W || !W.ways.length) continue;
    const hits = [];
    for (const i of W.O) { const inAll = W.ways.every(w => w.includes(i)), inNone = W.ways.every(w => !w.includes(i)); if (inAll) hits.push([i, 2]); else if (inNone) hits.push([i, 1]); }
    if (!hits.length) continue;
    hits.forEach(([i, v]) => { s[i] = v; out.push({ i, v, t: 4, u: k, why: 'ways' }); });
    return true;
  }
  return false;
}
// levels 1–4 until stuck (or broken); used by the trial level
function easy(P, s, maxT, out) {
  for (let g = 0; g < 600; g++) {
    fill(P, s, out); if (broken(P, s)) return false;
    if (maxT >= 2 && passOnly(P, s, out)) continue;
    if (maxT >= 3 && passShade(P, s, out)) continue;
    if (maxT >= 4 && passCount(P, s, out)) continue;
    break;
  }
  return !broken(P, s);
}
// level 5: suppose (a lamp, then no lamp), follow levels 1–4; a contradiction decides the cell
function passTrial(P, s, out, inner) {
  inner = inner || 4;
  const tight = new Float32Array(P.N);
  for (let x = 0; x < P.N; x++) if (P.must[x] && !litS(P, s, x)) { const o = openSeers(P, s, x); for (const j of o) tight[j] = Math.max(tight[j], 1 / o.length); }
  for (const u of P.units) { const [st, op] = uCount(P, s, u); if (!op || st >= u.need) continue; for (const i of u.cells) if (s[i] === 0) tight[i] = Math.max(tight[i], .5 + (u.need - st) / op); }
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
const lampsIn = (steps, from) => { let c = 0; for (let k = from; k < steps.length; k++) if (steps[k].v === 2) c++; return c; };
function solveLogic(P, opt) {
  opt = opt || {}; const maxT = opt.maxT || 5;
  const s = opt.from ? Int8Array.from(opt.from) : initS(P), steps = [], rounds = [];
  let top = 0;
  for (let guard = 0; guard < 2000; guard++) {
    const before = steps.length;
    fill(P, s, steps);
    if (steps.length > before) { rounds.push({ t: 1, n: steps.length - before, l: lampsIn(steps, before) }); top = Math.max(top, 1); }
    if (broken(P, s)) return { ok: false, steps, rounds, maxT: top, s, broken: true };
    if (s.every(v => v)) break;
    let t = 0; const b2 = steps.length;
    if (maxT >= 2 && passOnly(P, s, steps)) t = 2;
    else if (maxT >= 3 && passShade(P, s, steps)) t = 3;
    else if (maxT >= 4 && passCount(P, s, steps)) t = 4;
    else if (maxT >= 5 && passTrial(P, s, steps)) t = 5;
    if (!t) break;
    const r = { t, n: steps.length - b2, l: lampsIn(steps, b2) }; if (t === 5) r.depth = steps[steps.length - 1].depth; rounds.push(r); top = Math.max(top, t);
  }
  const ok = s.every(v => v) && !broken(P, s);
  return { ok, steps, rounds, maxT: top, s };
}

// ------------------------------------------------------------------ the counting solver (sure steps, then a branch on the darkest cell)
function countSolutions(P, limit, budget) {
  limit = limit || 2; budget = budget || 2e5;
  const sols = []; let nodes = 0;
  const rec = s => {
    if (sols.length >= limit || nodes++ > budget) return;
    if (!easy(P, s, 2, [])) return;
    let best = -1, bo = null;
    for (let x = 0; x < P.N; x++) if (P.must[x] && !litS(P, s, x)) { const o = openSeers(P, s, x); if (!bo || o.length < bo.length) { bo = o; best = x; if (o.length <= 1) break; } }
    if (best < 0) {
      // every cell lit: the open cells take no lamp (one of them would light a lamp… or not: a dark cell left would have shown)
      const t = Int8Array.from(s); for (let i = 0; i < P.N; i++) if (t[i] === 0) t[i] = 1;
      if (!broken(P, t)) sols.push(Uint8Array.from(t, v => v === 2 ? 1 : 0)); return;
    }
    // the darkest cell: one of its lighters is the first lamp among them (the ones before it, no lamp)
    for (let k = 0; k < bo.length; k++) {
      const t = Int8Array.from(s); for (let q = 0; q < k; q++) t[bo[q]] = 1; t[bo[k]] = 2;
      rec(t); if (sols.length >= limit || nodes > budget) return;
    }
  };
  rec(initS(P));
  return { n: sols.length, sols, aborted: nodes > budget };
}
function solve(P) { const L = solveLogic(P); let sol = null; if (L.ok) sol = Uint8Array.from(L.s, v => v === 2 ? 1 : 0); else { const r = countSolutions(P, 1); sol = r.n ? r.sols[0] : null; }
  if (sol) P.stars = sol.reduce((a, v) => a + v, 0); return sol; }

// ------------------------------------------------------------------ the hint: a wrong mark, or the next step a person can read
function hint(P, st, sol) {
  sol = sol || P.sol || (P.sol = solve(P));
  if (!sol) return null;
  for (let i = 0; i < P.N; i++) { if (st.m[i] === 2 && !sol[i]) return { kind: 'wrong', i }; if (st.m[i] === 1 && sol[i]) return { kind: 'wrong', i }; }
  const s = initS(P); for (let i = 0; i < P.N; i++) if (st.m[i]) s[i] = st.m[i];
  const L = lit(P, st.m);
  // a cell in a lamp's light needs no word: the board already shows it lit; a lamp, or a × on a dark cell, is the step to show
  const worth = c => st.m[c.i] === 0 && !(c.v === 1 && L[c.i]);
  for (let guard = 0; guard < 400; guard++) {
    const log = []; fill(P, s, log);
    const a = log.find(c => worth(c) && c.v === 2) || log.find(worth); if (a) return step(P, a);
    if (s.every(v => v)) break;
    const l2 = [];
    if (passOnly(P, s, l2) || passShade(P, s, l2) || passCount(P, s, l2) || passTrial(P, s, l2)) { const c = l2.find(worth); if (c) return step(P, c); continue; }
    break;
  }
  for (let i = 0; i < P.N; i++) if (sol[i] && st.m[i] !== 2) return { kind: 'step', i, v: 2, t: 0, key: 'x', cells: [] };
  return { kind: 'done' };
}
function step(P, c) {
  const cells = [];
  if (c.u >= 0) { cells.push(P.units[c.u].id); P.units[c.u].cells.forEach(i => cells.push(i)); }
  if (c.by != null) { cells.push(c.by); if (c.why === 'only' || c.why === 'dark') P.seers[c.by].forEach(i => { if (!cells.includes(i)) cells.push(i); }); }
  const key = c.t === 1 ? (c.why === 'room' ? 'room' : c.why === 'full' ? 'full' : 'lit') : c.t === 2 ? 'only' : c.t === 3 ? (c.why === 'num' ? 'shadeN' : 'shade') : c.t === 4 ? 'count' : c.t === 5 ? 'trial' : 'x';
  return { kind: 'step', i: c.i, v: c.v, t: c.t, why: c.why || '', key, uk: c.u >= 0 ? 'num' : '', cells, lines: [], set: [], depth: c.depth || 0 };
}

// ------------------------------------------------------------------ how hard, how good
/* D (difficulty, ~0–12): the work of the solve. q (quality, 0–100): no free start (a corner 2, a 4: lamps at a glance in many
   places), a steady chain of small rounds, the level's techniques used, lamps spread over the floor, numbers of many kinds. */
const TW = [0, 1, 1.5, 2.6, 3.8, 6.5];
function metrics(P, L) {
  L = L || solveLogic(P);
  const R = L.rounds;
  let work = 0; for (const r of R) work += TW[r.t] * (1 + Math.log2(1 + r.n) * .2) + (r.t === 5 ? Math.min(3, (r.depth || 1) * .12) : 0);
  const hard = R.filter(r => r.t >= 3).length, trials = R.filter(r => r.t === 5).length;
  const D = Math.min(15, work / Math.max(6, P.floor * .16) * 1.6 + (P.n - 5) * .22 + trials * .1);
  // the start: lamps given away by the first fill (a share of all the lamps)
  let lamps = 0; for (let i = 0; i < P.N; i++) if (L.s[i] === 2) lamps++;
  const first = R.length && R[0].t === 1 ? R[0].l : 0;
  const opening = Math.max(0, 1 - Math.max(0, first / Math.max(1, lamps) - .25) * 1.6);
  const techs = new Set(R.map(r => r.t)).size, tech = Math.min(1, techs / Math.min(5, Math.max(2, L.maxT)));
  const big = R.filter(r => r.l > Math.max(3, lamps * .35)).length, chain = Math.max(0, Math.min(1, R.length / (P.n * .9)) - big * .12);
  // lamps spread: the four quarters of the floor each with their share
  const sol = Uint8Array.from(L.s, v => v === 2 ? 1 : 0), q4 = [0, 0, 0, 0]; let tot = 0;
  for (let i = 0; i < P.N; i++) if (sol[i]) { tot++; q4[((i % P.n) * 2 >= P.n ? 1 : 0) + ((((i / P.n) | 0) * 2 >= P.n) ? 2 : 0)]++; }
  const spread = tot ? 1 - (Math.max(...q4) - Math.min(...q4)) / tot : 0;
  const kinds = new Set(); let nums = 0, walls = 0; for (let i = 0; i < P.N; i++) { if (P.type[i] === 1) walls++; if (P.clue[i] >= 0) { nums++; kinds.add(P.clue[i]); } }
  const numS = Math.min(1, kinds.size / 4) * (walls ? Math.min(1, 1.4 - Math.abs(nums / walls - .62)) : 0);
  const deep = R.filter(r => r.t >= Math.max(2, L.maxT - 1)).length;
  const q = 100 * (.2 * opening + .2 * chain + .16 * tech + .16 * spread + .14 * numS + .14 * Math.min(1, deep / 3));
  return { D: +D.toFixed(2), q: Math.round(q), rounds: R.length, hard, trials, maxT: L.maxT };
}

// ------------------------------------------------------------------ the generator
/* 1 walls, symmetric under a half turn (a gallery's plan), ~cfg.wd of the floor; the variants add pedestals / mirrors
   2 an answer: lamps for the pedestals first, then a lamp for every cell still dark (on it or on a cell that lights it)
   3 every wall gets its number; the numbers are taken away one by one while a person can still solve it with the levels asked for
   4 keep it if it needs the level's top technique and is worth playing */
function build(R, cfg) {
  const n = cfg.n, N = n * n, b = new Array(N).fill('.');
  const wd = cfg.wd || .2;
  for (let i = 0; i < N; i++) { const j = N - 1 - i; if (j < i) break; if (R() < wd) { b[i] = 'x'; b[j] = 'x'; } }
  // no floor cell shut in alone (a gift), at most one
  let alone = 0; for (let i = 0; i < N; i++) { if (b[i] !== '.') continue; const x = i % n, y = (i / n) | 0; let open = 0; for (let d = 0; d < 4; d++) { const u = x + DX[d], v = y + DY[d]; if (u >= 0 && v >= 0 && u < n && v < n && b[v * n + u] === '.') open++; } if (!open) alone++; }
  if (alone > 1) return null;
  const free = () => { const a = []; for (let i = 0; i < N; i++) if (b[i] === '.') a.push(i); return R.shuffle(a); };
  if (cfg.v === 'ped' || cfg.v === 'mix') { const f = free(); const k = cfg.ped || 3; for (let t = 0; t < k && t < f.length; t++) b[f[t]] = 'p'; }
  if (cfg.v === 'mir' || cfg.v === 'mix') { const f = free(); const k = cfg.mir || 3; let put = 0;
    for (const i of f) { if (put >= k) break; const x = i % n, y = (i / n) | 0; if (x === 0 || y === 0 || x === n - 1 || y === n - 1) { if (R() < .7) continue; } b[i] = R() < .5 ? 'l' : 'r'; put++; } }
  const J = { n, b: b.join('') }; if (cfg.v === 'n8') J.n8 = 1;
  const P = parse(J);
  // the answer
  const m = new Int8Array(N), L = new Uint8Array(N);
  const light = c => { m[c] = 2; L[c] = 1; for (const j of P.vis[c]) L[j] = 1; };
  for (let i = 0; i < N; i++) if (P.type[i] === 2 && !L[i]) { const o = R.shuffle(P.seers[i].filter(j => !L[j])); if (!o.length) return null; light(o[0]); }
  for (const i of free().concat()) { if (L[i] || P.type[i] !== 0) continue; const o = P.seers[i].filter(j => !L[j]); light(R() < (cfg.self || .45) ? i : R.pick(o)); }
  for (let i = 0; i < N; i++) if (P.must[i] && !L[i]) return null;
  // every wall its number
  const cnt = i => { let c = 0; for (const j of P.nb[i]) if (m[j] === 2) c++; return c; };
  const wall = []; for (let i = 0; i < N; i++) if (b[i] === 'x') { b[i] = String(cnt(i)); wall.push(i); }
  const maxT = cfg.maxT || 5;
  const okAt = () => { const Q = parse(Object.assign({}, J, { b: b.join('') })); const S = solveLogic(Q, { maxT }); return S.ok ? S : null; };
  if (!okAt()) return null;
  // take numbers away (symmetric pairs first, then single ones), keeping a share for the look of the room
  R.shuffle(wall);
  const keepMin = Math.round(wall.length * (cfg.keep || .3));
  let numbered = wall.length;
  for (const i of wall) {
    if (numbered <= keepMin) break;
    if (cfg.keep0 && b[i] === '0' && R() < cfg.keep0) continue;
    const was = b[i]; b[i] = 'x'; if (okAt()) numbered--; else b[i] = was;
  }
  J.b = b.join('');
  return J;
}
function generate(seed, cfg, tries) {
  const R = rng(seed); tries = tries || 200;
  for (let t = 0; t < tries; t++) {
    const J = build(R, cfg); if (!J) continue;
    const P = parse(J);
    const L = solveLogic(P, { maxT: cfg.maxT || 5 });
    if (!L.ok) continue;
    if (cfg.needT && L.maxT < cfg.needT) continue;
    if (cfg.maxDepth && L.rounds.some(r => r.t === 5 && r.depth > cfg.maxDepth)) continue;
    if (cfg.minHard && L.rounds.filter(r => r.t >= 3).length < cfg.minHard) continue;
    const M = metrics(P, L);
    if (cfg.D && (M.D < cfg.D[0] || M.D > cfg.D[1])) continue;
    if (cfg.minQ && M.q < cfg.minQ) continue;
    J.d = M.D; J.q = M.q; J.kk = L.maxT;
    J.M = M;
    return J;
  }
  return null;
}

// ------------------------------------------------------------------ daily (built on the device when the pool cannot be read)
const GEN_V = 1;
const DAILY = {
  e: { n: 7, maxT: 2, needT: 2, wd: .2 },
  m: { n: 9, maxT: 4, needT: 3, wd: .2 },
  h: { n: 10, maxT: 5, needT: 4, wd: .18, maxDepth: 40 },
};
function daily(date, tier) {
  for (let r = 0; r < 12; r++) {
    const seed = hash('gallery:' + GEN_V + ':' + date + ':' + tier + (r ? ':' + r : ''));
    const J = generate(seed, DAILY[tier], 60); if (J) { delete J.M; J.kk = 'fnlct'[J.kk - 1] || 'f'; return J; }
  }
  const J = generate(hash('gallery:' + GEN_V + ':' + date + ':' + tier + ':easy'), Object.assign({}, DAILY[tier], { needT: 0 }), 400);
  if (J) { delete J.M; J.kk = 'fnlct'[J.kk - 1] || 'f'; } return J;
}
// 変わり種の日 (shared/dailyvar.js): the rules of the ふつう / むずかしい days; the boards come from daily-var.json
const DVAR_PLAN = [{ from: '2026-12-13', m: ['ped', 'n8', 'mir'], h: ['ped', 'n8', 'mir', 'mix'] }];

const api = { DVAR_PLAN, rng, hash, parse, pack, newState, clone, canSet, set, setMany, nextMark, undo, starCount, lit, check, done, autoX,
  TNAME, initS, broken, fill, passOnly, passShade, passCount, passTrial, solveLogic, countSolutions, solve, hint, metrics, build, generate, daily, DAILY, GEN_V };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.GalleryEngine = api;
})(typeof self !== 'undefined' ? self : this);
