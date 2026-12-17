/* BIT8YTE — the SFC / SNES: its sound unit's DSP (the S-DSP), eight voices that play samples kept in the 64 KB sound
   RAM as BRR (each 16 samples in 9 bytes: a header — shift, one of four predicting filters, the loop and end flags —
   and sixteen 4-bit steps), at 32 kHz. Written from the public descriptions of the chip (the register map, the BRR
   format, the envelope's rates, the echo and its FIR); no emulator's code is used.
     voice x (0-7), registers x·16 +: 0 / 1 the volume left / right (signed), 2 / 3 the pitch (14 bits, 0x1000 the
       sample's own rate), 4 the sample's number, 5 / 6 the ADSR (bit 7 of 5 on: the ADSR, else the GAIN), 7 the GAIN
       (bit 7 off: a fixed level, else a mode — down straight / down bent / up straight / up bent — and a rate)
     the chip: 0x0C / 0x1C the main volume, 0x2C / 0x3C the echo's, 0x4C key on, 0x5C key off, 0x6C flags (bit 6
       mute, bit 5 no echo writes, 0-4 the noise's rate), 0x0D the echo's feedback, 0x2D pitch modulation, 0x3D noise,
       0x4D echo, 0x7D the echo's delay (16 ms a step, 2 KB of the RAM a step), 0x0F + 16·i the FIR's eight taps.
   The sequencer writes these as 0xB0000 | r. Each voice: its sample read through the chip's four-point interpolation
   (a Gaussian-shaped curve made here: weights from a bell of σ ≈ 0.63 samples, 2048 in all, as the chip's), times its
   envelope (11 bits), times its volume; the voices added (clipped at 16 bits), with the main volume, and the echo: the
   voices that ask for it written into a delay, read back through an eight-tap FIR, fed back and added. The samples
   are encoded to BRR here (the filter and shift with the least error for each block), so the sound has the format's
   own grain; a sample with a loop is padded and stretched a little so its loop is whole blocks, as the tools of the
   time did. The sample library is proj.pcm (pcm.js): the drum kit and, for this machine, the instruments made below. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
CS.SDSP_RATE = 32000;
// the envelope's 32 rates: samples between steps (0: never)
const RATE = [0, 2048, 1536, 1280, 1024, 768, 640, 512, 384, 320, 256, 192, 160, 128, 96, 80, 64, 48, 40, 32, 24, 20, 16, 12, 10, 8, 6, 5, 4, 3, 2, 1];
CS.SDSP_ENV_RATE = RATE;
// the interpolation's 512 weights: index i is a distance of (511 - i) / 256 (i ≥ 256) or 2 - i / 256 samples. The chip's
// curve is near a Gaussian but with thinner tails (nothing past 1.94 samples): the outer half follows the chip's published
// curve (points 16 apart, log-interpolated), the inner half a fitted bell exp(-1.1424 d² - 0.1073 d⁴) scaled so that the
// four weights of every position add to 2048, as the chip's do (its muffling: -3 dB near 5 kHz, -17 dB at 16 kHz)
const GAUSS = new Int32Array(512);
(function () {
  const A = [[15, 0], [16, 1], [32, 2], [48, 6], [64, 11], [80, 18], [96, 28], [112, 41], [128, 58], [144, 78], [160, 104], [176, 134], [192, 171], [208, 212], [224, 260], [240, 314], [255, 370]];
  for (let i = 0; i < 256; i++) {
    if (i < 16) { GAUSS[i] = 0; continue; }
    let k = 1; while (A[k][0] < i) k++;
    const [a, va] = A[k - 1], [b, vb] = A[k], t = (i - a) / (b - a);
    GAUSS[i] = va > 0 ? Math.round(Math.exp(Math.log(va) * (1 - t) + Math.log(vb) * t)) : vb;
  }
  const bell = d => Math.exp(-1.1424 * d * d - 0.1073 * d * d * d * d);
  for (let f = 0; f < 256; f++) {
    const want = 2048 - GAUSS[f] - GAUSS[255 - f], p = bell((255 - f) / 256), q = bell(f / 256), sc = want / (p + q);
    GAUSS[256 + f] = Math.round(p * sc); GAUSS[511 - f] = want - Math.round(p * sc);
  }
})();
CS.SDSP_GAUSS = GAUSS;
const c16 = v => (v > 32767 ? 32767 : v < -32768 ? -32768 : v);
const w16 = v => (v << 16) >> 16;   // the chip's adders that wrap round at 16 bits (no clipping)

/* ---------------- BRR ---------------- */
// one 4-bit step decoded: the shift (13-15: the chip's odd cases), the filter on the two samples before (p1, p2:
// the 16-bit outputs), the sum held to 16 bits and doubled with the chip's wrap (15 bits of range in the end)
function brrStep(n, sh, flt, p1, p2) {
  let s = sh <= 12 ? (n << sh) >> 1 : (n < 0 ? -2048 : 0);
  const a = p1 >> 1, b = p2 >> 1;
  if (flt === 1) s += a + ((-a) >> 4);
  else if (flt === 2) s += 2 * a + ((-3 * a) >> 5) - b + (b >> 4);
  else if (flt === 3) s += 2 * a + ((-13 * a) >> 6) - b + ((3 * b) >> 4);
  s = c16(s);
  return ((s << 1) << 16) >> 16;
}
// a block of 9 bytes decoded into out[o .. o + 15], from the two samples before; returns [p1, p2] after it
function brrBlock(d, at, out, o, p1, p2) {
  const hd = d[at], sh = hd >> 4, flt = (hd >> 2) & 3;
  for (let i = 0; i < 16; i++) {
    const by = d[at + 1 + (i >> 1)], n = ((i & 1 ? by & 15 : by >> 4) << 28) >> 28;
    const s = brrStep(n, sh, flt, p1, p2); out[o + i] = s; p2 = p1; p1 = s;
  }
  return [p1, p2];
}
/* x (-1 … 1) to BRR: for each block the filter and shift that bring the decoded sound nearest (the decoder's own
   arithmetic, step by step); the first block and the loop's first block with filter 0 (they must not lean on what
   came before them, which differs at the loop's turn). loop: the block the end jumps back to, -1 none (the end then
   comes as a silent block, so the sound itself plays whole) */
function brrEncode(x, loopB) {
  const nb = Math.max(1, Math.ceil(x.length / 16)), one = loopB == null || loopB < 0, tot = nb + (one ? 1 : 0);
  const d = new Uint8Array(tot * 9), tgt = new Int32Array(16), tryO = new Int32Array(16), tryN = new Int8Array(16), bestN = new Int8Array(16);
  let p1 = 0, p2 = 0;
  for (let b = 0; b < nb; b++) {
    for (let i = 0; i < 16; i++) { const v = x[b * 16 + i] || 0; tgt[i] = Math.max(-32767, Math.min(32767, Math.round(v * 32767))); }
    let best = Infinity, bs = 0, bf = 0, b1 = 0, b2 = 0;
    const fmax = b === 0 || b === loopB ? 0 : 3;
    for (let flt = 0; flt <= fmax; flt++) for (let sh = 0; sh <= 12; sh++) {
      let q1 = p1, q2 = p2, err = 0;
      for (let i = 0; i < 16 && err < best; i++) {
        // the step that lands nearest: the predicted part, then the nibble for what is left
        let a = q1 >> 1, c = q2 >> 1, pr = 0;
        if (flt === 1) pr = a + ((-a) >> 4); else if (flt === 2) pr = 2 * a + ((-3 * a) >> 5) - c + (c >> 4); else if (flt === 3) pr = 2 * a + ((-13 * a) >> 6) - c + ((3 * c) >> 4);
        const want = (tgt[i] >> 1) - pr; let n = Math.round(want * 2 / (1 << sh)); n = n < -8 ? -8 : n > 7 ? 7 : n;
        // (the rounding may miss by one at the chip's wrap: the neighbours tried too)
        let bo = 0, be = Infinity, bn = n;
        for (let m = Math.max(-8, n - 1); m <= Math.min(7, n + 1); m++) { const o = brrStep(m, sh, flt, q1, q2), e = (o - tgt[i]) * (o - tgt[i]); if (e < be) { be = e; bo = o; bn = m; } }
        tryN[i] = bn; tryO[i] = bo; err += be; q2 = q1; q1 = bo;
      }
      if (err < best) { best = err; bs = sh; bf = flt; bestN.set(tryN); b1 = q1; b2 = q2; }
    }
    const at = b * 9; d[at] = (bs << 4) | (bf << 2);
    for (let i = 0; i < 8; i++) d[at + 1 + i] = ((bestN[2 * i] & 15) << 4) | (bestN[2 * i + 1] & 15);
    p1 = b1; p2 = b2;
  }
  if (one) d[(tot - 1) * 9] = 0x01;   // the silent block, its end flag
  else d[(tot - 1) * 9] |= 0x03;      // the last block: end and loop
  return { d, loopB: one ? -1 : loopB, blocks: tot };
}
// the whole sample decoded as the chip plays it once through (16-bit), for the tests and the picture
function brrDecode(B, n) {
  const d = B.d, out = new Int16Array(n || B.blocks * 16); let p1 = 0, p2 = 0, b = 0, o = 0;
  while (o < out.length) {
    const blk = new Int16Array(16); [p1, p2] = brrBlock(d, b * 9, blk, 0, p1, p2);
    for (let i = 0; i < 16 && o < out.length; i++) out[o++] = blk[i];
    if (d[b * 9] & 1) { if (d[b * 9] & 2) b = B.loopB; else break; } else b++;
  }
  return out;
}
CS.brr = { encode: brrEncode, decode: brrDecode, step: brrStep, block: brrBlock };

/* A library entry as the chip holds it: { d (BRR), loopB, blocks, sr (its rate, a looped one's a little raised so the
   loop is whole blocks), root (MIDI note at that rate), bytes }. Cached by the entry's content. */
const brrCache = new Map();
(CS.SCACHE = CS.SCACHE || {}).brr = brrCache;   // (filled from the page's helper too: js/ui/prep.js)
CS.brrOf = function (e) {
  if (!e) return null;
  const x0 = CS.pcmFloat(e), sr0 = e.sr || 22050, g = e.g != null ? e.g : 1, lp = e.loop != null && e.loop >= 0 && e.loop < x0.length ? e.loop : -1;
  const key = [e.kit || '', e.d ? e.d.length + e.d.slice(0, 48) + e.d.slice(-48) : '', sr0, g, lp, x0.length].join('|');
  if (brrCache.has(key)) return brrCache.get(key);
  let x = x0, sr = sr0, loopB = -1;
  if (lp >= 0) {
    // the loop to whole blocks: the sound stretched so the loop is a multiple of 16 samples, silence put before so
    // the loop starts on a block
    const len = x0.length - lp, L16 = Math.max(16, Math.round(len / 16) * 16);
    if (L16 !== len) { const k = L16 / len, n = Math.round(x0.length * k); x = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / k, j = Math.floor(t), f = t - j, a = x0[Math.min(x0.length - 1, j)], b = j + 1 < x0.length ? x0[j + 1] : x0[lp + ((j + 1 - x0.length) % len)]; x[i] = a + (b - a) * f; } sr = sr0 * k; }
    const lp2 = x.length - L16, pad = (16 - lp2 % 16) % 16;
    if (pad) { const y = new Float32Array(x.length + pad); y.set(x, pad); x = y; }
    loopB = (x.length - L16) / 16;
  }
  if (g !== 1) { const y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) y[i] = Math.max(-1, Math.min(1, x[i] * g)); x = y; }
  const B = brrEncode(x, loopB);
  B.sr = sr; B.root = e.root != null ? +e.root : 60; B.bytes = B.d.length;
  if (brrCache.size > 96) brrCache.clear();
  brrCache.set(key, B); return B;
};

/* ---------------- the instruments made for this machine (the sample library's own) ----------------
   Each is drawn here from sums of harmonics, so its loop is exact: a whole number of periods in a whole number of
   blocks; a few ensembles hold two or three voices a cycle apart over the loop (a slow beat, the chorus of the
   machine's string pads). { s: the attack's periods, P: samples a period, sr, lp: the loop's periods, make } */
const TAU = Math.PI * 2;
// one period of a spectrum: amp[h - 1] for harmonic h (phase: sine)
function harmSum(o, P, amp) { for (let i = 0; i < P; i++) { let v = 0; for (let h = 0; h < amp.length; h++) if (amp[h]) v += amp[h] * Math.sin(TAU * (h + 1) * i / P); o[i] += v; } }
const sawAmp = (H, lp) => Array.from({ length: H }, (_, k) => (1 / (k + 1)) * (lp ? 1 / Math.sqrt(1 + Math.pow((k + 1) / lp, 4)) : 1));
const sqAmp = (H, duty) => Array.from({ length: H }, (_, k) => { const h = k + 1; return (2 / (h * Math.PI)) * Math.sin(Math.PI * h * duty) * (0.5 + 0.5 * Math.cos(Math.PI * h / (H + 1))); });
function norm(o) { let pk = 0; for (const v of o) pk = Math.max(pk, Math.abs(v)); if (pk > 0) for (let i = 0; i < o.length; i++) o[i] = o[i] / pk * 0.96; return o; }
/* a voice's sound over n samples: harmonics whose amplitudes move over time — amp(t, h) — on a fundamental of
   cyc cycles per `per` samples (a detuned copy: cyc ± 1 over the loop) */
function voiceOf(n, per, cycPer, ampAt, H, phases) {
  const o = new Float32Array(n), w = TAU * cycPer / per;
  for (let h = 1; h <= H; h++) { const ph = phases ? phases[h - 1] : 0; for (let i = 0; i < n; i++) { const a = ampAt(i, h); if (a) o[i] += a * Math.sin(w * h * i + ph); } }
  return o;
}
const rnd = seed => () => { seed = (seed * 1103515245 + 12345) >>> 0; return (seed >>> 8) / 8388608 - 1; };
const XK = {};
/* where a sound starts in its cycle: every sum of sines is 0 at phase 0 and at a half cycle, but a saw-like spectrum
   (its harmonics all one sign) jumps at 0 — a note would start on that step, a click (the bass's above all). So the
   sound starts at whichever of the two its first spectrum climbs out of the more gently (the slope Σ h·a_h against
   Σ (−1)^h h·a_h): the phases h·π, the same sound half a cycle on. */
function startPh(amp, H) {
  let s0 = 0, s1 = 0; for (let h = 1; h <= H; h++) { const a = amp(h) || 0; s0 += h * a; s1 += (h & 1 ? -1 : 1) * h * a; }
  return Math.abs(s1) < Math.abs(s0) * 0.98 ? Array.from({ length: H }, (_, k) => Math.PI * (k + 1)) : null;
}
// single cycles: P samples at 32 kHz (the loop the whole sound)
const single = (amp, P) => ({ sr: 32000, P, att: 0, lp: 1, make() {
  const o = new Float32Array(P), ph = startPh(h => amp[h - 1], amp.length);
  if (ph) { for (let i = 0; i < P; i++) for (let h = 0; h < amp.length; h++) if (amp[h]) o[i] += amp[h] * Math.sin(TAU * (h + 1) * i / P + ph[h]); }
  else harmSum(o, P, amp);
  return norm(o);
} });
XK.sfc_sq = single(sqAmp(15, 0.5), 64);
XK.sfc_p25 = single(sqAmp(15, 0.25), 64);
XK.sfc_p12 = single(sqAmp(15, 0.125), 64);
XK.sfc_saw = single(sawAmp(15).map((a, k) => a * (0.5 + 0.5 * Math.cos(Math.PI * (k + 1) / 16))), 64);
XK.sfc_tri = single(Array.from({ length: 15 }, (_, k) => (k % 2 ? 0 : ((k >> 1) % 2 ? -1 : 1) / ((k + 1) * (k + 1)))), 64);
XK.sfc_sine = single([1], 64);
/* a sound with an attack, then a loop: att periods of a moving spectrum (amp(u, h), u 0 … 1 over the attack, its end
   the loop's spectrum), the loop lp periods long, with detuned copies (det: cycles over the loop, e.g. [-1, 1]) */
function shaped(o) {
  return { sr: o.sr, P: o.P, att: o.att, lp: o.lp, make() {
    const P = o.P, A = o.att * P, L = o.lp * P, n = A + L, H = o.H;
    const amp = (i, h) => { const u = i < A ? i / A : 1; return o.amp(u, h, i); };
    const ph = o.ph || startPh(h => amp(0, h), H);
    const out = voiceOf(n, P, 1, amp, H, ph);
    for (const [dc, g] of o.det || []) {   // a detuned copy over the loop (its cycles (lp ± dc) / lp of the root)
      const c2 = (o.lp + dc) / o.lp, y = voiceOf(n, P, c2, (i, h) => amp(i, h) * g, H, ph);
      for (let i = 0; i < n; i++) out[i] += y[i];
    }
    if (o.post) o.post(out, A, L);
    return norm(out);
  } };
}
// the electric piano: a soft tine, its brightness falling over the first 60 ms, a little shimmer in the loop
const EPF = [1, 0.16, 0.05, 0.02], EPS = [1, 0.55, 0.3, 0.2, 0.14, 0.1, 0.07, 0.05, 0.03];
XK.sfc_ep = shaped({ sr: 32000, P: 128, att: 16, lp: 32, H: 9, det: [[1, 0.12]],
  amp: (u, h) => { const fin = EPF[h - 1] || 0, st = EPS[h - 1] || 0; return (st + (fin - st) * Math.min(1, u * 1.4)) * (1 + 0.5 * (1 - u) * (h === 1 ? 0 : 1)); },
  post(o, A) { const r = rnd(77); for (let i = 0; i < 600; i++) o[i] += r() * 0.25 * Math.exp(-i / 90); } });
const SA14 = sawAmp(14, 7);
// strings: three bright saws a cycle apart over a half-second loop, at 16 kHz (the machine's pads were low-rate)
XK.sfc_str = shaped({ sr: 16000, P: 64, att: 0, lp: 128, H: 14, det: [[-1, 0.9], [1, 0.9]], amp: (u, h) => SA14[h - 1] });
// a choir: "aah" from its formants (≈ 750, 1150, 2600 Hz at the root, 250 Hz), two voices a cycle apart
XK.sfc_vox = shaped({ sr: 16000, P: 64, att: 0, lp: 128, H: 14, det: [[1, 0.85]],
  amp: (u, h) => { const f = h * 250, fm = (c, w) => Math.exp(-Math.pow((f - c) / w, 2)); return (fm(750, 260) + 0.75 * fm(1150, 300) + 0.25 * fm(2600, 500) + 0.12) / Math.sqrt(h); } });
// a warm pad: a triangle-like body, two copies, darker than the strings
XK.sfc_pad = shaped({ sr: 16000, P: 64, att: 0, lp: 128, H: 10, det: [[-1, 0.8], [2, 0.5]], amp: (u, h) => (h % 2 ? 1 : 0.35) / (h * h) * (h === 1 ? 1.2 : 1) });
// brass: saws whose filter opens over 90 ms
XK.sfc_brs = shaped({ sr: 16000, P: 64, att: 22, lp: 128, H: 14, det: [[1, 0.8]],
  amp: (u, h) => { const fc = 1.2 + 6 * Math.min(1, u * 1.2); return (1 / h) / Math.sqrt(1 + Math.pow(h / fc, 4)); } });
// the synth bass: a saw through a closing, slightly resonant filter (100 ms), then a round loop, at 125 Hz
XK.sfc_bas = shaped({ sr: 32000, P: 256, att: 12, lp: 1, H: 40,
  amp: (u, h) => { const fc = 3 + 22 * Math.pow(1 - u, 2), q = 1 + 1.6 * Math.exp(-Math.pow((h - fc) / 1.6, 2)) * (1 - u * 0.6); return (1 / h) / Math.sqrt(1 + Math.pow(h / fc, 6)) * q; } });
// a plucked string: every harmonic dying away, the high ones first (the plucking point a fifth along), to a soft loop
XK.sfc_plk = shaped({ sr: 32000, P: 128, att: 24, lp: 1, H: 16,
  amp: (u, h) => (Math.abs(Math.sin(Math.PI * h * 0.2)) / Math.pow(h, 0.9)) * Math.exp(-u * (0.2 + h * 0.55)) * (h === 1 ? 1.4 : 1) });
// a wooden mallet: the root, its 2nd and 3rd (no bell partials), the 2nd and 3rd gone quickly; a knock at the start
XK.sfc_mlt = shaped({ sr: 32000, P: 64, att: 10, lp: 1, H: 3,
  amp: (u, h) => [1, 0.5 * Math.exp(-u * 3), 0.3 * Math.exp(-u * 5)][h - 1],
  post(o) { const r = rnd(31); let lp = 0; for (let i = 0; i < 260; i++) { lp += (r() - lp) * 0.35; o[i] += lp * 0.5 * Math.exp(-i / 50); } } });
// a flute: near a sine, breath in its first 80 ms
XK.sfc_flt = shaped({ sr: 32000, P: 128, att: 20, lp: 1, H: 4,
  amp: (u, h) => [1, 0.22, 0.07, 0.03][h - 1] * (h === 1 ? 0.6 + 0.4 * Math.min(1, u * 2) : 1),
  post(o, A) { const r = rnd(91); let a = 0, b = 0; for (let i = 0; i < A; i++) { const x = r(); a += (x - a) * 0.3; b += (a - b) * 0.3; o[i] += (a - b) * 0.55 * Math.pow(1 - i / A, 1.5); } } });
// a glass ping: the root with a little 2nd and 3rd, a bright tick on the front (high and short, for the grains)
XK.sfc_gls = shaped({ sr: 32000, P: 32, att: 12, lp: 1, H: 3,
  amp: (u, h) => [1, 0.38 * (1 - 0.6 * u), 0.14 * (1 - u)][h - 1],
  post(o) { const r = rnd(5); for (let i = 0; i < 40; i++) o[i] += r() * 0.35 * Math.exp(-i / 10); } });
// a sub: a sine an octave lower than the bass (for the kick and the low end)
XK.sfc_sub = single([1, 0.04], 256);
const XNAMES = { sfc_sq: 'Square', sfc_p25: 'Pulse 25%', sfc_p12: 'Pulse 12%', sfc_saw: 'Saw', sfc_tri: 'Triangle', sfc_sine: 'Sine', sfc_ep: 'E.Piano', sfc_str: 'Strings', sfc_vox: 'Choir', sfc_pad: 'Warm pad', sfc_brs: 'Brass', sfc_bas: 'Synth bass', sfc_plk: 'Pluck', sfc_mlt: 'Mallet', sfc_flt: 'Flute', sfc_gls: 'Glass', sfc_sub: 'Sub' };
CS.SFC_WAVES = Object.keys(XNAMES);
for (const k in XK) {
  const K = XK[k];
  K.root = 69 + 12 * Math.log2(K.sr / K.P / 440);
  K.loopAt = K.att * K.P;
}
CS.PCM_XKIT = Object.assign(CS.PCM_XKIT || {}, XK);
// the drums at the rates this machine's games kept them (low drums lower: the sound RAM is small)
const SFC_DRUMS = [['kick', 16000], ['punch', 16000], ['snare', 16000], ['clap', 16000], ['rim', 16000], ['hat', 22050], ['ohat', 16000], ['shaker', 22050], ['ltom', 11025], ['htom', 11025]];
// the library a new SFC project starts with: the drums first (the kit instrument's C2 is the kick), then the instruments
CS.sfcKit = () => SFC_DRUMS.map(([k, sr]) => ({ name: CS.PCM_KIT_NAMES[k], kit: k, sr, loop: -1 }))
  .concat(CS.SFC_WAVES.map(k => ({ name: XNAMES[k], kit: k, sr: XK[k].sr, loop: XK[k].loopAt, root: +XK[k].root.toFixed(3) })));
CS.SFC_KIT_BASE = 36;   // a kit instrument: this note plays the library's sample 0 (its first + n, n semitones up)

/* the sound RAM (64 KB): what the song's samples and the echo take (the program, its tables and the directory set at
   about 6 KB). proj: the samples the project's SFC instruments name (a kit instrument: the ones its notes reach) */
CS.SPC_RAM = 65536; CS.SPC_PROG = 6144;
CS.sfcUsed = function (proj) {
  const lib = CS.pcmOf(proj), used = new Set(), kitI = new Set();
  (proj.insts || []).forEach((I, ii) => { if (I && I.kind === 'brr') for (const L of I.layers || []) { const S = CS.spcNorm(L.spc); if (S.kit) kitI.add(ii); else if (!S.noi) used.add(S.smp); } });
  if (kitI.size) for (const s of proj.songs || []) for (const id in s.tracks || {}) { const c = CS.chan(id); if (!c || c.kind !== 'brr') continue; for (const n of s.tracks[id].notes || []) if (kitI.has(n.i)) { const I = proj.insts[n.i], S = CS.spcNorm(((I.layers || [])[0] || {}).spc); used.add(S.smp + n.p - CS.SFC_KIT_BASE); } }
  return [...used].filter(k => k >= 0 && k < lib.length).sort((a, b) => a - b);
};
CS.sfcRam = function (proj, song) {
  const lib = CS.pcmOf(proj); let smp = 0; for (const k of CS.sfcUsed(proj)) { const B = CS.brrOf(lib[k]); if (B) smp += B.bytes + 4; }
  const E = CS.echoOf(song || (proj.songs || [])[0]), echo = E.on ? Math.max(4, E.edl * 2048) : 0;
  return { smp, echo, prog: CS.SPC_PROG, all: smp + echo + CS.SPC_PROG };
};

/* ---------------- the echo of a song (song.dspEcho) ----------------
   { on, edl 0-15 (16 ms a step), efb the feedback -128 … 127, evl / evr its volume left / right, fir: eight taps
   (signed, 128 = 1; their sum the echo's gain each time round) }; a song without one has the default (on). */
CS.FIR_PRESETS = {
  flat: [127, 0, 0, 0, 0, 0, 0, 0],
  soft: [52, 40, 22, 9, 3, 1, 0, 0],
  dark: [26, 28, 26, 20, 13, 7, 4, 2],
  hall: [96, 22, -10, -6, 6, 4, -4, 0],
  band: [70, 0, -38, 0, 18, 0, -8, 0],
  // as the games' drivers mostly set it: flat to about 5 kHz, then a steep cut (the echo stays as gritty as the voices)
  crisp: [-7, 7, 37, 56, 41, 8, -10, -6],
  // the lows taken out: a thin, hissing echo above about 3 kHz
  thin: [-10, -13, -15, 98, -16, -15, -13, -9],
};
CS.ECHO_DEF = { on: 1, edl: 5, efb: 56, evl: 44, evr: 40, fir: CS.FIR_PRESETS.crisp.slice() };
CS.echoOf = function (song) {
  const E = song && song.dspEcho, D = CS.ECHO_DEF; if (!E) return D;
  const cl = (v, lo, hi, d) => (v == null || !isFinite(v) ? d : Math.max(lo, Math.min(hi, Math.round(v))));
  const fir = Array.isArray(E.fir) && E.fir.length === 8 ? E.fir.map(v => cl(v, -128, 127, 0)) : D.fir.slice();
  return { on: E.on === 0 || E.on === false ? 0 : 1, edl: cl(E.edl, 0, 15, D.edl), efb: cl(E.efb, -128, 127, D.efb), evl: cl(E.evl, -128, 127, D.evl), evr: cl(E.evr, -128, 127, D.evr), fir };
};
// the FIR's gain at a frequency (0 … 0.5 of the rate), for the picture
CS.firGain = (fir, f) => { let re = 0, im = 0; for (let i = 0; i < 8; i++) { re += fir[i] / 128 * Math.cos(TAU * f * i); im -= fir[i] / 128 * Math.sin(TAU * f * i); } return Math.hypot(re, im); };

/* ---------------- the DSP ---------------- */
const ATT = 0, DEC = 1, SUS = 2, REL = 3;
class Voice {
  constructor() { this.buf = new Int16Array(16); this.reset(); }
  reset() {
    this.vl = 0; this.vr = 0; this.pitch = 0; this.srcn = 0; this.a1 = 0; this.a2 = 0; this.gain = 0;
    this.env = 0; this.mode = REL; this.cnt = 0; this.B = null; this.blk = 0; this.bp = 16; this.p1 = 0; this.p2 = 0;
    this.h0 = this.h1 = this.h2 = this.h3 = 0; this.frac = 0; this.delay = 0; this.out = 0; this.stop = true; this.kon = false;
    this.cl = 0; this.cr = 0; this.fd = 0;   // (the declick: the volume as it glides, × 256; a ghost's fade a sample)
  }
}
class SDSP {
  constructor(L, R, clock) {
    this.L = L; this.R = R || null; this.v = []; this.gv = []; for (let i = 0; i < 8; i++) { this.v.push(new Voice()); this.gv.push(new Voice()); }
    this.step = clock / CS.SDSP_RATE; this.next = 0; this.oL = 0; this.oR = 0; this.mute = 0; this.g = 1; this.dc = false;
    this.smp = []; this.lv = new Float32Array(8); this.reset();
  }
  reset() {
    this.r = new Uint8Array(128); for (const V of this.v) V.reset(); for (const V of this.gv) V.reset();
    this.r[0x6C] = 0xE0; this.mvl = 0; this.mvr = 0; this.evl = 0; this.evr = 0; this.efb = 0; this.fir = new Int32Array(8);
    this.eon = 0; this.non = 0; this.pmon = 0; this.koff = 0; this.flg = 0xE0; this.noise = 0x4000; this.ncnt = 0;
    this.edlW = 0; this.setEdl(0); this.fhL = new Int32Array(8); this.fhR = new Int32Array(8); this.fp = 0;
  }
  setEdl(n) { this.edl = n; const len = Math.max(1, n * 512); if (!this.eb || this.eb.length !== len * 2) { this.eb = new Int16Array(len * 2); this.ep = 0; } }
  setSamples(list) { this.smp = list; }
  sv(v) { return v > 127 ? v - 256 : v; }
  write(r, v, t) {
    if (t != null) this.run(t);
    r &= 127; v &= 255; this.r[r] = v;
    const lo = r & 15, x = r >> 4, V = this.v[x];
    if (lo === 0) V.vl = this.sv(v); else if (lo === 1) V.vr = this.sv(v);
    else if (lo === 2) V.pitch = (V.pitch & 0x3F00) | v; else if (lo === 3) V.pitch = (V.pitch & 0xFF) | ((v & 0x3F) << 8);
    else if (lo === 4) V.srcn = v; else if (lo === 5) V.a1 = v; else if (lo === 6) V.a2 = v; else if (lo === 7) V.gain = v;
    else if (lo === 0xF) this.fir[x] = this.sv(v);
    else if (r === 0x0C) this.mvl = this.sv(v); else if (r === 0x1C) this.mvr = this.sv(v);
    else if (r === 0x2C) this.evl = this.sv(v); else if (r === 0x3C) this.evr = this.sv(v);
    else if (r === 0x4C) { for (let k = 0; k < 8; k++) if (v >> k & 1) this.keyOn(k); }
    else if (r === 0x5C) { this.koff = v; for (let k = 0; k < 8; k++) if (v >> k & 1) this.v[k].mode = REL; }
    else if (r === 0x6C) { this.flg = v; if (v & 0x80) { for (const W of this.v) { W.mode = REL; W.env = 0; } for (const W of this.gv) { W.env = 0; W.B = null; } } }
    else if (r === 0x0D) this.efb = this.sv(v); else if (r === 0x2D) this.pmon = v & 0xFE; else if (r === 0x3D) this.non = v; else if (r === 0x4D) this.eon = v;
    else if (r === 0x7D) this.edlW = v & 15;   // (the chip changes the delay's length only at the buffer's turn)
  }
  /* The declick (proj.declick, this.dc): a key on cuts the voice's sound where it is (its envelope back to 0 at once,
     as on the chip, where the drivers kept a gap before the next note), so the sound that was playing goes on as a
     ghost that fades out over 2 ms while the new note starts; and the voice's volume glides to a new value (about
     1 ms) in place of a step. Off: the chip as it is. */
  keyOn(k) {
    const V = this.v[k], B = this.smp[V.srcn] || null;
    if (this.dc && V.env > 0 && V.B && !V.stop && V.delay === 0) {
      const G = this.gv[k]; Object.assign(G, V); G.buf = V.buf.slice(); G.fd = (V.env >> 6) + 1;
    }
    V.cl = V.vl << 8; V.cr = V.vr << 8;
    V.B = B; V.blk = 0; V.bp = 16; V.p1 = V.p2 = 0; V.h0 = V.h1 = V.h2 = V.h3 = 0; V.frac = 0;
    V.env = 0; V.mode = ATT; V.cnt = 0; V.delay = 5; V.stop = !B; V.first = true;
    this.koff &= ~(1 << k);
  }
  // the next sample of a voice's BRR (a block decoded as it is reached; at the end its loop, or silence)
  nextSmp(V) {
    if (V.stop) return 0;
    if (V.bp >= 16) {
      const B = V.B;
      if (!V.first) { const hd = B.d[V.blk * 9]; if (hd & 1) { if (hd & 2 && B.loopB >= 0) V.blk = B.loopB; else { V.stop = true; V.mode = REL; V.env = 0; return 0; } } else V.blk++; }
      V.first = false;
      [V.p1, V.p2] = brrBlock(B.d, V.blk * 9, V.buf, 0, V.p1, V.p2); V.bp = 0;
    }
    return V.buf[V.bp++];
  }
  envStep(V) {
    if (V.mode === REL) { V.env -= 8; if (V.env < 0) V.env = 0; return; }
    let rate, d;
    if (V.a1 & 0x80) {
      if (V.mode === ATT) { rate = (V.a1 & 15) * 2 + 1; d = rate === 31 ? 1024 : 32; }
      else if (V.mode === DEC) { rate = ((V.a1 >> 4) & 7) * 2 + 16; d = -(((V.env - 1) >> 8) + 1); }
      else { rate = V.a2 & 31; d = -(((V.env - 1) >> 8) + 1); }
    } else {
      const g = V.gain;
      if (!(g & 0x80)) { V.env = (g & 0x7F) << 4; return; }
      rate = g & 31; const m = (g >> 5) & 3;
      d = m === 0 ? -32 : m === 1 ? -(((V.env - 1) >> 8) + 1) : m === 2 ? 32 : V.env < 0x600 ? 32 : 8;
    }
    if (!rate || ++V.cnt < RATE[rate]) return;
    V.cnt = 0; let e = V.env + d;
    if (V.a1 & 0x80) {
      if (V.mode === ATT && e >= 0x7E0) { e = Math.min(e, 0x7FF); V.mode = DEC; }
      else if (V.mode === DEC && (e >> 8) <= ((V.a2 >> 5) & 7)) V.mode = SUS;
    }
    V.env = e < 0 ? 0 : e > 0x7FF ? 0x7FF : e;
  }
  // a voice's sample through the four-point interpolation: the first three products added with a 16-bit wrap, the last
  // one clipped (as the chip does)
  interp(V) {
    const f = (V.frac >> 4) & 0xFF;
    const s = w16((GAUSS[255 - f] * V.h0 >> 11) + (GAUSS[511 - f] * V.h1 >> 11) + (GAUSS[256 + f] * V.h2 >> 11));
    return c16(s + (GAUSS[f] * V.h3 >> 11)) & ~1;
  }
  // one output sample (32 kHz): this.oL16 / oR16, 16-bit
  tick() {
    const F = this.flg, nr = F & 31;
    if (nr && ++this.ncnt >= RATE[nr]) { this.ncnt = 0; const n = this.noise; this.noise = (n >> 1) | (((n ^ (n >> 1)) & 1) << 14); }
    let mL = 0, mR = 0, eL = 0, eR = 0, prev = 0;
    for (let k = 0; k < 8; k++) {
      const V = this.v[k], G = this.gv[k];
      if (G.env > 0) {   // (the declick's ghost of the sound a key on cut)
        const s = this.non >> k & 1 ? ((this.noise << 1) << 16) >> 16 : this.interp(G), o = ((s * G.env) >> 11) & ~1;
        G.frac += G.pitch; while (G.frac >= 0x1000) { G.frac -= 0x1000; G.h0 = G.h1; G.h1 = G.h2; G.h2 = G.h3; G.h3 = this.nextSmp(G); }
        G.env -= G.fd; if (G.env <= 0) { G.env = 0; G.B = null; }
        if (!(this.mute >> k & 1)) {
          const l = (o * G.cl) >> 15, r = (o * G.cr) >> 15; mL = c16(mL + l); mR = c16(mR + r);
          if (this.eon >> k & 1) { eL = c16(eL + l); eR = c16(eR + r); }
        }
      }
      if (V.delay > 0) { V.delay--; V.out = 0; prev = 0; this.lv[k] = 0; continue; }
      if (!V.B && V.env === 0) { V.out = 0; prev = 0; this.lv[k] = 0; continue; }
      let p = V.pitch;
      if (this.pmon >> k & 1) { p += ((prev >> 5) * p) >> 10; p = p < 0 ? 0 : p > 0x7FFF ? 0x7FFF : p; }
      const s = this.non >> k & 1 ? ((this.noise << 1) << 16) >> 16 : this.interp(V);
      this.envStep(V);
      const o = ((s * V.env) >> 11) & ~1; V.out = o; prev = o;
      V.frac += p; while (V.frac >= 0x1000) { V.frac -= 0x1000; V.h0 = V.h1; V.h1 = V.h2; V.h2 = V.h3; V.h3 = this.nextSmp(V); }
      if (V.stop && V.env === 0 && V.mode === REL) { V.B = null; }
      this.lv[k] = V.env / 2047 * Math.min(1, (Math.abs(V.vl) + Math.abs(V.vr)) / 192);
      if (this.mute >> k & 1) continue;
      let l, r;
      if (this.dc) {   // (the volume's glide: a 32nd of the way each sample, about 1 ms, at least a 256th of a step)
        const tl = V.vl << 8, tr = V.vr << 8;
        if (V.cl !== tl) { const d = tl - V.cl; V.cl += d > 0 ? Math.max(1, d >> 5) : -Math.max(1, (-d) >> 5); }
        if (V.cr !== tr) { const d = tr - V.cr; V.cr += d > 0 ? Math.max(1, d >> 5) : -Math.max(1, (-d) >> 5); }
        l = (o * V.cl) >> 15; r = (o * V.cr) >> 15;
      } else { V.cl = V.vl << 8; V.cr = V.vr << 8; l = (o * V.vl) >> 7; r = (o * V.vr) >> 7; }
      mL = c16(mL + l); mR = c16(mR + r);
      if (this.eon >> k & 1) { eL = c16(eL + l); eR = c16(eR + r); }
    }
    // the echo: the delay read, through the FIR (tap 0 the oldest), fed back with the voices into the delay
    const eb = this.eb, n = eb.length >> 1, at = this.ep * 2;
    const fp = this.fp = (this.fp + 1) & 7; this.fhL[fp] = eb[at] >> 1; this.fhR[fp] = eb[at + 1] >> 1;
    // (the 15-bit samples times the 8-bit taps, >> 6; the first seven added with a 16-bit wrap, the eighth clipped: an
    // echo driven hard through a FIR whose taps add past 128 cracks over, as on the chip)
    // (the declick: that wrap is the loudest click of all — a jump of the whole range — so with it on the sum is clipped
    // instead; the echo then only saturates, as a driver that kept its levels in the chip's range would sound)
    let fL = 0, fR = 0; for (let i = 0; i < 7; i++) { const j = (fp + 1 + i) & 7; fL += this.fir[i] * this.fhL[j] >> 6; fR += this.fir[i] * this.fhR[j] >> 6; }
    const wr = this.dc ? c16 : w16;
    fL = c16(wr(fL) + (this.fir[7] * this.fhL[fp] >> 6)) & ~1; fR = c16(wr(fR) + (this.fir[7] * this.fhR[fp] >> 6)) & ~1;
    if (!(F & 0x20)) { eb[at] = c16(eL + ((fL * this.efb) >> 7)) & ~1; eb[at + 1] = c16(eR + ((fR * this.efb) >> 7)) & ~1; }
    if (++this.ep >= n) { this.ep = 0; if (this.edlW !== this.edl) this.setEdl(this.edlW); }   // a new delay takes hold when the pointer comes round
    if (F & 0x40) { this.o16L = this.o16R = 0; return; }
    this.o16L = c16(((mL * this.mvl) >> 7) + ((fL * this.evl) >> 7)); this.o16R = c16(((mR * this.mvr) >> 7) + ((fR * this.evr) >> 7));
  }
  run(tEnd) {
    const st = this.step, K = this.K * this.g / 32768;
    while (this.next < tEnd) {
      this.tick(); const a = this.o16L * K, b = this.o16R * K;
      if (this.R) { if (a !== this.oL) { this.L.add(this.next, a - this.oL); this.oL = a; } if (b !== this.oR) { this.R.add(this.next, b - this.oR); this.oR = b; } }
      else { const m = (a + b) / 2; if (m !== this.oL) { this.L.add(this.next, m - this.oL); this.oL = m; } }
      this.next += st;
    }
  }
  end(len) { this.run(len); this.next -= len; }
}
SDSP.prototype.K = 0.34;   // a voice at the sequencer's full level (volume 80) against the other machines' leads (render.js's balance)
CS.SDSP = SDSP;

/* ---------------- the machine ---------------- */
class SFCM {
  constructor(L, R) { this.L = L; this.R = R || null; this.dsp = new SDSP(L, R, CS.CPU); this.chips = {}; this.lastPcm = null; }
  setChips(C) { this.chips = Object.assign({}, C || {}); }
  setPcm(list) {
    const key = JSON.stringify((list || []).map(e => [e.name, e.kit, e.sr, e.g, e.loop, e.root, e.d ? e.d.length + e.d.slice(0, 32) : 0]));
    if (key === this.lastPcm) return; this.lastPcm = key; this.dsp.setSamples((list || []).map(e => CS.brrOf(e)));
  }
  set mute(m) { this.dsp.mute = m & 255; }
  get mute() { return this.dsp.mute; }
  set dc(on) { this.dsp.dc = on; }
  get dc() { return this.dsp.dc; }
  get lv() { return this.dsp.lv; }
  write(a, v, t) { if (a >> 16 === 0xB) this.dsp.write(a & 0x7F, v, t); }
  end(len) { this.dsp.end(len); }
}
CS.SFCM = SFCM;
})(typeof globalThis !== 'undefined' ? globalThis : this);
