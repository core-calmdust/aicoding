/* はちみつスイーパー — 今日の問題の変わり種 (mines/daily-var.json; 2026-12-11 ユーザー「全てのパズルゲームで、ルールを追加した場合は
   デイリーのふつう〜難しいに取り入れて欲しい」). shared/dailyvar.js decides which days ふつう / むずかしい take a rule and which one
   (engine.js DVAR_PLAN); this builds the boards those days draw from: per tier and rule a pool of PER boards (the j-th time a rule comes
   takes board j, round the pool again after PER).
   The boards are made like the variant courses' (variant.js generate: solved from the start without a guess, the rule really used),
   with their own seeds (none of them is a course board), sized and filtered to the tier's own difficulty — the D of the ordinary daily
   of that tier (ふつう D 4〜8.5 on the 8×11 comb with the reading up to chains, むずかしい D 11〜17.5 with every reading) — so a rule day is
   about as hard as any other day of the tier, only different. In each pool the boards where the rule is the key most often are taken,
   spread over the band (not all at its top), and shuffled. node mines/tools/gen-daily-var.js [rule…] (one process per tier·rule) */
'use strict';
const path = require('path'), fs = require('fs');
const E = require('../engine.js'), V = require('../variant.js');
const PER = 32, POOL = 4;
// the rules' settings, as in gen-variants.js (rate · density · where the shape marks go)
const RS = {
  far: { o: { rate: .22 }, dens: 1 }, line: { o: { rate: .28 }, dens: 1.25 }, ring: { o: { rate: .22 }, dens: 1 }, axis: { o: { rate: .28 }, dens: 1.25 },
  shape: { o: { rate: .25, place: 1 }, dens: 1.6, minSp: 2 }, mix: { o: { rate: .26, place: 1, mix: ['far', 'line', 'ring', 'axis', 'shape'] }, dens: 1.25 },
};
// the tiers: the comb and the bees before the rule's density, the readings allowed, the D band of the ordinary daily of the tier
const TIERS = {
  m: { w: 8, h: 11, n: 9, maxTech: 3, lo: 4, hi: 8.5 },
  h: { w: 9, h: 13, n: 15, maxTech: 4, lo: 11, hi: 17.5, kr: [2, 3] },
};
function build(tier, rule) {
  const T = TIERS[tier], S = RS[rule], pool = [];
  const all = S.o.mix, combos = [];
  if (all) T.kr.forEach(kr => (function walk(a, from) { if (a.length === kr) { combos.push(a); return; } for (let q = from; q < all.length; q++) walk(a.concat(all[q]), q + 1); })([], 0));
  for (let k = 0; pool.length < PER * POOL && k < PER * POOL * 40; k++) {
    const sub = combos.length ? combos[k % combos.length] : null;
    const nn = Math.round(T.n * S.dens * (sub ? 1 : 1));
    const P = V.generate(Object.assign({ v: rule, g: 'c', w: T.w, h: T.h, seed: E.hash('mines-dvar:1:' + tier + ':' + rule + ':' + k), tries: 8, maxTech: T.maxTech, keys: !!S.o.place }, S.o, { n: nn }, sub ? { mix: sub } : {}));
    if (!P) continue;
    if (sub) { const has = new Set(); for (let i = 0; i < P.N; i++) if (P.mk[i]) has.add(P.mk[i] >= 10 ? 'shape' : { 3: 'far', 5: 'line', 7: 'axis', 8: 'ring' }[P.mk[i]]); if (sub.some(x => !has.has(x)) || has.size !== sub.length) continue; }
    const r = P.r; if (r.sp < (S.minSp || 3)) continue;
    const aha = r.steps.filter(s => (s.sp && s.tech >= 2) || s.key).length, D = E.metrics(P, r).D;
    if (D < T.lo || D > T.hi || aha < (tier === 'h' ? 2 : 1)) continue;
    // むずかしい keeps the ordinary daily's demand: more than the basic reading at least once
    if (tier === 'h' && r.cnt[2] + r.cnt[3] + r.cnt[4] < 1) continue;
    pool.push({ P, r, D, aha, fun: aha * 3 + r.sp / Math.max(1, r.steps.length) * 10 });
  }
  if (pool.length < PER) throw new Error('not enough boards ' + tier + ' ' + rule + ': ' + pool.length);
  // spread over the band: the pool in D order cut into PER slices, the best (most "I see!") of each slice
  pool.sort((a, b) => a.D - b.D);
  const pick = []; for (let q = 0; q < PER; q++) { const a = Math.floor(q * pool.length / PER), b = Math.floor((q + 1) * pool.length / PER); pick.push(pool.slice(a, Math.max(a + 1, b)).sort((x, y) => y.fun - x.fun)[0]); }
  // shuffled (seeded): a rule's days do not climb from easy to hard
  const R = E.rng(E.hash('mines-dvar:shuffle:' + tier + ':' + rule)); for (let i = pick.length - 1; i > 0; i--) { const j = R.int(i + 1), t = pick[i]; pick[i] = pick[j]; pick[j] = t; }
  const out = pick.map((x, q) => { const P = x.P; P.d = x.D; P.tm = Math.round(E.parTime(P, x.r) / 100); P.id = 'dv:' + tier + ':' + rule + ':' + (q + 1); const J = V.pack(P); delete J.c; J.c = x.r.clicks; return J; });
  // every board again from its packed form: solvable without a guess
  out.forEach(J => { const r = V.solveFrom(V.parse(J), { maxTech: T.maxTech }); if (!r.ok) throw new Error('unsolvable ' + J.id); });
  console.error(tier, rule, 'pool', pool.length, 'D', pick.map(x => x.D).sort((a, b) => a - b).join(' '));
  return out;
}
const JOBS = [];
const only = process.argv.slice(2).filter(a => !a.startsWith('--'));
const PLAN = E.DVAR_PLAN[E.DVAR_PLAN.length - 1];
['m', 'h'].forEach(t => PLAN[t].forEach(r => { if (!only.length || only.includes(r)) JOBS.push([t, r]); }));
if (process.argv[2] === '--one') { process.stdout.write(JSON.stringify(build(process.argv[3], process.argv[4]))); return; }
const file = path.join(__dirname, '..', 'daily-var.json');
const out = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { v: 1, m: {}, h: {} };
const cpu = Math.max(1, require('os').cpus().length - 1);
let at = 0;
const run = () => { if (at >= JOBS.length) return Promise.resolve(); const [t, r] = JOBS[at++]; return new Promise((ok, no) => { const c = require('child_process').spawn(process.execPath, [__filename, '--one', t, r], { stdio: ['ignore', 'pipe', 'inherit'] }); let b = ''; c.stdout.on('data', d => { b += d; }); c.on('close', code => { if (code) return no(new Error(t + ' ' + r)); out[t][r] = JSON.parse(b); ok(); }); }).then(run); };
Promise.all(Array.from({ length: Math.min(cpu, JOBS.length) }, run)).then(() => {
  fs.writeFileSync(file, JSON.stringify(out) + '\n');
  console.log('daily-var.json', ['m', 'h'].map(t => t + ': ' + Object.keys(out[t]).map(r => r + ' ' + out[t][r].length).join(', ')).join(' · '), fs.statSync(file).size, 'bytes');
});
