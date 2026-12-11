#!/usr/bin/env node
/* さんすうクロス — 今日の問題の変わり種 (puzzle/mathcross/daily-var.json; 2026-12-11 ユーザー「全てのパズルゲームで、ルールを追加した場合は
   デイリーのふつう〜難しいに取り入れて欲しい」). shared/dailyvar.js decides which days ふつう / むずかしい take a 変わり種 and which one
   (puzzle/mathcross/app.js DVAR_PLAN); this builds the puzzles those days draw from: per tier and rule a pool of PER (the j-th time a rule
   comes takes puzzle j, round the pool again after PER).
   Made by the 変わり種 makers (tools/mathcross-variants-build.js GEN, the same audit: the strict uniqueness rule with the rule's own
   constraint), with their own seeds, on the boards of that tier's ordinary daily (puzzle/mathcross/pools.js DAILY: ふつう = normal on
   twin / tower / crossWin / steps3 / snake, むずかしい = hard on four / chain4 / steps3 / tower), and kept to the D band of that
   tier's ordinary daily (ふつう 12–20, むずかしい 19–34; the rule's D as the builder scores it). A rule-constraint puzzle must need
   its rule (the sums alone do not solve it). 同じ答えになる (sameans) takes larger trees for ふつう and is left out of むずかしい (its
   trees cannot reach the band); 時間制限 (timed) is a play mode, not a rule, and stays out.
   node tools/mathcross-daily-var.js            (all, one process per tier · rule)
   node tools/mathcross-daily-var.js --one m prime   (one pool, JSON to stdout) */
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../puzzle/mathcross/engine.js'), V = require('../puzzle/mathcross/variants.js'), B = require('./mathcross-variants-build.js'), PL = require('../puzzle/mathcross/pools.js');
const PER = 24, WANT = 56;
const RULES = { m: ['muldiv', 'palette', 'sameans', 'opblank', 'prime', 'big3', 'holes'], h: ['muldiv', 'palette', 'opblank', 'prime', 'big3', 'holes'] };
const BAND = { m: [12, 20], h: [19, 34] };
const shapesOf = ids => ids.flatMap(i => B.SH.variants(i));
let SAME_M = null;
function cfg(tier, id) {
  const dif = tier === 'h' ? 'hard' : 'normal';
  if (id === 'sameans') return { S: SAME_M || (SAME_M = B.SH.trees(8, 10, 7, 9).filter(B.SAMEOK)), dif };
  if (id === 'holes') return { S: tier === 'h' ? R => B.SH.holey(R, 8, 12 + Math.floor(R() * 3), 3) : R => B.SH.holey(R, 7, 10 + Math.floor(R() * 3), 2), dif };
  return { S: shapesOf(PL.DAILY[tier][1]), dif };
}
function build(tier, id) {
  const { S, dif } = cfg(tier, id), [lo, hi] = BAND[tier], got = [], seen = new Set(), t0 = Date.now();
  let tries = 0;
  for (; got.length < WANT && tries < WANT * 60; tries++) {
    const s = `mx-dvar:1:${tier}:${id}:${tries}`, P = B.GEN[id](s, E.rngOf(s), S, dif);
    if (!P) continue; P.rule = id; B.refresh(P);
    const it = B.item(P, id), code = it.c + (it.o ? '#' + it.o : ''); if (seen.has(code)) continue; seen.add(code);
    if (V.audit(V.decode(it, id)) !== 'ok') continue;
    const m = B.score(P, id);
    if ((id === 'palette' || id === 'prime' || id === 'sameans' || id === 'opblank') && !m.need) continue;
    if (m.D < lo || m.D > hi) continue;
    got.push({ it, D: m.D });
  }
  console.error(tier, id, tries, 'tries', got.length, 'in band', ((Date.now() - t0) / 1000) | 0, 's');
  if (got.length < PER) throw new Error(`not enough ${tier} ${id}: ${got.length}`);
  got.sort((a, b) => a.D - b.D);
  const pick = Array.from({ length: PER }, (_, i) => got[Math.round(i * (got.length - 1) / (PER - 1))]);
  const R = E.rngOf('mx-dvar:shuffle:' + tier + ':' + id); for (let i = pick.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)), t = pick[i]; pick[i] = pick[j]; pick[j] = t; }
  console.error(tier, id, 'D', pick.map(x => x.D.toFixed(1)).join(' '));
  return pick.map(x => x.it);
}
if (process.argv[2] === '--one') { process.stdout.write(JSON.stringify(build(process.argv[3], process.argv[4]))); return; }
const file = path.join(__dirname, '..', 'puzzle', 'mathcross', 'daily-var.json');
const out = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { v: 1, m: {}, h: {} };
const JOBS = []; for (const t of ['m', 'h']) for (const id of RULES[t]) JOBS.push([t, id]);
const only = process.argv.slice(2); const jobs = JOBS.filter(([t, id]) => !only.length || only.includes(id) || only.includes(t + ':' + id));
let at = 0; const cpu = Math.max(1, require('os').cpus().length);
const run = () => { if (at >= jobs.length) return Promise.resolve(); const [t, id] = jobs[at++]; return new Promise(ok => { const c = require('child_process').spawn(process.execPath, [__filename, '--one', t, id], { stdio: ['ignore', 'pipe', 'inherit'] }); let b = ''; c.stdout.on('data', d => { b += d; }); c.on('close', code => { if (code) { console.error('FAILED', t, id); return ok(); } out[t][id] = JSON.parse(b); fs.writeFileSync(file, JSON.stringify(out) + '\n'); ok(); }); }).then(run); };
Promise.all(Array.from({ length: Math.min(cpu, jobs.length) }, run)).then(() => console.log('daily-var.json', fs.statSync(file).size, 'bytes'));
