#!/usr/bin/env node
/* ひとふでライン — 今日の問題の変わり種 (hitofude/daily-var.json; 2026-12-11 ユーザー「全てのパズルゲームで、ルールを追加した場合は
   デイリーのふつう〜難しいに取り入れて欲しい」). shared/dailyvar.js decides which days ふつう / むずかしい take a rule and which one
   (engine.js DVAR_PLAN); this builds the figures those days draw from: per tier and rule a pool of PER (the j-th time a rule comes takes
   figure j, round the pool again after PER).
   The figures are made by the 変わり種 sets' own makers (gen-variants.js MAKE: numbered lines · ふたふで · mirror · warp · key and locks
   · go straight · hidden lines; the time-limit set is a way of playing, not a rule, and stays out) with the same checks (solvable with the
   rule, tools/quality.js: clean, big enough on a phone, score ≥ 50, the rule bites), their own seeds (none is a set's figure), and kept
   to the difficulty of the ordinary daily of the tier (quality.js diff: ふつう 9〜12.2, むずかしい 10.8〜14.4; the mirror, whose figures
   read easier, a step lower). Spread over the band, nothing alike, then shuffled. node hitofude/tools/gen-daily-var.js [rule…] */
'use strict';
const fs = require('fs'), path = require('path');
const H = require('../engine.js'), Q = require('./quality.js'), { MAKE } = require('./gen-variants.js');
const PER = 32, WANT = PER * 2;
const BAND = { m: [9, 12.2], h: [10.8, 14.4] };
const BAND_R = { mir: { m: [7, 12.2], h: [8.4, 14.4] } };   // (mirror figures: half the drawing is given; their diff runs low)
// the size knob of the makers (t 0 → 1) per tier: ふつう from the middle, むずかしい the upper half
const TR = { m: [.4, .85], h: [.65, 1] };
function build(tier, k) {
  const R = H.rng(H.hash('hitofude-dvar:1:' + tier + ':' + k)), band = (BAND_R[k] && BAND_R[k][tier]) || BAND[tier], cand = [], seen = new Set();
  for (let g = 0; g < WANT * 40 && cand.length < WANT; g++) {
    const t = TR[tier][0] + R() * (TR[tier][1] - TR[tier][0]);
    let J; try { J = MAKE[k](R, t); } catch (e) { J = null; } if (!J) continue;
    J.v = k;
    const key = Q.canon(J); if (seen.has(key)) continue; seen.add(key);
    const P = H.parse(J); if (!H.solve(P, { budget: 400000 })) continue;
    const a = Q.analyze(P, { seed: 17, motif: !!J.t });
    if (!a.ok || a.mdPx < 44 || a.score < 50 || a.pClean < .15) continue;
    if (k !== 'hid' && k !== 'mir' && k !== 'warp' && a.bite != null && !(a.bite < .85 || a.bite === 0)) continue;
    if (k === 'two' && H.solve(H.parse(Object.assign({}, J, { sk: 1 })), { budget: 200000 })) continue;
    if (a.diff < band[0] || a.diff > band[1]) continue;
    J.tm = a.par; cand.push({ J, a, R: Q.raster(P) });
  }
  if (cand.length < PER) throw new Error(`not enough figures ${tier} ${k}: ${cand.length}`);
  // spread over the band (PER slices by diff, the best score of each), nothing alike
  cand.sort((x, y) => x.a.diff - y.a.diff);
  const pick = [];
  for (let q = 0; q < PER; q++) { const sl = cand.slice(Math.floor(q * cand.length / PER), Math.max(Math.floor(q * cand.length / PER) + 1, Math.floor((q + 1) * cand.length / PER))).sort((x, y) => y.a.score - x.a.score); const c = sl.find(c => !pick.includes(c) && !pick.some(x => Q.likeness(c.R, x.R) >= .75)) || sl.find(c => !pick.includes(c)); if (c) pick.push(c); }
  cand.slice().sort((x, y) => y.a.score - x.a.score).forEach(c => { if (pick.length < PER && !pick.includes(c)) pick.push(c); });
  const Rs = H.rng(H.hash('hitofude-dvar:shuffle:' + tier + ':' + k)); for (let i = pick.length - 1; i > 0; i--) { const j = Rs.int(i + 1), x = pick[i]; pick[i] = pick[j]; pick[j] = x; }
  console.error(tier, k, 'cand', cand.length, 'diff', pick.map(c => c.a.diff.toFixed(1)).sort((a, b) => a - b).join(' '));
  return pick.map(c => c.J);
}
if (process.argv[2] === '--one') { process.stdout.write(JSON.stringify(build(process.argv[3], process.argv[4]))); return; }
const only = process.argv.slice(2), PLAN = H.DVAR_PLAN[H.DVAR_PLAN.length - 1], JOBS = [];
['m', 'h'].forEach(t => PLAN[t].forEach(r => { if (!only.length || only.includes(r)) JOBS.push([t, r]); }));
const file = path.join(__dirname, '..', 'daily-var.json');
const out = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { v: 1, m: {}, h: {} }, cpu = Math.max(1, require('os').cpus().length - 1);
let at = 0;
const run = () => { if (at >= JOBS.length) return Promise.resolve(); const [t, r] = JOBS[at++]; return new Promise((ok, no) => { const c = require('child_process').spawn(process.execPath, [__filename, '--one', t, r], { stdio: ['ignore', 'pipe', 'inherit'] }); let b = ''; c.stdout.on('data', d => { b += d; }); c.on('close', code => { if (code) return no(new Error(t + ' ' + r)); out[t][r] = JSON.parse(b); ok(); }); }).then(run); };
Promise.all(Array.from({ length: Math.min(cpu, JOBS.length) }, run)).then(() => { fs.writeFileSync(file, JSON.stringify(out) + '\n'); console.log('daily-var.json', fs.statSync(file).size, 'bytes'); });
