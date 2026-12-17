/* BIT8YTE — band-limited synthesis (the idea of blip_buf, written for this project).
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

/* the band-limited impulse for a sampled chip, r output samples per input sample: a Kaiser-windowed sinc (≈ 80 dB)
   whose pass band runs to 20 kHz (or 42 % of the lower rate) and whose stop band starts where the first image of the
   input could land in the output (the input rate − the pass band) or, coming down from a higher rate, where what is
   left would fold back below 20 kHz (the output rate − 20 kHz: what passes above it folds to 20 kHz or more, at least
   the output's Nyquist), whichever comes first: about 2/3 the taps of a stop band at the Nyquist (12-17 こあ: the load).
   Rows for PH2 sub-sample positions (read with linear interpolation), each summing to 1; shared by every Blip. */
const PH2 = 256, RS = {};
function bessel0(x) { let s = 1, t = 1; for (let k = 1; k < 40; k++) { t *= (x / (2 * k)) * (x / (2 * k)); s += t; if (t < 1e-12 * s) break; } return s; }
function resampler(r, sr) {
  const key = r.toFixed(6) + '/' + sr; if (RS[key]) return Object.assign({}, RS[key]);
  // in cycles per output sample (the input's rate is 1 / r of them)
  const fin = 1 / r, pb = Math.min(20000 / sr, 0.42 * Math.min(1, fin)), sb = Math.min(Math.max(0.5, 1 - 20000 / sr), fin - pb), fc = (pb + sb) / 2, dw = Math.max(0.02, sb - pb);
  const A = 80, beta = 0.1102 * (A - 8.7), n = Math.ceil((A - 8) / (14.36 * dw)) + 2, half = (n - 1) / 2, I0 = bessel0(beta);
  const k = new Float32Array((PH2 + 2) * n);
  for (let p = 0; p <= PH2 + 1; p++) {
    const fr = p / PH2; let sum = 0;
    for (let j = 0; j < n; j++) {
      const x = j - fr - half, u = x / (half + 1);
      const w = Math.abs(u) >= 1 ? 0 : bessel0(beta * Math.sqrt(1 - u * u)) / I0;
      const s = Math.abs(x) < 1e-9 ? 2 * fc : Math.sin(2 * Math.PI * fc * x) / (Math.PI * x);
      k[p * n + j] = s * w; sum += s * w;
    }
    for (let j = 0; j < n; j++) k[p * n + j] /= sum;
  }
  RS[key] = { k, n, ph: PH2, r, delay: half };
  return Object.assign({}, RS[key]);
}
CS.resampler = resampler;

class Blip {
  // clock: the rate the deltas are timed in (CPU cycles); sr: output sample rate; size: the longest block
  constructor(clock, sr, size) {
    this.f = sr / clock; this.sr = sr; this.size = size || 4096;
    this.buf = new Float32Array(this.size + TAPS + 2); this.acc = 0;
  }
  // a step of `d` at time t (cycles from the start of the current block)
  add(t, d) {
    if (d === 0) return;
    const x = t * this.f; let i = x | 0; const fr = x - i;
    const p = (fr * PH + 0.5) | 0, b = p * TAPS, B = this.buf;
    for (let k = 0; k < TAPS; k++) B[i + k] += d * K[b + k];
  }
  /* a sampled chip (the OPLL's FM, 49.7 kHz): its output `v` for the sample period `per` cycles long that is centred
     at t. Not a held step (which droops 2.4 dB at 20 kHz and leaves the 49.7 kHz images for the output to fold back)
     but a band-limited impulse — the sample rate converted properly, for any output rate (resampler()). */
  imp(t, v, per) {
    if (v === 0) return;
    let R = this.R; if (!R || R.per !== per) R = this.resamp(per);
    const x = t * this.f; let i = x | 0; const q = (x - i) * R.ph, p = q | 0, a = q - p, N = R.n, H = R.k, b0 = p * N, b1 = b0 + N, I = this.ibuf, w = v * R.r;
    for (let k = 0; k < N; k++) { const h0 = H[b0 + k]; I[i + k] += w * (h0 + (H[b1 + k] - h0) * a); }
  }
  resamp(per) {
    const R = this.R = resampler(this.f * per, this.sr); R.per = per;
    if (!this.ibuf || this.ibuf.length < this.size + R.n + 2) { const o = this.ibuf; this.ibuf = new Float32Array(this.size + R.n + 2); if (o) this.ibuf.set(o.subarray(0, Math.min(o.length, this.ibuf.length))); }
    return R;
  }
  // n samples of output, added into out[off ..] (scaled by g)
  read(out, n, g, off) {
    const B = this.buf; let a = this.acc; off = off || 0;
    for (let i = 0; i < n; i++) { a += B[i]; out[off + i] += a * g; }
    this.acc = a;
    B.copyWithin(0, n, n + TAPS + 2); B.fill(0, TAPS + 2, n + TAPS + 2);
    const I = this.ibuf; if (I) { const m = I.length - n; for (let i = 0; i < n; i++) out[off + i] += I[i] * g; I.copyWithin(0, n); I.fill(0, m); }
  }
  clear() { this.buf.fill(0); this.acc = 0; if (this.ibuf) this.ibuf.fill(0); }
}
CS.Blip = Blip;
CS.BLIP_DELAY = HALF - 1;   // samples of latency the kernel adds
})(typeof globalThis !== 'undefined' ? globalThis : this);
