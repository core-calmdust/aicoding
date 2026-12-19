#!/usr/bin/env node
/* まぜまぜポーション — build stages.json: 20 LEVEL × 80 STAGE.
   node puzzle/potion/tools/gen-stages.js --level N   (one level's pool and picks → /tmp/potion-gen/N.json; run several at once)
   node puzzle/potion/tools/gen-stages.js --merge     (→ puzzle/potion/stages.json)
   For each level: many candidates (engine.generate with the level's colours and empty bottles), each with its shortest number of pours
   (o, A* search) and its measures (traps along the way, bottles that must wait in an empty one, how a hasty player does); drop the
   dull ones (q), then choose 80 spread over the level's difficulty, the best of each slice, in blocks of five that rise to a tougher
   fifth. LEVEL 1 starts with five small boards (three colours) that teach the pour. */
'use strict';
const path = require('path'), fs = require('fs');
const E = require(path.join(__dirname, '..', 'engine.js'));
const args = process.argv.slice(2), arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = arg('--out', path.join(__dirname, '..', 'stages.json')), PER = 80, POOL = +arg('--pool', 240);
// g: group (入門 a, 初級 b, 中級 c, 上級 d, 達人 e); K: colours (a list: drawn in turn); e: empty bottles; one1: a share of boards with
// one empty bottle (and fewer colours); needK / maxK: techniques (1 まとめる · 2 あきびん · 3 ならべかえ · 4 さきよみ)
const LV = [
  { g: 'a', K: [3, 4], maxK: 2, minQ: 60 },
  { g: 'a', K: [4, 5], maxK: 3, minQ: 68 },
  { g: 'a', K: [5], minQ: 70 },
  { g: 'a', K: [5, 6], minQ: 70 },
  { g: 'b', K: [6], minQ: 72 },
  { g: 'b', K: [6, 7], minQ: 72 },
  { g: 'b', K: [7], minQ: 74 },
  { g: 'b', K: [7, 8], minQ: 74, one1: [4, 5] },
  { g: 'c', K: [8], minQ: 75 },
  { g: 'c', K: [8, 9], minQ: 76 },
  { g: 'c', K: [9], minQ: 78, one1: [5, 6] },
  { g: 'c', K: [9, 10], minQ: 78, needK: 4 },
  { g: 'd', K: [10], minQ: 80, needK: 4 },
  { g: 'd', K: [10, 11], minQ: 80, one1: [6], needK: 4 },
  { g: 'd', K: [11], minQ: 82, needK: 4 },
  { g: 'd', K: [11, 12], minQ: 82, one1: [6, 7], needK: 4 },
  { g: 'e', K: [12], minQ: 84, needK: 4 },
  { g: 'e', K: [12], minQ: 85, one1: [6, 7], needK: 4 },
  { g: 'e', K: [12], minQ: 86, needK: 4, minTrap: 4 },
  { g: 'e', K: [12], minQ: 86, one1: [7], needK: 4, minTrap: 5 },
];
const TEACH = { K: [3], maxK: 2 };
const key = J => (J.cp ? J.cp.join(',') + ':' : '') + J.b.slice().sort().join('|');
function pool(cfg, want, seed0, seen) {
  const out = []; let s = seed0, n = 0;
  while (out.length < want && s < seed0 + want * 40) {
    const one = cfg.one1 && n % 4 === 3, K = one ? cfg.one1[(n >> 2) % cfg.one1.length] : cfg.K[n % cfg.K.length]; n++;
    const J = E.generate(s++, { K, c: 4, e: one ? 1 : 2, needK: cfg.needK, maxK: cfg.maxK, budget: 600000 }, 3); if (!J) continue;
    const k = key(J); if (seen.has(k)) continue;
    if (cfg.minQ && J.q < cfg.minQ) continue;
    if (cfg.minTrap && J.M.trapAt < cfg.minTrap) continue;
    J.kind = (one ? 'e1' : 'e2') + ':' + K; seen.add(k); out.push(J);
  }
  return out;
}
const sim = (a, b) => (a.kind === b.kind ? 1.5 : 0) + (a.kk === b.kk ? .5 : 0) + (Math.abs(a.d - b.d) < .2 ? .5 : 0);
function choose(P, n, floor) {
  if (n <= 0) return [];
  let Q2 = P.filter(x => x.d >= floor); if (Q2.length < n * 1.4) Q2 = P.slice().sort((a, b) => b.d - a.d).slice(0, Math.ceil(n * 1.4));
  Q2.sort((a, b) => a.d - b.d);
  const pick = [], kinds = {};
  const score = J => J.q - (kinds[J.kind] || 0) * 1.5;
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
function finish(J) { const o = { b: J.b, o: J.o, d: J.d, q: J.q, kk: E.LET[J.kk] || 'm' }; if (J.cp) o.cp = J.cp; if (J.one) o.one = 1; if (J.c && J.c !== 4) o.c = J.c; return o; }
const R_OF = s => { let m = 1; s.forEach(J => { const k = E.LET.indexOf(J.kk); if (k > m) m = k; }); return E.LET.slice(1, m + 1).join(''); };
module.exports = { pool, choose, reorder, finish, key };
if (require.main === module) {
  const DIR = '/tmp/potion-gen'; fs.mkdirSync(DIR, { recursive: true });
  if (args.includes('--merge')) {
    const levels = LV.map((cfg, l) => JSON.parse(fs.readFileSync(`${DIR}/${l + 1}.json`, 'utf8')));
    // the tricks a level teaches: まとめる・あきびん in LEVEL 1, ならべかえ from LEVEL 2, さきよみ from 中級 (a board's own letter is capped there)
    levels.forEach((L, l) => { L.r = l === 0 ? 'me' : LV[l].g === 'a' || LV[l].g === 'b' ? 'mer' : 'mert'; const top = E.LET.indexOf(L.r.slice(-1)); L.s.forEach(J => { if (E.LET.indexOf(J.kk) > top) J.kk = E.LET[top]; }); });
    const seen = new Set(); levels.forEach(L => L.s.forEach(J => { const k = key(J); if (seen.has(k)) throw new Error('duplicate board'); seen.add(k); }));
    fs.writeFileSync(OUT, JSON.stringify({ v: 1, levels })); console.log('wrote', OUT, (fs.statSync(OUT).size / 1024).toFixed(0) + ' KB'); process.exit(0);
  }
  const l = +arg('--level') - 1, cfg = LV[l], t0 = Date.now();
  const PF = `${DIR}/pool-${l + 1}.json`, seen = new Set(), other = new Set();
  // the boards of the levels already built are never used again
  for (let i = 1; i <= LV.length; i++) if (i !== l + 1 && fs.existsSync(`${DIR}/${i}.json`)) JSON.parse(fs.readFileSync(`${DIR}/${i}.json`, 'utf8')).s.forEach(J => { seen.add(key(J)); other.add(key(J)); });
  let P = args.includes('--reselect') && fs.existsSync(PF) ? JSON.parse(fs.readFileSync(PF, 'utf8')) : pool(cfg, POOL, 100000 * (l + 1), seen);
  P = P.filter(J => !other.has(key(J)));
  fs.writeFileSync(PF, JSON.stringify(P));
  const floor = l > 0 && fs.existsSync(`${DIR}/${l}.json`) ? (a => a.sort((x, y) => x - y)[a.length >> 2])(JSON.parse(fs.readFileSync(`${DIR}/${l}.json`, 'utf8')).s.map(x => x.d)) : 0;
  let s = choose(P, l === 0 ? PER - 5 : PER, args.includes('--nofloor') ? 0 : floor);
  if (l === 0) { const tp = pool(TEACH, 30, 9000, new Set(P.map(key))).sort((a, b) => a.d - b.d); s = tp.slice(0, 5).concat(s); }
  s = s.map(finish);
  fs.writeFileSync(`${DIR}/${l + 1}.json`, JSON.stringify({ g: cfg.g, r: R_OF(s), s }));
  const ds = s.map(x => x.d).sort((a, b) => a - b), qs = s.map(x => x.q).sort((a, b) => a - b), os = s.map(x => x.o).sort((a, b) => a - b);
  console.log(`L${l + 1} pool ${P.length} D ${ds[0]}–${ds[ds.length - 1]} med ${ds[ds.length >> 1]} q≥${qs[0]} med ${qs[qs.length >> 1]} o ${os[0]}–${os[os.length - 1]} r ${R_OF(s)} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
}
