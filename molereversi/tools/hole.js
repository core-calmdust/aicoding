// rule-hole probes for the waves: node molereversi/tools/hole.js <test> <games> [rule json]
const E = require('../engine.js');
const [test, N, RJ] = process.argv.slice(2), n = +N || 100;
const rule = Object.assign({}, E.RULE, RJ ? JSON.parse(RJ) : {});
function run(A, B) {
  let sa = 0, T = 0, stall = 0, mv = 0, bw = 0;
  for (let g = 0; g < n; g++) {
    const ab = g % 2 === 0, X = ab ? A : B, Y = ab ? B : A;
    const r = E.selfplay(X.lv || 12, Y.lv || 12, 9000 + (g >> 1), { rule, overB: X, overW: Y });
    const black = r.win === 1 ? 1 : r.win === 0 ? .5 : 0; sa += ab ? black : 1 - black; bw += black; T += r.t; if (r.t >= 399) stall++; mv += r.hits[0] + r.hits[1];
  }
  return { A: +(sa / n).toFixed(3), black: +(bw / n).toFixed(3), t: +(T / n).toFixed(0), stall, moves: +(mv / n).toFixed(1) };
}
const L = 12, out = (k, v) => console.log(test, k, JSON.stringify(v));
if (test === 'hold') for (const h of [10, 30, 80]) out('hold' + h, run({ hold: h }, {}));
if (test === 'bothhold') out('both30', run({ hold: 30 }, { hold: 30 }));
if (test === 'idle') out('idle vs normal', run({ idle: 1 }, {}));
if (test === 'speed') out('.3 vs .8', run({ react: .3 }, { react: .8 }));
if (test === 'speed2') out('.3 vs 1.2', run({ react: .3 }, { react: 1.2 }));
if (test === 'late') for (const l of [.6, 1.2]) out('late' + l, run({ late: l }, {}));
if (test === 'slow') out('lv12 vs lv8', run({}, { lv: 8 }));
if (test === 'deny') out('deny1', run({ deny: 1 }, { deny: 0 }));
if (test === 'passby') for (const h of [30, 80]) out('passby' + h, run({ passby: h }, {}));
if (test === 'same') out('same', run({}, {}));
