#!/usr/bin/env node
/* ひとふでライン — recompute the ★3 target time (tm) of every stage and variant puzzle with tools/quality.js's time model, and
   the time attack's limit (tl), without choosing the puzzles again (2026-12-02 ユーザー「ほし3の条件がきつすぎる」; again the same day
   when the clock moved to the puzzle's opening; and again when that left the target too long — the allowance had counted the look twice).
   node hitofude/tools/retime.js [--write] [--json out.json]
   Prints min / median / max of the old and the new targets per level and per variant set. With --write, stages.json and
   variants.json get the new tm (and tl); nothing else in them changes. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), H = require('../engine.js'), Q = require('./quality.js');
const args = process.argv.slice(2), WRITE = args.includes('--write'), OUT = args.includes('--json') ? args[args.indexOf('--json') + 1] : '';
const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'stages.json'))), V = JSON.parse(fs.readFileSync(path.join(ROOT, 'variants.json')));
const pct = (xs, p) => { const s = xs.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const f1 = x => (x / 10).toFixed(1).padStart(5);
const rows = [];
function one(name, list, isTime) {
  const old = [], neu = [], E = [], reach = [], reach0 = [], oldTl = [], newTl = [], read = [];
  list.forEach(J => {
    const a = Q.analyze(H.parse(J), { seed: 17, motif: !!J.t });
    old.push(J.tm); neu.push(a.par); E.push(a.E); reach.push(a.reach); reach0.push(a.reach0); read.push(a.read);
    if (isTime) { oldTl.push(J.tl); const tl = Q.timeLimit(a); newTl.push(tl); if (WRITE) J.tl = tl; }
    if (WRITE) J.tm = a.par;
  });
  const r = { name, n: list.length, E: [Math.min(...E), pct(E, .5), Math.max(...E)], old: [Math.min(...old), pct(old, .5), Math.max(...old)], neu: [Math.min(...neu), pct(neu, .5), Math.max(...neu)], ratio: +(pct(neu.map((x, i) => x / old[i]), .5)).toFixed(2), read: +pct(read, .5).toFixed(1), reach: +(reach.reduce((a, b) => a + b, 0) / reach.length).toFixed(2), reach0: +(reach0.reduce((a, b) => a + b, 0) / reach0.length).toFixed(2) };
  if (isTime) r.tl = { old: [Math.min(...oldTl), pct(oldTl, .5), Math.max(...oldTl)], neu: [Math.min(...newTl), pct(newTl, .5), Math.max(...newTl)] };
  rows.push(r);
  console.log(`${name.padEnd(9)} ${String(r.n).padStart(3)}  lines ${String(r.E[0]).padStart(2)}/${String(r.E[1]).padStart(2)}/${String(r.E[2]).padStart(2)}   old ${f1(r.old[0])} /${f1(r.old[1])} /${f1(r.old[2])}   new ${f1(r.neu[0])} /${f1(r.neu[1])} /${f1(r.neu[2])}   ×${r.ratio.toFixed(2)}  read ${r.read.toFixed(1)} s  reach ${r.reach0.toFixed(2)} → ${r.reach.toFixed(2)}${isTime ? `   limit old ${r.tl.old.join('/')} s → new ${r.tl.neu.join('/')} s` : ''}`);
}
console.log('set        n   lines min/med/max   old ★3 s min / med / max      new ★3 s min / med / max   new/old  reading allowance (median)  first-try ★3 (the clock before → now)');
S.levels.forEach((L, li) => one('LEVEL ' + (li + 1), L.s));
V.sets.forEach(set => one(set.k, set.s, set.k === 'time'));
if (WRITE) { fs.writeFileSync(path.join(ROOT, 'stages.json'), JSON.stringify(S)); fs.writeFileSync(path.join(ROOT, 'variants.json'), JSON.stringify(V)); console.log('written'); }
if (OUT) fs.writeFileSync(OUT, JSON.stringify(rows));
