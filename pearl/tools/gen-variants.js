#!/usr/bin/env node
/* パールめぐり — build variants.json: 5 rule sets × 80 puzzles (変わり種).
   hole あな (wooden blocks: the cord can not go there) · gray はいいろ (a gray pearl may be white or black) · all ぜんぶめぐる (the loop
   goes through every cell) · time タイムアタック (a time limit) · mix まぜこぜ (holes and gray pearls together).
   Each set rises in four steps of twenty (bigger boards, harder techniques). Every puzzle has exactly one answer that a person can
   reach (engine.solveLogic), really uses its rule, and is fun (quality q ≥ 70).
   node pearl/tools/gen-variants.js            (→ pearl/variants.json)
   node pearl/tools/gen-variants.js --tut      (the five tutorial boards, printed as JSON for app.js VTUT) */
'use strict';
const path = require('path'), fs = require('fs'), cp = require('child_process');
const E = require(path.join(__dirname, '..', 'engine.js'));
const Q = require(path.join(__dirname, 'quality.js'));
const args = process.argv.slice(2), OUT = args.includes('--out') ? args[args.indexOf('--out') + 1] : path.join(__dirname, '..', 'variants.json');
const PER = 20, MINQ = 70;
const STEP = [{ n: 6, maxT: 2, needT: 2 }, { n: 7, maxT: 3, needT: 2 }, { n: 8, maxT: 3, needT: 3 }, { n: 9, maxT: 4, needT: 3, trials: 2 }];
const SETS = {
  hole: s => Object.assign({ holes: Math.round(s.n * .8) }, s),
  gray: s => Object.assign({ gray: 2, grayMax: .4 }, s),
  all: s => Object.assign({}, s, { all: 1, n: s.n % 2 ? s.n + 1 : s.n }),
  time: s => Object.assign({}, s, { maxT: Math.min(3, s.maxT), needT: Math.min(3, s.needT), trials: 0 }),
  mix: s => Object.assign({ holes: Math.round(s.n * .6), gray: 2, grayMax: .35 }, s),
};
const LET = E.LET;
const key = J => [J.n, J.p, J.all ? 1 : 0].join('|');
const uses = (k, J) => { const x = (J.p.match(/x/g) || []).length, g = (J.p.match(/g/g) || []).length;
  return k === 'hole' ? x >= 2 : k === 'gray' ? g >= 2 : k === 'all' ? !!J.all : k === 'mix' ? x >= 2 && g >= 1 : true; };
function pack(k, J, P) { const L = E.solveLogic(P), o = { n: J.n, p: J.p, d: J.d, q: J.q, kk: LET[J.kk] || 'p' };
  if (J.all) o.all = 1; o.tm = Q.target(P, L);
  if (k === 'time') o.tl = Math.max(30, Math.round(Q.model(P, L) * 1.6 / 5) * 5); return o; }
function buildSet(k) {
  // never a board of the stages (the time set has no rule of its own, so a plain board could come up there too)
  const s = [], ST = path.join(__dirname, '..', 'stages.json'), seen = new Set(fs.existsSync(ST) ? JSON.parse(fs.readFileSync(ST, 'utf8')).levels.flatMap(L => L.s.map(key)) : []);
  STEP.forEach((st, i) => {
    const cfg = Object.assign({ minQ: MINQ }, SETS[k](st)), pool = [];
    let seed = E.hash('pearl-var:' + k + ':' + i), tries = 0;
    while (pool.length < PER * 3 && tries++ < 4000) {
      const J = E.generate(seed++, cfg, 6); if (!J) continue;
      const kk = key(J); if (seen.has(kk) || !uses(k, J)) continue;
      delete J.M; seen.add(kk); pool.push(J);
    }
    if (pool.length < PER) throw new Error(k + ' step ' + (i + 1) + ': only ' + pool.length);
    pool.sort((a, b) => a.d - b.d);
    for (let j = 0; j < PER; j++) { const a = Math.floor(j * pool.length / PER), b = Math.max(a + 1, Math.floor((j + 1) * pool.length / PER));
      const J = pool.slice(a, b).sort((x, y) => y.q - x.q)[0]; s.push(pack(k, J, E.parse(J))); }
    console.error(k, 'step', i + 1, 'pool', pool.length);
  });
  return s;
}
function tut(k) {
  const cfg = { hole: { n: 5, holes: 3 }, gray: { n: 5, gray: 2 }, all: { n: 6, all: 1 }, time: { n: 5 }, mix: { n: 6, holes: 3, gray: 2 } }[k];
  for (let s = 0; s < 4000; s++) { const J = E.generate('vt:' + k + ':' + s, Object.assign({ maxT: 2 }, cfg), 5); if (!J) continue;
    const pc = [...J.p].filter(c => 'wbg'.includes(c)).length; if (pc < 3 || pc > 9 || !uses(k, J) || (k === 'gray' && !J.p.includes('b'))) continue;
    const o = { n: J.n, p: J.p }; if (J.all) o.all = 1; return o; }
  throw new Error('no tut ' + k);
}
if (args[0] === '--one') { process.stdout.write(JSON.stringify(buildSet(args[1]))); return; }
if (args.includes('--tut')) { const o = {}; Object.keys(SETS).forEach(k => { o[k] = tut(k); }); console.log(JSON.stringify(o)); return; }
const KS = Object.keys(SETS), out = {}; let at = 0, cpu = +(args.includes('--cpu') ? args[args.indexOf('--cpu') + 1] : 4);
const run = () => { if (at >= KS.length) return Promise.resolve(); const k = KS[at++]; return new Promise((ok, no) => { const c = cp.spawn(process.execPath, [__filename, '--one', k], { stdio: ['ignore', 'pipe', 'inherit'] }); let b = ''; c.stdout.on('data', d => { b += d; }); c.on('close', code => code ? no(new Error(k)) : (out[k] = JSON.parse(b), ok())); }).then(run); };
Promise.all(Array.from({ length: Math.min(cpu, KS.length) }, run)).then(() => {
  fs.writeFileSync(OUT, JSON.stringify({ v: 1, sets: KS.map(k => ({ k, s: out[k] })) }));
  console.log('wrote', OUT, (fs.statSync(OUT).size / 1024).toFixed(0) + ' KB');
});
