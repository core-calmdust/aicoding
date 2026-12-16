/* BIT8YTE — the PC Engine / TurboGrafx-16's sound (the HuC6280's PSG), written for this project from its documented
   behaviour: six channels, each a 32-step 5-bit wave played at 3579545 / (32 × period) Hz (12-bit period, 0 = 4096),
   or a DDA level written directly; the last two can play noise instead (an 18-bit LFSR, 3579545 / (64 × (31 − n)) bits
   a second). Volumes are attenuations that add: the channel's 5-bit volume in 1.5 dB steps, its left / right balance
   and the main left / right volume in 3 dB steps (each 4-bit value is looked up: 0, 3, 5 … 15, 16, 19 … 31 of 31, 0 for silence), the sum
   limited to 31 steps (silence). A sample counts from its middle (0-31 → −16 … +15).
   Registers as the CPU writes them ($0800 select … $0809): writeReg(r, v, t). The sequencer writes 0x40000 | ch << 4 | r
   (ch 15: the registers that are not a channel's), which selects the channel first. Event driven like apu.js; the
   output is stepped into two Blips (left, right) only when it changes. The LFO is kept in its registers but not played. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const CLOCK = 3579545;
CS.PCE_CLOCK = CLOCK;
const GAIN = 0.149 / 31;   // one channel, full volume, a full-swing wave ≈ the Famicom's pulse at full volume
const VOL = new Float64Array(32); for (let i = 0; i < 31; i++) VOL[i] = Math.pow(10, -1.5 * i / 20); VOL[31] = 0;
const SCALE_T = [0, 3, 5, 7, 9, 11, 13, 15, 16, 19, 21, 23, 25, 27, 29, 31], SCALE = n => SCALE_T[n & 15];   // (8 → 16, not 17)

class Ch {
  constructor(k) { this.k = k; this.wave = new Uint8Array(32); this.reset(); }
  reset() {
    this.freq = 0; this.on = false; this.dda = false; this.al = 0; this.lal = 15; this.ral = 15; this.idx = 0; this.dv = 0;
    this.noi = false; this.nf = 0; this.lfsr = 1; this.next = 0; this.wave.fill(16); this.wm = null;
  }
  per() { return this.noi ? (((this.nf & 31) ^ 31) << 6 || 32) : (this.freq || 4096); }
}

class PCEPSG {
  constructor(busL, busR) { this.L = busL; this.R = busR; this.ch = []; for (let i = 0; i < 6; i++) this.ch.push(new Ch(i)); this.mute = 0; this.reset(); }
  reset() { for (const c of this.ch) c.reset(); this.sel = 0; this.mL = 0; this.mR = 0; this.lfoF = 0; this.lfoC = 0; this.outL = 0; this.outR = 0; }
  sample(c) {
    if (!c.on) return null;
    if (c.dda) return c.dv;
    if (c.noi && c.k >= 4) return c.lfsr & 1 ? 31 : 0;
    return c.wave[c.idx];
  }
  // the declick's centre: the wave's average from its middle (cached until the wave is written), the noise's −0.5
  cm(c) {
    if (c.noi && c.k >= 4) return -0.5;
    if (c.wm == null) { let m = 0; for (let j = 0; j < 32; j++) m += c.wave[j]; c.wm = m / 32 - 16; }
    return c.wm;
  }
  emit(t) {
    let l = 0, r = 0; const ml = 31 - SCALE(this.mL), mr = 31 - SCALE(this.mR);
    for (let i = 0; i < 6; i++) {
      const c = this.ch[i]; if ((this.mute >> i) & 1) continue; const s = this.sample(c); if (s == null) continue;
      const x = s - 16 - (this.dc && !c.dda ? this.cm(c) : 0), a = 31 - c.al;   // the declick: a wave's (noise's) mean off; DDA levels are the sound itself
      l += VOL[Math.min(31, ml + a + 31 - SCALE(c.lal))] * x; r += VOL[Math.min(31, mr + a + 31 - SCALE(c.ral))] * x;
    }
    l *= GAIN; r *= GAIN;
    l *= this.g; r *= this.g;   // the bus fader
    if (l !== this.outL) { this.L.add(t, l - this.outL); this.outL = l; }
    if (r !== this.outR) { this.R.add(t, r - this.outR); this.outR = r; }
  }
  clock(c) {
    if (c.noi && c.k >= 4) { const b = c.lfsr; c.lfsr = (b >> 1) | ((((b) ^ (b >> 1) ^ (b >> 11) ^ (b >> 12) ^ (b >> 17)) & 1) << 17); }
    else c.idx = (c.idx + 1) & 31;
  }
  run(tEnd) {
    for (;;) {
      let tn = tEnd, w = null;
      for (const c of this.ch) if (c.on && !c.dda && c.next < tn) { tn = c.next; w = c; }
      if (!w) break;
      this.clock(w); w.next += w.per(); this.emit(tn);
    }
  }
  write(a, v, t) {
    if (a >= 0x40000) { const k = (a >> 4) & 15, r = a & 15; if (k < 6 && this.sel !== k) this.writeReg(0, k, t); this.writeReg(r, v, t); }
    else if (a >= 0x800 && a <= 0x809) this.writeReg(a - 0x800, v, t);
  }
  writeReg(r, v, t) {
    this.run(t);
    const c = this.sel < 6 ? this.ch[this.sel] : null;
    switch (r) {
      case 0: this.sel = v & 7; break;
      case 1: this.mL = v >> 4; this.mR = v & 15; break;
      case 2: if (c) c.freq = (c.freq & 0xF00) | v; break;
      case 3: if (c) c.freq = (c.freq & 0xFF) | ((v & 15) << 8); break;
      case 4: if (c) {
        const was = c.on && !c.dda;
        if (c.dda && !(v & 0x40)) c.idx = 0;   // DDA switched off: the wave starts from its first step
        c.on = !!(v & 0x80); c.dda = !!(v & 0x40); c.al = v & 31;
        if (c.on && !c.dda && !was) c.next = t + c.per();
      } break;
      case 5: if (c) { c.lal = v >> 4; c.ral = v & 15; } break;
      case 6: if (c) { if (c.dda) c.dv = v & 31; else { c.wave[c.idx] = v & 31; c.idx = (c.idx + 1) & 31; c.wm = null; } } break;
      case 7: if (c && c.k >= 4) { const n = !!(v & 0x80); if (n !== c.noi) c.next = t + 1; c.noi = n; c.nf = v & 31; } break;
      case 8: this.lfoF = v; break;
      case 9: this.lfoC = v; break;
    }
    this.emit(t);
  }
  end(len) { this.run(len); for (const c of this.ch) c.next = Math.max(0, c.next - len); }
}
PCEPSG.prototype.g = 1;
CS.PCEPSG = PCEPSG;
})(typeof globalThis !== 'undefined' ? globalThis : this);
