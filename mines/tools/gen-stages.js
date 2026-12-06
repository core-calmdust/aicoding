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
  // (2026-12-06 独立レビュー8「スマホのクラシック 10×18 でマスが28px」) the masters keep to 15 rows (a 390 px phone: 33 px cells) and
  // grow harder by density instead
  [10, 15, 31, 4, 'x', r => r.cnt[2] + r.cnt[3] >= 6], [10, 15, 33, 4, 'x', r => r.cnt[2] + r.cnt[3] >= 7], [10, 15, 34, 4, 'x', r => r.cnt[2] + r.cnt[3] >= 8],
  [10, 15, 35, 4, 'x', r => r.cnt[2] + r.cnt[3] >= 9], [10, 15, 36, 4, 'x', r => r.cnt[2] + r.cnt[3] >= 10], [10, 15, 37, 4, 'x', r => r.cnt[2] + r.cnt[3] >= 10 && r.cnt[3] >= 1],
];
const firstOpen = P => { const st = E.newState(P); E.reveal(P, st, P.s); return (st.opened - (P.voids || 0)) / P.safe; };
// the hive (2026-12-05): each chapter names its three shapes [g, w, h] and one density (bees per cell); hexagonal cells have six
// neighbours, so the same reasoning needs a little more density than on squares. Never wider than 10 (comb) / 11 (round shapes)
// cells: a 390 px phone keeps cells of 35 px and more.
const cellsOf = (g, w, h) => w * h - E.geom(g, w, h).voids;
// (2026-12-05 独立レビュー「巣の後半が難しくならない」: 基本の読み以外の手が 1〜2 のまま) every chapter now names the least number of
// non-basic steps a board must need (pairs 4〜5, chains 6〜7, the count and the masters 10), the density climbs to 0.26〜0.28,
// a count chapter's board uses the count before its last step, and the late chapters are long combs (the round shapes, ~90 cells, top
// out near 9 such steps). A board that falls short is climbed toward it (climb(): one bee moved at a time while it stays solvable
// without a guess from the start).
const hardN = r => r.cnt[2] + r.cnt[3] + r.cnt[4];
const cnt4early = r => r.steps.some((s, k) => s.tech === 4 && k < r.steps.length - 1);
const CHH = [
  [[['c', 7, 9], ['x', 7, 7], ['c', 8, 8]], .12, 1, 'b', (r, P) => r.cnt[1] >= 3 && r.clicks >= 3 && firstOpen(P) <= .7, 0],
  [[['c', 8, 10], ['x', 9, 9], ['h', 9, 9]], .13, 1, 'b', (r, P) => r.cnt[1] >= 5 && r.clicks >= 4 && firstOpen(P) <= .7, 0],
  [[['c', 8, 11], ['f', 11, 11], ['x', 9, 9]], .14, 1, 'b', (r, P) => r.cnt[1] >= 6 && r.clicks >= 5 && firstOpen(P) <= .7, 0],
  [[['c', 8, 11], ['x', 9, 9], ['h', 11, 10]], .17, 2, 'p', r => hardN(r) >= 4, 4],
  [[['c', 9, 12], ['d', 11, 11], ['c', 8, 13]], .18, 2, 'p', r => hardN(r) >= 4, 4],
  [[['c', 9, 12], ['x', 11, 11], ['h', 11, 10]], .19, 2, 'p', r => hardN(r) >= 5, 5],
  [[['c', 9, 13], ['d', 11, 11], ['x', 11, 11]], .2, 2, 'p', r => hardN(r) >= 5, 5],
  [[['c', 9, 13], ['c', 10, 12], ['c', 8, 14]], .21, 2, 'p', r => hardN(r) >= 5, 5],
  [[['c', 9, 13], ['x', 11, 11], ['c', 10, 14]], .22, 3, 'c', r => r.cnt[3] >= 1 && hardN(r) >= 6, 6],
  [[['c', 10, 14], ['h', 11, 10], ['c', 10, 15]], .23, 3, 'c', r => r.cnt[3] >= 1 && hardN(r) >= 6, 6],
  [[['c', 10, 14], ['c', 9, 15], ['c', 10, 15]], .24, 3, 'c', r => r.cnt[3] >= 1 && hardN(r) >= 7, 7],
  [[['c', 10, 15], ['c', 9, 16], ['c', 10, 16]], .25, 3, 'c', r => r.cnt[3] >= 1 && hardN(r) >= 7, 7],
  [[['c', 10, 15], ['c', 10, 16], ['c', 9, 17]], .26, 4, 'n', r => cnt4early(r) && hardN(r) >= 10, 10],
  [[['c', 10, 16], ['c', 9, 17], ['c', 10, 17]], .26, 4, 'n', r => cnt4early(r) && hardN(r) >= 10, 10],
  [[['c', 10, 16], ['c', 10, 17], ['c', 9, 18]], .26, 4, 'x', r => hardN(r) >= 10, 10],
  [[['c', 10, 16], ['c', 9, 18], ['c', 10, 17]], .27, 4, 'x', r => hardN(r) >= 10, 10],
  [[['c', 10, 17], ['c', 10, 16], ['c', 9, 18]], .27, 4, 'x', r => hardN(r) >= 10, 10],
  [[['c', 10, 17], ['c', 9, 18], ['c', 10, 18]], .27, 4, 'x', r => hardN(r) >= 10, 10],
  [[['c', 10, 18], ['c', 10, 17], ['c', 10, 16]], .28, 4, 'x', r => hardN(r) >= 10, 10],
  [[['c', 10, 18], ['c', 10, 16], ['c', 10, 17]], .28, 4, 'x', r => hardN(r) >= 10, 10],
];
function climb(P0, maxTech, need, seed, iters) {
  const R = E.rng(seed >>> 0), N = P0.N, keep = new Uint8Array(N); keep[P0.s] = 1; P0.nb[P0.s].forEach(j => { keep[j] = 1; });
  const minOpen = Math.max(8, Math.ceil(P0.safe * 0.145)), score = r => hardN(r) * 4 + Math.min(2, r.cnt[3]) + (cnt4early(r) ? 2 : 0);
  let P = P0, r = E.solveFrom(P, { maxTech }), sc = score(r);
  for (let it = 0; it < iters; it++) {
    if (need(r, P)) return P;
    const mines = P.mines.slice(), ms = [], fr = []; for (let i = 0; i < N; i++) { if (P.on && !P.on[i]) continue; if (mines[i]) ms.push(i); else if (!keep[i]) fr.push(i); }
    const x = ms[R.int(ms.length)], y = fr[R.int(fr.length)]; mines[x] = 0; mines[y] = 1;
    const Q = E.finish({ w: P.w, h: P.h, g: P.g, s: P.s, mines });
    if (firstOpen(Q) * Q.safe < minOpen) continue;
    const r2 = E.solveFrom(Q, { maxTech }); if (!r2.ok) continue;
    const s2 = score(r2); if (s2 >= sc) { P = Q; r = r2; sc = s2; }
  }
  return need(r, P) ? P : null;
}
// (2026-12-06 独立レビュー2「巣の類似度が基準超え」) the hive's order: boards up to 8 places apart swap while that makes neighbours less
// alike (the chapter still rises: the first third stays easier than the last, test.js) — the same shape twice in a row costs, three most
function hiveOrder(list) {
  const L = list.slice(), shp = J => (J.g || '') + J.w + 'x' + J.h;
  const cost = a => { let v = 0; for (let k = 0; k < 3; k++) { const m = a.slice(k * 10, k * 10 + 10).reduce((x, J) => x + J.d, 0) / 10; if (k && m < a.slice(k * 10 - 10, k * 10).reduce((x, J) => x + J.d, 0) / 10) v += 5; } for (let q = 1; q < a.length; q++) { const x = S.sim(a[q - 1], a[q]); v += x + (x > .85 ? 2 : 0) + (shp(a[q - 1]) === shp(a[q]) ? .6 : 0); if (q >= 2) v += .5 * S.sim(a[q - 2], a[q]) + (shp(a[q]) === shp(a[q - 1]) && shp(a[q]) === shp(a[q - 2]) ? 3 : 0); } return v; };
  let c0 = cost(L);
  for (let pass = 0; pass < 40; pass++) { let moved = false;
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { if (j - i > 8) continue;
      const t = L[i]; L[i] = L[j]; L[j] = t; const c1 = cost(L); if (c1 < c0 - 1e-9) { c0 = c1; moved = true; } else { L[j] = L[i]; L[i] = t; } }
    if (!moved) break; }
  return L;
}
// --only 1,2,3: build just these chapters, keep the others from the current stages.json
const ONLY = arg('--only') ? arg('--only').split(',').map(Number) : null;
const OLD = ONLY ? JSON.parse(fs.readFileSync(path.join(__dirname, '..', FILE), 'utf8')) : null;
const PER = 30, CAND = 90;
const S = require('./similar.js');
if (HIVE && process.argv.includes('--reorder')) {   // node mines/tools/gen-stages.js --hive --reorder [--in file]: only the order of the hive.json boards
  const F = arg('--in') || path.join(__dirname, '..', FILE), J = JSON.parse(fs.readFileSync(F, 'utf8'));
  J.chapters.forEach(C => { C.s = hiveOrder(C.s); });
  fs.writeFileSync(arg('--out') || path.join(__dirname, '..', FILE), JSON.stringify(J)); process.exit(0);
}
// (2026-12-04 COMMON 追記「似た問題の連続」) every chapter has three board shapes — its own size, one taller and narrower, one wider
// and shorter, with about the same density — so neighbours differ at a glance; the order then avoids stages alike (similar.js)
const shapes = (w, h, n) => { const d = n / (w * h), sh = [[w, h, n]];
  const a = [w - 1, Math.min(15, h + 1)], b = [Math.min(10, w + 1), h - 1];   // never taller than 18 rows (phones: 19 rows made the cells under 30 px on a 360 px screen) if (b[0] === w) { b[0] = w; b[1] = h - 2; }
  [a, b].forEach(([W, H]) => sh.push([W, H, Math.max(4, Math.round(W * H * d))])); return sh; };
const out = { v: HIVE ? 1 : 2, chapters: [] };
const LIST = HIVE ? CHH : CH;
const seenM = new Set();
LIST.forEach((row, ci) => {
  const [w, h, n, maxTech, g, need] = HIVE ? [row[0][0][1], row[0][0][2], 0, row[2], row[3], row[4]] : row, TGT = HIVE ? row[5] : 0;
  if (ONLY && !ONLY.includes(ci + 1)) { out.chapters.push(OLD.chapters[ci]); OLD.chapters[ci].s.forEach(J => seenM.add(J.m + J.w)); return; }
  const cands = []; let seed = E.hash((HIVE ? 'mines-hive:' : 'mines-stage:') + SEED + ':' + ci), tries = 0;
  const SH = HIVE ? row[0].map(([G, W, H]) => [W, H, Math.max(4, Math.round(cellsOf(G, W, H) * row[1])), G]) : shapes(w, h, n);
  SH.forEach(([W, H, Nn, Gs], si) => { let got = 0; tries = 0;
    while (got < (HIVE && TGT ? 10 : CAND / 3) && tries < (HIVE ? (TGT ? 700 : 30000) : CAND * 14)) {
      tries++; seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      let P = E.generate({ w: W, h: H, g: Gs || '', n: Nn, seed, maxTech, tries: 8, accept: (P0, r) => (!need || need(r, P0)) && (maxTech > 1 || r.cnt[2] === 0) });
      if (!P && HIVE && TGT) { const P1 = E.generate({ w: W, h: H, g: Gs || '', n: Nn, seed, maxTech, tries: 8 }); if (P1) P = climb(P1, maxTech, need, seed, 2500); }
      if (!P) continue;
      const J = E.pack(P); if (seenM.has(J.m + W + (Gs || ''))) continue; seenM.add(J.m + W + (Gs || ''));
      const r = E.solveFrom(P), M = E.metrics(P, r);
      J.d = M.D; J.k = M.k; J.c = M.clicks; J.tm = Math.round(E.parTime(P, r) / 100); J.sh = si;
      cands.push(J); got++;
    } });
  // (hive, a share of hard steps) a round shape that seldom reaches the chapter's share leaves its places to the chapter's comb
  if (HIVE && TGT) { const [W, H, Nn, Gs] = SH[0]; let more = 0;
    while (cands.length < PER && more < 3000) { more++; seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      let P = E.generate({ w: W, h: H, g: Gs || '', n: Nn, seed, maxTech, tries: 8, accept: (P0, r) => need(r, P0) });
      if (!P) { const P1 = E.generate({ w: W, h: H, g: Gs || '', n: Nn, seed, maxTech, tries: 8 }); if (P1) P = climb(P1, maxTech, need, seed, 2500); }
      if (!P) continue; const J = E.pack(P); if (seenM.has(J.m + W + (Gs || ''))) continue; seenM.add(J.m + W + (Gs || ''));
      const r = E.solveFrom(P), M = E.metrics(P, r); J.d = M.D; J.k = M.k; J.c = M.clicks; J.tm = Math.round(E.parTime(P, r) / 100); J.sh = 0; cands.push(J); } }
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
  out.chapters.push(HIVE ? { g, s: hiveOrder(order) } : { g, w, h, n, s: order });
  console.log('ch', ci + 1, g, SH.map(x => x.join(':')).join(' '), 'cands', cands.length, 'D', order[0].d, '→', order[PER - 1].d, 'sim', st.mean.toFixed(2), st.max.toFixed(2));
});
fs.writeFileSync(arg('--out') || path.join(__dirname, '..', FILE), JSON.stringify(out));   // --out: another file (a second worker on other chapters)
console.log('wrote', FILE, fs.statSync(path.join(__dirname, '..', FILE)).size, 'bytes');
