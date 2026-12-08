#!/usr/bin/env node
/* にょろろんアナゴン — today's "normal" puzzles made again (2026-12-09 ユーザー「デイリー、かんたんとふつうのレベル差があんまり感じられない
   ので、ふつうをもう少し難易度上げたい」). The old normal list was easy rooms with a bit more D (5–8.5, 29 cells against easy's 26): now normal
   is its own step between easy and hard — bigger rooms (≥ 34 cells) with a mark or two (one-way, straight / turn, a pipe), D 7–9.5.
   Reads the dm candidates (tools/gen.js dm N seed → /tmp/nobi-gen/dm-*.json) and replaces only daily.json's m (easy, hard and the stages
   stay as they are). The days before the change keep the puzzle they had (daily.json pin: date → tier → room), so a day that has
   started never changes its puzzle (and its ranking). node nobiru/tools/daily-m.js [dir] */
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../engine.js');
const { sim } = require('./sim.js');
const DIR = process.argv[2] || '/tmp/nobi-gen';
const R = [7, 9.5], QMIN = 80, CELLS = 34, KEEP_DAYS = ['2026-12-08', '2026-12-09'];
const F = path.join(__dirname, '../daily.json');
const D = JSON.parse(fs.readFileSync(F, 'utf8'));
const ST = JSON.parse(fs.readFileSync(path.join(__dirname, '../stages.json'), 'utf8'));
// the room up to turning and mirroring, with its start (the same as tools/pick.js)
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
// the puzzle each kept day had (the same walk as app.js dailyJ)
function dayIndex(d, k, n) {
  const [y, m, dd] = d.split('-').map(Number), day = Math.round(Date.UTC(y, m - 1, dd) / 864e5);
  const gcd = (a, b) => b ? gcd(b, a % b) : a; let step = 137 + 'emh'.indexOf(k) * 12; while (gcd(step, n) !== 1) step++;
  return ((day * step + 'emh'.indexOf(k) * 131) % n + n) % n;
}
const pin = D.pin || {};
for (const d of KEEP_DAYS) if (!(pin[d] && pin[d].m)) { pin[d] = pin[d] || {}; pin[d].m = D.m[dayIndex(d, 'm', D.m.length)]; }
const seen = new Set();
ST.levels.forEach(L => L.s.forEach(J => seen.add(canon(J))));
D.e.concat(D.h).forEach(J => seen.add(canon(J)));
Object.values(pin).forEach(o => Object.values(o).forEach(J => seen.add(canon(J))));
let pool = []; for (const f of fs.readdirSync(DIR)) if (f.startsWith('dm-') && f.endsWith('.json')) pool = pool.concat(JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')));
console.log('candidates', pool.length);
pool = pool.filter(J => !J.m.ab && !J.ns && J.q >= QMIN && J.m.cells >= CELLS && J.m.D >= R[0] && J.m.D <= R[1]);
console.log('in range', pool.length);
// best fun first; a room too like one already taken waits (no two near twins in the list)
pool.sort((a, b) => b.q - a.q);
const out = [];
for (const J of pool) { const k = canon(J); if (seen.has(k)) continue; seen.add(k); out.push(J); }
const near = []; const picked = [];
for (const J of out) { if (picked.length >= 420) break; if (picked.slice(-60).some(Q => sim(J, Q) >= .6)) { near.push(J); continue; } picked.push(J); }
// a fixed shuffle (the same file gives the same days)
const r = E.rng(E.hashStr('nobi-daily-m2')); for (let i = picked.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [picked[i], picked[j]] = [picked[j], picked[i]]; }
const slim = J => { const o = { w: J.w, h: J.h, g: J.g, s: J.s, sol: J.sol, d: +J.m.D.toFixed(2), q: J.q }; return o; };
D.m = picked.map(slim); D.pin = pin;
const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
const cells = J => [...J.g].filter(c => c !== '#').length;
for (const k of ['e', 'm', 'h']) console.log(k, D[k].length, 'D med', med(D[k].map(J => J.d)), 'cells med', med(D[k].map(cells)), 'marked', (D[k].filter(J => /[^#.]/.test(J.g)).length / D[k].length * 100).toFixed(0) + '%');
fs.writeFileSync(F, JSON.stringify(D));
