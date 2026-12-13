// PETTANTAN! (Mega Drive): frames shown twice in the site's emulator core (arcade/retro/md/mdcore.wasm) — what a player sees as stutter.
//   DROPTEST=1 NODIE=1 STAGETEST=12 TEST=tools/perfplan.txt OUT=/tmp/d.bin sh build.sh && node tools/drops.js /tmp/d.bin build/rom.elf [play frames]
// counts from the first play frame (main.c DROPTEST), and prints the blanks lost in each quarter of the run
const fs = require('fs'), path = require('path');
const [, , rom, elf, P = '2400'] = process.argv;
const sym = {};
require('child_process').execSync('m68k-linux-gnu-nm ' + elf).toString().split('\n').forEach(l => { const p = l.split(' '); if (p.length === 3) sym[p[2]] = parseInt(p[0], 16) & 0xFFFF; });
(async () => {
  const { instance } = await WebAssembly.instantiate(fs.readFileSync(path.join(__dirname, '../../../arcade/retro/md/mdcore.wasm')), {});
  const x = instance.exports; x.md_init(1);
  const r = fs.readFileSync(rom); new Uint8Array(x.memory.buffer).set(r, x.md_rom_buffer()); x.md_load(r.length, 0);
  const n = +P, q = [], c = sym.drop_c; let e = [0, 0, 0], go = 0, mark = n / 4;
  for (let f = 0; f < 60 * 60 * 15; f++) {
    x.md_run_frame();
    const m = new Uint8Array(x.memory.buffer, x.md_ram(), 0x10000);
    e = [0, 2, 4].map(k => m[c + k] << 8 | m[c + k + 1]);
    if (!go) { if (e[1] > 0 && e[1] < 5) go = 1; else continue; }   /* (the counters start at the first play frame) */
    if (e[1] >= mark) { q.push(e[0]); mark += n / 4; }
    if (e[1] >= n) break;
  }
  console.log(`blanks lost ${e[0]} in ${e[1]} play frames (${(100 * e[0] / (e[0] + e[1])).toFixed(1)}% of the blanks) · late frames ${e[2]} · by quarter ${q.map((v, i) => v - (i ? q[i - 1] : 0)).join(' ')}`);
})();
