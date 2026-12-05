/* キノコスイーパー — builds stages.json: 20 chapters × 30 boards, every one solvable by reasoning alone from its start cell
   (checked by the solver in engine.js). Chapters follow the techniques: basic → pairs → chains → the count → masters.
   Inside a chapter the boards rise in difficulty D with a saw (every 5th a little peak, then a breath), like ひとふでライン.
   node mines/tools/gen-stages.js [--seed N]  → mines/stages.json
   node mines/tools/gen-stages.js --hive      → mines/hive.json（ハチの巣版の600面、2026-12-05：章ごとに3つの巣の形） */
const E = require('../engine.js'), fs = require('fs'), path = require('path');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const SEED = +(arg('--seed') || 1), HIVE = process.argv.includes('--hive'), FILE = HIVE ? 'hive.json' : 'stages.json';
// [w, h, n, maxTech, group, need(r)]
const CH = [
  // (独立レビュー 2026-12-04「序盤が自明」) even the first chapters ask for a few readings after the first tap
  // and the first tap opens at most 70 % of the safe cells (it opened 95 % on the first stages)
  [6, 7, 5, 1, 'b', (r, P) => r.cnt[1] >= 3 && r.clicks >= 3 && firstOpen(P) <= .7], [7, 8, 7, 1, 'b', (r, P) => r.cnt[1] >= 5 && r.clicks >= 4 && firstOpen(P) <= .7], [7, 9, 9, 1, 'b', (r, P) => r.cnt[1] >= 6 && r.clicks >= 5 && firstOpen(P) <= .7],
  [8, 9, 10, 2, 'p', r => r.cnt[2] >= 1], [8, 10, 12, 2, 'p', r => r.cnt[2] >= 2], [8, 11, 14, 2, 'p', r => r.cnt[2] >= 3], [9, 11, 16, 2, 'p', r => r.cnt[2] >= 3], [9, 12, 18, 2, 'p', r => r.cnt[2] >= 4],
  [9, 12, 19, 3, 'c', r => r.cnt[3] >= 1], [9, 13, 21, 3, 'c', r => r.cnt[3] >= 1], [10, 13, 24, 3, 'c', r => r.cnt[3] >= 1 && r.cnt[2] >= 4], [10, 14, 27, 3, 'c', r => r.cnt[3] >= 2],
  // (独立レビュー「章12→13で後退」) the count chapters are no smaller and no lighter than the chains before them
  [10, 14, 27, 4, 'n', r => r.cnt[4] >= 1 && r.cnt[2] + r.cnt[3] >= 6], [10, 14, 29, 4, 'n', r => r.cnt[4] >= 1 && r.cnt[2] + r.cnt[3] >= 5],
  [10, 15, 31, 4, 'x', r => r.cnt[2] + r.cnt[3] >= 6], [10, 15, 33, 4, 'x', r => r.cnt[2] + r.cnt[3] >= 7], [10, 16, 35, 4, 'x', r => r.cnt[2] + r.cnt[3] >= 8],
  [10, 17, 38, 4, 'x', r => r.cnt[2] + r.cnt[3] >= 9], [10, 18, 40, 4, 'x', r => r.cnt[2] + r.cnt[3] >= 10], [10, 18, 42, 4, 'x', r => r.cnt[2] + r.cnt[3] >= 11 && r.cnt[3] >= 2],
];
const firstOpen = P => { const st = E.newState(P); E.reveal(P, st, P.s); return (st.opened - (P.voids || 0)) / P.safe; };
// the hive (2026-12-05): each chapter names its three shapes [g, w, h] and one density (bees per cell); hexagonal cells have six
// neighbours, so the same reasoning needs a little more density than on squares. Never wider than 10 (comb) / 11 (round shapes)
// cells: a 390 px phone keeps cells of 35 px and more.
const cellsOf = (g, w, h) => w * h - E.geom(g, w, h).voids;
const CHH = [
  [[['c', 7, 9], ['x', 7, 7], ['c', 8, 8]], .12, 1, 'b', (r, P) => r.cnt[1] >= 3 && r.clicks >= 3 && firstOpen(P) <= .7],
  [[['c', 8, 10], ['x', 9, 9], ['h', 9, 9]], .13, 1, 'b', (r, P) => r.cnt[1] >= 5 && r.clicks >= 4 && firstOpen(P) <= .7],
  [[['c', 8, 11], ['f', 11, 11], ['x', 9, 9]], .14, 1, 'b', (r, P) => r.cnt[1] >= 6 && r.clicks >= 5 && firstOpen(P) <= .7],
  [[['c', 8, 11], ['x', 9, 9], ['h', 11, 10]], .15, 2, 'p', r => r.cnt[2] >= 1],
  [[['c', 9, 12], ['d', 11, 11], ['f', 11, 11]], .165, 2, 'p', r => r.cnt[2] >= 1],
  [[['c', 9, 12], ['x', 11, 11], ['h', 11, 10]], .175, 2, 'p', r => r.cnt[2] >= 1 && r.cnt[1] >= 12],
  [[['c', 9, 13], ['d', 11, 11], ['x', 11, 11]], .18, 2, 'p', r => r.cnt[2] >= 1 && r.cnt[1] >= 14],
  [[['c', 9, 13], ['f', 11, 11], ['h', 11, 10]], .19, 2, 'p', r => r.cnt[2] >= 2 || (r.cnt[2] >= 1 && r.cnt[1] >= 18)],
  [[['c', 9, 13], ['x', 11, 11], ['d', 11, 11]], .19, 3, 'c', r => r.cnt[3] >= 1 || r.cnt[2] >= 2],
  [[['c', 10, 14], ['h', 11, 10], ['x', 11, 11]], .195, 3, 'c', r => r.cnt[3] >= 1 || r.cnt[2] >= 2],
  [[['c', 10, 14], ['d', 11, 11], ['f', 11, 11]], .2, 3, 'c', r => r.cnt[3] >= 1 || r.cnt[2] >= 2],
  [[['c', 10, 15], ['x', 11, 11], ['h', 11, 10]], .205, 3, 'c', r => r.cnt[3] >= 1 || r.cnt[2] >= 2],
  [[['c', 10, 15], ['d', 11, 11], ['x', 11, 11]], .19, 4, 'n', r => r.cnt[4] >= 1 && r.cnt[1] >= 16],
  [[['c', 10, 16], ['h', 11, 10], ['x', 11, 11]], .195, 4, 'n', r => r.cnt[4] >= 1 && r.cnt[2] + r.cnt[3] >= 1],
  [[['c', 10, 16], ['x', 11, 11], ['d', 11, 11]], .2, 4, 'x', r => r.cnt[4] + r.cnt[2] + r.cnt[3] >= 2],
  [[['c', 10, 16], ['f', 11, 11], ['h', 11, 10]], .2, 4, 'x', r => r.cnt[4] + r.cnt[2] + r.cnt[3] >= 2],
  [[['c', 10, 17], ['x', 11, 11], ['d', 11, 11]], .205, 4, 'x', r => r.cnt[4] + r.cnt[2] + r.cnt[3] >= 2],
  [[['c', 10, 17], ['h', 11, 10], ['x', 11, 11]], .21, 4, 'x', r => r.cnt[4] + r.cnt[2] + r.cnt[3] >= 2],
  [[['c', 10, 18], ['d', 11, 11], ['x', 11, 11]], .215, 4, 'x', r => r.cnt[4] + r.cnt[2] + r.cnt[3] >= 2],
  [[['c', 10, 18], ['x', 11, 11], ['h', 11, 10]], .22, 4, 'x', r => r.cnt[4] + r.cnt[2] + r.cnt[3] >= 2],
];
// --only 1,2,3: build just these chapters, keep the others from the current stages.json
const ONLY = arg('--only') ? arg('--only').split(',').map(Number) : null;
const OLD = ONLY ? JSON.parse(fs.readFileSync(path.join(__dirname, '..', FILE), 'utf8')) : null;
const PER = 30, CAND = 90;
const S = require('./similar.js');
// (2026-12-04 COMMON 追記「似た問題の連続」) every chapter has three board shapes — its own size, one taller and narrower, one wider
// and shorter, with about the same density — so neighbours differ at a glance; the order then avoids stages alike (similar.js)
const shapes = (w, h, n) => { const d = n / (w * h), sh = [[w, h, n]];
  const a = [w - 1, Math.min(18, h + 1)], b = [Math.min(10, w + 1), h - 1];   // never taller than 18 rows (phones: 19 rows made the cells under 30 px on a 360 px screen) if (b[0] === w) { b[0] = w; b[1] = h - 2; }
  [a, b].forEach(([W, H]) => sh.push([W, H, Math.max(4, Math.round(W * H * d))])); return sh; };
const out = { v: HIVE ? 1 : 2, chapters: [] };
const LIST = HIVE ? CHH.map(([sh, dens, maxTech, g, need]) => [sh, dens, maxTech, g, need]) : CH;
const seenM = new Set();
LIST.forEach((row, ci) => {
  const [w, h, n, maxTech, g, need] = HIVE ? [row[0][0][1], row[0][0][2], 0, row[2], row[3], row[4]] : row;
  if (ONLY && !ONLY.includes(ci + 1)) { out.chapters.push(OLD.chapters[ci]); OLD.chapters[ci].s.forEach(J => seenM.add(J.m + J.w)); return; }
  const cands = []; let seed = E.hash((HIVE ? 'mines-hive:' : 'mines-stage:') + SEED + ':' + ci), tries = 0;
  const SH = HIVE ? row[0].map(([G, W, H]) => [W, H, Math.max(4, Math.round(cellsOf(G, W, H) * row[1])), G]) : shapes(w, h, n);
  SH.forEach(([W, H, Nn, Gs], si) => { let got = 0; tries = 0;
    while (got < CAND / 3 && tries < (HIVE ? 30000 : CAND * 14)) {
      tries++; seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const P = E.generate({ w: W, h: H, g: Gs || '', n: Nn, seed, maxTech, tries: 8, accept: (P0, r) => (!need || need(r, P0)) && (maxTech > 1 || r.cnt[2] === 0) });
      if (!P) continue;
      const J = E.pack(P); if (seenM.has(J.m + W + (Gs || ''))) continue; seenM.add(J.m + W + (Gs || ''));
      const r = E.solveFrom(P), M = E.metrics(P, r);
      J.d = M.D; J.k = M.k; J.c = M.clicks; J.tm = Math.round(E.parTime(P, r) / 100); J.sh = si;
      cands.push(J); got++;
    } });
  if (cands.length < PER) throw new Error('chapter ' + (ci + 1) + ': only ' + cands.length);
  // pick 30 spread over the difficulty range, ten of each shape (quantiles inside each shape)
  const uniq = [];
  for (let si = 0; si < 3; si++) { const cs = cands.filter(c => c.sh === si).sort((a, b) => a.d - b.d), want = PER / 3;
    for (let k = 0; k < want && cs.length; k++) { const c = cs[Math.round(k * (cs.length - 1) / Math.max(1, want - 1) * .92)]; if (!uniq.includes(c)) uniq.push(c); }
    cs.forEach(c => { if (uniq.filter(u => u.sh === si).length < want && !uniq.includes(c)) uniq.push(c); }); }
  const extra = cands.filter(c => !uniq.includes(c)); while (uniq.length < PER) uniq.push(extra.shift());
  uniq.sort((a, b) => a.d - b.d);
  // the order (独立レビュー「のこぎり形が未実装」): a saw over the difficulty — in each block of five, four rising stages and then a peak
  // taken from a little further up (the 7th of the sorted ten that the block and the next share), so the next block starts below
  // that peak (a breath). Inside each block the four are put in the order least alike to their neighbours (similar.js), mostly rising.
  const PK = [6, 11, 16, 21, 26, 29], regs = uniq.filter((_, k) => !PK.includes(k)), order = [];
  const perms = a => a.length < 2 ? [a] : a.flatMap((x, k) => perms(a.filter((_, q) => q !== k)).map(r => [x, ...r]));
  for (let b = 0; b < PER / 5; b++) {
    const four = regs.slice(b * 4, b * 4 + 4), peak = uniq[PK[b]];
    let best = null, bv = 1e9;
    perms(four).forEach(pm => { const seq = [...order.slice(-2), ...pm, peak]; let v = 0;
      for (let q = Math.min(2, order.length); q < seq.length; q++) { if (q >= 1) v += S.sim(seq[q - 1], seq[q]); if (q >= 2) v += .5 * S.sim(seq[q - 2], seq[q]); }
      for (let q = 1; q < pm.length; q++) if (pm[q].d < pm[q - 1].d) v += .12;   // mostly rising
      if (v < bv) { bv = v; best = pm; } });
    // the breath: the block opens with its easiest stage, below the peak before it
    if (b) { const lo = best.reduce((m, c, k) => c.d < best[m].d ? k : m, 0); if (best[0].d >= order[order.length - 1].d) best.unshift(best.splice(lo, 1)[0]); }
    order.push(...best, peak);
  }
  // ties of D can leave a block starting level with the peak before it: then that peak trades places with the hardest of the next
  // block's four (still a peak, now higher), and the next block opens with its easiest
  for (let pass = 0; pass < 3; pass++) for (let b = 1; b < PER / 5; b++) {
    const pk = b * 5 - 1; if (order[b * 5].d < order[pk].d) continue;
    let hi = b * 5; for (let q = b * 5; q < b * 5 + 4; q++) if (order[q].d > order[hi].d) hi = q;
    if (order[hi].d > order[pk].d) { const t = order[pk]; order[pk] = order[hi]; order[hi] = t; }
    let lo = b * 5; for (let q = b * 5; q < b * 5 + 4; q++) if (order[q].d < order[lo].d) lo = q;
    const m = order.splice(lo, 1)[0]; order.splice(b * 5, 0, m);
    const blk = order.slice(b * 5, b * 5 + 5); let top = 0; blk.forEach((c, k) => { if (c.d > blk[top].d) top = k; }); if (top !== 4) { const x = order.splice(b * 5 + top, 1)[0]; order.splice(b * 5 + 4, 0, x); }
  }
  order.forEach(J => { delete J.sh; });
  const st = S.seqStats(order);
  out.chapters.push(HIVE ? { g, s: order } : { g, w, h, n, s: order });
  console.log('ch', ci + 1, g, SH.map(x => x.join(':')).join(' '), 'cands', cands.length, 'D', order[0].d, '→', order[PER - 1].d, 'sim', st.mean.toFixed(2), st.max.toFixed(2));
});
fs.writeFileSync(path.join(__dirname, '..', FILE), JSON.stringify(out));
console.log('wrote', FILE, fs.statSync(path.join(__dirname, '..', FILE)).size, 'bytes');
