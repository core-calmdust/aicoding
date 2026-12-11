// PETTANTAN! (Mega Drive): pad the ROM to a power-of-two-ish size, write the ROM end address and the checksum.
//   node tools/fixrom.js rom.bin
const fs = require('fs');
const f = process.argv[2];
let b = fs.readFileSync(f);
let size = 0x20000; while (size < b.length) size *= 2;
const out = Buffer.alloc(size, 0xFF); b.copy(out);
out.writeUInt32BE(size - 1, 0x1A4);
let sum = 0; for (let i = 0x200; i < size; i += 2) sum = (sum + out.readUInt16BE(i)) & 0xFFFF;
out.writeUInt16BE(sum, 0x18E);
fs.writeFileSync(f, out);
console.log(`${f}: ${size / 1024} KB (used ${(b.length / 1024).toFixed(1)} KB), checksum ${sum.toString(16)}`);
