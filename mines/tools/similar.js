/* キノコスイーパー — how alike two stages feel (COMMON 追記 2026-12-04「似た問題の連続」): 0 = nothing in common, 1 = the same board.
   What a player notices first: the board's shape (size, mushroom count), where the start sprout is (corner / edge / middle and
   which side), how much the first tap opens, which technique is needed, the difficulty, and — on boards of one size — the same
   mushrooms in the same places. Used by gen-stages.js to order the stages and by test.js to check them.
   sim(a, b) with a, b = packed boards (stages.json) */
const E = require('../engine.js');
const cache = new WeakMap();
function feat(J) {
  if (cache.has(J)) return cache.get(J);
  const P = E.parse(J), st = E.newState(P), x = J.s[0] / Math.max(1, J.w - 1), y = J.s[1] / Math.max(1, J.h - 1);
  E.reveal(P, st, P.s);
  const zone = (x < .34 ? 0 : x > .66 ? 2 : 1) + 3 * (y < .34 ? 0 : y > .66 ? 2 : 1);
  const F = { g: J.g || '', w: J.w, h: J.h, n: P.n, zone, open: (st.opened - (P.voids || 0)) / P.safe, k: J.k || 1, d: J.d || 0, mines: P.mines };
  cache.set(J, F); return F;
}
function sim(a, b) {
  const A = feat(a), B = feat(b), same = A.g === B.g && A.w === B.w && A.h === B.h;
  let s = 0;
  s += .3 * (same ? (A.n === B.n ? 1 : .7) : 0);
  s += .2 * (A.zone === B.zone ? 1 : (A.zone % 3 === B.zone % 3 || ((A.zone / 3) | 0) === ((B.zone / 3) | 0)) ? .4 : 0);
  s += .15 * Math.max(0, 1 - Math.abs(A.open - B.open) * 5);
  s += .1 * (A.k === B.k ? 1 : 0);
  s += .1 * Math.max(0, 1 - Math.abs(A.d - B.d) / 3);
  if (same) { let both = 0, any = 0; for (let i = 0; i < A.mines.length; i++) { if (A.mines[i] && B.mines[i]) both++; if (A.mines[i] || B.mines[i]) any++; } s += .15 * (any ? both / any : 0) * 3; }
  return Math.min(1, s);
}
// the neighbours of a sequence: mean and max of sim(s[i], s[i+1]) and of sim(s[i], s[i+2])
function seqStats(list) {
  let m1 = 0, x1 = 0, m2 = 0; for (let i = 0; i + 1 < list.length; i++) { const v = sim(list[i], list[i + 1]); m1 += v; x1 = Math.max(x1, v); if (i + 2 < list.length) m2 += sim(list[i], list[i + 2]); }
  return { mean: m1 / Math.max(1, list.length - 1), max: x1, mean2: m2 / Math.max(1, list.length - 2) };
}
module.exports = { sim, feat, seqStats };
