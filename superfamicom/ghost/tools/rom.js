// GHOST TRAIN (SFC): the data banks. A sequential writer over LoROM banks ($84 on, 32 KB each at $8000-$FFFF) that
// never splits a record across a bank, and a symbol list written out as a ca65 include (constants = 24-bit addresses).
const fs = require('fs'), crypto = require('crypto');
class Rom {
  constructor(firstBank) { this.bank = firstBank; this.off = 0; this.banks = [Buffer.alloc(0x8000, 0xFF)]; this.first = firstBank; this.syms = []; this.used = [0]; this.seen = new Map(); }
  addr() { return (this.bank << 16) | (0x8000 + this.off); }
  nextBank() { this.bank++; this.off = 0; this.banks.push(Buffer.alloc(0x8000, 0xFF)); }
  // place bytes (≤ 32 KB) without crossing a bank, first fit over the banks so far (no record relies on being next to
  // another); returns the 24-bit address
  // a record with the same bytes (and alignment) as one placed before shares its address (the column maps, courses and
  // boss pieces repeat a lot: ~600 KB)
  put(buf, align) {
    if (buf.length > 0x8000) throw new Error('record over 32 KB: ' + buf.length);
    const key = (align || 0) + ':' + crypto.createHash('sha1').update(buf).digest('base64'), had = this.seen.get(key);
    if (had !== undefined) return had;
    const a = this.put1(buf, align); this.seen.set(key, a); return a;
  }
  // (ROMSTAT=1: bytes per caller, for finding what to pack)
  stat(n) { if (!process.env.ROMSTAT) return; const f = new Error().stack.split('\n').slice(2).find(l => !l.includes('rom.js')) || ''; const m = f.match(/tools\/(\w+\.js):(\d+)/); const k = m ? (m[1] === 'pack.js' ? m[1] + ':' + m[2] : m[1]) : '?'; (this.st = this.st || {})[k] = (this.st[k] || 0) + n; }
  put1(buf, align) {
    this.stat(buf.length);
    this.used[this.bank - this.first] = this.off;
    for (let i = 0; i < this.banks.length; i++) {
      let u = this.used[i] || 0; if (align && u % align) u += align - u % align;
      if (u + buf.length > 0x8000) continue;
      buf.copy(this.banks[i], u); this.used[i] = u + buf.length;
      if (i === this.bank - this.first) this.off = this.used[i];
      return ((this.first + i) << 16) | (0x8000 + u);
    }
    this.nextBank(); this.used[this.bank - this.first] = 0; return this.put1(buf, align);
  }
  // a big block that may run over many banks, starting at a bank's start (tile data: tile n at bank+(n>>10), (n&1023)*32)
  // (the same bytes as a big block before share its address: the lessons and the bonus reuse the midway's mid and BG3 tiles)
  putBig(buf) {
    const key = 'big:' + crypto.createHash('sha1').update(buf).digest('base64'), had = this.seen.get(key);
    if (had !== undefined) return had;
    const a = this.putBig1(buf); this.seen.set(key, a); return a;
  }
  // a layer's tiles (src/layer.s TileUp adds the block's low address): one bank's worth or less goes first-fit into
  // any bank's free tail like a record; more starts a bank (putBig)
  putTiles(buf) {
    const key = 'big:' + crypto.createHash('sha1').update(buf).digest('base64'), had = this.seen.get(key);
    if (had !== undefined) return had;
    const a = buf.length <= 0x8000 ? this.put1(buf) : this.putBig1(buf); this.seen.set(key, a); return a;
  }
  putBig1(buf) {
    this.stat(buf.length);
    this.used[this.bank - this.first] = this.off;
    if (this.off) this.nextBank();
    const a = this.addr();
    for (let o = 0; o < buf.length; o += 0x8000) { if (o) this.nextBank(); const part = buf.subarray(o, o + 0x8000); part.copy(this.banks[this.bank - this.first], 0); this.off = part.length; this.used[this.bank - this.first] = this.off; }
    if (this.off === 0x8000) this.nextBank();
    this.used[this.bank - this.first] = this.off;
    return a;
  }
  sym(name, v) { this.syms.push([name, v]); }
  bytes() { return Buffer.concat(this.banks.slice(0, this.bank - this.first + (this.off ? 1 : 0))); }
  writeInc(file) { fs.writeFileSync(file, this.syms.map(([n, v]) => `${n} = $${(v >>> 0).toString(16).toUpperCase()}`).join('\n') + '\n'); }
}
const w16 = (v) => { const b = Buffer.alloc(2); b.writeUInt16LE(v & 0xFFFF); return b; };
const w24 = (v) => Buffer.from([v & 255, (v >> 8) & 255, (v >> 16) & 255]);
module.exports = { Rom, w16, w24 };
