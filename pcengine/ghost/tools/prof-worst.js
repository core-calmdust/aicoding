// GHOST TRAIN (PC Engine): the heaviest main-loop passes (between the marks 1 and 2 written to 0x1800) by function.
//   node tools/prof-worst.js rom.pce frames [how many]
'use strict';
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const { PCE } = require('./run.js');
const rom = fs.readFileSync(process.argv[2]), n = +process.argv[3] || 300, top = +process.argv[4] || 5;
const syms = execSync(`/opt/llvm-mos/bin/llvm-nm -n ${path.join(__dirname, '../build/code.pce.elf')}`).toString().split('\n')
  .map((l) => l.split(' ')).filter((a) => a.length === 3 && /[tT]/.test(a[1])).map((a) => [parseInt(a[0], 16) & 0xFFFFFF, a[2]]).sort((a, b) => a[0] - b[0]);
// (an overlay at 0x8000-0x9FFF is named by the bank in MPR4: its ELF address is bank << 16 | address)
const name = (pc0, bank) => { const pc = pc0 >= 0x8000 && pc0 < 0xA000 ? bank * 65536 + pc0 : pc0; let lo = 0, hi = syms.length - 1, r = '?'; while (lo <= hi) { const m = (lo + hi) >> 1; if (syms[m][0] <= pc) { r = syms[m][1]; lo = m + 1; } else hi = m - 1; } return r; };
const m = new PCE(new Uint8Array(rom), { sampleRate: 48000 });
if (process.env.PLAN) { const B = { I: 1, II: 2, S: 4, R: 8, U: 16, D: 32, L: 64, Rt: 128 }; const pl = process.env.PLAN.split(',').map((e) => { const [f, b] = e.split(':'); return [+f, (b || '').split('+').filter(Boolean).reduce((a, k) => a | B[k], 0)]; }); const rf = m.runFrame.bind(m); let fi = 0; m.runFrame = () => { for (const [f, b] of pl) if (f === fi) m.setButtons(0, b); fi++; rf(); }; }
let cur = null, frame = 0; const passes = [];
m.onMark = (v) => { if (v === 1) cur = { frame, cnt: {}, tot: 0 }; else if (v === 2 && cur) { passes.push(cur); cur = null; } };
const ex = m.exec.bind(m);
m.exec = function () { const pc = this.cpu.pc, c0 = this.cyc; ex(); if (cur) { let k = name(pc, this.mpr[4]); if (k === '?' && process.env.Q) k = '?' + this.mpr[4] + ':' + (pc >> 8).toString(16); const d = this.cyc - c0; cur.cnt[k] = (cur.cnt[k] || 0) + d; cur.tot += d; } };
for (; frame < n; frame++) { m.runFrame(); m.takeSamples(); }
(process.env.SEQ ? passes.filter((p) => p.frame >= +process.env.SEQ.split('-')[0] && p.frame < +process.env.SEQ.split('-')[1]) : process.env.MED ? (s => s.slice(s.length >> 1, (s.length >> 1) + top))(passes.slice(5).sort((a, b) => b.tot - a.tot)) : passes.slice(5).sort((a, b) => b.tot - a.tot).slice(0, top)).forEach((p) => {
  console.log('frame', p.frame, 'total', p.tot, Object.entries(p.cnt).sort((a, b) => b[1] - a[1]).slice(0, +(process.env.NF || 8)).map(([k, v]) => k + ' ' + v).join(', '));
});
