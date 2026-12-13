/* CHIP STUDIO — Namco 163: 128 bytes of sound RAM hold 1-8 wavetable channels (4-bit samples, any length that is a
   multiple of 4 up to 256) and their registers at $40-$7F. The chip updates one channel every 15 CPU cycles in turn,
   so a channel's frequency is CPU × f / (15 × 65536 × channels × length).
   Real carts output the channels one at a time (time multiplexing); here the channels are averaged, which is what
   that multiplexing sounds like once its 15-119 kHz switching is filtered away: each extra channel lowers every
   channel's level. Level: one channel at full volume ≈ 12 dB above a full 2A03 square (nesdev, submapper 3).
   $F800 sets the RAM address (bit 7: auto-increment), $4800 reads / writes it. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const K = 4 * (95.88 / (8128 / 15 + 100)) / (15 * 15);

class N163 {
  constructor(bus) { this.bus = bus; this.mute = 0; this.lv = new Float32Array(8); this.reset(); }
  reset() { this.ram = new Uint8Array(128); this.adr = 0; this.inc = false; this.next = 0; this.cur = 0; this.out = 0; this.chl = new Float32Array(8); this.lv.fill(0); }
  count() { return ((this.ram[0x7F] >> 4) & 7) + 1; }
  // channel k (0 = the first, registers at $78) one update: phase += frequency, the sample it now points at
  step(k) {
    const R = this.ram, b = 0x78 - 8 * k;
    const f = R[b] | (R[b + 2] << 8) | ((R[b + 4] & 3) << 16), L = 256 - (R[b + 4] & 0xFC);
    let ph = R[b + 1] | (R[b + 3] << 8) | (R[b + 5] << 16);
    ph = (ph + f) % (L << 16);
    R[b + 1] = ph & 255; R[b + 3] = (ph >> 8) & 255; R[b + 5] = (ph >> 16) & 255;
    const a = (R[b + 6] + (ph >> 16)) & 255, s = (R[a >> 1] >> ((a & 1) << 2)) & 15;
    this.chl[k] = (s - 8) * (R[b + 7] & 15);
  }
  emit(t) {
    const n = this.count(), m = this.mute; let sum = 0;
    for (let k = 0; k < n; k++) { this.lv[k] = Math.abs(this.chl[k]) / 120; if (!(m >> k & 1)) sum += this.chl[k]; }
    for (let k = n; k < 8; k++) this.lv[k] = 0;
    const o = sum / n * K;
    if (o !== this.out) { this.bus.add(t, o - this.out); this.out = o; }
  }
  run(tEnd) {
    while (this.next < tEnd) {
      const n = this.count(); if (this.cur >= n) this.cur = 0;
      this.step(this.cur); this.cur = (this.cur + 1) % n;
      this.emit(this.next); this.next += 15;
    }
  }
  write(a, v, t) {
    this.run(t);
    if (a === 0xF800) { this.adr = v & 0x7F; this.inc = !!(v & 0x80); }
    else if (a === 0x4800) { this.ram[this.adr] = v; if (this.inc) this.adr = (this.adr + 1) & 0x7F; }
  }
  writeRam(r, v, t) { this.run(t); this.ram[r & 0x7F] = v; }
  end(len) { this.run(len); this.next -= len; }
}
CS.N163 = N163;
})(typeof globalThis !== 'undefined' ? globalThis : this);
