// node ladderstat.js name [name2 ...] : combine /tmp/hf/exp/<name>.<1|2>.jsonl (ladder.js; files of several names are joined
// row by row when their reference and deals are the same). Prints each config's mean vs the reference ± SE, and the difference
// to the previous row ± SE paired on the same deals (the per-deal differences).
const fs = require('fs');
const acc = {};
for (const name of process.argv.slice(2)) for (const i of [1, 2]) {
  const f = `/tmp/hf/exp/${name}.${i}.jsonl`; if (!fs.existsSync(f)) continue;
  const L = fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean); if (!L.length) continue;
  for (const r of JSON.parse(L[L.length - 1]).rows) { const a = acc[r.name] || (acc[r.name] = { v: {}, ms: 0, mv: 0, max: 0 }); a.v[i] = r.v; a.ms += r.ms; a.mv += r.mv; a.max = Math.max(a.max, r.max); }
}
const st = x => { const n = x.length, m = x.reduce((a, b) => a + b, 0) / n, q = x.reduce((a, b) => a + b * b, 0) / n; return [m, Math.sqrt(Math.max(0, q - m * m) / n), n]; };
const f2 = x => (x >= 0 ? '+' : '') + x.toFixed(2);
let prev = null;
for (const [k, a] of Object.entries(acc)) {
  const [m, se, n] = st([...(a.v[1] || []), ...(a.v[2] || [])]);
  let d = '';
  if (prev) { const ds = []; for (const i of [1, 2]) { const x = a.v[i] || [], y = prev.v[i] || []; for (let j = 0; j < Math.min(x.length, y.length); j++) ds.push(x[j] - y[j]); } const [dm, dse] = st(ds); d = `   step ${f2(dm)} ± ${dse.toFixed(2)}`; }
  console.log(`${k.padEnd(12)} ${f2(m)} ± ${se.toFixed(2)}  (n=${n}, ${(a.ms / a.mv).toFixed(1)}ms/move, max ${a.max}ms)${d}`);
  prev = a;
}
