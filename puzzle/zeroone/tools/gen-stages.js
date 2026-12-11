#!/usr/bin/env node
/* ゼロイチならべ — build stages.json: 36 LEVEL × 50 STAGE (1800).
   node zeroone/tools/gen-stages.js [--level N] [--merge] [--pool N]
   For each level: make many candidates (engine.generate with the level's sizes and techniques), keep the ones a person can solve with
   the level's techniques that need its top one and pass its quality bar, then choose 50 spread over the level's difficulty band (from
   the level before's median up), in blocks of five that rise to a tougher fifth, neighbours of other sizes. LEVEL 1 starts with five
   small 4 × 4 teaching boards. Every stage gets its ★3 target time (tm). --level N writes /tmp/zeroone-gen/N.json; --merge joins them. */
const path = require('path'), fs = require('fs');
const E = require(path.join(__dirname, '..', 'engine.js'));
const Q = require(path.join(__dirname, 'quality.js'));
const args = process.argv.slice(2), arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = arg('--out', path.join(__dirname, '..', 'stages.json')), POOL = +arg('--pool', 85);
/* g: the group (入門 a, 初級 b, 中級 c, 上級 d, 達人 e, 名人 f); sz: the sizes a level mixes (w × h, both even); maxT / needT: the
   techniques (1 ならび, 2 かず, 3 れつ, 4 ちがう, 5 もしも); minHard: rounds of れつ or harder; trials: rounds of もしも; maxDepth: the
   longest chase of もしも; minQ: the quality bar */
const S6 = [[6, 6]], S68 = [[6, 6], [6, 8], [8, 8]], S8 = [[8, 8], [8, 10]], S10 = [[8, 10], [10, 10], [10, 12]], S12 = [[10, 10], [10, 12], [10, 14]];
const LV = [
  { g: 'a', sz: S6, maxT: 1, needT: 1, minQ: 55, keep: .04 },
  { g: 'a', sz: S6, maxT: 2, needT: 1, minQ: 62 },
  { g: 'a', sz: S6, maxT: 2, needT: 2, minQ: 66 },
  { g: 'a', sz: [[6, 6], [6, 8]], maxT: 2, needT: 2, minQ: 70 },
  { g: 'a', sz: S68, maxT: 2, needT: 2, minQ: 72 },
  { g: 'a', sz: [[6, 8], [8, 8]], maxT: 2, needT: 2, minQ: 74 },
  { g: 'b', sz: S68, maxT: 3, needT: 3, minQ: 74 },
  { g: 'b', sz: [[6, 8], [8, 8]], maxT: 3, needT: 3, minQ: 76 },
  { g: 'b', sz: S8, maxT: 3, needT: 3, minQ: 78 },
  { g: 'b', sz: S8, maxT: 3, needT: 3, minHard: 2, minQ: 78 },
  { g: 'b', sz: [[8, 10], [10, 10]], maxT: 3, needT: 3, minHard: 2, minQ: 80 },
  { g: 'b', sz: S10, maxT: 3, needT: 3, minHard: 3, minQ: 80 },
  { g: 'c', sz: S68, maxT: 4, needT: 4, minQ: 76 },
  { g: 'c', sz: S8, maxT: 4, needT: 4, minQ: 78 },
  { g: 'c', sz: S8, maxT: 4, needT: 4, minHard: 2, minQ: 80 },
  { g: 'c', sz: [[8, 10], [10, 10]], maxT: 4, needT: 4, minHard: 2, minQ: 80 },
  { g: 'c', sz: S10, maxT: 4, needT: 4, minHard: 3, minQ: 82 },
  { g: 'c', sz: [[10, 10], [10, 12]], maxT: 4, needT: 4, minHard: 4, minQ: 82 },
  { g: 'd', sz: S8, maxT: 5, needT: 5, maxDepth: 6, minQ: 78 },
  { g: 'd', sz: S8, maxT: 5, needT: 5, maxDepth: 8, minQ: 80 },
  { g: 'd', sz: [[8, 10], [10, 10]], maxT: 5, needT: 5, maxDepth: 8, minQ: 80 },
  { g: 'd', sz: S10, maxT: 5, needT: 5, maxDepth: 10, minQ: 82 },
  { g: 'd', sz: S10, maxT: 5, needT: 5, maxDepth: 10, trials: 2, minQ: 82 },
  { g: 'd', sz: [[10, 10], [10, 12]], maxT: 5, needT: 5, maxDepth: 12, trials: 2, minQ: 82 },
  { g: 'e', sz: S10, maxT: 5, needT: 5, maxDepth: 12, trials: 2, minQ: 82 },
  { g: 'e', sz: S12, maxT: 5, needT: 5, maxDepth: 12, trials: 3, minQ: 83 },
  { g: 'e', sz: S12, maxT: 5, needT: 5, maxDepth: 14, trials: 3, minQ: 83 },
  { g: 'e', sz: [[10, 12], [10, 14]], maxT: 5, needT: 5, maxDepth: 14, trials: 4, minQ: 84 },
  { g: 'e', sz: [[10, 12], [10, 14]], maxT: 5, needT: 5, maxDepth: 14, trials: 4, minQ: 84 },
  { g: 'e', sz: [[10, 12], [10, 14]], maxT: 5, needT: 5, maxDepth: 14, trials: 5, minQ: 84 },
  { g: 'f', sz: S12, maxT: 5, needT: 5, maxDepth: 14, trials: 5, minQ: 84 },
  { g: 'f', sz: [[10, 12], [10, 14]], maxT: 5, needT: 5, maxDepth: 14, trials: 6, minQ: 85 },
  { g: 'f', sz: [[10, 12], [10, 14]], maxT: 5, needT: 5, maxDepth: 14, trials: 6, minQ: 85 },
  { g: 'f', sz: [[10, 14]], maxT: 5, needT: 5, maxDepth: 14, trials: 7, minQ: 85 },
  { g: 'f', sz: [[10, 14]], maxT: 5, needT: 5, maxDepth: 14, trials: 9, minQ: 85 },
  { g: 'f', sz: [[10, 14]], maxT: 5, needT: 5, maxDepth: 14, trials: 9, minQ: 86 },
];
const TEACH = { w: 4, h: 4, maxT: 1, needT: 1, keep: .12 };
const key = J => J.w + 'x' + J.h + ':' + J.p;
const sz = J => J.w + 'x' + J.h;
// a candidate: one of the level's sizes in turn, a third with point-symmetric givens
function pool(cfg, n, seed0) {
  const out = [], seen = new Set(), R = E.rng(seed0); let s = seed0, i = 0;
  while (out.length < n && s < seed0 + n * 30) {
    const [w, h] = cfg.sz[i % cfg.sz.length], sym = R() < .34; i++;
    const c = Object.assign({}, cfg, { w, h, sym });
    const J = E.generate(s++, c, 12); if (!J) continue;
    if (cfg.trials && J.M.trials < cfg.trials) continue;
    if (cfg.minQ && J.q < cfg.minQ - (sym ? 4 : 0)) continue;
    const k = key(J); if (seen.has(k)) continue; seen.add(k);
    J.kind = sym ? 'sym' : 'std'; out.push(J);
  }
  return out;
}
// blocks of five that rise to a tough fifth; no three of one size side by side where it can be helped
function reorder(pick) {
  pick = pick.slice().sort((a, b) => a.d - b.d); const out = [];
  for (let b = 0; b < pick.length; b += 5) { const B = pick.slice(b, b + 5), top = B.pop();
    const rest = []; while (B.length) { const n = out.length + rest.length, prev = rest.length ? rest[rest.length - 1] : out[out.length - 1];
      let j = B.findIndex(x => !prev || sz(x) !== sz(prev)); if (j < 0) j = 0; rest.push(B.splice(j, 1)[0]); void n; }
    out.push(...rest, top); }
  return out;
}
function choose(P, n, floor) {
  n = Math.min(n, P.length);
  let Q2 = P.filter(x => x.d >= floor); if (Q2.length < n * 1.3) Q2 = P.slice().sort((a, b) => b.d - a.d).slice(0, Math.ceil(n * 1.3));
  Q2.sort((a, b) => a.d - b.d); const pick = [], sizes = {};
  for (let i = 0; i < n; i++) { const lo = Math.floor(i * Q2.length / n), hi = Math.max(lo + 1, Math.floor((i + 1) * Q2.length / n));
    const seg = Q2.slice(lo, hi).filter(x => !pick.includes(x)).sort((a, b) => (b.q - (sizes[sz(b)] || 0) * .8) - (a.q - (sizes[sz(a)] || 0) * .8));
    const x = seg[0] || Q2.find(y => !pick.includes(y)); pick.push(x); sizes[sz(x)] = (sizes[sz(x)] || 0) + 1; }
  return reorder(pick);
}
// the techniques a level's stages use (the rules course pages): p ならび, c かず, l れつ, u ちがう, t もしも
const R_OF = cfg => 'pclut'.slice(0, cfg.maxT);
const DIR = '/tmp/zeroone-gen'; fs.mkdirSync(DIR, { recursive: true });
const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
if (args.includes('--merge')) {
  const levels = LV.map((cfg, l) => JSON.parse(fs.readFileSync(`${DIR}/${l + 1}.json`, 'utf8')));
  fs.writeFileSync(OUT, JSON.stringify({ v: 1, levels })); console.log('wrote', OUT, (fs.statSync(OUT).size / 1024).toFixed(0) + ' KB'); process.exit(0);
}
const ONLY = args.includes('--level') ? +arg('--level') - 1 : -1, t0 = Date.now();
// a puzzle appears once in the whole set: the levels before take theirs first
const used = new Set();
LV.forEach((cfg, l) => {
  if (ONLY >= 0 && l !== ONLY) { if (l < ONLY && fs.existsSync(`${DIR}/${l + 1}.json`)) JSON.parse(fs.readFileSync(`${DIR}/${l + 1}.json`, 'utf8')).s.forEach(J => used.add(key(J))); return; }
  const PF = `${DIR}/pool-${l + 1}.json`;
  const P = args.includes('--reselect') && fs.existsSync(PF) ? JSON.parse(fs.readFileSync(PF, 'utf8')) : pool(cfg, POOL, 100000 * (l + 1));
  fs.writeFileSync(PF, JSON.stringify(P));
  if (args.includes('--pool-only')) { console.log(`L${l + 1} pool ${P.length} (${((Date.now() - t0) / 1000).toFixed(0)}s)`); return; }
  // the floor: a little under the median of the level before (when it is built already)
  const prev = l > 0 && fs.existsSync(`${DIR}/${l}.json`) ? med(JSON.parse(fs.readFileSync(`${DIR}/${l}.json`, 'utf8')).s.map(x => x.d)) : 0;
  let s = choose(P.filter(J => !used.has(key(J))), l === 0 ? 45 : 50, prev * .97); s.forEach(J => used.add(key(J)));
  if (l === 0) { const tp = pool(Object.assign({}, TEACH, { sz: [[4, 4]] }), 12, 9000).sort((a, b) => a.d - b.d); s = tp.slice(0, 5).concat(s); }
  s = s.map(J => { const P2 = E.parse(J), L = E.solveLogic(P2, { maxT: 5, maxDepth: cfg.maxDepth });
    const o = { w: J.w, h: J.h, p: J.p, d: J.d, q: J.q, k: J.k, kind: J.kind }; o.tm = Q.target(P2, L); return o; });
  const out = { g: cfg.g, r: R_OF(cfg), s }; fs.writeFileSync(`${DIR}/${l + 1}.json`, JSON.stringify(out));
  const ds = s.map(x => x.d), qs = s.map(x => x.q);
  console.log(`L${l + 1} pool ${P.length} D ${Math.min(...ds).toFixed(1)}–${Math.max(...ds).toFixed(1)} med ${med(ds).toFixed(2)} (prev ${prev.toFixed(2)}) q≥${Math.min(...qs)} med ${med(qs)} tm ${(s[0].tm / 10)}s…${(s[s.length - 1].tm / 10)}s (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
});
