#!/usr/bin/env node
/* ペンギンすべり — build the boards: stages.json (20 LEVEL × 80), variants.json (5 rules × 80), daily.json (3 × 366), daily-var.json.
   node puzzle/floe/tools/gen.js pool <what> [--jobs 4]   what: stages | variants | daily | dvar | all — the candidates, run on worker
        threads; each finished board is appended to /tmp/floe-gen/<group>.jsonl, so a stopped run goes on where it was
   node puzzle/floe/tools/gen.js build                       choose from the pools and write the four files
   A candidate: engine.generate (a random pond, then a climb: first the fewest shoves into the wanted range, then the fun score). */
'use strict';
const path = require('path'), fs = require('fs');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const E = require(path.join(__dirname, '..', 'engine.js'));
const DIR = '/tmp/floe-gen';
const ROOT = path.join(__dirname, '..');

// ------------------------------------------------------------------ what to make
// a level: g (入門 a … 達人 e), r (the ideas met by now: p slide · s stop · o order · t trap), cfgs (the boards' sizes, in turn)
const R1 = [.08, .18], R2 = [.12, .22], R3 = [.14, .24];
const LV = [
  { g: 'a', r: 'p',    cfgs: [{ n: 5, k: 2, h: 1, oMin: 3, oMax: 4, rocks: R1 }, { n: 5, k: 2, h: 2, oMin: 3, oMax: 5, rocks: R1 }, { n: 6, k: 2, h: 2, oMin: 3, oMax: 5, rocks: R1 }] },
  { g: 'a', r: 'p',    cfgs: [{ n: 5, k: 2, h: 2, oMin: 4, oMax: 6, rocks: R1 }, { n: 6, k: 2, h: 2, oMin: 4, oMax: 6, rocks: R1 }, { n: 6, k: 3, h: 2, oMin: 4, oMax: 6, rocks: R1 }] },
  { g: 'a', r: 'ps',   cfgs: [{ n: 6, k: 2, h: 2, oMin: 4, oMax: 6, rocks: R1 }, { n: 6, k: 3, h: 2, oMin: 4, oMax: 6, rocks: R1 }] },
  { g: 'a', r: 'ps',   cfgs: [{ n: 6, k: 3, h: 2, oMin: 5, oMax: 7, rocks: R2 }, { n: 6, k: 3, h: 3, oMin: 5, oMax: 7, rocks: R2 }] },
  { g: 'b', r: 'pso',  cfgs: [{ n: 6, k: 3, h: 3, oMin: 6, oMax: 8, rocks: R2 }, { n: 7, k: 3, h: 3, oMin: 6, oMax: 8, rocks: R2 }] },
  { g: 'b', r: 'pso',  cfgs: [{ n: 7, k: 3, h: 2, oMin: 7, oMax: 9, rocks: R2 }, { n: 7, k: 4, h: 3, oMin: 7, oMax: 9, rocks: R2 }] },
  { g: 'b', r: 'pso',  cfgs: [{ n: 7, k: 4, h: 3, oMin: 7, oMax: 10, rocks: R2 }] },
  { g: 'b', r: 'pso',  cfgs: [{ n: 7, k: 4, h: 3, oMin: 8, oMax: 11, rocks: R2 }, { n: 8, k: 4, h: 3, oMin: 8, oMax: 11, rocks: R2 }] },
  { g: 'c', r: 'psot', cfgs: [{ n: 7, k: 5, h: 3, oMin: 9, oMax: 12, rocks: R2 }, { n: 8, k: 4, h: 3, oMin: 9, oMax: 12, rocks: R2 }] },
  { g: 'c', r: 'psot', cfgs: [{ n: 8, k: 4, h: 3, oMin: 9, oMax: 12, rocks: R3 }] },
  { g: 'c', r: 'psot', cfgs: [{ n: 8, k: 5, h: 3, oMin: 10, oMax: 13, rocks: R2 }] },
  { g: 'c', r: 'psot', cfgs: [{ n: 8, k: 5, h: 4, oMin: 11, oMax: 14, rocks: R3 }] },
  { g: 'd', r: 'psot', cfgs: [{ n: 8, k: 5, h: 3, oMin: 12, oMax: 15, rocks: R2 }] },
  { g: 'd', r: 'psot', cfgs: [{ n: 8, k: 5, h: 4, oMin: 12, oMax: 16, rocks: R3 }, { n: 8, k: 6, h: 4, oMin: 12, oMax: 16, rocks: R3 }] },
  { g: 'd', r: 'psot', cfgs: [{ n: 8, k: 6, h: 4, oMin: 13, oMax: 17, rocks: R3 }] },
  { g: 'd', r: 'psot', cfgs: [{ n: 8, k: 6, h: 4, oMin: 14, oMax: 18, rocks: R3 }] },
  { g: 'e', r: 'psot', cfgs: [{ n: 9, k: 5, h: 4, oMin: 14, oMax: 18, rocks: R3 }] },
  { g: 'e', r: 'psot', cfgs: [{ n: 9, k: 6, h: 4, oMin: 15, oMax: 20, rocks: R3 }] },
  { g: 'e', r: 'psot', cfgs: [{ n: 9, k: 6, h: 5, oMin: 16, oMax: 21, rocks: R3 }] },
  { g: 'e', r: 'psot', cfgs: [{ n: 9, k: 6, h: 5, oMin: 17, oMax: 24, rocks: R3 }, { n: 9, k: 7, h: 5, oMin: 17, oMax: 24, rocks: R3 }] },
];
const PER = 80, POOL = 104;
// the variants: four steps of 20, each a size and a range
const VSTEP = [{ n: 6, k: 3, h: 2, oMin: 4, oMax: 7, rocks: R1 }, { n: 7, k: 3, h: 3, oMin: 6, oMax: 9, rocks: R2 }, { n: 7, k: 4, h: 3, oMin: 8, oMax: 12, rocks: R2 }, { n: 8, k: 5, h: 4, oMin: 10, oMax: 15, rocks: R3 }];
const VKEYS = ['snow', 'stone', 'deep', 'ps', 'time'];
const VPOOL = 23;   // per step
const DAILY = { e: { n: 6, k: 3, h: 2, oMin: 4, oMax: 7, rocks: R1 }, m: { n: 7, k: 4, h: 3, oMin: 7, oMax: 11, rocks: R2 }, h: { n: 8, k: 5, h: 4, oMin: 11, oMax: 16, rocks: R3 } };
const DVAR_N = 32;
const vcfg = (v, c) => { const o = Object.assign({}, c); if (v === 'deep') { o.k = Math.max(o.k, o.h + 1); o.h = Math.max(3, o.h); } if (v !== 'time') o.v = v; return o; };

// every job: { group, i, seed, cfg }
function jobs(what) {
  const J = [];
  if (what === 'stages' || what === 'all') LV.forEach((L, l) => { for (let i = 0; i < POOL; i++) J.push({ group: 'L' + (l + 1), i, seed: E.hash('floe:L' + l + ':' + i), cfg: L.cfgs[i % L.cfgs.length] }); });
  if (what === 'variants' || what === 'all') VKEYS.forEach(v => VSTEP.forEach((c, k) => { for (let i = 0; i < VPOOL; i++) J.push({ group: 'V-' + v, i: k * 100 + i, seed: E.hash('floe:V:' + v + ':' + k + ':' + i), cfg: Object.assign(vcfg(v, c), { step: k }) }); }));
  if (what === 'daily' || what === 'all') ['e', 'm', 'h'].forEach(t => { for (let i = 0; i < (t === 'e' ? 470 : 420); i++) J.push({ group: 'D-' + t, i, seed: E.hash('floe:D:' + t + ':' + i), cfg: Object.assign({}, DAILY[t], { n: DAILY[t].n }) }); });
  if (what === 'dvar' || what === 'all') [['m', ['snow', 'stone', 'deep']], ['h', ['snow', 'stone', 'deep', 'ps']]].forEach(([t, rs]) => rs.forEach(v => { for (let i = 0; i < DVAR_N + 4; i++) J.push({ group: 'DV-' + t + '-' + v, i, seed: E.hash('floe:DV:' + t + ':' + v + ':' + i), cfg: vcfg(v, DAILY[t]) }); }));
  return J;
}
function run(job) {
  const base = Object.assign({ iters: 160, starts: 2, max: 50000, qMin: 72 }, job.cfg);
  let J = E.generate(job.seed, base);
  // a level that cannot reach its range: try once more a little lower
  if (!J) J = E.generate(job.seed + 1, Object.assign({}, base, { oMin: Math.max(1, base.oMin - 2) }));
  return J;
}

if (!isMainThread) {
  parentPort.on('message', job => { let J = null; try { J = run(job); } catch (e) { J = null; } parentPort.postMessage({ job, J }); });
} else {
  const args = process.argv.slice(2), arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
  const cmd = args[0];
  if (cmd === 'pool') {
    fs.mkdirSync(DIR, { recursive: true });
    const done = new Set();
    for (const f of fs.readdirSync(DIR)) if (f.endsWith('.jsonl')) for (const line of fs.readFileSync(path.join(DIR, f), 'utf8').split('\n')) { if (!line) continue; try { const x = JSON.parse(line); done.add(x.g + ':' + x.i); } catch (e) {} }
    const todo = jobs(args[1] || 'all').filter(j => !done.has(j.group + ':' + j.i));
    const N = +arg('--jobs', 4); let next = 0, fin = 0; const t0 = Date.now();
    console.log('jobs', todo.length);
    for (let w = 0; w < N; w++) {
      const wk = new Worker(__filename);
      const feed = () => { if (next < todo.length) wk.postMessage(todo[next++]); else wk.terminate(); };
      wk.on('message', ({ job, J }) => {
        fs.appendFileSync(path.join(DIR, job.group + '.jsonl'), JSON.stringify({ g: job.group, i: job.i, J, step: job.cfg.step }) + '\n');
        fin++; if (fin % 20 === 0) console.log(fin, '/', todo.length, Math.round((Date.now() - t0) / 1000) + 's');
        feed();
      });
      feed();
    }
  } else if (cmd === 'build') build();
}

// ------------------------------------------------------------------ choose and write
function readPool(group) {
  const f = path.join(DIR, group + '.jsonl'); if (!fs.existsSync(f)) return [];
  const seen = new Set(), out = [];
  for (const line of fs.readFileSync(f, 'utf8').split('\n')) { if (!line) continue; const x = JSON.parse(line); if (!x.J || seen.has(x.J.b)) continue; seen.add(x.J.b); x.J._i = x.i; x.J._step = x.step; out.push(x.J); }
  return out;
}
const tidyJ = J => { const o = { n: J.n, b: J.b, o: J.o, d: J.d, q: J.q, kk: J.kk }; if (J.ps) o.ps = 1; if (J.v) o.v = J.v; if (J.tl) o.tl = J.tl; return o; };
// pick n spread over the difficulty, the best of each slice; in blocks of five, the fifth the hardest
function choose(P, n, qMin) {
  let Q = P.filter(x => x.q >= qMin); if (Q.length < n) Q = P.slice().sort((a, b) => b.q - a.q).slice(0, n);
  Q.sort((a, b) => a.d - b.d);
  const pick = [];
  for (let i = 0; i < n && pick.length < Q.length; i++) { const lo = Math.floor(i * Q.length / n), hi = Math.max(lo + 1, Math.floor((i + 1) * Q.length / n));
    const seg = Q.slice(lo, hi).filter(x => !pick.includes(x)).sort((a, b) => b.q - a.q); const x = seg[0] || Q.find(y => !pick.includes(y)); if (x) pick.push(x); }
  pick.sort((a, b) => a.d - b.d);
  const out = [];
  for (let b = 0; b < pick.length; b += 5) { const B = pick.slice(b, b + 5); const top = B.pop(); B.sort((a, b2) => (a.n - b2.n) || (a.b < b2.b ? -1 : 1)); out.push(...B, top); }
  return out;
}
// LEVEL 1's first five: the teaching boards (one idea each, checked by tools/test.js)
const TEACH = [
  ['.....', '.....', 'P.B.o', '.....', '.....'],   // 押すと すべって 穴へ
  ['..o..', '.....', '..B..', '.....', 'P....'],   // まわりこんで押す
  ['.....', '.....', '.B..#', '...o.', 'P....'],   // 岩で止める
  ['.o.#.', '.....', 'B..B.', '.....', '..P..'],   // 荷物で止める
  ['...P#', '...B.', 'oB...', '.....', '.##.o'],   // 穴をふさいで渡る
].map(r => ({ n: r.length, b: r.join('') }));
function teach() {
  const out = [];
  for (const T of TEACH) { const P = E.parse(T), m = E.metrics(P); if (!m) throw new Error('teach board has no way: ' + T.b); out.push(Object.assign({}, T, { o: m.o, d: m.D, q: m.q, kk: m.kk })); }
  return out;
}
function build() {
  const report = [];
  // stages
  const levels = LV.map((L, l) => {
    const P = readPool('L' + (l + 1));
    let s = choose(P, l === 0 ? PER - 5 : PER, 70);
    if (l === 0) s = teach().concat(s);
    report.push(`L${l + 1} ${L.g} pool ${P.length} → ${s.length}  o ${Math.min(...s.map(x => x.o))}-${Math.max(...s.map(x => x.o))}  q≥${Math.min(...s.map(x => x.q))}`);
    return { g: L.g, r: L.r, s: s.map(tidyJ) };
  });
  fs.writeFileSync(path.join(ROOT, 'stages.json'), JSON.stringify({ v: 1, levels }));
  // variants: 4 steps × 20
  const sets = VKEYS.map(v => {
    const P = readPool('V-' + v), s = [];
    for (let k = 0; k < 4; k++) { const Pk = P.filter(x => x._step === k); s.push(...choose(Pk, 20, 70)); }
    if (v === 'time') s.forEach(J => { J.tl = Math.round((14 + J.o * 5.5 + J.n * J.n * .2) / 5) * 5; });
    report.push(`V ${v} → ${s.length}  o ${Math.min(...s.map(x => x.o))}-${Math.max(...s.map(x => x.o))}`);
    return { k: v, s: s.map(tidyJ) };
  });
  fs.writeFileSync(path.join(ROOT, 'variants.json'), JSON.stringify({ v: 1, sets }));
  // daily: 366 each, the order mixed (the page picks by the day number)
  const D = { v: 1 };
  ['e', 'm', 'h'].forEach(t => { const P = readPool('D-' + t).filter(x => x.q >= 70); const R = E.rng(E.hash('floe:dsh:' + t)); R.shuffle(P); D[t] = P.slice(0, 366).map(tidyJ); report.push(`D ${t} ${P.length} → ${D[t].length}`); });
  fs.writeFileSync(path.join(ROOT, 'daily.json'), JSON.stringify(D));
  const DV = { v: 1, m: {}, h: {} };
  [['m', ['snow', 'stone', 'deep']], ['h', ['snow', 'stone', 'deep', 'ps']]].forEach(([t, rs]) => rs.forEach(v => { const P = readPool('DV-' + t + '-' + v).filter(x => x.q >= 70).sort((a, b) => a._i - b._i).slice(0, DVAR_N); DV[t][v] = P.map(tidyJ); report.push(`DV ${t} ${v} → ${P.length}`); }));
  fs.writeFileSync(path.join(ROOT, 'daily-var.json'), JSON.stringify(DV));
  console.log(report.join('\n'));
}
module.exports = { LV, VKEYS, DAILY };
