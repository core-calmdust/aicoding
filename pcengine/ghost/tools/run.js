// GHOST TRAIN (PC Engine): run the ROM in the site's emulator (arcade/retro/pce/pce.js) without a screen.
//   node tools/run.js rom.pce frames out.png [plan]   plan: "frame:buttons,..." (buttons: I II S R U D L Rt)
// Prints the CPU time the main loop used each frame (marks written to 0x1800: 1 = start, 2 = done).
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const PCE = require(path.join(__dirname, '../../../arcade/retro/pce/pce.js'));
function png(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const T = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; }
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const ch = (ty, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(ty), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', ih), ch('IDAT', zlib.deflateSync(raw)), ch('IEND', Buffer.alloc(0))]);
}
function shot(m, file) {
  const W = 512, w = m.width, h = m.height, buf = Buffer.alloc(w * h * 4), fb = Buffer.from(m.fb.buffer);
  for (let y = 0; y < h; y++) fb.copy(buf, y * w * 4, y * W * 4, y * W * 4 + w * 4);
  fs.writeFileSync(file, png(w, h, buf));
}
module.exports = { PCE, shot, png };
if (require.main === module) {
  const rom = fs.readFileSync(process.argv[2]); const n = +process.argv[3] || 60, out = process.argv[4] || '/tmp/pce.png';
  const m = new PCE(new Uint8Array(rom), { sampleRate: 48000 });
  let t1 = 0, use = [], base = 0;
  m.onMark = (v, t) => { t += base; if (v === 1) t1 = t; else if (v === 2) use.push(t - t1); };
  const shots = (process.env.SHOTS || '').split(',').filter(Boolean).map(Number);
  // PLAN="frame:buttons,..." from that frame on (buttons: I II S R U D L Rt, joined by +; empty = none)
  const B = { I: 1, II: 2, S: 4, R: 8, U: 16, D: 32, L: 64, Rt: 128 };
  const plan = (process.env.PLAN || process.argv[5] || '').split(',').filter(Boolean).map((e) => { const [f, b] = e.split(':'); return [+f, (b || '').split('+').filter(Boolean).reduce((a, k) => a | B[k], 0)]; });
  for (let i = 0; i < n; i++) { for (const [f, b] of plan) if (f === i) m.setButtons(0, b); m.runFrame(); m.takeSamples(); base += 263 * 455; if (shots.includes(i)) shot(m, out.replace('.png', '_' + i + '.png')); }
  shot(m, out);
  if (use.length) { const s = use.slice(10).sort((a, b) => a - b); console.log('main loop cycles: median', s[s.length >> 1], 'max', s[s.length - 1], 'of 119210 a frame'); }
  if (use.length && process.env.HIST) { const s = use.slice(10); const over = s.filter(v => v > 100000).length; console.log('frames over 119k:', s.filter(v => v > 119000).length, ' over 100k:', over, 'of', s.length, ' >60k:', s.filter(v => v > 60000).length, ' >30k:', s.filter(v => v > 30000).length); }
}
