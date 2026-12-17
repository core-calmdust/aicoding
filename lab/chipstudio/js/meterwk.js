/* BIT8YTE — the meters' worklet (js/ui/meter.js): it listens to the output, nothing more (its own output is silent).
   Every 20 ms it sends what the meters need over that stretch, measured on every sample (none is skipped):
     [0] the K-weighted sum of squares of L + R (ITU-R BS.1770: loudness, LUFS)   [1] (unused, 0)
     [2] [3] the sums of squares of L, R (RMS)   [4] the sum of L·R (the phase correlation)
     [5] [6] the sample peaks of L, R   [7] [8] the true peaks of L, R (4× oversampled)
     [9] [10] the sums of |L|, |R| (the VU meters' rectified average)   [11] the samples counted
   Loaded only once the meter window is opened, and joined to the sound only while it is open. */
'use strict';
// the 4× interpolator of the true peak: 48 taps (12 a phase) of a Kaiser-windowed sinc, each phase summing to 1
const TP = (() => {
  const N = 48, U = 4, beta = 7.5, I0 = x => { let s = 1, t = 1; for (let k = 1; k < 30; k++) { t *= (x / 2) / k; s += t * t; } return s; };
  const h = new Float64Array(N); for (let n = 0; n < N; n++) { const t = (n - (N - 1) / 2) / U, r = 2 * n / (N - 1) - 1; h[n] = (t === 0 ? 1 : Math.sin(Math.PI * t) / (Math.PI * t)) * I0(beta * Math.sqrt(Math.max(0, 1 - r * r))) / I0(beta); }
  const P = []; for (let p = 0; p < U; p++) { const c = new Float64Array(N / U); let s = 0; for (let k = 0; k < N / U; k++) { c[k] = h[k * U + p]; s += c[k]; } for (let k = 0; k < N / U; k++) c[k] /= s; P.push(c); }
  return P;
})();
// the K-weighting's two stages at this rate (BS.1770's pre-filter and RLB high-pass, made for any rate)
function kCoefs(fs) {
  let f0 = 1681.974450955533, G = 3.999843853973347, Q = 0.7071752369554196, K = Math.tan(Math.PI * f0 / fs);
  const Vh = Math.pow(10, G / 20), Vb = Math.pow(Vh, 0.4996667741545416), a0 = 1 + K / Q + K * K;
  const s1 = [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0];
  f0 = 38.13547087602444; Q = 0.5003270373238773; K = Math.tan(Math.PI * f0 / fs);
  const d = 1 + K / Q + K * K, s2 = [1, -2, 1, 2 * (K * K - 1) / d, (1 - K / Q + K * K) / d];
  return [s1, s2];
}
class B8Meter extends AudioWorkletProcessor {
  constructor() {
    super();
    [this.k1, this.k2] = kCoefs(sampleRate);
    this.z = new Float64Array(16);   // the filters' states: [x1 x2 y1 y2] × (stage 1, stage 2) × (L, R)
    this.hL = new Float64Array(24); this.hR = new Float64Array(24); this.hp = 0;   // the interpolator's last 12 samples (twice, read without a wrap)
    this.sub = Math.max(64, Math.round(sampleRate / 50)); this.live = true; this.port.onmessage = e => { if (e.data === 'end') this.live = false; }; this.a = new Float64Array(12); this.n = 0;
  }
  process(inputs) {
    if (!this.live) return false;   // the window closed: this node ends
    const inp = inputs[0], n = (inp && inp[0] && inp[0].length) || 128;
    const L = inp && inp[0], R = inp && (inp[1] || inp[0]);
    const k1 = this.k1, k2 = this.k2, z = this.z, A = this.a, hL = this.hL, hR = this.hR, P0 = TP[0], P1 = TP[1], P2 = TP[2], P3 = TP[3];
    for (let i = 0; i < n; i++) {
      const l = L ? L[i] : 0, r = R ? R[i] : 0;
      // K-weighting, L then R (direct form I)
      let y = k1[0] * l + k1[1] * z[0] + k1[2] * z[1] - k1[3] * z[2] - k1[4] * z[3]; z[1] = z[0]; z[0] = l; z[3] = z[2]; z[2] = y;
      let w = y - 2 * z[4] + z[5] - k2[3] * z[6] - k2[4] * z[7]; z[5] = z[4]; z[4] = y; z[7] = z[6]; z[6] = w; const kl = w;
      y = k1[0] * r + k1[1] * z[8] + k1[2] * z[9] - k1[3] * z[10] - k1[4] * z[11]; z[9] = z[8]; z[8] = r; z[11] = z[10]; z[10] = y;
      w = y - 2 * z[12] + z[13] - k2[3] * z[14] - k2[4] * z[15]; z[13] = z[12]; z[12] = y; z[15] = z[14]; z[14] = w;
      A[0] += kl * kl + w * w;
      A[2] += l * l; A[3] += r * r; A[4] += l * r;
      const al = l < 0 ? -l : l, ar = r < 0 ? -r : r;
      if (al > A[5]) A[5] = al; if (ar > A[6]) A[6] = ar; A[9] += al; A[10] += ar;
      // the true peak: the four phases between this sample and the ones before it
      const p = this.hp; hL[p] = hL[p + 12] = l; hR[p] = hR[p + 12] = r; this.hp = (p + 1) % 12;
      const o = this.hp;   // the oldest of the 12, read forward
      let a0 = 0, a1 = 0, a2 = 0, a3 = 0, b0 = 0, b1 = 0, b2 = 0, b3 = 0;
      for (let k = 0; k < 12; k++) { const x = hL[o + 11 - k], v = hR[o + 11 - k]; a0 += P0[k] * x; a1 += P1[k] * x; a2 += P2[k] * x; a3 += P3[k] * x; b0 += P0[k] * v; b1 += P1[k] * v; b2 += P2[k] * v; b3 += P3[k] * v; }
      let m = a0 < 0 ? -a0 : a0; if (a1 > m) m = a1; else if (-a1 > m) m = -a1; if (a2 > m) m = a2; else if (-a2 > m) m = -a2; if (a3 > m) m = a3; else if (-a3 > m) m = -a3;
      if (m > A[7]) A[7] = m;
      m = b0 < 0 ? -b0 : b0; if (b1 > m) m = b1; else if (-b1 > m) m = -b1; if (b2 > m) m = b2; else if (-b2 > m) m = -b2; if (b3 > m) m = b3; else if (-b3 > m) m = -b3;
      if (m > A[8]) A[8] = m;
      if (++this.n >= this.sub) {
        A[11] = this.n; if (A[5] > A[7]) A[7] = A[5]; if (A[6] > A[8]) A[8] = A[6];
        const out = new Float32Array(A); this.port.postMessage(out, [out.buffer]); A.fill(0); this.n = 0;
      }
    }
    return true;
  }
}
registerProcessor('b8-meter', B8Meter);
