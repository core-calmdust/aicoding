#!/usr/bin/env node
/* 橋をかけろ — build stages.json: 20 LEVEL × 50 STAGE.
   node hashi/tools/gen-stages.js [--pool N] [--out hashi/stages.json]
   For each level: make many candidates (engine.generate with the level's size, island count and techniques), keep the ones with
   exactly one solution that a person can solve with the level's techniques (and that need the level's top one), drop the dull ones
   (quality q under the level's bar, a too-easy opening), then choose 50 spread over the level's difficulty band, in blocks of five
   that rise with a tougher fifth. LEVEL 1 starts with five small teaching boards. Every stage gets its ★3 target time (tm). */
const path = require('path'), fs = require('fs');
const E = require(path.join(__dirname, '..', 'engine.js'));
const Q = require(path.join(__dirname, 'quality.js'));
const args = process.argv.slice(2), arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = arg('--out', path.join(__dirname, '..', 'stages.json')), POOL = +arg('--pool', 170);
// g: the group (入門 a, 初級 b, 中級 c, 上級 d, 達人 e); w × h before cropping; n: islands; maxT / needT: techniques; minQ: the quality bar
const LV = [
  { g: 'a', w: 6, h: 6, n: [7, 10], maxT: 2, needT: 1, p2: .38, extra: .35, maxLen: 5, minQ: 45 },
  { g: 'a', w: 6, h: 7, n: [9, 12], maxT: 2, needT: 2, p2: .4, extra: .4, maxLen: 5, minQ: 50 },
  { g: 'a', w: 7, h: 7, n: [11, 14], maxT: 3, needT: 3, p2: .4, extra: .4, maxLen: 5, minQ: 55 },
  { g: 'b', w: 7, h: 8, n: [13, 16], maxT: 3, needT: 3, p2: .4, extra: .4, maxLen: 6, minQ: 58 },
  { g: 'b', w: 7, h: 9, n: [15, 18], maxT: 3, needT: 3, p2: .4, extra: .42, maxLen: 6, minQ: 60 },
  { g: 'b', w: 8, h: 9, n: [16, 20], maxT: 4, needT: 3, p2: .4, extra: .42, maxLen: 6, minQ: 62 },
  { g: 'b', w: 8, h: 10, n: [18, 22], maxT: 4, needT: 3, minHard: 2, p2: .42, extra: .45, maxLen: 6, minQ: 64 },
  { g: 'c', w: 8, h: 10, n: [20, 24], maxT: 4, needT: 3, p2: .42, extra: .45, maxLen: 6, minQ: 66 },
  { g: 'c', w: 9, h: 10, n: [21, 25], maxT: 4, needT: 3, minHard: 2, p2: .42, extra: .45, maxLen: 6, minQ: 68 },
  { g: 'c', w: 9, h: 11, n: [23, 27], maxT: 4, needT: 3, minHard: 3, p2: .42, extra: .48, maxLen: 7, minQ: 70 },
  { g: 'c', w: 9, h: 11, n: [24, 28], maxT: 5, needT: 4, p2: .42, extra: .48, maxLen: 7, minQ: 70 },
  { g: 'd', w: 9, h: 12, n: [25, 30], maxT: 5, needT: 5, p2: .42, extra: .48, maxLen: 7, minQ: 72, maxDepth: 16 },
  { g: 'd', w: 10, h: 12, n: [27, 32], maxT: 5, needT: 5, p2: .42, extra: .5, maxLen: 7, minQ: 72, maxDepth: 18 },
  { g: 'd', w: 10, h: 12, n: [29, 34], maxT: 5, needT: 5, p2: .42, extra: .5, maxLen: 7, minQ: 74, trials: 2, maxDepth: 18 },
  { g: 'd', w: 10, h: 13, n: [31, 36], maxT: 5, needT: 5, p2: .42, extra: .5, maxLen: 8, minQ: 74, trials: 2, maxDepth: 18 },
  { g: 'e', w: 10, h: 13, n: [32, 37], maxT: 5, needT: 5, p2: .42, extra: .52, maxLen: 8, minQ: 75, trials: 2, maxDepth: 26 },
  { g: 'e', w: 11, h: 13, n: [34, 40], maxT: 5, needT: 5, p2: .42, extra: .52, maxLen: 8, minQ: 76, trials: 3, maxDepth: 26 },
  { g: 'e', w: 11, h: 14, n: [36, 42], maxT: 5, needT: 5, p2: .42, extra: .52, maxLen: 8, minQ: 76, trials: 3, maxDepth: 26 },
  { g: 'e', w: 11, h: 14, n: [38, 44], maxT: 5, needT: 5, p2: .42, extra: .55, maxLen: 8, minQ: 77, trials: 3, maxDepth: 26 },
  { g: 'e', w: 11, h: 15, n: [40, 47], maxT: 5, needT: 5, p2: .42, extra: .55, maxLen: 9, minQ: 78, trials: 3, maxDepth: 30 },
];
const TEACH = { g: 'a', w: 5, h: 5, n: [4, 7], maxT: 1, needT: 1, p2: .35, extra: .2, maxLen: 4, minW: 3, minH: 3 };
const key = J => J.w + 'x' + J.h + ':' + J.i.map(p => p.join(',')).sort().join(';');
const seen = new Set();
function pool(cfg, n, seed0) {
  const out = []; let s = seed0;
  while (out.length < n && s < seed0 + n * 60) {
    const J = E.generate(s++, cfg, 40); if (!J) continue;
    const k = key(J); if (seen.has(k)) continue;
    if (cfg.minQ && J.q < cfg.minQ) continue;
    if (cfg.trials && J.M.trials < cfg.trials) continue;
    // the opening: not a board that falls open at once (more than half its bridges settled by the first look)
    if (J.M.first > Math.max(4, J.M.built * .5) && cfg.g !== 'a') continue;
    seen.add(k); out.push(J);
  }
  return out;
}
// 50 from the pool: spread over its difficulty (D), in blocks of five, the fifth the toughest of its block
function choose(P, n) {
  if (P.length < n * 1.5) throw new Error('pool too small: ' + P.length);
  P.sort((a, b) => a.d - b.d);
  // keep the better half of each tenth of the D range (quality first), then spread
  const pick = [];
  for (let i = 0; i < n; i++) { const lo = Math.floor(i * P.length / n), hi = Math.max(lo + 1, Math.floor((i + 1) * P.length / n)); const seg = P.slice(lo, hi).sort((a, b) => b.q - a.q).filter(x => !pick.includes(x)); pick.push(seg[0] || P.find(x => !pick.includes(x))); }
  pick.sort((a, b) => a.d - b.d);
  const out = [];
  for (let b = 0; b < pick.length; b += 5) { const B = pick.slice(b, b + 5); if (B.length === 5) out.push(B[0], B[1], B[3], B[2], B[4]); else out.push(...B); }
  return out;
}
const t0 = Date.now(), levels = [];
// the techniques a level introduces (what its stages really need: ひとつなぎ alone is rare — the link step shows up from LEVEL 10)
const R_OF = l => l < 2 ? 'fl' : l < 9 ? 'fli' : l < 10 ? 'flic' : 'flict';
const DIR = '/tmp/hashi-gen'; fs.mkdirSync(DIR, { recursive: true });
const ONLY = args.includes('--level') ? +arg('--level') - 1 : -1;
if (args.includes('--merge')) {
  LV.forEach((cfg, l) => levels.push(JSON.parse(fs.readFileSync(`${DIR}/${l + 1}.json`, 'utf8'))));
  fs.writeFileSync(OUT, JSON.stringify({ v: 1, levels })); console.log('wrote', OUT, (fs.statSync(OUT).size / 1024).toFixed(0) + ' KB'); process.exit(0);
}
LV.forEach((cfg, l) => {
  if (ONLY >= 0 && l !== ONLY) return;
  const P = pool(cfg, POOL, 100000 * (l + 1));
  let s = choose(P, l === 0 ? 45 : 50);
  if (l === 0) { const tp = pool(TEACH, 30, 9000).sort((a, b) => a.i.length - b.i.length || a.d - b.d); s = tp.slice(0, 5).concat(s); }
  s = s.map(J => { const P2 = E.parse(J), L = E.solveLogic(P2); const o = { w: J.w, h: J.h, i: J.i, d: J.d, q: J.q, k: J.k }; o.tm = Q.target(P2, L); return o; });
  levels.push({ g: cfg.g, r: R_OF(l), s }); fs.writeFileSync(`${DIR}/${l + 1}.json`, JSON.stringify({ g: cfg.g, r: R_OF(l), s }));
  const ds = s.map(x => x.d), qs = s.map(x => x.q);
  console.log(`L${l + 1} pool ${P.length} D ${Math.min(...ds).toFixed(1)}–${Math.max(...ds).toFixed(1)} q≥${Math.min(...qs)} med ${qs.sort((a, b) => a - b)[25]} tm ${(s[0].tm / 10).toFixed(0)}s…${(s[s.length - 1].tm / 10).toFixed(0)}s  (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
});
if (ONLY < 0) { fs.writeFileSync(OUT, JSON.stringify({ v: 1, levels })); console.log('wrote', OUT, (fs.statSync(OUT).size / 1024).toFixed(0) + ' KB'); }
