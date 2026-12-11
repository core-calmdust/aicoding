#!/usr/bin/env node
/* ひとふでライン — the quality gate of every puzzle (claude/hitofude-puzzle-quality.md).
   node tools/hitofude-quality-check.js [--sample N] [--json out.json] [--only stages|variants]
   For every stage (puzzle/hitofude/stages.json) and every variant puzzle (puzzle/hitofude/variants.json):
     must  · solvable under all its rules — searched (the parity rule alone is not trusted); for plain stages also the Euler
             condition (connected, 0 or 2 odd points); a variant's rule must matter (its bite) or make the figure drawable
           · geometry the eye and the finger need (no line over a point, angles ≥ 20°, nothing grazing a point, no line twice,
             two closest points ≥ 44 px on a 360×740 phone)
           · quality score ≥ the floor of its level (LEVEL 1: 30, LEVEL 2: 40, others and variants: 50)
           · a ★3 target time that the bot (shortest tracing + the base thinking at every fork) makes, that at least half of a
             simulated population's clean first runs make (a focused player's pace, 2026-12-02), and a population in which at
             least 15% of first tries end with no dead end
           · no duplicates (the same figure anywhere), nothing alike (likeness ≥ 0.5 on a 24×24 picture of the lines, up to turning and mirroring) within two stages of each other
     curve · inside a level the difficulty rises overall (rank correlation ≥ 0.5) and is not monotonic (dips ≥ 4)
   Prints a table per level (score, difficulty, target times, reach) and exits 1 on any failure. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', require('./gamedirs.js').dirOf('hitofude'));
const H = require(path.join(ROOT, 'engine.js')), Q = require(path.join(ROOT, 'tools', 'quality.js'));
const args = process.argv.slice(2), arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const SAMPLE = +arg('--sample', 0), ONLY = arg('--only', ''), OUT = arg('--json', '');
let fail = 0, pass = 0; const errs = [];
const ok = (c, m) => { if (c) pass++; else { fail++; if (errs.length < 80) errs.push(m); } };
const spearman = xs => { const n = xs.length, r = xs.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0]).map((p, k) => [p[1], k]).sort((a, b) => a[0] - b[0]).map(p => p[1]); let d = 0; for (let i = 0; i < n; i++) d += (r[i] - i) ** 2; return 1 - 6 * d / (n * (n * n - 1)); };
const report = { levels: [], variants: [] };

function checkSet(name, list, floor, opt = {}) {
  const res = [], R = [];
  list.forEach((J, i) => {
    if (SAMPLE && i % SAMPLE) { res.push(null); R.push(null); return; }
    const P = H.parse(J), id = `${name}-${i + 1}`;
    const a = Q.analyze(P, { motif: !!J.t, seed: 17 });
    ok(a.ok, id + ': not solvable');
    if (!P.rules.vx) { const odd = P.deg.filter(d => d & 1).length; ok(odd === 0 || odd === 2, id + ': odd points ' + odd); }
    if (P.rules.two) ok(!H.solve(Object.assign(H.parse(Object.assign({}, J, { sk: 1 })), {}), { budget: 300000 }), id + ': two strokes, but one is enough');
    ok(Q.geomOk(P, !!J.t), id + ': geometry (a line over / grazing a point, an angle under 20°, a line twice)');
    ok(a.mdPx >= 44, id + ': closest points ' + a.mdPx + ' px on a phone');
    ok(a.score >= floor, id + ': quality ' + a.score + ' < ' + floor);
    if (opt.bite && a.bite != null) ok(a.bite < .85 || a.bite === 0, id + ': the rule hardly matters (bite ' + a.bite.toFixed(2) + ')');
    if (!opt.noPar) { ok(J.tm > 0, id + ': no target time'); ok(a.bot * 10 <= J.tm + 1e-6, id + `: the bot misses the target (${a.bot.toFixed(1)} s > ${J.tm / 10} s)`); ok(Math.abs(a.par - J.tm) <= 10 || a.par >= J.tm, id + `: stored target ${J.tm / 10} s ≠ model ${a.par / 10} s`); ok(a.pClean >= .15, id + ': first tries without a dead end ' + a.pClean); ok(a.inClean >= .5, id + ': clean runs within the target ' + a.inClean); }
    res.push(a); R.push(Q.raster(P));
  });
  // duplicates and look-alikes in a row
  for (let i = 0; i < list.length; i++) { if (!R[i]) continue; for (let b = 1; b <= 2; b++) { const j = i - b; if (j < 0 || !R[j]) continue; ok(Q.likeness(R[i], R[j]) < .5, `${name}-${i + 1}: alike to ${name}-${j + 1}`); } }
  // the curve
  const D = res.map(a => a && a.diff).filter(x => x != null), out = res.filter(Boolean);
  if (!SAMPLE && D.length >= 10 && !opt.noCurve) { const rho = spearman(D); let dips = 0; for (let i = 1; i < D.length; i++) if (D[i] < D[i - 1]) dips++; ok(rho >= .5, `${name}: difficulty doesn't rise (ρ ${rho.toFixed(2)})`); ok(dips >= 4, `${name}: difficulty rises without a dip (${dips})`); out.rho = rho; out.dips = dips; }
  return out;
}
const pct = (xs, p) => { const s = xs.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const canonAll = new Map();
function dupCheck(J, id) { const k = Q.canon(Object.assign({}, J, { tm: 0 })); if (canonAll.has(k)) ok(false, id + ': the same figure as ' + canonAll.get(k)); else canonAll.set(k, id); }

const t0 = Date.now();
console.log('LEVEL  rule  n   score min/med  diff ρ  dips  target s min/med/max   bot≤target  reach (first-try ★3)');
if (ONLY !== 'variants') {
  const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'stages.json')));
  S.levels.forEach((L, li) => {
    L.s.forEach((J, si) => dupCheck(J, `${li + 1}-${si + 1}`));
    const floor = li === 0 ? 30 : li === 1 ? 40 : 50;
    const res = checkSet('LEVEL ' + (li + 1), L.s, floor);
    const sc = res.map(a => a.score), tm = L.s.map(J => J.tm / 10), reach = res.map(a => a.reach), botOk = res.filter((a, i) => a.bot * 10 <= (L.s[SAMPLE ? i * SAMPLE : i] || {}).tm).length;
    const row = { level: li + 1, rule: L.r, n: L.s.length, scoreMin: Math.min(...sc), scoreMed: pct(sc, .5), rho: res.rho, dips: res.dips, tmMin: Math.min(...tm), tmMed: pct(tm, .5), tmMax: Math.max(...tm), bot: botOk + '/' + res.length, reach: +(reach.reduce((a, b) => a + b, 0) / reach.length).toFixed(2), scores: sc, diffs: res.map(a => a.diff), tms: tm, reaches: reach };
    report.levels.push(row);
    console.log(`${String(li + 1).padStart(5)}  ${L.r.padEnd(4)} ${String(L.s.length).padStart(3)}   ${String(row.scoreMin).padStart(3)}/${String(row.scoreMed).padEnd(4)} ${row.rho != null ? row.rho.toFixed(2) : ' —  '}  ${String(row.dips != null ? row.dips : '—').padStart(3)}   ${row.tmMin.toFixed(1).padStart(5)} / ${row.tmMed.toFixed(1).padStart(5)} / ${row.tmMax.toFixed(1).padStart(5)}   ${row.bot.padStart(7)}   ${row.reach.toFixed(2)}`);
  });
}
if (ONLY !== 'stages' && fs.existsSync(path.join(ROOT, 'variants.json'))) {
  const V = JSON.parse(fs.readFileSync(path.join(ROOT, 'variants.json')));
  console.log('\nvariant      n   score min/med  diff ρ  dips  target s med   bite med   reach');
  V.sets.forEach(set => {
    set.s.forEach((J, si) => dupCheck(J, `${set.k}-${si + 1}`));
    const res = checkSet(set.k, set.s, 50, { bite: set.k !== 'hid' && set.k !== 'time' && set.k !== 'mir' && set.k !== 'warp', noPar: false });
    // the rule itself is in every puzzle of the set
    set.s.forEach((J, si) => { const P = H.parse(J), R = P.rules, has = { ord: R.ord, two: R.two, mir: R.mir, warp: R.warp, gate: R.gate, str: R.str, hid: R.hid, time: R.time }[set.k]; ok(!!has, `${set.k}-${si + 1}: the set's rule is missing`); if (set.k === 'time') ok(J.tl * 10 >= J.tm * 1.25, `${set.k}-${si + 1}: time limit too tight for the target`); });
    const sc = res.map(a => a.score), bites = res.map(a => a.bite).filter(x => x != null);
    const row = { k: set.k, n: set.s.length, scoreMin: Math.min(...sc), scoreMed: pct(sc, .5), rho: res.rho, dips: res.dips, tmMed: pct(set.s.map(J => J.tm / 10), .5), bite: bites.length ? pct(bites, .5) : null, reach: +(res.reduce((a, b) => a + b.reach, 0) / res.length).toFixed(2), scores: sc, diffs: res.map(a => a.diff) };
    report.variants.push(row);
    console.log(`${set.k.padEnd(10)} ${String(set.s.length).padStart(3)}   ${String(row.scoreMin).padStart(3)}/${String(row.scoreMed).padEnd(4)} ${row.rho != null ? row.rho.toFixed(2) : ' —  '}  ${String(row.dips != null ? row.dips : '—').padStart(3)}   ${row.tmMed.toFixed(1).padStart(6)}   ${row.bite != null ? row.bite.toFixed(2) : ' —  '}   ${row.reach.toFixed(2)}`);
  });
}
if (OUT) fs.writeFileSync(OUT, JSON.stringify(report));
errs.forEach(e => console.log('  ✗ ' + e));
console.log(`${fail ? 'FAIL' : 'OK'}: ${pass} passed, ${fail} failed (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
process.exit(fail ? 1 : 0);
