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
  { g: 'b', w: 8, h: 9, n: [16, 20], maxT: 4, linkShare: .38, needT: 3, p2: .4, extra: .42, maxLen: 6, minQ: 62 },
  { g: 'b', w: 8, h: 10, n: [18, 22], maxT: 4, linkShare: .38, needT: 3, minHard: 2, p2: .42, extra: .45, maxLen: 6, minQ: 64 },
  { g: 'c', w: 8, h: 10, n: [20, 24], maxT: 4, linkShare: .38, needT: 3, p2: .42, extra: .45, maxLen: 6, minQ: 66 },
  { g: 'c', w: 9, h: 10, n: [21, 25], maxT: 4, linkShare: .38, needT: 3, minHard: 2, p2: .42, extra: .45, maxLen: 6, minQ: 68 },
  { g: 'c', w: 9, h: 11, n: [23, 27], maxT: 4, linkShare: .38, needT: 3, minHard: 3, p2: .42, extra: .48, maxLen: 7, minQ: 70 },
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
/* variety (2026-12-04 review「似たステージが続く」): every candidate gets a kind — the level's size, a square, a tall narrow sea,
   a wider shorter one, a mirrored or half-turned layout, a shape (ring, diamond, cross, hourglass, L, two lobes), a hub of big
   numbers, a dense small sea, a sparse one with long bridges — and its own share of doubles. Levels with 「もしも」 keep about a
   third of trial-free boards; LEVEL 6–10 keep about a third that need 「ひとつなぎ」. */
const KINDS = ['std', 'square', 'tall', 'sym-m', 'wide', 'mask', 'hub', 'sym-r', 'dense', 'sparse', 'std', 'mask'];
const MF = { ring: .8, diamond: .55, cross: .55, hourglass: .7, ell: .68, lobes: .62 };
function variant(cfg, i, R) {
  const KS = cfg.kinds || KINDS, kind = KS[i % KS.length], c = Object.assign({}, cfg, { kind: kind === 'big' ? 'hub' : kind });
  const n = f => [Math.max(4, Math.round(cfg.n[0] * f)), Math.max(5, Math.round(cfg.n[1] * f))];
  c.p2 = Math.max(.22, Math.min(.65, cfg.p2 + (R() - .5) * .24));
  if (kind === 'square') { const q = Math.min(11, Math.round(Math.sqrt(cfg.w * cfg.h))); c.w = c.h = q; }
  if (kind === 'tall') { c.w = Math.max(5, cfg.w - 2); c.h = Math.min(15, cfg.h + 2); c.n = n(.9); }
  if (kind === 'wide') { c.w = Math.min(11, cfg.w + 1); c.h = Math.max(5, cfg.h - 2); c.n = n(.9); }
  if (kind === 'sym-m') c.sym = 'm';
  if (kind === 'sym-r') c.sym = 'r';
  if (kind === 'mask') { const ks = Object.keys(MF); c.mask = ks[Math.floor(R() * ks.length)]; c.n = n(MF[c.mask]); c.minW = cfg.w - 2; c.minH = cfg.h - 2; }
  if (kind === 'hub') { c.hub = 1; c.p2 = Math.max(c.p2, .68); c.extra = Math.min(.65, cfg.extra + .15); }
  // big numbers (2026-12-04 re-review: 7 and 8 were rare): a hub sea with nearly every bridge doubled and many crossings of sight
  if (kind === 'big') { c.hub = 1; c.big = 1; c.p2 = .82; c.extra = Math.min(.75, cfg.extra + .25); }
  if (kind === 'dense') { c.w = Math.max(5, cfg.w - 1); c.h = Math.max(5, cfg.h - 1); c.maxLen = 4; c.n = n(.92); }
  if (kind === 'sparse') { c.p2 = Math.min(c.p2, .32); c.maxLen = (cfg.maxLen || 6) + 2; c.n = n(.85); c.extra = cfg.extra * .8; }
  if (cfg.maxT === 5 && !cfg.hardOnly && R() < .32) { c.maxT = 4; c.needT = 4; c.trials = 0; c.maxDepth = 0; }
  else if (cfg.maxT === 4 && cfg.linkShare && R() < cfg.linkShare) c.needT = 4;
  return c;
}
function pool(cfg, n, seed0) {
  const out = []; let s = seed0, i = 0; const R = E.rng(seed0);
  while (out.length < n && s < seed0 + n * (cfg.kinds ? 400 : 80)) {
    const c = variant(cfg, i++, R);
    const J = E.generate(s++, c, 25); if (!J) continue;
    const k = key(J); if (seen.has(k)) continue;
    if (c.minQ && J.q < c.minQ - (c.kind === 'mask' || c.kind.startsWith('sym') ? 8 : 0)) continue;
    if (c.trials && J.M.trials < c.trials) continue;
    if (J.M.first > Math.max(4, J.M.built * .5) && cfg.g !== 'a') continue;
    if (c.kind === 'hub' && Math.max(...J.i.map(p => p[2])) < 6) continue;
    if (c.big && Math.max(...J.i.map(p => p[2])) < 7) continue;
    J.kind = c.kind + (c.mask ? ':' + c.mask : ''); seen.add(k); out.push(J);
  }
  return out;
}
// how alike two boards are (0 none … 6 very): same size, same kind, island count, number mix, same top technique, difficulty
function sim(a, b) {
  const hist = J => { const h = new Array(10).fill(0); J.i.forEach(p => { h[p[2]]++; }); return h.map(v => v / J.i.length); };
  const ha = hist(a), hb = hist(b); let dh = 0; for (let i = 0; i < 10; i++) dh += Math.abs(ha[i] - hb[i]);
  return (a.w === b.w && a.h === b.h ? 1.5 : 0) + (a.kind === b.kind ? 1.5 : 0) + (Math.abs(a.i.length - b.i.length) <= 2 ? 1 : 0) + (dh < .35 ? 1 : 0) + (a.k === b.k ? .5 : 0) + (Math.abs(a.d - b.d) < .15 ? .5 : 0);
}
// 50 from the pool: spread over the difficulty band (from the level before's median up), the best of each slice, every kind used;
// then in blocks of five that rise to a tough fifth, each block ordered so that neighbours differ (sim)
const SHAPES_MIN = 5;
function choose(P, n, floor) {
  if (P.length < n * 1.4 && n > 0) throw new Error('pool too small: ' + P.length + ' for ' + n);
  if (n <= 0) return [];
  let Q = P.filter(x => x.d >= floor); if (Q.length < n * 1.4) Q = P.slice().sort((a, b) => b.d - a.d).slice(0, Math.ceil(n * 1.4));
  Q.sort((a, b) => a.d - b.d);
  const pick = [], kinds = {}, sizes = {}, big = J => { const m = Math.max(...J.i.map(p => p[2])); return (m >= 6 ? 5 : 0) + J.i.filter(p => p[2] === 7).length * 4 + J.i.filter(p => p[2] === 8).length * 8; };
  const shp = J => /^mask/.test(J.kind || ''), nShape = () => pick.filter(shp).length, needShape = Math.min(SHAPES_MIN, Math.floor(P.filter(shp).length / 1.2)) * n / 50;
  // shapes (ring, diamond, cross …) in every level: a slice whose turn it is takes its best shaped board while the level has too few
  const score = J => J.q - (kinds[J.kind] || 0) * 6 - (sizes[sz(J)] || 0) * 1.2 + big(J) + (shp(J) && nShape() < needShape ? 40 : 0);
  for (let i = 0; i < n; i++) { const lo = Math.floor(i * Q.length / n), hi = Math.max(lo + 1, Math.floor((i + 1) * Q.length / n));
    const seg = Q.slice(lo, hi).filter(x => !pick.includes(x)).sort((a, b) => score(b) - score(a));
    const x = seg[0] || Q.find(y => !pick.includes(y)); pick.push(x); kinds[x.kind] = (kinds[x.kind] || 0) + 1; sizes[sz(x)] = (sizes[sz(x)] || 0) + 1; }
  return reorder(pick);
}
const sz = J => J.w + 'x' + J.h;
function reorder(pick) {
  pick = pick.slice().sort((a, b) => a.d - b.d);
  const out = [];
  for (let b = 0; b < pick.length; b += 5) {
    const B = pick.slice(b, b + 5), top = B[B.length - 1], rest = B.slice(0, -1);
    // the order of the first four with the least likeness between neighbours (incl. the last of the block before)
    let best = null; const perm = (arr, done) => { if (!arr.length) { const seq = out.slice(-2).concat(done, [top]); let c = 0; for (let i = 1; i < seq.length; i++) { c += sim(seq[i - 1], seq[i]); if (i >= 2 && sz(seq[i]) === sz(seq[i - 1]) && sz(seq[i]) === sz(seq[i - 2])) c += 8; } if (!best || c < best.c) best = { c, s: done.slice() }; return; }
      arr.forEach((x, i) => perm(arr.filter((_, j) => j !== i), done.concat([x]))); };
    perm(rest, []); out.push(...best.s, top);
  }
  return out;
}
const t0 = Date.now(), levels = [];
// the techniques a level introduces (what its stages really need: ひとつなぎ alone is rare — the link step shows up from LEVEL 10)
const R_OF = l => l < 2 ? 'fl' : l < 5 ? 'fli' : l < 10 ? 'flic' : 'flict';
const DIR = '/tmp/hashi-gen'; fs.mkdirSync(DIR, { recursive: true });
const ONLY = args.includes('--level') ? +arg('--level') - 1 : -1;
if (args.includes('--merge')) {
  LV.forEach((cfg, l) => levels.push(JSON.parse(fs.readFileSync(`${DIR}/${l + 1}.json`, 'utf8'))));
  fs.writeFileSync(OUT, JSON.stringify({ v: 1, levels })); console.log('wrote', OUT, (fs.statSync(OUT).size / 1024).toFixed(0) + ' KB'); process.exit(0);
}
LV.forEach((cfg, l) => {
  if (ONLY >= 0 && l !== ONLY) return;
  const PF = `${DIR}/pool-${l + 1}.json`;
  const reuse = args.includes('--reselect') || args.includes('--addhard') || args.includes('--more');
  // (a pool that is gone: the level's own chosen stages are the start)
  let P = reuse && fs.existsSync(PF) ? JSON.parse(fs.readFileSync(PF, 'utf8')) : reuse && fs.existsSync(`${DIR}/${l + 1}.json`) ? JSON.parse(fs.readFileSync(`${DIR}/${l + 1}.json`, 'utf8')).s.filter((x, i) => l > 0 || i >= 5) : pool(cfg, POOL, 100000 * (l + 1));
  // --more mask,big,sym-m:40 — more candidates of the kinds a level lacks (shapes, big numbers)
  if (args.includes('--more')) { const [ks, nn] = arg('--more').split(':'); P.forEach(J => seen.add(key(J))); const add = pool(Object.assign({}, cfg, { kinds: ks.split(',') }), +nn || 30, 9000000 + 100000 * (l + 1) + (Date.now() % 50000)); console.log(`L${l + 1} +${add.length} (${ks})`); P = P.concat(add); }
  // more boards that need もしも (the trial-free ones are easier to find and crowd the pool)
  if (args.includes('--addhard')) { P.forEach(J => seen.add(key(J))); P = P.concat(pool(Object.assign({}, cfg, { hardOnly: 1 }), +arg('--addhard', 60), 7000000 + 100000 * (l + 1))); }
  fs.writeFileSync(PF, JSON.stringify(P));
  const floor = l > 0 && fs.existsSync(`${DIR}/${l}.json`) ? (a => a.sort((x, y) => x - y)[a.length >> 1])(JSON.parse(fs.readFileSync(`${DIR}/${l}.json`, 'utf8')).s.map(x => x.d)) * (l >= 10 ? 1 : .97) : 0;
  // the techniques' share is kept by quota: LEVEL 6–10 at least 40% that need ひとつなぎ, LEVEL 11 and up 56% that need もしも
  // (the rest the long chains of ひとつなぎ); both parts from the same difficulty floor
  let s;
  const quota = l >= 10 ? [5, l === 10 ? .4 : .5 + (l - 11) * .03] : l >= 5 ? [4, .4] : null;
  if (quota) { const A = P.filter(x => x.k >= quota[0]), B = P.filter(x => x.k < quota[0]), na = Math.min(Math.floor(A.length / 1.4), Math.max(Math.round(50 * quota[1]), 50 - Math.floor(B.length / 1.4)));
    const pa = choose(A, Math.min(na, Math.floor(A.length / 1.4)), floor), pb = choose(B, 50 - pa.length, floor);
    s = reorder(pa.concat(pb)); }
  else s = choose(P, l === 0 ? 45 : 50, floor);
  // the level's median difficulty above the level before's (2026-12-04 re-review: L7→L8, L10→L11 went down a little): the easiest
  // picks give way to the hardest unused boards of the same technique class until it is
  const prevMed = l > 0 && fs.existsSync(`${DIR}/${l}.json`) ? (a => a.sort((x, y) => x - y)[a.length >> 1])(JSON.parse(fs.readFileSync(`${DIR}/${l}.json`, 'utf8')).s.map(x => x.d)) : 0;
  const med = a => a.map(x => x.d).sort((x, y) => x - y)[a.length >> 1];
  const cls = x => quota ? x.k >= quota[0] : true, shp = x => /^mask/.test(x.kind || ''), big7 = x => Math.max(...x.i.map(p => p[2])) >= 7;
  // shapes and big numbers in every level (2026-12-04 re-review: L11 and up had hardly any shaped sea, 7 and 8 were rare): the pick
  // nearest in difficulty (same technique class, not itself a shape / big one) gives way to the best unused one, from a little under
  // the level before's median up
  const ensure = (pred, min) => { for (let g2 = 0; g2 < 12 && s.filter(pred).length < min; g2++) {
    const used = new Set(s.map(key)), C = P.filter(x => !used.has(key(x)) && pred(x) && x.d >= prevMed * (pred === shp ? .85 : .94)).sort((a, b) => b.q - a.q);
    let done = false;
    for (const c of C) { const out = s.filter(x => !shp(x) && !big7(x) && cls(x) === cls(c)).sort((a, b) => Math.abs(a.d - c.d) - Math.abs(b.d - c.d))[0];
      if (out && Math.abs(out.d - c.d) < 2) { s[s.indexOf(out)] = c; done = true; break; } }
    if (!done) break; } };
  if (l > 0) { ensure(shp, 5); if (l >= 3) ensure(big7, l >= 10 ? 4 : 2); }
  if (process.env.DBG) console.log("lift", l + 1, prevMed, med(s));
  for (let guard = 0; prevMed && med(s) <= prevMed + .03 && guard < 40; guard++) {
    const used = new Set(s.map(key)); let ok = false;
    for (const lo of s.slice().sort((a, b) => a.d - b.d).filter(x => !shp(x) && !big7(x)).slice(0, 8)) {
      const C2 = P.filter(x => !used.has(key(x)) && x.d > prevMed + .05).sort((a, b) => b.q - a.q), up = C2.find(x => cls(x) === cls(lo)) || C2.find(x => cls(x));   // (else one of the harder class)
      if (up) { s[s.indexOf(lo)] = up; ok = true; break; } }
    if (!ok) break; }
  s = reorder(s);
  // never three of one size in a row: a near neighbour (within the next few, close in difficulty) of another size moves up
  { const rest = s.slice(), o2 = [];
    while (rest.length) { const n2 = o2.length, run = x => n2 >= 2 && sz(x) === sz(o2[n2 - 1]) && sz(x) === sz(o2[n2 - 2]);
      // the commonest size left goes first whenever it may (else the few others are spent early and the end is one size)
      const cnt = {}; rest.forEach(x => { cnt[sz(x)] = (cnt[sz(x)] || 0) + 1; });
      let j = -1; rest.forEach((x, k) => { if (k < 6 && !run(x) && (j < 0 || cnt[sz(x)] > cnt[sz(rest[j])] + 2)) j = k; });
      if (j < 0) j = rest.findIndex((x, k) => k < 24 && !run(x)); if (j < 0) j = 0; o2.push(rest.splice(j, 1)[0]); }
    s = o2; }
  if (l === 0) { const tp = pool(TEACH, 30, 9000).sort((a, b) => a.i.length - b.i.length || a.d - b.d); s = tp.slice(0, 5).concat(s); }
  s = s.map(J => { const P2 = E.parse(J), L = E.solveLogic(P2); const o = { w: J.w, h: J.h, i: J.i, d: J.d, q: J.q, k: J.k, kind: J.kind || 'std' }; o.tm = Q.target(P2, L); return o; });
  levels.push({ g: cfg.g, r: R_OF(l), s }); fs.writeFileSync(`${DIR}/${l + 1}.json`, JSON.stringify({ g: cfg.g, r: R_OF(l), s }));
  const ds = s.map(x => x.d), qs = s.map(x => x.q);
  console.log(`L${l + 1} pool ${P.length} D ${Math.min(...ds).toFixed(1)}–${Math.max(...ds).toFixed(1)} q≥${Math.min(...qs)} med ${qs.sort((a, b) => a - b)[25]} tm ${(s[0].tm / 10).toFixed(0)}s…${(s[s.length - 1].tm / 10).toFixed(0)}s  (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
});
if (ONLY < 0) { fs.writeFileSync(OUT, JSON.stringify({ v: 1, levels })); console.log('wrote', OUT, (fs.statSync(OUT).size / 1024).toFixed(0) + ' KB'); }
