// GHOST TRAIN (SFC): the data banks. A sequential writer over LoROM banks ($84 on, 32 KB each at $8000-$FFFF) that
// never splits a record across a bank, and a symbol list written out as a ca65 include (constants = 24-bit addresses).
const fs = require('fs');
class Rom {
  constructor(firstBank) { this.bank = firstBank; this.off = 0; this.banks = [Buffer.alloc(0x8000, 0xFF)]; this.first = firstBank; this.syms = []; }
  addr() { return (this.bank << 16) | (0x8000 + this.off); }
  nextBank() { this.bank++; this.off = 0; this.banks.push(Buffer.alloc(0x8000, 0xFF)); }
  // place bytes (≤ 32 KB) without crossing a bank; returns the 24-bit address
  put(buf, align) {
    if (buf.length > 0x8000) throw new Error('record over 32 KB: ' + buf.length);
    if (align && this.off % align) this.off += align - this.off % align;
    if (this.off + buf.length > 0x8000) this.nextBank();
    const a = this.addr(); buf.copy(this.banks[this.bank - this.first], this.off); this.off += buf.length; return a;
  }
  // a big block that may run over many banks, starting at a bank's start (tile data: tile n at bank+(n>>10), (n&1023)*32)
  putBig(buf) {
    if (this.off) this.nextBank();
    const a = this.addr();
    for (let o = 0; o < buf.length; o += 0x8000) { if (o) this.nextBank(); const part = buf.subarray(o, o + 0x8000); part.copy(this.banks[this.bank - this.first], 0); this.off = part.length; }
    if (this.off === 0x8000) this.nextBank();
    return a;
  }
  sym(name, v) { this.syms.push([name, v]); }
  bytes() { return Buffer.concat(this.banks.slice(0, this.bank - this.first + (this.off ? 1 : 0))); }
  writeInc(file) { fs.writeFileSync(file, this.syms.map(([n, v]) => `${n} = $${(v >>> 0).toString(16).toUpperCase()}`).join('\n') + '\n'); }
}
const w16 = (v) => { const b = Buffer.alloc(2); b.writeUInt16LE(v & 0xFFFF); return b; };
const w24 = (v) => Buffer.from([v & 255, (v >> 8) & 255, (v >> 16) & 255]);
module.exports = { Rom, w16, w24 };
