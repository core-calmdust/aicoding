#!/usr/bin/env node
/* サムクロス — 今日の問題の変わり種 (sumcross/daily-var.json; 2026-12-11 ユーザー「全てのパズルゲームで、ルールを追加した場合はデイリーの
   ふつう〜難しいに取り入れて欲しい」). shared/dailyvar.js decides which days ふつう / むずかしい take a rule and which one (engine.js
   DVAR_PLAN); this builds the puzzles those days draw from: per tier and rule a pool of PER (the j-th time a rule comes takes puzzle j).
   The rules that change how a puzzle is read — x かけ算クロス · e 偶数マス · n 大小マーク · q はてなクロス · mix たし算×かけ算 (the
   time-limit set is a way of playing, not a rule, and stays out). Each puzzle is the tier's own daily (the same board size, cells and
   techniques: engine.js DAILY; かけ算 keeps its runs to three) with the rule on, kept to the same checks as the sets (one solution,
   solved by engine.solveLogic, quality) and near the D band of the ordinary daily of the tier. Own seeds: none of them is a set's
   puzzle. Spread over the band, then shuffled.
   node sumcross/tools/gen-daily-var.js */
'use strict';
const path = require('path'), fs = require('fs');
const E = require(path.join(__dirname, '..', 'engine.js'));
const Q = require(path.join(__dirname, 'quality.js'));
const PER = 32, POOL = 2;
const RULE = {
  x: T => Object.assign({ op: 'x', maxLen: 3, dens: T.dens + .05 }, T.w * T.h > 64 ? { w: 8, h: 8, n: [26, 44] } : {}),   // (over 8×8 a product board almost never has one answer)
  e: () => ({ op: 'e' }),
  n: () => ({ op: 'n' }),
  q: () => ({ op: 'q', hide: .18 }),
  mix: () => ({ op: 'mix' }),
};
const KINDS = ['sym', 'sym', 'mirror', 'stairs', 'free'];
const key = J => J.w + 'x' + J.h + ':' + J.a;
const kept = ['x', 'e', 'iq', 'qh', 'p'];
function build(tier, rule) {
  const T = E.DAILY[tier], [lo0, hi0] = T.D, pool = [], seen = new Set();
  // the band, widened a little when the rule makes the puzzles of the size easier or harder than the ordinary one
  for (let wide = 0; wide <= 3 && pool.length < PER * POOL; wide++) {
    const lo = lo0 - wide * .8, hi = hi0 + wide * .8;
    for (let k = 0; pool.length < PER * POOL && k < 4000; k++) {
      const cfg = Object.assign({}, T, RULE[rule](T), { D: null, kind: KINDS[k % KINDS.length] });
      const J = E.generate(E.hash('sumcross-dvar:1:' + tier + ':' + rule + ':' + wide + ':' + k), cfg, 20); if (!J) continue;
      const kk = key(J); if (seen.has(kk)) continue;
      if (J.d < lo || J.d > hi || J.q < 50) continue;
      seen.add(kk); pool.push(J);
    }
  }
  if (pool.length < PER) throw new Error('not enough puzzles ' + tier + ' ' + rule + ': ' + pool.length);
  pool.sort((a, b) => a.d - b.d);
  const pick = []; for (let q = 0; q < PER; q++) { const a = Math.floor(q * pool.length / PER), b = Math.max(a + 1, Math.floor((q + 1) * pool.length / PER)); pick.push(pool.slice(a, b).sort((x, y) => y.q - x.q)[0]); }
  const Rn = E.rng(E.hash('sumcross-dvar:shuffle:' + tier + ':' + rule)); for (let i = pick.length - 1; i > 0; i--) { const j = Math.floor(Rn() * (i + 1)), t = pick[i]; pick[i] = pick[j]; pick[j] = t; }
  console.error(tier, rule, 'pool', pool.length, 'D', pick.map(J => J.d).sort((a, b) => a - b).join(' '));
  return pick.map(J => { const P = E.parse(J), L = E.solveLogic(P), o = { w: J.w, h: J.h, a: J.a }; kept.forEach(f => { if (J[f] != null) o[f] = J[f]; });
    Object.assign(o, { d: J.d, q: J.q, k: J.k, kind: J.kind }); o.tm = Q.target(P, L); return o; });
}
// each set is also kept in /tmp/sumcross-dvar/<tier>-<rule>.json, so a later run (REUSE=1) only builds the missing ones
const CACHE = '/tmp/sumcross-dvar';
if (process.argv[2] === '--one') { const r = build(process.argv[3], process.argv[4]); fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(`${CACHE}/${process.argv[3]}-${process.argv[4]}.json`, JSON.stringify(r)); process.stdout.write(JSON.stringify(r)); return; }
const PLAN = E.DVAR_PLAN[E.DVAR_PLAN.length - 1], JOBS = [];
const out = { v: 1, m: {}, h: {} };
['m', 'h'].forEach(t => PLAN[t].forEach(r => { const f = `${CACHE}/${t}-${r}.json`; if (process.env.REUSE && fs.existsSync(f)) out[t][r] = JSON.parse(fs.readFileSync(f, 'utf8')); else JOBS.push([t, r]); }));
const cpu = Math.max(1, +(process.env.JOBS || require('os').cpus().length - 1));
let at = 0;
const run = () => { if (at >= JOBS.length) return Promise.resolve(); const [t, r] = JOBS[at++]; return new Promise((ok, no) => { const c = require('child_process').spawn(process.execPath, [__filename, '--one', t, r], { stdio: ['ignore', 'pipe', 'inherit'] }); let b = ''; c.stdout.on('data', d => { b += d; }); c.on('close', code => { if (code) return no(new Error(t + ' ' + r)); out[t][r] = JSON.parse(b); ok(); }); }).then(run); };
Promise.all(Array.from({ length: Math.min(cpu, JOBS.length) }, run)).then(() => {
  const file = path.join(__dirname, '..', 'daily-var.json');
  fs.writeFileSync(file, JSON.stringify(out) + '\n');
  console.log('daily-var.json', fs.statSync(file).size, 'bytes');
});
