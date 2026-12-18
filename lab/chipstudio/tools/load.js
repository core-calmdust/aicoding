// BIT8YTE in node: the core, the importers and a BITBOX game's music (for the tests and the command-line export)
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '../../..'), HERE = path.join(__dirname, '..');
const CORE = ['js/core/blip.js', 'js/core/apu.js', 'js/core/vrc6.js', 'js/core/vrc7.js', 'js/core/fds.js', 'js/core/mmc5.js', 'js/core/n163.js', 'js/core/s5b.js', 'js/core/gb.js', 'js/core/pce.js', 'js/core/msx.js', 'js/core/fm4.js', 'js/core/sn76489.js', 'js/core/pcm.js', 'js/core/md.js', 'js/core/opn.js', 'js/core/x68k.js', 'js/core/sid.js', 'js/core/spc.js', 'js/core/paula.js', 'js/core/bubble.js', 'js/core/psx.js', 'js/core/engine.js', 'js/core/dmc.js', 'js/core/b8core.js', 'js/core/b8mfx.js', 'js/core/wasm.js', 'js/core/mfx.js', 'js/core/dac.js', 'js/core/render.js', 'js/core/par.js', 'js/core/model.js', 'js/core/presets.js', 'js/core/presets-fm4.js', 'js/core/presets-sid.js', 'js/core/presets-spc.js', 'js/core/presets-amiga.js', 'js/core/presets-psx.js', 'js/core/presets-genre.js', 'js/core/presets-demo.js', 'js/core/arrange.js', 'js/core/qplan.js', 'js/core/demo-zep.js', 'js/core/demo-micro.js', 'js/core/demos.js', 'js/core/demos-fc.js', 'js/core/demo-copper.js', 'js/core/demos-msx.js', 'js/core/demos-msx2.js', 'js/core/demos-multi.js', 'js/core/demos-multi2.js', 'js/core/demos-md.js', 'js/core/demos-opn.js', 'js/core/demos-x68k.js', 'js/core/demos-c64.js', 'js/core/demo-atrium.js', 'js/core/demos-sfc.js', 'js/core/demos-multi3.js', 'js/core/demos-amiga.js', 'js/core/demos-bubble.js', 'js/core/demos-edm.js', 'js/core/demo-abyssal.js', 'js/core/demos-psx.js', 'js/io/bitbox.js', 'js/io/famitracker.js', 'js/io/ftm.js', 'js/io/fti.js', 'js/io/smf.js', 'js/io/asm6502.js', 'js/io/nsf.js', 'js/io/nesrom.js', 'js/io/wav.js', 'js/io/vgm.js', 'js/io/cpu6502.js', 'js/io/nsfin.js', 'js/io/nsfnotes.js'];
function load() {
  for (const f of CORE) { const p = path.join(HERE, f); if (fs.existsSync(p)) vm.runInThisContext(fs.readFileSync(p, 'utf8'), { filename: f }); }
  return globalThis.CS;
}
function game(id) {
  const sb = { console, Math, Error, Array, Object, Uint8Array, Float32Array, Promise, document: {}, location: { search: '' } };
  sb.window = sb; vm.createContext(sb);
  for (const f of ['bitbox/js/chip.js', `bitbox/games/${id}/music.js`]) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sb, { filename: f });
  const CS = globalThis.CS, g = CS.BB_GAMES.find(x => x[0] === id);
  return { M: sb[g[1]], Chip: sb.Chip, g, sb };
}
function wav(file, f32, sr) {
  const n = f32.length, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(f32[i] * 32767))), 44 + i * 2);
  fs.writeFileSync(file, b);
}
module.exports = { load, game, wav, ROOT, HERE };
