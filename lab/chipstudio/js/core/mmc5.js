/* BIT8YTE — Nintendo MMC5: two pulse channels at $5000-$5007 and the 8-bit PCM register $5011.
   The pulses are the 2A03's without the sweep unit: periods below 8 are not silenced, the envelope and the length
   counter run from the MMC5's own 240 Hz clock. They are mixed linearly at the level of an APU pulse, and inverted
   (as on the cart). $5015 enables them as $4015 does. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const LEN = [10, 254, 20, 2, 40, 4, 80, 6, 160, 8, 60, 10, 14, 12, 26, 14, 12, 16, 24, 18, 48, 20, 96, 22, 192, 24, 72, 26, 16, 28, 32, 30];
const QUARTER = 7457;                 // CPU cycles of the 240 Hz clock
const KP = 95.88 / (8128 / 15 + 100) / 15;   // a step of a lone APU pulse at full volume
const KPCM = 0.0012;                  // a step of the PCM DAC (an APU DMC step's size, inverted with the rest)

class MMC5 {
  constructor(bus) {
    this.bus = bus; const P = CS.APU_Pulse;
    this.p1 = new P(false); this.p2 = new P(true);
    for (const p of [this.p1, this.p2]) { p.muted = () => false; p.half = function () { if (!this.halt && this.len > 0) this.len--; }; }
    this.ch = [this.p1, this.p2]; this.lv = new Float32Array(3); this.mute = 0; this.reset();
  }
  reset() { for (const c of this.ch) c.reset(); this.pcm = 0; this.fq = QUARTER; this.out = 0; this.lv.fill(0); }
  emit(t) {
    const L = this.lv, m = this.mute; L[0] = this.p1.level(); L[1] = this.p2.level(); L[2] = this.pcm / 255;
    let o = -(((m & 1 ? 0 : L[0]) + (m & 2 ? 0 : L[1])) * KP + (m & 4 ? 0 : this.pcm) * KPCM);
    if (this.dc) { const M = c => { const x = c.mean(); return x ? x[0] * x[1] : 0; }; o += ((m & 1 ? 0 : M(this.p1)) + (m & 2 ? 0 : M(this.p2))) * KP; }   // the declick: the pulses' means off (a linear mix)
    o *= this.g; if (o !== this.out) { this.bus.add(t, o - this.out); this.out = o; }
  }
  refresh(t) { for (const c of this.ch) { const a = c.active(); if (a && !c.act) CS.APU_wake(c, t); c.act = a; } }
  run(tEnd) {
    const C = this.ch;
    for (;;) {
      let tn = this.fq, w = null;
      for (const c of C) if (c.act && c.next < tn) { tn = c.next; w = c; }
      if (tn >= tEnd) break;
      if (w) { w.clock(); w.next += w.per; }
      else { for (const c of C) { c.quarter(); c.half(); } this.fq += QUARTER; this.refresh(tn); }
      this.emit(tn);
    }
  }
  write(a, v, t) {
    this.run(t);
    if (a <= 0x5007) {
      const ch = a < 0x5004 ? this.p1 : this.p2; CS.APU_wake(ch, t);
      switch (a & 3) {
        case 0: ch.duty = v >> 6; ch.halt = !!(v & 0x20); ch.cvol = !!(v & 0x10); ch.V = v & 15; break;
        case 2: ch.setTimer((ch.timer & 0x700) | v); break;
        case 3: ch.setTimer((ch.timer & 0xFF) | ((v & 7) << 8)); if (ch.en) ch.len = LEN[v >> 3]; ch.step = 0; ch.es = true; break;
      }
    } else if (a === 0x5011) { if (v) this.pcm = v; }
    else if (a === 0x5015) this.ch.forEach((c, i) => { c.en = !!(v & (1 << i)); if (!c.en) c.len = 0; });
    this.refresh(t); this.emit(t);
  }
  end(len) { this.run(len); for (const c of this.ch) c.next -= len; this.fq -= len; }
}
MMC5.prototype.g = 1;
CS.MMC5 = MMC5;
})(typeof globalThis !== 'undefined' ? globalThis : this);
