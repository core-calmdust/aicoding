#!/usr/bin/env node
/* だつごくスライダー！ — practice boards for the rule course (2026-12-08 ルールコース作り直し).
   node tools/tutgen.js <rule> <lo> <hi> [tries] [seed]
   A rule course board should be clean: as few pieces as possible, a few moves, and the rule must really shape the solution.
   Random layouts of the rule (build.js) are pruned: blocks are taken away one by one as long as the board still passes the
   rule checks of tools/fun.js and keeps at least <lo> optimal moves. Prints the best boards (fewest pieces, then fun score). */
'use strict';
const E = require('../engine.js');
const B = require('./build.js');
const F = require('./fun.js');
const [, , rule, loA, hiA, triesA, seedA] = process.argv;
const lo = +loA, hi = +hiA, TRIES = +(triesA || 300);
const R = E.rng(+(seedA || 1));
const b = B.make(R);
const nPieces = rec => new Set(rec.g.replace(/[.#%kx]/g, '')).size + (rec.g.match(/[kx]/g) || []).length;
const ok = rec => { const a = F.analyze(rec, { cap: 200000 }); return a.ok && a.o >= lo ? a : null; };
function prune(rec) {
  let cur = rec, a = ok(cur); if (!a) return null;
  for (let pass = 0; pass < 6; pass++) {
    let changed = false;
    const ls = [...new Set(cur.g.split('').filter(c => /[B-Y]/.test(c)))].filter(c => !(cur.gd && cur.gd[c]));
    for (const ch of ls) {
      const x = JSON.parse(JSON.stringify(cur)); x.g = cur.g.split(ch).join('.');
      if (x.ow) { delete x.ow[ch]; if (!Object.keys(x.ow).length) continue; }
      if (x.hv) { delete x.hv[ch]; if (!Object.keys(x.hv).length) continue; }
      const xa = ok(x); if (xa && xa.o <= hi + 2) { cur = x; a = xa; changed = true; }
    }
    // stray walls / crates too
    for (let c = 0; c < cur.g.length; c++) {
      if (!'#x'.includes(cur.g[c]) || (cur.lz || []).some(e => e[0] === c)) continue;
      const x = JSON.parse(JSON.stringify(cur)); const g = x.g.split(''); g[c] = '.'; x.g = g.join('');
      const xa = ok(x); if (xa && xa.o <= hi + 2) { cur = x; a = xa; changed = true; }
    }
    if (!changed) break;
  }
  return { rec: cur, a };
}
const out = [], seen = new Set();
for (let t = 0; t < TRIES; t++) {
  let rec;
  try {
    if (rule === 'basic' || rule === 'silent') rec = b.plainAt([lo, hi + 2], { n0: 3, n1: 7 });
    else if (rule === 'big') rec = b.plainAt([lo, hi + 2], { w: 8, h: 8, n0: 5, n1: 9, cap: 400000 });
    else rec = b.BUILD[rule]();
  } catch (e) { continue; }
  if (!rec) continue;
  rec = Object.assign({ w: 6, h: 6 }, rec, { r: rule === 'silent' ? 'basic' : rule }); delete rec.o;
  const p = prune(rec); if (!p || p.a.o > hi) continue;
  const k = p.rec.g + JSON.stringify(p.rec); if (seen.has(k)) continue; seen.add(k);
  out.push({ o: p.a.o, n: nPieces(p.rec), sc: p.a.score, sols: p.a.m.sols, rec: Object.assign(p.rec, { o: p.a.o }) });
}
out.sort((x, y) => x.n - y.n || y.sc - x.sc);
const show = []; for (const n of [...new Set(out.map(c => c.n))].slice(0, 3)) show.push(...out.filter(c => c.n === n).slice(0, +(process.env.PER || 2)));
for (const c of show) {
  const w = c.rec.w; const { g, ...rest } = c.rec;
  console.log(`${rule} o=${c.o} pieces=${c.n} fun=${c.sc} sols=${c.sols} ${JSON.stringify(c.rec)}`);
  console.log('  ' + g.match(new RegExp('.{' + w + '}', 'g')).join('\n  '));
}
console.error(rule, 'found', out.length);
