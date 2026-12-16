/* BIT8YTE — the sound board of a 1985 arcade system that loaded its games from bubble memory (shown as BBL), written
   for this project from the board's documented wiring (the schematics as MAME's BSD-3-Clause notes describe them; no
   code of it is used):
     two AY-3-8910 at 14.318 MHz ÷ 8 (msx.js's AYPSG): the first's three channels mixed straight; the second's three each
       through a low pass that the program switches in (≈ 1.2 kΩ against 33 nF: ≈ 4 kHz), and its two I/O ports driving
       the wave chip — port A channel 1, port B channel 2: bits 0-3 the volume, bits 5-7 the wave's bank;
     the K005289 at 3.579545 MHz: no data bus, only an address counter per channel. Its 12-bit pitch latch (the CPU
       writes it on the address lines) sets how many clocks a step lasts (4096 - latch); a step moves a 5-bit counter
       through 32 nibbles of a PROM (its bank from the port), each nibble less 8 times the volume, added by resistors.
       The PROM is the game's: here it holds the instruments' own waves, written as the song plays.
   Mono. The sequencer writes 0x110000 | r (the first AY), 0x110100 | r (the second), 0x120000 | ch << 8 | bank << 5 |
   step (a PROM nibble), 0x121000 | ch << 1 (| 1: the top four bits) the pitch latch, 0x122000 the low pass on (1). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
CS.K5289_CLOCK = 3579545;
CS.BUBBLE_AY_CLOCK = 14318180 / 8;
const K_KW = 0.8 * (95.88 / (8128 / 15 + 100)) / 120;   // a full-swing wave at volume 15 (±8 × 15) ≈ 0.8 of a full 2A03 square

class K5289 {
  constructor(bus) { this.bus = bus; this.mute = 0; this.lv = new Float32Array(2); this.st = CS.CPU / CS.K5289_CLOCK; this.reset(); }
  reset() {
    this.prom = new Uint8Array(512).fill(8); this.latch = new Uint16Array(2); this.ctl = new Uint8Array(2);
    this.step = new Uint8Array(2); this.nx = new Float64Array(2); this.out = 0; this.lv.fill(0); this.wm = [null, null];
  }
  per(k) { return (4096 - (this.latch[k] & 0xFFF)) * this.st; }   // a step's length in the caller's cycles
  live(k) { return (this.ctl[k] & 15) > 0 && this.latch[k] < 4095; }
  nib(k) { return this.prom[(k << 8) | (this.ctl[k] & 0xE0) | this.step[k]]; }
  // the declick's centre: the bank's average nibble
  mean(k) { const b = (k << 8) | (this.ctl[k] & 0xE0); let m = 0; for (let j = 0; j < 32; j++) m += this.prom[b + j]; return m / 32; }
  emit(t) {
    let o = 0;
    for (let k = 0; k < 2; k++) {
      const v = this.ctl[k] & 15, s = (this.nib(k) - 8) * v; this.lv[k] = v ? Math.abs(s) / 120 : 0;
      if (!(this.mute >> k & 1) && v) o += this.dc ? s - (this.mean(k) - 8) * v : s;
    }
    o *= K_KW * this.g; if (o !== this.out) { this.bus.add(t, o - this.out); this.out = o; }
  }
  run(tEnd) {
    for (;;) {
      let tn = tEnd, w = -1;
      for (let k = 0; k < 2; k++) if (this.live(k) && this.nx[k] < tn) { tn = this.nx[k]; w = k; }
      if (w < 0) break;
      this.step[w] = (this.step[w] + 1) & 31; this.nx[w] += this.per(w); this.emit(tn);
    }
  }
  // a port write from the second AY (k: 0 port A, 1 port B)
  control(k, v, t) { this.run(t); const was = this.live(k); this.ctl[k] = v & 0xEF; if (!was && this.live(k)) this.nx[k] = t + this.per(k); this.emit(t); }
  write(r, v, t) {
    this.run(t);
    if (r < 0x200) this.prom[r] = v & 15;
    else if (r >= 0x1000 && r < 0x1004) {
      const k = (r >> 1) & 1, was = this.live(k);
      this.latch[k] = r & 1 ? (this.latch[k] & 0xFF) | ((v & 15) << 8) : (this.latch[k] & 0xF00) | (v & 255);
      if (!was && this.live(k)) this.nx[k] = t + this.per(k);
    }
    this.emit(t);
  }
  end(len) { this.run(len); for (let k = 0; k < 2; k++) this.nx[k] = Math.max(0, this.nx[k] - len); }
}
K5289.prototype.g = 1;
CS.K5289 = K5289;

/* the machine: the first AY and the wave chip into the main buffer; the second AY into a buffer of its own (the
   renderer's right one, this machine being mono), read back, low-passed when switched in, and added (filter()) */
class BubbleM {
  constructor(L, R) {
    this.L = L; this.R = R; this.mono = true; this.ay1 = new CS.AYPSG(L, CS.BUBBLE_AY_CLOCK); this.ay2 = new CS.AYPSG(R, CS.BUBBLE_AY_CLOCK);
    this.k = new K5289(L); this.ay1.kk = this.ay2.kk = 1.2; this.flt = 0; this.y = 0; this.tmp = null; this._mute = 0; this._dc = false;
  }
  setChips() {}
  // mute bits: B1-B6 0-5, E1-E2 6-7 (CS.MACHINES.bubble.ids)
  set mute(m) { this._mute = m; this.ay1.mute = m & 7; this.ay2.mute = (m >> 3) & 7; this.k.mute = (m >> 6) & 3; }
  get mute() { return this._mute; }
  set dc(on) { this._dc = on; this.ay1.dc = this.ay2.dc = this.k.dc = on; }
  get dc() { return this._dc; }
  get lv() { const o = this._lv || (this._lv = new Float32Array(8)); o.set(this.ay1.lv, 0); o.set(this.ay2.lv, 3); o.set(this.k.lv, 6); return o; }
  write(a, v, t) {
    const k = a >> 16, r = a & 0xFFFF;
    if (k === 0x11) {
      const ay = r >> 8 ? this.ay2 : this.ay1, x = r & 255; ay.setReg(x, v, t);
      if (r >> 8 && (x === 14 || x === 15)) this.k.control(x - 14, v, t);   // the second AY's ports: the wave chip's bank and volume
    } else if (k === 0x12) { if (r === 0x2000) this.flt = v ? 1 : 0; else this.k.write(r, v, t); }
  }
  end(len) { this.ay1.end(len); this.ay2.end(len); this.k.end(len); }
  // the second AY's buffer, through its low pass (one pole at ≈ 4 kHz: 1194 Ω × 33 nF) when switched in, into the output
  filter(T, n, side, sr) {
    if (side) return; let B = this.tmp; if (!B || B.length < n) B = this.tmp = new Float32Array(Math.max(n, 4096)); B.fill(0, 0, n); this.R.read(B, n, 1);
    if (!this.flt) { for (let i = 0; i < n; i++) T[i] += B[i]; this.y = B[n - 1] || 0; return; }
    const a = 1 - Math.exp(-2 * Math.PI * CS.BUBBLE_LP / sr); let y = this.y;
    for (let i = 0; i < n; i++) { y += a * (B[i] - y); T[i] += y; }
    this.y = y;
  }
}
CS.BUBBLE_LP = 1 / (2 * Math.PI * 1194 * 33e-9);   // ≈ 4.04 kHz
CS.BubbleM = BubbleM;
})(typeof globalThis !== 'undefined' ? globalThis : this);
