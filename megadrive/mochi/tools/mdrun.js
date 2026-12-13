// PETTANTAN! (Mega Drive): run a test ROM in the site's own emulator core (arcade/retro/md/mdcore.wasm) for n frames and
// write its SRAM where tools/perf.py reads it.   node tools/mdrun.js rom frames out.sav   (tools/perf.sh with EMU=md)
// The site's core is what players feel: its 68000 is slower than mednafen's on this game (the Z80's reads of the drums
// from the ROM and the sound's bus handovers cost more), so it shows about twice the late frames.
const fs = require('fs'), path = require('path');
const [, , rom, n, out] = process.argv;
(async () => {
  const { instance } = await WebAssembly.instantiate(fs.readFileSync(path.join(__dirname, '../../../arcade/retro/md/mdcore.wasm')), {});
  const x = instance.exports; x.md_init(1);
  const r = fs.readFileSync(rom); new Uint8Array(x.memory.buffer).set(r, x.md_rom_buffer()); x.md_load(r.length, 0);
  for (let f = 0; f < +n; f++) x.md_run_frame();
  fs.writeFileSync(out, Buffer.from(new Uint8Array(x.memory.buffer, x.md_sram(), x.md_sram_size())));
})();
