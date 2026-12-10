#!/usr/bin/env node
/* プリズマティカ — 今日の問題の新しい駒 (neonmirror/daily-var.js; 2026-12-11 ユーザー「全てのパズルゲームで、ルールを追加した場合は
   デイリーのふつう〜難しいに取り入れて欲しい」). shared/dailyvar.js decides which days ふつう / むずかしい take a piece their box does not
   have and which one (app.js DVAR_PLAN); this builds the boxes those days draw from: per tier and piece a pool of PER (the j-th time a
   piece comes takes box j, round the pool again after PER).
     ふつう   (its box: 鏡3＋ブロック1): ハーフミラー s · 色の鏡 c · 片面ミラー o
     むずかしい (its box: 鏡3＋ブロック1＋ハーフミラー1): 色の鏡 c · 片面ミラー o
   6×6 like the daily, made as the courses' boxes (engine gen with the course's techniques required, tools/gen-stages.js: the box shows
   the piece at work — a split laser, a laser out in colour and dyed twice, a laser through a one-way mirror's back and one whose way
   back is not its way), one answer, and the tier's par (the CPU's laser count, the median of 3 runs): ふつう 8–11 (its box 8–9),
   むずかしい 10–13 (its box 10–11, at least 10). No box of the daily table. Spread over the par, then shuffled.
   node neonmirror/tools/gen-daily-var.js [m:c …]  (one process per tier · piece) */
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../engine.js');
const PER = 30, WANT = 48;
const SETS = {
  'm:s': { inv: { m: 3, s: 1 }, need: 's', par: [8, 11] },
  'm:c': { inv: { m: 1, p: 1, c: 1, y: 1 }, need: 'ce', par: [8, 11] },
  'm:o': { inv: { m: 2, o: 2 }, need: 'otw', par: [8, 11] },
  'h:c': { inv: { m: 1, p: 1, c: 1, y: 1, b: 1 }, need: 'hce', par: [10, 13] },
  'h:o': { inv: { m: 2, o: 2, b: 1 }, need: 'otwh', par: [10, 13] },
};
const key = J => J.a.map(x => x.join('.')).join(',');
const have = new Set(); { const D = require('../daily.js'); ['e', 'm', 'h'].forEach(k => D[k].forEach(r => have.add(r.split(':')[0]))); }
function build(id) {
  const S = SETS[id], got = [], seen = new Set(), t0 = Date.now(); let tries = 0;
  for (; got.length < WANT && tries < WANT * 200; tries++) {
    const P = E.gen(6, 6, S.inv, E.hash('nm-dvar:1:' + id + ':' + tries), { tries: 400, need: P => { const tg = E.tags(P); return [...S.need].every(c => tg.includes(c)); } });
    if (!P) continue;
    const J = E.pack(P), k = key(J); if (seen.has(k) || have.has(k)) continue; seen.add(k);
    const runs = []; for (let i = 0; i < 3; i++) runs.push(E.autoplay(P, { seed: 7 + i * 131 }));
    if (!runs.every(r => r.solved && r.shots > 0)) continue;
    const par = runs.map(r => r.shots).sort((a, b) => a - b)[1];
    if (par < S.par[0] || par > S.par[1]) continue;
    J.par = par; got.push(J);
    if (got.length % 8 === 0) console.error(id, got.length, 'tries', tries, ((Date.now() - t0) / 1000) | 0, 's');
  }
  if (got.length < PER) throw new Error(`not enough ${id}: ${got.length}`);
  got.sort((a, b) => a.par - b.par);
  const pick = Array.from({ length: PER }, (_, i) => got[Math.round(i * (got.length - 1) / (PER - 1))]);
  const R = E.rng(E.hash('nm-dvar:shuffle:' + id)); for (let i = pick.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [pick[i], pick[j]] = [pick[j], pick[i]]; }
  console.error(id, 'tries', tries, 'par', pick.map(J => J.par).join(' '), ((Date.now() - t0) / 1000) | 0, 's');
  return pick.map(J => key(J) + ':' + J.par);
}
if (process.argv[2] === '--one') { process.stdout.write(JSON.stringify(build(process.argv[3]))); return; }
const file = path.join(__dirname, '..', 'daily-var.js');
let out = { n: 6, m: {}, h: {} };
try { out = require(file); } catch (e) {}
const write = () => fs.writeFileSync(file, `/* プリズマティカ — today's boxes with a new piece (tools/gen-daily-var.js): n × n, tier → piece → rows "cell.code,…:par". */\n(function (D) { if (typeof module !== 'undefined' && module.exports) module.exports = D; else window.NeonMirrorDailyVar = D; })(${JSON.stringify(out)});\n`);
const only = process.argv.slice(2), jobs = Object.keys(SETS).filter(k => !only.length || only.includes(k));
let at = 0; const cpu = Math.max(1, require('os').cpus().length);
const run = () => { if (at >= jobs.length) return Promise.resolve(); const id = jobs[at++]; return new Promise(ok => { const c = require('child_process').spawn(process.execPath, [__filename, '--one', id], { stdio: ['ignore', 'pipe', 'inherit'] }); let b = ''; c.stdout.on('data', d => { b += d; }); c.on('close', code => { if (code) { console.error('FAILED', id); return ok(); } const [t, x] = id.split(':'); out[t][x] = JSON.parse(b); write(); ok(); }); }).then(run); };
Promise.all(Array.from({ length: Math.min(cpu, jobs.length) }, run)).then(() => console.log('daily-var.js', fs.statSync(file).size, 'bytes'));
