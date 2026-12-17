/* BIT8YTE — the PS1: its sound processing unit (the SPU), twenty-four voices that play samples kept in its 512 KB of
   sound RAM as SPU-ADPCM (each 28 samples in a 16-byte block: a header — the shift and one of five predicting filters —
   the loop flags, and 28 4-bit steps), at 44.1 kHz, with a hardware reverb. Written for this project from the public
   hardware documentation (the psx-spx notes: the register map, the ADPCM format, the envelope's arithmetic, the noise
   generator, the pitch counter and its modulation, the reverb's formula and its resampling filter; the interpolation
   table and the reverb presets are the hardware's and the system library's numbers as listed there). No emulator's
   code is used.
     a voice: its sample read at its pitch (0x1000 = 44.1 kHz, at most 0x4000) through the four-point Gaussian
       interpolation, times its ADSR envelope (15 bits: attack, decay to the sustain level, sustain — rising, falling
       or held — and release; linear or "exponential" steps at the chip's shift / step rates), times its volume left
       and right; or the chip's noise in place of the sample; its pitch moved by the voice before's output (PMON)
     the mix: the voices added, the main volume, the reverb's return; the voices that ask for it go into the reverb
       (at 22.05 kHz through the 39-tap half-band filter, the reverb's own work area at the top of the RAM, its comb and
       all-pass stages as the registers set them, back up to 44.1 kHz through the same filter)
   The sequencer writes 0x130000 | voice << 4 | r (0 / 1 the volume left / right — the register's 15 bits, -0x4000 …
   0x3FFF — 2 the pitch, 3 the sample's number in the library, 4 / 5 ADSR1 / ADSR2), 0x131000 | r (0 / 1 the main volume,
   2 / 3 the reverb's return EVOL, 4 / 5 key on (voices 0-15, 16-23), 6 / 7 key off, 8 / 9 PMON, 10 / 11 noise, 12 / 13
   reverb sends, 14 the ATTR: bits 13-8 the noise's shift and step, bit 7 the reverb's writes on), 0x132000 | k the 32
   reverb registers (0x1F801DC0 + 2k), 0x132020 the reverb's work area start (in 8-byte units: a new one is cleared).
   The samples are encoded to SPU-ADPCM here (for each block the filter and shift with the least error, the decoder's
   own arithmetic), so the sound has the format's own grain; a looped sample is stretched a little so its loop is whole
   blocks, as the tools of the time did. The library is proj.pcm (pcm.js): the drums and the instruments made below. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
CS.SPU_RATE = 44100;
CS.SPU_RAM = 524288;     // the sound RAM: 512 KB
CS.SPU_SYS = 0x1010;     // what the system keeps at the bottom (the capture buffers, the silent block the drivers loop on)
CS.PSX_KIT_BASE = 36;    // a kit instrument: this note plays its first sample (as the SFC's)
const c16 = v => (v > 32767 ? 32767 : v < -32768 ? -32768 : v);
// a product of two 16-bit values scaled back (the chip's ">> 15"): exact, rounded down as its arithmetic shift is
const mul = (a, b) => Math.floor(a * b / 32768);

// the interpolation's 512 weights (the hardware's table: each four for one position add to about 0x7F80)
const GAUSS = new Int32Array([
  -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 3, 3,
  3, 4, 4, 5, 5, 6, 7, 7, 8, 9, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 24, 25, 27, 28, 30, 32, 33, 35, 37,
  39, 41, 44, 46, 48, 51, 53, 56, 58, 61, 64, 67, 70, 73, 77, 80, 84, 87, 91, 95, 99, 103, 107, 111, 116, 120, 125, 130, 135, 140, 145, 150,
  156, 161, 167, 173, 179, 186, 192, 199, 205, 212, 219, 227, 234, 242, 250, 257, 266, 274, 283, 291, 300, 309, 319, 328, 338, 348, 358, 369, 379, 390, 401, 412,
  424, 436, 448, 460, 473, 485, 498, 512, 525, 539, 553, 567, 582, 597, 612, 627, 643, 659, 675, 692, 708, 726, 743, 761, 779, 797, 816, 835, 854, 874, 894, 914,
  935, 956, 977, 999, 1020, 1043, 1066, 1089, 1112, 1136, 1160, 1184, 1209, 1234, 1260, 1286, 1312, 1339, 1366, 1394, 1422, 1450, 1479, 1508, 1537, 1567, 1598, 1628, 1660, 1691, 1723, 1756,
  1789, 1822, 1856, 1890, 1925, 1960, 1995, 2031, 2067, 2104, 2141, 2179, 2217, 2256, 2295, 2334, 2374, 2415, 2456, 2497, 2539, 2581, 2624, 2667, 2710, 2754, 2799, 2844, 2889, 2935, 2982, 3029,
  3076, 3124, 3173, 3222, 3272, 3322, 3372, 3423, 3474, 3526, 3579, 3632, 3685, 3739, 3793, 3848, 3903, 3959, 4015, 4072, 4129, 4187, 4245, 4304, 4363, 4423, 4483, 4544, 4605, 4667, 4729, 4791,
  4871, 4935, 5000, 5065, 5131, 5197, 5264, 5332, 5399, 5468, 5536, 5606, 5676, 5746, 5817, 5888, 5959, 6032, 6104, 6177, 6251, 6325, 6400, 6475, 6550, 6626, 6702, 6779, 6856, 6934, 7012, 7091,
  7170, 7249, 7329, 7409, 7490, 7571, 7653, 7735, 7817, 7900, 7983, 8067, 8151, 8235, 8320, 8404, 8489, 8575, 8661, 8748, 8834, 8922, 9009, 9097, 9185, 9273, 9362, 9451, 9541, 9630, 9720, 9811,
  9901, 9991, 10082, 10174, 10265, 10356, 10449, 10540, 10633, 10725, 10818, 10910, 11003, 11096, 11189, 11283, 11376, 11469, 11563, 11657, 11750, 11845, 11939, 12033, 12127, 12221, 12315, 12409, 12503, 12597, 12691, 12785,
  12879, 12973, 13066, 13160, 13253, 13347, 13440, 13533, 13626, 13719, 13811, 13904, 13996, 14088, 14179, 14271, 14361, 14452, 14543, 14633, 14723, 14812, 14901, 14990, 15079, 15167, 15254, 15342, 15429, 15515, 15601, 15687,
  15692, 15785, 15877, 15970, 16061, 16153, 16244, 16336, 16426, 16517, 16607, 16697, 16786, 16875, 16964, 17052, 17140, 17228, 17315, 17402, 17488, 17574, 17660, 17745, 17830, 17914, 17998, 18081, 18164, 18245, 18329, 18411,
  18492, 18572, 18649, 18729, 18807, 18885, 18963, 19039, 19116, 19191, 19266, 19341, 19415, 19488, 19560, 19632, 19703, 19774, 19844, 19913, 19982, 20050, 20117, 20183, 20249, 20314, 20378, 20442, 20504, 20566, 20628, 20688,
  20748, 20807, 20865, 20922, 20979, 21034, 21089, 21143, 21196, 21249, 21300, 21351, 21401, 21450, 21498, 21545, 21592, 21637, 21682, 21726, 21769, 21810, 21851, 21892, 21931, 21969, 22006, 22043, 22078, 22113, 22146, 22179,
  22211, 22241, 22271, 22299, 22327, 22354, 22379, 22404, 22427, 22450, 22471, 22492, 22511, 22530, 22547, 22563, 22578, 22593, 22606, 22618, 22629, 22639, 22648, 22655, 22662, 22667, 22672, 22675, 22677, 22678, 22679, 22679,
]);
CS.SPU_GAUSS = GAUSS;
// the reverb's resampling filter (39 taps, a half-band: every other one 0, the middle 0x4000; they add to about 0x8000)
const RFIR = new Int32Array([-1, 0, 2, 0, -10, 0, 35, 0, -103, 0, 266, 0, -616, 0, 1332, 0, -2960, 0, 10246, 16384, 10246, 0, -2960, 0, 1332, 0, -616, 0, 266, 0, -103, 0, 35, 0, -10, 0, 2, 0, -1]);

/* ---------------- SPU-ADPCM ---------------- */
const POS = [0, 60, 115, 98, 122], NEG = [0, 0, -52, -55, -60];
// one step: the nibble (-8 … 7) shifted up to 16 bits and back down by the shift, plus the filter on the two before
function vagStep(n, sh, f, p1, p2) { return c16(((n << 12) >> sh) + ((p1 * POS[f] + p2 * NEG[f] + 32) >> 6)); }
// a block of 16 bytes decoded into out[o .. o + 27], from the two samples before; returns [p1, p2] after it
function vagBlock(d, at, out, o, p1, p2) {
  const hd = d[at] | 0; let sh = hd & 15; if (sh > 12) sh = 9; let f = (hd >> 4) & 7; if (f > 4) f = 4;
  for (let i = 0; i < 28; i++) {
    const by = d[at + 2 + (i >> 1)] | 0, n = ((i & 1 ? by >> 4 : by & 15) << 28) >> 28;
    const s = vagStep(n, sh, f, p1, p2); out[o + i] = s; p2 = p1; p1 = s;
  }
  return [p1, p2];
}
/* x (-1 … 1) to SPU-ADPCM: for each block the filter and shift that bring the decoded sound nearest (the decoder's own
   arithmetic, step by step: the shifts near the one the block's largest step asks for are tried); the first block and
   the loop's first with filter 0 (what came before them differs at the loop's turn). loopB: the block the end goes back
   to (-1: none — a silent block then ends it, the chip's "end and mute") */
function vagEncode(x, loopB) {
  const nb = Math.max(1, Math.ceil(x.length / 28)), one = loopB == null || loopB < 0, tot = nb + (one ? 1 : 0);
  const d = new Uint8Array(tot * 16), tgt = new Int32Array(28), tryN = new Int8Array(28), bestN = new Int8Array(28);
  let p1 = 0, p2 = 0;
  for (let b = 0; b < nb; b++) {
    for (let i = 0; i < 28; i++) { const v = x[b * 28 + i] || 0; tgt[i] = Math.max(-32767, Math.min(32767, Math.round(v * 32767))); }
    let best = Infinity, bs = 0, bf = 0, b1 = 0, b2 = 0;
    const fmax = b === 0 || b === loopB ? 0 : 4;
    for (let f = 0; f <= fmax; f++) {
      // the largest step the block asks of this filter (predicting from the targets), and the shift that holds it
      let q1 = p1, q2 = p2, big = 0;
      for (let i = 0; i < 28; i++) { const r = Math.abs(tgt[i] - ((q1 * POS[f] + q2 * NEG[f] + 32) >> 6)); if (r > big) big = r; q2 = q1; q1 = tgt[i]; }
      let s0 = 12; while (s0 > 0 && (7 << (12 - s0)) < big) s0--;
      for (let sh = Math.max(0, s0 - 1); sh <= Math.min(12, s0 + 1); sh++) {
        let r1 = p1, r2 = p2, err = 0;
        for (let i = 0; i < 28 && err < best; i++) {
          const pr = (r1 * POS[f] + r2 * NEG[f] + 32) >> 6, want = tgt[i] - pr;
          let n = Math.round(want / (1 << (12 - sh))); n = n < -8 ? -8 : n > 7 ? 7 : n;
          let be = Infinity, bo = 0, bn = n;
          for (let m = Math.max(-8, n - 1); m <= Math.min(7, n + 1); m++) { const o = vagStep(m, sh, f, r1, r2), e = (o - tgt[i]) * (o - tgt[i]); if (e < be) { be = e; bo = o; bn = m; } }
          tryN[i] = bn; err += be; r2 = r1; r1 = bo;
        }
        if (err < best) { best = err; bs = sh; bf = f; bestN.set(tryN); b1 = r1; b2 = r2; }
      }
    }
    const at = b * 16; d[at] = (bf << 4) | bs; d[at + 1] = b === loopB ? 0x04 : 0;
    for (let i = 0; i < 14; i++) d[at + 2 + i] = (bestN[2 * i] & 15) | ((bestN[2 * i + 1] & 15) << 4);
    p1 = b1; p2 = b2;
  }
  if (one) d[(tot - 1) * 16 + 1] = 0x01;   // the silent block: end, and mute
  else d[(nb - 1) * 16 + 1] |= 0x03;       // the last block: end, and go back to the loop
  return { d, loopB: one ? -1 : loopB, blocks: tot };
}
// the whole sample decoded as the chip plays it once through (16-bit), for the tests and the picture
function vagDecode(V, n) {
  const d = V.d, out = new Int16Array(n || V.blocks * 28), blk = new Int16Array(28); let p1 = 0, p2 = 0, b = 0, o = 0, lp = 0;
  while (o < out.length && b < V.blocks) {
    const fl = d[b * 16 + 1]; if (fl & 4) lp = b;
    [p1, p2] = vagBlock(d, b * 16, blk, 0, p1, p2);
    for (let i = 0; i < 28 && o < out.length; i++) out[o++] = blk[i];
    if (fl & 1) { if (fl & 2) b = lp; else break; } else b++;
  }
  return out;
}
CS.vag = { encode: vagEncode, decode: vagDecode, block: vagBlock, step: vagStep };

/* A library entry as the chip holds it: { d (ADPCM), loopB, blocks, sr (its rate: a looped one's a little raised so the
   loop is whole blocks), root (MIDI note at that rate), bytes }. Cached by the entry's content. */
const vagCache = new Map(), vagObj = new WeakMap();
CS.vagOf = function (e) {
  if (!e) return null;
  // (looked up before the sound is decoded: a key-on asks for it, so a hit must cost nothing — first by the entry
  // itself, then by its content)
  const W = vagObj.get(e); if (W && W.d === e.d && W.kit === e.kit && W.sr === e.sr && W.g === e.g && W.loop === e.loop && W.dec === e.dec && W.root === e.root) return W.V;
  const key = [e.kit || '', e.dec || 1, e.root, e.d ? e.d.length + e.d.slice(0, 48) + e.d.slice(e.d.length >> 1, (e.d.length >> 1) + 48) + e.d.slice(-48) : '', e.sr, e.g, e.loop].join('|');
  const keep = V => { vagObj.set(e, { d: e.d, kit: e.kit, sr: e.sr, g: e.g, loop: e.loop, dec: e.dec, root: e.root, V }); return V; };
  if (vagCache.has(key)) return keep(vagCache.get(key));
  const x0 = CS.pcmFloat(e), sr0 = e.sr || 22050, g = e.g != null ? e.g : 1, lp = e.loop != null && e.loop >= 0 && e.loop < x0.length ? e.loop : -1;
  let x = x0, sr = sr0, loopB = -1;
  if (lp >= 0) {
    // the loop to whole blocks: the sound stretched so the loop is a multiple of 28 samples, silence put before so the
    // loop starts on a block
    const len = x0.length - lp, L28 = Math.max(28, Math.round(len / 28) * 28);
    if (L28 !== len) { const k = L28 / len, n = Math.round(x0.length * k); x = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / k, j = Math.floor(t), f = t - j, a = x0[Math.min(x0.length - 1, j)], b = j + 1 < x0.length ? x0[j + 1] : x0[lp + ((j + 1 - x0.length) % len)]; x[i] = a + (b - a) * f; } sr = sr0 * k; }
    const lp2 = x.length - L28, pad = (28 - lp2 % 28) % 28;
    if (pad) { const y = new Float32Array(x.length + pad); y.set(x, pad); x = y; }
    loopB = (x.length - L28) / 28;
  }
  if (g !== 1) { const y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) y[i] = Math.max(-1, Math.min(1, x[i] * g)); x = y; }
  const V = vagEncode(x, loopB);
  V.sr = sr; V.root = e.root != null ? +e.root : 60; V.bytes = V.d.length;
  if (vagCache.size > 1000) vagCache.clear();
  vagCache.set(key, V); return keep(V);
};
// the highest note a library entry reaches: its root, up to the pitch counter's fastest (4 × 44.1 kHz)
CS.psxTop = e => (e && e.sr ? (e.root != null ? +e.root : 60) + 12 * Math.log2(4 * CS.SPU_RATE / e.sr) : 0);
/* The sound bank (as a driver's: an instrument's tones over its key ranges): every looped sample also held an octave and
   two octaves down in rate (halved through the reverb's half-band filter, the loop wrapped round), so a note above what
   the pitch counter reaches at the sample's own rate plays the copy instead. The chip's list: the library, then each
   looped entry's two copies in the library's order. */
CS.PSX_UP = 2;
function halve(x, lp) {
  const n = x.length, m = n >> 1, y = new Float32Array(m), L = lp >= 0 ? n - lp : 0;
  const at = j => (j < 0 ? (lp === 0 ? x[j + n] : 0) : j < n ? x[j] : L ? x[lp + ((j - n) % L)] : 0);
  for (let i = 0; i < m; i++) { let s = 0; for (let k = 0; k < 39; k++) if (RFIR[k]) s += RFIR[k] * at(2 * i + 19 - k); y[i] = s / 32768; }
  return y;
}
const upCache = new Map(), upObj = new WeakMap();
(CS.SCACHE = CS.SCACHE || {}).vag = vagCache; CS.SCACHE.up = upCache;   // (filled from the page's helper too: js/ui/prep.js)
CS.psxUpOf = function (e, oct) {
  if (!e || !(e.loop >= 0) || oct < 1) return null;
  const W = upObj.get(e); if (W && W.d === e.d && W.sr === e.sr && W.g === e.g && W.loop === e.loop && W.u[oct]) return W.u[oct];
  const key = [e.kit || '', e.d ? e.d.length + e.d.slice(0, 48) + e.d.slice(e.d.length >> 1, (e.d.length >> 1) + 48) + e.d.slice(-48) : '', e.sr, e.g, e.loop, oct].join('|');
  const keep = u => { let w = upObj.get(e); if (!w || w.d !== e.d || w.sr !== e.sr || w.g !== e.g || w.loop !== e.loop) upObj.set(e, w = { d: e.d, sr: e.sr, g: e.g, loop: e.loop, u: [] }); w.u[oct] = u; return u; };
  if (upCache.has(key)) return keep(upCache.get(key));
  let x = CS.pcmFloat(e), lp = e.loop >= 0 && e.loop < x.length ? e.loop : -1;
  if (lp < 0) return null;
  for (let o = 0; o < oct; o++) { x = halve(x, lp); lp = lp >> 1; }
  const u = { name: (e.name || '') + ' ↑' + oct, kit: e.kit ? e.kit + '^' + oct : '', sr: (e.sr || 22050) / (1 << oct), d: CS.pcmEncode(x), loop: lp, root: e.root, g: e.g };
  if (upCache.size > 400) upCache.clear();
  upCache.set(key, u); return keep(u);
};
// where a library entry's copies sit in the chip's list (-1: it has none)
const rankCache = new WeakMap();
CS.psxUpAt = function (lib, k, oct) {
  let R = rankCache.get(lib);
  if (!R || R.n !== lib.length) { const r = new Int32Array(lib.length).fill(-1); let c = 0; lib.forEach((e, i) => { if (e && e.loop >= 0) r[i] = c++; }); R = { n: lib.length, r }; rankCache.set(lib, R); }
  return k >= 0 && k < lib.length && R.r[k] >= 0 ? lib.length + R.r[k] * CS.PSX_UP + oct - 1 : -1;
};
// the chip's list of a library: the entries, then the copies (made when first asked for)
CS.psxBank = function (lib) {
  const o = lib.map(e => CS.vagOf(e));
  for (const e of lib) if (e && e.loop >= 0) for (let oct = 1; oct <= CS.PSX_UP; oct++) o.push(CS.vagOf(CS.psxUpOf(e, oct)));
  return o;
};
// the chip's sample `n` of a library (one of the entries, or a copy): as the chip holds it, and its entry's number
CS.psxSrc = function (lib, n) {
  if (n < lib.length) return lib[n] ? { V: CS.vagOf(lib[n]), k: n } : null;
  for (let k = 0; k < lib.length; k++) { const a = CS.psxUpAt(lib, k, 1); if (a >= 0 && n >= a && n < a + CS.PSX_UP) return { V: CS.vagOf(CS.psxUpOf(lib[k], n - a + 1)), k }; }
  return null;
};
// how many octaves up a note of a sample needs its copy (0: the sample itself), and the highest note it reaches with them
CS.psxOct = function (e, note) {
  const V = CS.vagOf(e); if (!V) return 0; const top = CS.psxTop(V);
  if (note <= top + 1e-6 || !(e.loop >= 0)) return 0;
  return Math.min(CS.PSX_UP, Math.ceil((note - top - 1e-6) / 12));
};
CS.psxTopNote = e => { const V = CS.vagOf(e); return V ? CS.psxTop(V) + (e.loop >= 0 ? 12 * CS.PSX_UP : 0) : 0; };

/* ---------------- the instruments made for this machine (the sample library's own) ----------------
   The PS1's games kept their instruments as recordings at 22 – 44 kHz, with long loops: here they are drawn from sums of
   harmonics so every loop is exact — a whole number of periods in a whole number of blocks — and the ensembles (the
   supersaw, the strings, the reese) hold their detuned copies a whole number of cycles apart over the loop. */
const TAU = Math.PI * 2;
const rnd = seed => () => { seed = (seed * 1103515245 + 12345) >>> 0; return (seed >>> 8) / 8388608 - 1; };
function norm(o, pk0) { let pk = 0; for (const v of o) pk = Math.max(pk, Math.abs(v)); if (pk > 0) for (let i = 0; i < o.length; i++) o[i] = o[i] / pk * (pk0 || 0.95); return o; }
// a voice of n samples: harmonics 1..H, amp(i, h) at sample i (dyn: it changes over the whole sound, else only over the
// attack's A samples), on cyc cycles per `per` samples, phase ph(h); each harmonic a turning phasor (no sine per sample)
function voiceOf(o, n, per, cyc, ampAt, H, ph, A, dyn) {
  const w = TAU * cyc / per;
  for (let h = 1; h <= H; h++) {
    if (w * h > Math.PI * 0.98) break;
    const p = ph ? ph(h) : 0, cr = Math.cos(w * h), ci = Math.sin(w * h); let re = Math.cos(p), im = Math.sin(p);
    const a1 = dyn ? 0 : ampAt(A, h), till = dyn ? n : Math.min(A, n);
    if (!dyn && !a1 && till === 0) continue;
    let g0 = 0, g1 = dyn ? ampAt(0, h) : 0;
    for (let i = 0; i < n; i++) {
      // (a moving amplitude read every 32 samples, straight lines between)
      if (dyn && (i & 31) === 0) { g0 = g1; g1 = ampAt(Math.min(n - 1, i + 32), h); }
      const a = dyn ? g0 + (g1 - g0) * ((i & 31) / 32) : i < till ? ampAt(i, h) : a1; if (a) o[i] += a * im;
      const r2 = re * cr - im * ci; im = re * ci + im * cr; re = r2;
      if ((i & 4095) === 4095) { const m = Math.hypot(re, im); re /= m; im /= m; }
    }
  }
}
/* { sr, P (samples a period at the root), att (periods of the attack), lp (periods of the loop), H, amp(u, h, i) (u 0 … 1
   over the attack), dyn (amp moves over the loop too), det: [[cycles over the loop, gain, phase seed]] detuned copies,
   post(o, A, L) } */
function shaped(o) {
  return { sr: o.sr, P: o.P, att: o.att, lp: o.lp, make() {
    const P = o.P, A = o.att * P, L = o.lp * P, n = A + L, out = new Float32Array(n);
    const amp = (i, h) => o.amp(i < A ? i / A : 1, h, i);
    voiceOf(out, n, P, 1, amp, o.H, o.ph0 ? h => o.ph0 * h : null, A, o.dyn);
    for (const [dc, g, s] of o.det || []) { const r = rnd(s || 7), ph = []; for (let h = 0; h <= o.H; h++) ph.push(r() * Math.PI); voiceOf(out, n, P, (o.lp + dc) / o.lp, (i, h) => amp(i, h) * g, o.H, h => ph[h], A, o.dyn); }
    if (o.post) o.post(out, A, L);
    return norm(out);
  } };
}
// band-limited spectra: a saw (its top rolled off so the loop's playback up two octaves stays clean), a square, a pulse
const sawA = (h, H) => (1 / h) * (0.5 + 0.5 * Math.cos(Math.PI * h / (H + 1)));
const sqA = (h, H) => (h % 2 ? 1 / h : 0) * (0.5 + 0.5 * Math.cos(Math.PI * h / (H + 1)));
const plA = (h, H, d) => (2 / (h * Math.PI)) * Math.sin(Math.PI * h * d) * (0.5 + 0.5 * Math.cos(Math.PI * h / (H + 1)));
const lp4 = (h, fc) => 1 / Math.sqrt(1 + Math.pow(h / fc, 4));
const XK = {};
const single = (P, H, a) => shaped({ sr: 44100, P, att: 0, lp: 7, H, amp: (u, h) => a(h, H) });
// the basic waves: a period of 256 samples at 44.1 kHz (≈ F3), 30 harmonics; seven periods a loop (whole blocks)
XK.psx_saw = single(256, 30, sawA);
XK.psx_sq = single(256, 30, sqA);
XK.psx_pls = single(256, 30, (h, H) => plA(h, H, 0.22));
XK.psx_tri = single(256, 15, h => (h % 2 ? ((h >> 1) % 2 ? -1 : 1) / (h * h) : 0));
XK.psx_sine = single(256, 1, () => 1);
// the supersaw: seven saws, detuned by whole cycles over a loop of 252 periods (≈ 1.5 s): ±14, ±27, ±41 cents at the root
XK.psx_ssaw = shaped({ sr: 44100, P: 256, att: 0, lp: 252, H: 26, amp: (u, h) => sawA(h, 26) * 0.55,
  det: [[-6, 0.9, 11], [6, 0.9, 12], [-2, 0.95, 13], [2, 0.95, 14], [-4, 0.85, 15], [4, 0.85, 16]] });
// the reese: two dark saws a slow beat apart (two cycles over a 2.2 s loop at ≈ F2, 22.05 kHz), the bass of drum & bass and dubstep
XK.psx_rees = shaped({ sr: 22050, P: 256, att: 0, lp: 189, H: 48, amp: (u, h) => sawA(h, 48) * lp4(h, 11), det: [[2, 1, 21], [-1, 0.5, 22]] });
// the sub: a sine at ≈ F2, the faintest second harmonic
XK.psx_sub = shaped({ sr: 44100, P: 512, att: 0, lp: 7, H: 2, amp: (u, h) => (h === 1 ? 1 : 0.03) });
/* the growls: a voice's vowel moving round its loop (formants swept through "oo-ah-ee-ah"), from a saw and a square
   mixed, at ≈ F2 (22.05 kHz): the loop holds two turns of the vowel (wob: four turns of a low-pass instead — the wobble) */
const formant = (f, F) => F.reduce((s, [c, w, g]) => s + g * Math.exp(-Math.pow((f - c) / w, 2)), 0);
const VOW = [[[300, 90, 1], [870, 120, 0.5], [2240, 220, 0.2]], [[730, 110, 1], [1090, 130, 0.7], [2440, 240, 0.3]], [[270, 80, 1], [2290, 220, 0.6], [3010, 260, 0.35]], [[730, 110, 1], [1090, 130, 0.7], [2440, 240, 0.3]]];
function vowAt(t) { const k = t * 4, i = Math.floor(k) % 4, f = k - Math.floor(k), s = f * f * (3 - 2 * f), A = VOW[i], B = VOW[(i + 1) % 4]; return A.map((a, j) => [a[0] + (B[j][0] - a[0]) * s, a[1] + (B[j][1] - a[1]) * s, a[2] + (B[j][2] - a[2]) * s]); }
XK.psx_grwl = shaped({ sr: 22050, P: 256, att: 0, lp: 112, H: 60, dyn: 1, det: [[1, 0.6, 31]],
  amp: (u, h, i) => { const t = (i / (256 * 56)) % 1, F = vowAt(t), f = h * 86.13; return (sawA(h, 60) * 0.7 + sqA(h, 60) * 0.5) * (0.12 + 2.2 * formant(f, F)) * (h === 1 ? 0.6 : 1); },
  post(o) { for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * 1.8); } });
XK.psx_wob = shaped({ sr: 22050, P: 256, att: 0, lp: 112, H: 60, dyn: 1, det: [[1, 0.7, 41]],
  amp: (u, h, i) => { const t = (i / (256 * 28)) % 1, fc = 2 + 26 * Math.pow(0.5 - 0.5 * Math.cos(TAU * t), 1.6), q = 1 + 1.8 * Math.exp(-Math.pow((h - fc) / 1.5, 2)); return sawA(h, 60) * lp4(h, fc) * q; },
  post(o) { for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * 1.5); } });
// the electric piano: a tine whose brightness falls over 90 ms, a shimmer copy in the loop
const EPF = [1, 0.2, 0.06, 0.025], EPS = [1, 0.6, 0.34, 0.22, 0.15, 0.1, 0.07, 0.05, 0.03, 0.02];
XK.psx_ep = shaped({ sr: 44100, P: 256, att: 14, lp: 63, H: 10, det: [[1, 0.1, 51]],
  amp: (u, h) => { const fin = EPF[h - 1] || 0, st = EPS[h - 1] || 0; return st + (fin - st) * Math.min(1, u * 1.3); },
  post(o) { const r = rnd(77); let a = 0; for (let i = 0; i < 900; i++) { a += (r() - a) * 0.5; o[i] += a * 0.22 * Math.exp(-i / 140); } } });
// strings: three warm saws a cycle apart over a 1.5 s loop, at 22.05 kHz (≈ F3)
XK.psx_str = shaped({ sr: 22050, P: 128, att: 0, lp: 252, H: 24, amp: (u, h) => sawA(h, 24) * lp4(h, 9), det: [[-2, 0.9, 61], [2, 0.9, 62], [-1, 0.5, 63]] });
// a choir: "aah" from its formants (at ≈ F3), three voices a little apart
XK.psx_vox = shaped({ sr: 22050, P: 128, att: 0, lp: 252, H: 28, det: [[2, 0.85, 71], [-2, 0.7, 72]],
  amp: (u, h) => { const f = h * 172.27; return (formant(f, [[760, 230, 1], [1150, 260, 0.75], [2600, 420, 0.28], [3400, 500, 0.12]]) + 0.06) / Math.sqrt(h); } });
// a warm pad: a soft body and a fifth-overtone shimmer, two copies
XK.psx_pad = shaped({ sr: 22050, P: 128, att: 0, lp: 252, H: 16, det: [[-1, 0.8, 81], [3, 0.4, 82]], amp: (u, h) => (h % 2 ? 1 : 0.4) / (h * h) * (h === 1 ? 1.3 : 1) + (h === 6 ? 0.04 : 0) });
// brass: saws whose filter opens over 110 ms
XK.psx_brs = shaped({ sr: 44100, P: 256, att: 21, lp: 63, H: 30, det: [[1, 0.8, 91]],
  amp: (u, h) => sawA(h, 30) * lp4(h, 1.5 + 9 * Math.min(1, u * 1.15)) });
// a pluck: every harmonic dying away, the high ones first, to a soft loop
XK.psx_plk = shaped({ sr: 44100, P: 256, att: 35, lp: 7, H: 28,
  amp: (u, h) => (Math.abs(Math.sin(Math.PI * h * 0.18)) / Math.pow(h, 0.85)) * Math.exp(-u * (0.15 + h * 0.4)) * (h === 1 ? 1.4 : 1) });
// a wooden mallet: the root, its 2nd and 3rd (no bell partials), the upper ones gone quickly; a knock at the start
XK.psx_mlt = shaped({ sr: 44100, P: 128, att: 21, lp: 7, H: 3,
  amp: (u, h) => [1, 0.5 * Math.exp(-u * 3), 0.28 * Math.exp(-u * 5)][h - 1],
  post(o) { const r = rnd(33); let lp = 0; for (let i = 0; i < 420; i++) { lp += (r() - lp) * 0.3; o[i] += lp * 0.5 * Math.exp(-i / 80); } } });
// a flute: near a sine, breath over its first 110 ms
XK.psx_flt = shaped({ sr: 44100, P: 256, att: 21, lp: 7, H: 4,
  amp: (u, h) => [1, 0.2, 0.06, 0.025][h - 1] * (h === 1 ? 0.6 + 0.4 * Math.min(1, u * 2) : 1),
  post(o, A) { const r = rnd(97); let a = 0, b = 0; for (let i = 0; i < A; i++) { const x = r(); a += (x - a) * 0.3; b += (a - b) * 0.3; o[i] += (a - b) * 0.5 * Math.pow(1 - i / A, 1.5); } } });
// a house organ: drawbar-like sines (1, 2, 3, 4) and a click
XK.psx_org = shaped({ sr: 44100, P: 256, att: 7, lp: 7, H: 4, amp: (u, h) => [1, 0.75, 0.45, 0.32][h - 1] * (h === 3 ? 1 + 0.8 * (1 - u) : 1),
  post(o) { const r = rnd(5); for (let i = 0; i < 90; i++) o[i] += r() * 0.4 * Math.exp(-i / 20); } });
// a rave stab: a minor seventh of saws (root, ♭3, 5, ♭7) through a closing filter, at ≈ F3
XK.psx_stab = { sr: 44100, P: 256, att: 0, lp: 0, oneShot: 1, make() {
  const n = 44100 * 0.6 | 0, o = new Float32Array(n), base = 44100 / 256, env = new Float32Array(n), fc = new Float32Array(n);
  for (let i = 0; i < n; i++) { const t = i / 44100; env[i] = Math.exp(-t / 0.3); fc[i] = 2.2 + 14 * Math.exp(-t / 0.09); }
  for (const st of [0, 3, 7, 10, 12]) { const f = base * Math.pow(2, st / 12); for (let h = 1; h * f < 16000; h++) { const w = TAU * f * h / 44100, cr = Math.cos(w), ci = Math.sin(w); let re = 1, im = 0, g = 0; for (let i = 0; i < n; i++) { if ((i & 31) === 0) g = (1 / h) * lp4(h, fc[i]); o[i] += g * im * env[i]; const r2 = re * cr - im * ci; im = re * ci + im * cr; re = r2; } } }
  return norm(o);
} };
// a glass ping: the root with a little 2nd and 3rd, a bright tick on the front
XK.psx_gls = shaped({ sr: 44100, P: 64, att: 28, lp: 7, H: 3, amp: (u, h) => [1, 0.36 * (1 - 0.6 * u), 0.12 * (1 - u)][h - 1],
  post(o) { const r = rnd(7); for (let i = 0; i < 60; i++) o[i] += r() * 0.35 * Math.exp(-i / 14); } });
// a vocal chop: "ah" then "oh", a short one-shot with its own breath, at ≈ A3
XK.psx_chop = { sr: 44100, P: 200, att: 0, lp: 0, oneShot: 1, make() {
  const n = 44100 * 0.42 | 0, o = new Float32Array(n), f0 = 220.5;
  for (let h = 1; h * f0 < 9000; h++) { const w = TAU * f0 * h / 44100; for (let i = 0; i < n; i++) { const t = i / 44100, s = Math.min(1, t / 0.32), F = [[730 + (450 - 730) * s, 130, 1], [1090 + (800 - 1090) * s, 140, 0.6], [2440, 260, 0.25]]; o[i] += formant(f0 * h, F) / Math.sqrt(h) * Math.sin(w * i + h); } }
  const r = rnd(9); let a = 0; for (let i = 0; i < n; i++) { const t = i / 44100, e = Math.min(1, t / 0.006) * (t < 0.3 ? 1 : Math.exp(-(t - 0.3) / 0.03)); a += (r() - a) * 0.4; o[i] = (o[i] + a * 0.05) * e; }
  return norm(o);
} };
// noise, for the risers: 1.4 s of soft white noise looped
XK.psx_nz = { sr: 22050, P: 28, att: 0, lp: 1100, make() { const r = rnd(123), n = 28 * 1100, o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = r() * 0.8; return o; } };
/* the PS1's own drums at 44.1 kHz: a big kick with its sub, a snare with its room, a reverse cymbal (the build-up's) and a
   white-noise riser; the others are the library's own kit (pcm.js) at 44.1 kHz */
const ONE = (secs, fn, sr) => ({ sr: sr || 44100, P: 1, att: 0, lp: 0, oneShot: 1, make() { const R = sr || 44100, n = Math.round(secs * R), o = new Float32Array(n); fn(o, rnd(secs * 1000 | 0), R); return norm(o, 0.97); } });
XK.psx_kick = ONE(0.6, (o, r) => { let ph = 0, hp = 0, hx = 0; for (let i = 0; i < o.length; i++) { const t = i / 44100, f = 43 + 190 * Math.exp(-t / 0.028) + 30 * Math.exp(-t / 0.12); ph += TAU * f / 44100; const x = r(); hp = 0.9 * (hp + x - hx); hx = x; o[i] = Math.tanh((Math.sin(ph) * Math.exp(-t / 0.34) + hp * 0.5 * Math.exp(-t / 0.003)) * 1.9); } });
XK.psx_snr = ONE(0.7, (o, r) => { let a = 0, b = 0, c = 0, ph = 0; for (let i = 0; i < o.length; i++) { const t = i / 44100; ph += TAU * (200 + 50 * Math.exp(-t / 0.01)) / 44100; const x = r(); a += (x - a) * 0.55; b = x - a; c += (b - c) * 0.35; const room = Math.exp(-t / 0.22) * 0.35; o[i] = Math.tanh((Math.sin(ph) * 0.9 * Math.exp(-t / 0.05) + (c * 2.4) * (Math.exp(-t / 0.07) + room)) * 1.4); } });
XK.psx_rcym = ONE(1.6, (o, r, R) => { let a = 0; for (let i = 0; i < o.length; i++) { const t = i / R, e = Math.pow(t / 1.6, 2.6) * (t > 1.57 ? (1.6 - t) / 0.03 : 1); const x = r(); a += (x - a) * 0.6; o[i] = (x - a) * e * 1.3; } }, 22050);
XK.psx_rise = ONE(2.2, (o, r, R) => { let a = 0, b = 0; for (let i = 0; i < o.length; i++) { const t = i / R, u = t / 2.2, k = 0.04 + 0.9 * u * u; const x = r(); a += (x - a) * k; b += (a - b) * k; o[i] = (b * 2.2 + (x - a) * u * 0.6) * Math.min(1, u * 1.2) * (u > 0.98 ? (1 - u) / 0.02 : 1); } }, 22050);
const XNAMES = { psx_saw: 'Saw', psx_sq: 'Square', psx_pls: 'Pulse', psx_tri: 'Triangle', psx_sine: 'Sine', psx_ssaw: 'Supersaw', psx_rees: 'Reese', psx_sub: 'Sub', psx_grwl: 'Growl', psx_wob: 'Wobble',
  psx_ep: 'E.Piano', psx_str: 'Strings', psx_vox: 'Choir', psx_pad: 'Warm pad', psx_brs: 'Brass', psx_plk: 'Pluck', psx_mlt: 'Mallet', psx_flt: 'Flute', psx_org: 'Organ', psx_stab: 'Rave stab', psx_gls: 'Glass',
  psx_chop: 'Vox chop', psx_nz: 'Noise', psx_kick: 'EDM kick', psx_snr: 'Big snare', psx_rcym: 'Reverse cymbal', psx_rise: 'Riser' };
const DRUMS = ['psx_kick', 'psx_snr', 'psx_rcym', 'psx_rise'];
CS.PSX_WAVES = Object.keys(XNAMES).filter(k => !DRUMS.includes(k));
for (const k in XK) { const K = XK[k]; K.root = K.oneShot ? (k === 'psx_stab' ? 69 + 12 * Math.log2(44100 / 256 / 440) : k === 'psx_chop' ? 57 : 60) : 69 + 12 * Math.log2(K.sr / K.P / 440); K.loopAt = K.oneShot ? -1 : K.att * K.P; }
CS.PCM_XKIT = Object.assign(CS.PCM_XKIT || {}, XK);
// the drums at 44.1 kHz (the library's kit and the PS1's own), the hats a little lower
const PSX_DRUMS = [['kick', 44100], ['psx_kick', 44100], ['snare', 44100], ['psx_snr', 44100], ['clap', 44100], ['rim', 44100], ['hat', 44100], ['ohat', 44100], ['shaker', 44100], ['ltom', 32000], ['htom', 32000], ['crash', 32000], ['psx_rcym', 22050], ['psx_rise', 22050]];
// the library a new PS1 project starts with: the drums first (the kit instrument's C2 is the kick), then the instruments
CS.psxKit = () => PSX_DRUMS.map(([k, sr]) => (XK[k] ? { name: XNAMES[k], kit: k, sr: XK[k].sr, loop: -1, root: 60 } : { name: CS.PCM_KIT_NAMES[k], kit: k, sr, loop: -1 }))
  .concat(CS.PSX_WAVES.map(k => ({ name: XNAMES[k], kit: k, sr: XK[k].sr, loop: XK[k].loopAt, root: +XK[k].root.toFixed(3) })));

/* the sound RAM (512 KB): the system's bottom, the samples the song's instruments use, the reverb's work area at the top */
CS.psxUsed = function (proj) {
  const lib = CS.pcmOf(proj), used = new Set(), ups = new Set(), kitI = new Set(), melI = new Map();
  (proj.insts || []).forEach((I, ii) => { if (I && I.kind === 'vag') for (const L of I.layers || []) { const S = CS.spcNorm(L.spc); if (S.kit) kitI.add(ii); else if (!S.noi) { used.add(S.smp); (melI.get(ii) || melI.set(ii, new Set()).get(ii)).add(S.smp); } } });
  // the notes: a kit's samples, and the copies a high note of a melodic sample plays (CS.psxBank)
  for (const s of proj.songs || []) for (const id in s.tracks || {}) {
    const c = CS.chan(id); if (!c || c.kind !== 'vag') continue;
    for (const n of s.tracks[id].notes || []) {
      if (kitI.has(n.i)) { const I = proj.insts[n.i], S = CS.spcNorm(((I.layers || [])[0] || {}).spc); used.add(S.smp + n.p - CS.PSX_KIT_BASE); }
      const M = melI.get(n.i); if (M) for (const k of M) { const o = k >= 0 && k < lib.length ? CS.psxOct(lib[k], n.p + 0.5) : 0; if (o) ups.add(k * 8 + o); }
    }
  }
  const smp = [...used].filter(k => k >= 0 && k < lib.length).sort((a, b) => a - b);
  smp.ups = [...ups].map(u => [u >> 3, u & 7]); return smp;
};
CS.psxRam = function (proj, song) {
  const lib = CS.pcmOf(proj), U = CS.psxUsed(proj); let smp = 0; for (const k of U) { const V = CS.vagOf(lib[k]); if (V) smp += V.bytes; }
  for (const [k, o] of U.ups) { const V = CS.vagOf(CS.psxUpOf(lib[k], o)); if (V) smp += V.bytes; }
  const R = CS.psxRevOf(song || (proj.songs || [])[0]), rev = R.on ? CS.PSX_REV[R.type][0] : 0;
  return { smp, rev, sys: CS.SPU_SYS, all: smp + rev + CS.SPU_SYS };
};

/* ---------------- the reverb of a song (song.psxRev) ----------------
   { on, type: one of the presets below (the system library's, as the hardware notes list them: the work area's size in
   bytes and the 32 registers), vl / vr the return 0 – 127 }; a song without one has the default (on). */
CS.PSX_REV = {
  room: [0x26C0, [0x007D, 0x005B, 0x6D80, 0x54B8, 0xBED0, 0x0000, 0x0000, 0xBA80, 0x5800, 0x5300, 0x04D6, 0x0333, 0x03F0, 0x0227, 0x0374, 0x01EF, 0x0334, 0x01B5, 0x0000, 0x0000, 0x0000, 0x0000, 0x0000, 0x0000, 0x0000, 0x0000, 0x01B4, 0x0136, 0x00B8, 0x005C, 0x8000, 0x8000]],
  studioS: [0x1F40, [0x0033, 0x0025, 0x70F0, 0x4FA8, 0xBCE0, 0x4410, 0xC0F0, 0x9C00, 0x5280, 0x4EC0, 0x03E4, 0x031B, 0x03A4, 0x02AF, 0x0372, 0x0266, 0x031C, 0x025D, 0x025C, 0x018E, 0x022F, 0x0135, 0x01D2, 0x00B7, 0x018F, 0x00B5, 0x00B4, 0x0080, 0x004C, 0x0026, 0x8000, 0x8000]],
  studioM: [0x4840, [0x00B1, 0x007F, 0x70F0, 0x4FA8, 0xBCE0, 0x4510, 0xBEF0, 0xB4C0, 0x5280, 0x4EC0, 0x0904, 0x076B, 0x0824, 0x065F, 0x07A2, 0x0616, 0x076C, 0x05ED, 0x05EC, 0x042E, 0x050F, 0x0305, 0x0462, 0x02B7, 0x042F, 0x0265, 0x0264, 0x01B2, 0x0100, 0x0080, 0x8000, 0x8000]],
  studioL: [0x6FE0, [0x00E3, 0x00A9, 0x6F60, 0x4FA8, 0xBCE0, 0x4510, 0xBEF0, 0xA680, 0x5680, 0x52C0, 0x0DFB, 0x0B58, 0x0D09, 0x0A3C, 0x0BD9, 0x0973, 0x0B59, 0x08DA, 0x08D9, 0x05E9, 0x07EC, 0x04B0, 0x06EF, 0x03D2, 0x05EA, 0x031D, 0x031C, 0x0238, 0x0154, 0x00AA, 0x8000, 0x8000]],
  hall: [0xADE0, [0x01A5, 0x0139, 0x6000, 0x5000, 0x4C00, 0xB800, 0xBC00, 0xC000, 0x6000, 0x5C00, 0x15BA, 0x11BB, 0x14C2, 0x10BD, 0x11BC, 0x0DC1, 0x11C0, 0x0DC3, 0x0DC0, 0x09C1, 0x0BC4, 0x07C1, 0x0A00, 0x06CD, 0x09C2, 0x05C1, 0x05C0, 0x041A, 0x0274, 0x013A, 0x8000, 0x8000]],
  halfEcho: [0x3C00, [0x0017, 0x0013, 0x70F0, 0x4FA8, 0xBCE0, 0x4510, 0xBEF0, 0x8500, 0x5F80, 0x54C0, 0x0371, 0x02AF, 0x02E5, 0x01DF, 0x02B0, 0x01D7, 0x0358, 0x026A, 0x01D6, 0x011E, 0x012D, 0x00B1, 0x011F, 0x0059, 0x01A0, 0x00E3, 0x0058, 0x0040, 0x0028, 0x0014, 0x8000, 0x8000]],
  spaceEcho: [0xF6C0, [0x033D, 0x0231, 0x7E00, 0x5000, 0xB400, 0xB000, 0x4C00, 0xB000, 0x6000, 0x5400, 0x1ED6, 0x1A31, 0x1D14, 0x183B, 0x1BC2, 0x16B2, 0x1A32, 0x15EF, 0x15EE, 0x1055, 0x1334, 0x0F2D, 0x11F6, 0x0C5D, 0x1056, 0x0AE1, 0x0AE0, 0x07A2, 0x0464, 0x0232, 0x8000, 0x8000]],
  chaos: [0x18040, [0x0001, 0x0001, 0x7FFF, 0x7FFF, 0x0000, 0x0000, 0x0000, 0x8100, 0x0000, 0x0000, 0x1FFF, 0x0FFF, 0x1005, 0x0005, 0x0000, 0x0000, 0x1005, 0x0005, 0x0000, 0x0000, 0x0000, 0x0000, 0x0000, 0x0000, 0x0000, 0x0000, 0x1004, 0x1002, 0x0004, 0x0002, 0x8000, 0x8000]],
  delay: [0x18040, [0x0001, 0x0001, 0x7FFF, 0x7FFF, 0x0000, 0x0000, 0x0000, 0x0000, 0x0000, 0x0000, 0x1FFF, 0x0FFF, 0x1005, 0x0005, 0x0000, 0x0000, 0x1005, 0x0005, 0x0000, 0x0000, 0x0000, 0x0000, 0x0000, 0x0000, 0x0000, 0x0000, 0x1004, 0x1002, 0x0004, 0x0002, 0x8000, 0x8000]],
};
CS.PSX_REV_KEYS = Object.keys(CS.PSX_REV);
CS.PSX_REV_DEF = { on: 1, type: 'studioM', vl: 52, vr: 52 };
CS.psxRevOf = function (song) {
  const E = song && song.psxRev, D = CS.PSX_REV_DEF; if (!E) return D;
  const cl = (v, lo, hi, d) => (v == null || !isFinite(v) ? d : Math.max(lo, Math.min(hi, Math.round(v))));
  return { on: E.on === 0 || E.on === false ? 0 : 1, type: CS.PSX_REV[E.type] ? E.type : D.type, vl: cl(E.vl, 0, 127, D.vl), vr: cl(E.vr, 0, 127, D.vr) };
};
// the return's register (0 – 127 → 0 – 0x7FFF)
CS.psxEvol = v => Math.round(Math.max(0, Math.min(127, v)) / 127 * 0x7FFF);

/* ---------------- the envelope (a layer's `psx`) ----------------
   { ar 0-127 the attack's rate (shift << 2 | step: higher slower; 127 never), am its exponential mode, dr 0-15 the decay's
   shift, sl 0-15 the level it decays to ((sl + 1) / 16), sr 0-127 the sustain's rate (127 held), sm exponential, sd
   falling (0 rising), rr 0-31 the release's shift (31 never), rm exponential }; ADSR1 / ADSR2 as the chip takes them */
CS.PSX_DEF = { ar: 0, am: 0, dr: 10, sl: 15, sr: 127, sm: 1, sd: 1, rr: 12, rm: 1 };
CS.psxNorm = function (S) {
  if (!S || typeof S !== 'object') return CS.PSX_DEF;
  const cl = (v, lo, hi, d) => (v == null || !isFinite(v) ? d : Math.max(lo, Math.min(hi, Math.round(v)))), D = CS.PSX_DEF, b = (v, d) => (v == null ? d : v ? 1 : 0);
  return { ar: cl(S.ar, 0, 127, D.ar), am: b(S.am, D.am), dr: cl(S.dr, 0, 15, D.dr), sl: cl(S.sl, 0, 15, D.sl), sr: cl(S.sr, 0, 127, D.sr), sm: b(S.sm, D.sm), sd: b(S.sd, D.sd), rr: cl(S.rr, 0, 31, D.rr), rm: b(S.rm, D.rm) };
};
/* the envelope's phases in milliseconds (what the instrument panel shows), by running the chip's own steps: the attack to
   full, the decay to the sustain level, the sustain to half (Infinity: held or rising), the release from full to -60 dB */
CS.psxMs = function (P) {
  P = CS.psxNorm(P); const V = { env: 0, cnt: 0 }, lim = 20 * 44100, ms = n => (n >= lim ? Infinity : n / 44.1);
  let n = 0; V.env = 0; V.cnt = 0; if (P.ar === 127) n = lim; else while (V.env < 0x7FFF && n < lim) { V.env = envStep(V, P.am, false, P.ar >> 2, P.ar & 3, false); n++; }
  const a = ms(n), lvS = (P.sl + 1) * 0x800;
  n = 0; V.env = 0x7FFF; V.cnt = 0; while (V.env > lvS && n < lim) { V.env = envStep(V, 1, true, P.dr, 0, false); n++; }
  const d = ms(n), s0 = Math.min(0x7FFF, lvS);
  n = 0; V.env = s0; V.cnt = 0; if (P.sr === 127 || !P.sd) n = lim; else while (V.env > s0 / 2 && n < lim) { V.env = envStep(V, P.sm, true, P.sr >> 2, P.sr & 3, false); n++; }
  const su = ms(n);
  n = 0; V.env = 0x7FFF; V.cnt = 0; if (P.rr === 31) n = lim; else while (V.env > 33 && n < lim) { V.env = envStep(V, P.rm, true, P.rr, 0, false); n++; }
  return { a, d, s: su, r: ms(n) };
};
// the envelope as a picture: its level every `every` samples, held for `hold` samples then let go for `rel` (the chip's steps)
CS.psxCurve = function (P, hold, rel, every) {
  const a1 = CS.psxAdsr1(CS.psxNorm(P)), a2 = CS.psxAdsr2(CS.psxNorm(P)), V = { a1, a2, env: 0, ph: ATT, cnt: 0 }, o = [];
  for (let t = 0; t < hold + rel; t++) { if (t === hold) { V.ph = REL; V.cnt = 0; } SPU.prototype.envTick(V); if (t % every === 0) o.push(V.env); }
  return o;
};
CS.psxAdsr1 = P => ((P.am ? 0x8000 : 0) | ((P.ar >> 2) << 10) | ((P.ar & 3) << 8) | (P.dr << 4) | P.sl);
CS.psxAdsr2 = P => ((P.sm ? 0x8000 : 0) | (P.sd ? 0x4000 : 0) | ((P.sr >> 2) << 8) | ((P.sr & 3) << 6) | (P.rm ? 0x20 : 0) | P.rr);

/* ---------------- the SPU ---------------- */
const ATT = 0, DEC = 1, SUS = 2, REL = 3;
// one step of an envelope phase (the hardware notes' arithmetic): its counter, then the level; returns the new level
function envStep(V, exp, dec, sh, st, never) {
  if (never) return V.env;
  let step = 7 - st; if (dec) step = ~step;
  step = step * (1 << Math.max(0, 11 - sh));
  let inc = 0x8000 >> Math.max(0, sh - 11);
  if (exp && !dec && V.env > 0x6000) { if (sh < 10) step >>= 2; else if (sh >= 11) inc >>= 2; else { step >>= 1; inc >>= 1; } }
  else if (exp && dec) step = (step * V.env) >> 15;
  if (inc < 1) inc = 1;
  V.cnt += inc; if (!(V.cnt & 0x8000)) return V.env;
  V.cnt = 0;
  let e = V.env + step;
  if (!dec) e = e > 0x7FFF ? 0x7FFF : e; else if (e < 0) e = 0;
  return e;
}
class Voice {
  constructor() { this.buf = new Int16Array(28); this.reset(); }
  reset() {
    this.vl = 0; this.vr = 0; this.pitch = 0; this.srcn = 0; this.a1 = 0; this.a2 = 0;
    this.env = 0; this.ph = REL; this.cnt = 0; this.V = null; this.blk = 0; this.lpB = 0; this.bp = 28; this.p1 = 0; this.p2 = 0;
    this.h0 = this.h1 = this.h2 = this.h3 = 0; this.ctr = 0; this.out = 0; this.stop = true;
  }
}
class SPU {
  constructor(L, R, clock) {
    this.L = L; this.R = R || null; this.v = []; for (let i = 0; i < 24; i++) this.v.push(new Voice());
    this.step = clock / CS.SPU_RATE; this.next = 0; this.oL = 0; this.oR = 0; this.mute = 0; this.g = 1; this.dc = false;
    this.smp = []; this.reset();
  }
  reset() {
    for (const V of this.v) V.reset();
    this.mvl = 0; this.mvr = 0; this.evl = 0; this.evr = 0; this.pmon = 0; this.non = 0; this.eon = 0; this.attr = 0;
    this.nlv = 0; this.ntm = 0; this.rv = new Int32Array(32); this.esa = 0x10000; this.setEsa(0xFFFE);
    this.dnL = new Int32Array(39); this.dnR = new Int32Array(39); this.upL = new Int32Array(39); this.upR = new Int32Array(39); this.hp = 0; this.odd = 0;
  }
  // the reverb's work area: from esa (8-byte units) to the top of the RAM, cleared
  setEsa(a) { a &= 0xFFFF; if (a === this.esa && this.rb) return; this.esa = a; const n = Math.max(2, (0x80000 - a * 8) >> 1); this.rb = new Int16Array(n); this.ra = 0; }
  setSamples(list) { this.smp = list; }
  write(a, v, t) {
    if (t != null) this.run(t);
    const k = (a >> 12) & 0xF, r = a & 0xFFF;
    if (k === 0) {
      const x = r >> 4, q = r & 15, V = this.v[x]; if (!V) return;
      if (q === 0) V.vl = v; else if (q === 1) V.vr = v; else if (q === 2) V.pitch = v & 0xFFFF; else if (q === 3) V.srcn = v;
      else if (q === 4) V.a1 = v & 0xFFFF; else if (q === 5) V.a2 = v & 0xFFFF;
    } else if (k === 1) {
      if (r === 0) this.mvl = v; else if (r === 1) this.mvr = v; else if (r === 2) this.evl = (v << 16) >> 16; else if (r === 3) this.evr = (v << 16) >> 16;
      else if (r === 4 || r === 5) { const b = r === 4 ? 0 : 16; for (let i = 0; i < 16 && b + i < 24; i++) if (v >> i & 1) this.keyOn(b + i); }
      else if (r === 6 || r === 7) { const b = r === 6 ? 0 : 16; for (let i = 0; i < 16 && b + i < 24; i++) if (v >> i & 1) { const V = this.v[b + i]; V.ph = REL; V.cnt = 0; } }
      else if (r === 8) this.pmon = (this.pmon & 0xFF0000) | (v & 0xFFFE); else if (r === 9) this.pmon = (this.pmon & 0xFFFF) | ((v & 0xFF) << 16);
      else if (r === 10) this.non = (this.non & 0xFF0000) | (v & 0xFFFF); else if (r === 11) this.non = (this.non & 0xFFFF) | ((v & 0xFF) << 16);
      else if (r === 12) this.eon = (this.eon & 0xFF0000) | (v & 0xFFFF); else if (r === 13) this.eon = (this.eon & 0xFFFF) | ((v & 0xFF) << 16);
      else if (r === 14) this.attr = v & 0xFFFF;
    } else if (k === 2) { if (r < 32) this.rv[r] = v & 0xFFFF; else if (r === 32) this.setEsa(v); }
  }
  keyOn(k) {
    const V = this.v[k], B = this.smp[V.srcn] || null;
    V.V = B; V.blk = 0; V.lpB = 0; V.bp = 28; V.p1 = V.p2 = 0; V.h0 = V.h1 = V.h2 = 0; V.ctr = 0;
    V.env = 0; V.ph = ATT; V.cnt = 0; V.stop = !B; V.first = true; V.h3 = this.nextSmp(V);
  }
  // the next sample of a voice's ADPCM (a block decoded as it is reached; its flags acted on after it: the loop, or the end)
  nextSmp(V) {
    if (V.stop) return 0;
    if (V.bp >= 28) {
      const B = V.V;
      if (!V.first) {
        const fl = B.d[V.blk * 16 + 1] | 0;
        if (fl & 1) { if (fl & 2) V.blk = V.lpB; else { V.stop = true; V.ph = REL; V.env = 0; return 0; } } else V.blk++;
        if (V.blk >= B.blocks) { V.stop = true; V.ph = REL; V.env = 0; return 0; }
      }
      V.first = false;
      if ((B.d[V.blk * 16 + 1] | 0) & 4) V.lpB = V.blk;
      [V.p1, V.p2] = vagBlock(B.d, V.blk * 16, V.buf, 0, V.p1, V.p2); V.bp = 0;
    }
    return V.buf[V.bp++];
  }
  envTick(V) {
    const a1 = V.a1, a2 = V.a2;
    if (V.ph === ATT) {
      const r = (a1 >> 8) & 0x7F; V.env = envStep(V, a1 >> 15 & 1, false, r >> 2, r & 3, r === 0x7F);
      if (V.env >= 0x7FFF) { V.ph = DEC; V.cnt = 0; }
    } else if (V.ph === DEC) {
      V.env = envStep(V, 1, true, (a1 >> 4) & 15, 0, false);
      if (V.env <= ((a1 & 15) + 1) * 0x800) { V.ph = SUS; V.cnt = 0; }
    } else if (V.ph === SUS) {
      const r = (a2 >> 6) & 0x7F; V.env = envStep(V, a2 >> 15 & 1, !!(a2 & 0x4000), r >> 2, r & 3, r === 0x7F);
    } else {
      const sh = a2 & 31; V.env = envStep(V, a2 >> 5 & 1, true, sh, 0, sh === 31);
    }
  }
  // one output sample (44.1 kHz): this.o16L / o16R
  tick() {
    const A = this.attr;
    // the noise: its level shifted on when its timer runs out (the ATTR's shift and step)
    { const nsh = (A >> 10) & 15, nst = ((A >> 8) & 3) + 4; this.ntm -= nst; const lv = this.nlv, par = ((lv >> 15) ^ (lv >> 12) ^ (lv >> 11) ^ (lv >> 10) ^ 1) & 1;
      if (this.ntm < 0) { this.nlv = ((lv << 1) | par) & 0xFFFF; this.ntm += 0x20000 >> nsh; if (this.ntm < 0) this.ntm += 0x20000 >> nsh; } }
    let mL = 0, mR = 0, eL = 0, eR = 0, prev = 0;
    for (let k = 0; k < 24; k++) {
      const V = this.v[k];
      if (V.ph === REL && V.env === 0) { V.out = 0; prev = 0; continue; }
      let s;
      if (this.non >> k & 1) s = (this.nlv << 16) >> 16;
      else {
        const i = (V.ctr >> 4) & 0xFF;
        s = ((GAUSS[0xFF - i] * V.h0) >> 15) + ((GAUSS[0x1FF - i] * V.h1) >> 15) + ((GAUSS[0x100 + i] * V.h2) >> 15) + ((GAUSS[i] * V.h3) >> 15);
      }
      this.envTick(V);
      const o = (s * V.env) >> 15; V.out = o;
      // the pitch counter: its step (moved by the voice before's output where PMON asks), up to 0x4000
      let st = V.pitch;
      if (k && (this.pmon >> k & 1)) st = mul((st << 16) >> 16, prev + 0x8000) & 0xFFFF;
      if (st > 0x3FFF) st = 0x4000;
      V.ctr += st; while (V.ctr >= 0x1000) { V.ctr -= 0x1000; V.h0 = V.h1; V.h1 = V.h2; V.h2 = V.h3; V.h3 = this.nextSmp(V); }
      prev = o;
      if (this.mute >> k & 1) continue;
      const l = (o * (V.vl * 2)) >> 15, r = (o * (V.vr * 2)) >> 15;
      mL += l; mR += r; if (this.eon >> k & 1) { eL += l; eR += r; }
    }
    mL = c16(mL); mR = c16(mR); eL = c16(eL); eR = c16(eR);
    // the reverb: its input through the half-band filter into 22.05 kHz, run every other sample; its return back up
    const h = this.hp; this.dnL[h] = eL; this.dnR[h] = eR;
    let uL = 0, uR = 0;
    if (this.odd) { const R = this.reverb(this.fir(this.dnL, h), this.fir(this.dnR, h)); uL = R[0]; uR = R[1]; }
    // (the return holds a sample every other step, zeros between: after a step the reverb ran, the even taps meet the
    // samples; else only the centre tap, the odd taps' other coefficients being 0)
    this.upL[h] = uL; this.upR[h] = uR;
    let rL, rR;
    if (this.odd) { rL = c16(this.fir(this.upL, h) * 2); rR = c16(this.fir(this.upR, h) * 2); }
    else { let j = h - 19; if (j < 0) j += 39; rL = c16(Math.floor(16384 * this.upL[j] / 32768) * 2); rR = c16(Math.floor(16384 * this.upR[j] / 32768) * 2); }
    this.odd ^= 1;
    this.hp = h === 38 ? 0 : h + 1;
    this.o16L = c16(((mL * (this.mvl * 2)) >> 15) + rL); this.o16R = c16(((mR * (this.mvr * 2)) >> 15) + rR);
  }
  // the 39-tap filter over a ring whose newest is at h (a half-band filter: the odd taps but the centre are 0, left out)
  fir(x, h) { let s = 0; for (let i = 0; i < 39; i += 2) { let j = h - i; if (j < 0) j += 39; s += RFIR[i] * x[j]; } let j = h - 19; if (j < 0) j += 39; s += 16384 * x[j]; return Math.floor(s / 32768); }
  // one step of the reverb (22.05 kHz): the registers' formula, the work area addressed from its moving start
  reverb(inL, inR) {
    const v = this.rv, b = this.rb, n = b.length, a = this.ra, sv = x => (x << 16) >> 16, wr = (this.attr & 0x80) !== 0;
    const at = o => { let j = (a + o) % n; if (j < 0) j += n; return j; };
    const rd = o => b[at(o)], put = (o, x) => { if (wr) b[at(o)] = c16(x); };
    const dAPF1 = v[0] * 4, dAPF2 = v[1] * 4, vIIR = sv(v[2]), vC1 = sv(v[3]), vC2 = sv(v[4]), vC3 = sv(v[5]), vC4 = sv(v[6]), vWALL = sv(v[7]), vAPF1 = sv(v[8]), vAPF2 = sv(v[9]);
    const m = i => v[i] * 4, vLIN = sv(v[30]), vRIN = sv(v[31]);
    const Lin = mul(inL, vLIN), Rin = mul(inR, vRIN);
    // the same side's reflection, then the other side's
    put(m(10), mul(Lin + mul(rd(m(16)), vWALL) - rd(m(10) - 1), vIIR) + rd(m(10) - 1));
    put(m(11), mul(Rin + mul(rd(m(17)), vWALL) - rd(m(11) - 1), vIIR) + rd(m(11) - 1));
    put(m(18), mul(Lin + mul(rd(m(25)), vWALL) - rd(m(18) - 1), vIIR) + rd(m(18) - 1));
    put(m(19), mul(Rin + mul(rd(m(24)), vWALL) - rd(m(19) - 1), vIIR) + rd(m(19) - 1));
    // the early echo (the combs), then the two all-pass stages
    let Lo = mul(vC1, rd(m(12))) + mul(vC2, rd(m(14))) + mul(vC3, rd(m(20))) + mul(vC4, rd(m(22)));
    let Ro = mul(vC1, rd(m(13))) + mul(vC2, rd(m(15))) + mul(vC3, rd(m(21))) + mul(vC4, rd(m(23)));
    let x = rd(m(26) - dAPF1); Lo = c16(Lo - mul(vAPF1, x)); put(m(26), Lo); Lo = mul(Lo, vAPF1) + x;
    x = rd(m(27) - dAPF1); Ro = c16(Ro - mul(vAPF1, x)); put(m(27), Ro); Ro = mul(Ro, vAPF1) + x;
    x = rd(m(28) - dAPF2); Lo = c16(Lo - mul(vAPF2, x)); put(m(28), Lo); Lo = mul(Lo, vAPF2) + x;
    x = rd(m(29) - dAPF2); Ro = c16(Ro - mul(vAPF2, x)); put(m(29), Ro); Ro = mul(Ro, vAPF2) + x;
    this.ra = a + 1 >= n ? 0 : a + 1;
    return [mul(c16(Lo), this.evl), mul(c16(Ro), this.evr)];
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
SPU.prototype.K = 0.34;   // a voice at the sequencer's full level (CS.PSX_VM) against the other machines' leads (render.js's balance)
CS.SPU = SPU;
CS.PSX_VM = 0x2800;       // the voice volume register the sequencer writes at full level (of 0x3FFF)

/* ---------------- the machine ---------------- */
class PSXM {
  constructor(L, R) { this.L = L; this.R = R || null; this.spu = new SPU(L, R, CS.CPU); this.chips = {}; this.lastPcm = null; }
  setChips(C) { this.chips = Object.assign({}, C || {}); }
  setPcm(list) {
    const key = JSON.stringify((list || []).map(e => [e.name, e.kit, e.sr, e.g, e.loop, e.root, e.d ? e.d.length + e.d.slice(0, 32) + e.d.slice(-32) : 0]));
    if (key === this.lastPcm) return; this.lastPcm = key; this.spu.setSamples(CS.psxBank(list || []));
  }
  set mute(m) { this.spu.mute = m & 0xFFFFFF; }
  get mute() { return this.spu.mute; }
  set dc(on) { this.spu.dc = on; }
  get dc() { return this.spu.dc; }
  write(a, v, t) { if ((a >> 16) === 0x13) this.spu.write(a & 0xFFFF, v, t); }
  end(len) { this.spu.end(len); }
}
CS.PSXM = PSXM;
})(typeof globalThis !== 'undefined' ? globalThis : this);
