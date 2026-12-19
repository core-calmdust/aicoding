/* BIT8YTE — the X68K: the YM2151 (OPM, eight channels of four operators, at 4 MHz) and the ADPCM played by an
   eight-channel PCM driver of the kind the machine's music software added (PCM8 style): eight samples mixed in
   software and handed to the one MSM6258 ADPCM chip at 15.625 kHz.
     the OPM: fm4.js's 'opm' type (ymfm's behaviour, BSD-3), its registers as 0xD0000 | r.
     the PCM: 0xE0000 | ch << 4 | q — q 0 / 1 the sample's number (low, high), 2 its volume (0-15), 3 the key (1 starts
     the sample from its beginning, 0 stops it). Each sample is stored as the chip's 4-bit ADPCM at the driver's rate
     nearest at or under its own (3.9, 5.2, 7.8, 10.4 or 15.6 kHz) and read at that rate; the eight are added, the sum
     clipped and encoded again for the chip (its grain), decoded by the chip, held over four OPM outputs.
   The MSM6258 is mono: the samples sound in the middle (the machine's ADPCM output switch is left on both sides).
   The OKI ADPCM: 49 steps (16 × 1.1^n), a 12-bit signal, as the chip's data sheet and every emulator give it. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
CS.OPM_CLOCK = 4000000;
CS.FM4_FS = Object.assign(CS.FM4_FS || {}, { YM2151: 4000000 / 64 });
CS.PCM8_RATE = 15625;
CS.PCM8_RATES = [15625 / 4, 15625 / 3, 15625 / 2, 15625 * 2 / 3, 15625];
const STEP = []; for (let i = 0; i < 49; i++) STEP.push(Math.floor(16 * Math.pow(1.1, i)));
const IDX = [-1, -1, -1, -1, 2, 4, 6, 8];
// one nibble decoded (st: { v signal, i step index })
function okiDec(st, n) {
  const s = STEP[st.i]; let d = s >> 3; if (n & 1) d += s >> 2; if (n & 2) d += s >> 1; if (n & 4) d += s; if (n & 8) d = -d;
  st.v = Math.max(-2048, Math.min(2047, st.v + d)); st.i = Math.max(0, Math.min(48, st.i + IDX[n & 7])); return st.v;
}
// the nibble that brings the signal nearest to x (-2048 … 2047), the state stepped as the decoder steps
function okiEnc(st, x) {
  const s = STEP[st.i]; let diff = x - st.v, n = 0; if (diff < 0) { n = 8; diff = -diff; }
  if (diff >= s) { n |= 4; diff -= s; } if (diff >= s >> 1) { n |= 2; diff -= s >> 1; } if (diff >= s >> 2) n |= 1;
  okiDec(st, n); return n;
}
CS.oki = { dec: okiDec, enc: okiEnc, STEP };
// the driver's rate for a sample of rate sr: the nearest at or under it (the lowest when under all)
CS.pcm8Rate = sr => { let r = CS.PCM8_RATES[0]; for (const x of CS.PCM8_RATES) if (x <= sr * 1.02) r = x; return r; };
// a library entry as the driver plays it: its ADPCM at its rate, decoded (-1 … 1), and the rate. Cached by the entry's
// content as psx.js's vagOf (the page sends the project again at each play, a copy: the resampling must not be redone)
const p8Cache = new Map(), p8Obj = new WeakMap();
(CS.SCACHE = CS.SCACHE || {}).p8 = p8Cache;   // (filled from the page's helper too: js/ui/prep.js)
CS.pcm8Of = function (e) {
  if (!e) return pcm8Make(e);
  const W = p8Obj.get(e); if (W && W.d === e.d && W.kit === e.kit && W.sr === e.sr && W.g === e.g) return W.V;
  const key = [e.kit || '', e.d ? e.d.length + e.d.slice(0, 48) + e.d.slice(e.d.length >> 1, (e.d.length >> 1) + 48) + e.d.slice(-48) : '', e.sr, e.g].join('|');
  let V = p8Cache.get(key);
  if (!V) { V = pcm8Make(e); if (p8Cache.size > 1000) p8Cache.clear(); p8Cache.set(key, V); }
  p8Obj.set(e, { d: e.d, kit: e.kit, sr: e.sr, g: e.g, V }); return V;
};
function pcm8Make(e) {
  const x = CS.pcmFloat(e), sr = (e && e.sr) || 22050, g = e && e.g != null ? e.g : 1, rate = CS.pcm8Rate(sr);
  const y = CS.pcmResampleSinc ? CS.pcmResampleSinc(x, sr, rate) : x, st = { v: 0, i: 0 }, d = new Float32Array(y.length), nib = new Uint8Array(y.length);
  for (let i = 0; i < y.length; i++) { nib[i] = okiEnc(st, Math.round(Math.max(-1, Math.min(1, y[i] * g)) * 2047)); d[i] = st.v / 2048; }
  return { d, nib, rate };
}

/* ---------------- the PCM driver: eight channels into one MSM6258 ---------------- */
class PCM8 {
  constructor() { this.wav = []; this.mute = 0; this.reset(); }
  reset() {
    this.ch = []; for (let k = 0; k < 8; k++) this.ch.push({ on: false, d: null, pos: 0, inc: 0, vol: 15, n: 0 });
    this.st = { v: -2, i: 0 }; this.dst = { v: -2, i: 0 }; this.out = 0; this.nib = 0;   // (the chip's decoder starts at -2)
  }
  setPcm(list) { this.wav = (list || []).map(e => CS.pcm8Of(e)); }
  write(r, v) {
    const C = this.ch[(r >> 4) & 7], q = r & 15;
    if (q === 0) C.n = (C.n & 0xFF00) | (v & 255);
    else if (q === 1) C.n = (C.n & 0xFF) | ((v & 255) << 8);
    else if (q === 2) C.vol = v & 15;
    else if (q === 3) {
      const w = v ? this.wav[C.n] : null;
      if (w && w.d.length) { C.d = w.d; C.pos = 0; C.inc = w.rate / CS.PCM8_RATE; C.on = true; } else { C.on = false; C.d = null; }
    }
  }
  // one sample at 15.625 kHz: the channels added, the sum to the chip as ADPCM (this.nib) and as the chip plays it
  step() {
    let s = 0, any = false;
    for (let k = 0; k < 8; k++) {
      const C = this.ch[k]; if (!C.on) continue;
      const i = C.pos | 0; if (i >= C.d.length) { C.on = false; C.d = null; continue; }
      if (!(this.mute >> k & 1)) { s += C.d[i] * C.vol / 15; any = true; }
      C.pos += C.inc;
    }
    /* [12-19 こあ「再生停止中にも微弱の信号が出てる」] no channel playing: the driver stops the chip (as the machine's does)
       and the next sample starts it again from its reset; fed silence it would put out the ADPCM's idle hum, a step up
       and down around zero (about −77 dBFS) for as long as the page is open */
    if (!any) { this.st.v = this.dst.v = -2; this.st.i = this.dst.i = 0; this.nib = 0; this.out = 0; return 0; }
    this.nib = okiEnc(this.st, Math.round(Math.max(-1, Math.min(1, s)) * 2047));
    this.out = okiDec(this.dst, this.nib) / 2048;
    return this.out;
  }
}
CS.PCM8 = PCM8;

/* ---------------- the machine ---------------- */
class X68M {
  constructor(L, R) {
    this.L = L; this.R = R || null;
    this.fm = new CS.FM4('opm', CS.OPM_CLOCK, CS.CPU, L, R || null);
    this.pcm = new PCM8(); this.pcm.g = 1; this.pt = 0; this.ps = CS.CPU / CS.PCM8_RATE; this.po = 0;
    this._mute = 0; this.lastPcm = null; this.chips = {};
  }
  setChips(C) { this.chips = Object.assign({}, C || {}); }
  setPcm(list) {
    const key = JSON.stringify((list || []).map(e => [e.name, e.kit, e.sr, e.g, e.d ? e.d.length + e.d.slice(0, 32) : 0]));
    if (key === this.lastPcm) return; this.lastPcm = key; this.pcm.setPcm(list);
  }
  // mute bits, in CS.MACHINES' order: the OPM's eight channels, then the PCM's eight
  set mute(m) { this._mute = m; this.fm.mute = m & 255; this.pcm.mute = (m >> 8) & 255; }
  get mute() { return this._mute; }
  // the chip's output held from sample to sample (its DAC), in the middle
  runPcm(t) {
    const st = this.ps;
    while (this.pt < t) {
      const o = this.pcm.step() * X68M.PCM_K * this.pcm.g;
      if (o !== this.po) { const d = o - this.po; this.L.add(this.pt, d); if (this.R) this.R.add(this.pt, d); this.po = o; }
      this.pt += st;
    }
  }
  write(a, v, t) {
    const k = a >> 16, r = a & 0xFFFF;
    if (k === 0xD) { if (r < 256) this.fm.writeReg(0, r, v, t); else if (r === 0x119) this.fm.writeReg(0, 0x19, v, t); }   // (0x119: the PMD, the second write to 19)
    else if (k === 0xE) { this.runPcm(t); this.pcm.write(r, v); }
  }
  end(len) { this.fm.end(len); this.runPcm(len); this.pt -= len; }
}
X68M.PCM_K = 0.24;   // the ADPCM's full swing (an OPM channel's is FM4.K, 0.16)
CS.X68M = X68M;
})(typeof globalThis !== 'undefined' ? globalThis : this);
