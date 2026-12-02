/* さんすうクロス — candidate board shapes for the stage chapters and the daily puzzles (2026-12-02, tools only)
   trees(minEq, maxEq, maxW, maxH)  : every tree of one-operator equations (each new equation crosses the board at one cell),
                                       readable (no two number cells side by side unless they are in one equation), deduplicated
   withTails(base, add, maxW, maxH)  : a catalogue shape with 1..add tree equations hung on it
   variants(id | eqs)                : the shape in all its turned / mirrored forms (engine.transformShape), deduplicated
   The page never loads this: the stages store their shapes inside the puzzle code. */
const E = require('../mathcross/engine.js');
const key = eqs => JSON.stringify(E.normalize(eqs).map(e => e.join(',')).sort());
function readable(eqs) {
  const L = new Map();
  eqs.forEach((e, k) => E.eqNodes(e).forEach(([i, j], t) => { const s = i + ',' + j; if (!L.has(s)) L.set(s, []); L.get(s).push([k, t]); }));
  for (const s of L.keys()) {
    const [i, j] = s.split(',').map(Number);
    for (const [di, dj] of [[0, 1], [1, 0]]) {
      const n = (i + di) + ',' + (j + dj); if (!L.has(n)) continue;
      // neighbours must be consecutive cells of one equation
      const a = L.get(s), b = L.get(n);
      if (!a.some(([k, t]) => b.some(([k2, t2]) => k === k2 && Math.abs(t - t2) === 1))) return false;
    }
  }
  return true;
}
function fits(eqs, maxW, maxH) { const b = E.bounds(eqs); return b.w <= maxW && b.h <= maxH; }
function grow(start, add, maxW, maxH, n) {
  // add `add` more one-operator equations, each crossing exactly one existing cell (a tree branch)
  let level = new Map([[key(start), E.normalize(start)]]); const out = new Map(level);
  for (let s = 0; s < add; s++) {
    const next = new Map();
    for (const eqs of level.values()) {
      const nodes = new Set(); eqs.forEach(e => E.eqNodes(e).forEach(([i, j]) => nodes.add(i + ',' + j)));
      for (const s0 of nodes) {
        const [i, j] = s0.split(',').map(Number);
        for (const d of ['h', 'v']) for (let pos = 0; pos < (n || 3); pos++) {
          const e = d === 'h' ? [i, j - pos, 'h', 3] : [i - pos, j, 'v', 3];
          const others = E.eqNodes(e).filter(([a, b]) => !(a === i && b === j));
          if (others.some(([a, b]) => nodes.has(a + ',' + b))) continue;   // tree branch: one shared cell only
          const cand = eqs.concat([e]);
          if (!E.validShape(cand) || !fits(cand, maxW, maxH) || !readable(cand)) continue;
          const k = key(cand); if (!next.has(k) && !out.has(k)) next.set(k, E.normalize(cand));
        }
      }
    }
    for (const [k, v] of next) out.set(k, v);
    level = next;
  }
  return [...out.values()];
}
function trees(minEq, maxEq, maxW, maxH) {
  return grow([[0, 0, 'h', 3]], maxEq - 1, maxW, maxH).filter(s => s.length >= minEq && s.length <= maxEq);
}
function withTails(base, add, maxW, maxH) {
  const b = Array.isArray(base) ? base : E.SHAPES[base][0];
  return grow(b, add, maxW, maxH).filter(s => s.length > b.length);
}
function variants(id) {
  const b = Array.isArray(id) ? id : E.SHAPES[id][0], m = new Map();
  for (let s = 0; s < 8; s++) { const t = E.transformShape(b, s); if (E.validShape(t)) m.set(key(t), t); }
  return [...m.values()];
}
module.exports = { trees, withTails, variants, readable, key };
