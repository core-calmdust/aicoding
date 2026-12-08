#!/usr/bin/env node
/* ブラックホールさがし — writes blackhole/daily.js: today's three boxes from 2026-12-01 for DAYS days (engine dailyGen, a box given on
   an earlier day skipped so none comes twice, par measured here once). node blackhole/tools/gen-daily.js [DAYS]
   Rows: "holes:par" per day, per tier. Past the table the engine makes the box itself (tools/test.js checks the table covers two years). */
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'daily.js');
try { fs.renameSync(OUT, OUT + '.old'); } catch (e) {}
const E = require('../engine.js');
const DAYS = +(process.argv[2] || 1200), out = { from: '2026-12-01', e: [], m: [], h: [] };
const day = i => { const d = new Date(Date.UTC(2026, 11, 1 + i)); return d.toISOString().slice(0, 10); };
const seen = { e: new Set(), m: new Set(), h: new Set() };
for (let i = 0; i < DAYS; i++) {
  for (const k of ['e', 'm', 'h']) { const J = E.dailyGen(day(i), k, seen[k]); seen[k].add(J.a.join()); out[k].push(J.a.join() + ':' + J.par); }
  if (i % 100 === 99) console.log(day(i));
}
fs.writeFileSync(OUT, `/* ブラックホールさがし — today's boxes from ${out.from}, ${DAYS} days (tools/gen-daily.js). Rows: holes:par. */\n(function (D) { if (typeof module !== 'undefined' && module.exports) module.exports = D; else window.BlackHoleDaily = D; })(${JSON.stringify(out)});\n`);
try { fs.unlinkSync(OUT + '.old'); } catch (e) {}
console.log('days', DAYS, 'bytes', fs.statSync(OUT).size);
