// GHOST TRAIN (PC Engine): run the prototype ROM and save the screen every N frames (tools/sweep-bg.py compares them).
//   node tools/sweep-dump.js <stage> <every> <dir>   prints "frame camx camy" (the camera of the frame before)
'use strict';
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const { PCE, shot } = require('./run.js');
const [n, every, dir] = [+process.argv[2], +process.argv[3], process.argv[4]];
fs.mkdirSync(dir, { recursive: true });
const elf = path.join(__dirname, '../build/code.pce.elf');
const sym = (s) => parseInt(execSync(`/opt/llvm-mos/bin/llvm-nm ${elf} | grep " ${s}$"`).toString().split(' ')[0], 16) & 0x1FFF;
const aX = sym('camx'), aY = sym('camy');
const W = JSON.parse(fs.readFileSync(path.join(__dirname, `../build/art/track${n}.json`))).W;
const m = new PCE(new Uint8Array(fs.readFileSync(path.join(__dirname, '../ghosttrain.pce'))), { sampleRate: 48000 });
let prev = null;
for (let f = 0; ; f++) {
  m.runFrame(); m.takeSamples();
  const cam = [m.ram[aX] | m.ram[aX + 1] << 8, m.ram[aY] | m.ram[aY + 1] << 8];
  if (cam[0] + 330 > W) break;
  if (f > 90 && f % every === 0 && prev) { shot(m, `${dir}/${f}.png`); console.log(f, prev[0], prev[1]); }
  prev = cam;
}
