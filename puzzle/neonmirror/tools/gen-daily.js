#!/usr/bin/env node
/* プリズマティカ — writes neonmirror/daily.js: today's three boards from 2026-12-01 for DAYS days (engine dailyGen, par measured here
   once). The days are made by JOBS child processes in parallel (a board is a few seconds of the CPU prober); a board that already came
   on an earlier day of its tier is made again with the next seed. node neonmirror/tools/gen-daily.js [DAYS] [--jobs 4]
   Rows: "cell.code,cell.code…:par" per day, per tier. Past the table the engine makes the board itself (tools/test.js checks the table
   covers two years). */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const E = require('../engine.js');
const OUT = path.join(__dirname, '..', 'daily.js');
const day = i => { const d = new Date(Date.UTC(2026, 11, 1 + i)); return d.toISOString().slice(0, 10); };
const row = J => J.a.map(x => x.join('.')).join(',') + ':' + J.par;
const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
// --tiers h: make only those tiers again and keep the others' rows from the daily.js there now
const TIERS = (opt('--tiers') || 'e,m,h').split(',');
if (opt('--child')) {   // a child: days [from, to), one JSON line per day
  const [a, b] = opt('--child').split('-').map(Number);
  for (let i = a; i < b; i++) { const r = {}; for (const k of TIERS) r[k] = row(E.dailyGen(day(i), k)); process.stdout.write(JSON.stringify([i, r]) + '\n'); }
  process.exit(0);
}
const DAYS = +(args.find(x => /^\d+$/.test(x)) || 1200), JOBS = +(opt('--jobs') || 4);
const res = new Array(DAYS); let left = JOBS, doneN = 0;
const per = Math.ceil(DAYS / JOBS);
for (let j = 0; j < JOBS; j++) {
  const a = j * per, b = Math.min(DAYS, a + per); if (a >= b) { left--; continue; }
  const ch = cp.spawn(process.execPath, [__filename, '--child', a + '-' + b, '--tiers', TIERS.join()]); let buf = '';
  ch.stdout.on('data', d => { buf += d; let n; while ((n = buf.indexOf('\n')) >= 0) { const [i, r] = JSON.parse(buf.slice(0, n)); buf = buf.slice(n + 1); res[i] = r; if (++doneN % 100 === 0) console.log(doneN, 'days'); } });
  ch.stderr.pipe(process.stderr);
  ch.on('exit', () => { if (--left === 0) finish(); });
}
function finish() {
  const out = { from: '2026-12-01', e: [], m: [], h: [] }, old = TIERS.length < 3 ? require(OUT) : null;
  for (const k of ['e', 'm', 'h']) {
    if (!TIERS.includes(k)) { out[k] = old[k].slice(0, DAYS); continue; }
    const seen = new Set();
    for (let i = 0; i < DAYS; i++) {
      let r = res[i][k];
      // the same board on an earlier day: that day's next seeds, past the boards already in the table
      if (seen.has(r.split(':')[0])) { const J = E.dailyGen(day(i), k, new Set([...seen].map(x => x.replace(/\./g, ',')))); if (J) r = row(J); }
      seen.add(r.split(':')[0]); out[k].push(r);
    }
  }
  fs.writeFileSync(OUT, `/* プリズマティカ — today's boards from ${out.from}, ${DAYS} days (tools/gen-daily.js). Rows: cell.code,…:par. */\n(function (D) { if (typeof module !== 'undefined' && module.exports) module.exports = D; else window.NeonMirrorDaily = D; })(${JSON.stringify(out)});\n`);
  console.log('days', DAYS, 'bytes', fs.statSync(OUT).size);
}
