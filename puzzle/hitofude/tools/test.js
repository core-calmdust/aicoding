#!/usr/bin/env node
/* ひとふでライン — tests of the engine, the stages and the daily generator.  node hitofude/tools/test.js [--days 400]
   1. rules: one-way, double, colour dips, undo, the solver and the hint on small hand-checked cases
   2. stages.json: every stage solvable, at most two odd points, no line over a point, no two lines at a point closer than 20°,
      no duplicates; difficulty: D rises inside each block of levels with the same rules, a new rule may start easier
      (not below 55 % of the median before); hand-made figures present
   3. daily: every day of --days for the three tiers is built (deterministic: built twice, the same), within its band,
      easy < normal < hard on average, under 200 ms each (node; the page also builds them while idle)
   4. hints from random half-drawn positions: following the hint always leads to a finished figure */
const H = require('../engine.js'), S = require('../stages.json'), SH = require('./shapes.js'), { build, check } = require('./shapelib.js');
const args = process.argv.slice(2), DAYS = +(args[args.indexOf('--days') + 1] || 0) || 400;
let fail = 0, pass = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };
const t0 = Date.now();

// ---- 1. rules
{
  const P = H.parse({ n: [[0, 0], [10, 0], [20, 0]], e: [[0, 1, '>'], [1, 2]] }), st = H.newState(P);
  H.startAt(P, st, 1); ok(!H.canTake(P, st, 0, 1), 'one-way: not against the arrow');
  H.startAt(P, st, 0); ok(H.canTake(P, st, 0, 0), 'one-way: along the arrow');
  const D = H.parse({ n: [[0, 0], [10, 0], [5, 9]], e: [[0, 1, '2'], [1, 2], [2, 0]] }), s2 = H.newState(D); H.startAt(D, s2, 0);
  H.take(D, s2, 0); H.take(D, s2, 0); ok(!H.canTake(D, s2, 0, 0), 'double: only twice');
  ok(D.total === 4 && H.solve(D) && H.solve(D).path.length === 4, 'double: solved with 4 passes');
  const C = H.parse({ n: [[0, 0], [10, 0], [10, 10], [0, 10]], e: [[0, 1], [1, 2], [2, 3, 'r'], [3, 0]], p: [[1, 1]] }), s3 = H.newState(C);
  H.startAt(C, s3, 3); ok(!H.canTake(C, s3, 2, 3), 'colour: a coloured line needs its ink'); H.take(C, s3, 3); H.take(C, s3, 0); ok(s3.ink === 1, 'colour: dipped at the pot'); H.take(C, s3, 1); ok(H.canTake(C, s3, 2, 2), 'colour: then the coloured line');
  H.undo(C, s3); H.undo(C, s3); ok(s3.ink === 0 && s3.head === 0, 'undo restores ink and pen');
  const X = H.parse({ n: [[0, 0], [10, 0], [0, 10], [10, 10]], e: [[0, 1], [0, 2], [1, 3], [2, 3], [0, 3], [1, 2]] });   // K4: four odd points
  ok(!H.solve(X), 'K4 (four odd points) has no one-stroke solution');
  SH.forEach(s => { const e = check(build(s)); ok(!e.length, 'shape ' + s.k + ': ' + e.join('; ')); });
  // variant rules (変わり種, 2026-12-02)
  { const O = H.parse({ n: [[0, 0], [10, 0], [10, 10], [0, 10]], e: [[0, 1], [1, 2], [2, 3], [3, 0]], o: [[2, 1], [0, 2]] }), s = H.newState(O); H.startAt(O, s, 0);
    ok(!H.canTake(O, s, 0, 0), 'numbered: ② not before ①'); H.take(O, s, 3); H.take(O, s, 2); ok(s.ord === 1, 'numbered: ① counted'); H.take(O, s, 1); ok(H.canTake(O, s, 0, 1), 'numbered: then ②'); H.undo(O, s); H.undo(O, s); ok(s.ord === 0, 'numbered: undo'); }
  { const K = H.parse({ n: [[0, 0], [10, 0], [0, 10], [10, 10]], e: [[0, 1], [0, 2], [1, 3], [2, 3], [0, 3], [1, 2]], sk: 2 }); const r = H.solve(K); ok(r && r.path.filter(m => m.lift != null).length === 1, 'two strokes: K4 in two'); const s = H.newState(K); H.startAt(K, s, 0); ok(!H.canLift(K, s, 1), 'two strokes: no lift before a line'); H.take(K, s, 0); ok(H.canLift(K, s, 2), 'two strokes: lift after a line'); H.lift(K, s, 2); ok(!H.canLift(K, s, 3), 'two strokes: only two'); H.undo(K, s); ok(s.head === 1 && !s.lifts.length, 'two strokes: undo the lift'); }
  { const M = H.parse({ n: [[0, 0], [10, 10], [0, 20], [20, 0], [20, 20]], e: [[0, 1], [1, 2], [2, 0], [3, 1], [1, 4], [4, 3]], mx: 20 }); ok(M.me.every(m => m >= 0), 'mirror: every line has its image'); const s = H.newState(M); H.startAt(M, s, 0); H.take(M, s, 0); ok(H.remaining(s) === 4, 'mirror: a move draws two lines'); ok(!!H.solve(M), 'mirror: solved'); }
  { const Wp = H.parse({ n: [[0, 0], [10, 0], [5, 10], [30, 0], [40, 0], [35, 10]], e: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3]], w: [[1, 3]] }); const s = H.newState(Wp); H.startAt(Wp, s, 0); H.take(Wp, s, 0); ok(s.head === 3, 'warp: out at the twin'); H.undo(Wp, s); ok(s.head === 0, 'warp: undo'); ok(!!H.solve(Wp), 'warp: two figures solved'); ok(!H.solve(H.parse({ n: Wp.nodes, e: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3]] })), 'warp: not without it'); }
  { const Gt = H.parse({ n: [[0, 0], [10, 0], [10, 10], [0, 10]], e: [[0, 1, 'g'], [1, 2], [2, 3], [3, 0]], k: [2] }); const s = H.newState(Gt); H.startAt(Gt, s, 0); ok(!H.canTake(Gt, s, 0, 0), 'lock: closed before the key'); H.take(Gt, s, 3); H.take(Gt, s, 2); ok(s.key === 1, 'lock: key'); H.take(Gt, s, 1); ok(H.canTake(Gt, s, 0, 1), 'lock: open after'); }
  { const X2 = H.parse({ n: [[10, 10], [0, 10], [20, 10], [10, 0], [10, 20]], e: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 3], [2, 4]], x: [0] }); const s = H.newState(X2); H.startAt(X2, s, 1); H.take(X2, s, 0); ok(H.canTake(X2, s, 1, 0) && !H.canTake(X2, s, 2, 0) && !H.canTake(X2, s, 3, 0), 'go straight: only straight on'); ok(!!H.solve(X2), 'go straight: solved'); }
}
// ---- 2. stages
const tooClose = (P) => { for (let v = 0; v < P.N; v++) { const ks = P.adj[v]; for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) { const t = k => { const E = P.edges[k], o = E.a === v ? E.b : E.a, T = E.q || P.nodes[o]; return [T[0] - P.nodes[v][0], T[1] - P.nodes[v][1]]; }; const a = t(ks[i]), b = t(ks[j]); const ang = Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / Math.hypot(...a) / Math.hypot(...b)))) * 180 / Math.PI; if (ang < 20) return true; } } return false; };
const over = P => P.edges.some((E, k) => { if (E.q) return false; const A = P.nodes[E.a], B = P.nodes[E.b], L = Math.hypot(B[0] - A[0], B[1] - A[1]); return P.nodes.some((Q, v) => { if (v === E.a || v === E.b) return false; const t = ((Q[0] - A[0]) * (B[0] - A[0]) + (Q[1] - A[1]) * (B[1] - A[1])) / L / L; if (t <= 0 || t >= 1) return false; return Math.abs((B[0] - A[0]) * (Q[1] - A[1]) - (B[1] - A[1]) * (Q[0] - A[0])) / L < L * .08 + .5 && Math.abs((B[0] - A[0]) * (Q[1] - A[1]) - (B[1] - A[1]) * (Q[0] - A[0])) / L < 4; }); });
const grazeFree = P => { let md = Infinity; for (let i = 0; i < P.N; i++) for (let j = i + 1; j < P.N; j++) md = Math.min(md, Math.hypot(P.nodes[i][0] - P.nodes[j][0], P.nodes[i][1] - P.nodes[j][1]));
  return P.edges.every(E => { if (E.q) return true; const A = P.nodes[E.a], B = P.nodes[E.b], L = Math.hypot(B[0] - A[0], B[1] - A[1]); return P.nodes.every((Q, v) => { if (v === E.a || v === E.b) return true; const t = ((Q[0] - A[0]) * (B[0] - A[0]) + (Q[1] - A[1]) * (B[1] - A[1])) / L / L; if (t <= 0 || t >= 1) return true; return Math.abs((B[0] - A[0]) * (Q[1] - A[1]) - (B[1] - A[1]) * (Q[0] - A[0])) / L >= md * .5; }); }); };
{
  ok(S.levels.length === 24 && S.levels.every(L => L.s.length === 50), '24 levels × 50 stages');
  ok(S.levels.every(L => L.s.every(J => J.tm > 0)), 'every stage has a ★3 target time');
  const seen = new Set(); let n = 0, hand = 0;
  const med = S.levels.map((L, li) => {
    L.s.forEach((J, si) => {
      n++; if (J.t) hand++;
      const P = H.parse(J), id = `${li + 1}-${si + 1}`;
      ok(P.deg.filter(d => d & 1).length <= 2, id + ': odd points');
      ok(!!H.solve(P, { budget: 300000 }), id + ': solvable');
      ok(!over(P), id + ': a line runs over a point');
      ok(!tooClose(P), id + ': two lines closer than 20° at a point');
      ok(grazeFree(P), id + ': a line passes closer than half the point spacing to a point (reads as running through it; the finger would snap to it)');
      const k = JSON.stringify(J.n) + JSON.stringify(J.e); ok(!seen.has(k) || J.t, id + ': duplicate'); seen.add(k);
      const rules = (P.rules.oneway ? 'o' : '') + (P.rules.dbl ? 'd' : '') + (P.rules.col ? 'c' : '');
      ok(L.r === 'p' ? rules === '' : rules.length > 0, id + ': rules of the level');
    });
    const D = L.s.map(J => J.d).sort((a, b) => a - b); return D[D.length >> 1];
  });
  ok(hand >= 40, 'hand-made figures in the stages: ' + hand);
  // a small phone (360×740): the closest two points of every stage at least 44 px apart (a fingertip can tell them apart)
  { const W = 344, Hh = 740 - 64 - 34 - 74 - 12, pad = Math.max(24, Math.min(64, Math.min(W, Hh) * .085)); let worst = [1e9];
    S.levels.forEach((L, l) => L.s.forEach((J, s) => { const P = H.parse(J), xs = P.nodes.map(p => p[0]), ys = P.nodes.map(p => p[1]), fw = Math.max(...xs) - Math.min(...xs) || 1, fh = Math.max(...ys) - Math.min(...ys) || 1; let md = 1e9; for (let i = 0; i < P.N; i++) for (let j = i + 1; j < P.N; j++) md = Math.min(md, Math.hypot(P.nodes[i][0] - P.nodes[j][0], P.nodes[i][1] - P.nodes[j][1])); let sc = Math.min((W - 2 * pad) / fw, (Hh - 2 * pad) / fh); if (md * sc > Math.min(W, Hh) * .36) sc = Math.min(W, Hh) * .36 / md; if (md * sc < worst[0]) worst = [md * sc, l + 1, s + 1]; }));
    ok(worst[0] >= 44, `closest points on a 360×740 phone: ${worst[0].toFixed(0)} px (LEVEL ${worst[1]}-${worst[2]})`); console.log(`  closest points on 360×740: ${worst[0].toFixed(0)} px at ${worst[1]}-${worst[2]}`); }
  // blocks of the same rule: medians rise; the first level of a new rule ≥ 55 % of the median before
  const stepFail = [];
  for (let i = 1; i < med.length; i++) {
    const same = S.levels[i].r === S.levels[i - 1].r;
    if (same && med[i] <= med[i - 1]) stepFail.push(`LEVEL ${i + 1} median ${med[i]} ≤ ${med[i - 1]}`);
    if (!same && med[i] < med[i - 1] * .55) stepFail.push(`LEVEL ${i + 1} new rule too easy: ${med[i]} < 55% of ${med[i - 1]}`);
  }
  ok(!stepFail.length, 'difficulty steps: ' + stepFail.join('; '));
  ok(med[23] > med[0] * 8, 'the last level much harder than the first');
  console.log('  stages:', n, '· hand-made', hand, '· level medians', med.map(x => x.toFixed(1)).join(' '));
}
// ---- 3. daily
{
  const d0 = new Date(2026, 11, 1), avg = { e: 0, m: 0, h: 0 }, worst = { e: 0, m: 0, h: 0 }; let made = 0, same = 0;
  for (let i = 0; i < DAYS; i++) {
    const d = new Date(d0); d.setDate(d.getDate() + i); const p = n => String(n).padStart(2, '0'), ds = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    for (const k of ['e', 'm', 'h']) {
      const t = Date.now(), P = H.daily(ds, k), dt = Date.now() - t;
      if (!P) { ok(false, `daily ${ds} ${k}: not built`); continue; }
      made++; worst[k] = Math.max(worst[k], dt); avg[k] += P.M.D / DAYS;
      const B = H.DAILY[k].D; ok(P.M.D >= B[0] && P.M.D <= B[1], `daily ${ds} ${k}: D ${P.M.D} outside ${B}`);
      if (i % 25 === 0) { const Q = H.daily(ds, k); if (JSON.stringify(H.pack(Q)) === JSON.stringify(H.pack(P))) same++; else ok(false, `daily ${ds} ${k}: not deterministic`); }
    }
  }
  ok(avg.e < avg.m && avg.m < avg.h, `daily tiers in order: ${avg.e.toFixed(1)} < ${avg.m.toFixed(1)} < ${avg.h.toFixed(1)}`);
  ok(Math.max(worst.e, worst.m, worst.h) < 200, `daily build time worst ${JSON.stringify(worst)} ms`);
  console.log(`  daily: ${made} built over ${DAYS} days · D avg e ${avg.e.toFixed(1)} m ${avg.m.toFixed(1)} h ${avg.h.toFixed(1)} · worst ms ${JSON.stringify(worst)} · deterministic ${same}`);
}
// ---- 5. the ink's colour themes (board.js PALETTES, 2026-12-02): every theme on every board — the whole line is one colour that
//    glides through the theme's 4 colours with the progress. The 4 colours clearly differ (OKLab ΔE ≥ 0.1), the line stays visible
//    all along the glide and the clear's run round the theme (light boards: the darker edge ≥ 4.5:1 against the board; night: the ink
//    ≥ 4.5:1), the glide never passes through grey (OKLCH chroma ≥ 0.07) and has no jumps (neighbouring samples ΔE ≤ 0.08), two
//    stages in a row never share a theme, the three daily puzzles have three themes
{
  global.window = global.window || {}; window.HitofudeEngine = H; global.performance = global.performance || { now: () => 0 };
  require('../board.js'); const B = window.HitoBoard;
  const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
  const lum = c => .2126 * lin(c[0]) + .7152 * lin(c[1]) + .0722 * lin(c[2]);
  const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const lab = c => { const [r, g, b] = c.map(lin), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s2 = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    return [.2104542553 * l + .793617785 * m - .0040720468 * s2, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s2, .0259040371 * l + .7827717662 * m - .808675766 * s2]; };
  const dE = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const minC = {}; let minD = 9, minChroma = 9, maxStep = 0;
  for (const th in B.THEMES) { const T = B.THEMES[th], bg = hex(T.bg); minC[th] = 99;
    for (let k = 0; k < B.PALETTES.length; k++) { const L = B.journey(th, k), O = B.loop(th, k), S4 = B.stops(th, k).map(lab);
      L.concat(O).forEach(c => { minC[th] = Math.min(minC[th], T.dark ? cr(c, bg) : cr(B.edgeOf(c), bg)); });
      let dmin = 9; for (let i = 1; i < 4; i++) dmin = Math.min(dmin, dE(S4[i], S4[i - 1]));
      ok(dmin >= .1, `theme ${B.PALETTES[k].k} on ${th}: the four colours clearly differ (ΔE ${dmin.toFixed(3)})`);
      minD = Math.min(minD, dmin);
      let cmin = 9, step = 0; [L, O].forEach(J => J.forEach((c, i) => { const q = lab(c); cmin = Math.min(cmin, Math.hypot(q[1], q[2])); if (i) step = Math.max(step, dE(q, lab(J[i - 1]))); }));
      ok(cmin >= .07, `theme ${B.PALETTES[k].k} on ${th}: the glide never turns grey (chroma ≥ ${cmin.toFixed(3)})`);
      ok(step <= .08, `theme ${B.PALETTES[k].k} on ${th}: the glide is smooth (largest step ΔE ${step.toFixed(3)})`);
      minChroma = Math.min(minChroma, cmin); maxStep = Math.max(maxStep, step);
      // the first and the last sample are the theme's first and last colour
      ok(dE(lab(L[0]), S4[0]) < .005 && dE(lab(L[64]), S4[3]) < .005, `theme ${B.PALETTES[k].k} on ${th}: starts and ends on the theme's colours`);
    }
    ok(minC[th] >= 4.5, `colour themes on ${th}: line ≥ 4.5:1 against the board (${minC[th].toFixed(2)})`);
  }
  // the neon scenes (2026-12-02): every colour of every theme glows clearly on every scene's dark glass, the unlit tubes and the
  // points stay readable, and the scene turns every ten stages through all of them
  const minS = {}; for (const sc in B.SCENES) { const T = B.SCENES[sc], bg = hex(T.bg); minS[sc] = 99;
    for (let k = 0; k < B.PALETTES.length; k++) B.journey(sc, k, true).concat(B.loop(sc, k, true)).forEach(c => { minS[sc] = Math.min(minS[sc], cr(c, bg)); });
    ok(T.dark && minS[sc] >= 4.5, `neon scene ${sc}: every ink ≥ 4.5:1 against the glass (${minS[sc].toFixed(2)})`);
    ok(cr(hex(T.line).map(v => v + (255 - v) * .22), bg) >= 1.8, `neon scene ${sc}: the unlit tubes show`);
    ok(cr(hex(T.arrow).map(v => v + (255 - v) * .3), bg) >= 3, `neon scene ${sc}: the arrows on the unlit tubes read`);
    ok(cr(hex(T.pot1), bg) >= 4.5 && cr(hex(T.pot2), bg) >= 4.5, `neon scene ${sc}: the colour-change dots read`); }
  const scs = []; for (let g = 0; g < 1680; g++) scs.push(B.sceneOf(g));
  ok(scs.every((x, g) => x === scs[g - g % 10]) && new Set(scs).size === Object.keys(B.SCENES).length && scs.every((x, g) => g < 10 || x !== scs[g - 10]), 'the scene stays for ten stages, then turns, through every scene');
  console.log('  neon scenes: ' + Object.entries(minS).map(([k, v]) => k + ' ' + v.toFixed(2)).join(' · '));
  let same = 0; for (let g = 1; g < 1680; g++) if (B.palOfStage(g) === B.palOfStage(g - 1)) same++;
  ok(same === 0, 'two stages in a row never share a colour theme');
  const used = new Set(); for (let g = 0; g < 1680; g++) used.add(B.palOfStage(g)); ok(used.size === B.PALETTES.length, 'every colour theme is used by the stages');
  let dd = 0; for (let k = 0; k < 60; k++) { const d = '2026-12-' + String(1 + k % 28).padStart(2, '0') + k; const a = ['e', 'm', 'h'].map(t => B.palOfDaily(d, t)); if (new Set(a).size === 3) dd++; } ok(dd === 60, 'the three daily puzzles have three colour themes');
  console.log('  colour themes: ' + B.PALETTES.length + ' · line contrast ' + Object.entries(minC).map(([k, v]) => k + ' ' + v.toFixed(2)).join(' · ') + ' · nearest two colours ΔE ' + minD.toFixed(3) + ' · glide chroma ≥ ' + minChroma.toFixed(3) + ' · largest step ΔE ' + maxStep.toFixed(3));
}
// ---- 6. 変わり種: every puzzle of variants.json is solved by the search with its rule; the tutorials' boards too
{
  const fs = require('fs'), pth = require('path'), VF = pth.join(__dirname, '..', 'variants.json');
  if (fs.existsSync(VF)) { const V = JSON.parse(fs.readFileSync(VF)); let n = 0;
    ok(V.sets.length === 8 && V.sets.every(S => S.s.length === 60), '8 variant sets × 60');
    V.sets.forEach(S => S.s.forEach((J, i) => { n++; const P = H.parse(J); ok(!!H.solve(P, { budget: 400000 }), `variant ${S.k}-${i + 1}: solvable`); ok(J.tm > 0, `variant ${S.k}-${i + 1}: target time`); if (S.k === 'two') ok(!H.solve(H.parse(Object.assign({}, J, { sk: 1 })), { budget: 300000 }), `variant ${S.k}-${i + 1}: not in one stroke`); }));
    console.log('  variants:', n); }
  const app = fs.readFileSync(pth.join(__dirname, '..', 'app.js'), 'utf8'), m = app.match(/const VTUT = (\{[\s\S]*?\n\});/);
  ok(!!m, 'the tutorials (VTUT) found'); if (m) { const VT = eval('(' + m[1] + ')'); for (const k in VT) ok(!!H.solve(H.parse(VT[k])), 'tutorial ' + k + ': solvable'); }
}
// ---- 4. hints from half-drawn positions
{
  const R = H.rng(99); let tried = 0, good = 0;
  for (let i = 0; i < 120; i++) {
    const L = S.levels[R.int(24)], J = L.s[R.int(L.s.length)], P = H.parse(J), st = H.newState(P);
    H.startAt(P, st, R.int(P.N));
    const k = R.int(Math.max(1, P.total)); for (let j = 0; j < k; j++) { const ms = H.moves(P, st); if (!ms.length) break; H.take(P, st, ms[R.int(ms.length)]); }
    // follow hints to the end (as a player would: undo what the hint says, then its line)
    let guard = 0, okRun = true;
    while (!H.done(st) && guard++ < 400) {
      const h = H.hint(P, st); if (!h) { okRun = false; break; }
      if (h.restart) { const s0 = H.newState(P); Object.assign(st, s0); H.startAt(P, st, h.start); }
      else { for (let b = 0; b < h.back; b++) H.undo(P, st); if (st.head < 0) H.startAt(P, st, h.start); }
      if (!h.next) break; if (!H.canTake(P, st, h.next.e, st.head)) { okRun = false; break; } H.take(P, st, h.next.e);
    }
    tried++; if (okRun && H.done(st)) good++;
  }
  ok(good === tried, `hints lead to the end: ${good}/${tried}`);
}
// 今日の問題の変わり種 (2026-12-11): every figure of daily-var.json is drawable with its rule, every rule of the plan has its pool, and
// the next year's rule days all find a figure
{ const DV = require('../../../shared/dailyvar.js'), V = require('../daily-var.json'); let n = 0;
  ['m', 'h'].forEach(k => Object.keys(V[k]).forEach(r => V[k][r].forEach(J => { const P = H.parse(J); ok(J.v === r && P.vr === r && !!H.solve(P, { budget: 400000 }) && J.tm > 0, 'daily-var ' + k + ' ' + r + ' #' + n); n++; })));
  let days = 0; ['m', 'h'].forEach(k => DV.days('hitofude', '2026-12-12', '2027-12-31', k, H.DVAR_PLAN).forEach(x => { days++; ok(V[k][x.r] && V[k][x.r].length, 'daily-var pool ' + k + ' ' + x.r); }));
  console.log(`daily variants: ${n} figures, ${days} rule days`); }
console.log(`${fail ? 'FAIL' : 'OK'}: ${pass} passed, ${fail} failed (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
process.exit(fail ? 1 : 0);
