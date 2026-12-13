/* CHIP STUDIO — DPCM samples from recorded sound: a WAV (or any audio the browser decodes) made into the 2A03's 1-bit
   delta code. The DMC plays one bit a step at one of 16 rates; a 1 moves its 7-bit counter up 2, a 0 down 2. So the
   sound is resampled to the rate, filtered so nothing above half the rate folds back, scaled to the counter's range and
   followed bit by bit, the counter tracked as the chip does (it holds at 0-1 and 126-127). The result is padded to the
   16n+1 bytes the chip can address (at most 4081). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const CPU = 1789773;
const PERIODS = [428, 380, 340, 320, 286, 254, 226, 214, 190, 160, 142, 128, 106, 84, 72, 54];
const RATES = PERIODS.map(p => CPU / p);   // bits a second for each rate index
const MAXB = 4081;

// one channel at `sr`, resampled to `to` (a windowed-sinc low-pass first when it goes down)
function resample(x, sr, to) {
  if (Math.abs(sr - to) < 1e-6) return Float32Array.from(x);
  const ratio = to / sr, n = Math.max(1, Math.floor(x.length * ratio)), out = new Float32Array(n);
  const fc = Math.min(1, ratio) * 0.45, half = 12;   // cutoff as a fraction of the source rate (0.5 = Nyquist)
  const win = k => 0.42 + 0.5 * Math.cos(Math.PI * k / (half + 1)) + 0.08 * Math.cos(2 * Math.PI * k / (half + 1));
  const span = half / Math.min(1, ratio);
  for (let i = 0; i < n; i++) {
    const c = i / ratio, a = Math.ceil(c - span), b = Math.floor(c + span); let s = 0, w = 0;
    for (let j = a; j <= b; j++) {
      if (j < 0 || j >= x.length) continue;
      const d = j - c, k = d * Math.min(1, ratio); const sinc = d === 0 ? 2 * fc : Math.sin(2 * Math.PI * fc * d) / (Math.PI * d);
      const ww = sinc * win(k); s += x[j] * ww; w += ww;
    }
    out[i] = w ? s / w : 0;
  }
  return out;
}
// mono from the channels of an AudioBuffer-like { numberOfChannels, getChannelData }
function mono(buf) {
  const n = buf.numberOfChannels || 1, L = buf.getChannelData(0).length, out = new Float32Array(L);
  for (let c = 0; c < n; c++) { const d = buf.getChannelData(c); for (let i = 0; i < L; i++) out[i] += d[i] / n; }
  return out;
}
/* sound (-1..1) at `sr` → { data (bytes), dac (the counter to start from), bits } at rate index `rate`.
   opts: gain (×), normalize (peak to full scale first), start / end (seconds to keep), dac (start counter, else the
   first sample's level) */
function encode(x, sr, rate, opts) {
  opts = opts || {};
  const a = Math.max(0, Math.floor((opts.start || 0) * sr)), b = Math.min(x.length, opts.end ? Math.floor(opts.end * sr) : x.length);
  let y = x.subarray ? x.subarray(a, Math.max(a + 1, b)) : x.slice(a, Math.max(a + 1, b));
  y = resample(y, sr, RATES[rate]);
  let peak = 0; for (const v of y) peak = Math.max(peak, Math.abs(v));
  const g = (opts.normalize !== false && peak > 1e-6 ? 1 / peak : 1) * (opts.gain != null ? opts.gain : 1);
  const lvl = v => Math.max(0, Math.min(127, 64 + v * g * 63));
  const maxBits = (MAXB - 1) * 8 + 8, nb = Math.min(y.length, maxBits);
  const dac = opts.dac != null ? Math.max(0, Math.min(127, opts.dac | 0)) : Math.round(lvl(y[0] || 0)) & 0x7E;
  let ctr = dac; const bytes = new Uint8Array(Math.ceil(nb / 8) || 1);
  for (let i = 0; i < nb; i++) {
    const want = lvl(y[i]);
    // a step up or down, whichever lands nearer the next sample (the chip refuses to pass 0-1 / 126-127)
    const up = ctr <= 125 ? ctr + 2 : ctr, dn = ctr >= 2 ? ctr - 2 : ctr;
    const bit = Math.abs(up - want) < Math.abs(dn - want) ? 1 : (Math.abs(up - want) === Math.abs(dn - want) ? (want > ctr ? 1 : 0) : 0);
    if (bit) { bytes[i >> 3] |= 1 << (i & 7); ctr = up; } else ctr = dn;
  }
  let L = bytes.length; while ((L - 1) % 16) L++; L = Math.min(MAXB, L);
  const data = new Array(L).fill(0x55); for (let i = 0; i < Math.min(L, bytes.length); i++) data[i] = bytes[i];
  return { data, dac, bits: nb, cut: y.length > maxBits };
}
// the counter's path for a sample (for drawing it and for hearing it): 0-127 per bit
function decode(data, dac) {
  const out = new Uint8Array(data.length * 8); let c = dac != null && dac >= 0 ? dac : 64;
  for (let i = 0; i < data.length * 8; i++) { const bit = (data[i >> 3] >> (i & 7)) & 1; if (bit) { if (c <= 125) c += 2; } else if (c >= 2) c -= 2; out[i] = c; }
  return out;
}
CS.dmc = { RATES, PERIODS, MAXB, resample, mono, encode, decode };
})(typeof globalThis !== 'undefined' ? globalThis : this);
