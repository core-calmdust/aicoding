// PETTANTAN! (Mega Drive): check a change to the sound driver write for write. A SNDHASH=1 build (main.c) plays every
// song with effects, HURRY! and a pause over it, then stage 5's song in HURRY! with the fan; snd.c hashes every byte it sends the chips (YM through the Z80's queue,
// PSG, the drum starts). This runs it in the site's core and prints the hash after each frame to out (one per line),
// so two builds can be compared with diff / cmp.   SNDHASH=1 OUT=/tmp/sh.bin sh build.sh
//   node tools/sndhash.js /tmp/sh.bin build/rom.elf out.txt   (also prints the driver's average lines a frame)
// SNDBENCH=1 builds call the driver back to back instead (interrupts off, the Z80's queue dropped): this prints its lines a call.
const fs = require('fs'), path = require('path');
const [, , rom, elf, out] = process.argv;
const sym = {}; require('child_process').execSync('m68k-linux-gnu-nm ' + elf).toString().split('\n').forEach(l => { const p = l.split(' '); if (p.length === 3) sym[p[2]] = parseInt(p[0], 16) & 0xFFFF; });
(async () => {
  const { instance } = await WebAssembly.instantiate(fs.readFileSync(path.join(__dirname, '../../../arcade/retro/md/mdcore.wasm')), {});
  const x = instance.exports; x.md_init(1);
  const r = fs.readFileSync(rom); new Uint8Array(x.memory.buffer).set(r, x.md_rom_buffer()); x.md_load(r.length, 0);
  if (sym.bench_done) {   // a SNDBENCH=1 build: frames until the 15 x 1800 calls are done
    let f = 0; const m = () => new Uint8Array(x.memory.buffer, x.md_ram(), 0x10000), at = [];
    while (!m()[sym.bench_done + 1] && f < 100000) { x.md_run_frame(); f++; at[m()[sym.bench_sg + 1]] ??= f; }
    const songs = at[14] - at[1], heavy = at[15] - at[14];
    console.log('SNDBENCH lines per call: songs', (songs * 262 / (13 * 1800)).toFixed(2), '· stage 5 HURRY! with the fan', (heavy * 262 / 1800).toFixed(2)); return;
  }
  const lines = []; let nc = 0;   // the hash as each driver call ended (snd_hd: the last 64 calls)
  for (let f = 0; f < 15 * 1800 + 120; f++) {
    x.md_run_frame();
    const m = new Uint8Array(x.memory.buffer, x.md_ram(), 0x10000), c = (m[sym.snd_nc] << 8) | m[sym.snd_nc + 1];
    for (; nc !== c; nc = (nc + 1) & 0xFFFF) { const a = sym.snd_hd + (nc & 63) * 4; lines.push(((m[a] << 24) | (m[a + 1] << 16) | (m[a + 2] << 8) | m[a + 3]) >>> 0); }
  }
  fs.writeFileSync(out, lines.map(v => v.toString(16)).join('\n') + '\n');
  const m = new Uint8Array(x.memory.buffer, x.md_ram(), 0x10000), b = sym.snd_lines;
  const sl = ((m[b] << 24) | (m[b + 1] << 16) | (m[b + 2] << 8) | m[b + 3]) >>> 0;
  console.log('calls', lines.length, 'final', lines[lines.length - 1].toString(16), 'driver lines per frame', (sl / lines.length).toFixed(2));
})();
