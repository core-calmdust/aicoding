// two AI profiles against each other: node molereversi/tools/vs.js '<json A>' '<json B>' <games> [rule json]
// A / B: { lv, react, jit, look, skip, err, deny } (lv = the base level, the rest override it)
const E = require('../engine.js');
const [ja, jb, n, rj] = process.argv.slice(2), A = JSON.parse(ja), B = JSON.parse(jb), rule = rj ? JSON.parse(rj) : undefined;
let sa = 0, sb = 0, T = 0;
for (let i = 0; i < +n; i++) {
  const ab = i % 2 === 0, X = ab ? A : B, Y = ab ? B : A;
  const r = E.selfplay(X.lv || 10, Y.lv || 10, 5000 + i, { rule, overB: X, overW: Y });
  const black = r.win === 1 ? 1 : r.win === 0 ? .5 : 0; sb += black; sa += ab ? black : 1 - black; T += r.t;
}
console.log(ja, 'vs', jb, '→ A', (sa / n).toFixed(3), 'black', (sb / n).toFixed(3), 't', (T / n).toFixed(0));
