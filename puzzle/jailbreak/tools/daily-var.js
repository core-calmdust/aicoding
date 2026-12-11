#!/usr/bin/env node
/* だつごくスライダー！ — 今日の問題の新しいルール (jailbreak/daily-var.json; 2026-12-11 ユーザー「全てのパズルゲームで、ルールを追加した
   場合はデイリーのふつう〜難しいに取り入れて欲しい」). shared/dailyvar.js decides which days ふつう / むずかしい take a rule their list does
   not have and which one (app.js DVAR_PLAN); this builds the stages those days draw from: per tier and rule a pool of PER (the j-th
   time a rule comes takes stage j, round the pool again after PER).
     ふつう   (its week already turns through カギ・感圧板・一方通行・氷・看守・穴掘り): 二人で脱獄・かたむき・大部屋・レーザー・重い扉・シャッター・停電・通気口
     むずかしい (classic only so far): カギ・感圧板・一方通行・氷・看守・二人で脱獄・穴掘り・大部屋
   しのび足 is a way of playing (best + 2), not a rule, and stays out. The rules that never go past 17 moves (かたむき・レーザー…) stay
   in ふつう. Mined like the rule modes (tools/gen2.js: the rule checks of tools/fun.js, the rule must matter), in the tier's move band
   (ふつう 9–15, its list 9–13; むずかしい 16–24, its list 17–22: 一方通行・氷 16–20, their modes stop at 18), fun at least the
   assembler's bar, none of the stages or daily lists, the best of each slice of the move order, then shuffled.
   node jailbreak/tools/daily-var.js [m:twin …]   (candidates in /tmp/jb-dvar/, one process per tier · rule) */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const E = require('../engine.js'), L = require('./lib.js');
const PER = 24, MINE = 60;
const RULES = { m: ['twin', 'tilt', 'big', 'laser', 'heavy', 'shutter', 'lights', 'vent'], h: ['key', 'plate', 'oneway', 'ice', 'patrol', 'twin', 'dig', 'big'] };
const BAND = (t, r) => t === 'm' ? [9, 15] : r === 'oneway' || r === 'ice' ? [16, 20] : [16, 24];
const thr = (o, r) => (o <= 4 ? 22 : o <= 7 ? 42 : o <= 11 ? 52 : 60) - (r === 'tilt' ? 15 : ['ice', 'plate', 'twin', 'oneway', 'key'].includes(r) ? 6 : 0);   // tools/assemble.js
const FIELDS = ['ow', 'gd', 'ga', 'n', 'pl', 'dr', 'lk', 'gt', 'lz', 'hv', 'sr', 'sb', 'sw', 'vt'];
function encMove(m) {   // tools/addmodes.js
  if (m[0] === -1) return '!' + String.fromCharCode(48 + m[1]);
  if (m[0] === -2) return '^' + String.fromCharCode(48 + m[1]);
  const [i, dx, dy] = m, dir = dx < 0 ? 0 : dx > 0 ? 1 : dy < 0 ? 2 : 3, n = Math.abs(dx || dy);
  return String.fromCharCode(97 + i) + String.fromCharCode(48 + dir * 8 + n);
}
const DIR = '/tmp/jb-dvar';
const have = new Set();
{ const ST = require('../stages.json'), DL = require('../daily.json'), add = x => have.add(L.canon(Object.assign({ w: 6, h: 6, r: 'basic' }, x)));
  ST.courses.forEach(c => c.st.forEach(add)); Object.values(ST.modes).forEach(a => a.forEach(add)); ['e', 'm', 'h'].forEach(k => DL[k].forEach(add)); }
function pick(t, r) {
  const f = path.join(DIR, t + '_' + r + '.jsonl'); if (!fs.existsSync(f)) return null;
  const [lo, hi] = BAND(t, r), seen = new Set(), C = [];
  fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).forEach(l => {
    const x = JSON.parse(l), rec = Object.assign({ w: 6, h: 6 }, x.rec, { r }); delete rec.o; delete rec.N; delete rec.s;
    if ((rec.sr || []).some(c => (rec.sb || []).includes(c))) return;
    if (x.o < lo || x.o > hi || x.sc < thr(x.o, r)) return;
    const c = L.canon(rec); if (seen.has(c) || have.has(c)) return; seen.add(c); C.push({ rec, o: x.o, sc: x.sc });
  });
  if (C.length < PER) { console.error(t, r, 'only', C.length, 'good candidates'); return null; }
  C.sort((a, b) => a.o - b.o || b.sc - a.sc);
  const out = []; for (let q = 0; q < PER; q++) { const a = Math.floor(q * C.length / PER), b = Math.max(a + 1, Math.floor((q + 1) * C.length / PER)); out.push(C.slice(a, b).sort((x, y) => y.sc - x.sc)[0]); }
  const R = E.rng(E.hashStr('jb-dvar:shuffle:' + t + ':' + r)); for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  console.error(t, r, C.length, 'good, moves', out.map(c => c.o).join(' '));
  return out.map(c => {
    const P = E.decode(c.rec), so = E.solve(P, P.s0, 4000000); if (so.n < 1) throw new Error('unsolvable ' + r);
    const o = { g: c.rec.g }; if (c.rec.w !== 6 || c.rec.h !== 6) { o.w = c.rec.w; o.h = c.rec.h; }
    o.r = r; for (const k of FIELDS) if (c.rec[k] != null) o[k] = c.rec[k];
    o.o = so.n; o.s = so.path.map(encMove).join('');
    return o;
  });
}
const only = process.argv.slice(2), jobs = [];
for (const t of ['h', 'm']) for (const r of RULES[t]) if (!only.length || only.includes(t + ':' + r)) jobs.push([t, r]);
const file = path.join(__dirname, '..', 'daily-var.json');
const out = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { v: 1, m: {}, h: {} };
fs.mkdirSync(DIR, { recursive: true });
// mine until the pool can be filled (gen2 appends; a second run tops up), then pick
let at = 0; const cpu = Math.max(1, require('os').cpus().length);
const run = () => { if (at >= jobs.length) return Promise.resolve(); const [t, r] = jobs[at++]; return new Promise(ok => {
  const go = round => { const res = pick(t, r); if (res) { out[t][r] = res; fs.writeFileSync(file, JSON.stringify(out) + '\n'); return ok(); } if (round >= 6) { console.error('FAILED', t, r); return ok(); }
    const [lo, hi] = BAND(t, r); const c = cp.spawn(process.execPath, [path.join(__dirname, 'gen2.js'), r, String(lo), String(hi), String(MINE), path.join(DIR, t + '_' + r + '.jsonl'), String(E.hashStr('jb-dvar:' + t + ':' + r + ':' + round))], { stdio: 'inherit' }); c.on('close', () => go(round + 1)); };
  go(0); }).then(run); };
Promise.all(Array.from({ length: Math.min(cpu, jobs.length) }, run)).then(() => console.log('daily-var.json', fs.statSync(file).size, 'bytes'));
