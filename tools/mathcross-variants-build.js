/* さんすうクロス — builds the 変わり種 (variant) puzzle files (2026-12-02)
   node tools/mathcross-variants-build.js [count per variant, default 60] [--only id,id]
     puzzle/mathcross/variants/<id>.json : { v: 1, id, list: [{ c: engine code, o?: blank operators 'k.t,k.t', t?: time limit in s }] }
     puzzle/mathcross/variants/index.json: { <id>: { n, s: a sample code for the card } }
   For each variant about 2.5 × the count of candidates are made, every one passes puzzle/mathcross/variants.js audit() (the strict
   uniqueness rule, with the variant's own constraint written as part of the rule), they are scored with tools/mathcross-qlib.js
   (rule variants also by whether the rule is needed to solve), the lowest 30 % are dropped, and the rest are put in an order that
   rises in difficulty and never puts two puzzles in a row that share two of shape / operators / techniques. Fixed seeds. */
const fs = require('fs'), path = require('path');
const E = require('../puzzle/mathcross/engine.js'), V = require('../puzzle/mathcross/variants.js'), Q = require('./mathcross-qlib.js'), SH = require('./mathcross-shapes.js');
const OUT = path.join(__dirname, '..', 'puzzle', 'mathcross', 'variants');
const COUNT = +(process.argv.find((a, i) => i >= 2 && /^\d+$/.test(a)) || 60);
const ONLY = (() => { const i = process.argv.indexOf('--only'); return i > 0 ? process.argv[i + 1].split(',') : null; })();
const vars = ids => ids.flatMap(id => SH.variants(id));
const pick = (R, a) => a[Math.floor(R() * a.length)];
const MID = vars(['ring', 'twin', 'tower', 'stairs', 'key', 'flag', 'window', 'ladder']).concat(SH.withTails('ring', 1, 5, 5));
const BIG = vars(['twin', 'tower', 'crossWin', 'steps3', 'key', 'flag', 'snake']);
// boards where a result cell never meets an operand cell (every result is the same number, so a result read as an operand of
// another equation would make it "N + 0 = N"): only trees allow it
const SAMEOK = sh => { const B = E.build(sh); return B.nodes.every((_, v) => { const ks = B.eqOf[v]; if (ks.length < 2) return true; const r = ks.map(k => B.eqs[k].nodes[2] === v); return r[0] === r[1]; }); };
const SAME = SH.trees(4, 6, 6, 6).filter(SAMEOK);
const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59];
const parTimeS = P => Math.round((20 + P.meta.blanks * ({ easy: 7, normal: 10, hard: 13, order: 12, expert: 16 }[P.diff] || 10)) / 5) * 5;
const refresh = P => { P.meta.blanks = P.given.filter(x => x == null).length; P.tiles = P.given.map((g, v) => g == null ? P.ans[v] : null).filter(x => x != null).sort((a, b) => a - b); return P; };
const clone = P => { const Q2 = E.decode(E.encode(P)); ['rule', 'opb', 'limit', 'vid'].forEach(k => { if (P[k] != null) Q2[k] = JSON.parse(JSON.stringify(P[k])); }); return refresh(Q2); };

// a full answer for a shape with chosen operators: values from cand(v), results forced by force(v) (sameans), checked by ok(k, vs)
function makeAns(B, ops, R, cand, force, max) {
  const order = [], seen = new Set([0]), q = [0];
  while (q.length) { const v = q.shift(); order.push(v); for (const k of B.eqOf[v]) for (const u of B.eqs[k].nodes) if (!seen.has(u)) { seen.add(u); q.push(u); } }
  const val = new Array(B.nodes.length).fill(null); let budget = 6000;
  const okEq = k => { const e = B.eqs[k], vs = e.nodes.map(v => val[v]); if (vs.some(x => x == null)) return true; if (!E.holds(vs, ops[k])) return false; const o = ops[k][0]; if ((o === '*' || o === '/') && (vs[0] === 1 || vs[1] === 1)) return false; if (o === '/' && vs[0] === vs[1]) return false; return true; };
  const forced = v => { for (const k of B.eqOf[v]) { const e = B.eqs[k], vs = e.nodes.map(u => val[u]), at = e.nodes.indexOf(v); if (vs.filter((x, t) => t !== at && x == null).length === 0) return E.solveFor(vs, ops[k], at); } return undefined; };
  const dfs = p => {
    if (budget-- <= 0) return false; if (p === order.length) return true;
    const v = order[p], f = forced(v), fz = force ? force(v) : undefined;
    let cs;
    if (f !== undefined) { if (f == null || f > max || f < 1 || (fz !== undefined && f !== fz)) return false; cs = [f]; }
    else if (fz !== undefined) cs = [fz];
    else cs = E.shuffle(R, cand(v).slice()).slice(0, 10);
    for (const x of cs) { val[v] = x; if (B.eqOf[v].every(okEq) && dfs(p + 1)) return true; }
    val[v] = null; return false;
  };
  return dfs(0) ? val : null;
}
const fromAns = (shape, ops, ans, diff) => { const B = E.build(shape); return refresh({ v: 1, diff, shape, W: B.W, H: B.H, ops, ans, given: ans.slice(), tiles: [], meta: { waves: 0, starts: 0, blanks: 0, nodes: B.nodes.length, eqs: B.eqs.length } }); };
// greedy: blank cells (from `can`) one by one while the rule's count stays 1; then (optional) add givens back until unique
function carve(P, R, can, unique) {
  for (const v of E.shuffle(R, can.slice())) { const keep = P.given[v]; P.given[v] = null; refresh(P); if (!unique(P)) { P.given[v] = keep; refresh(P); } }
  return P;
}
const uniqRule = P => { const c = V.count(P); return c.finite && c.n === 1; };

const GEN = {
  muldiv: (s, R, SS) => { const p = E.generate({ diff: 'muldiv', shape: pick(R, SS || MID), seed: s }); return p && p.meta.ok ? p : null; },
  big3: (s, R, SS) => { const p = E.generate({ diff: 'big3', shape: pick(R, SS || MID), seed: s }); if (!p || !p.meta.ok) return null; return p.ans.filter(x => x >= 100).length / p.ans.length >= .5 ? p : null; },
  holes: (s, R, SS, dif) => { const sh = SS ? SS(R) : SH.holey(R, 7, 9 + Math.floor(R() * 3), 2); if (!sh) return null; const p = E.generate({ diff: dif || 'normal', shape: sh, seed: s, rounds: 10 }); return p && p.meta.ok ? p : null; },
  timed: (s, R, SS) => { const p = E.generate({ diff: 'normal', shape: pick(R, SS || BIG), seed: s }); if (!p || !p.meta.ok) return null; p.limit = parTimeS(p) * 1000; return p; },
  palette: (s, R, SS, dif) => {
    const p = E.generate({ diff: dif || 'normal', shape: pick(R, SS || MID), seed: s }); if (!p || !p.meta.ok) return null;
    p.rule = 'palette'; refresh(p); const b0 = p.meta.blanks;
    // carve while unique with the tiles, but keep a way in: the sums alone still fill at least a third of the blanks (no pure search)
    const way = P => { const ch = E.chain(E.model(P), P.ops, P.given, {}); return ch.steps.length >= Math.max(2, Math.ceil(P.meta.blanks / 3)); };
    carve(p, R, p.given.map((g, v) => g != null ? v : -1).filter(v => v >= 0), P => uniqRule(P) && way(P));
    const ch = E.chain(E.model(p), p.ops, p.given, {});
    return p.meta.blanks >= b0 + 2 && !ch.solved ? p : null;   // the tiles must matter
  },
  prime: (s, R, SS) => {
    const shape = pick(R, SS || MID), B = E.build(shape), ops = B.eqs.map(() => [pick(R, ['+', '+', '-', '-', '*'])]);
    const S = new Set(B.nodes.map((_, v) => v).filter(() => R() < .65));
    const fac = new Set(); B.eqs.forEach((e, k) => { if (ops[k][0] === '*') { fac.add(e.nodes[0]); fac.add(e.nodes[1]); } });
    const ans = makeAns(B, ops, R, v => S.has(v) ? PRIMES.filter(x => !fac.has(v) || x <= 13) : fac.has(v) ? [2, 3, 4, 5, 6, 7, 8, 9] : Array.from({ length: 58 }, (_, i) => i + 2), null, 99);
    if (!ans) return null;
    const p = fromAns(shape, ops, ans, 'normal'); p.rule = 'prime';
    // every prime-valued cell may become a blank; start with all of them blank, give back until unique, then carve again
    const can = p.ans.map((x, v) => V.isPrime(x) ? v : -1).filter(v => v >= 0); if (can.length < 4) return null;
    can.forEach(v => { p.given[v] = null; }); refresh(p);
    for (const v of E.shuffle(R, can.slice())) { if (uniqRule(p)) break; p.given[v] = p.ans[v]; refresh(p); }
    if (!uniqRule(p)) return null;
    carve(p, R, can.filter(v => p.given[v] != null), uniqRule);
    const ch = E.chain(E.model(p), p.ops, p.given, {}); if (ch.solved) return null;   // the rule must be needed
    return p.meta.blanks >= 3 ? p : null;
  },
  sameans: (s, R, SS) => {
    const shape = pick(R, SS || SAME), B = E.build(shape), N = pick(R, [12, 18, 20, 24, 30, 36, 40, 16, 28, 42, 48]);
    const ops = B.eqs.map(() => [pick(R, ['+', '+', '-', '-', '*', '/'])]);
    const res = new Set(B.eqs.map(e => e.nodes[2]));
    const role = v => B.eqOf[v].map(k => [ops[k][0], B.eqs[k].nodes.indexOf(v)]);
    const cand = v => { const rs = role(v); if (rs.some(([o, t]) => o === '/' && t === 0)) return [2, 3, 4, 5, 6, 7].map(x => x * N); if (rs.some(([o, t]) => o === '-' && t === 0)) return Array.from({ length: 30 }, (_, i) => N + 1 + i); if (rs.some(([o]) => o === '*')) return [2, 3, 4, 5, 6, 8, 9, 10, 12, 15].filter(x => N % x === 0 && x < N); return Array.from({ length: N + 8 }, (_, i) => i + 2); };
    const ans = makeAns(B, ops, R, cand, v => res.has(v) ? N : undefined, 400);
    if (!ans) return null;
    const p = fromAns(shape, ops, ans, 'normal'); p.rule = 'sameans';
    [...res].forEach(v => { p.given[v] = null; }); refresh(p);
    if (!uniqRule(p)) return null;
    carve(p, R, p.given.map((g, v) => g != null ? v : -1).filter(v => v >= 0), uniqRule);
    const ch = E.chain(E.model(p), p.ops, p.given, {}); if (ch.solved) return null;
    return p;
  },
  opblank: (s, R, SS, dif) => {
    const p = E.generate({ diff: dif || 'normal', shape: pick(R, SS || MID), seed: s }); if (!p || !p.meta.ok) return null;
    p.rule = 'opblank'; refresh(p);
    const all = []; p.ops.forEach((o, k) => o.forEach((_, t) => all.push([k, t])));
    const want = 2 + Math.floor(R() * 2), pos = E.shuffle(R, all).slice(0, want); p.opb = pos;
    const ok = P => { const c = V.countOps(P); return c.finite && c.n === 1; };
    // give numbers back (from the equations with a blank operator first) until the board is unique again
    const back = E.shuffle(R, p.given.map((g, v) => g == null ? v : -1).filter(v => v >= 0));
    for (let i = 0; i <= back.length && !ok(p); i++) { if (i === back.length) return null; p.given[back[i]] = p.ans[back[i]]; refresh(p); }
    carve(p, R, p.given.map((g, v) => g != null ? v : -1).filter(v => v >= 0), ok);
    return p.meta.blanks >= 2 ? p : null;
  },
};

function item(P, id) { const it = { c: E.encode(P) }; if (P.opb) it.o = P.opb.map(x => x.join('.')).join(','); if (P.limit) it.t = Math.round(P.limit / 1000); return it; }
function score(P, id) {
  const m = Q.metrics(P, { unique: false }), ch = E.chain(E.model(P), P.ops, P.given, {});
  m.need = !ch.solved;   // the rule is needed somewhere
  if (!ch.solved) { m.D = +(m.blanks * .9 + m.eqs * .4 + (P.opb ? P.opb.length * 1.2 : 0)).toFixed(2); m.fun = Math.min(100, m.fun + 15); }
  m.sc = m.fun + (m.need ? 10 : 0);
  return m;
}
function order(ms) {
  const N = ms.length, sorted = ms.map(m => m.D).sort((a, b) => a - b), lo = sorted[Math.floor(N * .05)], hi = sorted[Math.floor(N * .95)];
  const tgt = i => lo + (hi - lo) * i / Math.max(1, COUNT - 1) + (i % 8 === 7 ? .12 * (hi - lo) + .5 : 0);
  const out = [], used = new Set();
  for (let i = 0; i < COUNT; i++) {
    const prev = out[i - 1]; let best = null;
    for (const relax of [0, .06, .12, .3]) {
      for (const m of ms) {
        if (used.has(m)) continue;
        if (prev && (Q.sameAxes(prev, m) > 1 + (relax >= .3 ? 1 : 0) || Q.sim(prev, m) > .72 + relax)) continue;
        let mx = 0; for (const c of out.slice(-25)) mx = Math.max(mx, Q.sim(c, m)); if (mx > .9 + relax) continue;
        const cost = Math.abs(m.D - tgt(i)) + 1.5 * (prev ? Q.sim(prev, m) : 0) - .01 * m.sc;
        if (!best || cost < best.cost) best = { m, cost };
      }
      if (best) break;
    }
    if (!best) break;
    out.push(best.m); used.add(best.m);
  }
  return out;
}

// tools/mathcross-daily-var.js (今日の問題の変わり種) makes its puzzles with the same makers: GEN[id](seed, rng, shapes?)
if (require.main !== module) { module.exports = { GEN, item, score, refresh, MID, BIG, SAME, SAMEOK, SH }; return; }
fs.mkdirSync(OUT, { recursive: true });
const index = (() => { try { return JSON.parse(fs.readFileSync(path.join(OUT, 'index.json'), 'utf8')); } catch (e) { return {}; } })();
const t0 = Date.now();
for (const v of V.LIST) {
  if (ONLY && !ONLY.includes(v.id)) continue;
  const R = E.rngOf('mx-var:' + v.id), want = Math.ceil(COUNT / .7) + 8, ms = [], seen = new Set(); let tries = 0, bad = 0;
  while (ms.length < want && tries < want * 25) {
    const s = `mx-var:${v.id}:${tries++}`, P = GEN[v.id](s, E.rngOf(s));
    if (!P) continue; P.rule = v.id; refresh(P);
    const code = E.encode(P) + (P.opb ? '#' + P.opb.join(';') : ''); if (seen.has(code)) continue; seen.add(code);
    const a = V.audit(V.decode(item(P, v.id), v.id)); if (a !== 'ok') { bad++; continue; }
    const m = score(P, v.id); m.it = item(P, v.id); ms.push(m);
  }
  ms.sort((a, b) => b.sc - a.sc);
  const keep = ms.slice(0, Math.max(COUNT, Math.round(ms.length * .7)));
  const list = order(keep);
  const r = Q.sequenceReport(list, { curve: false });
  console.log(`${v.id}: ${tries} tries, ${ms.length} candidates (${bad} refused by the audit) → ${list.length}  neighbours mean ${r.nbMean} max ${r.nbMax}  same2 ${r.sameRuns}  shapes ${r.shapes}  techniques ${r.techKinds}  fun ${r.funMean}  rule needed ${list.filter(m => m.need).length}  (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  fs.writeFileSync(path.join(OUT, v.id + '.json'), JSON.stringify({ v: 1, id: v.id, list: list.map(m => m.it) }));
  index[v.id] = { n: list.length, s: list[0].it };
}
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index));
