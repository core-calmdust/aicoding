// GHOST TRAIN (PC Engine): the moons' blocks packed (tools/lzw.js), after tools/moon.py.
//   node pcengine/ghost/tools/moonpack.js
// build/moon.bin is rewritten: its first 1536 bytes as they were (the palettes, the glints' tables), then a table of each
// block's offset in the file (u16), then the blocks packed, none across an 8 KB bank (src/moon.c maps one bank at 0x6000
// and unpacks with scenea.s sc_lzv). Only each block's own words (build/moon.len.json: the road's 32×16 blocks are 128).
'use strict';
const fs = require('fs'), path = require('path'), lzw = require('./lzw.js');
const B = path.join(__dirname, '../build');
const bin = fs.readFileSync(`${B}/moon.bin`), lens = JSON.parse(fs.readFileSync(`${B}/moon.len.json`, 'utf8'));
const n = lens.length, head = bin.subarray(0, 1536), parts = [];
let o = 1536 + n * 2; const tab = Buffer.alloc(n * 2), pad = [];
for (let k = 0; k < n; k++) {
  const p = lzw.pack(bin.subarray(1536 + k * 512, 1536 + k * 512 + lens[k] * 2));
  if ((o >> 13) !== ((o + p.length - 1) >> 13)) { const z = 8192 - (o & 8191); pad.push(z); parts.push(Buffer.alloc(z)); o += z; }
  tab.writeUInt16LE(o, k * 2); parts.push(p); o += p.length;
}
const out = Buffer.concat([head, tab, ...parts]);
if (out.length > 65535) throw new Error('moonpack: over 64 KB');
fs.writeFileSync(`${B}/moon.bin`, out);
console.log(`moon: ${n} blocks, ${bin.length} -> ${out.length} bytes (padding ${pad.reduce((a, b) => a + b, 0)})`);
