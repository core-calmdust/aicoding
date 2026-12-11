// the level ladder: node molereversi/tools/ladder.js [games per pair] [seed]
// Plays points of the AI's strength knob s (engine.js prof) against their neighbours (1 and 2 steps apart), fits Elo
// (Bradley–Terry, s = 0 at 0), and prints the s of 20 levels with equal Elo steps → paste into engine.js LVS.
// Run pairs in parallel: node molereversi/tools/ladder.js pair <i> <j> <games> <seed>   (prints "i j scoreOfI")
// Neighbours alone compress the ends (two weak players mostly trade luck), so the pairs also include a fixed panel
// (s = .3, .6, .9: points 6, 12, 18) against every point: tools/pairs.sh writes the list.
const E = require('../engine.js');
const PTS = Array.from({ length: 21 }, (_, i) => i / 20);
function pair(i, j, n, seed) {
  let si = 0;
  for (let g = 0; g < n; g++) {
    const ib = g % 2 === 0, r = E.selfplay(1, 1, seed * 100000 + i * 1000 + j * 37 + g, { overB: { s: PTS[ib ? i : j] }, overW: { s: PTS[ib ? j : i] } });
    const black = r.win === 1 ? 1 : r.win === 0 ? .5 : 0; si += ib ? black : 1 - black;
  }
  return si / n;
}
const a = process.argv.slice(2);
if (a[0] === 'pair') { console.log(a[1], a[2], pair(+a[1], +a[2], +a[3], +a[4]).toFixed(4)); }
else if (a[0] === 'fit') {
  // stdin: lines "i j score n"
  const L = require('fs').readFileSync(0, 'utf8').trim().split('\n').map(l => l.trim().split(/\s+/).map(Number));
  const R = new Float64Array(21);
  for (let it = 0; it < 20000; it++) {
    const gr = new Float64Array(21);
    for (const [i, j, sc] of L) { const p = 1 / (1 + Math.pow(10, (R[j] - R[i]) / 400)), d = (Math.min(.97, Math.max(.03, sc)) - p); gr[i] += d; gr[j] -= d; }
    for (let k = 1; k < 21; k++) R[k] += gr[k] * 8;
    const z = R[0]; for (let k = 0; k < 21; k++) R[k] -= z;
  }
  console.log('Elo by s:', Array.from(R).map((x, k) => PTS[k].toFixed(2) + ':' + x.toFixed(0)).join(' '));
  // monotone envelope, then 20 levels evenly in Elo between s=0 and s=1
  const M = Array.from(R); for (let k = 1; k < 21; k++) M[k] = Math.max(M[k], M[k - 1] + .1);
  const top = M[20], out = [];
  for (let n = 0; n < 20; n++) { const e = top * n / 19; let k = 0; while (k < 19 && M[k + 1] < e) k++; const f = (e - M[k]) / Math.max(1e-9, M[k + 1] - M[k]); out.push(+(PTS[k] + (PTS[k + 1] - PTS[k]) * Math.max(0, Math.min(1, f))).toFixed(3)); }
  console.log('step Elo', (top / 19).toFixed(0), '→ win', (1 / (1 + Math.pow(10, -top / 19 / 400))).toFixed(3));
  console.log('LVS = [0, ' + out.join(', ') + ']');
}
