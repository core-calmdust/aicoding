/* ひとふでライン — the quality of a puzzle (claude/hitofude-puzzle-quality.md). Used by the stage / variant generators and by
   tools/hitofude-quality-check.js. No DOM.
   analyze(P) → {
     ok        solvable under every rule (searched; the parity rule alone is not trusted)
     sol       number of solutions (start + order of lines; exact with a memo, else estimated — solEst true), lsol = log10
     starts    points a solution starts from, of the points the stroke could start from
     traps     on a solving walk, the wrong turns on offer (moves that can no longer finish) — per walk (avg), trapSteps =
               decisions with at least one trap, depth = moves a random hand keeps drawing after a wrong turn before it is stuck
     dec       decisions (more than one line to take), E lines (passes), N points, X crossings, Q curves
     sym       symmetry 0..1 (mirror either way, half turn, quarter turn), look 0..100 (how it reads as a picture)
     bite      for rule puzzles: share of the plain figure's solutions the rules leave (small = the rule matters)
     diff      difficulty (for the order inside a level), score 0..100 (quality), par (the ★3 target, tenths of a second), …
   }
   The ★3 target time (2026-12-02 ユーザー「序盤の問題が☆を取りやすすぎる」): a model of a first-time player — the time to look at
   the figure and find a start, to trace each line (its length on a phone board), and to think at every fork (longer where a fork
   holds a trap) — run for a population of players (speed, thinking, insight); the target is set so that about a third of first
   tries earn ★3 (no hint, no dead end, within the time); the clock runs from the opening, and the modelled time already holds
   the look, so only the screen coming in is added (2026-12-02). A bot that traces the shortest way with the base thinking time at every fork must make it (checked). */
'use strict';
const H = require('../engine.js');

// ---------------------------------------------------------------- the phone board (as board.js lays it out on 390×844)
const BW = 344, BH = 560;
function boardScale(P) {
  const xs = [], ys = []; P.nodes.forEach(p => { xs.push(p[0]); ys.push(p[1]); });
  P.edges.forEach(E => { if (E.q) { const a = P.nodes[E.a], b = P.nodes[E.b]; for (let i = 0; i <= 8; i++) { const t = i / 8; xs.push((1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * E.q[0] + t * t * b[0]); ys.push((1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * E.q[1] + t * t * b[1]); } } });
  const fw = Math.max(1, Math.max(...xs) - Math.min(...xs)), fh = Math.max(1, Math.max(...ys) - Math.min(...ys));
  let md = Infinity; for (let i = 0; i < P.N; i++) for (let j = i + 1; j < P.N; j++) md = Math.min(md, Math.hypot(P.nodes[i][0] - P.nodes[j][0], P.nodes[i][1] - P.nodes[j][1]));
  const pad = Math.max(24, Math.min(64, Math.min(BW, BH) * .085));
  let sc = Math.min((BW - pad * 2) / fw, (BH - pad * 2) / fh);
  if (md * sc > Math.min(BW, BH) * .36) sc = Math.min(BW, BH) * .36 / md;
  return { sc, md, mdPx: md * sc, fw, fh };
}
function edgeLen(P, k) {
  const E = P.edges[k], a = P.nodes[E.a], b = P.nodes[E.b];
  if (!E.q) return Math.hypot(b[0] - a[0], b[1] - a[1]);
  let L = 0, px = a[0], py = a[1];
  for (let i = 1; i <= 16; i++) { const t = i / 16, x = (1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * E.q[0] + t * t * b[0], y = (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * E.q[1] + t * t * b[1]; L += Math.hypot(x - px, y - py); px = x; py = y; }
  return L;
}

// ---------------------------------------------------------------- counting solutions (memo over states)
function stateKey(P, st) {
  const lm = st.path[st.path.length - 1];
  return st.head + ':' + st.ink + ':' + (st.ord || 0) + ':' + (st.key || 0) + ':' + (st.lifts ? st.lifts.length : 0) + ':' + (P.str && P.str[st.head] && lm ? lm.e : '') + ':' + st.rem.join('');
}
// steps from a state: lines, and (ふたふで) lifting the pen to another point
function steps(P, st) {
  const out = H.moves(P, st).map(k => ({ e: k }));
  if (P.sk > 1) for (let v = 0; v < P.N; v++) if (H.canLift(P, st, v)) out.push({ lift: v });
  return out;
}
function doStep(P, st, s) { if (s.lift != null) H.lift(P, st, s.lift); else H.take(P, st, s.e); }
const feas = (P, st) => P.rules.vx ? H.feasibleX(P, st) : H.feasible(P, st.rem, st.head);
function makeCounter(P, cap = 400000) {
  const memo = new Map(); let over = false;
  function count(st) {
    if (H.remaining(st) === 0) return 1;
    if (!feas(P, st)) return 0;
    const K = stateKey(P, st); const m = memo.get(K); if (m !== undefined) return m;
    if (memo.size > cap) { over = true; throw 0; }
    let c = 0;
    for (const s of steps(P, st)) { doStep(P, st, s); c += count(st); H.undo(P, st); }
    memo.set(K, c); return c;
  }
  return { count, memo, get over() { return over; } };
}
// Knuth's estimate of the number of solutions (random walks among the moves that can still finish need the exact test — used
// only when the memo grows too large: a walk that dies counts 0)
function knuth(P, starts, R, n = 300) {
  let sum = 0;
  for (let t = 0; t < n; t++) {
    const st = H.newState(P); H.startAt(P, st, starts[R.int(starts.length)]); let w = starts.length;
    for (;;) { if (H.remaining(st) === 0) { sum += w; break; } const ss = steps(P, st).filter(s => { doStep(P, st, s); const f = feas(P, st); H.undo(P, st); return f; }); if (!ss.length) break; w *= ss.length; doStep(P, st, ss[R.int(ss.length)]); }
  }
  return sum / n;
}

// ---------------------------------------------------------------- symmetry and the look
function symmetry(P) {
  const xs = P.nodes.map(p => p[0]), ys = P.nodes.map(p => p[1]);
  const cx = 2 * (Math.min(...xs) + Math.max(...xs)), cy = 2 * (Math.min(...ys) + Math.max(...ys));   // the centre ×4 (points are doubled)
  const at = new Set(P.nodes.map(p => (2 * p[0]) + ',' + (2 * p[1])));
  const ek = new Set(P.edges.map(E => { const a = P.nodes[E.a], b = P.nodes[E.b]; const s1 = (2 * a[0]) + ',' + (2 * a[1]), s2 = (2 * b[0]) + ',' + (2 * b[1]); return s1 < s2 ? s1 + '|' + s2 : s2 + '|' + s1; }));
  const test = f => { let n = 0, m = 0; P.nodes.forEach(p => { const q = f(2 * p[0], 2 * p[1]); if (at.has(q[0] + ',' + q[1])) n++; });
    P.edges.forEach(E => { const a = P.nodes[E.a], b = P.nodes[E.b], A = f(2 * a[0], 2 * a[1]), B = f(2 * b[0], 2 * b[1]); const s1 = A.join(','), s2 = B.join(','); if (ek.has(s1 < s2 ? s1 + '|' + s2 : s2 + '|' + s1)) m++; });
    return (n / P.N + m / P.edges.length) / 2; };
  const mx = test((x, y) => [cx - x, y]), my = test((x, y) => [x, cy - y]), rot = test((x, y) => [cx - x, cy - y]);
  return { mx, my, rot, best: Math.max(mx, my, rot) };
}
function angleStats(P) {
  const angs = []; let minA = 180;
  P.nodes.forEach((p, v) => { const ks = P.adj[v]; for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) { const a = H.tanAt(P, ks[i], v), b = H.tanAt(P, ks[j], v); const g = Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / Math.hypot(...a) / Math.hypot(...b)))) * 180 / Math.PI; angs.push(Math.round(g / 15)); minA = Math.min(minA, g); } });
  return { kinds: new Set(angs).size, minA };
}
// a 16×16 picture of the lines (for likeness between puzzles), normalised to the figure's box (aspect kept)
const G = 24;
function raster(P) {
  const xs = P.nodes.map(p => p[0]), ys = P.nodes.map(p => p[1]), mx = Math.min(...xs), my = Math.min(...ys);
  const s = Math.max(Math.max(...xs) - mx, Math.max(...ys) - my) || 1, ox = (s - (Math.max(...xs) - mx)) / 2, oy = (s - (Math.max(...ys) - my)) / 2;
  const bits = new Uint8Array(G * G);
  const put = (x, y) => { const i = Math.min(G - 1, Math.max(0, Math.floor((x - mx + ox) / s * (G - .001)))), j = Math.min(G - 1, Math.max(0, Math.floor((y - my + oy) / s * (G - .001)))); bits[j * G + i] = 1; };
  P.edges.forEach(E => { const a = P.nodes[E.a], b = P.nodes[E.b]; for (let i = 0; i <= 40; i++) { const t = i / 40; if (E.q) put((1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * E.q[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * E.q[1] + t * t * b[1]); else put(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); } });
  // 8 symmetries of the square
  const out = [];
  for (let k = 0; k < 8; k++) { const r = new Uint8Array(G * G); for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { if (!bits[j * G + i]) continue; let x = i, y = j; if (k & 1) x = G - 1 - x; if (k & 2) y = G - 1 - y; if (k & 4) { const t = x; x = y; y = t; } r[y * G + x] = 1; } out.push(r); }
  return out;
}
function likeness(ra, rb) {   // 0..1 (1 = the same picture, up to turning and mirroring): the share of the 24×24 picture's line cells in common
  const a = ra[0]; let best = 0;
  for (const b of rb) { let i2 = 0, u = 0; for (let p = 0; p < G * G; p++) { const x = a[p], y = b[p]; if (x && y) i2++; if (x || y) u++; } best = Math.max(best, u ? i2 / u : 0); }
  return best;
}
// the exact same figure (points, lines and rules) — for duplicates
function canon(J) { return JSON.stringify([J.n, J.e, J.p || 0, J.o || 0, J.k || 0, J.x || 0, J.w || 0, J.mx == null ? -1 : J.mx, J.sk || 1]); }

// ---------------------------------------------------------------- the analysis
function analyze(P, opt = {}) {
  const R = H.rng(opt.seed || 11), out = { E: P.total, N: P.N, X: H.crossings(P), Q: P.edges.filter(E => E.q).length, odd: P.deg.filter(d => d & 1).length };
  const cand = H.startCandidates(P).length ? H.startCandidates(P) : P.nodes.map((_, i) => i).filter(i => P.deg[i]);
  // count the solutions from every start (memo); fall back to an estimate on very large figures
  const C = makeCounter(P, opt.cap || 60000); let starts = [], sol = 0, est = false; const per = {};
  try { for (const s of cand) { const st = H.newState(P); H.startAt(P, st, s); const c = C.count(st); per[s] = c; if (c > 0) { starts.push(s); sol += c; } } }
  catch (e) { est = true; starts = cand.length > 10 && cand.length === P.nodes.filter((_, i) => P.deg[i]).length && !P.rules.vx && !P.rules.oneway && !P.rules.col ? cand.slice() : H.solvableStarts(P, 300000); sol = starts.length ? knuth(P, starts, R, 120) : 0; }
  out.ok = sol > 0 && !!H.solve(P, { budget: 600000 });
  out.sol = sol; out.lsol = sol > 0 ? Math.log10(sol) : 0; out.solEst = est;
  out.starts = starts.length; out.cand = cand.length; out.allPts = P.nodes.filter((_, i) => P.deg[i]).length;
  if (!out.ok) return out;
  // solving walks: at each step, the moves that can still finish (good) and those that can't (traps)
  const gm = new Map(); const good = (st) => { if (!est) { try { return C.count(st) > 0; } catch (e) { est = true; } } const K = stateKey(P, st); let g = gm.get(K); if (g === undefined) { const r = H.solveFrom(P, st, 25000); g = r !== null; gm.set(K, g); } return g; };
  const W = opt.walks || (est ? 8 : 24); let traps = 0, trapSteps = 0, dec = 0, depthSum = 0, depthN = 0, lenSum = 0, thinkW = 0;
  const walks = [];
  for (let w = 0; w < W; w++) {
    const st = H.newState(P); H.startAt(P, st, starts[R.int(starts.length)]);
    const rec = { dec: 0, trapSteps: 0, traps: 0, steps: [] };
    for (let g = 0; g < 400 && H.remaining(st) > 0; g++) {
      const ss = steps(P, st); const ok = [], bad = [];
      ss.forEach(s => { doStep(P, st, s); (good(st) ? ok : bad).push(s); H.undo(P, st); });
      if (!ok.length) break;
      // ふたふで: lifting the pen while lines are left at the pen is a choice too; count only line choices as forks
      const lines = ss.filter(s => s.lift == null).length;
      const isDec = lines > 1 || (lines >= 1 && ok.some(s => s.lift != null));
      const nb = bad.filter(s => s.lift == null).length;
      if (isDec) { rec.dec++; if (nb) { rec.trapSteps++; rec.traps += nb; } }
      rec.steps.push({ n: ss.length, ok: ok.length, bad: nb, dec: isDec });
      // how far a wrong turn goes before it is stuck (random play after it)
      if (nb && depthN < 60) { const b = bad.filter(s => s.lift == null)[R.int(nb)]; const s2 = H.clone(st); doStep(P, s2, b); let d = 1; for (;;) { const m = H.moves(P, s2); if (!m.length) break; H.take(P, s2, m[R.int(m.length)]); d++; } depthSum += d; depthN++; }
      doStep(P, st, ok[R.int(ok.length)]);
    }
    walks.push(rec); dec += rec.dec; trapSteps += rec.trapSteps; traps += rec.traps;
  }
  out.dec = dec / W; out.trapSteps = trapSteps / W; out.traps = traps / W; out.depth = depthN ? depthSum / depthN : 0;
  // the rules matter: the plain figure's solutions vs the rules'
  if (P.rules.oneway || P.rules.col || P.rules.vx) {
    const J = H.pack(P); const plain = { n: J.n, e: J.e.map(r => { const f = typeof r[2] === 'string' ? r[2].replace(/[>rbgh]/g, '') : ''; const o = [r[0], r[1]]; if (f) o.push(f); if (f.includes('q')) o.push(r[3], r[4]); return o; }) };
    const Q = H.parse(plain);
    let ps = 0; try { const C2 = makeCounter(Q, 200000); (H.startCandidates(Q).length ? H.startCandidates(Q) : Q.nodes.map((_, i) => i)).forEach(s => { const st = H.newState(Q); H.startAt(Q, st, s); ps += C2.count(st); }); } catch (e) { ps = 0; }
    out.bite = ps > 0 ? Math.min(1, sol / ps) : (sol > 0 ? 0 : 1);   // 0 = the plain figure can't even be drawn in one stroke (the rule makes it possible)
  }
  // looks
  const sy = symmetry(P), an = angleStats(P), bs = boardScale(P);
  out.sym = +sy.best.toFixed(2); out.angKinds = an.kinds; out.minA = Math.round(an.minA); out.mdPx = Math.round(bs.mdPx);
  out.len = P.edges.reduce((s, E, k) => s + edgeLen(P, k) * E.cnt, 0) * bs.sc;   // px traced on a phone
  // time model and the ★3 target
  Object.assign(out, timeModel(P, out, walks, bs, R));
  out.diff = difficulty(out, P);
  out.look = look(P, out, opt);
  out.score = score(P, out, opt);
  return out;
}
// difficulty (inside a level): forks with traps weigh most, then size, then where to start
function difficulty(a, P) {
  const rules = (P.rules.oneway ? 1 : 0) + (P.rules.dbl ? 1 : 0) + (P.rules.col ? 1.5 : 0) + (P.rules.vx ? 1 : 0);
  const startHard = a.cand ? 1 - a.starts / Math.max(1, a.allPts) : 0;
  return +(a.trapSteps * 1.1 + Math.log2(1 + a.traps) * .8 + a.E * .12 + a.X * .15 + startHard * 1.2 + Math.min(4, a.depth) * .25 + rules * .5).toFixed(2);
}
// how it reads as a picture (0..100): symmetry, a motif, a few crossings, curves, angle variety, not cramped
function look(P, a, opt) {
  let s = 0;
  s += 34 * a.sym;
  if (opt.motif) s += 18; else if (a.sym >= .99) s += 6;
  const xr = a.X / Math.max(1, a.E); s += xr > 0 && xr <= .35 ? 12 : xr === 0 ? 7 : Math.max(0, 12 - (xr - .35) * 40);
  s += Math.min(8, a.Q * 3);
  s += Math.min(14, a.angKinds * 2.4);
  s += a.mdPx >= 56 ? 14 : a.mdPx >= 44 ? 8 : 0;
  return Math.round(Math.min(100, s));
}
// quality 0..100 (claude/hitofude-puzzle-quality.md): thinking (traps and how sneaky), few solutions for its size, where to start,
// the look, the rules' bite. A puzzle that can't be solved is 0.
function score(P, a, opt) {
  if (!a.ok) return 0;
  // thinking 32: forks with a trap per line drawn, and how many moves a wrong turn hides
  const tr = a.trapSteps / Math.max(3, a.E * .5);
  let s = 22 * Math.min(1, tr) + 10 * Math.min(1, (a.depth - 1) / 3) * (a.trapSteps > 0 ? 1 : 0);
  // few solutions 16: log10 of the solutions per start, against what the size would give by chance
  const per = a.lsol - Math.log10(Math.max(1, a.starts)), exp = a.E * .16;
  s += 16 * Math.max(0, Math.min(1, 1 - per / Math.max(.6, exp)));
  // where to start 10: two odd points (the start must be found), or few good starts
  s += a.odd === 2 ? 10 : a.allPts ? 10 * (1 - a.starts / a.allPts) * 1.2 : 0;
  // look 30
  s += a.look * .3;
  // rules 12 (rule puzzles: the rule cuts the plain figure's solutions down — or makes an undrawable figure drawable), plain: size fit
  if (a.bite != null && (P.rules.warp || P.rules.mir)) s += 12 * (a.bite === 0 ? 1 : .5);   // a new way of moving, not a restriction
  else if (a.bite != null) s += 12 * (a.bite === 0 ? 1 : Math.max(0, Math.min(1, (1 - a.bite) / .7)));
  else s += 12 * Math.min(1, a.E / 8);
  // cramped on a phone: no
  if (a.mdPx < 44) s -= 30;
  return Math.max(0, Math.min(100, Math.round(s)));
}

// ---------------------------------------------------------------- the time model
// The bot: an expert at full speed (the first model's constants) — every line traced fast, the base thinking at every fork.
const BOT = { look0: .55, lookE: .035, find2: .35, find0: .15, settle: .085, speed: 620, fork: .22, rule: .06 };
// A focused first-time player (2026-12-02 ユーザー「ラインは逆にほし3の条件がきつすぎる」: 0:35.8 で★2、目標 0:06.5 だった。前のモデルは
// なぞる速さ 620px/s・点で 0.085 秒・分かれ道 0.22 秒で、上手な人の手の速さだった). Seconds: look at the figure, count the lines at each
// point and find the start (look0 + lookE per line, find2 with two odd points / find0 without, read per unit of rules); per line:
// settle at the point + trace its length at a careful finger's speed; per fork: think (more where a fork holds a trap, more
// with rules to keep in mind).
const TM = { look0: 1.6, lookE: .11, find2: .9, find0: .4, read: 1.2, settle: .16, speed: 380, fork: .45, trap: 1.1, trapEach: .35, rule: .25 };
// the target: the time under which this share of the population's clean runs (no dead end, no hint) fall — about the
// median focused player makes it on a clean first run, and almost anyone on the second try (the way known)
const SHARE = .6;
// The clock runs from the moment the puzzle opens (2026-12-02 ユーザー「ライン、時間計測は問題を開いた時からにして良い」; before, it
// started with the first stroke). The model's time already holds the look at the figure, but the old clock never saw it, so a
// player's ★3 was the target against their time minus their look. To keep ★3 as reachable as before, the target gets a reading
// allowance: the screen coming in (UI 0.5 s) plus the look of a player who sits at the ★3 line — one σ slower at thinking than
// the population's median (TH_READ = e^(0.1+0.45) ≈ 1.73): (1.6 s + 0.11 s a line + 0.9 s to find the start with two odd points,
// 0.4 s without, + 1.2 s per unit of rules) × 1.73 — so it grows with the figure's size and its rules. With it the share of
// first tries that earn ★3 stays where it was under the old clock (reach0 → reach, tools/retime.js).
const UI = .5, TH_READ = Math.exp(.1 + .45);
function readTime(P, a) { return UI + (TM.look0 + TM.lookE * a.E + (a.odd === 2 ? TM.find2 : TM.find0) + ruleLoad(P) * TM.read) * TH_READ; }
function ruleLoad(P) { const R = P.rules; return (R.oneway ? .5 : 0) + (R.col ? .9 : 0) + (R.dbl ? .3 : 0) + (R.ord ? .7 : 0) + (R.gate ? .6 : 0) + (R.str ? .6 : 0) + (R.warp ? .6 : 0) + (R.mir ? .8 : 0) + (R.two ? .6 : 0) + (R.hid ? .5 : 0); }
function botTime(P, a) {
  // the bot: every line at full speed, the base thinking at every fork, the look at the start (no wrong turns)
  const rl = ruleLoad(P), m = P.rules.mir ? .5 : 1;   // the mirror draws half the lines by itself
  return BOT.look0 + BOT.lookE * a.E + (a.odd === 2 ? BOT.find2 : BOT.find0) + rl * .4 + a.E * m * BOT.settle + a.len * m / BOT.speed + a.dec * (BOT.fork + rl * BOT.rule);
}
function timeModel(P, a, walks, bs, R) {
  const rl = ruleLoad(P), lenPer = a.len / Math.max(1, a.E);   // per line (a mirror move traces one of its two lines)
  const bot = botTime(P, a);
  // a population of first-time players (speed, thinking, insight), each on one of the solving walks' fork patterns
  const NPL = 600, times = []; let clean = 0;
  const gauss = () => { let u = 0, v = 0; while (!u) u = R(); while (!v) v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  for (let i = 0; i < NPL; i++) {
    const sp = Math.exp(gauss() * .3 - .05), th = Math.exp(gauss() * .45 + .1), ins = Math.min(.97, Math.max(.35, .72 + gauss() * .14));
    const w = walks[i % walks.length]; const look = (TM.look0 + TM.lookE * a.E + (a.odd === 2 ? TM.find2 : TM.find0) + rl * TM.read) * th; let t = look, dead = false;
    // a wrong start (two odd points and the player doesn't see it)
    if (a.odd === 2 && a.cand < a.allPts && R() > ins + .1) dead = true;
    for (const s of w.steps) {
      t += (TM.settle + lenPer / TM.speed) * sp;
      if (s.dec) {
        t += (TM.fork + rl * TM.rule) * th;
        if (s.bad) { t += (TM.trap + TM.trapEach * s.bad) * th; const pWrong = (1 - ins) * s.bad / s.n; if (R() < pWrong) dead = true; }
      }
    }
    times.push({ t, dead, look }); if (!dead) clean++;
  }
  const cleanT = times.filter(x => !x.dead).map(x => x.t).sort((x, y) => x - y), allT = times.map(x => x.t).sort((x, y) => x - y);
  const pClean = clean / NPL;
  const pick = (L, p) => L[Math.min(L.length - 1, Math.floor(p * L.length))];
  let target = pick(cleanT.length ? cleanT : allT, SHARE);
  target = Math.max(target, bot * 1.05);
  // the population's times already hold the look at the figure, so with the clock from the opening the target needs only the
  // screen coming in (2026-12-02 ユーザー「時間が長くなり過ぎ…ある程度締めて」: the reading allowance on top counted the look twice)
  const read = UI, par = roundPar(target + read);
  // reach: share of the population with a clean run within the target (first try; the clock from the opening, so the
  // whole modelled time plus the screen coming in); clean: share of clean runs within it
  const within = cleanT.filter(x => x + UI <= par / 10).length;
  const reach = within / NPL, inClean = cleanT.length ? within / cleanT.length : 0;
  // the same under the clock before (from the first stroke, so without the look) and the target before (no allowance)
  const reach0 = times.filter(x => !x.dead && x.t - x.look <= roundPar(target) / 10).length / NPL;
  return { bot: +bot.toFixed(2), par, read: +read.toFixed(2), reach0: +reach0.toFixed(2), pClean: +pClean.toFixed(2), reach: +reach.toFixed(2), inClean: +inClean.toFixed(2), med: +pick(allT, .5).toFixed(2) };
}
// the time attack's limit (variants 'time'): above the ★3 target so the countdown presses but a clean run that misses ★3 still
// finishes — 1.25 × the target (or 2.1 × the bot) + 2 s, whole seconds
function timeLimit(a) { return Math.ceil(Math.max(a.par / 10 * 1.25, a.bot * 2.1) + 2); }
// rounded to what a player can aim at: small boards to the tenth of a second (under 5 s), 0.5 s under 15 s, 1 s under 40 s, 5 s under 2 min — in tenths of a second
function roundPar(t) {
  const step = t < 5 ? .1 : t < 15 ? .5 : t < 40 ? 1 : t < 120 ? 5 : 10;
  return Math.round(Math.ceil(t / step - 1e-9) * step * 10);
}


// ---------------------------------------------------------------- geometry the eye and the finger need (as tools/test.js checks)
const tooClose = (P) => { for (let v = 0; v < P.N; v++) { const ks = P.adj[v]; for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) { const t = k => { const E = P.edges[k], o = E.a === v ? E.b : E.a, T = E.q || P.nodes[o]; return [T[0] - P.nodes[v][0], T[1] - P.nodes[v][1]]; }; const a = t(ks[i]), b = t(ks[j]); const ang = Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / Math.hypot(...a) / Math.hypot(...b)))) * 180 / Math.PI; if (ang < 20) return true; } } return false; };
const over = P => P.edges.some((E, k) => { if (E.q) return false; const A = P.nodes[E.a], B = P.nodes[E.b], L = Math.hypot(B[0] - A[0], B[1] - A[1]); return P.nodes.some((Q, v) => { if (v === E.a || v === E.b) return false; const t = ((Q[0] - A[0]) * (B[0] - A[0]) + (Q[1] - A[1]) * (B[1] - A[1])) / L / L; if (t <= 0 || t >= 1) return false; return Math.abs((B[0] - A[0]) * (Q[1] - A[1]) - (B[1] - A[1]) * (Q[0] - A[0])) / L < L * .08 + .5 && Math.abs((B[0] - A[0]) * (Q[1] - A[1]) - (B[1] - A[1]) * (Q[0] - A[0])) / L < 4; }); });
const grazeFree = P => { let md = Infinity; for (let i = 0; i < P.N; i++) for (let j = i + 1; j < P.N; j++) md = Math.min(md, Math.hypot(P.nodes[i][0] - P.nodes[j][0], P.nodes[i][1] - P.nodes[j][1]));
  return P.edges.every(E => { if (E.q) return true; const A = P.nodes[E.a], B = P.nodes[E.b], L = Math.hypot(B[0] - A[0], B[1] - A[1]); return P.nodes.every((Q, v) => { if (v === E.a || v === E.b) return true; const t = ((Q[0] - A[0]) * (B[0] - A[0]) + (Q[1] - A[1]) * (B[1] - A[1])) / L / L; if (t <= 0 || t >= 1) return true; return Math.abs((B[0] - A[0]) * (Q[1] - A[1]) - (B[1] - A[1]) * (Q[0] - A[0])) / L >= md * .5; }); }); };
const dupLines = P => { const s = new Set(); for (const E of P.edges) { const k = Math.min(E.a, E.b) + ',' + Math.max(E.a, E.b) + (E.q ? ',' + E.q.join(',') : ''); if (s.has(k)) return true; s.add(k); } return false; };
function geomOk(P, hand) { return !tooClose(P) && !over(P) && grazeFree(P) && !dupLines(P) && (hand || H.knightClear(P)); }

// nothing alike within two places of each other (likeness < lim): swap a stage that clashes with one at most `win` places away
// whose neighbourhoods stay clear; a few passes. seq items carry .R (raster). Returns the number of clashes left.
function spreadAlike(seq, lim = .5, win = 8) {
  const al = (a, b) => likeness(a.R, b.R) >= lim;
  const clashAt = i => { for (let b = 1; b <= 2; b++) { if (i - b >= 0 && al(seq[i], seq[i - b])) return true; if (i + b < seq.length && al(seq[i], seq[i + b])) return true; } return false; };
  for (let pass = 0; pass < 6; pass++) {
    let fixed = 0;
    for (let i = 0; i < seq.length; i++) {
      if (!clashAt(i)) continue;
      const js = []; for (let d = 1; d <= win; d++) { if (i + d < seq.length) js.push(i + d); if (i - d >= 0) js.push(i - d); }
      for (const j of js) { const t = seq[i]; seq[i] = seq[j]; seq[j] = t; if (!clashAt(i) && !clashAt(j) && ![i - 2, i - 1, i + 1, i + 2, j - 2, j - 1, j + 1, j + 2].some(k => k >= 0 && k < seq.length && clashAt(k))) { fixed++; break; } seq[j] = seq[i]; seq[i] = t; }
    }
    if (!fixed) break;
  }
  let left = 0; for (let i = 0; i < seq.length; i++) for (let b = 1; b <= 2; b++) if (i - b >= 0 && al(seq[i], seq[i - b])) left++;
  return left;
}

module.exports = { UI, readTime, spreadAlike, geomOk, tooClose, over, grazeFree, analyze, likeness, raster, canon, boardScale, edgeLen, timeModel, timeLimit, roundPar, symmetry, TM, BOT, SHARE, botTime };
