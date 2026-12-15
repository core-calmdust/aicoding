// GHOST TRAIN (PC Engine): the heaviest main-loop passes (between the marks 1 and 2 written to 0x1800) by function.
//   node tools/prof-worst.js rom.pce frames [how many]
'use strict';
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const { PCE } = require('./run.js');
const rom = fs.readFileSync(process.argv[2]), n = +process.argv[3] || 300, top = +process.argv[4] || 5;
const syms = execSync(`/opt/llvm-mos/bin/llvm-nm -n ${path.join(__dirname, '../build/code.pce.elf')}`).toString().split('\n')
  .map((l) => l.split(' ')).filter((a) => a.length === 3 && /[tT]/.test(a[1])).map((a) => [parseInt(a[0], 16) & 0xFFFF, a[2]]).sort((a, b) => a[0] - b[0]);
const name = (pc) => { let lo = 0, hi = syms.length - 1, r = '?'; while (lo <= hi) { const m = (lo + hi) >> 1; if (syms[m][0] <= pc) { r = syms[m][1]; lo = m + 1; } else hi = m - 1; } return r; };
const m = new PCE(new Uint8Array(rom), { sampleRate: 48000 });
let cur = null, frame = 0; const passes = [];
m.onMark = (v) => { if (v === 1) cur = { frame, cnt: {}, tot: 0 }; else if (v === 2 && cur) { passes.push(cur); cur = null; } };
const ex = m.exec.bind(m);
m.exec = function () { const pc = this.cpu.pc, c0 = this.cyc; ex(); if (cur) { const k = name(pc), d = this.cyc - c0; cur.cnt[k] = (cur.cnt[k] || 0) + d; cur.tot += d; } };
for (; frame < n; frame++) { m.runFrame(); m.takeSamples(); }
passes.slice(5).sort((a, b) => b.tot - a.tot).slice(0, top).forEach((p) => {
  console.log('frame', p.frame, 'total', p.tot, Object.entries(p.cnt).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => k + ' ' + v).join(', '));
});
