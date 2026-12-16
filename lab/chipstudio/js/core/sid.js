/* BIT8YTE — the SID (the C64's sound chip, the 6581 and the 8580), written for this project from the chip's documented
   behaviour (its data sheet and the register notes long published for it); no other emulator's code is used.
   Three voices, each a 24-bit phase accumulator stepped by its 16-bit frequency every cycle, whose top 12 bits make
   the waves: the sawtooth (the bits as they are), the triangle (folded on the top bit, which ring modulation takes
   from the voice before it, XORed), the pulse (high while the bits are at or above the 12-bit width) and the noise (a
   23-bit shift register, taps 22 and 17, stepped when bit 19 rises; eight of its bits make the output). Several
   waves at once are ANDed (the chip's own mixes are only roughly so). Hard sync starts a voice's accumulator over when
   the voice before it wraps. The envelope: an 8-bit counter stepped by a 15-bit rate counter at the data sheet's
   periods (attack up to 255, decay down to the sustain level × 17, release to 0, these two slowed exponentially below
   93, 54, 26, 14 and 6); a period lowered below the rate counter's count lets it run round all 32768 first, the chip's
   "ADSR bug". The voices go (DAC: the wave about its middle × the envelope) to the filter or past it; the filter is a
   two-integrator state-variable filter (low, band and high pass mixed by the mode bits) with an 11-bit cutoff (the
   8580: nearly straight from ≈ 30 Hz to ≈ 12 kHz; the 6581: bent, ≈ 200 Hz up to ≈ 12 kHz, its input a little
   overdriven) and a 4-bit resonance; then the 4-bit master volume (voice 3 can be taken off when not filtered).
   Run in steps of 2 cycles, eight cycles averaged into each output sample (≈ 128 kHz), each a band-limited step into
   the output (Blip.add: at this rate the held level droops 0.35 dB at 20 kHz).
   The sequencer writes 0xF0000 | r, r the chip's registers 0x00-0x18; 0xF0100 | v starts voice v's envelope over from
   zero (a driver's "hard restart", done in one go). The NTSC machine's clock (1022727 Hz): its frames are 60 Hz. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
CS.SID_CLOCK = 1022727;
// cycles per envelope step for the 16 rates (the data sheet's 2 ms … 8 s attack)
const RATE = [9, 32, 63, 95, 149, 220, 267, 313, 392, 977, 1954, 3126, 3907, 11720, 19532, 31251];
CS.SID_RATE = RATE;
const SUB = 2, DIV = 8;   // cycles a step, cycles an output sample
class Voice {
  constructor() { this.reset(); }
  reset() {
    this.acc = 0; this.freq = 0; this.pw = 0; this.ctrl = 0; this.ad = 0; this.sr = 0;
    this.env = 0; this.st = 2; this.rc = 0; this.ec = 0; this.lfsr = 0x7FFFF8; this.msbUp = false; this.mean = 0; this.hold = 0;
  }
  // the noise's eight output bits (of the 23)
  noise() { const r = this.lfsr; return ((r >> 20 & 1) << 11) | ((r >> 18 & 1) << 10) | ((r >> 14 & 1) << 9) | ((r >> 11 & 1) << 8) | ((r >> 9 & 1) << 7) | ((r >> 5 & 1) << 6) | ((r >> 2 & 1) << 5) | ((r & 1) << 4); }
  // the 12-bit wave (rm: the ring modulator's top bit, from the voice before)
  wave(rm) {
    const c = this.ctrl >> 4; if (!c) return -1;
    const a = this.acc; let o = 0xFFF;
    if (c & 1) { const m = (a >> 23 ^ (this.ctrl & 4 ? rm : 0)) & 1; o &= ((m ? ~a : a) >> 11) & 0xFFF; }
    if (c & 2) o &= a >> 12;
    if (c & 4) o &= (this.ctrl & 8) || (a >> 12) >= this.pw ? 0xFFF : 0;
    if (c & 8) o &= this.noise();
    return o;
  }
  // the envelope over n cycles
  envStep(n) {
    const per = RATE[this.st === 0 ? this.ad >> 4 : this.st === 1 ? this.ad & 15 : this.sr & 15];
    const was = this.rc; this.rc += n;
    if (was < per && this.rc >= per) this.rc -= per;
    else { if (this.rc >= 0x8000) this.rc -= 0x8000; return; }
    if (this.st === 0) { this.ec = 0; if (++this.env >= 255) { this.env = 255; this.st = 1; } return; }
    const e = this.env, div = e >= 93 ? 1 : e >= 54 ? 2 : e >= 26 ? 4 : e >= 14 ? 8 : e >= 6 ? 16 : 30;
    if (++this.ec < div) return; this.ec = 0;
    if (this.st === 1) { if (e > (this.sr >> 4) * 17) this.env--; }
    else if (e > 0) this.env--;
  }
}
class SID {
  // L: the Blip (mono); model '6581' or '8580'; unit: the caller's time unit in Hz
  constructor(L, model, unit) {
    this.L = L; this.u = unit / CS.SID_CLOCK; this.step = this.u * DIV; this.mute = 0; this.lv = new Float32Array(3);
    this.v = [new Voice(), new Voice(), new Voice()]; this.setModel(model); this.reset();
  }
  setModel(m) { this.model = m === '8580' ? '8580' : '6581'; this.coef(); }
  reset() {
    for (const V of this.v) V.reset();
    this.fc = 0; this.res = 0; this.route = 0; this.mode = 0; this.vol = 0; this.lp = 0; this.bp = 0; this.next = 0; this.o = 0; this.coef();
  }
  // the cutoff in Hz from the 11-bit register, and the filter's coefficients at the output rate
  cutoff(x) { const t = x / 2047; return this.model === '8580' ? 30 + 11970 * t : 200 + 11800 * Math.pow(t, 1.55); }
  coef() {
    const fs = CS.SID_CLOCK / DIV, f = Math.min(this.cutoff(this.fc), fs / 7);
    this.f1 = 2 * Math.sin(Math.PI * f / fs);
    const Q = this.model === '8580' ? 0.707 * Math.pow(2, (this.res || 0) / 7.5) : 0.707 + (this.res || 0) * 0.11;
    this.q = 1 / Q;
  }
  write(r, v, t) {
    this.run(t);
    if (r >= 0x100) { const V = this.v[r & 3]; if (V) { V.env = 0; V.rc = 0; V.ec = 0; V.st = V.ctrl & 1 ? 0 : 2; } return; }
    if (r < 21) {
      const V = this.v[(r / 7) | 0], k = r % 7;
      if (k === 0) V.freq = (V.freq & 0xFF00) | v;
      else if (k === 1) V.freq = (V.freq & 0xFF) | (v << 8);
      else if (k === 2) V.pw = (V.pw & 0xF00) | v;
      else if (k === 3) V.pw = (V.pw & 0xFF) | ((v & 15) << 8);
      else if (k === 4) {
        const was = V.ctrl; V.ctrl = v;
        if ((v & 1) && !(was & 1)) V.st = 0; else if (!(v & 1) && (was & 1)) V.st = 2;
        if (v & 8) { V.acc = 0; V.lfsr = 0x7FFFF8; }   // the test bit: the accumulator held at zero, the noise reset
      } else if (k === 5) V.ad = v; else V.sr = v;
      return;
    }
    if (r === 21) { this.fc = (this.fc & 0x7F8) | (v & 7); this.coef(); }
    else if (r === 22) { this.fc = (this.fc & 7) | (v << 3); this.coef(); }
    else if (r === 23) { this.res = v >> 4; this.route = v & 7; this.coef(); }
    else if (r === 24) { this.mode = (v >> 4) & 7; this.off3 = !!(v & 0x80); this.vol = v & 15; }
  }
  // one output sample: eight cycles in steps of two, the voices averaged, the filter, the master volume
  tick() {
    const V = this.v, n = DIV / SUB, m = this.mute, dc = this.dc;
    let sf = 0, sd = 0;
    const acc = [0, 0, 0];
    for (let s = 0; s < n; s++) {
      for (let k = 0; k < 3; k++) {
        const X = V[k]; X.envStep(SUB);
        if (X.ctrl & 8) { X.msbUp = false; continue; }
        const a0 = X.acc, a1 = (a0 + X.freq * SUB) & 0xFFFFFF; X.acc = a1;
        X.msbUp = !(a0 & 0x800000) && !!(a1 & 0x800000);
        if (!(a0 & 0x80000) && (a1 & 0x80000)) { const r = X.lfsr; X.lfsr = ((r << 1) | ((r >> 22 ^ r >> 17) & 1)) & 0x7FFFFF; }
      }
      // hard sync: a voice starts over when the one before it (3 → 1, 1 → 2, 2 → 3) wraps
      for (let k = 0; k < 3; k++) { const X = V[k]; if (X.ctrl & 2 && V[(k + 2) % 3].msbUp && V[(k + 2) % 3].freq) X.acc = 0; }
      for (let k = 0; k < 3; k++) {
        const X = V[k], w = X.wave(V[(k + 2) % 3].acc >> 23 & 1);
        let o = w < 0 ? 0 : w - 2048;
        if (dc) { X.mean += (o - X.mean) * 0.00005; o -= X.mean; }
        acc[k] += o * X.env;
      }
    }
    for (let k = 0; k < 3; k++) {
      const o = acc[k] / (n * 2048 * 255);
      this.lv[k] = Math.min(1, V[k].env / 255 * (V[k].ctrl >> 4 ? 1 : 0));
      if (m >> k & 1) continue;
      if (this.route >> k & 1) sf += o; else if (!(k === 2 && this.off3)) sd += o;
    }
    // the filter (the 6581's input a little overdriven)
    const x = this.model === '6581' ? Math.tanh(sf * 0.9) / 0.9 : sf;
    const hp = x - this.lp - this.q * this.bp; this.bp += this.f1 * hp; this.lp += this.f1 * this.bp;
    if (this.bp > 4) this.bp = 4; else if (this.bp < -4) this.bp = -4;
    const md = this.mode; let fo = 0;
    if (md & 1) fo += this.lp; if (md & 2) fo += this.bp; if (md & 4) fo += hp;
    return (fo + sd) * this.vol / 15;
  }
  run(tEnd) {
    const st = this.step;
    while (this.next < tEnd) { const o = this.tick() * this.K * this.g; if (o !== this.o) { this.L.add(this.next, o - this.o); this.o = o; } this.next += st; }
  }
  end(len) { this.run(len); this.next -= len; }
}
SID.prototype.g = 1;
SID.prototype.K = 0.12;   // one voice at full level against a 2A03 square (about the other machines' leads) (render.js's balance)
CS.SID = SID;

/* ---------------- the machine ---------------- */
class C64M {
  constructor(L) { this.L = L; this.mono = true; this.sid = new SID(L, '6581', CS.CPU); this.chips = {}; }
  setChips(C) { this.chips = Object.assign({}, C || {}); const m = this.chips.SID === '8580' ? '8580' : '6581'; if (m !== this.sid.model) this.sid.setModel(m); }
  set mute(m) { this.sid.mute = m & 7; }
  get mute() { return this.sid.mute; }
  set dc(on) { this.sid.dc = on; }
  get dc() { return this.sid.dc; }
  get lv() { return this.sid.lv; }
  write(a, v, t) { if (a >> 16 === 0xF) this.sid.write(a & 0xFFFF, v, t); }
  end(len) { this.sid.end(len); }
}
CS.C64M = C64M;
})(typeof globalThis !== 'undefined' ? globalThis : this);
