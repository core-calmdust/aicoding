// GHOST TRAIN (PC Engine): where the CPU time goes — run the ROM and count cycles by function (from the ELF symbols).
//   node tools/prof.js rom.pce frames [from]
'use strict';
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const { PCE } = require('./run.js');
const rom = fs.readFileSync(process.argv[2]), n = +process.argv[3] || 300, from = +process.argv[4] || 0;
const syms = execSync(`/opt/llvm-mos/bin/llvm-nm -n ${path.join(__dirname, '../build/code.pce.elf')}`).toString().split('\n')
  .map((l) => l.split(' ')).filter((a) => a.length === 3 && /[tT]/.test(a[1])).map((a) => [parseInt(a[0], 16) & 0xFFFFFF, a[2]]).sort((a, b) => a[0] - b[0]);
// (an overlay at 0x8000-0x9FFF is named by the bank in MPR4: its ELF address is bank << 16 | address)
const name = (pc0, bank) => { const pc = pc0 >= 0x8000 && pc0 < 0xA000 ? bank * 65536 + pc0 : pc0; let lo = 0, hi = syms.length - 1, r = '?'; while (lo <= hi) { const m = (lo + hi) >> 1; if (syms[m][0] <= pc) { r = syms[m][1]; lo = m + 1; } else hi = m - 1; } return r; };
const m = new PCE(new Uint8Array(rom), { sampleRate: 48000 });
const cnt = {}; let on = false;
const ex = m.exec.bind(m);
m.exec = function () { const pc = this.cpu.pc, c0 = this.cyc; ex(); if (on) { const k = name(pc, this.mpr[4]); cnt[k] = (cnt[k] || 0) + this.cyc - c0; } };
for (let i = 0; i < n; i++) { on = i >= from; m.runFrame(); m.takeSamples(); }
const tot = Object.values(cnt).reduce((a, b) => a + b, 0);
Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, +(process.env.TOP||15)).forEach(([k, v]) => console.log(k.padEnd(24), v, (v / tot * 100).toFixed(1) + '%'));
