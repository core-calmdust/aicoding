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
}
// ---- 2. stages
const tooClose = (P) => { for (let v = 0; v < P.N; v++) { const ks = P.adj[v]; for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) { const t = k => { const E = P.edges[k], o = E.a === v ? E.b : E.a, T = E.q || P.nodes[o]; return [T[0] - P.nodes[v][0], T[1] - P.nodes[v][1]]; }; const a = t(ks[i]), b = t(ks[j]); const ang = Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / Math.hypot(...a) / Math.hypot(...b)))) * 180 / Math.PI; if (ang < 20) return true; } } return false; };
const over = P => P.edges.some((E, k) => { if (E.q) return false; const A = P.nodes[E.a], B = P.nodes[E.b], L = Math.hypot(B[0] - A[0], B[1] - A[1]); return P.nodes.some((Q, v) => { if (v === E.a || v === E.b) return false; const t = ((Q[0] - A[0]) * (B[0] - A[0]) + (Q[1] - A[1]) * (B[1] - A[1])) / L / L; if (t <= 0 || t >= 1) return false; return Math.abs((B[0] - A[0]) * (Q[1] - A[1]) - (B[1] - A[1]) * (Q[0] - A[0])) / L < L * .08 + .5 && Math.abs((B[0] - A[0]) * (Q[1] - A[1]) - (B[1] - A[1]) * (Q[0] - A[0])) / L < 4; }); });
const grazeFree = P => { let md = Infinity; for (let i = 0; i < P.N; i++) for (let j = i + 1; j < P.N; j++) md = Math.min(md, Math.hypot(P.nodes[i][0] - P.nodes[j][0], P.nodes[i][1] - P.nodes[j][1]));
  return P.edges.every(E => { if (E.q) return true; const A = P.nodes[E.a], B = P.nodes[E.b], L = Math.hypot(B[0] - A[0], B[1] - A[1]); return P.nodes.every((Q, v) => { if (v === E.a || v === E.b) return true; const t = ((Q[0] - A[0]) * (B[0] - A[0]) + (Q[1] - A[1]) * (B[1] - A[1])) / L / L; if (t <= 0 || t >= 1) return true; return Math.abs((B[0] - A[0]) * (Q[1] - A[1]) - (B[1] - A[1]) * (Q[0] - A[0])) / L >= md * .5; }); }); };
{
  ok(S.levels.length === 24 && S.levels.every(L => L.s.length === 20), '24 levels × 20 stages');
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
// ---- 5. the ink's journey (board.js JOURNEY): for every theme and level — lightness falls from the first line to the last (the
//    progress reads without hue), light themes keep ≥3:1 against the board, night ≥4.5:1, neighbouring samples change smoothly,
//    and the journey never comes close to the theme's two colour-change inks, also as seen with deuteranopia / protanopia
{
  global.window = global.window || {}; window.HitofudeEngine = H; global.performance = global.performance || { now: () => 0 };
  require('../board.js'); const B = window.HitoBoard;
  const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
  const lum = c => .2126 * lin(c[0]) + .7152 * lin(c[1]) + .0722 * lin(c[2]);
  const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const lab = c => { const [r, g, b] = c.map(lin), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; };
  const dE = (a, b) => { const x = lab(a), y = lab(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
  // Machado et al. 2009, severity 1.0 (in linear RGB)
  const CVD = { deut: [[.367322, .860646, -.227968], [.280085, .672501, .047413], [-.01182, .04294, .968881]], prot: [[.152286, 1.052583, -.204868], [.114503, .786281, .099216], [-.003882, -.048116, 1.051998]] };
  const sim = (c, M) => { const l = c.map(lin), o = M.map(r => r[0] * l[0] + r[1] * l[1] + r[2] * l[2]); return o.map(v => { v = Math.max(0, Math.min(1, v)); return 255 * (v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - .055); }); };
  let minC = {}, minPot = 9, cvdW = 9;
  for (const th in B.THEMES) { const T = B.THEMES[th], bg = hex(T.bg); minC[th] = 99;
    for (let lv = -1; lv < 24; lv++) { const L = B.journey(th, lv);
      let mono = true, smooth = true; for (let i = 1; i < L.length; i++) { if (lab(L[i])[0] > lab(L[i - 1])[0] + 1e-4) mono = false; if (dE(L[i], L[i - 1]) > .03) smooth = false; }
      ok(mono, `journey ${th} lv${lv}: lightness falls all the way`); ok(smooth, `journey ${th} lv${lv}: no jumps`);
      ok(lab(L[0])[0] - lab(L[64])[0] > (T.dark ? .07 : .17), `journey ${th} lv${lv}: first and last differ in lightness`);
      L.forEach(c => { minC[th] = Math.min(minC[th], cr(c, bg)); });
      // in full colour the journey keeps well away from both colour-change inks. With colour-vision differences red/green and
      // blue/violet can meet whatever the palette, so colour is not what tells them apart: lines still to draw in a colour ink are
      // dashed (● dots / ◆ long dashes), drawn colour ink carries its glyph along the line (board.js), the pots their ● / ◆.
      // The nearest simulated distance is printed for the record.
      for (const pot of [T.pot1, T.pot2]) {
        const old = []; for (let i = 0; i <= 16; i++) old.push([0, 1, 2].map(k => hex(T.ink0)[k] + (hex(T.ink1)[k] - hex(T.ink0)[k]) * i / 16));
        for (const M of [null, CVD.deut, CVD.prot]) { const d0 = M ? Math.min(...old.map(c => dE(sim(c, M), sim(hex(pot), M)))) : 0, d = Math.min(...L.map(c => M ? dE(sim(c, M), sim(hex(pot), M)) : dE(c, hex(pot))));
          if (!M) { minPot = Math.min(minPot, d); ok(d > .1, `journey ${th} lv${lv}: away from ${pot} (${d.toFixed(3)})`); }
          else cvdW = Math.min(cvdW, d); } }
    }
    ok(minC[th] >= (T.dark ? 4.5 : 3), `journey ${th}: contrast with the board ${minC[th].toFixed(2)}`);
  }
  console.log('  journey: contrast ' + Object.entries(minC).map(([k, v]) => k + ' ' + v.toFixed(2)).join(' · ') + ' · nearest colour-change ink ΔE ' + minPot.toFixed(3) + ' (deutan/protan sim ' + cvdW.toFixed(3) + ', told apart by glyphs)');
}
// ---- 4. hints from half-drawn positions
{
  const R = H.rng(99); let tried = 0, good = 0;
  for (let i = 0; i < 120; i++) {
    const L = S.levels[R.int(24)], J = L.s[R.int(20)], P = H.parse(J), st = H.newState(P);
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
console.log(`${fail ? 'FAIL' : 'OK'}: ${pass} passed, ${fail} failed (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
process.exit(fail ? 1 : 0);
