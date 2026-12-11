/* さんすうクロス — 変わり種（variant rules）: the rules, the exact answer counter for rules with their own constraint, and the
   helpers the page uses (claude/mathcross-spec.md 「変わり種」, claude/mathcross-puzzle-quality.md). Shared by the page and tools/.
   Every variant keeps the strict uniqueness rule: answers are judged over every whole number 0 or more, with no hidden limit;
   a rule's own constraint (the tiles, primes, equal results, blank operators) is written on the screen as part of the rule.
     · rules that add nothing to the numbers (muldiv, big3, holes, timed) are checked by the usual audit (chain + brute force)
     · rules with a constraint are checked by count(): sound domain narrowing over 0, 1, 2, … (every bound follows from the
       equations and the rule, never from a cap) until every blank has a finite set of values, then an exact count.
       A puzzle whose blanks cannot all be bounded this way is refused (it might have infinitely many answers). */
(function (root) {
'use strict';
const E = root.MathCrossEngine || (typeof require !== 'undefined' ? require('./engine.js') : null);
const ADD = '+', SUB = '-', MUL = '*', DIV = '/', OPS4 = [ADD, SUB, MUL, DIV];

// the variants, in the order of the 変わり種 screen. lv: the scoring level (1 easy … 4 expert); n: puzzles
const LIST = [
  { id: 'muldiv',  lv: 2, color: '#c4703a' },   // × and ÷ only
  { id: 'palette', lv: 2, color: '#4f9fa8', tiles: true },   // use the tiles below exactly once each
  { id: 'sameans', lv: 2, color: '#6aa84f' },   // every equation has the same result
  { id: 'opblank', lv: 3, color: '#5b6abf' },   // some operators are blank too
  { id: 'prime',   lv: 3, color: '#b8577a' },   // every blank is a prime number
  { id: 'big3',    lv: 2, color: '#b8902a' },   // numbers in the hundreds
  { id: 'holes',   lv: 3, color: '#7a5cb8' },   // large boards with holes
  { id: 'timed',   lv: 2, color: '#d0543d', limit: true, noHint: true },   // a time limit, no hints
];
const BY = Object.fromEntries(LIST.map(v => [v.id, v]));
const isPrime = n => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };

// ---------- the board's state with blank operators ----------
// opb: [[equation, position], …] blank operators; opc: { 'k:t': op } the player's choices
const opsWith = (P, opc) => P.ops.map((o, k) => o.map((x, t) => P.opb && P.opb.some(([a, b]) => a === k && b === t) ? (opc && opc[k + ':' + t]) || null : x));
function eqState(P, cur, opc) {
  const B = E.model(P), ops = opsWith(P, opc);
  return B.eqs.map((e, k) => { const vs = e.nodes.map(v => P.given[v] != null ? P.given[v] : cur[v]); if (vs.some(x => x == null) || ops[k].some(o => o == null)) return null; return E.holds(vs, ops[k]); });
}
// the rule's own check on a full board (true / false), for the "rule broken" message
function ruleOk(P, cur) {
  const r = P.rule, val = P.given.map((x, v) => x != null ? x : cur[v]);
  if (val.some(x => x == null)) return null;
  if (r === 'prime') return P.given.every((g, v) => g != null || isPrime(val[v]));
  if (r === 'sameans') { const B = E.model(P), rs = B.eqs.map(e => val[e.nodes[e.nodes.length - 1]]); return rs.every(x => x === rs[0]); }
  if (r === 'palette') { const a = P.given.map((g, v) => g == null ? val[v] : null).filter(x => x != null).sort((x, y) => x - y); return a.join() === P.tiles.slice().sort((x, y) => x - y).join(); }
  return true;
}

// ---------- the exact counter ----------
const range = (a, b) => { const r = []; for (let x = a; x <= b; x++) r.push(x); return r; };
const divs = n => { const a = []; for (let d = 1; d * d <= n; d++) if (n % d === 0) { a.push(d); if (d * d !== n) a.push(n / d); } return a.sort((x, y) => x - y); };
const LIM = 4000;   // largest finite set we keep as a list
function count(P, opt) {
  opt = opt || {};
  const B = E.model(P), ops = opt.ops || P.ops, rule = opt.rule || P.rule, N = P.given.length;
  const dom = P.given.map(x => x != null ? [x] : null);   // null = every whole number ≥ 0 (not bounded yet)
  const pred = rule === 'prime' ? (v, x) => P.given[v] != null || isPrime(x) : null;
  const resCells = rule === 'sameans' ? [...new Set(B.eqs.map(e => e.nodes[e.nodes.length - 1]))] : null;
  let tileSet = null; if (rule === 'palette') { tileSet = [...new Set(P.tiles)].sort((a, b) => a - b); P.given.forEach((g, v) => { if (g == null) dom[v] = tileSet.slice(); }); }
  const setDom = (v, list) => {   // intersect; returns true when it narrowed
    let a = [...new Set(list)].filter(x => Number.isInteger(x) && x >= 0 && (!pred || pred(v, x))).sort((x, y) => x - y);
    if (dom[v]) { const s = new Set(dom[v]); a = a.filter(x => s.has(x)); if (a.length === dom[v].length) return false; }
    if (a.length > LIM) return false;
    dom[v] = a; return true;
  };
  const mx = v => dom[v] ? dom[v][dom[v].length - 1] : Infinity;
  const prod = vs => vs.reduce((a, v) => a * (dom[v] ? dom[v].length : Infinity), 1);
  let changed = true, guard = 0;
  while (changed && guard++ < 200) {
    changed = false;
    if (resCells) { const fin = resCells.filter(v => dom[v]); if (fin.length) { let a = dom[fin[0]]; fin.forEach(v => { const s = new Set(dom[v]); a = a.filter(x => s.has(x)); }); resCells.forEach(v => { if (setDom(v, a)) changed = true; }); } }
    B.eqs.forEach((e, k) => {
      const ns = e.nodes, o = ops[k];
      if (e.n === 3) {
        const [a, b, r] = ns, op = o[0];
        if (op === ADD) { if (dom[r]) { const m = mx(r); if (setDom(a, range(0, m))) changed = true; if (setDom(b, range(0, m))) changed = true; } }
        if (op === SUB) { if (dom[a]) { const m = mx(a); if (setDom(b, range(0, m))) changed = true; if (setDom(r, range(0, m))) changed = true; } }
        if (op === MUL) { if (dom[r] && !dom[r].includes(0)) { const d = [...new Set(dom[r].flatMap(divs))]; if (setDom(a, d)) changed = true; if (setDom(b, d)) changed = true; } }
        if (op === DIV) { if (dom[a] && !dom[a].includes(0)) { const d = [...new Set(dom[a].flatMap(divs))]; if (setDom(b, d)) changed = true; if (setDom(r, d)) changed = true; } }
      }
      // one unknown left (others finite and few): the exact set it can take — only when every step is one-to-one
      for (const v of ns) {
        const others = ns.filter(u => u !== v);
        if (others.some(u => !dom[u]) || prod(others) > 3000) continue;
        const at = ns.indexOf(v), out = []; let free = false;
        const rec = (i, vs) => { if (free) return; if (i === ns.length) { if (E.stepProof(vs, o, at)) { free = true; return; } const s = E.solveFor(vs, o, at); if (s != null) out.push(s); return; } if (i === at) return rec(i + 1, vs); for (const x of dom[ns[i]]) { vs[i] = x; rec(i + 1, vs); } vs[i] = null; };
        rec(0, ns.map(() => null));
        if (!free && setDom(v, out)) changed = true;
      }
    });
    if (dom.some(d => d && !d.length)) return { n: 0, finite: true };
  }
  if (dom.some(d => !d)) return { n: -1, finite: false, open: dom.map((d, v) => d ? -1 : v).filter(v => v >= 0) };
  // exact count over the finite sets: assign, and fill any equation that has one unknown left
  const val = P.given.slice(), tl = tileSet ? new Map() : null;
  if (tl) P.tiles.forEach(x => tl.set(x, (tl.get(x) || 0) + 1));
  const blanks = range(0, N - 1).filter(v => P.given[v] == null).sort((a, b) => dom[a].length - dom[b].length);
  let n = 0, sol = null, budget = opt.budget || 2e6;
  const okEq = k => { const vs = B.eqs[k].nodes.map(u => val[u]); return vs.some(x => x == null) || E.holdsZ(vs, ops[k]); };
  const take = (v, x) => { if (tl) { const c = tl.get(x) || 0; if (!c) return false; tl.set(x, c - 1); } val[v] = x; return true; };
  const give = v => { if (tl) tl.set(val[v], tl.get(val[v]) + 1); val[v] = null; };
  const rec = i => {
    if (n >= 2 || --budget < 0) return;
    while (i < blanks.length && val[blanks[i]] != null) i++;
    if (i === blanks.length) {
      if (resCells) { const rs = resCells.map(v => val[v]); if (!rs.every(x => x === rs[0])) return; }
      if (B.eqs.every((e, k) => E.holdsZ(e.nodes.map(u => val[u]), ops[k]))) { n++; if (!sol) sol = val.slice(); }
      return;
    }
    const v = blanks[i];
    for (const x of dom[v]) {
      if (!take(v, x)) continue;
      if (B.eqOf[v].every(okEq)) rec(i + 1);
      give(v); if (n >= 2) break;
    }
  };
  rec(0);
  return { n: budget < 0 && n < 2 ? -1 : n, finite: true, sol };
}

// blank operators: every choice of the blank ones, each counted exactly; refused if any choice leaves blanks unbounded
function countOps(P) {
  const pos = P.opb || []; let n = 0, sol = null, bad = false;
  const rec = (i, ops) => {
    if (bad || n >= 2) return;
    if (i === pos.length) { const c = count(P, { ops, rule: 'none' }); if (!c.finite || c.n < 0) { bad = true; return; } if (c.n) { n += c.n; sol = sol || { ops: ops.map(o => o.slice()), val: c.sol }; } return; }
    const [k, t] = pos[i];
    for (const o of OPS4) { const o2 = ops.map(x => x.slice()); o2[k][t] = o; rec(i + 1, o2); }
  };
  rec(0, P.ops.map(o => o.slice()));
  return bad ? { n: -1, finite: false } : { n, finite: true, sol };
}
// the audit for one variant puzzle: 'ok' or the reason
function audit(P) {
  const r = P.rule;
  if (r === 'opblank') { const c = countOps(P); return c.n === 1 ? 'ok' : c.finite ? 'answers ' + c.n : 'unbounded'; }
  if (r === 'palette' || r === 'prime' || r === 'sameans') { const c = count(P); if (!c.finite) return 'unbounded'; if (c.n !== 1) return 'answers ' + c.n; if (!ruleOk(P, c.sol.map((x, v) => P.given[v] != null ? null : x))) return 'rule'; return 'ok'; }
  // no constraint of its own: the usual strict audit (tools/mathcross-audit.js)
  const D = E.DIFF[P.diff] || E.DIFF.hard, cap = D.max * 4;
  if (E.freeCells(P).length) return 'free';
  if (E.proveAll(P, cap)) return 'step';
  const c = E.countBrute(P, cap, P.meta.blanks <= 9 && cap <= 500, 3e6);
  if (c !== 1) return 'answers ' + c;
  // and the independent exact counter must agree
  const x = count(P, { rule: 'none' }); if (x.finite && x.n !== 1 && x.n >= 0) return 'count ' + x.n;
  return 'ok';
}

// ---------- the stored form ----------
// { c: engine code, o: 'k.t,k.t' blank operators, t: seconds (time limit) }
function decode(item, id) {
  const P = E.decode(item.c); P.rule = id; P.vid = id;
  if (item.o) P.opb = item.o.split(',').map(s => s.split('.').map(Number));
  if (item.t) P.limit = item.t * 1000;
  return P;
}
// a hint when the usual chain has nothing (rules whose deduction needs the rule): the selected (or first) empty blank, with its answer
function hint(P, cur, sel) {
  const h = E.hint(P, P.given.map((g, v) => g != null ? null : cur[v]));
  if (h) return h;   // the usual chain step first; the rule's answer only where the chain has nothing
  for (let v = 0; v < cur.length; v++) if (cur[v] != null && P.given[v] == null && cur[v] !== P.ans[v]) return { wrong: v };
  const B = E.model(P), v = sel != null && P.given[sel] == null && cur[sel] == null ? sel : P.given.findIndex((g, u) => g == null && cur[u] == null);
  if (v < 0) return null;
  return { v, x: P.ans[v], eqs: B.eqOf[v], depth: 1, rule: true };
}
const api = { LIST, BY, isPrime, opsWith, eqState, ruleOk, count, countOps, audit, decode, hint, OPS4 };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MathCrossVariants = api;
})(typeof window !== 'undefined' ? window : this);
