// code banks + data banks → the ROM: padded to a power of two (LoROM), header size byte and checksum set
const fs = require('fs'), [code, data, out] = process.argv.slice(2);
let b = Buffer.concat([fs.readFileSync(code), fs.readFileSync(data)]);
let size = 0x20000; while (size < b.length) size *= 2;
if (size > 0x400000) throw new Error('ROM over 4 MB: ' + b.length);
b = Buffer.concat([b, Buffer.alloc(size - b.length, 0xFF)]);
b[0x7FD7] = Math.log2(size / 1024);
b[0x7FDC] = 0xFF; b[0x7FDD] = 0xFF; b[0x7FDE] = 0; b[0x7FDF] = 0;
let s = 0; for (let i = 0; i < b.length; i++) s = (s + b[i]) & 0xFFFF;
b.writeUInt16LE(s ^ 0xFFFF, 0x7FDC); b.writeUInt16LE(s, 0x7FDE);
fs.writeFileSync(out, b); console.log(out, b.length >> 10, 'KB');
