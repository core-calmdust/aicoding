// GHOST TRAIN (NEOGEO): run the cartridge in the site's own core (arcade/retro/ng/ngcore.wasm + the CALMDUST BIOS) under node.
//   node tools/run.js [rom] [frames] [--png out.png] [--png-every N dir] [--wav out.wav] [--plan plan.txt]
// plan lines: "<frame> <buttons>" with buttons from u d l r a b c x st (held from that frame until the next line)
const fs = require('fs'), path = require('path');
const NG = require('../../../arcade/retro/ng.js');
const png = require('../../../megadrive/mochi/tools/png.js');
const ROOT = path.join(__dirname, '../../..');
async function main() {
  const a = process.argv.slice(2), flag = (k, n = 1) => { const i = a.indexOf(k); return i < 0 ? null : a.slice(i + 1, i + 1 + n); };
  const pos = a.filter((s, i) => !s.startsWith('--') && !(a[i - 1] || '').startsWith('--'));
  const rom = new Uint8Array(fs.readFileSync(pos[0] || path.join(__dirname, '../ghosttrain.neo')));
  const frames = +(pos[1] || 300);
  const M = await NG.create(fs.readFileSync(path.join(ROOT, 'arcade/retro/ng/ngcore.wasm')), new Uint8Array(fs.readFileSync(path.join(ROOT, 'arcade/retro/ng/calmbios-aes.zip'))), rom);
  const plan = []; const pf = flag('--plan'); if (pf) for (const l of fs.readFileSync(pf[0], 'utf8').split('\n')) { const m = l.trim().split(/\s+/); if (m[0] && !isNaN(+m[0])) plan.push([+m[0], m.slice(1).reduce((s, k) => s | (NG.BTN[k] || 0), 0)]); }
  const every = flag('--png-every', 2); if (every) fs.mkdirSync(every[1], { recursive: true });
  const wav = flag('--wav'); const aud = [];
  const t0 = Date.now(); let pi = 0, btn = 0;
  for (let f = 0; f < frames; f++) {
    while (pi < plan.length && plan[pi][0] <= f) btn = plan[pi++][1];
    M.setButtons(0, btn); M.runFrame();
    if (wav) { const r = M.raw(); aud.push(Int16Array.from(r.data)); }
    if (every && f % +every[0] === 0) save(M, path.join(every[1], String(f).padStart(5, '0') + '.png'));
  }
  const p = flag('--png'); if (p) save(M, p[0]);
  if (wav) writeWav(wav[0], aud, M.raw().rate || 55943);
  console.log(`${frames} frames in ${Date.now() - t0} ms`);
}
function save(M, f) { const fb = M.frame(), rgb = Buffer.alloc(320 * 224 * 3); for (let i = 0; i < 320 * 224; i++) { rgb[i * 3] = fb[i * 4]; rgb[i * 3 + 1] = fb[i * 4 + 1]; rgb[i * 3 + 2] = fb[i * 4 + 2]; } png.write(f, 320, 224, rgb); }
function writeWav(f, parts, rate) {
  const n = parts.reduce((s, p) => s + p.length, 0), b = Buffer.alloc(44 + n * 2); let o = 44;
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(Math.round(rate), 24); b.writeUInt32LE(Math.round(rate) * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (const p of parts) for (const v of p) { b.writeInt16LE(v, o); o += 2; } fs.writeFileSync(f, b);
}
main().catch(e => { console.error(e); process.exit(1); });
