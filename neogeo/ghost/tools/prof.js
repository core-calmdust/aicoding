// GHOST TRAIN (NEOGEO): where the 68000's time goes. Build with PROF=1 (src/prof.s), then
//   node tools/prof.js [frames] [plan] [from]     -> share of samples per function (build/rom.elf's symbols)
const fs = require('fs'), path = require('path'), cp = require('child_process');
const NG = require('../../../arcade/retro/ng.js');
const ROOT = path.join(__dirname, '../../..');
(async () => {
  const [frames = 1000, planf = '/tmp/gt/plan1.txt', from = 200] = process.argv.slice(2);
  const syms = cp.execSync(`m68k-linux-gnu-nm -n ${__dirname}/../build/rom.elf`).toString().split('\n').map(l => l.split(' ')).filter(a => a.length === 3 && /[tTbBdD]/.test(a[1])).map(a => [parseInt(a[0], 16), a[2], a[1]]);
  const ph = syms.find(s => s[1] === 'prof_h')[0];
  const code = syms.filter(s => /[tT]/.test(s[2]));
  const M = await NG.create(fs.readFileSync(path.join(ROOT, 'arcade/retro/ng/ngcore.wasm')), new Uint8Array(fs.readFileSync(path.join(ROOT, 'arcade/retro/ng/calmbios-aes.zip'))), new Uint8Array(fs.readFileSync(path.join(__dirname, '../ghosttrain.neo'))));
  const plan = []; for (const l of fs.readFileSync(planf, 'utf8').split('\n')) { const m = l.trim().split(/\s+/); if (m[0] && !isNaN(+m[0])) plan.push([+m[0], m.slice(1).reduce((s, k) => s | (NG.BTN[k] || 0), 0)]); }
  let pi = 0, btn = 0, base = null;
  const read = () => { const r = M.ram(), o = ph - 0x100000, h = new Uint32Array(1024); for (let i = 0; i < 1024; i++) h[i] = r[o + i * 2] << 8 | r[o + i * 2 + 1]; return h; };
  const acc = new Float64Array(1024), BASE = 0xA0000; let last = null;
  for (let f = 0; f < +frames; f++) {
    while (pi < plan.length && plan[pi][0] <= f) btn = plan[pi++][1];
    M.setButtons(0, btn); M.runFrame();
    if (f >= +from && f % 50 === 0) { const h = read(); if (last) for (let i = 0; i < 1024; i++) acc[i] += (h[i] - last[i] + 65536) % 65536; last = h; }
  }
  if (process.env.DUMP) { const [a0, a1] = process.env.DUMP.split(",").map(x => parseInt(x, 16)); for (let i = (a0 - BASE) >> 8; i < (a1 - BASE) >> 8; i++) if (acc[i]) console.log((BASE + i * 256).toString(16), acc[i]); }
  const per = new Map(); let tot = 0;
  for (let i = 0; i < 1024; i++) if (acc[i]) {
    const a = BASE + i * 256 + 128; let s = null; for (const c of code) { if (c[0] <= a) s = c; else break; }
    const k = s ? s[1] : '?'; per.set(k, (per.get(k) || 0) + acc[i]); tot += acc[i];
  }
  const lines = tot / ((+frames - +from) ) ; // samples a frame (one every 3 lines)
  console.log(`${tot} samples, ${(tot / (+frames - +from - 50) * 3).toFixed(0)} lines a frame of 264`);
  [...per].sort((a, b) => b[1] - a[1]).slice(0, 40).forEach(([k, v]) => console.log(`${(v / tot * 100).toFixed(1).padStart(5)}%  ${(v / (+frames - +from - 50) * 3).toFixed(1).padStart(6)} lines  ${k}`));
})();
