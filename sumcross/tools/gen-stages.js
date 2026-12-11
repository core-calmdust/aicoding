#!/usr/bin/env node
/* サムクロス — build stages.json: 20 LEVEL × 80 STAGE (1600).
   node sumcross/tools/gen-stages.js [--pool N] [--level L] [--merge] [--out sumcross/stages.json]
   Each level makes a pool of candidates (engine.generate with the level's board size, run length, techniques and a mix of board
   looks), each with exactly one answer that a person can reach with the level's techniques and that needs the level's top one.
   The levels run in parallel (one process each, pools in /tmp/sumcross-gen); then, level by level, 80 are chosen spread over the
   difficulty band from the level before's median up, the best of each slice with every look and size used, in blocks of five that
   rise to a tougher fifth and never the same size three times running. Every stage gets its ★3 target time (tm). */
'use strict';
const path = require('path'), fs = require('fs'), cp = require('child_process');
const E = require(path.join(__dirname, '..', 'engine.js'));
const Q = require(path.join(__dirname, 'quality.js'));
const args = process.argv.slice(2), arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = arg('--out', path.join(__dirname, '..', 'stages.json')), POOL = +arg('--pool', 125), PER = 80;
const DIR = '/tmp/sumcross-gen'; fs.mkdirSync(DIR, { recursive: true });
// g: the group (入門 a, 初級 b, 中級 c, 上級 d, 達人 e); w × h with the clue row and column; n: white cells; maxT / needT: the techniques
// (1 のこり1マス, 2 ひとつだけの組, 3 入る数のはば, 4 組み合わせ, 5 もしも); hard: the share that needs もしも on the levels that have it
const LV = [
  { g: 'a', w: 5, h: 5, n: [8, 16], maxLen: 3, dens: .1, maxT: 2, ext: .6, reps: 80, nk: 20 },
  { g: 'a', w: 5, h: 6, n: [10, 20], maxLen: 3, dens: .1, maxT: 2, ext: .55, reps: 80, nk: 20 },
  { g: 'a', w: 6, h: 6, n: [14, 25], maxLen: 4, dens: .12, maxT: 3, needT: 3, ext: .45, reps: 60 },
  { g: 'a', w: 6, h: 7, n: [18, 30], maxLen: 4, dens: .14, maxT: 3, needT: 3, ext: .4, reps: 60 },
  { g: 'b', w: 7, h: 7, n: [22, 36], maxLen: 5, dens: .15, maxT: 3, needT: 3, ext: .35, reps: 60 },
  { g: 'b', w: 7, h: 8, n: [26, 42], maxLen: 5, dens: .16, maxT: 3, needT: 3, ext: .3, reps: 60 },
  { g: 'b', w: 7, h: 7, n: [22, 36], maxLen: 5, dens: .15, maxT: 4, needT: 4, ext: .2 },
  { g: 'b', w: 8, h: 8, n: [30, 48], maxLen: 5, dens: .17, maxT: 4, needT: 4, ext: .2 },
  { g: 'c', w: 8, h: 9, n: [34, 54], maxLen: 6, dens: .18, maxT: 4, needT: 4, ext: .15 },
  { g: 'c', w: 9, h: 9, n: [40, 62], maxLen: 6, dens: .18, maxT: 4, needT: 4, ext: .12 },
  { g: 'c', w: 9, h: 10, n: [44, 70], maxLen: 6, dens: .19, maxT: 4, needT: 4, ext: .1 },
  { g: 'c', w: 10, h: 10, n: [50, 78], maxLen: 7, dens: .19, maxT: 4, needT: 4, ext: .1 },
  { g: 'd', w: 8, h: 8, n: [30, 48], maxLen: 5, dens: .17, maxT: 5, needT: 5, hard: .45, ext: .1 },
  { g: 'd', w: 8, h: 9, n: [34, 54], maxLen: 6, dens: .18, maxT: 5, needT: 5, hard: .5, ext: .1 },
  { g: 'd', w: 9, h: 9, n: [40, 62], maxLen: 6, dens: .18, maxT: 5, needT: 5, hard: .55, ext: .08 },
  { g: 'd', w: 9, h: 10, n: [44, 70], maxLen: 6, dens: .19, maxT: 5, needT: 5, hard: .55, ext: .08 },
  { g: 'e', w: 10, h: 10, n: [50, 78], maxLen: 7, dens: .19, maxT: 5, needT: 5, hard: .6, ext: .06 },
  { g: 'e', w: 10, h: 11, n: [56, 86], maxLen: 7, dens: .2, maxT: 5, needT: 5, hard: .62, ext: .05 },
  { g: 'e', w: 10, h: 12, n: [60, 94], maxLen: 7, dens: .2, maxT: 5, needT: 5, hard: .65, ext: .05 },
  { g: 'e', w: 10, h: 12, n: [62, 96], maxLen: 8, dens: .18, maxT: 5, needT: 5, hard: .7, ext: .03 },
];
// the techniques a level uses (stages.json L.r; the rules page and the level card show them)
const R_OF = l => l < 2 ? 'fu' : l < 6 ? 'fur' : l < 12 ? 'furk' : 'furkt';
const key = J => J.w + 'x' + J.h + ':' + J.a;
const sz = J => J.w + 'x' + J.h;
// the look of a candidate: the level's size or one a little squarer, taller or wider, and a board shape
const LOOKS = ['sym', 'sym', 'mirror', 'stairs', 'free', 'frame'];
function variant(cfg, i, R) {
  const c = Object.assign({}, cfg); let kind = LOOKS[i % LOOKS.length];
  if (kind === 'frame' && cfg.w < 8) kind = 'sym';
  if (kind === 'mirror' && cfg.w < 7) kind = 'free';
  c.kind = kind;
  const r = R();
  if (r < .15 && cfg.h > cfg.w && cfg.h <= 10) { c.w = cfg.h; c.h = cfg.w; }   // (never wider than 10: a phone holds the board upright)
  else if (r < .28 && cfg.w >= 6 && cfg.h < 12) { c.w = cfg.w - 1; c.h = cfg.h + 1; }
  if (c.maxT === 5 && R() > cfg.hard) { c.maxT = 4; c.needT = 4; }
  return c;
}
// part: a top-up run (--part n) with its own seeds, written beside the level's pool (pool-L-pn.json); merge reads them all
function pool(l, part) {
  part = part | 0;
  const cfg = LV[l], R = E.rng(9100 + l + part * 37), out = [], seen = new Set(), t0 = Date.now();
  for (let i = 0, s = 1000000 * (l + 1) + part * 300000; out.length < POOL && i < POOL * 30; i++) {
    const c = variant(cfg, i, R), J = E.generate(s++, c, 25); if (!J) continue;
    const k = key(J); if (seen.has(k)) continue; seen.add(k); out.push(J);
    if (out.length % 25 === 0) console.error(`L${l + 1} ${out.length}/${POOL} ${((Date.now() - t0) / 1000) | 0}s`);
  }
  fs.writeFileSync(`${DIR}/pool-${l + 1}${part ? '-p' + part : ''}.json`, JSON.stringify(out));
}
const sim = (a, b) => (sz(a) === sz(b) ? 1.5 : 0) + (a.kind === b.kind ? 1.5 : 0) + (a.k === b.k ? .5 : 0) + (Math.abs(a.d - b.d) < .2 ? .5 : 0);
function choose(P, n, floor) {
  let Qs = P.filter(x => x.d >= floor); if (Qs.length < n * 1.2) Qs = P.slice().sort((a, b) => b.d - a.d).slice(0, Math.ceil(n * 1.2));
  Qs.sort((a, b) => a.d - b.d);
  const pick = [], kinds = {}, sizes = {};
  const score = J => J.q - (kinds[J.kind] || 0) * 2 - (sizes[sz(J)] || 0) * .6;
  for (let i = 0; i < n; i++) { const lo = Math.floor(i * Qs.length / n), hi = Math.max(lo + 1, Math.floor((i + 1) * Qs.length / n));
    const seg = Qs.slice(lo, hi).filter(x => !pick.includes(x)).sort((a, b) => score(b) - score(a));
    const x = seg[0] || Qs.find(y => !pick.includes(y)); pick.push(x); kinds[x.kind] = (kinds[x.kind] || 0) + 1; sizes[sz(x)] = (sizes[sz(x)] || 0) + 1; }
  return pick;
}
// blocks of five rising to a tougher fifth; inside a block the order with the least likeness between neighbours
function reorder(pick) {
  pick = pick.slice().sort((a, b) => a.d - b.d); const out = [];
  for (let b = 0; b < pick.length; b += 5) {
    const B = pick.slice(b, b + 5), top = B[B.length - 1], rest = B.slice(0, -1); let best = null;
    const perm = (arr, done) => { if (!arr.length) { const seq = out.slice(-2).concat(done, [top]); let c = 0; for (let i = 1; i < seq.length; i++) { c += sim(seq[i - 1], seq[i]); if (i >= 2 && sz(seq[i]) === sz(seq[i - 1]) && sz(seq[i]) === sz(seq[i - 2])) c += 8; } if (!best || c < best.c) best = { c, s: done.slice() }; return; }
      arr.forEach((x, i) => perm(arr.filter((_, j) => j !== i), done.concat([x]))); };
    perm(rest, []); out.push(...best.s, top);
  }
  return out;
}
// a board wider than 10 turned upright (the same puzzle with across and down swapped; d, q, k do not change)
const upright = J => { if (J.w <= 10 || J.h >= J.w) return J; let a = ''; for (let x = 0; x < J.w; x++) for (let y = 0; y < J.h; y++) a += J.a[y * J.w + x]; return Object.assign({}, J, { w: J.h, h: J.w, a }); };
function merge() {
  const levels = []; let prevMed = 0;
  LV.forEach((cfg, l) => {
    const seenK = new Set(), P = [`pool-${l + 1}.json`].concat(fs.readdirSync(DIR).filter(f => f.startsWith(`pool-${l + 1}-p`))).flatMap(f => JSON.parse(fs.readFileSync(`${DIR}/${f}`, 'utf8'))).map(upright).filter(J => !seenK.has(key(J)) && seenK.add(key(J)));
    if (P.length < PER) throw new Error(`L${l + 1}: pool ${P.length}`);
    // the levels with もしも keep their share of boards that need it
    let s;
    if (cfg.hard) { const A = P.filter(x => x.k >= 5), B = P.filter(x => x.k < 5), na = Math.min(A.length, Math.round(PER * cfg.hard), PER - Math.min(B.length, PER));
      s = choose(A, Math.max(na, PER - B.length), prevMed * .97).concat(choose(B, PER - Math.max(na, PER - B.length), prevMed * .97)); }
    else s = choose(P, PER, prevMed * .97);
    s = reorder(s);
    s = s.map(J => { const P2 = E.parse(J), L = E.solveLogic(P2), o = { w: J.w, h: J.h, a: J.a, d: J.d, q: J.q, k: J.k, kind: J.kind }; o.tm = Q.target(P2, L); return o; });
    const ds = s.map(x => x.d).sort((a, b) => a - b); prevMed = ds[ds.length >> 1];
    levels.push({ g: cfg.g, r: R_OF(l), s });
    console.log(`L${l + 1} pool ${P.length} D ${ds[0]}–${ds[ds.length - 1]} med ${prevMed} trial ${s.filter(x => x.k >= 5).length}`);
  });
  fs.writeFileSync(OUT, JSON.stringify({ v: 1, levels }));
  console.log('wrote', OUT, (fs.statSync(OUT).size / 1024).toFixed(0) + ' KB');
}
if (args.includes('--merge')) merge();
else if (args.includes('--level')) pool(+arg('--level') - 1, +arg('--part', 0));
else {
  // all the pools, a process each (the hard levels first: they take longest), then the choice
  const jobs = LV.map((_, l) => l).sort((a, b) => b - a), cpu = Math.max(1, require('os').cpus().length);
  let at = 0;
  const run = () => at >= jobs.length ? Promise.resolve() : new Promise((ok, no) => { const l = jobs[at++];
    if (fs.existsSync(`${DIR}/pool-${l + 1}.json`) && !args.includes('--fresh')) return ok();
    const c = cp.spawn(process.execPath, [__filename, '--level', String(l + 1), '--pool', String(POOL)], { stdio: ['ignore', 'inherit', 'inherit'] });
    c.on('close', code => code ? no(new Error('L' + (l + 1))) : ok()); }).then(run);
  Promise.all(Array.from({ length: cpu }, run)).then(merge);
}
