// PETTANTAN! (NEOGEO): the Mega Drive version's sound for comparison (tools/balance.sh) — the site's Mega Drive core
// under node, as the page plays it (no output filter).
//   node tools/mdrun.js <rom.bin> <frames> <out.raw>   -> interleaved int16 stereo in out.raw, the sample rate on stdout
'use strict';
const fs = require('fs'), path = require('path');
(async () => {
  const [rom, frames, out] = process.argv.slice(2);
  const { instance } = await WebAssembly.instantiate(fs.readFileSync(path.join(__dirname, '../../../arcade/retro/md/mdcore.wasm')), {});
  const x = instance.exports;
  x.md_init(1); const r = fs.readFileSync(rom); new Uint8Array(x.memory.buffer).set(r, x.md_rom_buffer()); x.md_load(r.length, 0);
  const parts = [];
  for (let f = 0; f < +frames; f++) { x.md_run_frame(); const n = x.md_audio_frames(); parts.push(Buffer.from(new Int16Array(x.memory.buffer, x.md_audio(), n * 2).slice().buffer)); }
  fs.writeFileSync(out, Buffer.concat(parts)); console.log(x.md_audio_rate_x1000() / 1000);
})();
