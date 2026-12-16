// GHOST TRAIN (PC Engine): run the background prototype ROM and compare its screen with tools/world-preview.py (the
// same world drawn from the converted data in Python) at several frames.   node tools/check-bg.js <stage> frames...
'use strict';
const fs = require('fs'), path = require('path'), { execSync, execFileSync } = require('child_process');
const { PCE, shot } = require('./run.js');
const n = +process.argv[2], frames = process.argv.slice(3).map(Number);
const elf = path.join(__dirname, '../build/code.pce.elf');
const sym = (s) => parseInt(execSync(`/opt/llvm-mos/bin/llvm-nm ${elf} | grep " ${s}$"`).toString().split(' ')[0], 16) & 0x1FFF;
const aX = sym('camx'), aY = sym('camy');
const m = new PCE(new Uint8Array(fs.readFileSync(path.join(__dirname, '../ghosttrain.pce'))), { sampleRate: 48000 });
let prev = null;
for (let f = 0; f <= Math.max(...frames); f++) {
  m.runFrame(); m.takeSamples();
  const cam = [m.ram[aX] | m.ram[aX + 1] << 8, m.ram[aY] | m.ram[aY + 1] << 8];
  if (frames.includes(f) && prev) {
    // the screen shows the camera of the previous frame's table (set at its end)
    shot(m, '/tmp/cb_rom.png');
    // (the main loop can run over a frame, so the table on screen may be a frame or two older: the best of a few cameras)
    let best = null;
    for (const [dx, dy] of [[0, 0], [-1, 0], [-2, 0], [-3, 0], [-4, 0], [-2, -1], [-2, 1], [-1, -1], [-1, 1], [-3, -1], [-3, 1], [0, -1], [0, 1], [-1, -2], [-1, 2], [-2, -2], [-2, 2]]) {
      execFileSync('python3', [path.join(__dirname, 'world-preview.py'), String(n), String(prev[0] + dx), '/tmp/cb_pv.png', String(prev[1] + dy)]);
      const out = execFileSync('python3', ['-W', 'ignore', '-c', `
from PIL import Image, ImageChops
a=Image.open('/tmp/cb_rom.png').convert('RGB').crop((0,16,320,228)); b=Image.open('/tmp/cb_pv.png').convert('RGB').resize((320,212),Image.NEAREST)
d=ImageChops.difference(a,b).convert('L'); px=sum(1 for v in d.getdata() if v)
print(px, d.getbbox())
if px: o=Image.new('RGB',(650,212)); o.paste(a,(0,0)); o.paste(b,(330,0)); o.save('/tmp/cb_${f}_' + str(${dx}) + '_' + str(${dy}) + '.png')
`.replace('${dx}', dx).replace('${dy}', dy)]).toString().trim();
      const px = +out.split(' ')[0];
      if (!best || px < best.px) best = { px, out, dx, dy };
      if (!px) break;
    }
    const out = best.out + ' (camera ' + best.dx + ',' + best.dy + ')';
    console.log('frame', f, 'cam', prev.join(','), 'diff', out);
  }
  prev = cam;
}
