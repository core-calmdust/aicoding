/* BIT8YTE — Konami VRC6: pulse ×2 (16-step duty 1/16 … 8/16, or the digital "mode" that holds the level) and the
   sawtooth (an 8-bit accumulator that adds the rate every second clock and resets after seven additions; the top 5 bits
   are the output). $9003 halts the timers or speeds them ×16 / ×256 as on the chip.
   Levels are in the same unit as apu.js's output: a VRC6 pulse step sits a touch above a 2A03 pulse step, and the saw's
   0..31 stands twice as tall as a pulse's 0..15 (measured against Game_Music_Emu for BITBOX, chip-worklet.js setHw). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const K = 0.0086;   // one level step of a VRC6 voice

function wake(c, t) { if (c.next < t) { const n = Math.floor((t - c.next) / c.per) + 1; c.lazy(n); c.next += n * c.per; } }

class VPulse {
  constructor() { this.reset(); }
  reset() { this.duty = 0; this.mode = false; this.V = 0; this.timer = 0; this.en = false; this.step = 15; this.per = 1; this.next = 0; this.act = false; this.sh = 0; }
  active() { return this.en && this.V > 0 && !this.mode; }
  level() { if (!this.en) return 0; if (this.mode) return this.V; return this.step <= this.duty ? this.V : 0; }
  mean() { return this.active() ? this.V * (this.duty + 1) / 16 : this.level(); }   // the declick's centre
  clock() { this.step = (this.step + 15) & 15; }   // counts down
  lazy(n) { if (this.en) this.step = (this.step - n % 16 + 16) & 15; }
}
class Saw {
  constructor() { this.reset(); }
  reset() { this.rate = 0; this.timer = 0; this.en = false; this.acc = 0; this.k = 0; this.per = 1; this.next = 0; this.act = false; }
  active() { return this.en; }
  level() { return this.en ? this.acc >> 3 : 0; }
  // the declick's centre: the ramp's 14 clocks hold 0, r, 2r … 6r twice each
  mean() { if (!this.en || !this.rate) return this.level(); let m = 0; for (let j = 0; j < 7; j++) m += ((j * this.rate) & 255) >> 3; return m / 7; }
  clock() { this.k++; if (this.k >= 14) { this.k = 0; this.acc = 0; } else if (!(this.k & 1)) this.acc = (this.acc + this.rate) & 255; }
  lazy(n) { if (!this.en) return; for (let i = 0; i < n % 14; i++) this.clock(); }
}

class VRC6 {
  constructor(bus) { this.bus = bus; this.p1 = new VPulse(); this.p2 = new VPulse(); this.saw = new Saw(); this.ch = [this.p1, this.p2, this.saw]; this.lv = new Float32Array(3); this.mute = 0; this.reset(); }
  reset() { for (const c of this.ch) c.reset(); this.halt = false; this.shift = 0; this.out = 0; this.lv.fill(0); }
  per(c, base) { return Math.max(1, (c.timer >> this.shift) + 1) * base; }
  emit(t) {
    const L = this.lv, m = this.mute;
    for (let i = 0; i < 3; i++) L[i] = this.ch[i].level();
    let o = ((m & 1 ? 0 : L[0]) + (m & 2 ? 0 : L[1]) + (m & 4 ? 0 : L[2])) * K;
    if (this.dc) o -= ((m & 1 ? 0 : this.p1.mean()) + (m & 2 ? 0 : this.p2.mean()) + (m & 4 ? 0 : this.saw.mean())) * K;   // the declick
    o *= this.g; if (o !== this.out) { this.bus.add(t, o - this.out); this.out = o; }
  }
  refresh(t) { for (const c of this.ch) { const a = c.active() && !this.halt; if (a && !c.act) wake(c, t); c.act = a; } }
  run(tEnd) {
    const C = this.ch;
    for (;;) {
      let tn = tEnd, w = null;
      for (let i = 0; i < 3; i++) { const c = C[i]; if (c.act && c.next < tn) { tn = c.next; w = c; } }
      if (!w) break;
      w.clock(); w.next += w.per; this.emit(tn);
    }
  }
  write(a, v, t) {
    this.run(t);
    const hi = a & 0xF000, r = a & 3;
    if (hi === 0x9000 && r === 3) { this.halt = !!(v & 1); this.shift = v & 4 ? 8 : v & 2 ? 4 : 0; for (const c of this.ch) { wake(c, t); c.per = this.per(c, 1); } }
    else if (hi === 0x9000 || hi === 0xA000) {
      const c = hi === 0x9000 ? this.p1 : this.p2; wake(c, t);
      if (r === 0) { c.mode = !!(v & 0x80); c.duty = (v >> 4) & 7; c.V = v & 15; }
      else if (r === 1) { c.timer = (c.timer & 0xF00) | v; c.per = this.per(c, 1); }
      else if (r === 2) { c.timer = (c.timer & 0xFF) | ((v & 15) << 8); c.per = this.per(c, 1); const e = !!(v & 0x80); if (!e) c.step = 15; c.en = e; }
    } else if (hi === 0xB000) {
      const c = this.saw; wake(c, t);
      if (r === 0) c.rate = v & 0x3F;
      else if (r === 1) { c.timer = (c.timer & 0xF00) | v; c.per = this.per(c, 1); }
      else if (r === 2) { c.timer = (c.timer & 0xFF) | ((v & 15) << 8); c.per = this.per(c, 1); const e = !!(v & 0x80); if (!e) { c.acc = 0; c.k = 0; } c.en = e; }
    }
    this.refresh(t); this.emit(t);
  }
  end(len) { this.run(len); for (const c of this.ch) c.next -= len; }
}
VRC6.prototype.g = 1;
CS.VRC6 = VRC6; CS.VRC6_K = K;
})(typeof globalThis !== 'undefined' ? globalThis : this);
