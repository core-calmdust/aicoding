/* はちみつスイーパー（ハチの巣版、2026-12-05）— the hive's lesson boards: small hives (a hexagon of radius 3, a little comb) played by
   the solver from the honey drop until the first time the next deduction needs exactly the lesson's technique (nothing easier finds
   anything) and decides 1–4 cells (basic: up to 6). Known bees are shown as flowers. Written to mines/hive-lessons.json in the format of
   lessons.json plus the shape: { g, w, h, r: rows } with '.' opened · '#' hidden honey · '*' hidden bee · 'F' a flower on a bee ·
   '-' outside the shape. node mines/tools/gen-hive-lessons.js */
const E = require('../engine.js'), fs = require('fs'), path = require('path');
const R = E.rng(20261205);
// [id, tech, extra test on the position]
const SPEC = [
  ['b1', 1, b => b.s.mines.length >= 1 && !b.s.safe.length],
  ['b2', 1, b => b.s.safe.length >= 1 && !b.s.mines.length && b.flags >= 1],
  ['b3', 1, b => b.f.safe.length >= 1 && b.f.mines.length >= 1 && b.flags >= 1],
  ['p1', 2, b => b.s.safe.length >= 1],
  ['p2', 2, b => b.s.mines.length >= 1],
  ['p3', 2, b => b.flags >= 1],
  ['c1', 3, () => true],
  ['n1', 4, () => true],
];
const SHAPES = [['x', 7, 7], ['c', 6, 7], ['c', 7, 6], ['x', 9, 9], ['h', 9, 9]];
function fromGame(tech) {
  const [g, w, h] = SHAPES[R.int(SHAPES.length)], cells = w * h - E.geom(g, w, h).voids, n = Math.max(4, Math.round(cells * (.16 + R() * .08)));
  const P = E.generate({ w, h, g, n, seed: (R() * 4294967296) >>> 0, maxTech: 4, tries: 3, minOpen: 4 }); if (!P) return null;
  const K = E.blankK(P); E.applyStep(P, K, { safe: [P.s], mines: [] });
  for (let k = 0; k < 300; k++) {
    const t = [1, 2, 3, 4].find(x => E.step(P, K, { maxTech: x })); if (!t) return null;
    const s = E.step(P, K, { maxTech: t });
    if (t === tech && (tech > 1 || k >= 1)) {
      const open = new Uint8Array(P.N), flag = new Uint8Array(P.N); let flags = 0; for (let i = 0; i < P.N; i++) { if (K[i] === 1 && P.on[i]) open[i] = 1; if (K[i] === 2) { flag[i] = 1; flags++; } }
      const b = { P, K: new Uint8Array(K), open, flag, flags, w, h, g, s };
      if (R() < (tech === 1 ? .35 : .9)) return b;
    }
    s.safe.forEach(i => { if (K[i] !== 1) E.applyStep(P, K, { safe: [i], mines: [] }); }); E.applyStep(P, K, { safe: [], mines: s.mines });
  }
  return null;
}
const out = {};
for (const [id, tech, test] of SPEC) {
  const cand = [], seen = new Set(), want = id[0] === 'b' ? 5 : 3;
  for (let k = 0; k < 200000 && cand.length < 40; k++) {
    const b = fromGame(tech); if (!b) continue;
    b.f = E.forced(b.P, b.K, tech === 4); if (tech === 4) b.f = { safe: b.s.safe, mines: b.s.mines };
    const n = b.f.safe.length + b.f.mines.length; if (n < 1 || n > (tech === 1 ? 6 : 4)) continue;
    if (!test(b)) continue;
    const rows = []; for (let y = 0; y < b.h; y++) { let r = ''; for (let x = 0; x < b.w; x++) { const i = y * b.w + x; r += !b.P.on[i] ? '-' : b.open[i] ? '.' : b.flag[i] ? 'F' : b.P.mines[i] ? '*' : '#'; } rows.push(r); }
    const key = b.g + rows.join('/'); if (seen.has(key)) continue; seen.add(key);
    // easy to read: few numbers to look at, few hidden cells
    let hid = 0; for (let i = 0; i < b.P.N; i++) if (b.P.on[i] && !b.open[i] && !b.flag[i]) hid++;
    cand.push([(b.s.from || []).length * 2 + hid * .6, { g: b.g, w: b.w, h: b.h, r: rows, from: b.s.from, n: tech === 4 ? b.P.n : undefined }]);
  }
  if (cand.length < want) throw new Error(id + ': ' + cand.length);
  out[id] = { k: tech, b: cand.sort((a, b) => a[0] - b[0]).slice(0, want).map(c => c[1]) };
  console.log(id, tech, 'cands', cand.length, out[id].b.map(x => x.g + x.w + 'x' + x.h).join(' '));
}
fs.writeFileSync(path.join(__dirname, '..', 'hive-lessons.json'), JSON.stringify(out));
console.log('wrote hive-lessons.json');
