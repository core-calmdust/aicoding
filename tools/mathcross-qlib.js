/* さんすうクロス — puzzle quality metrics shared by tools/mathcross-build.js and tools/mathcross-quality-check.js (2026-12-02)
   claude/mathcross-puzzle-quality.md explains every number. Nothing here is loaded by the page.
     metrics(P)        → one puzzle: uniqueness, inference rounds, techniques, blank roles, shape structure, numbers, first moves,
                         difficulty D, fun score, "too basic" flag
     sim(a, b)         → similarity 0..1 of two puzzles (shape / operators / techniques / blanks / number range / answers)
     sameAxes(a, b)    → how many of shape, operators, techniques are the same (the "two or more" rule for neighbours)
     sequenceReport(list of metrics, opts) → chapter checks (neighbour rule, similarity caps, basic runs, difficulty curve) */
const E = require('../puzzle/mathcross/engine.js');

// ---------- techniques (finer than engine kinds) ----------
// one-operator step [a, b, r] with the unknown at `at`:
//   calcAdd calcSub calcMul calcDiv : the result is unknown (work the left side out)
//   backAdd   : □ + b = r / a + □ = r   (take away)
//   backSubM  : □ − b = r               (add back: the number you started with)
//   backSubS  : a − □ = r               (how much was taken: a − r)
//   backMul   : □ × b = r               (division, a factor)
//   backDivN  : □ ÷ b = r               (multiply back)
//   backDivD  : a ÷ □ = r               (a divisor)
//   order     : a two-operator equation (× ÷ first)
//   pair      : two equations sharing one cell, worked out together
const TECH_NAME = { calcAdd: '足し算の計算', calcSub: '引き算の計算', calcMul: 'かけ算の計算', calcDiv: 'わり算の計算', backAdd: '足し算の逆算', backSubM: '引かれる数の逆算', backSubS: '引く数の逆算', backMul: 'かけ算の約数', backDivN: 'わられる数の逆算', backDivD: 'わる数の逆算', order: '計算の順番', pair: '二式の連立' };
// weight of a technique in the difficulty (a "harder thought" counts more)
const TECH_W = { calcAdd: 0, calcSub: .15, calcMul: .25, calcDiv: .4, backAdd: .35, backSubM: .45, backSubS: .6, backMul: .6, backDivN: .6, backDivD: .85, order: 1.1, pair: 2.2 };
function techOf(step, P, B) {
  if (step.kinds && step.kinds[0] === 'pair') return 'pair';
  const k = step.eqs[0], e = B.eqs[k];
  if (e.n === 4) return 'order';
  const o = P.ops[k][0], at = step.at;
  if (at === 2) return { '+': 'calcAdd', '-': 'calcSub', '*': 'calcMul', '/': 'calcDiv' }[o];
  if (o === '+') return 'backAdd';
  if (o === '-') return at === 0 ? 'backSubM' : 'backSubS';
  if (o === '*') return 'backMul';
  return at === 0 ? 'backDivN' : 'backDivD';
}

// ---------- shape structure ----------
// the structure of the board, independent of where it sits: number of equations, cycles, and for every crossing the
// roles of the cell in the two equations (a = first number, b = second, c = third (two-operator), r = result)
function shapeKey(P) {
  const B = E.model(P), role = (k, v) => { const e = B.eqs[k], t = e.nodes.indexOf(v); return t === e.nodes.length - 1 ? 'r' : 'abc'[t]; };
  const cr = [];
  B.nodes.forEach((_, v) => { const ks = B.eqOf[v]; if (ks.length === 2) cr.push([role(ks[0], v), role(ks[1], v)].sort().join('')); });
  const cyc = cr.length - (B.eqs.length - 1);
  return `${B.eqs.length}e${cyc ? '+' + cyc + 'o' : ''}:${cr.sort().join('.')}`;
}
// geometry up to rotation / reflection (8 symmetries): how the board looks, for the "how many board shapes" count
function geoKey(P) {
  const B = E.model(P), pts = B.eqs.map(e => e.cells.map(([r, c]) => [r, c]));
  let best = null;
  for (let s = 0; s < 8; s++) {
    const f = ([r, c]) => { let x = r, y = c; if (s & 1) [x, y] = [y, x]; if (s & 2) x = -x; if (s & 4) y = -y; return [x, y]; };
    const all = pts.flat().map(f), mx = Math.min(...all.map(p => p[0])), my = Math.min(...all.map(p => p[1]));
    const k = all.map(([x, y]) => (x - mx) + ',' + (y - my)).sort().join(';');
    if (best == null || k < best) best = k;
  }
  return best;
}

// ---------- one puzzle ----------
function metrics(P, opt) {
  opt = opt || {};
  const B = E.model(P), D = E.DIFF[P.diff] || E.DIFF.hard, cap = D.max * 4;
  const s = E.chain(B, P.ops, P.given, { pair: !!D.pair });
  const steps = s.steps || [];
  const techs = steps.map(st => techOf(st, P, B));
  const tset = [...new Set(techs)].sort();
  const blanks = P.given.map((x, v) => x == null ? v : -1).filter(v => v >= 0);
  // blank roles: result cells vs operands
  const isRes = v => B.eqOf[v].some(k => B.eqs[k].nodes[B.eqs[k].nodes.length - 1] === v);
  const resB = blanks.filter(isRes).length;
  const ops = P.ops.flat().map(o => E.OPS_TXT[o]);
  const opKey = ops.slice().sort().join('');
  const opSet = [...new Set(ops)].sort().join('');
  const nums = P.ans, maxN = Math.max(...nums), twoDigit = nums.filter(x => x >= 10).length;
  const ansB = blanks.map(v => P.ans[v]);
  // first moves: blank cells that can be filled at the very start
  const first = steps.filter(st => st.wave === 1).length;
  // uniqueness (the strict audit, same calls as tools/mathcross-audit.js)
  let unique = null;
  if (opt.unique !== false) {
    const fr = E.freeCells(P).length, pr = E.proveAll(P, cap), n = fr ? 0 : E.countBrute(P, cap, P.meta.blanks <= 9, 3e6);
    unique = !fr && !pr && n === 1;
  }
  const waves = s.waves, nb = blanks.length;
  // difficulty (a continuous number used for the curve): rounds, cells, the hardest kinds of thought, size of numbers,
  // and fewer ways in (one first move = you must find it)
  const tw = tset.reduce((a, t) => a + TECH_W[t], 0);
  const Dif = +(1.0 * waves + .28 * nb + .9 * tw + .25 * tset.length + .9 * Math.log2(Math.max(4, maxN) / 10) + (first <= 1 ? .5 : first === 2 ? .2 : 0) + .6 * (s.pairs || 0)).toFixed(2);
  // too basic ("初級すぎる"): everything fills at once, or 2 blanks or fewer, or only "+", or a tiny board in two rounds
  const basic = waves <= 1 || nb <= 2 || opSet === '+' || (waves <= 2 && nb <= 3);
  // fun (0..100): depth for the board, kinds of thought, a mix of result and operand blanks, a few ways in, varied numbers
  const depthR = Math.min(1, waves / Math.max(2, Math.min(B.eqs.length, 12) * .8));
  const kindsR = Math.min(1, tset.length / 4);
  const roleR = nb ? (resB && resB < nb ? 1 : .4) : 0;
  const firstR = first <= 2 ? 1 : first === 3 ? .7 : first <= 5 ? .4 : .1;
  const distinct = new Set(nums).size / nums.length;
  const low = nums.filter(x => x <= 2).length / nums.length;   // 1s and 2s everywhere read as filler (1 + 1 = □)
  const numR = Math.min(1, distinct / .85) * (twoDigit ? 1 : .8) * (1 - Math.min(.7, low * 2));
  const fun = Math.round(100 * (.30 * depthR + .25 * kindsR + .15 * roleR + .15 * firstR + .15 * numR));
  return { code: E.encode(P), diff: P.diff, eqs: B.eqs.length, nodes: B.nodes.length, blanks: nb, resBlanks: resB, waves, first, starts: s.starts, pairs: s.pairs || 0,
    techs: tset, techKey: tset.join(' '), techSeq: techs, ops, opKey, opSet, shape: shapeKey(P), geo: geoKey(P), maxN, twoDigit, low: +low.toFixed(2), ansB, D: Dif, basic, fun, unique, solved: s.solved };
}

// ---------- similarity ----------
const jac = (a, b) => { const A = new Set(a), Bs = new Set(b); let i = 0; for (const x of A) if (Bs.has(x)) i++; const u = A.size + Bs.size - i; return u ? i / u : 1; };
const mjac = (a, b) => { const m = new Map(); a.forEach(x => m.set(x, (m.get(x) || 0) + 1)); let i = 0; const n = new Map(); b.forEach(x => n.set(x, (n.get(x) || 0) + 1)); for (const [k, c] of m) i += Math.min(c, n.get(k) || 0); const u = a.length + b.length - i; return u ? i / u : 1; };
const bucket = n => n <= 10 ? 0 : n <= 20 ? 1 : n <= 50 ? 2 : n <= 99 ? 3 : 4;
function sim(a, b) {
  const shape = a.shape === b.shape ? 1 : a.geo === b.geo ? .8 : a.eqs === b.eqs ? .4 : 0;
  const ops = a.opKey === b.opKey ? 1 : mjac(a.ops, b.ops) * .8;
  const tech = jac(a.techs, b.techs);
  const bl = 1 - Math.abs(a.blanks - b.blanks) / Math.max(a.blanks, b.blanks);
  const num = bucket(a.maxN) === bucket(b.maxN) ? 1 : Math.abs(bucket(a.maxN) - bucket(b.maxN)) === 1 ? .4 : 0;
  const ans = mjac(a.ansB, b.ansB);
  return +(.25 * shape + .2 * ops + .25 * tech + .1 * bl + .1 * num + .1 * ans).toFixed(3);
}
const sameAxes = (a, b) => (a.shape === b.shape ? 1 : 0) + (a.opKey === b.opKey ? 1 : 0) + (a.techKey === b.techKey ? 1 : 0);

// ---------- a chapter (or a run of daily puzzles of one level) ----------
// limits (claude/mathcross-puzzle-quality.md)
const LIMIT = { neighbourSim: .72, pairSim: .9, sameAxes: 1, basicFirst: 3, rho: .7, bumps: 2, bumpMargin: .6, jump: 3.5, jumpShare: .35 };   // jump: largest step between neighbours = max(3.5, 35 % of the chapter's range)
function spearman(y) {
  const n = y.length, rk = a => { const o = a.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]), r = new Array(n); for (let i = 0; i < n;) { let j = i; while (j + 1 < n && o[j + 1][0] === o[i][0]) j++; for (let k = i; k <= j; k++) r[o[k][1]] = (i + j) / 2; i = j + 1; } return r; };
  const a = rk(y), b = y.map((_, i) => i), ma = (n - 1) / 2; let sab = 0, sa = 0, sb = 0;
  for (let i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - ma); sa += (a[i] - ma) ** 2; sb += (b[i] - ma) ** 2; }
  return sa && sb ? sab / Math.sqrt(sa * sb) : 0;
}
function trend(y) {   // least-squares line
  const n = y.length, mx = (n - 1) / 2, my = y.reduce((a, b) => a + b, 0) / n; let sxy = 0, sxx = 0;
  y.forEach((v, i) => { sxy += (i - mx) * (v - my); sxx += (i - mx) ** 2; });
  const k = sxx ? sxy / sxx : 0; return y.map((_, i) => my + k * (i - mx));
}
function sequenceReport(ms, opts) {
  opts = Object.assign({ curve: true }, opts || {});
  const n = ms.length, nb = [], viol = [];
  for (let i = 1; i < n; i++) nb.push({ i, sim: sim(ms[i - 1], ms[i]), same: sameAxes(ms[i - 1], ms[i]) });
  let maxPair = 0, pairAt = null, sumPair = 0, cnt = 0;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n && (!opts.window || j - i < opts.window); j++) { const s = sim(ms[i], ms[j]); sumPair += s; cnt++; if (s > maxPair) { maxPair = s; pairAt = [i, j]; } }
  // basic puzzles: where, longest run
  let run = 0, longest = 0; const basicAt = [];
  ms.forEach((m, i) => { if (m.basic) { basicAt.push(i); run++; longest = Math.max(longest, run); } else run = 0; });
  const Ds = ms.map(m => m.D), tr = trend(Ds), rho = spearman(Ds);
  const bumps = Ds.map((d, i) => i >= 4 && i <= n - 4 && d - tr[i] >= LIMIT.bumpMargin && (i + 1 >= n || Ds[i + 1] < d) ? i : -1).filter(i => i >= 0);
  const dips = Ds.filter((d, i) => i && d < Ds[i - 1]).length;
  const jumps = Ds.map((d, i) => i ? Math.abs(d - Ds[i - 1]) : 0), maxJump = Math.max(...jumps);
  const techs = new Set(), shapes = new Set(), geos = new Set(), opk = new Set();
  ms.forEach(m => { m.techs.forEach(t => techs.add(t)); shapes.add(m.shape); geos.add(m.geo); opk.add(m.opKey); });
  // violations
  nb.forEach(x => { if (x.same > LIMIT.sameAxes) viol.push(`neighbours ${x.i}-${x.i + 1}: ${x.same} of shape/ops/techniques the same`); if (x.sim > LIMIT.neighbourSim) viol.push(`neighbours ${x.i}-${x.i + 1}: similarity ${x.sim}`); });
  if (maxPair > LIMIT.pairSim) viol.push(`pair ${pairAt[0] + 1}/${pairAt[1] + 1}: similarity ${maxPair}`);
  if (opts.curve) {
    basicAt.forEach(i => { if (i >= LIMIT.basicFirst) viol.push(`stage ${i + 1}: too basic outside the first ${LIMIT.basicFirst}`); });
    if (longest > 1) viol.push(`basic puzzles in a row: ${longest}`);
    if (rho < LIMIT.rho) viol.push(`difficulty does not rise (spearman ${rho.toFixed(2)})`);
    if (bumps.length < LIMIT.bumps) viol.push(`"think a bit" bumps: ${bumps.length}`);
    const jl = Math.max(LIMIT.jump, LIMIT.jumpShare * (Math.max(...Ds) - Math.min(...Ds)));
    if (maxJump > jl) viol.push(`difficulty jump ${maxJump.toFixed(2)}`);
  } else if (longest > 1) viol.push(`basic puzzles in a row: ${longest}`);
  if (ms.some(m => m.unique === false)) viol.push('not unique: ' + ms.map((m, i) => m.unique === false ? i + 1 : 0).filter(Boolean).join(','));
  const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
  return {
    n, viol, rho: +rho.toFixed(2), bumps: bumps.map(i => i + 1), dips, maxJump: +maxJump.toFixed(2),
    nbMean: +mean(nb.map(x => x.sim)).toFixed(3), nbMax: +Math.max(0, ...nb.map(x => x.sim)).toFixed(3), sameRuns: nb.filter(x => x.same >= 2).length,
    pairMean: +(sumPair / (cnt || 1)).toFixed(3), pairMax: +maxPair.toFixed(3), basic: basicAt.length, basicRun: longest,
    techKinds: techs.size, techList: [...techs].sort(), techMean: +mean(ms.map(m => m.techs.length)).toFixed(2), shapes: shapes.size, geos: geos.size, opKeys: opk.size,
    funMean: Math.round(mean(ms.map(m => m.fun))), funMin: Math.min(...ms.map(m => m.fun)), wavesMean: +mean(ms.map(m => m.waves)).toFixed(2), D: Ds, nb,
  };
}
module.exports = { metrics, sim, sameAxes, sequenceReport, shapeKey, geoKey, techOf, TECH_NAME, TECH_W, LIMIT, spearman, trend };
