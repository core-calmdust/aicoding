/* CHIP STUDIO — band-limited synthesis (the idea of blip_buf, written for this project).
   The chips are emulated as what they really are: levels that step at exact CPU-cycle times. Each step is added to
   the output as a band-limited step (a Blackman-windowed sinc impulse, integrated), so a 4 kHz square or the N163's
   channel multiplexing at 119 kHz comes out at 44.1 / 48 kHz without aliasing into mush.
   Plain script: it runs on the page, in the AudioWorklet and in node (globalThis.CS). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const PH = 64, TAPS = 16, HALF = TAPS / 2;
// K[p*TAPS + k]: the impulse for a step at fractional position p/PH, spread over samples i-7 .. i+8
const K = new Float32Array((PH + 1) * TAPS);
(function () {
  const fc = 0.46;   // cutoff, in cycles per output sample (≈ 20 kHz at 44.1 kHz)
  for (let p = 0; p <= PH; p++) {
    const fr = p / PH; let sum = 0;
    for (let k = 0; k < TAPS; k++) {
      const x = k - (HALF - 1) - fr;
      const u = x / HALF;   // -1 .. 1 across the window
      const w = Math.abs(u) >= 1 ? 0 : 0.42 + 0.5 * Math.cos(Math.PI * u) + 0.08 * Math.cos(2 * Math.PI * u);
      const s = x === 0 ? 2 * fc : Math.sin(2 * Math.PI * fc * x) / (Math.PI * x);
      K[p * TAPS + k] = s * w; sum += s * w;
    }
    for (let k = 0; k < TAPS; k++) K[p * TAPS + k] /= sum;
  }
})();

class Blip {
  // clock: the rate the deltas are timed in (CPU cycles); sr: output sample rate; size: the longest block
  constructor(clock, sr, size) {
    this.f = sr / clock; this.size = size || 4096;
    this.buf = new Float32Array(this.size + TAPS + 2); this.acc = 0;
  }
  // a step of `d` at time t (cycles from the start of the current block)
  add(t, d) {
    if (d === 0) return;
    const x = t * this.f; let i = x | 0; const fr = x - i;
    const p = (fr * PH + 0.5) | 0, b = p * TAPS, B = this.buf;
    for (let k = 0; k < TAPS; k++) B[i + k] += d * K[b + k];
  }
  // n samples of output, added into out[off ..] (scaled by g)
  read(out, n, g, off) {
    const B = this.buf; let a = this.acc; off = off || 0;
    for (let i = 0; i < n; i++) { a += B[i]; out[off + i] += a * g; }
    this.acc = a;
    B.copyWithin(0, n, n + TAPS + 2); B.fill(0, TAPS + 2, n + TAPS + 2);
  }
  clear() { this.buf.fill(0); this.acc = 0; }
}
CS.Blip = Blip;
CS.BLIP_DELAY = HALF - 1;   // samples of latency the kernel adds
})(typeof globalThis !== 'undefined' ? globalThis : this);
