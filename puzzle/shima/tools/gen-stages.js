#!/usr/bin/env node
/* なみまのしまじま — build stages.json: 20 LEVEL × 80 STAGE.
   node shima/tools/gen-stages.js --level N   (one level's pool and picks → /tmp/shima-gen/N.json; run several at once)
   node shima/tools/gen-stages.js --merge     (→ shima/stages.json)
   For each level: make many candidates (engine.generate with the level's size, island sizes and techniques), keep the ones a person
   can solve with the level's techniques (the logic decides every square, so the answer is the only one) and that need the level's top
   one, drop the dull ones (q), then choose 80 spread over the level's difficulty, the best of each slice, in blocks of five that rise
   to a tougher fifth. LEVEL 1 starts with five small boards that need only 「きほん」. Every stage gets its ★3 target time (tm). */
const path = require('path'), fs = require('fs');
const E = require(path.join(__dirname, '..', 'engine.js'));
const Q = require(path.join(__dirname, 'quality.js'));
const args = process.argv.slice(2), arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = arg('--out', path.join(__dirname, '..', 'stages.json')), PER = 80;
// g: group (入門 a, 初級 b, 中級 c, 上級 d, 達人 e); n: size; sizes: the islands at the start (gmax: as large as they may grow);
// maxT / needT: techniques; trials: most もしも; minT: fewest もしも
const LV = [
  { g: 'a', n: 6, sizes: [1, 5], frac: .4, maxT: 2, needT: 1, minQ: 70 },
  { g: 'a', n: 6, sizes: [1, 5], frac: .4, maxT: 2, needT: 2, minQ: 70 },
  { g: 'a', n: 7, sizes: [1, 6], frac: .4, maxT: 3, needT: 3, minQ: 70 },
  { g: 'a', n: 7, sizes: [1, 6], frac: .4, maxT: 3, needT: 3, minQ: 70 },
  { g: 'b', n: 8, sizes: [1, 6], gmax: 7, frac: .4, maxT: 4, needT: 4, minQ: 70 },
  { g: 'b', n: 8, sizes: [1, 6], gmax: 8, frac: .4, maxT: 3, needT: 3, minQ: 70 },
  { g: 'b', n: 9, sizes: [1, 6], gmax: 8, frac: .4, maxT: 4, needT: 4, minQ: 70 },
  { g: 'b', n: 9, sizes: [1, 6], gmax: 8, frac: .4, maxT: 4, needT: 4, minQ: 70 },
  { g: 'c', n: 10, sizes: [1, 5], gmax: 9, frac: .4, maxT: 4, needT: 4, minQ: 70 },
  { g: 'c', n: 9, sizes: [1, 5], gmax: 8, frac: .4, maxT: 5, needT: 5, trials: 2, minQ: 70 },
  { g: 'c', n: 10, sizes: [1, 6], gmax: 9, frac: .4, maxT: 4, needT: 4, minQ: 70 },
  { g: 'c', n: 10, sizes: [1, 5], gmax: 9, frac: .4, maxT: 5, needT: 5, trials: 2, minQ: 70 },
  { g: 'd', n: 10, sizes: [1, 5], gmax: 9, frac: .4, maxT: 5, needT: 5, trials: 3, minQ: 70 },
  { g: 'd', n: 11, sizes: [1, 6], gmax: 10, frac: .4, maxT: 4, needT: 4, minQ: 70 },
  { g: 'd', n: 11, sizes: [1, 5], gmax: 10, frac: .4, maxT: 5, needT: 5, trials: 3, minQ: 70 },
  { g: 'd', n: 11, sizes: [1, 5], gmax: 10, frac: .4, maxT: 5, needT: 5, trials: 5, minT: 2, minQ: 70 },
  { g: 'e', n: 12, sizes: [1, 5], gmax: 10, frac: .4, maxT: 5, needT: 4, trials: 3, minQ: 70 },
  { g: 'e', n: 12, sizes: [1, 5], gmax: 10, frac: .4, maxT: 5, needT: 5, trials: 5, minQ: 70 },
  { g: 'e', n: 12, sizes: [1, 5], gmax: 11, frac: .4, maxT: 5, needT: 5, trials: 8, minT: 2, minQ: 70 },
  { g: 'e', n: 12, sizes: [1, 5], gmax: 11, frac: .4, maxT: 5, needT: 5, trials: 12, minT: 3, minQ: 70 },
];
const TEACH = { g: 'a', n: 5, sizes: [1, 4], frac: .4, maxT: 1, needT: 1 };
const LETTER = ['', 'k', 'p', 'u', 'r', 't'];   // きほん · いけ · とどかない · かたち · もしも
const key = J => [J.n, J.rc || 0, J.hn || 0, JSON.stringify(J.c)].join('|');
function pool(cfg, want, seed0, seen) {
  const out = []; let s = seed0, i = 0; const R = E.rng(seed0);
  while (out.length < want && s < seed0 + want * 400) {
    const c = Object.assign({ iters: cfg.n >= 11 ? 220 : 160 }, cfg, { skew: 1 + R() * 1.4, newP: .25 + R() * .3 }); i++;
    const J = E.generate(s++, c, 4); if (!J) continue;
    const k = key(J); if (seen.has(k)) continue;
    if (c.minQ && J.q < c.minQ) continue;
    if (c.minT && J.M.trials < c.minT) continue;
    J.kind = J.c.length > cfg.n * cfg.n * .17 ? 'many' : J.c.length < cfg.n * cfg.n * .12 ? 'few' : 'mid';
    seen.add(k); out.push(J);
    if (args.includes('--v')) process.stderr.write('.');
  }
  return out;
}
const sim = (a, b) => (a.n === b.n ? 1.5 : 0) + (a.kind === b.kind ? 1.5 : 0) + (a.kk === b.kk ? .5 : 0) + (Math.abs(a.d - b.d) < .2 ? .5 : 0);
function choose(P, n, floor) {
  if (n <= 0) return [];
  let Q2 = P.filter(x => x.d >= floor); if (Q2.length < n * 1.4) Q2 = P.slice().sort((a, b) => b.d - a.d).slice(0, Math.ceil(n * 1.4));
  Q2.sort((a, b) => a.d - b.d);
  const pick = [], kinds = {};
  const score = J => J.q - (kinds[J.kind] || 0) * 2;
  for (let i = 0; i < n; i++) { const lo = Math.floor(i * Q2.length / n), hi = Math.max(lo + 1, Math.floor((i + 1) * Q2.length / n));
    const seg = Q2.slice(lo, hi).filter(x => !pick.includes(x)).sort((a, b) => score(b) - score(a));
    const x = seg[0] || Q2.find(y => !pick.includes(y)); pick.push(x); kinds[x.kind] = (kinds[x.kind] || 0) + 1; }
  return reorder(pick);
}
function reorder(pick) {
  pick = pick.slice().sort((a, b) => a.d - b.d);
  const out = [];
  for (let b = 0; b < pick.length; b += 5) {
    const B = pick.slice(b, b + 5), top = B[B.length - 1], rest = B.slice(0, -1);
    let best = null; const perm = (arr, done) => { if (!arr.length) { const seq = out.slice(-1).concat(done, [top]); let c = 0; for (let i = 1; i < seq.length; i++) c += sim(seq[i - 1], seq[i]); if (!best || c < best.c) best = { c, s: done.slice() }; return; }
      arr.forEach((x, i) => perm(arr.filter((_, j) => j !== i), done.concat([x]))); };
    perm(rest, []); out.push(...best.s, top);
  }
  return out;
}
const R_OF = cfg => LETTER.slice(1, cfg.maxT + 1).join('');
function finish(J) { const P = E.parse(J), L = E.solveLogic(P); const o = { n: J.n, c: J.c, d: J.d, q: J.q, kk: LETTER[J.kk] || 'k', kind: J.kind || 'mid' };
  ['rc', 'hn'].forEach(f => { if (J[f]) o[f] = J[f]; }); o.tm = Q.target(P, L); return o; }
module.exports = { pool, choose, reorder, finish, key, LETTER, LV };
if (require.main === module) {
  const DIR = '/tmp/shima-gen'; fs.mkdirSync(DIR, { recursive: true });
  if (args.includes('--merge')) {
    const levels = LV.map((cfg, l) => JSON.parse(fs.readFileSync(`${DIR}/${l + 1}.json`, 'utf8')));
    const seen = new Set(); levels.forEach(L => L.s.forEach(J => { const k = key(J); if (seen.has(k)) throw new Error('duplicate board'); seen.add(k); }));
    fs.writeFileSync(OUT, JSON.stringify({ v: 1, levels })); console.log('wrote', OUT, (fs.statSync(OUT).size / 1024).toFixed(0) + ' KB'); process.exit(0);
  }
  const l = +arg('--level') - 1, cfg = LV[l], t0 = Date.now(), POOL = +arg('--pool', cfg.n >= 11 ? 150 : 200);
  const PF = `${DIR}/pool-${l + 1}.json`, seen = new Set();
  // never a board of an earlier level (their pools are read when there)
  for (let k = 1; k <= LV.length; k++) { const f = `${DIR}/${k}.json`; if (k !== l + 1 && fs.existsSync(f)) JSON.parse(fs.readFileSync(f, 'utf8')).s.forEach(J => seen.add(key(J))); }
  let P = args.includes('--reselect') && fs.existsSync(PF) ? JSON.parse(fs.readFileSync(PF, 'utf8')) : pool(cfg, POOL, 100000 * (l + 1), seen);
  fs.writeFileSync(PF, JSON.stringify(P));
  const floor = l > 0 && fs.existsSync(`${DIR}/${l}.json`) && !args.includes('--nofloor') ? (a => a.sort((x, y) => x - y)[a.length >> 2])(JSON.parse(fs.readFileSync(`${DIR}/${l}.json`, 'utf8')).s.map(x => x.d)) : 0;
  let s = choose(P, l === 0 ? PER - 5 : PER, floor);
  if (l === 0) { const tp = pool(TEACH, 20, 9000, seen).sort((a, b) => a.d - b.d); s = tp.slice(0, 5).concat(s); }
  s = s.map(finish);
  fs.writeFileSync(`${DIR}/${l + 1}.json`, JSON.stringify({ g: cfg.g, r: R_OF(cfg), s }));
  const ds = s.map(x => x.d).sort((a, b) => a - b), qs = s.map(x => x.q).sort((a, b) => a - b);
  console.log(`L${l + 1} pool ${P.length} D ${ds[0]}–${ds[ds.length - 1]} med ${ds[ds.length >> 1]} q≥${qs[0]} med ${qs[qs.length >> 1]} tm ${(s[0].tm / 10).toFixed(0)}s…${(s[s.length - 1].tm / 10).toFixed(0)}s  (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
}
