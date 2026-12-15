// write the SNES header checksum (LoROM header at 0x7FB0)
const fs = require('fs'), f = process.argv[2], b = fs.readFileSync(f);
b[0x7FDC] = 0xFF; b[0x7FDD] = 0xFF; b[0x7FDE] = 0; b[0x7FDF] = 0;
let s = 0; for (let i = 0; i < b.length; i++) s = (s + b[i]) & 0xFFFF;
b.writeUInt16LE(s ^ 0xFFFF, 0x7FDC); b.writeUInt16LE(s, 0x7FDE); fs.writeFileSync(f, b);
