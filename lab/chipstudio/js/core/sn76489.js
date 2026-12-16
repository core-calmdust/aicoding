/* BIT8YTE — the SN76489 (the Sega version in the MD, SMS and GG), written for this project from the chip's documented
   behaviour (SMS Power's "SN76489" notes): three square-wave tones and a noise channel, 4-bit attenuations of 2 dB a
   step (15 silent). Each counter runs at clock / 16 and a tone flips its output when its 10-bit period runs out (0
   counts as 0x400; 1 holds the output up, the trick samples are played with). The noise is a 16-bit LFSR (white: taps
   0 and 3, Sega's; periodic: bit 0 only) shifted on each rising edge of its own flip-flop, which runs at clock / 16
   divided by 16, 32 or 64, or at tone 3's period. Any write to the noise register clears the LFSR to 0x8000. The GG's
   stereo register gives each channel the left and / or right side (bits 4-7 left, 0-3 right).
   The sequencer writes 0x80000 | r: r 0-2 a tone's period (10 bits as one value), 3 the noise register (3 bits), 4-7
   the attenuations (tone 1-3, noise), 8 the GG's stereo byte. Event driven: each counter's next edge in the caller's
   time unit, a step into the Blip(s) when the output changes. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
CS.SN_CLOCK = 3579545;
const VOL = []; for (let a = 0; a < 16; a++) VOL.push(a === 15 ? 0 : Math.pow(10, -0.1 * a));
class SN76489 {
  // L, R: Blips (R null: mono); unit: the caller's time unit in Hz
  constructor(L, R, clock, unit) { this.L = L; this.R = R || null; this.u = unit * 16 / (clock || CS.SN_CLOCK); this.mute = 0; this.lv = new Float32Array(4); this.reset(); }
  reset() {
    this.per = [0x400, 0x400, 0x400]; this.att = [15, 15, 15, 15]; this.ctl = 0; this.st = 0xFF;
    this.out = [1, 1, 1, 0]; this.nx = new Float64Array(4); this.lfsr = 0x8000; this.nff = 0; this.oL = 0; this.oR = 0; this.lv.fill(0);
  }
  p(k) { const v = this.per[k]; return v === 0 ? 0x400 : v; }
  nper() { const r = this.ctl & 3; return r === 3 ? this.p(2) : 0x10 << r; }
  emit(t) {
    let l = 0, r = 0; const m = this.mute;
    for (let k = 0; k < 4; k++) {
      const v = VOL[this.att[k]], hold = k < 3 && this.per[k] === 1, s = hold ? v : (k < 3 ? (this.out[k] ? v : -v) : (this.lfsr & 1 ? v : -v));
      this.lv[k] = v;
      if (m >> k & 1) continue;
      const o = this.dc && hold ? 0 : s;
      if (this.st >> (k + 4) & 1) l += o; if (this.st >> k & 1) r += o;
    }
    const g = this.K * this.g; l *= g; r *= g;
    if (this.R) { if (l !== this.oL) { this.L.add(t, l - this.oL); this.oL = l; } if (r !== this.oR) { this.R.add(t, r - this.oR); this.oR = r; } }
    else { const s = (l + r) * 0.5; if (s !== this.oL) { this.L.add(t, s - this.oL); this.oL = s; } }
  }
  run(tEnd) {
    for (;;) {
      let tn = tEnd, w = -1;
      for (let k = 0; k < 4; k++) if (this.nx[k] < tn) { tn = this.nx[k]; w = k; }
      if (w < 0) break;
      if (w < 3) { this.out[w] ^= 1; this.nx[w] += this.p(w) * this.u; if (w === 2 && (this.ctl & 3) === 3) this.noiseEdge(); }
      else { this.nx[3] += this.nper() * this.u; if ((this.ctl & 3) !== 3) this.noiseEdge(); }
      this.emit(tn);
    }
  }
  noiseEdge() {
    this.nff ^= 1; if (!this.nff) return;
    const x = this.lfsr, fb = this.ctl & 4 ? ((x & 1) ^ ((x >> 3) & 1)) : x & 1;
    this.lfsr = (x >> 1) | (fb << 15);
  }
  setReg(r, v, t) {
    this.run(t);
    if (r < 3) { this.per[r] = v & 0x3FF; }
    else if (r === 3) { this.ctl = v & 7; this.lfsr = 0x8000; }
    else if (r < 8) this.att[r - 4] = v & 15;
    else if (r === 8) this.st = v & 0xFF;
    // a counter that has run far ahead of a long period waits no more than its new one (as the chip's down-counter)
    for (let k = 0; k < 4; k++) { const lim = t + (k < 3 ? this.p(k) : this.nper()) * this.u; if (this.nx[k] > lim || this.nx[k] < t - 1e6) this.nx[k] = lim; }
    this.emit(t);
  }
  end(len) { this.run(len); for (let k = 0; k < 4; k++) this.nx[k] -= len; }
}
SN76489.prototype.g = 1;
SN76489.prototype.K = 0.05;   // one tone at full volume ≈ two thirds of a full 2A03 square
CS.SN76489 = SN76489;
})(typeof globalThis !== 'undefined' ? globalThis : this);
