/* キノコスイーパー — the lesson boards (手筋). For each lesson: three small positions (the first is shown as the example, then two to
   do), each a part of a board with some cells opened (and on some lessons, mushrooms already flagged), where the next deduction needs
   exactly the lesson's technique (engine.step finds nothing with an easier one) and decides 1–4 cells. Written to mines/lessons.json.
   Rows: '.' opened · '#' hidden safe · '*' hidden mushroom · 'F' a flagged mushroom (known). node mines/tools/gen-lessons.js */
const E = require('../engine.js'), fs = require('fs'), path = require('path');
const R = E.rng(20261204);
// [id, tech, w range, h range, hidden rows, density, flags share, test(b) extra]
const SPEC = [
  ['b1', 1, [4, 5], [4, 5], 'corner', .45, 0, b => b.f.mines.length >= 1 && b.f.mines.length >= b.f.safe.length],
  ['b2', 1, [4, 5], [4, 5], 'corner', .35, .7, b => b.f.safe.length >= 1 && b.flags >= 1],
  ['b3', 1, [5, 6], [4, 5], 2, .3, .5, b => b.f.safe.length >= 1 && b.f.mines.length >= 1],
  ['p1', 2, [5, 6], [3, 4], 1, .3, 0, b => /^11|11$/.test(b.row) && b.f.safe.length >= 1],
  ['p2', 2, [5, 6], [3, 4], 1, .35, 0, b => /12|21/.test(b.row) && b.f.mines.length >= 1],
  ['p3', 2, [5, 6], [4, 5], 2, .35, .3, b => b.big],
  ['c1', 3, [5, 6], [4, 5], 2, .35, .2, () => true],
  ['n1', 4, [4, 5], [4, 5], 2, .3, .3, () => true],
];
function board(w, h, hr, dens, fl) {
  const N = w * h, mines = new Uint8Array(N), open = new Uint8Array(N), flag = new Uint8Array(N);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, hid = hr === 'corner' ? (x >= w - 2 && y < 3) || (x >= w - 3 && y < 2) : y < hr;
    if (hid) { if (R() < dens) mines[i] = 1; } else open[i] = 1;
  }
  const P = E.finish({ w, h, s: 0, mines });
  let s0 = -1; for (let i = 0; i < N; i++) if (open[i]) { if (P.num[i] === 0 && P.nb[i].some(j => !open[j])) return null; if (s0 < 0) s0 = i; }
  if (!P.n) return null;
  P.s = s0;
  // flag some mushrooms that touch the opened area (known)
  let flags = 0;
  for (let i = 0; i < N; i++) if (mines[i] && P.nb[i].some(j => open[j]) && R() < fl) { flag[i] = 1; flags++; }
  const K = E.knowFrom(P, open); for (let i = 0; i < N; i++) if (flag[i]) K[i] = 2;
  return { P, K, open, flag, flags, w, h };
}
// tech 3 / 4: a small whole game, stopped where the solver first needs that technique (known mushrooms shown as flags)
function fromGame(tech) {
  const w = 5 + R.int(2), h = 5 + R.int(2), n = Math.round(w * h * (tech === 4 ? .22 : .24));
  const P = E.generate({ w, h, n, seed: (R() * 4294967296) >>> 0, maxTech: tech, tries: 4, minOpen: 4 }); if (!P) return null;
  const K = new Uint8Array(P.N); E.applyStep(P, K, { safe: [P.s], mines: [] });
  for (let g = 0; g < 200; g++) {
    const t = [1, 2, 3, 4].find(x => E.step(P, K, { maxTech: x })); if (!t) return null;
    const s = E.step(P, K, { maxTech: t });
    if (t === tech) {
      const open = new Uint8Array(P.N), flag = new Uint8Array(P.N); let flags = 0; for (let i = 0; i < P.N; i++) { if (K[i] === 1) open[i] = 1; if (K[i] === 2) { flag[i] = 1; flags++; } }
      return { P, K: new Uint8Array(K), open, flag, flags, w, h, s };
    }
    s.safe.forEach(i => { if (K[i] !== 1) E.applyStep(P, K, { safe: [i], mines: [] }); }); E.applyStep(P, K, { safe: [], mines: s.mines });
  }
  return null;
}
const out = {};
for (const [id, tech, wr, hr0, hidR, dens, fl, test] of SPEC) {
  const list = [], seen = new Set(), cand = [];
  const want = id[0] === 'b' ? 5 : 3;
  // (self-check / 独立レビュー「レッスン盤の見づらさ」) the chain and count lessons were whole small games with many scattered hidden cells and
  // up to eight numbers to read: now forty candidates are found and the three easiest to read are kept — few numbers to read, few
  // hidden cells, the hidden cells in one patch
  for (let k = 0; k < 400000 && list.length < want && cand.length < 40; k++) {
    const w = wr[0] + R.int(wr[1] - wr[0] + 1), h = hr0[0] + R.int(hr0[1] - hr0[0] + 1);
    const b = tech >= 3 ? fromGame(tech) : board(w, h, hidR, dens, fl); if (!b) continue;
    const t = [1, 2, 3, 4].find(x => E.step(b.P, b.K, { maxTech: x })); if (t !== tech) continue;
    const s = E.step(b.P, b.K, { maxTech: tech });
    b.f = E.forced(b.P, b.K, tech === 4); if (tech === 4) b.f = { safe: s.safe, mines: s.mines };
    const n = b.f.safe.length + b.f.mines.length; if (n < 1 || n > (tech === 1 ? 6 : 4)) continue;
    if (tech >= 3) { k += 200; }
    b.row = [...Array(b.w)].map((_, x) => b.P.num[Math.min(b.h - 1, typeof hidR === 'number' ? hidR : 2) * b.w + x]).join('');
    b.big = s.from && s.from.some(i => b.P.num[i] >= 2);
    if (!test(b)) continue;
    const rows = []; for (let y = 0; y < b.h; y++) { let r = ''; for (let x = 0; x < b.w; x++) { const i = y * b.w + x; r += b.open[i] ? '.' : b.flag[i] ? 'F' : b.P.mines[i] ? '*' : '#'; } rows.push(r); }
    const key = rows.join('/'); if (seen.has(key)) continue; seen.add(key);
    const item = { r: rows, from: s.from, n: tech === 4 ? b.P.n : undefined };
    if (tech < 3) { list.push(item); continue; }
    let hid = 0, edge = 0; for (let i = 0; i < b.P.N; i++) if (!b.open[i] && !b.flag[i]) { hid++; edge += b.P.nb[i].filter(j => !b.open[j] && !b.flag[j]).length ? 0 : 1; }
    cand.push([(s.from || []).length * 2 + hid + edge * 3, item]);
  }
  if (cand.length) cand.sort((a, b) => a[0] - b[0]).slice(0, want).forEach(c => list.push(c[1]));
  if (list.length < want) throw new Error(id + ': ' + list.length);
  out[id] = { k: tech, b: list };
  console.log(id, tech, list.map(x => x.r.join('/')).join('  |  '));
}
fs.writeFileSync(path.join(__dirname, '..', 'lessons.json'), JSON.stringify(out));
