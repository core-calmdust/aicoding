#!/usr/bin/env node
/* にょろろんアナゴン — 今日の問題の新しいしかけ (nobiru/daily-var.json; 2026-12-11 ユーザー「全てのパズルゲームで、ルールを追加した場合は
   デイリーのふつう〜難しいに取り入れて欲しい」). shared/dailyvar.js decides which days ふつう / むずかしい take a しかけ the ordinary list does
   not have and which one (app.js DVAR_PLAN); this builds the rooms those days draw from: per tier and しかけ a pool of PER (the j-th
   time a しかけ comes takes room j, round the pool again after PER).
     ふつう   (its list has one-way, straight / turn and pipes): じゅうたん z · おやつ f · ヒトデ g · すなのトンネル t · スイッチの岩 k
     むずかしい (its list has every しかけ of the first chapters): ヒトデ g · すなのトンネル t · スイッチの岩 k
   Made like the chapters of those しかけ (tools/gen.js make: a walk, marks from its own answer until one answer, the chapter's mark
   must be there and needed), in the tier's room sizes, and kept to the tier's ordinary band (tools/daily-m.js: ふつう D 7–9.5, 34
   cells or more, fun 80 or more; むずかしい D 10–19, fun 75 or more). No room of the stages or the daily lists (up to turning and
   mirroring), no two near twins (tools/sim.js), spread over the band (the most fun of each slice), then shuffled.
   node nobiru/tools/daily-var.js [m:g …]   (one process per tier · しかけ) */
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../engine.js'), GEN = require('./gen.js'), { sim } = require('./sim.js');
const PER = 32, WANT = 64;
const SETS = {
  'm:z': { w: [6, 7], h: [7, 8], fill: [.84, .97], marks: ['zone'] },
  'm:f': { w: [6, 7], h: [7, 8], fill: [.84, .97], marks: ['food'] },
  'm:g': { w: [6, 7], h: [7, 8], fill: [.82, .97], marks: ['str', 'turn'], goal: 1, need: /\*/ },
  'm:t': { w: [6, 7], h: [7, 8], fill: [.82, .97], marks: ['turn'], tun: [1, 2], need: /T/ },
  'm:k': { w: [6, 7], h: [7, 8], fill: [.82, .97], marks: ['gate'], sw: [1, 1], need: /[rq]/ },
  'h:g': { w: [7, 7], h: [8, 10], fill: [.84, .97], marks: ['arrow', 'str', 'turn', 'zone', 'food'], goal: 1, need: /\*/ },
  'h:t': { w: [7, 7], h: [8, 10], fill: [.84, .97], marks: ['arrow', 'str', 'turn'], tun: [1, 3], need: /T/ },
  'h:k': { w: [7, 7], h: [8, 9], fill: [.84, .97], marks: ['gate', 'arrow', 'turn'], sw: [1, 2], need: /[rq]/ },
};
const BAND = { m: { D: [7, 9.5], cells: 34, q: 80 }, h: { D: [10, 19], cells: 34, q: 75 } };
function canon(J) {
  const { w, h } = J, cells = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) cells.push([x, y, J.g[y * w + x]]);
  const keys = [];
  for (let t = 0; t < 8; t++) {
    const tf = ([x, y, c]) => { let X = x, Y = y; if (t & 1) X = w - 1 - X; if (t & 2) Y = h - 1 - Y; if (t & 4) [X, Y] = [Y, X]; return [X, Y, c]; };
    const W = t & 4 ? h : w, H = t & 4 ? w : h, g = new Array(W * H);
    cells.map(tf).forEach(([X, Y, c]) => { g[Y * W + X] = c; });
    const sx = J.s % w, sy = (J.s / w) | 0, [SX, SY] = tf([sx, sy, '']);
    keys.push(W + 'x' + H + ':' + g.join('') + ':' + (SY * W + SX));
  }
  return keys.sort()[0];
}
const have = new Set();
{ const ST = require('../stages.json'), D = require('../daily.json');
  ST.levels.forEach(L => L.s.forEach(J => have.add(canon(J)))); ['e', 'm', 'h'].forEach(k => D[k].forEach(J => have.add(canon(J))));
  Object.values(D.pin || {}).forEach(o => Object.values(o).forEach(J => have.add(canon(J)))); }
function build(key) {
  const [tier] = key.split(':'), S = SETS[key], B = BAND[tier], r = E.rng(E.hashStr('nobi-dvar:1:' + key)), got = [], seen = new Set(), t0 = Date.now();
  let tries = 0;
  for (; got.length < WANT && tries < WANT * 3000; tries++) {
    const J = GEN.make(r, S); if (!J || J.ns || J.m.ab) continue;
    if (J.q < B.q || J.m.cells < B.cells || J.m.D < B.D[0] || J.m.D > B.D[1]) continue;
    const k = canon(J); if (have.has(k) || seen.has(k)) continue; seen.add(k);
    if (got.some(Q => sim(J, Q) >= .6)) continue;
    got.push(J);
    if (got.length % 8 === 0) console.error(key, got.length, 'tries', tries, ((Date.now() - t0) / 1000) | 0, 's');
  }
  if (got.length < PER) throw new Error(`not enough ${key}: ${got.length}`);
  got.sort((a, b) => a.m.D - b.m.D);
  const pick = []; for (let q = 0; q < PER; q++) { const a = Math.floor(q * got.length / PER), b = Math.max(a + 1, Math.floor((q + 1) * got.length / PER)); pick.push(got.slice(a, b).sort((x, y) => y.q - x.q)[0]); }
  const R = E.rng(E.hashStr('nobi-dvar:shuffle:' + key)); for (let i = pick.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [pick[i], pick[j]] = [pick[j], pick[i]]; }
  console.error(key, 'tries', tries, 'D', pick.map(J => J.m.D.toFixed(1)).join(' '), ((Date.now() - t0) / 1000) | 0, 's');
  return pick.map(J => ({ w: J.w, h: J.h, g: J.g, s: J.s, sol: J.sol, d: +J.m.D.toFixed(2), q: J.q }));
}
if (process.argv[2] === '--one') { process.stdout.write(JSON.stringify(build(process.argv[3]))); return; }
const file = path.join(__dirname, '..', 'daily-var.json');
const out = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { v: 1, m: {}, h: {} };
const only = process.argv.slice(2), jobs = Object.keys(SETS).filter(k => !only.length || only.includes(k));
let at = 0; const cpu = Math.max(1, require('os').cpus().length);
const run = () => { if (at >= jobs.length) return Promise.resolve(); const key = jobs[at++]; return new Promise(ok => { const c = require('child_process').spawn(process.execPath, [__filename, '--one', key], { stdio: ['ignore', 'pipe', 'inherit'] }); let b = ''; c.stdout.on('data', d => { b += d; }); c.on('close', code => { if (code) { console.error('FAILED', key); return ok(); } const [t, x] = key.split(':'); out[t][x] = JSON.parse(b); fs.writeFileSync(file, JSON.stringify(out) + '\n'); ok(); }); }).then(run); };
Promise.all(Array.from({ length: Math.min(cpu, jobs.length) }, run)).then(() => console.log('daily-var.json', fs.statSync(file).size, 'bytes'));
