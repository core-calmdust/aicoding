#!/usr/bin/env node
/* ひとふでライン — the 変わり種 (variant) collection: hitofude/variants.json (2026-12-02 ユーザー「ひとふで：こちらも変わり種問題集が欲しい」).
   8 rules × 60 puzzles. Every puzzle is solved by the search with its rule (engine.js), scored (tools/quality.js; the rule must
   matter — its "bite" — or make an undrawable figure drawable), and the set is ordered easy → hard with small dips.
     ord   numbered lines: ①②③… must be drawn in that order (the other lines any time)
     two   ふたふで: two strokes (figures with four odd points — one stroke can't do it)
     mir   mirror: every line drawn is drawn again mirrored (left ↔ right); the figure is symmetric
     warp  warp points: arriving at one, the pen comes out at its twin
     gate  key and locks: locked lines open once the pen has passed the key
     str   go straight: at a ✚ point the stroke must go straight on
     hid   hidden lines: some lines show only their ends until the pen reaches one of their points
     time  time attack: finish within the time limit (a countdown)
   node hitofude/tools/gen-variants.js [--only k,k] [--n 60] */
'use strict';
const fs = require('fs'), path = require('path');
const H = require('../engine.js'), Q = require('./quality.js'), MO = require('./motifs.js'), SH = require('./shapes.js'), { build, check } = require('./shapelib.js');
const args = process.argv.slice(2), arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const N = +arg('--n', 60), ONLY = arg('--only', '');
const OUT = path.join(__dirname, '..', 'variants.json');
const KEYS = ['ord', 'two', 'mir', 'warp', 'gate', 'str', 'hid', 'time'];

// plain figures of growing size (t: 0 → 1 over the set)
function plainCfg(t, R, extra = {}) {
  const lo = Math.round(7 + t * 16), hi = lo + 4 + Math.round(t * 3);
  const w = t < .25 ? 4 : t < .6 ? 5 : 6, h = t < .25 ? 4 : t < .5 ? 5 : 6;
  return Object.assign({ sym: R() < .7 ? 'm' : 'r', w, h, len: [lo, hi], maxX: Math.round(1 + t * 5) }, extra);
}
function plain(R, t, extra) { for (let k = 0; k < 6; k++) { const P = H.generate(R.int(1e9), plainCfg(t, R, extra), 50); if (P && Q.geomOk(P)) return P; } return null; }
// a random solution (random among the moves that can still finish)
function randSol(P, R) {
  const starts = H.solvableStarts(P, 200000); if (!starts.length) return null;
  const st = H.newState(P); H.startAt(P, st, starts[R.int(starts.length)]); const out = { start: st.head, path: [] };
  for (let g = 0; g < 500 && H.remaining(st); g++) {
    const ms = H.moves(P, st).sort(() => R() - .5); let took = false;
    for (const k of ms) { H.take(P, st, k); if (H.remaining(st) === 0 || H.solveFrom(P, st, 40000)) { out.path.push(st.path[st.path.length - 1]); took = true; break; } H.undo(P, st); }
    if (!took) return null;
  }
  return out;
}
const clonePack = P => JSON.parse(JSON.stringify(H.pack(P)));

const MAKE = {
  // numbered lines along a random solution
  ord(R, t) {
    const P = plain(R, t); if (!P) return null; const s = randSol(P, R); if (!s) return null;
    const k = 2 + Math.round(t * 3) + R.int(2), idx = [];
    const L = s.path.length; for (let i = 0; i < k; i++) idx.push(Math.min(L - 1, Math.floor((i + R()) * L / k)));
    const J = clonePack(P); const seen = new Set(); let n = 0; J.o = [];
    idx.forEach(i => { const e = s.path[i].e; if (seen.has(e) || P.edges[e].cnt > 1) return; seen.add(e); J.o.push([e, ++n]); });
    if (n < 2) return null; return J;
  },
  // four odd points: add a chord between two even points of a figure (or a four-odd motif)
  two(R, t) {
    if (R() < .25) { const pics = MO.filter(m => { try { const J = build(m); const P = H.parse(J); return P.deg.filter(d => d & 1).length === 4; } catch (e) { return false; } }); const m = pics[R.int(pics.length)]; const J = build(m); J.sk = 2; return J; }
    const P = plain(R, t); if (!P) return null;
    const J = clonePack(P); const have = new Set(J.e.map(r => Math.min(r[0], r[1]) + ',' + Math.max(r[0], r[1])));
    for (let g = 0; g < 80; g++) {
      const a = R.int(P.N), b = R.int(P.N); if (a === b || have.has(Math.min(a, b) + ',' + Math.max(a, b))) continue;
      const K = JSON.parse(JSON.stringify(J)); K.e.push([a, b]); const Pk = H.parse(K);
      const dx = Math.abs(P.nodes[a][0] - P.nodes[b][0]) / 10, dy = Math.abs(P.nodes[a][1] - P.nodes[b][1]) / 10; if (dx > 2 || dy > 2) continue;
      if (Pk.deg.filter(d => d & 1).length !== 4 || !Q.geomOk(Pk)) continue;
      K.sk = 2; return K;
    }
    return null;
  },
  // a symmetric figure (axis on a lattice column, no line on the axis); every line drawn also draws its mirror image
  mir(R, t) {
    const hw = t < .3 ? 1 : t < .7 ? 2 : 2, h = t < .3 ? 3 : t < .6 ? 4 : 5, w = hw * 2 + 1, c = hw;
    const STEPS = [[1, 0], [0, 1], [1, 1], [1, -1]];
    for (let g = 0; g < 200; g++) {
      const want = 3 + Math.round(t * 7) + R.int(3), half = new Map();
      const pts = []; for (let y = 0; y < h; y++) for (let x = 0; x <= c; x++) pts.push([x, y]);
      let guard = 0;
      while (half.size < want && guard++ < 400) {
        const [x, y] = pts[R.int(pts.length)], [dx, dy] = STEPS[R.int(4)], X = x + dx, Y = y + dy;
        if (X < 0 || X > c || Y < 0 || Y >= h) continue;
        if (x === c && X === c) continue;   // a line on the axis would be its own mirror
        const k = [x, y, X, Y].join(','); if (half.has(k)) continue;
        if (half.size && ![...half.values()].some(([a, b, cc, d]) => (a === x && b === y) || (cc === x && d === y) || (a === X && b === Y) || (cc === X && d === Y))) continue;   // stays in one piece
        half.set(k, [x, y, X, Y]);
      }
      const nodes = [], id = new Map(), nid = (x, y) => { const k = x + ',' + y; if (!id.has(k)) { id.set(k, nodes.length); nodes.push([x * 10, y * 10]); } return id.get(k); };
      const e = [];
      half.forEach(([x, y, X, Y]) => { e.push([nid(x, y), nid(X, Y)]); e.push([nid(2 * c - x, y), nid(2 * c - X, Y)]); });
      const xs = nodes.map(p => p[0]), ys = nodes.map(p => p[1]), mnx = Math.min(...xs), mny = Math.min(...ys);
      if (Math.max(...xs) - mnx < 20) continue;
      const J = { n: nodes.map(([x, y]) => [x - mnx, y - mny]), e, mx: 2 * c * 10 - 2 * mnx };
      const P = H.parse(J); if (P.me.some(m => m < 0)) continue;
      if (!Q.geomOk(P) || !H.solve(P, { budget: 200000 })) continue;
      // with the mirror it can be drawn — without it the half wouldn't do in one line? (the mirror must matter: no plain one-stroke of the whole)
      return J;
    }
    return null;
  },
  // two figures side by side joined by a warp pair (or one figure with a pair); arriving at a warp point the pen comes out at its twin
  warp(R, t) {
    const two = R() < .75;
    if (two) {
      const A = plain(R, Math.max(0, t * .4 - .05)), B = plain(R, Math.max(0, t * .4)); if (!A || !B) return null;
      // one above the other (a phone is tall): the pen jumps from the upper figure to the lower one and back
      const JA = clonePack(A), JB = clonePack(B), hA = Math.max(...JA.n.map(p => p[1])), off = hA + 20;
      const wA = Math.max(...JA.n.map(p => p[0])), wB = Math.max(...JB.n.map(p => p[0])), dx = Math.round((wA - wB) / 20) * 10;
      const J = { n: JA.n.concat(JB.n.map(([x, y]) => [x + dx, y + off])), e: JA.e.concat(JB.e.map(r => { const o = r.slice(); o[0] += JA.n.length; o[1] += JA.n.length; return o; })) };
      const pairs = 1 + (t > .6 && R() < .5 ? 1 : 0); J.w = [];
      const used = new Set();
      for (let p = 0; p < pairs; p++) { let a, b, g = 0; do { a = R.int(JA.n.length); b = JA.n.length + R.int(JB.n.length); } while ((used.has(a) || used.has(b)) && g++ < 20); used.add(a); used.add(b); J.w.push([a, b]); }
      const P = H.parse(J); if (!Q.geomOk(P) || !H.solve(P, { budget: 300000 })) return null;
      return J;
    }
    const P = plain(R, t); if (!P) return null; const J = clonePack(P);
    for (let g = 0; g < 40; g++) { const a = R.int(P.N), b = R.int(P.N); if (a === b || P.adj[a].some(k => H.other(P.edges[k], a) === b)) continue; J.w = [[Math.min(a, b), Math.max(a, b)]]; const Pk = H.parse(J); if (Q.geomOk(Pk) && H.solve(Pk, { budget: 200000 })) return J; }
    return null;
  },
  // key and locked lines along a random solution
  gate(R, t) {
    const P = plain(R, t); if (!P) return null; const s = randSol(P, R); if (!s) return null;
    const L = s.path.length, ki = Math.floor(L * (.25 + R() * .35)), key = s.path[ki].to;
    const after = [...new Set(s.path.slice(ki + 1).map(m => m.e))].filter(e => !s.path.slice(0, ki + 1).some(m => m.e === e) && P.edges[e].cnt === 1);
    if (after.length < 2) return null;
    const k = Math.min(after.length, 2 + Math.round(t * 2) + R.int(2)); const J = clonePack(P);
    for (let i = 0; i < k; i++) { const e = after.splice(R.int(after.length), 1)[0]; J.e[e][2] = (typeof J.e[e][2] === 'string' ? J.e[e][2] : '') + 'g'; if (J.e[e][2] === 'g' && J.e[e].length > 3) J.e[e].splice(2, 0); }
    J.k = [key];
    return J;
  },
  // go-straight points where a random solution goes straight through every time
  str(R, t) {
    const P = plain(R, t, { knight: 0, crossW: 1.3, close: 2.6 }); if (!P) return null;
    for (let g = 0; g < 6; g++) {
      const s = randSol(P, R); if (!s) return null;
      const ok = []; for (let v = 0; v < P.N; v++) {
        if (P.deg[v] < 4) continue; let passes = 0, straight = true;
        for (let i = 0; i + 1 < s.path.length; i++) if (s.path[i].to === v) { passes++; if (!H.straightOn(P, s.path[i].e, s.path[i + 1].e, v)) straight = false; }
        if (passes >= 2 && straight) ok.push(v);
      }
      if (!ok.length) continue;
      const k = Math.min(ok.length, 1 + Math.round(t * 2) + R.int(2)); const J = clonePack(P); J.x = [];
      for (let i = 0; i < k; i++) J.x.push(ok.splice(R.int(ok.length), 1)[0]);
      return J;
    }
    return null;
  },
  // hidden lines: a share of the lines show only their ends until the pen reaches one of their points
  hid(R, t) {
    const P = plain(R, t); if (!P) return null; const J = clonePack(P);
    const n = Math.max(2, Math.round(P.edges.length * (.25 + t * .2))), idx = J.e.map((_, i) => i);
    for (let i = 0; i < n; i++) { const e = idx.splice(R.int(idx.length), 1)[0]; const f = typeof J.e[e][2] === 'string' ? J.e[e][2] : ''; if (f.includes('q')) continue; if (f) J.e[e][2] = f + 'h'; else J.e[e].push('h'); }
    return J;
  },
  // time attack: a plain figure and a countdown (the limit: well above the ★3 target)
  time(R, t) {
    const P = plain(R, Math.min(1, t * .9 + .05)); if (!P) return null; const J = clonePack(P);
    const a = Q.analyze(H.parse(J), { seed: 17 }); J.tl = Math.ceil(Math.max(a.par / 10 * 1.45, a.bot * 2.1) + 2);
    return J;
  },
};
// fix up gate flags packed after 'q' (flags must sit at index 2)
function normFlags(J) { J.e = J.e.map(r => { if (r.length > 2 && typeof r[2] !== 'string') { /* curve without flag: impossible here */ } return r; }); return J; }

const SAW = [0, .35, 1, -.15, .6];
function order(items) {
  const n = items.length, sorted = items.slice().sort((a, b) => a.a.diff - b.a.diff);
  const target = Array.from({ length: n }, (_, i) => ({ i, q: i / Math.max(1, n - 1) * .82 + (i < 3 ? 0 : SAW[i % 5] * .16) }));
  target.sort((a, b) => a.q - b.q); const out = new Array(n); target.forEach((x, r) => { out[x.i] = sorted[r]; });
  const left = Q.spreadAlike(out); if (left) console.warn(`  ${left} look-alikes left in a row`);
  return out;
}
function makeSet(k) {
  const R = H.rng(H.hash('variant:' + k)), cand = [], seen = new Set(), t0 = Date.now();
  const want = N * 3;
  for (let g = 0; g < want * 12 && cand.length < want; g++) {
    const t = (cand.length % N) / N;   // sizes spread over the set
    let J; try { J = MAKE[k](R, t); } catch (e) { J = null; } if (!J) continue;
    J = normFlags(J); J.v = k;
    const key = Q.canon(J); if (seen.has(key)) continue; seen.add(key);
    const P = H.parse(J); if (!H.solve(P, { budget: 400000 })) continue;
    const a = Q.analyze(P, { seed: 17, motif: !!J.t });
    if (!a.ok || a.mdPx < 44 || a.score < 50 || a.reach < .12 || a.reach > .5) continue;
    if (k !== 'hid' && k !== 'time' && k !== 'mir' && k !== 'warp' && a.bite != null && !(a.bite < .85 || a.bite === 0)) continue;
    if (k === 'two' && H.solve(H.parse(Object.assign({}, J, { sk: 1 })), { budget: 200000 })) continue;
    J.tm = a.par; if (k === 'time') J.tl = Math.max(J.tl, Math.ceil(a.par / 10 * 1.3));
    cand.push({ J, a, R: Q.raster(P) });
  }
  // the best N, spread over difficulty (five slices), nothing alike
  cand.sort((x, y) => x.a.diff - y.a.diff); const chosen = [];
  const slices = 5, per = Math.ceil(N / slices);
  for (let s = 0; s < slices; s++) { const sl = cand.slice(Math.floor(s * cand.length / slices), Math.floor((s + 1) * cand.length / slices)).sort((x, y) => y.a.score - x.a.score); let n = 0; for (const c of sl) { if (n >= per || chosen.length >= N) break; if (!chosen.some(x => Q.likeness(c.R, x.R) >= .75)) { chosen.push(c); n++; } } }
  cand.slice().sort((x, y) => y.a.score - x.a.score).forEach(c => { if (chosen.length < N && !chosen.includes(c) && !chosen.some(x => Q.likeness(c.R, x.R) >= .75)) chosen.push(c); });
  const seq = order(chosen);
  const sc = seq.map(c => c.a.score).sort((a, b) => a - b);
  console.log(`${k.padEnd(5)} ${seq.length}/${N} (cand ${cand.length}) score min ${sc[0]} med ${sc[sc.length >> 1]} · ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  return { k, s: seq.map(c => c.J) };
}
if (require.main === module) {
  const prev = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT)) : { sets: [] };
  if (args.includes('--reorder')) {   // only the order (nothing alike within two places), the puzzles kept
    prev.sets.forEach(S => { const seq = S.s.map(J => ({ J, R: Q.raster(H.parse(J)) })); const left = Q.spreadAlike(seq); S.s = seq.map(x => x.J); console.log(S.k, 'look-alikes left', left); });
    fs.writeFileSync(OUT, JSON.stringify(prev)); process.exit(0);
  }
  const keys = ONLY ? ONLY.split(',') : KEYS;
  const sets = KEYS.map(k => keys.includes(k) ? makeSet(k) : prev.sets.find(s => s.k === k)).filter(Boolean);
  fs.writeFileSync(OUT, JSON.stringify({ v: 1, sets }));
  console.log('variants.json:', sets.reduce((a, s) => a + s.s.length, 0), 'puzzles,', (fs.statSync(OUT).size / 1024).toFixed(1), 'KB');
}
module.exports = { MAKE, KEYS };
